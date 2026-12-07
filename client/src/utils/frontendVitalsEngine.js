import vitalsDataset from '../data/vitals_sample.json';

const TICK_INTERVAL_MS = 1500;

export const SYSTEM_STATE = {
    NORMAL: 'NORMAL',
    WARNING: 'WARNING',
    CRITICAL: 'CRITICAL',
    EMERGENCY: 'EMERGENCY',
};

function computeSystemState(vitals) {
    if (vitals.spo2 < 90) return SYSTEM_STATE.EMERGENCY;
    if (vitals.heartRate > 120 || vitals.systolic > 150) return SYSTEM_STATE.CRITICAL;
    if (vitals.temperature > 101) return SYSTEM_STATE.WARNING;
    return SYSTEM_STATE.NORMAL;
}

function hashPatientOffset(patientId, length) {
    if (!patientId || !length) return 0;
    let hash = 0;
    for (let i = 0; i < patientId.length; i++) {
        hash = (hash * 31 + patientId.charCodeAt(i)) >>> 0;
    }
    return hash % length;
}

/**
 * Subscribe one or more patient IDs to local frontend vitals iteration.
 * Iterates through vitals_sample.json every 1500ms without using the API/Socket.
 * Immediately emits an initial reading, then advances one row per tick.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeFrontendVitals(patientIds, onUpdate) {
    const ids = (Array.isArray(patientIds) ? patientIds : [patientIds]).filter(Boolean);
    if (ids.length === 0 || !Array.isArray(vitalsDataset) || vitalsDataset.length === 0) {
        return () => {};
    }

    const indices = new Map();
    ids.forEach((id) => {
        indices.set(id, hashPatientOffset(id, vitalsDataset.length));
    });

    const emitTick = () => {
        const now = Date.now();
        ids.forEach((id) => {
            const idx = indices.get(id) ?? 0;
            const row = vitalsDataset[idx];
            indices.set(id, (idx + 1) % vitalsDataset.length);

            onUpdate({
                ...row,
                patientId: id,
                timestamp: now,
                systemState: computeSystemState(row),
            });
        });
    };

    emitTick();
    const intervalId = setInterval(emitTick, TICK_INTERVAL_MS);
    return () => clearInterval(intervalId);
}

