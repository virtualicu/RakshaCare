import Patient from '../models/patientModel.js';
import VitalRecord from '../models/vitalRecordModel.js';
import Record from '../models/recordModel.js';
import Alert from '../models/alertModel.js';
import RiskPrediction from '../models/riskPredictionModel.js';
import vitalsEngine from './vitalsEngine.js';
import socketManager from '../sockets/socketManager.js';
import { generateWithFallback } from './geminiFallbackService.js';
import logger from '../utils/logger.js';

const CHECK_INTERVAL_MS = 5 * 60 * 1000; // Every 5 minutes

function deterministicVitalsCheck() {
    return JSON.stringify({
        serious: false,
        severity: 'LOW',
        confidence: 0,
        risks: [],
        summary: 'AI risk analysis is temporarily unavailable.',
        recommendedAction: 'Please review live vitals directly on the ICU monitor.',
    });
}

class AIVitalsMonitor {
    constructor() {
        this.intervalId = null;
        this.isRunning = false;
    }

    start() {
        if (this.intervalId) return;
        logger.info('🧠 AI Vitals Monitor started: evaluating patient vitals every 5 minutes');
        this.intervalId = setInterval(() => this.runCheckCycle(), CHECK_INTERVAL_MS);
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    async getPatientContext(patient) {
        const pId = patient._id.toString();
        let vitals = vitalsEngine.getLatestVitals(pId);

        if (!vitals) {
            const latestRecord = await VitalRecord.findOne({ patientId: pId }).sort({ createdAt: -1 }).lean();
            if (latestRecord) {
                vitals = latestRecord;
            }
        }

        if (!vitals) return null;

        const recentNotes = await Record.find({ patient: pId })
            .sort({ createdAt: -1 })
            .limit(3)
            .select('type notes createdAt')
            .lean();

        return { vitals, recentNotes };
    }

    async evaluatePatient(patient) {
        const context = await this.getPatientContext(patient);
        if (!context) return null;

        const { vitals, recentNotes } = context;
        const notesText = recentNotes.map((n) => `[${n.type}] ${n.notes}`).join(' | ') || 'None';

        const prompt = `You are an ICU clinical monitoring AI. Evaluate the following patient's current vitals and recent notes to determine if a doctor should check on them immediately.

Patient: ${patient.name || 'ICU Patient'} (Bed: ${patient.bedNumber || 'N/A'})
Current Vitals:
- Heart Rate: ${vitals.heartRate} bpm
- SpO2: ${vitals.spo2}%
- Blood Pressure: ${vitals.systolic}/${vitals.diastolic} mmHg
- Temperature: ${vitals.temperature}°F
- Respiratory Rate: ${vitals.respiratoryRate ?? 'N/A'} breaths/min
- MAP: ${vitals.map ?? 'N/A'} mmHg
- HRV: ${vitals.hrv ?? 'N/A'}
Recent Clinical Notes/Symptoms: ${notesText}

Respond strictly in raw JSON (no markdown):
{
  "serious": true | false,
  "severity": "LOW" | "MODERATE" | "HIGH" | "CRITICAL",
  "confidence": 0.95,
  "risks": [
    { "name": "Heart Attack Risk", "percentage": 0-100 },
    { "name": "Low BP Risk", "percentage": 0-100 },
    { "name": "Respiratory Risk", "percentage": 0-100 }
  ],
  "summary": "Brief clinical reason",
  "recommendedAction": "Clear next step for the doctor"
}
Include any relevant clinical risks that could happen based on the vitals (for example: Heart Attack Risk, Low BP Risk, Hypertension Risk, Respiratory Risk, Sepsis Risk, Arrhythmia Risk) with an estimated percentage (0-100).`;

        const { text, modelUsed, isFallback } = await generateWithFallback(prompt, {
            task: 'vitals_check',
            deterministicFallback: () => deterministicVitalsCheck(vitals),
        });

        let assessment;
        try {
            const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
            assessment = JSON.parse(cleanJson);
        } catch {
            assessment = JSON.parse(deterministicVitalsCheck(vitals));
        }

        const severity = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'].includes(assessment.severity)
            ? assessment.severity
            : 'MODERATE';
        const isSerious = Boolean(assessment.serious) || severity === 'HIGH' || severity === 'CRITICAL';
        const risks = Array.isArray(assessment.risks)
            ? assessment.risks
                .filter((r) => r && r.name)
                .map((r) => ({
                    name: String(r.name),
                    percentage: Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0))),
                }))
            : [];
        const confidence = typeof assessment.confidence === 'number'
            ? Math.max(0, Math.min(1, assessment.confidence))
            : 0.9;

        if (isSerious) {
            await this.triggerDoctorAlert(patient, severity, assessment, modelUsed, isFallback);
        }

        return { ...assessment, severity, serious: isSerious, risks, confidence, modelUsed, isFallback };
    }

    async triggerDoctorAlert(patient, severity, assessment, modelUsed, isFallback) {
        const pId = patient._id.toString();
        const io = socketManager.getIO();
        const message = `[AI 5-Min Check${isFallback ? ' - Safe Fallback' : ''}] ${assessment.summary}. ${assessment.recommendedAction}`;

        try {
            await Alert.create({
                patientId: pId,
                type: 'vital_anomaly',
                severity,
                message,
            });

            const riskScore = severity === 'CRITICAL' ? 90 : 75;
            const riskLevel = severity === 'CRITICAL' ? 'Critical' : 'Elevated';

            const prediction = await RiskPrediction.create({
                patientId: pId,
                riskLevel,
                riskScore,
                confidence: isFallback ? 0.8 : 0.9,
                explanation: assessment.summary,
                message: assessment.recommendedAction,
            });

            if (io) {
                const payload = {
                    patientId: pId,
                    patientName: patient.name,
                    bedNumber: patient.bedNumber,
                    type: 'vital_anomaly',
                    priority: severity,
                    globalState: severity,
                    modelUsed,
                    message,
                };

                io.to('role:admin').to('role:doctor').emit('vital_alert', payload);

                const assignedId = patient.assignedDoctorId || patient.primaryDoctor;
                if (assignedId) {
                    io.to(`user:${assignedId.toString()}`).emit('vital_alert', payload);
                }

                io.emit('risk_prediction', {
                    patientId: pId,
                    riskLevel,
                    riskScore,
                    message: prediction.message,
                    explanation: prediction.explanation,
                    timestamp: prediction.timestamp,
                });
            }
        } catch (err) {
            logger.error(`AI Vitals Monitor alert error for patient ${pId}: ${err.message}`);
        }
    }

    async runCheckCycle() {
        if (this.isRunning) return;
        this.isRunning = true;

        try {
            const patients = await Patient.find({});
            for (const patient of patients) {
                try {
                    await this.evaluatePatient(patient);
                } catch (err) {
                    logger.error(`AI check failed for patient ${patient._id}: ${err.message}`);
                }
            }
        } catch (err) {
            logger.error(`AI Vitals Monitor cycle error: ${err.message}`);
        } finally {
            this.isRunning = false;
        }
    }
}

export default new AIVitalsMonitor();

