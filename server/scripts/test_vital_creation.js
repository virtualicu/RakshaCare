import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Vital from '../models/vitalModel.js';
import Patient from '../models/patientModel.js';

dotenv.config();

const testCreation = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('✅ Connected');

        const patient = await Patient.findOne({ isActive: true });
        if (!patient) {
            console.log('❌ No active patient found');
            process.exit(1);
        }

        console.log(`Creating vital for patient: ${patient.name} (${patient._id})`);

        const vital = await Vital.create({
            patient: patient._id,
            heartRate: 75,
            spo2: 98,
            bpSystolic: 120,
            bpDiastolic: 80
        });

        console.log('✅ Vital verified:', vital);
        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

testCreation();
