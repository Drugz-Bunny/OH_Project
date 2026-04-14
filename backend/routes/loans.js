/**
 * Loan Routes
 * Handle loan management operations
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const auditMiddleware = require('../middleware/audit');
const contractService = require('../services/contracts');
const repaymentService = require('../services/repayments');

/**
 * GET /api/loans
 * Get user's loans
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT id, loan_reference, principal_amount, interest_rate, term_months,
                    total_amount, remaining_amount, status, start_date, end_date,
                    next_payment_date, next_payment_amount, created_at
             FROM loans 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json({ loans: result.rows });

    } catch (error) {
        console.error('Get loans error:', error);
        res.status(500).json({ error: 'Failed to fetch loans' });
    }
});

/**
 * GET /api/loans/:id
 * Get loan details
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT * FROM loans 
             WHERE id = $1 AND user_id = $2`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Loan not found' });
        }

        // Get repayment schedule
        const repayments = await db.query(
            `SELECT * FROM repayments 
             WHERE loan_id = $1 
             ORDER BY payment_number`,
            [id]
        );

        res.json({
            loan: result.rows[0],
            repayments: repayments.rows
        });

    } catch (error) {
        console.error('Get loan error:', error);
        res.status(500).json({ error: 'Failed to fetch loan' });
    }
});

/**
 * POST /api/loans/:id/sign-contract
 * Sign loan contract electronically
 */
router.post('/:id/sign-contract', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { signature } = req.body;

        // Verify loan belongs to user
        const loanResult = await db.query(
            'SELECT * FROM loans WHERE id = $1 AND user_id = $2 AND status = $3',
            [id, userId, 'approved']
        );

        if (loanResult.rows.length === 0) {
            return res.status(404).json({ error: 'Approved loan not found' });
        }

        const loan = loanResult.rows[0];

        if (loan.contract_signed) {
            return res.status(400).json({ error: 'Contract already signed' });
        }

        // Generate and sign contract
        const contract = await contractService.generateContract(id, {
            signature: signature || `${loan.first_name} ${loan.last_name}`,
            signedAt: new Date().toISOString()
        });

        await auditMiddleware.logAction(
            req, userId, 'CONTRACT_SIGNED', 'loan', id, null, { contractUrl: contract.url }
        );

        res.json({
            message: 'Contract signed successfully',
            contract: contract
        });

    } catch (error) {
        console.error('Sign contract error:', error);
        res.status(500).json({ error: 'Failed to sign contract' });
    }
});

/**
 * GET /api/loans/:id/contract
 * Get loan contract
 */
router.get('/:id/contract', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;

        const loanResult = await db.query(
            'SELECT id, user_id, contract_document_url FROM loans WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (loanResult.rows.length === 0) {
            return res.status(404).json({ error: 'Loan not found' });
        }

        const contract = await contractService.getContract(id);
        
        if (!contract || !contract.contract_document_url) {
            return res.status(404).json({ error: 'Contract not found' });
        }

        res.json({
            contractUrl: contract.contract_document_url,
            signedAt: contract.contract_signed_at
        });

    } catch (error) {
        console.error('Get contract error:', error);
        res.status(500).json({ error: 'Failed to get contract' });
    }
});

/**
 * POST /api/loans/:id/early-repayment
 * Make early repayment
 */
router.post('/:id/early-repayment', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { paymentMethod = 'debit_order' } = req.body;

        const loanResult = await db.query(
            'SELECT * FROM loans WHERE id = $1 AND user_id = $2 AND status = $3',
            [id, userId, 'active']
        );

        if (loanResult.rows.length === 0) {
            return res.status(404).json({ error: 'Active loan not found' });
        }

        const loan = loanResult.rows[0];

        // Calculate early repayment amount (principal + interest up to date)
        const today = new Date();
        const startDate = new Date(loan.start_date);
        const monthsElapsed = Math.max(1, Math.ceil((today - startDate) / (30 * 24 * 60 * 60 * 1000)));
        const interestAmount = Math.round(loan.principal_amount * (loan.interest_rate / 12 / 100) * monthsElapsed);
        const earlyRepaymentAmount = loan.principal_amount + interestAmount;

        // In production, process payment here
        // For now, simulate successful payment
        
        // Update loan status
        await db.query(
            `UPDATE loans 
             SET status = 'paid_off', 
                 remaining_amount = 0,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [id]
        );

        await auditMiddleware.logAction(
            req, userId, 'EARLY_REPAYMENT', 'loan', id, 
            { remainingAmount: loan.remaining_amount },
            { earlyRepaymentAmount, monthsElapsed }
        );

        res.json({
            message: 'Loan paid off successfully',
            repaymentAmount: earlyRepaymentAmount,
            interestSaved: loan.total_amount - earlyRepaymentAmount
        });

    } catch (error) {
        console.error('Early repayment error:', error);
        res.status(500).json({ error: 'Failed to process early repayment' });
    }
});

module.exports = router;