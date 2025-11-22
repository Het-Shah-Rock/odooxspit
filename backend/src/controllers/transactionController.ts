import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get all transactions with product details
export const getTransactions = async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT 
                t.id,
                t.product_id,
                t.type,
                t.quantity,
                t.unit_price,
                t.total_amount,
                t.notes,
                t.created_at,
                p.name as product_name,
                p.category as product_category
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            ORDER BY t.created_at DESC
        `);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get single transaction by ID
export const getTransactionById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT 
                t.id,
                t.product_id,
                t.type,
                t.quantity,
                t.unit_price,
                t.total_amount,
                t.notes,
                t.created_at,
                p.name as product_name,
                p.category as product_category
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            WHERE t.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        res.json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create new transaction and update product quantity
export const createTransaction = async (req: Request, res: Response) => {
    try {
        const { product_id, type, quantity, unit_price, notes } = req.body;

        // Calculate total amount
        const total_amount = unit_price ? (quantity * unit_price).toFixed(2) : null;

        // Start transaction
        await pool.query('BEGIN');

        // Insert transaction
        const transactionResult = await pool.query(
            `INSERT INTO transactions (product_id, type, quantity, unit_price, total_amount, notes)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [product_id, type, quantity, unit_price, total_amount, notes]
        );

        // Update product quantity based on transaction type
        let quantityChange = 0;
        if (type === 'purchase' || type === 'adjustment') {
            quantityChange = quantity;
        } else if (type === 'sale') {
            quantityChange = -quantity;
        }

        await pool.query(
            'UPDATE products SET quantity = quantity + $1 WHERE id = $2',
            [quantityChange, product_id]
        );

        // Commit transaction
        await pool.query('COMMIT');

        res.status(201).json(transactionResult.rows[0]);
    } catch (err: any) {
        await pool.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    }
};

// Delete transaction and revert product quantity
export const deleteTransaction = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        // Start transaction
        await pool.query('BEGIN');

        // Get transaction details before deleting
        const transactionResult = await pool.query(
            'SELECT * FROM transactions WHERE id = $1',
            [id]
        );

        if (transactionResult.rows.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ message: 'Transaction not found' });
        }

        const transaction = transactionResult.rows[0];

        // Revert product quantity
        let quantityChange = 0;
        if (transaction.type === 'purchase' || transaction.type === 'adjustment') {
            quantityChange = -transaction.quantity;
        } else if (transaction.type === 'sale') {
            quantityChange = transaction.quantity;
        }

        await pool.query(
            'UPDATE products SET quantity = quantity + $1 WHERE id = $2',
            [quantityChange, transaction.product_id]
        );

        // Delete transaction
        await pool.query('DELETE FROM transactions WHERE id = $1', [id]);

        // Commit transaction
        await pool.query('COMMIT');

        res.json({ message: 'Transaction deleted successfully' });
    } catch (err: any) {
        await pool.query('ROLLBACK');
        res.status(500).json({ message: err.message });
    }
};
