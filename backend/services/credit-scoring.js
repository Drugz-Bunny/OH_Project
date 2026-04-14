/**
 * Credit Scoring Service
 * Automatic loan approval based on credit risk assessment
 */

const db = require('../database/connection');

/**
 * Calculate credit score for a user based on various factors
 */
const calculateCreditScore = async (userId) => {
    try {
        // Get user details
        const userResult = await db.query(
            'SELECT * FROM users WHERE id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            throw new Error('User not found');
        }

        const user = userResult.rows[0];
        let score = 500; // Base score
        const factors = [];

        // Factor 1: Employment status (max 100 points)
        const employmentScores = {
            'employed': 100,
            'self_employed': 80,
            'contract': 60,
            'pension': 50,
            'unemployed': 0
        };
        const employmentScore = employmentScores[user.employment_status] || 0;
        score += employmentScore;
        factors.push({ factor: 'employment', score: employmentScore, description: 'Employment status' });

        // Factor 2: Income level (max 150 points)
        if (user.monthly_income) {
            if (user.monthly_income >= 25000) {
                score += 150;
                factors.push({ factor: 'income', score: 150, description: 'Monthly income R25,000+' });
            } else if (user.monthly_income >= 15000) {
                score += 100;
                factors.push({ factor: 'income', score: 100, description: 'Monthly income R15,000-R24,999' });
            } else if (user.monthly_income >= 8000) {
                score += 50;
                factors.push({ factor: 'income', score: 50, description: 'Monthly income R8,000-R14,999' });
            } else {
                score += 20;
                factors.push({ factor: 'income', score: 20, description: 'Monthly income below R8,000' });
            }
        }

        // Factor 3: Account age (max 50 points)
        const accountAge = (new Date() - new Date(user.created_at)) / (1000 * 60 * 60 * 24);
        if (accountAge >= 365) {
            score += 50;
            factors.push({ factor: 'account_age', score: 50, description: 'Account over 1 year' });
        } else if (accountAge >= 180) {
            score += 30;
            factors.push({ factor: 'account_age', score: 30, description: 'Account 6-12 months' });
        } else if (accountAge >= 30) {
            score += 10;
            factors.push({ factor: 'account_age', score: 10, description: 'Account 1-6 months' });
        }

        // Factor 4: Verification status (max 50 points)
        if (user.is_verified) {
            score += 50;
            factors.push({ factor: 'verification', score: 50, description: 'Phone verified' });
        }

        // Factor 5: Previous loan history (max 100 points)
        const loanHistory = await db.query(
            `SELECT status, COUNT(*) as count 
             FROM loans WHERE user_id = $1 
             GROUP BY status`,
            [userId]
        );

        const paidLoans = loanHistory.rows.find(l => l.status === 'paid_off');
        const activeLoans = loanHistory.rows.find(l => l.status === 'active');
        const defaultedLoans = loanHistory.rows.find(l => l.status === 'defaulted');

        if (paidLoans && paidLoans.count > 0) {
            const paidScore = Math.min(paidLoans.count * 20, 100);
            score += paidScore;
            factors.push({ factor: 'loan_history', score: paidScore, description: `${paidLoans.count} previous loans paid off` });
        }

        if (defaultedLoans && defaultedLoans.count > 0) {
            score -= defaultedLoans.count * 50;
            factors.push({ factor: 'default_history', score: -defaultedLoans.count * 50, description: `${defaultedLoans.count} defaulted loans` });
        }

        // Factor 6: Bank analysis (max 100 points)
        const bankAnalysis = await db.query(
            `SELECT * FROM bank_analysis 
             WHERE user_id = $1 
             ORDER BY created_at DESC LIMIT 1`,
            [userId]
        );

        if (bankAnalysis.rows.length > 0) {
            const analysis = bankAnalysis.rows[0];
            
            // Positive balance trend
            if (analysis.average_balance > 5000) {
                score += 30;
                factors.push({ factor: 'bank_balance', score: 30, description: 'Healthy average balance' });
            }

            // Regular salary credits
            if (analysis.salary_credits_count >= 3) {
                score += 40;
                factors.push({ factor: 'salary_regularity', score: 40, description: 'Regular salary credits' });
            }

            // Low existing obligations
            if (analysis.existing_debit_orders_total < user.monthly_income * 0.3) {
                score += 30;
                factors.push({ factor: 'low_debits', score: 30, description: 'Low existing debit orders' });
            }
        }

        // Cap score between 100 and 999
        score = Math.max(100, Math.min(999, score));

        // Determine risk category
        let riskCategory;
        if (score >= 700) {
            riskCategory = 'low';
        } else if (score >= 500) {
            riskCategory = 'medium';
        } else if (score >= 350) {
            riskCategory = 'high';
        } else {
            riskCategory = 'very_high';
        }

        // Save to history
        await db.query(
            `INSERT INTO credit_score_history 
             (user_id, score, risk_category, factors, previous_score, change_reason)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, score, riskCategory, JSON.stringify(factors), user.credit_score, 'New calculation']
        );

        // Update user record
        await db.query(
            'UPDATE users SET credit_score = $1, risk_category = $2 WHERE id = $3',
            [score, riskCategory, userId]
        );

        return { score, riskCategory, factors };

    } catch (error) {
        console.error('Credit scoring error:', error);
        throw error;
    }
};

/**
 * Determine automatic decision based on credit score
 */
const getAutoDecision = (creditScore, loanAmount, monthlyIncome) => {
    const annualIncome = monthlyIncome * 12;
    const loanToIncomeRatio = loanAmount / annualIncome;

    // Reject if loan exceeds 30% of annual income
    if (loanToIncomeRatio > 0.3) {
        return {
            decision: 'reject',
            reason: 'Loan amount exceeds affordability threshold',
            requiresManualReview: true
        };
    }

    // Auto-approve for good credit
    if (creditScore >= 700) {
        return {
            decision: 'approve',
            reason: 'Excellent credit score',
            requiresManualReview: false,
            interestRateModifier: 0
        };
    }

    // Auto-approve for medium credit with reasonable loan
    if (creditScore >= 550 && loanToIncomeRatio <= 0.15) {
        return {
            decision: 'approve',
            reason: 'Good credit and affordable loan',
            requiresManualReview: false,
            interestRateModifier: 0.02 // +2% interest
        };
    }

    // Manual review for borderline cases
    if (creditScore >= 450) {
        return {
            decision: 'manual_review',
            reason: 'Credit score requires manual assessment',
            requiresManualReview: true
        };
    }

    // Auto-reject for poor credit
    return {
        decision: 'reject',
        reason: 'Credit score below acceptable threshold',
        requiresManualReview: false
    };
};

/**
 * Calculate maximum loan amount based on credit profile
 */
const calculateMaxLoanAmount = (creditScore, monthlyIncome) => {
    let multiplier;
    
    if (creditScore >= 700) {
        multiplier = 5; // 5x monthly income
    } else if (creditScore >= 550) {
        multiplier = 3; // 3x monthly income
    } else if (creditScore >= 450) {
        multiplier = 2; // 2x monthly income
    } else {
        multiplier = 1; // 1x monthly income
    }

    const maxAmount = Math.min(monthlyIncome * multiplier, 50000); // Cap at R50,000
    return Math.round(maxAmount / 500) * 500; // Round to nearest R500
};

module.exports = {
    calculateCreditScore,
    getAutoDecision,
    calculateMaxLoanAmount
};