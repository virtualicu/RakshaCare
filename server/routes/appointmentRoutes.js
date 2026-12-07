import express from 'express';
import { 
    requestAppointment, 
    getMyAppointments, 
    updateAppointmentStatus,
    getAvailableSlots,
    confirmAppointment
} from '../controllers/appointmentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
    .post(requestAppointment)
    .get(getMyAppointments);

router.get('/slots', getAvailableSlots);

router.put('/:id/confirm', confirmAppointment);

router.route('/:id')
    .put(updateAppointmentStatus);

export default router;
