/**
 * Audit Trail Middleware
 * Logs all user actions for POPIA compliance
 */

const db = require('../database/connection');

/**
 * Log user action to audit trail
 */
const logAction = async (req, userId, actionType, entityType, entityId, oldValues, newValues) => {
    try {
        await db.query(
            `INSERT INTO audit_logs 
             (user_id, action_type, entity_type, entity_id, old_values, new_values, ip_address, user_agent, description)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                userId,
                actionType,
                entityType,
                entityId,
                oldValues ? JSON.stringify(oldValues) : null,
                newValues ? JSON.stringify(newValues) : null,
                req.ip,
                req.headers['user-agent'],
                `${actionType} on ${entityType}`
            ]
        );
    } catch (error) {
        console.error('Audit log error:', error);
    }
};

/**
 * Request logging middleware
 */
const logRequest = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
    });
    
    next();
};

/**
 * Get audit logs for a user
 */
const getUserAuditLogs = async (userId, options = {}) => {
    const { limit = 50, offset = 0, actionType, entityType, startDate, endDate } = options;
    
    let query = 'SELECT * FROM audit_logs WHERE user_id = $1';
    const params = [userId];
    let paramIndex = 2;

    if (actionType) {
        query += ` AND action_type = $${paramIndex}`;
        params.push(actionType);
        paramIndex++;
    }

    if (entityType) {
        query += ` AND entity_type = $${paramIndex}`;
        params.push(entityType);
        paramIndex++;
    }

    if (startDate) {
        query += ` AND created_at >= $${paramIndex}`;
        params.push(startDate);
        paramIndex++;
    }

    if (endDate) {
        query += ` AND created_at <= $${paramIndex}`;
        params.push(endDate);
        paramIndex++;
    }

    query += ' ORDER BY created_at DESC LIMIT $' + paramIndex + ' OFFSET $' + (paramIndex + 1);
    params.push(limit, offset);

    const result = await db.query(query, params);
    return result.rows;
};

/**
 * Get all audit logs (admin only)
 */
const getAllAuditLogs = async (options = {}) => {
    const { limit = 100, offset = 0, userId, actionType, entityType, startDate, endDate } = options;
    
    let query = 'SELECT al.*, u.email, u.first_name, u.last_name FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (userId) {
        query += ` AND al.user_id = $${paramIndex}`;
        params.push(userId);
        paramIndex++;
    }

    if (actionType) {
        query += ` AND al.action_type = $${paramIndex}`;
        params.push(actionType);
        paramIndex++;
    }

    if (entityType) {
        query += ` AND al.entity_type = $${paramIndex}`;
        params.push(entityType);
        paramIndex++;
    }

    if (startDate) {
        query += ` AND al.created_at >= $${paramIndex}`;
        params.push(startDate);
        paramIndex++;
    }

    if (endDate) {
        query += ` AND al.created_at <= $${paramIndex}`;
        params.push(endDate);
        paramIndex++;
    }

    query += ` ORDER BY al.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    return result.rows;
};

module.exports = {
    logAction,
    logRequest,
    getUserAuditLogs,
    getAllAuditLogs
};