/**
 * User Routes
 * Handle user profile operations
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../database/connection');
const auditMiddleware = require('../middleware/audit');

/**
 * GET /api/users/me
 * Get current user profile
 */
router.get('/me', async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT id, email, phone, first_name, last_name, id_number,
                    date_of_birth, south_african_resident, address_line1, address_line2,
                    city, province, postal_code, bank_name, branch_code, account_number,
                    employment_status, employer_name, monthly_income,
                    is_verified, is_active, credit_score, risk_category,
                    popia_consent, marketing_consent, last_login, created_at
             FROM users WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = result.rows[0];
        
        // Remove sensitive fields
        delete user.password_hash;

        res.json({ user });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

/**
 * PUT /api/users/me
 * Update current user profile
 */
router.put('/me', async (req, res) => {
    try {
        const userId = req.user.userId;
        const {
            firstName, lastName, phone,
            addressLine1, addressLine2, city, province, postalCode,
            bankName, branchCode, accountNumber,
            employmentStatus, employerName, monthlyIncome
        } = req.body;

        // Build update query dynamically
        const updates = [];
        const values = [];
        let paramIndex = 1;

        const fields = {
            firstName: 'first_name',
            lastName: 'last_name',
            phone: 'phone',
            addressLine1: 'address_line1',
            addressLine2: 'address_line2',
            city: 'city',
            province: 'province',
            postalCode: 'postal_code',
            bankName: 'bank_name',
            branchCode: 'branch_code',
            accountNumber: 'account_number',
            employmentStatus: 'employment_status',
            employerName: 'employer_name',
            monthlyIncome: 'monthly_income'
        };

        for (const [key, dbField] of Object.entries(fields)) {
            if (req.body[key] !== undefined) {
                updates.push(`${dbField} = $${paramIndex}`);
                values.push(req.body[key]);
                paramIndex++;
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        values.push(userId);

        const result = await db.query(
            `UPDATE users 
             SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
             WHERE id = $${paramIndex}
             RETURNING id, email, phone, first_name, last_name`,
            values
        );

        await auditMiddleware.logAction(
            req, userId, 'PROFILE_UPDATED', 'user', userId, null, { updatedFields: Object.keys(req.body) }
        );

        res.json({
            message: 'Profile updated',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

/**
 * PUT /api/users/me/password
 * Change password
 */
router.put('/me/password', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current and new password required' });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ error: 'New password must be at least 8 characters' });
        }

        // Get current password hash
        const userResult = await db.query(
            'SELECT password_hash FROM users WHERE id = $1',
            [userId]
        );

        const validPassword = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        // Hash new password
        const newHash = await bcrypt.hash(newPassword, 12);

        await db.query(
            'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newHash, userId]
        );

        await auditMiddleware.logAction(
            req, userId, 'PASSWORD_CHANGED', 'user', userId, null, null
        );

        res.json({ message: 'Password changed successfully' });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Failed to change password' });
    }
});

/**
 * GET /api/users/me/audit-log
 * Get user's audit log (for POPIA)
 */
router.get('/me/audit-log', async (req, res) => {
    try {
        const userId = req.user.userId;
        const { limit = 50, offset = 0, startDate, endDate } = req.query;

        const logs = await auditMiddleware.getUserAuditLogs(userId, {
            limit: parseInt(limit),
            offset: parseInt(offset),
            startDate,
            endDate
        });

        res.json({ auditLog: logs });

    } catch (error) {
        console.error('Get audit log error:', error);
        res.status(500).json({ error: 'Failed to fetch audit log' });
    }
});

module.exports = router;