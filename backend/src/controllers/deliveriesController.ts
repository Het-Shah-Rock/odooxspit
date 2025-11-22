import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Generate delivery number
const generateDeliveryNumber = async (): Promise<string> => {
    const result = await pool.query('SELECT COUNT(*) FROM deliveries');
    const count = parseInt(result.rows[0].count) + 1;
    return `DEL-${new Date().getFullYear()}-${String(count).padStart(5, '0')}`;
};

// Get all deliveries
export const getDeliveries = async (req: Request, res: Response) => {
    try {
        const { state } = req.query;

        let query = `
            SELECT 
                d.*,
                sl.name as source_location_name,
                dl.name as dest_location_name,
                COUNT(dln.id) as line_count
            FROM deliveries d
            LEFT JOIN locations sl ON d.source_location_id = sl.id
            LEFT JOIN locations dl ON d.dest_location_id = dl.id
            LEFT JOIN delivery_lines dln ON d.id = dln.delivery_id
            WHERE 1=1
        `;

        const params: any[] = [];

        if (state) {
            query += ` AND d.state = $1`;
            params.push(state);
        }

        query += ' GROUP BY d.id, sl.name, dl.name ORDER BY d.created_at DESC';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get delivery by ID with lines
export const getDeliveryById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const deliveryResult = await pool.query(`
            SELECT 
                d.*,
                sl.name as source_location_name,
                dl.name as dest_location_name
            FROM deliveries d
            LEFT JOIN locations sl ON d.source_location_id = sl.id
            LEFT JOIN locations dl ON d.dest_location_id = dl.id
            WHERE d.id = $1
        `, [id]);

        if (deliveryResult.rows.length === 0) {
            return res.status(404).json({ message: 'Delivery not found' });
        }

        const linesResult = await pool.query(`
            SELECT 
                dl.*,
                p.name as product_name,
                p.sku,
                p.uom as product_uom
            FROM delivery_lines dl
            JOIN products p ON dl.product_id = p.id
            WHERE dl.delivery_id = $1
        `, [id]);

        const delivery = deliveryResult.rows[0];
        delivery.lines = linesResult.rows;

        res.json(delivery);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create delivery
export const createDelivery = async (req: Request, res: Response) => {
    try {
        const { customer_name, customer_address, scheduled_date, notes, lines } = req.body;

        const stockLoc = await pool.query(
            `SELECT id FROM locations WHERE name = 'Stock' LIMIT 1`
        );
        const customersLoc = await pool.query(
            `SELECT id FROM locations WHERE name = 'Customers' LIMIT 1`
        );

        const delivery_number = await generateDeliveryNumber();

        const deliveryResult = await pool.query(`
            INSERT INTO deliveries (
                delivery_number, customer_name, customer_address,
                source_location_id, dest_location_id, scheduled_date, notes
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `, [
            delivery_number,
            customer_name,
            customer_address,
            stockLoc.rows[0].id,
            customersLoc.rows[0].id,
            scheduled_date || new Date(),
            notes
        ]);

        const delivery = deliveryResult.rows[0];

        if (lines && lines.length > 0) {
            for (const line of lines) {
                await pool.query(`
                    INSERT INTO delivery_lines (
                        delivery_id, product_id, quantity_ordered, uom
                    )
                    VALUES ($1, $2, $3, $4)
                `, [delivery.id, line.product_id, line.quantity_ordered, line.uom]);
            }
        }

        res.status(201).json(delivery);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Add line to delivery
export const addDeliveryLine = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { product_id, quantity_ordered, uom } = req.body;

        const deliveryCheck = await pool.query(
            'SELECT state FROM deliveries WHERE id = $1',
            [id]
        );

        if (deliveryCheck.rows[0].state !== 'draft') {
            return res.status(400).json({
                message: 'Cannot add lines to non-draft delivery'
            });
        }

        const result = await pool.query(`
            INSERT INTO delivery_lines (delivery_id, product_id, quantity_ordered, uom)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [id, product_id, quantity_ordered, uom]);

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Confirm delivery (reserves stock and creates moves)
export const confirmDelivery = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        const deliveryResult = await client.query(
            'SELECT * FROM deliveries WHERE id = $1',
            [id]
        );

        if (deliveryResult.rows.length === 0) {
            throw new Error('Delivery not found');
        }

        const delivery = deliveryResult.rows[0];

        if (delivery.state !== 'draft') {
            throw new Error('Delivery already confirmed');
        }

        const linesResult = await client.query(
            'SELECT * FROM delivery_lines WHERE delivery_id = $1',
            [id]
        );

        // Check stock availability and reserve
        for (const line of linesResult.rows) {
            const stockCheck = await client.query(`
                SELECT quantity, reserved_quantity
                FROM stock_quants
                WHERE product_id = $1 AND location_id = $2
            `, [line.product_id, delivery.source_location_id]);

            if (stockCheck.rows.length === 0) {
                throw new Error(`Product ${line.product_id} not available in stock`);
            }

            const available = stockCheck.rows[0].quantity - stockCheck.rows[0].reserved_quantity;

            if (available < line.quantity_ordered) {
                throw new Error(`Insufficient stock for product ${line.product_id}`);
            }

            // Reserve stock
            await client.query(`
                UPDATE stock_quants
                SET reserved_quantity = reserved_quantity + $1
                WHERE product_id = $2 AND location_id = $3
            `, [line.quantity_ordered, line.product_id, delivery.source_location_id]);

            // Create stock move
            const moveResult = await client.query(`
                INSERT INTO stock_moves (
                    product_id, source_location_id, dest_location_id,
                    quantity, uom, state, reference, reference_type
                )
                VALUES ($1, $2, $3, $4, $5, 'confirmed', $6, 'delivery')
                RETURNING id
            `, [
                line.product_id,
                delivery.source_location_id,
                delivery.dest_location_id,
                line.quantity_ordered,
                line.uom,
                delivery.delivery_number
            ]);

            await client.query(
                'UPDATE delivery_lines SET stock_move_id = $1 WHERE id = $2',
                [moveResult.rows[0].id, line.id]
            );
        }

        await client.query(
            `UPDATE deliveries SET state = 'ready' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Delivery confirmed and stock reserved' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Validate delivery (executes moves and unreserves)
export const validateDelivery = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { quantities_done } = req.body;

        const deliveryResult = await client.query(
            'SELECT * FROM deliveries WHERE id = $1',
            [id]
        );

        if (deliveryResult.rows.length === 0) {
            throw new Error('Delivery not found');
        }

        const delivery = deliveryResult.rows[0];

        if (delivery.state !== 'ready') {
            throw new Error('Delivery must be confirmed before validation');
        }

        const linesResult = await client.query(`
            SELECT dl.*, sm.id as move_id
            FROM delivery_lines dl
            LEFT JOIN stock_moves sm ON dl.stock_move_id = sm.id
            WHERE dl.delivery_id = $1
        `, [id]);

        for (const line of linesResult.rows) {
            const qtyDone = quantities_done?.[line.id] || line.quantity_ordered;

            await client.query(
                'UPDATE delivery_lines SET quantity_done = $1 WHERE id = $2',
                [qtyDone, line.id]
            );

            if (line.move_id) {
                await client.query(
                    'UPDATE stock_moves SET quantity = $1 WHERE id = $2',
                    [qtyDone, line.move_id]
                );

                const move = await client.query(
                    'SELECT * FROM stock_moves WHERE id = $1',
                    [line.move_id]
                );

                // Unreserve and decrease stock
                await client.query(`
                    UPDATE stock_quants
                    SET quantity = quantity - $1,
                        reserved_quantity = reserved_quantity - $2
                    WHERE product_id = $3 AND location_id = $4
                `, [qtyDone, line.quantity_ordered, move.rows[0].product_id, move.rows[0].source_location_id]);

                await client.query(
                    `UPDATE stock_moves SET state = 'done', date_done = NOW() WHERE id = $1`,
                    [line.move_id]
                );
            }
        }

        await client.query(
            `UPDATE deliveries SET state = 'done', effective_date = NOW() WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Delivery validated and stock updated' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};

// Cancel delivery
export const cancelDelivery = async (req: Request, res: Response) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;

        const delivery = await client.query(
            'SELECT * FROM deliveries WHERE id = $1',
            [id]
        );

        if (delivery.rows[0].state === 'ready') {
            // Unreserve stock
            const lines = await client.query(
                'SELECT * FROM delivery_lines WHERE delivery_id = $1',
                [id]
            );

            for (const line of lines.rows) {
                await client.query(`
                    UPDATE stock_quants
                    SET reserved_quantity = reserved_quantity - $1
                    WHERE product_id = $2 AND location_id = $3
                `, [line.quantity_ordered, line.product_id, delivery.rows[0].source_location_id]);
            }
        }

        await client.query(`
            UPDATE stock_moves 
            SET state = 'cancelled'
            WHERE reference = $1
        `, [delivery.rows[0].delivery_number]);

        await client.query(
            `UPDATE deliveries SET state = 'cancelled' WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');

        res.json({ message: 'Delivery cancelled' });
    } catch (err: any) {
        await client.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    } finally {
        client.release();
    }
};
