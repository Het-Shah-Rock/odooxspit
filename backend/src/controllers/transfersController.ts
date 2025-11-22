import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Generate transfer number
const generateTransferNumber = async (): Promise<string> => {
    const result = await pool.query('SELECT COUNT(*) FROM transfers');
    const count = parseInt(result.rows[0].count) + 1;
    return `TRF-${new Date().getFullYear()}-${String(count).padStart(5, '0')}`;
};

// Get all transfers
export const getTransfers = async (req: Request, res: Response) => {
    try {
        const { state } = req.query;

        let query = `
            SELECT 
                t.*,
                sl.name as source_location_name,
                dl.name as dest_location_name,
                COUNT(tl.id) as line_count
            FROM transfers t
            LEFT JOIN locations sl ON t.source_location_id = sl.id
            LEFT JOIN locations dl ON t.dest_location_id = dl.id
            LEFT JOIN transfer_lines tl ON t.id = tl.transfer_id
            WHERE 1=1
        `;

        const params: any[] = [];

        if (state) {
            query += ` AND t.state = $1`;
            params.push(state);
        }

        query += ' GROUP BY t.id, sl.name, dl.name ORDER BY t.created_at DESC';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get transfer by ID with lines
export const getTransferById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const transferResult = await pool.query(`
            SELECT 
                t.*,
                sl.name as source_location_name,
                dl.name as dest_location_name
            FROM transfers t
            LEFT JOIN locations sl ON t.source_location_id = sl.id
            LEFT JOIN locations dl ON t.dest_location_id = dl.id
            WHERE t.id = $1
        `, [id]);

        if (transferResult.rows.length === 0) {
            return res.status(404).json({ message: 'Transfer not found' });
        }

        const linesResult = await pool.query(`
            SELECT 
                tl.*,
                p.name as product_name,
                p.sku,
                p.uom as product_uom
            FROM transfer_lines tl
            JOIN products p ON tl.product_id = p.id
            WHERE tl.transfer_id = $1
        `, [id]);

        const transfer = transferResult.rows[0];
        transfer.lines = linesResult.rows;

        res.json(transfer);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create transfer
export const createTransfer = async (req: Request, res: Response) => {
    try {
        const { source_location_id, dest_location_id, scheduled_date, notes, lines } = req.body;

        if (source_location_id === dest_location_id) {
            return res.status(400).json({
                message: 'Source and destination locations cannot be the same'
            });
        }

        const transfer_number = await generateTransferNumber();

        const transferResult = await pool.query(`
            INSERT INTO transfers (
                transfer_number, source_location_id, dest_location_id,
                scheduled_date, notes
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [
            transfer_number,
            source_location_id,
            dest_location_id,
            scheduled_date || new Date(),
            notes
        ]);

        const transfer = transferResult.rows[0];

        if (lines && lines.length > 0) {
            for (const line of lines) {
                await pool.query(`
                    INSERT INTO transfer_lines (
                        transfer_id, product_id, quantity, uom
                    )
                    VALUES ($1, $2, $3, $4)
                `, [transfer.id, line.product_id, line.quantity, line.uom]);
            }
        }

        res.status(201).json(transfer);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Add line to transfer
export const addTransferLine = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { product_id, quantity, uom } = req.body;

        const transferCheck = await pool.query(
            'SELECT state FROM transfers WHERE id = $1',
            [id]
        );

        if (transferCheck.rows[0].state !== 'draft') {
            return res.status(400).json({
                message: 'Cannot add lines to non-draft transfer'
            });
        }

        const result = await pool.query(`
            INSERT INTO transfer_lines (transfer_id, product_id, quantity, uom)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [id, product_id, quantity, uom]);

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Confirm transfer (creates stock moves)
export const confirmTransfer = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        const transferResult = await client.query(
            'SELECT * FROM transfers WHERE id = $1',
            [id]
        );

        if (transferResult.rows.length === 0) {
            throw new Error('Transfer not found');
        }

        const transfer = transferResult.rows[0];

        if (transfer.state !== 'draft') {
            throw new Error('Transfer already confirmed');
        }

        const linesResult = await client.query(
            'SELECT * FROM transfer_lines WHERE transfer_id = $1',
            [id]
        );

        // Check stock availability
        for (const line of linesResult.rows) {
            const stockCheck = await client.query(`
                SELECT quantity, reserved_quantity
                FROM stock_quants
                WHERE product_id = $1 AND location_id = $2
            `, [line.product_id, transfer.source_location_id]);

            if (stockCheck.rows.length === 0 ||
                (stockCheck.rows[0].quantity - stockCheck.rows[0].reserved_quantity) < line.quantity) {
                throw new Error(`Insufficient stock for product ${line.product_id} in source location`);
            }

            // Create stock move
            const moveResult = await client.query(`
                INSERT INTO stock_moves (
                    product_id, source_location_id, dest_location_id,
                    quantity, uom, state, reference, reference_type
                )
                VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, 'transfer')
                RETURNING id
            `, [
                line.product_id,
                transfer.source_location_id,
                transfer.dest_location_id,
                line.quantity,
                line.uom,
                transfer.transfer_number
            ]);

            await client.query(
                'UPDATE transfer_lines SET stock_move_id = $1 WHERE id = $2',
                [moveResult.rows[0].id, line.id]
            );
        }

        await client.query(
            `UPDATE transfers SET state = 'confirmed' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Transfer confirmed and stock moves created' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Validate transfer (executes moves)
export const validateTransfer = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        const transferResult = await client.query(
            'SELECT * FROM transfers WHERE id = $1',
            [id]
        );

        if (transferResult.rows.length === 0) {
            throw new Error('Transfer not found');
        }

        const transfer = transferResult.rows[0];

        if (transfer.state !== 'confirmed') {
            throw new Error('Transfer must be confirmed before validation');
        }

        const linesResult = await client.query(`
            SELECT tl.*, sm.id as move_id
            FROM transfer_lines tl
            LEFT JOIN stock_moves sm ON tl.stock_move_id = sm.id
            WHERE tl.transfer_id = $1
        `, [id]);

        for (const line of linesResult.rows) {
            if (line.move_id) {
                const move = await client.query(
                    'SELECT * FROM stock_moves WHERE id = $1',
                    [line.move_id]
                );

                // Decrease from source
                await client.query(`
                    UPDATE stock_quants
                    SET quantity = quantity - $1
                    WHERE product_id = $2 AND location_id = $3
                `, [line.quantity, move.rows[0].product_id, move.rows[0].source_location_id]);

                // Increase in destination
                await client.query(`
                    INSERT INTO stock_quants (product_id, location_id, quantity)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (product_id, location_id)
                    DO UPDATE SET quantity = stock_quants.quantity + $3
                `, [move.rows[0].product_id, move.rows[0].dest_location_id, line.quantity]);

                await client.query(
                    `UPDATE stock_moves SET state = 'done', date_done = NOW() WHERE id = $1`,
                    [line.move_id]
                );
            }
        }

        await client.query(
            `UPDATE transfers SET state = 'done', effective_date = NOW() WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Transfer validated and stock updated' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Cancel transfer
export const cancelTransfer = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        const transfer = await client.query(
            'SELECT * FROM transfers WHERE id = $1',
            [id]
        );

        await client.query(`
            UPDATE stock_moves 
            SET state = 'cancelled'
            WHERE reference = $1
        `, [transfer.rows[0].transfer_number]);

        await client.query(
            `UPDATE transfers SET state = 'cancelled' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Transfer cancelled' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};
