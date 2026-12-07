import Schedule from '../models/scheduleModel.js';

// @desc    Get current doctor's schedule
// @route   GET /api/schedule/my
// @access  Private
const getMySchedule = async (req, res) => {
    try {
        let schedule = await Schedule.findOne({ doctor: req.user._id });

        if (!schedule) {
            // Return default empty schedule if none exists yet
            return res.status(200).json({
                days: [],
                shiftStart: "09:00",
                shiftEnd: "17:00",
                isAvailable: true
            });
        }

        res.json(schedule);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update current doctor's schedule
// @route   PUT /api/schedule/my
// @access  Private
const updateMySchedule = async (req, res) => {
    let { days, shiftStart, shiftEnd, isAvailable } = req.body;

    // A. Time Validation & Conflict Handling
    const isValidTime = (time) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);

    if ((shiftStart && !isValidTime(shiftStart)) || (shiftEnd && !isValidTime(shiftEnd))) {
        return res.status(400).json({ message: "Invalid time format (HH:mm)" });
    }

    if (shiftStart && shiftEnd && shiftStart >= shiftEnd) {
        return res.status(400).json({ message: "Shift start must be before shift end" });
    }

    // B. Day Normalization
    if (days) {
        days = [...new Set(days.map(d => d.toUpperCase()))];
    }

    // C. Availability Auto-Toggle (if days are provided)
    if (days && isAvailable === undefined) {
        isAvailable = days.length > 0;
    }

    try {
        let schedule = await Schedule.findOne({ doctor: req.user._id });

        if (schedule) {
            schedule.days = days || schedule.days;
            schedule.shiftStart = shiftStart || schedule.shiftStart;
            schedule.shiftEnd = shiftEnd || schedule.shiftEnd;
            schedule.isAvailable = isAvailable !== undefined ? isAvailable : schedule.isAvailable;

            const updatedSchedule = await schedule.save();
            res.json(updatedSchedule);
        } else {
            const newSchedule = await Schedule.create({
                doctor: req.user._id,
                days: days || [],
                shiftStart: shiftStart || "09:00",
                shiftEnd: shiftEnd || "17:00",
                isAvailable: isAvailable !== undefined ? isAvailable : (days && days.length > 0)
            });
            res.status(201).json(newSchedule);
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export { getMySchedule, updateMySchedule };
