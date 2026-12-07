import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/userModel.js';

dotenv.config();

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        const user = await User.findOne({ email: 'admin@virtualicu.com' });
        console.log('User found:', !!user);
        if (user) {
            const match = await bcrypt.compare('admin@1234', user.password);
            console.log('Password match:', match);
            console.log('Hashed pass in DB:', user.password);
            console.log('Role in DB:', user.role);
        }
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};
test();
