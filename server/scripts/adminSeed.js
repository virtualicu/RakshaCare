import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/userModel.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('MongoDB Connected for Seeding');

        const adminExists = await User.findOne({ email: 'admin@virtualicu.com' });

        if (adminExists) {
            adminExists.password = 'admin@1234';
            await adminExists.save();
            console.log('Admin already exists. Updated password.');
        } else {
            await User.create({
                name: 'System Admin',
                email: 'admin@virtualicu.com',
                password: 'admin@1234', // Will be hashed by pre-save hook
                role: 'Admin'
            });
            console.log('Admin created: admin@virtualicu.com / admin@1234');
        }

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedAdmin();
