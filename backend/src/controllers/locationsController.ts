import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get all locations
export const getLocations = async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT l.*, 
                   (SELECT COUNT(*) FROM stock_quants sq WHERE sq.location_id = l.id) as product_count
            FROM locations l
            WHERE is_active = true
            ORDER BY type, name
        `);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get location by ID
export const getLocationById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'SELECT * FROM locations WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Location not found' });
        }

        res.json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get stock in a location
export const getLocationStock = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const result = await pool.query(`
            SELECT 
                sq.id,
                sq.product_id,
                p.name as product_name,
                p.sku,
                p.uom,
                sq.quantity,
                sq.reserved_quantity,
                (sq.quantity - sq.reserved_quantity) as available_quantity
            FROM stock_quants sq
            JOIN products p ON sq.product_id = p.id
            WHERE sq.location_id = $1 AND sq.quantity > 0
            ORDER BY p.name
        `, [id]);

        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Create location
export const createLocation = async (req: Request, res: Response) => {
    try {
        const { name, type, parent_id } = req.body;

        const result = await pool.query(
            `INSERT INTO locations (name, type, parent_id) 
             VALUES ($1, $2, $3) 
             RETURNING *`,
            [name, type, parent_id || null]
        );

        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Update location
export const updateLocation = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, type, parent_id, is_active } = req.body;

        const result = await pool.query(
            `UPDATE locations 
             SET name = $1, type = $2, parent_id = $3, is_active = $4
             WHERE id = $5
             RETURNING *`,
            [name, type, parent_id || null, is_active, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Location not found' });
        }

        res.json(result.rows[0]);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Deactivate location
export const deleteLocation = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        // Check if location has stock
        const stockCheck = await pool.query(
            'SELECT COUNT(*) FROM stock_quants WHERE location_id = $1 AND quantity > 0',
            [id]
        );

        if (parseInt(stockCheck.rows[0].count) > 0) {
            return res.status(400).json({
                message: 'Cannot delete location with stock. Please move stock first.'
            });
        }

        // Deactivate instead of delete
        await pool.query(
            'UPDATE locations SET is_active = false WHERE id = $1',
            [id]
        );

        res.json({ message: 'Location deactivated successfully' });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};
