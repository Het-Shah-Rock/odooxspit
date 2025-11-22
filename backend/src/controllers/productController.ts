import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get all products
export const getProducts = async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT 
                p.*,
                s.name as supplier_name
            FROM products p
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            ORDER BY p.name ASC
        `);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get single product
export const getProductById = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Product not found' });
            return;
        }
        res.json(result.rows[0]);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

// Create product
export const createProduct = async (req: Request, res: Response) => {
    const { name, quantity, price, category, supplier_id } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO products (name, quantity, price, category, supplier_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [name, quantity, price, category, supplier_id || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

// Update product
export const updateProduct = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, quantity, price, category, supplier_id } = req.body;
    try {
        const result = await pool.query(
            'UPDATE products SET name = $1, quantity = $2, price = $3, category = $4, supplier_id = $5 WHERE id = $6 RETURNING *',
            [name, quantity, price, category, supplier_id || null, id]
        );
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Product not found' });
            return;
        }
        res.json(result.rows[0]);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

// Delete product
export const deleteProduct = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Product not found' });
            return;
        }
        res.json({ message: 'Product deleted successfully' });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};
