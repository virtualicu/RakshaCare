import mongoose from 'mongoose';

const scheduleSchema = mongoose.Schema({
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
        unique: true
    },
    days: {
        type: [String], // ["Monday", "Tuesday", ...]
        default: []
    },
    shiftStart: {
        type: String, // "09:00"
        default: "09:00"
    },
    shiftEnd: {
        type: String, // "17:00"
        default: "17:00"
    },
    isAvailable: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
});

const Schedule = mongoose.model('Schedule', scheduleSchema);
export default Schedule;
