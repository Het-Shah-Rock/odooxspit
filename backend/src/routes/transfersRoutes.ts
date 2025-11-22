import express from 'express';
import {
    getTransfers,
    getTransferById,
    createTransfer,
    addTransferLine,
    confirmTransfer,
    validateTransfer,
    cancelTransfer,
} from '../controllers/transfersController';

const router = express.Router();

router.get('/', getTransfers);
router.get('/:id', getTransferById);
router.post('/', createTransfer);
router.post('/:id/lines', addTransferLine);
router.post('/:id/confirm', confirmTransfer);
router.post('/:id/validate', validateTransfer);
router.post('/:id/cancel', cancelTransfer);

export default router;
