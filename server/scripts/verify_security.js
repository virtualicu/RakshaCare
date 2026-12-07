import https from 'https';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/userModel.js';
import Patient from '../models/patientModel.js';
import jwt from 'jsonwebtoken';

dotenv.config();

const PORT = process.env.PORT || 5002; // Match server .env

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

const POST = (path, body, token) => request('POST', path, body, token);
const GET = (path, token) => request('GET', path, null, token);
const PUT = (path, body, token) => request('PUT', path, body, token);

const request = (method, path, body, token) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: PORT,
            path: `/api${path}`,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            rejectUnauthorized: false // Allow self-signed certs
        };

        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    resolve({ status: res.statusCode, body: json });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });

        req.on('error', (e) => reject(e));
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
};

const runTests = async () => {
    console.log('🔒 Starting Security Verification...\n');

    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');

        // Clean up previous test runs if needed? Ideally we just create unique users.

        // 1. Setup: Create Doctor A directly in DB
        const emailDrA = `dr.secure.${Date.now()}@example.com`;
        const drA = await User.create({
            name: 'Dr. Secure',
            email: emailDrA,
            password: 'password123',
            role: 'Doctor'
        });
        const tokenDrA = generateToken(drA._id);
        console.log(`1. Setup Doctor A (DB): ✅`);

        // 2. Setup: Create Doctor B directly in DB
        const emailDrB = `dr.other.${Date.now()}@example.com`;
        const drB = await User.create({
            name: 'Dr. Other',
            email: emailDrB,
            password: 'password123',
            role: 'Doctor'
        });
        const tokenDrB = generateToken(drB._id);
        console.log(`2. Setup Doctor B (DB): ✅`);

        // 3. Doctor A creates Patient A
        // Note: Creation might fail if bedNumber is duplicate, so make sure it's unique
        const patientDataA = {
            name: 'Patient A', age: 30, gender: 'Male', diagnosis: 'Flu', bedNumber: `A-${Date.now()}`,
            status: 'Stable', primaryDoctor: drA._id.toString()
        };
        const resPatA = await POST('/patients', patientDataA, tokenDrA);
        const idPatA = resPatA.body._id;
        console.log(`3. Doctor A created Patient A via API (${resPatA.status}): ${resPatA.status === 201 ? '✅' : `❌ ${JSON.stringify(resPatA.body)}`}`);

        // 4. Doctor B creates Patient B
        const patientDataB = {
            name: 'Patient B', age: 40, gender: 'Female', diagnosis: 'Cold', bedNumber: `B-${Date.now()}`,
            status: 'Stable', primaryDoctor: drB._id.toString()
        };
        const resPatB = await POST('/patients', patientDataB, tokenDrB);
        const idPatB = resPatB.body._id;
        console.log(`4. Doctor B created Patient B via API (${resPatB.status}): ${resPatB.status === 201 ? '✅' : `❌ ${JSON.stringify(resPatB.body)}`}`);

        if (idPatB) {
            // 5. TEST: Doctor A tries to access Patient B (Should Fail)
            const resAccessFail = await GET(`/patients/${idPatB}`, tokenDrA);
            console.log(`5. Doctor A accessing Patient B (${resAccessFail.status}): ${resAccessFail.status === 403 ? '✅ (Blocked)' : `❌ (Allowed: ${resAccessFail.status})`}`);
        }

        if (idPatA) {
            // 6. TEST: Doctor A tries to access Patient A (Should Pass)
            const resAccessPass = await GET(`/patients/${idPatA}`, tokenDrA);
            console.log(`6. Doctor A accessing Patient A (${resAccessPass.status}): ${resAccessPass.status === 200 ? '✅ (Allowed)' : `❌ (Blocked: ${resAccessPass.status})`}`);
        }

        // 7. Setup: Create Patient User linked to Patient C
        const emailPatUser = `pat.user.${Date.now()}@example.com`;
        const patUser = await User.create({
            name: 'Patient User',
            email: emailPatUser,
            password: 'password123',
            role: 'Patient'
        });
        const tokenPat = generateToken(patUser._id);

        const patientDataC = {
            name: 'Patient C', age: 50, gender: 'Male', diagnosis: 'Test', bedNumber: `C-${Date.now()}`,
            status: 'Stable', primaryDoctor: drA._id.toString(), user: patUser._id.toString()
        };
        const resPatC = await POST('/patients', patientDataC, tokenDrA);
        const idPatC = resPatC.body._id;
        console.log(`7. Setup Linked Patient C via API (${resPatC.status}): ${resPatC.status === 201 ? '✅' : `❌ ${JSON.stringify(resPatC.body)}`}`);

        // 8. TEST: Patient User tries to access /me (Should Pass)
        const resMe = await GET('/patients/me', tokenPat);
        console.log(`8. Patient accessing /me (${resMe.status}): ${resMe.status === 200 ? '✅ (Allowed)' : `❌ (Blocked: ${resMe.status})`}`);

        // 9. TEST: Patient User tries to access Patient B ID (Should Fail)
        if (idPatB) {
            const resPatAccessFail = await GET(`/patients/${idPatB}`, tokenPat);
            console.log(`9. Patient accessing other Patient B ID (${resPatAccessFail.status}): ${resPatAccessFail.status === 403 ? '✅ (Blocked)' : `❌ (Allowed: ${resPatAccessFail.status})`}`);
        }

        // 10. TEST: Patient User tries to access Patient C ID directly (Should Pass)
        if (idPatC) {
            // Note: Patient checking their own ID via generic route /:id requires checkPatientAccess to match req.user._id with patient.user
            const resPatAccessOwn = await GET(`/patients/${idPatC}`, tokenPat);
            console.log(`10. Patient accessing own Patient C ID (${resPatAccessOwn.status}): ${resPatAccessOwn.status === 200 ? '✅ (Allowed)' : `❌ (Blocked: ${resPatAccessOwn.status})`}`);
        }

        process.exit();
    } catch (error) {
        console.error('❌ Test Script Error:', error);
        process.exit(1);
    }
};

runTests();
