/**
 * Repayment Service
 * Handles automated debit order collections
 */

const cron = require('node-cron');
const db = require('../database/connection');
const auditMiddleware = require('../middleware/audit');

let scheduledJobs = [];

/**
 * Initialize scheduled repayment jobs
 */
const initScheduledJobs = () => {
    // Run daily at 6 AM to check for due repayments
    const dailyCheck = cron.schedule('0 6 * * *', async () => {
        console.log('Running daily repayment check...');
        await processDueRepayments();
    });
    scheduledJobs.push(dailyCheck);

    // Run hourly to process pending payments
    const hourlyProcess = cron.schedule('0 * * * *', async () => {
        console.log('Running hourly payment processing...');
        await processPendingPayments();
    });
    scheduledJobs.push(hourlyProcess);

    console.log('Repayment scheduled jobs initialized');
};

/**
 * Process due repayments - trigger debit orders
 */
const processDueRepayments = async () => {
    try {
        const result = await db.query(
            `SELECT r.*, l.user_id, l.loan_reference, u.phone, u.email,
                    u.bank_name, u.branch_code, u.account_number
             FROM repayments r
             JOIN loans l ON r.loan_id = l.id
             JOIN users u ON l.user_id = u.id
             WHERE r.status = 'pending' 
               AND r.due_date <= CURRENT_DATE
               AND l.status = 'active'`
        );

        for (const repayment of result.rows) {
            await processDebitOrder(repayment);
        }

        console.log(`Processed ${result.rows.length} due repayments`);
    } catch (error) {
        console.error('Process due repayments error:', error);
    }
};

/**
 * Process a single debit order
 */
const processDebitOrder = async (repayment) => {
    try {
        // In production, integrate with payment gateway for debit order
        // For now, simulate successful payment

        console.log(`Processing debit order for loan ${repayment.loan_reference}, payment ${repayment.payment_number}`);

        // Update repayment status
        await db.query(
            `UPDATE repayments 
             SET status = 'paid', 
                 paid_amount = total_amount,
                 balance_amount = 0,
                 paid_at = CURRENT_TIMESTAMP,
                 payment_method = 'debit_order',
                 payment_reference = $1
             WHERE id = $2`,
            [`DEBIT_${Date.now()}`, repayment.id]
        );

        // Create payment record
        await db.query(
            `INSERT INTO payments 
             (loan_id, repayment_id, user_id, amount, payment_type, payment_method, status, processed_at)
             VALUES ($1, $2, $3, $4, 'repayment', 'debit_order', 'completed', CURRENT_TIMESTAMP)`,
            [repayment.loan_id, repayment.id, repayment.user_id, repayment.total_amount]
        );

        // Update loan remaining amount
        const loanResult = await db.query(
            'SELECT remaining_amount FROM loans WHERE id = $1',
            [repayment.loan_id]
        );

        const newRemaining = Math.max(0, loanResult.rows[0].remaining_amount - repayment.total_amount);

        await db.query(
            `UPDATE loans 
             SET remaining_amount = $1,
                 next_payment_date = (
                     SELECT due_date FROM repayments 
                     WHERE loan_id = $1 AND status = 'pending' 
                     ORDER BY payment_number LIMIT 1
                 ),
                 next_payment_amount = (
                     SELECT total_amount FROM repayments 
                     WHERE loan_id = $1 AND status = 'pending' 
                     ORDER BY payment_number LIMIT 1
                 )
             WHERE id = $1`,
            [newRemaining, repayment.loan_id]
        );

        // Check if loan is paid off
        if (newRemaining <= 0) {
            await db.query(
                `UPDATE loans SET status = 'paid_off' WHERE id = $1`,
                [repayment.loan_id]
            );
        }

    } catch (error) {
        console.error('Process debit order error:', error);
        
        // Mark as failed
        await db.query(
            `UPDATE repayments SET status = 'failed' WHERE id = $1`,
            [repayment.id]
        );
    }
};

/**
 * Process pending/failed payments with retry logic
 */
const processPendingPayments = async () => {
    try {
        // Find failed repayments that can be retried (within 3 days of due date)
        const result = await db.query(
            `SELECT r.*, l.user_id
             FROM repayments r
             JOIN loans l ON r.loan_id = l.id
             WHERE r.status = 'failed' 
               AND r.due_date >= CURRENT_DATE - INTERVAL '3 days'
               AND r.due_date <= CURRENT_DATE`
        );

        for (const repayment of result.rows) {
            console.log(`Retrying repayment ${repayment.id}`);
            await processDebitOrder(repayment);
        }

    } catch (error) {
        console.error('Process pending payments error:', error);
    }
};

/**
 * Generate repayment schedule for a loan
 */
const generateRepaymentSchedule = async (loanId) => {
    try {
        const loanResult = await db.query(
            'SELECT * FROM loans WHERE id = $1',
            [loanId]
        );

        const loan = loanResult.rows[0];
        
        // Delete any existing repayment schedule
        await db.query('DELETE FROM repayments WHERE loan_id = $1', [loanId]);

        // Generate monthly repayments
        const monthlyPayment = loan.total_amount / loan.term_months;
        const monthlyInterest = (loan.principal_amount * loan.interest_rate / 12 / 100);
        const monthlyPrincipal = monthlyPayment - monthlyInterest;

        const repayments = [];
        
        for (let i = 1; i <= loan.term_months; i++) {
            const dueDate = new Date(loan.start_date);
            dueDate.setMonth(dueDate.getMonth() + i);

            await db.query(
                `INSERT INTO repayments 
                 (loan_id, payment_number, due_date, principal_amount, interest_amount, 
                  total_amount, balance_amount, status)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
                [
                    loanId,
                    i,
                    dueDate.toISOString().split('T')[0],
                    monthlyPrincipal,
                    monthlyInterest,
                    monthlyPayment,
                    monthlyPayment
                ]
            );
        }

        // Update loan with first payment details
        const firstRepayment = await db.query(
            'SELECT due_date, total_amount FROM repayments WHERE loan_id = $1 ORDER BY payment_number LIMIT 1',
            [loanId]
        );

        await db.query(
            `UPDATE loans 
             SET next_payment_date = $1, 
                 next_payment_amount = $2 
             WHERE id = $3`,
            [firstRepayment.rows[0].due_date, firstRepayment.rows[0].total_amount, loanId]
        );

        return true;

    } catch (error) {
        console.error('Generate repayment schedule error:', error);
        throw error;
    }
};

/**
 * Stop all scheduled jobs
 */
const stopScheduledJobs = () => {
    scheduledJobs.forEach(job => job.stop());
    scheduledJobs = [];
};

module.exports = {
    initScheduledJobs,
    stopScheduledJobs,
    processDueRepayments,
    processDebitOrder,
    generateRepaymentSchedule
};