import mongoose from 'mongoose';
import { randomUUID } from 'crypto';

const appointmentSchema = mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    title: {
        type: String,
        required: true,
        default: 'Regular Checkup'
    },
    date: {
        type: String, // YYYY-MM-DD
        required: true
    },
    time: {
        type: String, // HH:mm
        required: true
    },
    status: {
        type: String,
        enum: ['Requested', 'Approved', 'In Progress', 'Completed', 'Cancelled'],
        default: 'Requested'
    },
    notes: {
        type: String
    },
    videoRoomId: {
        type: String,
        default: () => randomUUID()
    },
    visitStatus: {
        type: String,
        enum: ['scheduled', 'in_progress', 'completed'],
        default: 'scheduled'
    },
    startedAt: {
        type: Date
    },
    endedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Performance index for doctor's appointment queries by date
appointmentSchema.index({ doctor: 1, date: 1 });
appointmentSchema.index({ patient: 1, date: 1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
