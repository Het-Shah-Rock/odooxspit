"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = void 0;
const db_1 = require("../config/db");
const getDashboardStats = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Total Stock Value
        const totalValueResult = yield db_1.pool.query('SELECT SUM(quantity * price) as total_value FROM products');
        const totalValue = totalValueResult.rows[0].total_value || 0;
        // Total Products Count
        const totalProductsResult = yield db_1.pool.query('SELECT COUNT(*) as total_products FROM products');
        const totalProducts = totalProductsResult.rows[0].total_products || 0;
        // Low Stock Products (e.g., quantity < 10)
        const lowStockResult = yield db_1.pool.query('SELECT COUNT(*) as low_stock FROM products WHERE quantity < 10');
        const lowStock = lowStockResult.rows[0].low_stock || 0;
        // Recent Products
        const recentProductsResult = yield db_1.pool.query('SELECT * FROM products ORDER BY created_at DESC LIMIT 5');
        const recentProducts = recentProductsResult.rows;
        res.json({
            totalValue: parseFloat(totalValue),
            totalProducts: parseInt(totalProducts),
            lowStock: parseInt(lowStock),
            recentProducts
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
});
exports.getDashboardStats = getDashboardStats;
