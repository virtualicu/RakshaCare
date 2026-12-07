import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Vital from '../models/vitalModel.js';

dotenv.config();

const verifyVitals = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('✅ Connected to MongoDB');

        const count = await Vital.countDocuments();
        console.log(`📊 Total Vital Records: ${count}`);

        if (count > 0) {
            const sample = await Vital.findOne().sort({ createdAt: -1 }).populate('patient', 'name');
            console.log('📝 Latest Verification Sample:');
            console.log(JSON.stringify(sample, null, 2));
        } else {
            console.log('⚠️ No vitals found. Ensure simulation is running and patients exist.');
        }

        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

verifyVitals();
