import User from '../models/userModel.js';
import Appointment from '../models/appointmentModel.js';
import Patient from '../models/patientModel.js';

import jwt from 'jsonwebtoken';

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const authUser = async (req, res) => {
    const { email, password } = req.body;
    console.log(`🔐 Login Attempt: ${email}`);

    const user = await User.findOne({ email });
    console.log(`👤 User found: ${user ? 'Yes' : 'No'}`);

    if (user) {
        const isMatch = await user.matchPassword(password);
        console.log(`🔑 Password Match: ${isMatch}`);
        if (isMatch) {
            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id, user.role),
            });
            return;
        }
    }
    
    res.status(401).json({ message: 'Invalid email or password' });
};

// @desc    Logout user (stateless, mostly handled by client clearing storage)
// @route   POST /api/auth/logout
// @access  Public
const logoutUser = (req, res) => {
    res.status(200).json({ message: 'Logged out successfully' });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
        res.status(400).json({ message: 'User already exists' });
        return;
    }

    try {
        const user = await User.create({
            name,
            email,
            password,
            role: 'Patient', // Public signup is ALWAYS Patient
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id, user.role),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Create a new doctor (Admin only)
// @route   POST /api/auth/doctors
// @access  Private/Admin
const createDoctor = async (req, res) => {
    // ... (existing code matches)
    const { name, email, password, specialization } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    try {
        const user = await User.create({
            name,
            email,
            password,
            role: 'Doctor',
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get all doctors
// @route   GET /api/auth/doctors
// @access  Public (or Protected)
const getDoctors = async (req, res) => {
    try {
        const doctors = await User.find({ role: 'Doctor' }).select('-password');
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Register a new patient (Doctor only)
// @route   POST /api/auth/patients
// @access  Private/Doctor
const createPatientUser = async (req, res) => {
    const { name, email, password, age, gender, diagnosis, bedNumber } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    try {
        const user = await User.create({
            name,
            email,
            password: password || '123456',
            role: 'Patient',
        });

        if (user) {
            // Also create the Patient document
            await Patient.create({
                user: user._id,
                name: user.name,
                age: age || 0,
                gender: gender || 'Other',
                diagnosis: diagnosis || 'Pending',
                bedNumber: bedNumber || `AUTO-${Date.now()}`,
                primaryDoctor: req.user._id
            });

            await Appointment.create({
                doctor: req.user._id,
                patient: user._id,
                title: 'Initial Admission / Consultation',
                date: new Date().toISOString().split('T')[0],
                time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                status: 'Approved',
                notes: 'Patient auto-registered by doctor.',
            });

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update user profile (Name, Password, Profile Picture)
// @route   PUT /api/auth/profile
// @access  Private
const updateUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        user.name = req.body.name || user.name;
        user.email = req.body.email || user.email;
        if (req.body.profilePicture !== undefined) {
            user.profilePicture = req.body.profilePicture;
        }
        if (req.body.password) {
            user.password = req.body.password;
        }

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            profilePicture: updatedUser.profilePicture,
            profilePicture: updatedUser.profilePicture,
            token: generateToken(updatedUser._id, updatedUser.role),
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            profilePicture: user.profilePicture,
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

export { authUser, registerUser, createDoctor, getDoctors, createPatientUser, updateUserProfile, logoutUser, getUserProfile };
