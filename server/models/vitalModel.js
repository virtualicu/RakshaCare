import mongoose from 'mongoose';

const vitalSchema = mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    heartRate: {
        type: Number,
        required: true
    },
    spo2: {
        type: Number,
        required: true
    },
    bpSystolic: {
        type: Number,
        required: true
    },
    bpDiastolic: {
        type: Number,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for efficient time-range queries
vitalSchema.index({ patient: 1, timestamp: -1 });

const Vital = mongoose.model('Vital', vitalSchema);
export default Vital;
