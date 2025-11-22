import { Request, Response } from 'express';
import { pool } from '../config/db';

export const getDashboardStats = async (req: Request, res: Response) => {
    try {
        // Total Stock Value
        const totalValueResult = await pool.query('SELECT SUM(quantity * price) as total_value FROM products');
        const totalValue = totalValueResult.rows[0].total_value || 0;

        // Total Products Count
        const totalProductsResult = await pool.query('SELECT COUNT(*) as total_products FROM products');
        const totalProducts = totalProductsResult.rows[0].total_products || 0;

        // Low Stock Products (e.g., quantity < 10)
        const lowStockResult = await pool.query('SELECT COUNT(*) as low_stock FROM products WHERE quantity < 10');
        const lowStock = lowStockResult.rows[0].low_stock || 0;

        // Recent Products
        const recentProductsResult = await pool.query('SELECT * FROM products ORDER BY created_at DESC LIMIT 5');
        const recentProducts = recentProductsResult.rows;

        res.json({
            totalValue: parseFloat(totalValue),
            totalProducts: parseInt(totalProducts),
            lowStock: parseInt(lowStock),
            recentProducts
        });
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};
