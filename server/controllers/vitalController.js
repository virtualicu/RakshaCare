import Vital from '../models/vitalModel.js';
import VitalRecord from '../models/vitalRecordModel.js';
import Appointment from '../models/appointmentModel.js';

// @desc    Get vitals history for a patient
// @route   GET /api/vitals/:patientId
// @access  Private
export const getVitalHistory = async (req, res) => {
    try {
        const { id: patientId } = req.params;
        const { limit = 20 } = req.query; // Default to last 20 readings

        // Note: access control should be handled by middleware in the route definition
        const vitals = await Vital.find({ patient: patientId })
            .sort({ timestamp: 1 }) // Ascending for charts
            .limit(parseInt(limit));

        res.json(vitals);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getHealthHistory = async (req, res) => {
    try {
        const { id: patientId } = req.params;
        
        // Get recent vitals
        const vitals = await VitalRecord.find({ patientId }).sort({ createdAt: -1 }).limit(100);
        
        // Get consultations
        const apps = await Appointment.find({ patient: patientId }).populate('doctor', 'name specialization');
        
        const history = [
            ...vitals.map(v => ({ type: 'vital', date: v.createdAt, data: v })),
            ...apps.map(a => ({ type: 'consultation', date: a.date, data: a }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

import socketService from '../services/socketService.js';

// @desc    Log a new vital reading
// @route   POST /api/vitals
// @access  Private (Internal or Device)
export const logVital = async (req, res) => {
    try {
        const { patient, heartRate, spo2, bpSystolic, bpDiastolic } = req.body;

        const vital = await Vital.create({
            patient,
            heartRate,
            spo2,
            bpSystolic,
            bpDiastolic
        });

        // Trigger AI Insight System Event if thresholds exceeded
        if (heartRate > 120) {
            socketService.getIo().emit("system_event", {
                type: "vitals_insight",
                message: "Elevated heart rate detected",
                patientId: patient
            });
        }
        if (spo2 < 90) {
            socketService.getIo().emit("system_event", {
                type: "vitals_insight",
                message: "Low oxygen saturation detected",
                patientId: patient
            });
        }
        if (bpSystolic > 150) {
            socketService.getIo().emit("system_event", {
                type: "vitals_insight",
                message: "High systolic blood pressure detected",
                patientId: patient
            });
        }

        res.status(201).json(vital);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
