import Patient from '../models/patientModel.js';
import { logAudit } from '../utils/auditService.js';
import * as activityService from '../services/activityLogService.js';

// @desc    Get all patients
// @route   GET /api/patients
// @access  Private
const getPatients = async (req, res) => {
    try {
        let query = { isActive: true };

        // If user is a Doctor, only show their patients
        if (req.user && req.user.role === 'Doctor') {
            query.primaryDoctor = req.user._id;
        }

        // Admin sees all, Patients should use /me
        if (req.user && req.user.role === 'Patient') {
            return res.status(403).json({ message: 'Patients should use /api/patients/me' });
        }

        // If search term is provided
        if (req.query.search) {
            const searchRegex = new RegExp(req.query.search, 'i');
            query.$or = [{ name: searchRegex }, { bedNumber: searchRegex }];
        }

        const patients = await Patient.find(query)
            .populate('primaryDoctor', 'name')
            .populate('user', 'name email')
            .sort({ createdAt: -1 });
        res.json(patients);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get current patient's record
// @route   GET /api/patients/me
// @access  Private/Patient
const getMyPatientRecord = async (req, res) => {
    try {
        const patient = await Patient.findOne({ user: req.user._id })
            .populate('primaryDoctor', 'name');
        if (patient) {
            const appointment = await import('../models/appointmentModel.js').then(m =>
                m.default.findOne({ patient: patient.user, status: 'Approved' }).sort({ date: 1, time: 1 })
            );
            // Append next appointment if exists
            const patientObj = patient.toObject();
            patientObj.nextAppointment = appointment;

            res.json(patientObj);
        } else {
            res.status(404).json({ message: 'Patient record not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create new patient
// @route   POST /api/patients
// @access  Private
const createPatient = async (req, res) => {
    const { name, age, gender, diagnosis, bedNumber, status, primaryDoctor, email } = req.body;

    try {
        const patientExists = await Patient.findOne({ bedNumber });

        if (patientExists) {
            res.status(400).json({ message: 'Bed already occupied' });
            return;
        }

        // Auto-create User account
        const User = (await import('../models/userModel.js')).default;
        const patientEmail = email || `patient${Date.now()}@hospital.com`;
        const defaultPassword = 'Patient@123';

        let user = await User.findOne({ email: patientEmail });

        if (!user) {
            user = await User.create({
                name,
                email: patientEmail,
                password: defaultPassword,
                role: 'Patient'
            });
        }

        const patient = await Patient.create({
            user: user._id,
            name,
            age,
            gender,
            diagnosis,
            bedNumber,
            status,
            primaryDoctor: primaryDoctor || req.user._id
        });

        // Log Admission Activity
        await activityService.logActivity({
            userId: req.user._id,
            patientId: patient._id,
            activityType: 'patient_admitted',
            description: `Patient ${name} admitted to ICU Bed ${bedNumber}. Initial diagnosis: ${diagnosis || 'Not specified'}.`
        });

        // Return credentials so frontend can display them
        res.status(201).json({
            patient,
            credentials: { email: patientEmail, password: defaultPassword }
        });
    } catch (error) {
        console.error("Create Patient Error:", error);
        res.status(400).json({ message: error.message || 'Invalid patient data' });
    }
};

// @desc    Update patient status
// @route   PUT /api/patients/:id
// @access  Private
const updatePatient = async (req, res) => {
    const { status, diagnosis } = req.body;

    try {
        // req.patient is set by checkPatientAccess middleware if used
        const patient = req.patient || await Patient.findById(req.params.id);

        if (patient) {
            patient.status = status || patient.status;
            patient.diagnosis = diagnosis || patient.diagnosis;

            const updatedPatient = await patient.save();
            res.json(updatedPatient);
        } else {
            res.status(404).json({ message: 'Patient not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get patient by ID
// @route   GET /api/patients/:id
// @access  Private
const getPatientById = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id)
            .populate('primaryDoctor', 'name')
            .populate('user', 'name email');
        if (patient) {
            res.json(patient);
        } else {
            res.status(404).json({ message: 'Patient not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get patient history
// @route   GET /api/patients/:id/history
// @access  Private
const getPatientHistory = async (req, res) => {
    try {
        const history = await activityService.getPatientHistory(req.params.id);
        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export { getPatients, createPatient, updatePatient, getPatientById, getMyPatientRecord, getPatientHistory };
