import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: ["vital_anomaly", "sos_emergency", "system"],
        required: true
    },
    severity: {
        type: String,
        enum: ["LOW", "MODERATE", "HIGH", "CRITICAL"],
        required: true
    },
    message: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: { expireAfterSeconds: 604800 } // Auto-delete after 7 days
    }
});

const Alert = mongoose.model('Alert', alertSchema);

export default Alert;
