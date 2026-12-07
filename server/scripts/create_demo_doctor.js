import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/userModel.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const createDemoDoctor = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');

        const email = 'demo@doctor.com';
        const password = 'doctor123';

        // Check if exists and remove to ensure clean state with known password
        await User.deleteOne({ email });

        await User.create({
            name: 'Demo Doctor',
            email,
            password,
            role: 'Doctor',
            specialization: 'General Medicine'
        });

        console.log(`Created Doctor: ${email} / ${password}`);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

createDemoDoctor();
