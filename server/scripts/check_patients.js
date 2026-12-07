import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/patientModel.js';

dotenv.config();

const checkPatients = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('✅ Connected to MongoDB');

        const patients = await Patient.find({});
        console.log(`📊 Total Patients: ${patients.length}`);

        const activePatients = await Patient.find({ isActive: true });
        console.log(`🟢 Active Patients: ${activePatients.length}`);

        if (patients.length > 0) {
            console.log('📝 Sample Patient:', JSON.stringify(patients[0], null, 2));
        }

        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

checkPatients();
