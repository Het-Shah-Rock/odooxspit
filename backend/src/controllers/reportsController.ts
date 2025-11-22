import type { Request, Response } from 'express';
import { pool } from '../config/db';

// Get inventory summary
export const getInventorySummary = async (req: Request, res: Response) => {
    try {
        // Total products and value
        const summaryResult = await pool.query(`
            SELECT 
                COUNT(*) as total_products,
                COALESCE(SUM(price * quantity), 0) as total_value,
                COUNT(CASE WHEN quantity < 20 THEN 1 END) as low_stock_count
            FROM products
        `);

        // Category breakdown
        const categoryResult = await pool.query(`
            SELECT 
                category,
                COUNT(*) as product_count,
                SUM(quantity) as total_quantity,
                SUM(price * quantity) as category_value
            FROM products
            GROUP BY category
            ORDER BY category_value DESC
        `);

        // Supplier breakdown
        const supplierResult = await pool.query(`
            SELECT 
                s.id,
                s.name,
                COUNT(p.id) as product_count,
                COALESCE(SUM(p.price * p.quantity), 0) as total_value
            FROM suppliers s
            LEFT JOIN products p ON s.id = p.supplier_id
            GROUP BY s.id, s.name
            ORDER BY total_value DESC
        `);

        res.json({
            summary: summaryResult.rows[0],
            categories: categoryResult.rows,
            suppliers: supplierResult.rows,
        });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get stock movements
export const getStockMovements = async (req: Request, res: Response) => {
    try {
        const { startDate, endDate } = req.query;

        let query = `
            SELECT 
                DATE(t.created_at) as date,
                t.type,
                COUNT(*) as transaction_count,
                SUM(t.quantity) as total_quantity,
                COALESCE(SUM(t.total_amount), 0) as total_amount
            FROM transactions t
        `;

        const params: any[] = [];
        if (startDate && endDate) {
            query += ` WHERE t.created_at BETWEEN $1 AND $2`;
            params.push(startDate, endDate);
        }

        query += `
            GROUP BY DATE(t.created_at), t.type
            ORDER BY date DESC, t.type
        `;

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get sales analysis
export const getSalesAnalysis = async (req: Request, res: Response) => {
    try {
        // Total sales
        const totalResult = await pool.query(`
            SELECT 
                COUNT(*) as total_sales,
                SUM(quantity) as total_quantity,
                COALESCE(SUM(total_amount), 0) as total_value
            FROM transactions
            WHERE type = 'sale'
        `);

        // Top selling products
        const topProductsResult = await pool.query(`
            SELECT 
                p.id,
                p.name,
                p.category,
                SUM(t.quantity) as total_sold,
                COALESCE(SUM(t.total_amount), 0) as total_revenue
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            WHERE t.type = 'sale'
            GROUP BY p.id, p.name, p.category
            ORDER BY total_revenue DESC
            LIMIT 10
        `);

        // Sales trends (last 30 days)
        const trendsResult = await pool.query(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as sales_count,
                SUM(quantity) as quantity_sold,
                COALESCE(SUM(total_amount), 0) as revenue
            FROM transactions
            WHERE type = 'sale' AND created_at >= NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `);

        res.json({
            total: totalResult.rows[0],
            topProducts: topProductsResult.rows,
            trends: trendsResult.rows,
        });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get purchase analysis
export const getPurchaseAnalysis = async (req: Request, res: Response) => {
    try {
        // Total purchases
        const totalResult = await pool.query(`
            SELECT 
                COUNT(*) as total_purchases,
                SUM(quantity) as total_quantity,
                COALESCE(SUM(total_amount), 0) as total_value
            FROM transactions
            WHERE type = 'purchase'
        `);

        // Top suppliers
        const topSuppliersResult = await pool.query(`
            SELECT 
                s.id,
                s.name,
                COUNT(t.id) as purchase_count,
                SUM(t.quantity) as total_quantity,
                COALESCE(SUM(t.total_amount), 0) as total_value
            FROM transactions t
            JOIN products p ON t.product_id = p.id
            JOIN suppliers s ON p.supplier_id = s.id
            WHERE t.type = 'purchase'
            GROUP BY s.id, s.name
            ORDER BY total_value DESC
            LIMIT 10
        `);

        // Purchase trends (last 30 days)
        const trendsResult = await pool.query(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as purchase_count,
                SUM(quantity) as quantity_purchased,
                COALESCE(SUM(total_amount), 0) as cost
            FROM transactions
            WHERE type = 'purchase' AND created_at >= NOW() - INTERVAL '30 days'
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `);

        res.json({
            total: totalResult.rows[0],
            topSuppliers: topSuppliersResult.rows,
            trends: trendsResult.rows,
        });
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get low stock alerts
export const getLowStockAlerts = async (req: Request, res: Response) => {
    try {
        const threshold = parseInt(req.query.threshold as string) || 20;

        const result = await pool.query(
            `SELECT 
                p.id,
                p.name,
                p.category,
                p.quantity,
                p.price,
                s.name as supplier_name,
                s.email as supplier_email,
                s.phone as supplier_phone
            FROM products p
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            WHERE p.quantity < $1
            ORDER BY p.quantity ASC`,
            [threshold]
        );

        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

// Get supplier performance
export const getSupplierPerformance = async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT 
                s.id,
                s.name,
                COUNT(DISTINCT p.id) as product_count,
                COUNT(t.id) as transaction_count,
                COALESCE(SUM(CASE WHEN t.type = 'purchase' THEN t.total_amount END), 0) as total_purchases,
                COALESCE(SUM(p.price * p.quantity), 0) as inventory_value
            FROM suppliers s
            LEFT JOIN products p ON s.id = p.supplier_id
            LEFT JOIN transactions t ON p.id = t.product_id
            GROUP BY s.id, s.name
            ORDER BY total_purchases DESC
        `);

        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};
