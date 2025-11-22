import express from 'express';
import { getDashboardStats } from '../controllers/dashboardController';
// import { protect } from '../middleware/authMiddleware'; // TODO: Add auth middleware later

const router = express.Router();

router.get('/stats', getDashboardStats);

export default router;
