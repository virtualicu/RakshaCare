import mongoose from 'mongoose';

const activitylogSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient'
    },
    activityType: {
        type: String,
        enum: [
            'call_started',
            'call_ended',
            'call_rejected',
            'patient_admitted',
            'alert_acknowledged',
            'note_added',
            'appointment_created',
            'appointment_confirmed',
            'appointment_cancelled',
            'appointment_completed',
            'vitals_anomaly',
            'login',
            'logout'
        ],
        required: true
    },
    description: {
        type: String,
        required: true
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed // store extra context as needed
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Performance indexes
activitylogSchema.index({ userId: 1, timestamp: -1 });
activitylogSchema.index({ patientId: 1, timestamp: -1 });

const ActivityLog = mongoose.model('ActivityLog', activitylogSchema);
export default ActivityLog;
