import Patient from '../models/patientModel.js';

// Middleware to check if the user has access to a specific patient record
// Assumes 'protect' middleware has already run and req.user is set
// Assumes route is like /api/patients/:id
export const checkPatientAccess = async (req, res, next) => {
    try {
        // Admin has full access
        if (req.user.role === 'Admin') {
            return next();
        }

        const patientId = req.params.id;
        const patient = await Patient.findById(patientId);

        if (!patient) {
            return res.status(404).json({ message: 'Patient not found', code: 'NOT_FOUND' });
        }

        // Check ownership based on role
        if (req.user.role === 'Patient') {
            // Patient must own the record (via user reference)
            if (patient.user && patient.user.toString() === req.user._id.toString()) {
                req.patient = patient; // Attach for controller use to avoid re-fetch
                return next();
            }
        } else if (req.user.role === 'Doctor') {
            // Doctor must be the primary doctor
            if (patient.primaryDoctor && patient.primaryDoctor.toString() === req.user._id.toString()) {
                req.patient = patient;
                return next();
            }
        }

        // If we get here, access is denied
        return res.status(403).json({ message: 'Access denied: You do not have permission to view this record.', code: 'FORBIDDEN' });

    } catch (error) {
        return res.status(500).json({ message: 'Server error checking access', code: 'SERVER_ERROR' });
    }
};
