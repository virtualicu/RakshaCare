import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/userModel.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const listUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        const users = await User.find({});
        console.log('--- USERS ---');
        users.forEach(u => console.log(`${u.role}: ${u.email} (Name: ${u.name})`));
        console.log('-------------');
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

listUsers();
