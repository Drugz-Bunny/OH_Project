/**
 * Application Routes
 * Handle loan application CRUD operations
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const auditMiddleware = require('../middleware/audit');
const { calculateCreditScore, getAutoDecision, calculateMaxLoanAmount } = require('../services/credit-scoring');
const { analyzeBankStatement } = require('../services/bank-analysis');

/**
 * POST /api/applications
 * Create new loan application
 */
router.post('/', async (req, res) => {
    try {
        const { loanAmount, loanTerm, purpose } = req.body;
        const userId = req.user.userId;

        // Validate input
        if (!loanAmount || !loanTerm) {
            return res.status(400).json({ error: 'Loan amount and term are required' });
        }

        if (loanAmount < 1000 || loanAmount > 50000) {
            return res.status(400).json({ error: 'Loan amount must be between R1,000 and R50,000' });
        }

        if (loanTerm < 1 || loanTerm > 6) {
            return res.status(400).json({ error: 'Loan term must be between 1 and 6 months' });
        }

        // Get user details for affordability check
        const userResult = await db.query(
            'SELECT * FROM users WHERE id = $1',
            [userId]
        );

        const user = userResult.rows[0];

        if (!user.is_verified) {
            return res.status(403).json({ error: 'Please verify your phone number first' });
        }

        // Check for existing pending applications
        const existingApp = await db.query(
            `SELECT id FROM applications 
             WHERE user_id = $1 AND status IN ('pending', 'in_review', 'approved')`,
            [userId]
        );

        if (existingApp.rows.length > 0) {
            return res.status(409).json({ error: 'You have an active application' });
        }

        // Calculate loan details
        const interestRate = 24; // 24% APR as per NCR regulations
        const monthlyRate = interestRate / 12 / 100;
        const totalInterest = Math.round(loanAmount * monthlyRate * loanTerm);
        const totalRepayment = loanAmount + totalInterest;
        const monthlyPayment = Math.round(totalRepayment / loanTerm);

        // Calculate credit score and decision
        const creditResult = await calculateCreditScore(userId);
        const affordability = getAutoDecision(creditResult.score, loanAmount, user.monthly_income || 0);
        
        // Determine status based on decision
        let status = 'pending';
        let autoDecision = true;
        
        if (affordability.decision === 'approve') {
            status = 'approved';
        } else if (affordability.decision === 'reject') {
            status = 'rejected';
            autoDecision = false;
        } else if (affordability.decision === 'manual_review') {
            status = 'in_review';
            autoDecision = false;
        }

        // Create application
        const appResult = await db.query(
            `INSERT INTO applications 
             (user_id, loan_amount, loan_term, interest_rate, total_repayment, monthly_payment,
              purpose, status, risk_score, auto_decision, rejection_reason)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING *`,
            [
                userId, loanAmount, loanTerm, interestRate, totalRepayment, monthlyPayment,
                purpose, status, creditResult.score, autoDecision, affordability.reason
            ]
        );

        const application = appResult.rows[0];

        // Audit log
        await auditMiddleware.logAction(
            req, userId, 'APPLICATION_CREATED', 'application', application.id,
            null, { loanAmount, loanTerm, status }
        );

        res.status(201).json({
            message: status === 'approved' ? 'Application approved!' : status === 'rejected' ? 'Application rejected' : 'Application submitted for review',
            application: {
                id: application.id,
                reference: application.application_reference,
                loanAmount: application.loan_amount,
                loanTerm: application.loan_term,
                interestRate: application.interest_rate,
                totalRepayment: application.total_repayment,
                monthlyPayment: application.monthly_payment,
                status: application.status,
                riskScore: application.risk_score,
                createdAt: application.created_at
            },
            creditAssessment: {
                score: creditResult.score,
                riskCategory: creditResult.riskCategory,
                autoApproved: autoDecision
            }
        });

    } catch (error) {
        console.error('Application creation error:', error);
        res.status(500).json({ error: 'Failed to create application' });
    }
});

/**
 * GET /api/applications
 * Get user's applications
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT id, application_reference, loan_amount, loan_term, 
                    interest_rate, total_repayment, monthly_payment, status,
                    risk_score, created_at, updated_at
             FROM applications 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json({ applications: result.rows });

    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ error: 'Failed to fetch applications' });
    }
});

/**
 * GET /api/applications/:id
 * Get application details
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT * FROM applications 
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        res.json({ application: result.rows[0] });

    } catch (error) {
        console.error('Get application error:', error);
        res.status(500).json({ error: 'Failed to fetch application' });
    }
});

/**
 * POST /api/applications/:id/withdraw
 * Withdraw application
 */
router.post('/:id/withdraw', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await db.query(
            `UPDATE applications 
             SET status = 'withdrawn', updated_at = CURRENT_TIMESTAMP
             WHERE id = $1 AND user_id = $2 AND status IN ('pending', 'in_review')
             RETURNING *`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Application not found or cannot be withdrawn' });
        }

        await auditMiddleware.logAction(
            req, userId, 'APPLICATION_WITHDRAWN', 'application', id, null, null
        );

        res.json({ message: 'Application withdrawn', application: result.rows[0] });

    } catch (error) {
        console.error('Withdraw application error:', error);
        res.status(500).json({ error: 'Failed to withdraw application' });
    }
});

/**
 * POST /api/applications/:id/upload-statement
 * Upload bank statement for analysis
 */
router.post('/:id/upload-statement', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { transactions } = req.body; // Array of transaction objects

        // Verify application belongs to user
        const appResult = await db.query(
            'SELECT id FROM applications WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (appResult.rows.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        // Analyze bank statement
        const analysis = await analyzeBankStatement(id, userId, { transactions });

        // Update application with analysis
        await db.query(
            `UPDATE applications SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
            [id]
        );

        await auditMiddleware.logAction(
            req, userId, 'BANK_STATEMENT_ANALYZED', 'application', id, null, analysis
        );

        res.json({
            message: 'Bank statement analyzed',
            analysis
        });

    } catch (error) {
        console.error('Bank statement upload error:', error);
        res.status(500).json({ error: 'Failed to analyze bank statement' });
    }
});

module.exports = router;