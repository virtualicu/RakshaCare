import mongoose from 'mongoose';

const auditLogSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action: {
        type: String,
        required: true,
        enum: ['VIEW_PATIENT', 'CREATE_PATIENT', 'UPDATE_PATIENT', 'LOGIN', 'ACCESS_DENIED']
    },
    targetId: {
        type: String, // Can be ID of patient, appointment, etc.
        default: null
    },
    details: {
        type: String,
        default: ''
    },
    ip: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
