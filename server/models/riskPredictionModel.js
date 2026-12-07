import mongoose from 'mongoose';

const riskPredictionSchema = mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true,
        index: true
    },
    riskLevel: {
        type: String,
        enum: ['Normal', 'Elevated', 'Critical'],
        required: true
    },
    riskScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    confidence: {
        type: Number,
        required: true
    },
    explanation: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: true
});

const RiskPrediction = mongoose.model('RiskPrediction', riskPredictionSchema);

export default RiskPrediction;
