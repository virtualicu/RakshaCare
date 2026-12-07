import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { checkPatientAccess } from '../middleware/accessMiddleware.js'; // We can reuse this logic but might need slight adaptation if param name differs
import { getVitalHistory, logVital, getHealthHistory } from '../controllers/vitalController.js';

const router = express.Router();

// Access check middleware wrapper to map :patientId to what checkPatientAccess expects if needed
// checkPatientAccess expects req.params.id to be the patient ID. 
// So we will use :id parameter in the route.

router.route('/:id') // :id is patientId
    .get(protect, checkPatientAccess, getVitalHistory);

router.route('/history/:id')
    .get(protect, getHealthHistory);

router.route('/')
    .post(protect, logVital); // Assuming internal or doctor posts this

export default router;
