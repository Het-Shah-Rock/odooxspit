import express from 'express';
import {
    getLocations,
    getLocationById,
    getLocationStock,
    createLocation,
    updateLocation,
    deleteLocation,
} from '../controllers/locationsController';

const router = express.Router();

router.get('/', getLocations);
router.get('/:id', getLocationById);
router.get('/:id/stock', getLocationStock);
router.post('/', createLocation);
router.put('/:id', updateLocation);
router.delete('/:id', deleteLocation);

export default router;
