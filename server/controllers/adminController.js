import User from '../models/userModel.js';
import Patient from '../models/patientModel.js';
import Appointment from '../models/appointmentModel.js';
import ActivityLog from '../models/activitylogModel.js';
import socketService from '../services/socketService.js';
import { getActiveCallCount } from '../services/webrtcService.js';

// @desc    Get system-wide stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getStats = async (req, res) => {
    try {
        const totalDoctors = await User.countDocuments({ role: 'Doctor' });
        const totalPatients = await Patient.countDocuments({ isActive: true });
        const activeConsultations = await Appointment.countDocuments({ status: 'In Progress' });

        res.json({
            totalDoctors,
            totalPatients,
            activeConsultations
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get system health metrics
// @route   GET /api/admin/system-health
// @access  Private/Admin
export const getSystemHealth = async (req, res) => {
    try {
        res.json({
            uptime: Math.floor(process.uptime()),
            activeUsers: socketService.getConnectedUserCount(),
            totalSockets: socketService.getSocketCount(),
            activeCalls: getActiveCallCount(),
            memoryUsage: process.memoryUsage(),
            timestamp: new Date()
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all doctors with status/specialization
// @route   GET /api/admin/doctors
// @access  Private/Admin
export const getAllDoctors = async (req, res) => {
    try {
        const doctors = await User.find({ role: 'Doctor' }).select('-password');
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update doctor status/profile
// @route   PUT /api/admin/doctors/:id
// @access  Private/Admin
export const updateDoctorStatus = async (req, res) => {
    try {
        const { isActive, specialization, availabilityStatus } = req.body;
        const doctor = await User.findById(req.params.id);
        
        if (!doctor || doctor.role !== 'Doctor') {
            return res.status(404).json({ message: 'Doctor not found' });
        }

        if (isActive !== undefined) doctor.isActive = isActive;
        if (specialization) doctor.specialization = specialization;
        if (availabilityStatus) doctor.availabilityStatus = availabilityStatus;

        const updatedDoctor = await doctor.save();
        res.json(updatedDoctor);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get system audit logs
// @route   GET /api/admin/audit-logs
// @access  Private/Admin
export const getAuditLogs = async (req, res) => {
    try {
        const logs = await ActivityLog.find()
            .populate('userId', 'name role')
            .sort({ timestamp: -1 })
            .limit(100);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Get all clinical patients
// @route   GET /api/admin/patients
// @access  Private/Admin
export const getAllPatients = async (req, res) => {
    try {
        const patients = await Patient.find().populate('primaryDoctor', 'name');
        res.json(patients);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
