import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { upload, uploadFile, getFiles } from '../controllers/fileController.js';

const router = express.Router();

router.post('/upload', protect, upload, uploadFile);
router.get('/:patientId', protect, getFiles);

export default router;
