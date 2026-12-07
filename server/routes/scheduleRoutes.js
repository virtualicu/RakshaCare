import express from 'express';
import { getMySchedule, updateMySchedule } from '../controllers/scheduleController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/my')
    .get(protect, restrictTo('Doctor', 'Admin'), getMySchedule)
    .put(protect, restrictTo('Doctor', 'Admin'), updateMySchedule);

export default router;
