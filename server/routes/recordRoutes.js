import express from 'express';
import { getRecordsByPatient, addRecord } from '../controllers/recordController.js';

const router = express.Router();

router.route('/').post(addRecord);
router.route('/:patientId').get(getRecordsByPatient);

export default router;
