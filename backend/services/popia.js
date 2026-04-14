/**
 * POPIA Compliance Service
 * Handles data subject requests and consent management
 */

const express = require('express');
const db = require('../database/connection');

const router = express.Router();

/**
 * POST /api/popia/access-request
 * Submit data access request (PAIA)
 */
router.post('/access-request', async (req, res) => {
    try {
        const { userId, requestType, description } = req.body;
        
        // In production, this would create a ticket in the helpdesk system
        // For now, we acknowledge the request
        
        res.json({
            message: 'Data access request submitted',
            reference: `PAIA_${Date.now()}`,
            timeline: 'We will respond within 30 days as required by POPIA'
        });
    } catch (error) {
        console.error('Access request error:', error);
        res.status(500).json({ error: 'Failed to submit request' });
    }
});

/**
 * GET /api/popia/consent/:userId
 * Get user's consent status
 */
router.get('/consent/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const userResult = await db.query(
            'SELECT popia_consent, marketing_consent FROM users WHERE id = $1',
            [userId]
        );

        const consentResult = await db.query(
            `SELECT consent_type, consent_given, consent_version, created_at 
             FROM popia_consent_log 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json({
            currentConsent: {
                popia: userResult.rows[0]?.popia_consent || false,
                marketing: userResult.rows[0]?.marketing_consent || false
            },
            consentHistory: consentResult.rows
        });

    } catch (error) {
        console.error('Get consent error:', error);
        res.status(500).json({ error: 'Failed to get consent' });
    }
});

/**
 * POST /api/popia/consent/:userId
 * Update user's consent
 */
router.post('/consent/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { consentType, consentGiven, ipAddress } = req.body;

        // Update user record
        if (consentType === 'popia') {
            await db.query(
                'UPDATE users SET popia_consent = $1 WHERE id = $2',
                [consentGiven, userId]
            );
        } else if (consentType === 'marketing') {
            await db.query(
                'UPDATE users SET marketing_consent = $1 WHERE id = $2',
                [consentGiven, userId]
            );
        }

        // Log consent change
        await db.query(
            `INSERT INTO popia_consent_log 
             (user_id, consent_type, consent_given, consent_version, ip_address)
             VALUES ($1, $2, $3, '1.0', $4)`,
            [userId, consentType, consentGiven, ipAddress || req.ip]
        );

        res.json({
            message: 'Consent updated',
            consentType,
            consentGiven
        });

    } catch (error) {
        console.error('Update consent error:', error);
        res.status(500).json({ error: 'Failed to update consent' });
    }
});

/**
 * GET /api/popia/data-export/:userId
 * Export user's personal data (for data portability)
 */
router.get('/data-export/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // Gather all user data
        const userData = await db.query(
            `SELECT id, email, phone, first_name, last_name, id_number,
                    date_of_birth, address_line1, address_line2, city, province,
                    postal_code, bank_name, branch_code, account_number,
                    employment_status, employer_name, monthly_income,
                    credit_score, risk_category, created_at, updated_at
             FROM users WHERE id = $1`,
            [userId]
        );

        const applications = await db.query(
            `SELECT application_reference, loan_amount, loan_term, status, created_at
             FROM applications WHERE user_id = $1`,
            [userId]
        );

        const loans = await db.query(
            `SELECT loan_reference, principal_amount, total_amount, status, start_date, end_date
             FROM loans WHERE user_id = $1`,
            [userId]
        );

        const payments = await db.query(
            `SELECT amount, payment_type, payment_method, status, created_at
             FROM payments WHERE user_id = $1`,
            [userId]
        );

        const consentHistory = await db.query(
            `SELECT consent_type, consent_given, created_at
             FROM popia_consent_log WHERE user_id = $1`,
            [userId]
        );

        res.json({
            exportDate: new Date().toISOString(),
            user: userData.rows[0],
            applications: applications.rows,
            loans: loans.rows,
            payments: payments.rows,
            consentHistory: consentHistory.rows
        });

    } catch (error) {
        console.error('Data export error:', error);
        res.status(500).json({ error: 'Failed to export data' });
    }
});

/**
 * DELETE /api/popia/data-deletion/:userId
 * Delete user's personal data (right to be forgotten)
 */
router.delete('/data-deletion/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { confirmation } = req.body;

        if (confirmation !== 'DELETE_MY_DATA') {
            return res.status(400).json({ 
                error: 'Please type DELETE_MY_DATA to confirm deletion' 
            });
        }

        // In production, this would be a complex process with audit trails
        // For compliance, we typically soft-delete or anonymize
        
        // Anonymize user data
        await db.query(
            `UPDATE users SET 
                first_name = 'DELETED',
                last_name = 'DELETED',
                email = CONCAT('deleted_', id, '@deleted.com'),
                phone = 'deleted',
                id_number = 'deleted',
                address_line1 = NULL,
                address_line2 = NULL,
                city = NULL,
                province = NULL,
                postal_code = NULL,
                is_active = false
             WHERE id = $1`,
            [userId]
        );

        // Log the deletion request
        await db.query(
            `INSERT INTO audit_logs (user_id, action_type, entity_type, description, ip_address)
             VALUES ($1, 'DATA_DELETED', 'user', 'User requested data deletion', $2)`,
            [userId, req.ip]
        );

        res.json({
            message: 'Your data has been anonymized per POPIA requirements',
            note: 'Some data may be retained for legal and regulatory purposes'
        });

    } catch (error) {
        console.error('Data deletion error:', error);
        res.status(500).json({ error: 'Failed to delete data' });
    }
});

module.exports = {
    router,
    // Export helper functions for use in other modules
    logConsent: async (userId, consentType, consentGiven, ipAddress) => {
        await db.query(
            `INSERT INTO popia_consent_log 
             (user_id, consent_type, consent_given, consent_version, ip_address)
             VALUES ($1, $2, $3, '1.0', $4)`,
            [userId, consentType, consentGiven, ipAddress]
        );
    }
};