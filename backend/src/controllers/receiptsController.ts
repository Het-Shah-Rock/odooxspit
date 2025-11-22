import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Generate receipt number
const generateReceiptNumber = async (): Promise<string> => {
    const result = await pool.query('SELECT COUNT(*) FROM receipts');
    const count = parseInt(result.rows[0].count) + 1;
    return `REC-${new Date().getFullYear()}-${String(count).padStart(5, '0')}`;
};

// Get all receipts
export const getReceipts = async (req: Request, res: Response) => {
    try {
        const { state, supplier_id } = req.query;

        let query = `
            SELECT 
                r.*,
                s.name as supplier_name,
                sl.name as source_location_name,
                dl.name as dest_location_name,
                COUNT(rl.id) as line_count
            FROM receipts r
            LEFT JOIN suppliers s ON r.supplier_id = s.id
            LEFT JOIN locations sl ON r.source_location_id = sl.id
            LEFT JOIN locations dl ON r.dest_location_id = dl.id
            LEFT JOIN receipt_lines rl ON r.id = rl.receipt_id
            WHERE 1=1
        `;

        const params: any[] = [];
        let paramCount = 1;

        if (state) {
            query += ` AND r.state = $${paramCount}`;
            params.push(state);
            paramCount++;
        }

        if (supplier_id) {
            query += ` AND r.supplier_id = $${paramCount}`;
            params.push(supplier_id);
            paramCount++;
        }

        query += ' GROUP BY r.id, s.name, sl.name, dl.name ORDER BY r.created_at DESC';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get receipt by ID with lines
export const getReceiptById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        // Get receipt
        const receiptResult = await pool.query(`
            SELECT 
                r.*,
                s.name as supplier_name,
                sl.name as source_location_name,
                dl.name as dest_location_name
            FROM receipts r
            LEFT JOIN suppliers s ON r.supplier_id = s.id
            LEFT JOIN locations sl ON r.source_location_id = sl.id
            LEFT JOIN locations dl ON r.dest_location_id = dl.id
            WHERE r.id = $1
        `, [id]);

        if (receiptResult.rows.length === 0) {
            return res.status(404).json({ message: 'Receipt not found' });
        }

        // Get receipt lines
        const linesResult = await pool.query(`
            SELECT 
                rl.*,
                p.name as product_name,
                p.sku,
                p.uom as product_uom
            FROM receipt_lines rl
            JOIN products p ON rl.product_id = p.id
            WHERE rl.receipt_id = $1
        `, [id]);

        const receipt = receiptResult.rows[0];
        receipt.lines = linesResult.rows;

        res.json(receipt);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create receipt
export const createReceipt = async (req: Request, res: Response) => {
    try {
        const { supplier_id, scheduled_date, notes, lines } = req.body;

        // Get default locations
        const suppliersLoc = await pool.query(
            `SELECT id FROM locations WHERE name = 'Suppliers' LIMIT 1`
        );
        const stockLoc = await pool.query(
            `SELECT id FROM locations WHERE name = 'Stock' LIMIT 1`
        );

        const receipt_number = await generateReceiptNumber();

        // Create receipt
        const receiptResult = await pool.query(`
            INSERT INTO receipts (
                receipt_number, supplier_id, source_location_id, 
                dest_location_id, scheduled_date, notes
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            receipt_number,
            supplier_id,
            suppliersLoc.rows[0].id,
            stockLoc.rows[0].id,
            scheduled_date || new Date(),
            notes
        ]);

        const receipt = receiptResult.rows[0];

        // Add lines if provided
        if (lines && lines.length > 0) {
            for (const line of lines) {
                await pool.query(`
                    INSERT INTO receipt_lines (
                        receipt_id, product_id, quantity_expected, uom
                    )
                    VALUES ($1, $2, $3, $4)
                `, [receipt.id, line.product_id, line.quantity_expected, line.uom]);
            }
        }

        res.status(201).json(receipt);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Add line to receipt
export const addReceiptLine = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { product_id, quantity_expected, uom } = req.body;

        // Check if receipt is in draft state
        const receiptCheck = await pool.query(
            'SELECT state FROM receipts WHERE id = $1',
            [id]
        );

        if (receiptCheck.rows[0].state !== 'draft') {
            return res.status(400).json({
                message: 'Cannot add lines to non-draft receipt'
            });
        }

        const result = await pool.query(`
            INSERT INTO receipt_lines (receipt_id, product_id, quantity_expected, uom)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [id, product_id, quantity_expected, uom]);

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Confirm receipt (creates stock moves)
export const confirmReceipt = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        // Get receipt
        const receiptResult = await client.query(
            'SELECT * FROM receipts WHERE id = $1',
            [id]
        );

        if (receiptResult.rows.length === 0) {
            throw new Error('Receipt not found');
        }

        const receipt = receiptResult.rows[0];

        if (receipt.state !== 'draft') {
            throw new Error('Receipt already confirmed');
        }

        // Get receipt lines
        const linesResult = await client.query(
            'SELECT * FROM receipt_lines WHERE receipt_id = $1',
            [id]
        );

        // Create stock moves for each line
        for (const line of linesResult.rows) {
            const moveResult = await client.query(`
                INSERT INTO stock_moves (
                    product_id, source_location_id, dest_location_id,
                    quantity, uom, state, reference, reference_type
                )
                VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, 'receipt')
                RETURNING id
            `, [
                line.product_id,
                receipt.source_location_id,
                receipt.dest_location_id,
                line.quantity_expected,
                line.uom,
                receipt.receipt_number
            ]);

            // Link move to receipt line
            await client.query(
                'UPDATE receipt_lines SET stock_move_id = $1 WHERE id = $2',
                [moveResult.rows[0].id, line.id]
            );
        }

        // Update receipt state
        await client.query(
            `UPDATE receipts SET state = 'confirmed' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Receipt confirmed and stock moves created' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Validate receipt (executes stock moves)
export const validateReceipt = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { quantities_received } = req.body; // { line_id: quantity }

        // Get receipt
        const receiptResult = await client.query(
            'SELECT * FROM receipts WHERE id = $1',
            [id]
        );

        if (receiptResult.rows.length === 0) {
            throw new Error('Receipt not found');
        }

        const receipt = receiptResult.rows[0];

        if (receipt.state !== 'confirmed') {
            throw new Error('Receipt must be confirmed before validation');
        }

        // Get receipt lines with stock moves
        const linesResult = await client.query(`
            SELECT rl.*, sm.id as move_id
            FROM receipt_lines rl
            LEFT JOIN stock_moves sm ON rl.stock_move_id = sm.id
            WHERE rl.receipt_id = $1
        `, [id]);

        // Execute stock moves
        for (const line of linesResult.rows) {
            const qtyReceived = quantities_received?.[line.id] || line.quantity_expected;

            // Update quantity received
            await client.query(
                'UPDATE receipt_lines SET quantity_received = $1 WHERE id = $2',
                [qtyReceived, line.id]
            );

            if (line.move_id) {
                // Update move quantity
                await client.query(
                    'UPDATE stock_moves SET quantity = $1 WHERE id = $2',
                    [qtyReceived, line.move_id]
                );

                // Execute the move
                const move = await client.query(
                    'SELECT * FROM stock_moves WHERE id = $1',
                    [line.move_id]
                );

                // Increase stock in destination location
                await client.query(`
                    INSERT INTO stock_quants (product_id, location_id, quantity)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (product_id, location_id)
                    DO UPDATE SET quantity = stock_quants.quantity + $3
                `, [move.rows[0].product_id, move.rows[0].dest_location_id, qtyReceived]);

                // Mark move as done
                await client.query(
                    `UPDATE stock_moves SET state = 'done', date_done = NOW() WHERE id = $1`,
                    [line.move_id]
                );
            }
        }

        // Update receipt state
        await client.query(
            `UPDATE receipts SET state = 'done', effective_date = NOW() WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Receipt validated and stock updated' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Cancel receipt
export const cancelReceipt = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        // Cancel associated stock moves
        await client.query(`
            UPDATE stock_moves 
            SET state = 'cancelled'
            WHERE reference = (SELECT receipt_number FROM receipts WHERE id = $1)
        `, [id]);

        // Update receipt state
        await client.query(
            `UPDATE receipts SET state = 'cancelled' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Receipt cancelled' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};
