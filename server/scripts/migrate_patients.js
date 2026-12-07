import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Patient from '../models/patientModel.js';

dotenv.config();

const migratePatients = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('✅ Connected to MongoDB');

        // Update all patients that don't have isActive field or where it is null/undefined
        const result = await Patient.updateMany(
            { isActive: { $exists: false } },
            { $set: { isActive: true } }
        );

        console.log(`✅ Migrated ${result.modifiedCount} patients.`);
        process.exit();
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

migratePatients();
