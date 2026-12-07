import mongoose from 'mongoose';

const vitalRecordSchema = new mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true,
        index: true
    },
    heartRate: {
        type: Number,
        required: true
    },
    spo2: {
        type: Number,
        required: true
    },
    systolic: {
        type: Number,
        required: true
    },
    diastolic: {
        type: Number,
        required: true
    },
    temperature: {
        type: Number,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: { expireAfterSeconds: 604800 } // Vitals older than 7 days auto delete
    }
});

const VitalRecord = mongoose.model('VitalRecord', vitalRecordSchema);

export default VitalRecord;
