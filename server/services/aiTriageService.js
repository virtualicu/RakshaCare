import { generateWithFallback } from './geminiFallbackService.js';
import logger from '../utils/logger.js';

export const analyzeSymptoms = async (symptoms, patientHistory = '') => {
    const prompt = `
        You are an expert ICU triage AI assistant. A patient is reporting the following symptoms: "${symptoms}".
        ${patientHistory ? `Their brief relevant history is: "${patientHistory}".` : ''}
        
        Analyze the symptoms and provide a response strictly in the following JSON format:
        {
            "possibleCause": "Brief description of the most likely cause",
            "riskLevel": "Low" | "Medium" | "High" | "Critical",
            "suggestedAction": "Clear, actionable next step for the patient or nurse",
            "medicalDisclaimer": "Standard disclaimer that this is not a diagnosis"
        }
        Do not include any markdown formatting or extra text outside the JSON object. Just the raw JSON.`;

    try {
        const { text, modelUsed } = await generateWithFallback(prompt, {
            task: 'triage',
            deterministicFallback: () =>
                JSON.stringify({
                    possibleCause: 'AI triage is temporarily unavailable; clinical review required.',
                    riskLevel: 'Medium',
                    suggestedAction: 'Please consult the attending ICU doctor or nurse directly for symptom evaluation.',
                    medicalDisclaimer: 'AI assistance is temporarily unavailable. This is not a medical diagnosis.',
                }),
        });

        const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        return { ...parsed, modelUsed };
    } catch (error) {
        logger.error(`Gemini Triage Error: ${error.message}`);
        return {
            possibleCause: 'Unable to parse AI response; manual clinical review recommended.',
            riskLevel: 'Medium',
            suggestedAction: 'Contact the on-call ICU clinician to review the reported symptoms.',
            medicalDisclaimer: 'AI assistance is temporarily unavailable. This is not a medical diagnosis.',
        };
    }
};

export const generateMedicalResponse = async (userPrompt, context = '') => {
    const systemPrompt = `
        You are an advanced ICU Medical Assistant. 
        Context: ${context}
        Provide professional, concise, and clinically-sound answers to the user's inquiry.
        Always include a brief medical disclaimer.
        Keep the response clear and helpful for a healthcare professional.`;

    const { text } = await generateWithFallback(`${systemPrompt}\n\nUser Question: ${userPrompt}`, {
        task: 'chat',
        deterministicFallback: () =>
            'AI assistance is temporarily unavailable. Please refer to verified ICU protocols or consult the attending physician directly.',
    });

    return text;
};
