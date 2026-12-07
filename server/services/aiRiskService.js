import RiskPrediction from '../models/riskPredictionModel.js';
import Patient from '../models/patientModel.js';
import socketService from './socketService.js';

const lastEvaluation = new Map();
const COOLDOWN_MS = 15000;

/**
 * Analyzes vitals trends and predicts health risk.
 * @param {string} patientId - MongoDB ID of the patient.
 * @param {Array} vitalsHistory - Array of the last 20 vitals records.
 */
export const analyzeVitalsTrend = async (patientId, vitalsHistory) => {
    // 1. Cooldown Check
    const now = Date.now();
    const last = lastEvaluation.get(patientId.toString()) || 0;
    if (now - last < COOLDOWN_MS) return null;
    
    lastEvaluation.set(patientId.toString(), now);

    if (!vitalsHistory || vitalsHistory.length === 0) return null;

    // 2. Risk Calculation Logic
    const latest = vitalsHistory[vitalsHistory.length - 1];
    let riskScore = 0;
    let reasons = [];

    // Heart Rate check
    if (latest.heartRate > 140 || latest.heartRate < 40) {
        riskScore += 40;
        reasons.push("Critical heart rate");
    } else if (latest.heartRate > 110 || latest.heartRate < 55) {
        riskScore += 20;
        reasons.push("Abnormal heart rate");
    }

    // Oxygen Saturation check
    if (latest.spo2 < 88) {
        riskScore += 50;
        reasons.push("Severe oxygen desaturation");
    } else if (latest.spo2 < 93) {
        riskScore += 25;
        reasons.push("Moderate oxygen drop");
    }

    // Blood Pressure check (systolic)
    if (latest.bloodPressure?.systolic > 180 || latest.bloodPressure?.systolic < 80) {
        riskScore += 30;
        reasons.push("Critical blood pressure");
    } else if (latest.bloodPressure?.systolic > 150 || latest.bloodPressure?.systolic < 95) {
        riskScore += 15;
        reasons.push("High blood pressure");
    }

    // Trend analysis (Simple version: compare last 5 vs previous 15)
    if (vitalsHistory.length >= 10) {
        const recentAvgSpO2 = vitalsHistory.slice(-5).reduce((acc, v) => acc + v.spo2, 0) / 5;
        const previousAvgSpO2 = vitalsHistory.slice(-10, -5).reduce((acc, v) => acc + v.spo2, 0) / 5;
        
        if (recentAvgSpO2 < previousAvgSpO2 - 2) {
            riskScore += 15;
            reasons.push("Declining oxygen trend");
        }
    }

    // Cap at 100
    riskScore = Math.min(riskScore, 100);

    // Determine Risk Level
    let riskLevel = 'Normal';
    if (riskScore >= 70) riskLevel = 'Critical';
    else if (riskScore >= 35) riskLevel = 'Elevated';

    // 3. Save to DB
    const prediction = await RiskPrediction.create({
        patientId,
        riskLevel,
        riskScore,
        confidence: 0.85 + (Math.random() * 0.1), // Simulated confidence
        explanation: reasons.length > 0 ? reasons.join(", ") : "Stable vitals within normal parameters",
        message: riskLevel === 'Critical' ? "Immediate consultation recommended." : 
                riskLevel === 'Elevated' ? "Monitor closely for further deterioration." : 
                "Patient stable."
    });

    // 4. Emit Socket Event
    socketService.getIo().emit('risk_prediction', {
        patientId,
        riskLevel,
        riskScore,
        message: prediction.message,
        explanation: prediction.explanation,
        timestamp: prediction.timestamp
    });

    return prediction;
};
