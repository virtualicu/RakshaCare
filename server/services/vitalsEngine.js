import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import socketManager from '../sockets/socketManager.js';
import VitalRecord from '../models/vitalRecordModel.js';
import Patient from '../models/patientModel.js';
import Doctor from '../models/userModel.js'; 
import Alert from '../models/alertModel.js';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VITALS_JSON_PATH = path.resolve(__dirname, '../data/vitals_sample.json');
const TICK_INTERVAL_MS = 1500;
const DB_PERSIST_EVERY_N_TICKS = 6; // Persist to MongoDB every 3s while streaming every 500ms

function loadVitalsDataset() {
    try {
        if (fs.existsSync(VITALS_JSON_PATH)) {
            const parsed = JSON.parse(fs.readFileSync(VITALS_JSON_PATH, 'utf8'));
            if (Array.isArray(parsed) && parsed.length > 0) {
                logger.info(`📊 Loaded ${parsed.length} vitals rows from vitals_sample.json`);
                return parsed;
            }
        }
    } catch (err) {
        logger.error('Failed to load vitals_sample.json, falling back to synthetic generator:', err.message);
    }
    return [];
}

export const SYSTEM_STATE = {
    NORMAL: 'NORMAL',
    WARNING: 'WARNING',
    CRITICAL: 'CRITICAL',
    EMERGENCY: 'EMERGENCY'
};

class VitalsEngine {
    constructor() {
        this.activePatients = new Map();
        this.patientRowIndices = new Map();
        this.vitalsDataset = loadVitalsDataset();
        this.intervalId = null;
        this.tickCount = 0;
        this.isTicking = false;
    }

    start() {
        if (this.intervalId) return;
        logger.info(`🫀 Vitals Engine telemetry started: broadcasting every ${TICK_INTERVAL_MS}ms`);
        this.intervalId = setInterval(() => this.tick(), TICK_INTERVAL_MS);
    }
    
    stop() {
        if (this.intervalId) {
             clearInterval(this.intervalId);
             this.intervalId = null;
        }
    }

    getLatestVitals(patientId) {
        return this.activePatients.get(patientId?.toString()) || null;
    }

    getNextVitals(pId, patientIndex) {
        if (this.vitalsDataset.length > 0) {
            const currentIndex = this.patientRowIndices.has(pId)
                ? this.patientRowIndices.get(pId)
                : (patientIndex * 10) % this.vitalsDataset.length;
            const row = this.vitalsDataset[currentIndex];
            this.patientRowIndices.set(pId, (currentIndex + 1) % this.vitalsDataset.length);
            return { ...row };
        }

        const prev = this.activePatients.get(pId) || this.generateBaseVitals();
        return this.simulateVitals(prev);
    }

    async tick() {
        if (this.isTicking) return;
        const io = socketManager.getIO();
        if (!io) return;

        this.isTicking = true;
        this.tickCount += 1;
        const shouldPersist = this.tickCount % DB_PERSIST_EVERY_N_TICKS === 0;

        try {
            const patients = await Patient.find({});
            const doctors = await Doctor.find({ role: 'Doctor' });
            const vitalInserts = [];

            patients.forEach((patient, index) => {
                const pId = patient._id.toString();
                const v = this.getNextVitals(pId, index);

                this.activePatients.set(pId, v);
                const currentVitals = { ...v, patientId: pId, timestamp: Date.now() };

                // Emit to the patient's standardized telemetry room (prefixed with "patient:")
                io.to(`patient:${pId}`).emit('vitals_update', currentVitals);

                // Check critical thresholds against doctor preferences
                this.analyzeRiskAndAlert(patient, currentVitals, doctors, io);

                if (shouldPersist) {
                    vitalInserts.push({
                        insertOne: {
                            document: {
                                patientId: pId,
                                heartRate: v.heartRate,
                                spo2: v.spo2,
                                systolic: v.systolic,
                                diastolic: v.diastolic,
                                temperature: v.temperature,
                                createdAt: new Date(),
                            }
                        }
                    });
                }
            });

            if (vitalInserts.length > 0) {
                await VitalRecord.bulkWrite(vitalInserts);
            }
            
        } catch (error) {
            logger.error('Vitals Engine Error:', error);
        } finally {
            this.isTicking = false;
        }
    }

