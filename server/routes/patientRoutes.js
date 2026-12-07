import express from 'express';
import { protect, restrictTo } from '../middleware/authMiddleware.js';
import { checkPatientAccess } from '../middleware/accessMiddleware.js';
import { getPatients, createPatient, updatePatient, getPatientById, getMyPatientRecord, getPatientHistory } from '../controllers/patientController.js';
import validate, { patientSchema, updatePatientSchema } from '../middleware/validationMiddleware.js';

const router = express.Router();

router.route('/me').get(protect, restrictTo('Patient'), getMyPatientRecord);

router.route('/')
    .get(protect, restrictTo('Doctor', 'Admin'), getPatients)
    .post(protect, restrictTo('Doctor', 'Admin'), validate(patientSchema), createPatient);

router.route('/:id')
    // checkPatientAccess middleware ensures ownership/assignment before controller runs
    .get(protect, checkPatientAccess, getPatientById)
    .put(protect, restrictTo('Doctor', 'Admin'), checkPatientAccess, validate(updatePatientSchema), updatePatient);

router.route('/:id/history').get(protect, checkPatientAccess, getPatientHistory);

export default router;
