import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/userModel.js';
import Patient from '../models/patientModel.js';
import Schedule from '../models/scheduleModel.js';
import Appointment from '../models/appointmentModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const seedUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Patient.deleteMany({});
        await Schedule.deleteMany({});
        await Appointment.deleteMany({});
        console.log('Cleared existing Users, Patients, Schedules, and Appointments');

        const adminPassword = 'admin@1234';
        const doctorPassword = 'doctor123';
        const patientPassword = 'patient123';

        // 1. Create Admin
        const adminUser = await User.create({
            name: 'System Admin',
            email: 'admin@virtualicu.com',
            password: adminPassword,
            role: 'Admin'
        });

        // 2. Create Doctors
        const doctorData = [
            { name: 'Dr. Sarah Smith', email: 'doctor1@example.com', specialization: 'Cardiology' },
            { name: 'Dr. James Wilson', email: 'doctor2@example.com', specialization: 'Neurology' },
            { name: 'Dr. Emily Johnson', email: 'doctor3@example.com', specialization: 'Pulmonology' },
            { name: 'Dr. Michael Brown', email: 'doctor4@example.com', specialization: 'Critical Care' },
            { name: 'Dr. Olivia Davis', email: 'doctor5@example.com', specialization: 'Infectious Disease' }
        ];

        const doctors = [];
        for (const [index, data] of doctorData.entries()) {
            doctors.push(await User.create({
                ...data,
                password: doctorPassword,
                role: 'Doctor',
                hospitalId: `DOC-00${index + 1}`
            }));
        }

        // 3. Create Patients (Users + Patient Models)
        const patientData = [
            { name: 'John Doe', email: 'patient1@example.com', age: 45, gender: 'Male', diagnosis: 'Post-op Cardiac', bed: 'ICU-01' },
            { name: 'Jane Roe', email: 'patient2@example.com', age: 62, gender: 'Female', diagnosis: 'Stroke Observation', bed: 'ICU-02' },
            { name: 'Bob Smith', email: 'patient3@example.com', age: 28, gender: 'Male', diagnosis: 'Severe Asthma', bed: 'ICU-03' },
            { name: 'Alice Johnson', email: 'patient4@example.com', age: 51, gender: 'Female', diagnosis: 'Respiratory Failure', bed: 'ICU-04' },
            { name: 'Robert Davis', email: 'patient5@example.com', age: 68, gender: 'Male', diagnosis: 'Sepsis Monitoring', bed: 'ICU-05' }
        ];

        for (const [index, data] of patientData.entries()) {
            const doctor = doctors[index % doctors.length];
            const pUser = await User.create({
                name: data.name,
                email: data.email,
                password: patientPassword,
                role: 'Patient'
            });

            await Patient.create({
                user: pUser._id,
                name: data.name,
                age: data.age,
                gender: data.gender,
                diagnosis: data.diagnosis,
                bedNumber: data.bed,
                primaryDoctor: doctor._id,
                assignedDoctorId: doctor._id
            });
        }

        console.log('\n--- SEEDING COMPLETE ---');
        console.log('\nAdmin:');
        console.log(`- admin@virtualicu.com / ${adminPassword}`);
        console.log('\nDoctors:');
        console.log(`- doctor1@example.com through doctor5@example.com / ${doctorPassword}`);
        console.log('\nPatients:');
        console.log(`- patient1@example.com through patient5@example.com / ${patientPassword}`);
        console.log('------------------------\n');

        process.exit(0);
    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};

seedUsers();
