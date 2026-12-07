import express from 'express';
import { authUser, registerUser, createDoctor, getDoctors, createPatientUser, updateUserProfile, logoutUser, getUserProfile } from '../controllers/authController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', authUser);
router.post('/register', registerUser);
router.post('/logout', logoutUser); // New logout route

router.route('/doctors')
    .post(protect, restrictTo('Admin'), createDoctor)
    .get(protect, getDoctors);

router.post('/patients', protect, restrictTo('Doctor', 'Admin'), createPatientUser);
router.route('/profile')
    .put(protect, updateUserProfile)
    .get(protect, getUserProfile);

export default router;
