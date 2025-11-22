import express from 'express';
import {
    getSuppliers,
    getSupplierById,
    getSupplierProducts,
    createSupplier,
    updateSupplier,
    deleteSupplier,
} from '../controllers/supplierController';

const router = express.Router();

router.get('/', getSuppliers);
router.get('/:id', getSupplierById);
router.get('/:id/products', getSupplierProducts);
router.post('/', createSupplier);
router.put('/:id', updateSupplier);
router.delete('/:id', deleteSupplier);

export default router;
