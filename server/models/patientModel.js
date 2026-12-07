import mongoose from 'mongoose';

const patientSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: true,
    },
    age: {
        type: Number,
        required: true,
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        required: true,
    },
    diagnosis: {
        type: String,
        required: true,
    },
    bedNumber: {
        type: String,
        required: true,
        unique: true
    },
    status: {
        type: String,
        enum: ['Stable', 'Critical', 'Recovering'],
        default: 'Stable',
    },
    admissionDate: {
        type: Date,
        default: Date.now,
    },
    primaryDoctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Explicit assignment relation requested by enterprise strict routing
    assignedDoctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
});

const Patient = mongoose.model('Patient', patientSchema);
export default Patient;
