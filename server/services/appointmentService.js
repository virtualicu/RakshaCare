import Appointment from '../models/appointmentModel.js';
import Schedule from '../models/scheduleModel.js';
import Patient from '../models/patientModel.js';
import ActivityLog from '../models/activitylogModel.js';

const LUNCH_START_MINUTES = 13 * 60; // 13:00
const LUNCH_END_MINUTES = 14 * 60;   // 14:00
const SLOT_DURATION_MINUTES = 15;

const parseTimeToMinutes = (timeStr) => {
    const [h, m] = (timeStr || '').split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

const formatMinutesToHHMM = (totalMinutes) => {
    const h = Math.floor(totalMinutes / 60).toString().padStart(2, '0');
    const m = (totalMinutes % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
};

export const generateAvailableSlots = async (doctorId, date) => {
    const schedule = await Schedule.findOne({ doctor: doctorId });
    if (schedule && schedule.isAvailable === false) return [];

    // Default 09:00 to 17:00 for all doctors unless explicitly overridden
    const startMinutes = parseTimeToMinutes(schedule?.shiftStart) ?? 9 * 60;
    const endMinutes = parseTimeToMinutes(schedule?.shiftEnd) ?? 17 * 60;

    // Fetch existing appointments for this doctor on this date
    const existingAppointments = await Appointment.find({
        doctor: doctorId,
        date,
        status: { $ne: 'Cancelled' },
    }).select('time');

    const bookedTimes = new Set(existingAppointments.map((appt) => appt.time));
    const slots = [];

    for (let mins = startMinutes; mins < endMinutes; mins += SLOT_DURATION_MINUTES) {
        // Exclude lunch break (13:00 - 14:00)
        if (mins >= LUNCH_START_MINUTES && mins < LUNCH_END_MINUTES) {
            continue;
        }
        const timeStr = formatMinutesToHHMM(mins);
        slots.push({
            time: timeStr,
            isAvailable: !bookedTimes.has(timeStr),
        });
    }

    return slots;
};

export const createAppointment = async (apptData) => {
    const existing = await Appointment.findOne({
        doctor: apptData.doctor,
        date: apptData.date,
        time: apptData.time,
        status: { $ne: 'Cancelled' },
    });
    if (existing) {
        throw new Error('This time slot is already booked');
    }

    const appointment = await Appointment.create(apptData);

    await ActivityLog.create({
        userId: apptData.patient,
        patientId: apptData.patient,
        activityType: 'appointment_created',
        description: `New appointment requested for ${apptData.date} at ${apptData.time}`,
        metadata: { appointmentId: appointment._id },
    });

    return appointment;
};

export const confirmAppointment = async (appointmentId, doctorId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment || appointment.doctor.toString() !== doctorId.toString()) {
        throw new Error('Appointment not found or unauthorized');
    }

    appointment.status = 'Approved';
    await appointment.save();

    await ActivityLog.create({
        userId: doctorId,
        patientId: appointment.patient,
        activityType: 'appointment_confirmed',
        description: `Appointment confirmed by doctor`,
        metadata: { appointmentId },
    });

    return appointment;
};

export const updateVisitStatus = async (appointmentId, status, userId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new Error('Appointment not found');

    appointment.visitStatus = status;
    if (status === 'in_progress') {
        appointment.startedAt = Date.now();
        appointment.status = 'In Progress';
    } else if (status === 'completed') {
        appointment.endedAt = Date.now();
        appointment.status = 'Completed';
    }

    await appointment.save();

    await ActivityLog.create({
        userId,
        patientId: appointment.patient,
        activityType: status === 'in_progress' ? 'call_started' : 'call_ended',
        description: `Consultation ${status}`,
        metadata: { appointmentId },
    });

    return appointment;
};

export const getMyAppointments = async (userId, role) => {
    const query =
        role === 'Admin'
            ? {}
            : role === 'Doctor'
                ? { doctor: userId }
                : { patient: userId };

    const appointments = await Appointment.find(query)
        .populate('doctor', 'name specialization')
        .populate('patient', 'name bedNumber')
        .sort({ date: -1, time: -1 })
        .lean();

    const patientUserIds = appointments
        .map((a) => a.patient?._id)
        .filter(Boolean);

    const patientRecords = await Patient.find({ user: { $in: patientUserIds } })
        .select('_id user')
        .lean();

    const recordMap = new Map(
        patientRecords.map((p) => [p.user.toString(), p._id.toString()])
    );

    return appointments.map((a) => ({
        ...a,
        patientRecordId: a.patient?._id ? recordMap.get(a.patient._id.toString()) || null : null,
    }));
};

export const updateAppointmentStatus = async (appointmentId, status, userId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new Error('Appointment not found');

    appointment.status = status;
    await appointment.save();

    await ActivityLog.create({
        userId,
        patientId: appointment.patient,
        activityType: 'appointment_updated',
        description: `Appointment status updated to ${status}`,
        metadata: { appointmentId, status },
    });

    return appointment;
};
