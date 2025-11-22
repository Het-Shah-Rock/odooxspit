import express from 'express';
import {
    getStockMoves,
    getProductMoves,
    createStockMove,
    confirmStockMove,
    validateStockMove,
    cancelStockMove,
} from '../controllers/stockMovesController';

const router = express.Router();

router.get('/', getStockMoves);
router.get('/product/:id', getProductMoves);
router.post('/', createStockMove);
router.post('/:id/confirm', confirmStockMove);
router.post('/:id/validate', validateStockMove);
router.post('/:id/cancel', cancelStockMove);

export default router;
