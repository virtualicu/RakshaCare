import AuditLog from '../models/auditModel.js';

export const logAudit = async (req, action, targetId = null, details = '') => {
    try {
        if (!req.user) return; // Don't log if no user context (unless login failure, handled separately)

        await AuditLog.create({
            user: req.user._id,
            action,
            targetId,
            details,
            ip: req.ip || req.connection.remoteAddress
        });
    } catch (error) {
        console.error('Audit Log Error:', error);
        // Don't crash app on audit fail, just log to console
    }
};
