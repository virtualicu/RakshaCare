import { GoogleGenAI } from '@google/genai';
import logger from '../utils/logger.js';

let aiInstance = null;
function getAI() {
    if (!aiInstance) {
        aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return aiInstance;
}

let lastSuccessfulModel = null;

export async function getAvailableModels() {
    try {
        const pager = await getAI().models.list();
        const models = [];
        for await (const model of pager) {
            const name = model.name.replace('models/', '');
            if (
                name.includes('gemini') &&
                !name.includes('embedding') &&
                !name.includes('image') &&
                !name.includes('tts')
            ) {
                models.push(name);
            }
        }
        return models.length > 0 ? models : ['gemini-2.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'];
    } catch (err) {
        logger.error(`Failed to fetch models: ${err.message}`);
        return ['gemini-2.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'];
    }
}

export async function generateWithFallback(prompt, options = {}) {
    const { deterministicFallback = null } = options;

    let models;
    try {
        models = await getAvailableModels();
    } catch {
        models = ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'];
    }

    // Prioritize the last successful model
    if (lastSuccessfulModel && models.includes(lastSuccessfulModel)) {
        models = [lastSuccessfulModel, ...models.filter((m) => m !== lastSuccessfulModel)];
    }

    for (const model of models) {
        try {
            logger.info(`[AI] Trying model: ${model}`);
            const response = await getAI().models.generateContent({
                model,
                contents: prompt,
            });

            logger.info(`[AI] Success with model: ${model}`);
            lastSuccessfulModel = model;
            return { modelUsed: model, text: response.text, isFallback: false };
        } catch (err) {
            logger.warn(`[AI] Failed model: ${model} - ${err.message}`);
        }
    }

    logger.error('[AI] All AI models failed. Falling back to deterministic fallback.');
    if (typeof deterministicFallback === 'function') {
        return {
            modelUsed: 'deterministic-fallback',
            text: deterministicFallback(),
            isFallback: true,
        };
    }

    throw new Error('All AI models failed');
}

export function getLastSuccessfulModel() {
    return lastSuccessfulModel;
}
