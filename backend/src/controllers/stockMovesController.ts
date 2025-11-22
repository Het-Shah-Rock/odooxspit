import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get all stock moves
export const getStockMoves = async (req: Request, res: Response) => {
    try {
        const { product_id, location_id, state } = req.query;

        let query = `
            SELECT 
                sm.*,
                p.name as product_name,
                p.sku,
                sl.name as source_location_name,
                dl.name as dest_location_name
            FROM stock_moves sm
            JOIN products p ON sm.product_id = p.id
            LEFT JOIN locations sl ON sm.source_location_id = sl.id
            LEFT JOIN locations dl ON sm.dest_location_id = dl.id
            WHERE 1=1
        `;

        const params: any[] = [];
        let paramCount = 1;

        if (product_id) {
            query += ` AND sm.product_id = $${paramCount}`;
            params.push(product_id);
            paramCount++;
        }

        if (location_id) {
            query += ` AND (sm.source_location_id = $${paramCount} OR sm.dest_location_id = $${paramCount})`;
            params.push(location_id);
            paramCount++;
        }

        if (state) {
            query += ` AND sm.state = $${paramCount}`;
            params.push(state);
            paramCount++;
        }

        query += ' ORDER BY sm.created_at DESC LIMIT 100';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get moves for a specific product
export const getProductMoves = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const result = await pool.query(`
            SELECT 
                sm.*,
                sl.name as source_location_name,
                dl.name as dest_location_name
            FROM stock_moves sm
            LEFT JOIN locations sl ON sm.source_location_id = sl.id
            LEFT JOIN locations dl ON sm.dest_location_id = dl.id
            WHERE sm.product_id = $1
            ORDER BY sm.created_at DESC
        `, [id]);

        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Execute a stock move
export const executeStockMove = async (moveId: number) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Get move details
        const moveResult = await client.query(
            'SELECT * FROM stock_moves WHERE id = $1',
            [moveId]
        );

        if (moveResult.rows.length === 0) {
            throw new Error('Stock move not found');
        }

        const move = moveResult.rows[0];

        if (move.state === 'done') {
            throw new Error('Move already executed');
        }

        // Decrease from source location
        if (move.source_location_id) {
            await client.query(`
                UPDATE stock_quants
                SET quantity = quantity - $1
                WHERE product_id = $2 AND location_id = $3
            `, [move.quantity, move.product_id, move.source_location_id]);
        }

        // Increase in destination location
        if (move.dest_location_id) {
            await client.query(`
                INSERT INTO stock_quants (product_id, location_id, quantity)
                VALUES ($1, $2, $3)
                ON CONFLICT (product_id, location_id)
                DO UPDATE SET quantity = stock_quants.quantity + $3
            `, [move.product_id, move.dest_location_id, move.quantity]);
        }

        // Update move state
        await client.query(`
            UPDATE stock_moves
            SET state = 'done', date_done = NOW()
            WHERE id = $1
        `, [moveId]);

        await client.query('COMMIT');

        return { success: true, message: 'Stock move executed successfully' };
    } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

// Create stock move
export const createStockMove = async (req: Request, res: Response) => {
    try {
        const {
            product_id,
            source_location_id,
            dest_location_id,
            quantity,
            uom,
            reference,
            reference_type,
            date_expected
        } = req.body;

        const result = await pool.query(`
            INSERT INTO stock_moves (
                product_id, source_location_id, dest_location_id,
                quantity, uom, reference, reference_type, date_expected
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [
            product_id, source_location_id, dest_location_id,
            quantity, uom, reference, reference_type, date_expected
        ]);

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Confirm stock move
export const confirmStockMove = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        await pool.query(
            `UPDATE stock_moves SET state = 'confirmed' WHERE id = $1`,
            [id]
        );

        res.json({ message: 'Stock move confirmed' });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Validate and execute stock move
export const validateStockMove = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const result = await executeStockMove(parseInt(id));
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Cancel stock move
export const cancelStockMove = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        await pool.query(
            `UPDATE stock_moves SET state = 'cancelled' WHERE id = $1`,
            [id]
        );

        res.json({ message: 'Stock move cancelled' });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};
