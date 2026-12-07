import express from 'express';
import { getMyPatients, updateAlertPreferences, getAlerts } from '../controllers/doctorController.js';
import { protect, doctor } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/my-patients').get(protect, doctor, getMyPatients);
router.route('/alert-preference').patch(protect, doctor, updateAlertPreferences);
router.route('/alerts').get(protect, doctor, getAlerts);

export default router;
