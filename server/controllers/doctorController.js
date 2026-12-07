import Patient from '../models/patientModel.js';
import User from '../models/userModel.js';
import Vital from '../models/vitalModel.js';
import Alert from '../models/alertModel.js';

// @desc    Get assigned patients for logged-in doctor
// @route   GET /api/doctor/my-patients
// @access  Private/Doctor
export const getMyPatients = async (req, res) => {
    try {
        // Fetch patients where primaryDoctor is the logged-in user
        // OR patients whose IDs are in the doctor's assignedPatients array.
        // We will fetch based on primaryDoctor to ensure bidirectional consistency.
        const patients = await Patient.find({ 
            $or: [
                { primaryDoctor: req.user._id },
                { _id: { $in: req.user.assignedPatients || [] } }
            ]
        }).populate('primaryDoctor', 'name specialization').lean();
        
        // Fetch latest vitals for each patient
        for (let patient of patients) {
            const latestVital = await Vital.findOne({ patient: patient._id }).sort({ timestamp: -1 });
            patient.vitals = latestVital || null;
        }

        res.json(patients);
    } catch (error) {
        console.error('Error fetching doctor patients:', error);
        res.status(500).json({ message: 'Server error retrieving patients.' });
    }
};

// @desc    Update doctor alert preferences
// @route   PATCH /api/doctor/alert-preference
// @access  Private/Doctor
export const updateAlertPreferences = async (req, res) => {
    try {
        const { vitalAlertsEnabled } = req.body;
        const user = await User.findById(req.user._id);
        
        if (user) {
            user.vitalAlertsEnabled = vitalAlertsEnabled;
            await user.save();
            res.json({ vitalAlertsEnabled: user.vitalAlertsEnabled });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error updating preferences' });
    }
};

// @desc    Get all alerts (filtered by patient assignments eventually, but all for ICU dashboard)
// @route   GET /api/doctor/alerts
// @access  Private/Doctor
export const getAlerts = async (req, res) => {
    try {
        // In a true production app, we would filter alerts by the doctor's assigned patients.
        // For the ICU Command Center, we fetch all active alerts.
        const alerts = await Alert.find({}).sort({ createdAt: -1 }).limit(50);
        res.json(alerts);
    } catch (error) {
        res.status(500).json({ message: 'Server error retrieving alerts.' });
    }
};
