import express from 'express';
import {
    getReceipts,
    getReceiptById,
    createReceipt,
    addReceiptLine,
    confirmReceipt,
    validateReceipt,
    cancelReceipt,
} from '../controllers/receiptsController';

const router = express.Router();

router.get('/', getReceipts);
router.get('/:id', getReceiptById);
router.post('/', createReceipt);
router.post('/:id/lines', addReceiptLine);
router.post('/:id/confirm', confirmReceipt);
router.post('/:id/validate', validateReceipt);
router.post('/:id/cancel', cancelReceipt);

export default router;
