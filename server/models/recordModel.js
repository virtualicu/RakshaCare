import mongoose from 'mongoose';

const recordSchema = mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Patient'
    },
    doctorId: {
        type: String, // Storing name or ID
        required: true
    },
    type: {
        type: String,
        enum: ['Note', 'Prescription', 'LabReport', 'VitalsSnapshot'],
        required: true
    },
    description: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    vitalsSnapshot: {
        heartRate: Number,
        bp: String,
        spo2: Number
    }
}, {
    timestamps: true
});

const Record = mongoose.model('Record', recordSchema);
export default Record;
