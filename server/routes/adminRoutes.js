import express from 'express';
import { 
    getStats, 
    getSystemHealth, 
    getAllDoctors, 
    updateDoctorStatus, 
    getAuditLogs,
    getAllPatients
} from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(admin);

router.get('/stats', getStats);
router.get('/system-health', getSystemHealth);
router.get('/doctors', getAllDoctors);
router.put('/doctors/:id', updateDoctorStatus);
router.get('/audit-logs', getAuditLogs);
router.get('/patients', getAllPatients);

export default router;
