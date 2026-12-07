class AIRiskAnalyzer {
    constructor() {
        this.cache = new Map();
    }
    
    analyze(patientId, vitalsHistory) {
        if (!vitalsHistory || vitalsHistory.length === 0) {
            return {
                heartAttackRisk: 0,
                respiratoryFailureRisk: 0,
                sepsisRisk: 0,
                riskLevel: "LOW",
                confidence: 0
            };
        }

        // Check Cache (15s TTL)
        if (patientId) {
            const cached = this.cache.get(patientId);
            if (cached && Date.now() - cached.time < 15000) {
                return cached.data;
            }
        }

        let heartAttackRisk = 0;
        let respiratoryFailureRisk = 0;
        let sepsisRisk = 0;

        const latest = vitalsHistory[0];

        // --- TREND ANALYSIS (5 vs 20 Ticks) ---
        let recentHR = latest.heartRate || 75;
        let oldHR = recentHR;
        let recentSpO2 = latest.spo2 || 98;
        let oldSpO2 = recentSpO2;
        let recentSys = latest.systolic || 120;
        let oldSys = recentSys;

        // Compare last 5 (short-term) vs last 20 (baseline)
        if (vitalsHistory.length >= 5) {
            const shortTerm = vitalsHistory.slice(0, 5);
            recentHR = shortTerm.reduce((sum, v) => sum + (v.heartRate || 75), 0) / shortTerm.length;
            recentSpO2 = shortTerm.reduce((sum, v) => sum + (v.spo2 || 98), 0) / shortTerm.length;
            recentSys = shortTerm.reduce((sum, v) => sum + (v.systolic || 120), 0) / shortTerm.length;
        }
        if (vitalsHistory.length >= 20) {
            const longTerm = vitalsHistory.slice(5, 20); // The older 15 ticks
            oldHR = longTerm.reduce((sum, v) => sum + (v.heartRate || 75), 0) / longTerm.length || recentHR;
            oldSpO2 = longTerm.reduce((sum, v) => sum + (v.spo2 || 98), 0) / longTerm.length || recentSpO2;
            oldSys = longTerm.reduce((sum, v) => sum + (v.systolic || 120), 0) / longTerm.length || recentSys;
        }

        // --- HEART ATTACK RISK HEURISTICS ---
        if (recentHR > 110) heartAttackRisk += 15;
        if (recentHR > 130) heartAttackRisk += 25;
        if (recentSys > 140) heartAttackRisk += 15;
        if (recentSys > 160) heartAttackRisk += 25;
        
        // HR Trend Spike
        const hrTrend = recentHR - oldHR;
        if (hrTrend > 15) heartAttackRisk += 20;

        // --- RESPIRATORY FAILURE HEURISTICS ---
        if (recentSpO2 < 95) respiratoryFailureRisk += 15;
        if (recentSpO2 < 92) respiratoryFailureRisk += 25;
        if (recentSpO2 < 88) respiratoryFailureRisk += 30;

        // SpO2 Dropping Pattern
        const spo2Drop = oldSpO2 - recentSpO2;
        if (spo2Drop > 2) respiratoryFailureRisk += 20;

        // --- SEPSIS RISK HEURISTICS ---
        if (recentHR > 100) sepsisRisk += 10;
        const temp = latest.temperature || 98.6;
        if (temp > 100.4 || temp < 96.8) sepsisRisk += 20;
        if (temp > 102) sepsisRisk += 15;
        if (recentSys < 90) sepsisRisk += 20;
        
        // BP Dropping Pattern
        const bpSystolicDrop = oldSys - recentSys;
        if (bpSystolicDrop > 10) sepsisRisk += 15;

        // Cap risks at 100
        heartAttackRisk = Math.min(100, Math.round(heartAttackRisk));
        respiratoryFailureRisk = Math.min(100, Math.round(respiratoryFailureRisk));
        sepsisRisk = Math.min(100, Math.round(sepsisRisk));

        // Calculate overall risk level
        const maxRisk = Math.max(heartAttackRisk, respiratoryFailureRisk, sepsisRisk);
        
        let riskLevel = "LOW";
        if (maxRisk >= 80) riskLevel = "CRITICAL";
        else if (maxRisk >= 60) riskLevel = "HIGH";
        else if (maxRisk >= 30) riskLevel = "MODERATE";

        // Confidence increases with more data points
        const confidence = Math.min(0.95, 0.5 + (vitalsHistory.length * 0.0225));

        const result = {
            heartAttackRisk,
            respiratoryFailureRisk,
            sepsisRisk,
            riskLevel,
            confidence: parseFloat(confidence.toFixed(2))
        };

        if (patientId) {
            this.cache.set(patientId, {
                time: Date.now(),
                data: result
            });
        }

        return result;
    }
}

export default new AIRiskAnalyzer();
