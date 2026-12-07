import ActivityLog from '../models/activitylogModel.js';
import logger from '../utils/logger.js';

/**
 * Log a clinical or system activity
 * @param {Object} params - { userId, patientId, activityType, description, metadata }
 */
export const logActivity = async ({ userId, patientId, activityType, description, metadata = {} }) => {
    try {
        const log = await ActivityLog.create({
            userId,
            patientId,
            activityType,
            description,
            metadata,
            timestamp: new Date()
        });
        return log;
    } catch (error) {
        logger.error(`Failed to log activity: ${error.message}`);
        return null;
    }
};

/**
 * Get chronological history for a patient
 * @param {String} patientId 
 */
export const getPatientHistory = async (patientId) => {
    try {
        const logs = await ActivityLog.find({ patientId })
            .populate('userId', 'name role')
            .sort({ timestamp: -1 });
        
        // Transform for MedicalTimeline component
        return logs.map(log => ({
            id: log._id,
            type: mapActivityToEventType(log.activityType),
            title: formatActivityTitle(log.activityType),
            description: log.description,
            timestamp: log.timestamp,
            metadata: log.metadata,
            actor: log.userId?.name || 'System'
        }));
    } catch (error) {
        logger.error(`Error fetching patient history: ${error.message}`);
        throw error;
    }
};

const mapActivityToEventType = (type) => {
    const map = {
        patient_admitted: 'ADMISSION',
        appointment_confirmed: 'CONSULTATION',
        appointment_completed: 'CONSULTATION',
        note_added: 'NOTE',
        vitals_anomaly: 'ANOMALY',
        alert_acknowledged: 'NOTE'
    };
    return map[type] || 'LOG';
};

const formatActivityTitle = (type) => {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};
