import express from 'express';
import {
    getDeliveries,
    getDeliveryById,
    createDelivery,
    addDeliveryLine,
    confirmDelivery,
    validateDelivery,
    cancelDelivery,
} from '../controllers/deliveriesController';

const router = express.Router();

router.get('/', getDeliveries);
router.get('/:id', getDeliveryById);
router.post('/', createDelivery);
router.post('/:id/lines', addDeliveryLine);
router.post('/:id/confirm', confirmDelivery);
router.post('/:id/validate', validateDelivery);
router.post('/:id/cancel', cancelDelivery);

export default router;
