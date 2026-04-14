/**
 * Payment Routes
 * Handle payment processing
 */

const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const auditMiddleware = require('../middleware/audit');

/**
 * GET /api/payments
 * Get user's payment history
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT p.*, l.loan_reference 
             FROM payments p
             LEFT JOIN loans l ON p.loan_id = l.id
             WHERE p.user_id = $1 
             ORDER BY p.created_at DESC`,
            [userId]
        );

        res.json({ payments: result.rows });

    } catch (error) {
        console.error('Get payments error:', error);
        res.status(500).json({ error: 'Failed to fetch payments' });
    }
});

/**
 * GET /api/payments/:id
 * Get payment details
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await db.query(
            `SELECT p.*, l.loan_reference 
             FROM payments p
             LEFT JOIN loans l ON p.loan_id = l.id
             WHERE p.id = $1 AND p.user_id = $2`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Payment not found' });
        }

        res.json({ payment: result.rows[0] });

    } catch (error) {
        console.error('Get payment error:', error);
        res.status(500).json({ error: 'Failed to fetch payment' });
    }
});

/**
 * POST /api/payments/initiate
 * Initiate a payment
 */
router.post('/initiate', async (req, res) => {
    try {
        const { loanId, amount, paymentMethod } = req.body;
        const userId = req.user.userId;

        // Verify loan belongs to user
        const loanResult = await db.query(
            'SELECT * FROM loans WHERE id = $1 AND user_id = $2',
            [loanId, userId]
        );

        if (loanResult.rows.length === 0) {
            return res.status(404).json({ error: 'Loan not found' });
        }

        // Create payment record
        const paymentResult = await db.query(
            `INSERT INTO payments 
             (loan_id, user_id, amount, payment_type, payment_method, status)
             VALUES ($1, $2, $3, $4, $5, 'pending')
             RETURNING *`,
            [loanId, userId, amount, 'repayment', paymentMethod || 'debit_order']
        );

        const payment = paymentResult.rows[0];

        // In production, initiate payment with gateway
        // For now, simulate
        
        await auditMiddleware.logAction(
            req, userId, 'PAYMENT_INITIATED', 'payment', payment.id, null, { amount, loanId }
        );

        res.json({
            message: 'Payment initiated',
            payment: payment,
            gatewayUrl: '/mock-payment-gateway' // Replace with actual gateway URL
        });

    } catch (error) {
        console.error('Payment initiation error:', error);
        res.status(500).json({ error: 'Failed to initiate payment' });
    }
});

/**
 * POST /api/payments/webhook
 * Handle payment gateway webhooks
 */
router.post('/webhook', async (req, res) => {
    try {
        const { paymentId, status, gatewayReference } = req.body;

        // Verify webhook signature in production
        
        // Update payment status
        if (status === 'completed') {
            await db.query(
                `UPDATE payments 
                 SET status = 'completed', 
                     gateway_reference = $1,
                     processed_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [gatewayReference, paymentId]
            );
        } else if (status === 'failed') {
            await db.query(
                `UPDATE payments 
                 SET status = 'failed',
                     gateway_reference = $1
                 WHERE id = $2`,
                [gatewayReference, paymentId]
            );
        }

        res.json({ received: true });

    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});

module.exports = router;