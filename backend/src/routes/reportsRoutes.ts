import express from 'express';
import {
    getInventorySummary,
    getStockMovements,
    getSalesAnalysis,
    getPurchaseAnalysis,
    getLowStockAlerts,
    getSupplierPerformance,
} from '../controllers/reportsController';

const router = express.Router();

router.get('/inventory-summary', getInventorySummary);
router.get('/stock-movements', getStockMovements);
router.get('/sales-analysis', getSalesAnalysis);
router.get('/purchase-analysis', getPurchaseAnalysis);
router.get('/low-stock-alerts', getLowStockAlerts);
router.get('/supplier-performance', getSupplierPerformance);

export default router;
