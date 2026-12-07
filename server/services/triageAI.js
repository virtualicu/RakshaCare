/**
 * AI Triage Assistant Service
 * Interprets vitals data and suggests possible clinical conditions/actions.
 */
export const performTriage = async (vitals) => {
    const { heartRate, spo2, bp } = vitals;
    
    let analysis = "";
    let suggestion = "";
    let priority = "Low";

    // 1. Logic-based Triage (Simulating LLM interpretation)
    if (heartRate > 130 && spo2 < 90) {
        analysis = "Patient exhibiting severe tachycardia and hypoxia simultaneously. High risk of cardiovascular collapse.";
        suggestion = "Immediate ACLS protocol. Prepare for intubation and fluid resuscitation.";
        priority = "Emergency";
    } else if (spo2 < 92) {
        analysis = "Oxygen saturation below clinical threshold. Potential respiratory distress.";
        suggestion = "Start supplementary oxygen (2L/min) and monitor respiratory rate.";
        priority = "High";
    } else if (heartRate > 115) {
        analysis = "Tachycardia detected. Could be due to pain, fever, or dehydration.";
        suggestion = "Verify patient temperature and pain scale. Administer fluids if appropriate.";
        priority = "Medium";
    } else if (bp?.systolic > 160) {
        analysis = "Hypertension detected. Risk of hypertensive crisis.";
        suggestion = "Review antihypertensive medication adherence. Monitor for neurological symptoms.";
        priority = "High";
    } else {
        analysis = "Vitals are within acceptable ICU parameters for the current stability window.";
        suggestion = "Continue standard monitoring protocols.";
        priority = "Normal";
    }

    return {
        timestamp: new Date(),
        vitalsSummary: { heartRate, spo2, bloodPressure: `${bp?.systolic}/${bp?.diastolic}` },
        analysis,
        suggestion,
        priority
    };
};
