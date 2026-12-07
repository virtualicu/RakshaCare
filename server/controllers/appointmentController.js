import * as appointmentService from '../services/appointmentService.js';
import socketService from '../services/socketService.js';
import Notification from '../models/notificationModel.js';
import SOCKET_EVENTS from '../constants/socketEvents.js';

// @desc    Request an appointment
// @route   POST /api/appointments
// @access  Private (Patient/Doctor)
export const requestAppointment = async (req, res) => {
    try {
        const { doctorId, patientId, date, time, title, purpose, notes } = req.body;

        let doctor, patient;
        if (req.user.role === 'Doctor') {
            doctor = req.user._id;
            patient = patientId;
        } else {
            doctor = doctorId;
            patient = req.user._id;
        }

        const appointment = await appointmentService.createAppointment({
            doctor,
            patient,
            date,
            time,
            title: title || purpose || 'Virtual Consultation',
            notes,
        });

        // Notify doctor in DB + real-time NotificationCenter when patient books
        if (req.user.role === 'Patient' && doctor) {
            const message = `New consultation booked by ${req.user.name} for ${date} at ${time}`;
            await Notification.create({
                user: doctor,
                type: 'appointment',
                message,
                link: '/schedule',
            });

            socketService.sendToUser(doctor.toString(), SOCKET_EVENTS.APPOINTMENT_NOTIFICATION, {
                type: 'new_request',
                appointmentId: appointment._id,
                patientName: req.user.name,
                message,
                link: '/schedule',
            });
        }

        res.status(201).json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get available slots for a doctor (9 AM - 5 PM, 15m slots, excluding 1-2 PM lunch)
// @route   GET /api/appointments/slots
// @access  Private
export const getAvailableSlots = async (req, res) => {
    try {
        const { doctorId, date } = req.query;
        if (!doctorId || !date) {
            return res.status(400).json({ message: 'doctorId and date are required' });
        }
        const slots = await appointmentService.generateAvailableSlots(doctorId, date);
        res.json({ slots });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Confirm an appointment
// @route   PUT /api/appointments/:id/confirm
// @access  Private (Doctor)
export const confirmAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const appointment = await appointmentService.confirmAppointment(appointmentId, req.user._id);

        const message = `Dr. ${req.user.name} confirmed your consultation for ${appointment.date} at ${appointment.time}`;
        await Notification.create({
            user: appointment.patient,
            type: 'appointment',
            message,
            link: '/appointments',
        });

        socketService.sendToUser(appointment.patient.toString(), SOCKET_EVENTS.APPOINTMENT_NOTIFICATION, {
            type: 'confirmed',
            appointmentId: appointment._id,
            doctorName: req.user.name,
            message,
            link: '/appointments',
        });

        res.json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const getMyAppointments = async (req, res) => {
    try {
        const appointments = await appointmentService.getMyAppointments(req.user._id, req.user.role);
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateAppointmentStatus = async (req, res) => {
    try {
        const appointment = await appointmentService.updateAppointmentStatus(
            req.params.id,
            req.body.status,
            req.user._id
        );
        res.json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
