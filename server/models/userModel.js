import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['Admin', 'Doctor', 'Patient'],
        default: 'Patient',
    },
    hospitalId: {
        type: String,
        default: null
    },
    assignedPatients: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient'
    }],
    profilePicture: {
        type: String,
        default: ''
    },
    specialization: {
        type: String,
        default: ''
    },
    isActive: {
        type: Boolean,
        default: true
    },
    availabilityStatus: {
        type: String,
        enum: ['Available', 'In Consultation', 'Off Duty', 'Emergency'],
        default: 'Available'
    },
    alertPreferences: {
        heartRate: { type: Boolean, default: true },
        spo2: { type: Boolean, default: true },
        bloodPressure: { type: Boolean, default: true },
        temperature: { type: Boolean, default: true }
    },
    vitalAlertsEnabled: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
});

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
