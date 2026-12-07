import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/userModel.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('MongoDB Connected');
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const resetPassword = async () => {
    const args = process.argv.slice(2);
    if (args.length < 2) {
        console.log('Usage: node scripts/reset_password.js <email> <new_password>');
        process.exit(1);
    }

    const [email, newPassword] = args;

    await connectDB();
    try {
        const user = await User.findOne({ email });
        if (!user) {
            console.log(`User with email ${email} not found.`);
        } else {
            user.password = newPassword;
            await user.save();
            console.log(`Password for ${email} has been reset to: ${newPassword}`);
        }
    } catch (error) {
        console.error(error);
    } finally {
        mongoose.connection.close();
        process.exit();
    }
};

resetPassword();