    generateBaseVitals() {
        return {
            heartRate: 75,
            spo2: 98,
            systolic: 120,
            diastolic: 80,
            temperature: 98.6
        };
    }

    simulateVitals(v) {
        // Random walk
        v.spo2 += (Math.random() > 0.5 ? 1 : -1) * (Math.random() > 0.8 ? 1 : 0);
        if(v.spo2 > 100) v.spo2 = 100;
        
        // Biological correlation: SpO2 drop causes HR to rise
        if (v.spo2 < 92) {
            v.heartRate += Math.floor(Math.random() * 5); // HR spike
            if(v.heartRate > 150) v.heartRate = 150;
        } else {
            // Normal HR drift
            v.heartRate += Math.floor(Math.random() * 5) - 2;
            if(v.heartRate < 60) v.heartRate = 60;
            if(v.heartRate > 100) v.heartRate -= 2; // Trend back normal
        }

        // BP drift
        v.systolic += Math.floor(Math.random() * 5) - 2;
        if(v.systolic < 90) v.systolic = 90;
        if(v.systolic > 180) v.systolic = 180;

        v.diastolic += Math.floor(Math.random() * 3) - 1;
        if(v.diastolic < 60) v.diastolic = 60;
        if(v.diastolic > 110) v.diastolic = 110;

        v.temperature += (Math.random() * 0.2 - 0.1);
        v.temperature = parseFloat(v.temperature.toFixed(1));

        return v;
    }

    async analyzeRiskAndAlert(patient, vitals, doctors, io) {
        const pId = patient._id.toString();
        let issues = [];
        let globalState = SYSTEM_STATE.NORMAL;
        let priority = 'LOW';

        if (vitals.temperature > 101) { issues.push('Fever'); priority = 'MODERATE'; globalState = SYSTEM_STATE.WARNING; }
        if (vitals.heartRate > 120) { issues.push('Tachycardia'); priority = 'HIGH'; globalState = SYSTEM_STATE.CRITICAL; }
        if (vitals.systolic > 150) { issues.push('Hypertension'); priority = 'HIGH'; globalState = SYSTEM_STATE.CRITICAL; }
        if (vitals.spo2 < 90) { issues.push('Hypoxia'); priority = 'CRITICAL'; globalState = SYSTEM_STATE.EMERGENCY; }

        vitals.systemState = globalState;

        if (issues.length > 0) {
            const now = Date.now();
            const lastAlert = this.activePatients.get(`${pId}_alert_time`) || 0;
            
            // Duplicate Prevention: 30s debounce
            if (now - lastAlert > 30000) {
                this.activePatients.set(`${pId}_alert_time`, now);
                
                // 1. Storage Tier (LOW +)
                try {
                    await Alert.create({
                        patientId: pId,
                        type: 'vital_anomaly',
                        severity: priority,
                        message: `Detected: ${issues.join(', ')}`
                    });
                } catch(e) { logger.error('Failed saving alert', e); }

                const payload = {
                    patientId: pId,
                    patientName: patient.name,
                    bedNumber: patient.bedNumber,
                    type: 'vital_anomaly',
                    priority,
                    globalState,
                    message: `Detected: ${issues.join(', ')}`
                };

                // 2. Emission Tier
                if (priority === 'CRITICAL' || priority === 'HIGH') {
                    // Send to standard role rooms globally
                    io.to('role:admin').to('role:doctor').emit('vital_alert', payload);
                } else if (priority === 'MODERATE') {
                    // Passive UI Only - send only to the specific patient's assigned doctor
                    const assignedId = patient.assignedDoctorId || patient.primaryDoctor;
                    if (assignedId) {
                        io.to(`user:${assignedId.toString()}`).emit('vital_alert_passive', payload);
                    }
                }
            }
        }
    }
}

export default new VitalsEngine();
