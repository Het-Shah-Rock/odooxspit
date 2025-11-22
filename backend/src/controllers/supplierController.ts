import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get all suppliers
export const getSuppliers = async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT * FROM suppliers ORDER BY name ASC
        `);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get single supplier by ID
export const getSupplierById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'SELECT * FROM suppliers WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        res.json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get all products from a supplier
export const getSupplierProducts = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'SELECT * FROM products WHERE supplier_id = $1 ORDER BY name ASC',
            [id]
        );
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create new supplier
export const createSupplier = async (req: Request, res: Response) => {
    try {
        const { name, contact_person, email, phone, address } = req.body;

        const result = await pool.query(
            `INSERT INTO suppliers (name, contact_person, email, phone, address)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, contact_person, email, phone, address]
        );

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Update supplier
export const updateSupplier = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, contact_person, email, phone, address } = req.body;

        const result = await pool.query(
            `UPDATE suppliers 
             SET name = $1, contact_person = $2, email = $3, phone = $4, address = $5
             WHERE id = $6
             RETURNING *`,
            [name, contact_person, email, phone, address, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        res.json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Delete supplier
export const deleteSupplier = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM suppliers WHERE id = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        res.json({ message: 'Supplier deleted successfully' });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};
