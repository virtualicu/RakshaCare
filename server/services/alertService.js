import Alert from '../models/alertModel.js';
import { logActivity } from './activityLogService.js';

export const createAlert = async (alertData) => {
    const alert = await Alert.create(alertData);
    
    // Log the anomaly
    await logActivity({
        userId: null, 
        patientId: alert.patient,
        activityType: 'vitals_anomaly',
        description: `Critical alert: ${alert.message}`,
        metadata: { alertId: alert._id?.toString(), severity: alert.severity }
    });

    // Alert Escalation Logic: 30 second timeout for critical alerts
    if (alert.severity === 'critical') {
        setTimeout(async () => {
            const currentAlert = await Alert.findById(alert._id);
            if (currentAlert && !currentAlert.acknowledged) {
                await escalateAlert(currentAlert._id);
            }
        }, 30000); // 30 seconds
    }
    
    return alert;
};

export const escalateAlert = async (alertId) => {
    const alert = await Alert.findById(alertId);
    if (!alert || alert.acknowledged) return;

    alert.isEscalated = true;
    alert.message = `[ESCALATED] ${alert.message}`;
    await alert.save();

    await logActivity({
        userId: null,
        patientId: alert.patient,
        activityType: 'alert_escalated',
        description: `Alert #${alertId} escalated to Admin (Unacknowledged > 30s)`,
        metadata: { alertId: alertId.toString() }
    });

    // Notify administrators specifically (socket logic)
    // socket.io instance can be used here if passed or via an event emitter
    // For now we assume the global 'new_alert' broadcast covers it, 
    // but the DB persistent state 'isEscalated' is updated.
};

export const getAlertsByPatient = async (patientId) => {
    return await Alert.find({ patient: patientId })
        .sort({ severity: -1, timestamp: -1 });
};

export const getUnacknowledgedAlerts = async () => {
    return await Alert.find({ acknowledged: false })
        .populate('patient', 'name bedNumber')
        .sort({ severity: -1, timestamp: -1 });
};

export const acknowledgeAlert = async (alertId, userId) => {
    const alert = await Alert.findById(alertId);
    if (!alert) return null;
    
    alert.acknowledged = true;
    alert.acknowledgedBy = userId;
    alert.acknowledgedAt = Date.now();
    await alert.save();
    
    await logActivity({
        userId,
        patientId: alert.patient,
        activityType: 'alert_acknowledged',
        description: `Critical alert acknowledged by staff`,
        metadata: { alertId: alertId.toString() }
    });
    
    return alert;
};
