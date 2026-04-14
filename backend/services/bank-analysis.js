/**
 * Bank Statement Analysis Service
 * Analyzes bank statements to verify income and spending patterns
 */

const db = require('../database/connection');

/**
 * Analyze bank statement data
 * In production, this would integrate with a bank statement parsing service
 */
const analyzeBankStatement = async (applicationId, userId, statementData) => {
    try {
        const analysis = {
            averageMonthlyIncome: 0,
            averageMonthlyExpenses: 0,
            averageBalance: 0,
            salaryCreditsCount: 0,
            salaryCreditsTotal: 0,
            latestSalaryDate: null,
            existingDebitOrdersTotal: 0,
            riskIndicators: [],
            analysisSummary: '',
            confidenceScore: 0
        };

        // Parse statement transactions (simplified for demo)
        const transactions = statementData.transactions || [];
        
        if (transactions.length === 0) {
            analysis.analysisSummary = 'No transactions found in bank statement';
            return analysis;
        }

        // Calculate averages (last 3 months)
        const monthlyData = {};
        
        for (const tx of transactions) {
            const monthKey = tx.date.substring(0, 7); // YYYY-MM
            
            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = {
                    income: 0,
                    expenses: 0,
                    balance: 0,
                    transactions: 0
                };
            }

            if (tx.type === 'credit') {
                monthlyData[monthKey].income += tx.amount;
                
                // Identify salary credits (large regular deposits)
                if (tx.description && tx.description.toLowerCase().includes('salary')) {
                    analysis.salaryCreditsCount++;
                    analysis.salaryCreditsTotal += tx.amount;
                    if (!analysis.latestSalaryDate || tx.date > analysis.latestSalaryDate) {
                        analysis.latestSalaryDate = tx.date;
                    }
                }
            } else if (tx.type === 'debit') {
                monthlyData[monthKey].expenses += tx.amount;
                
                // Identify debit orders
                if (tx.description && tx.description.toLowerCase().includes('debit order')) {
                    analysis.existingDebitOrdersTotal += tx.amount;
                }
            }
            
            monthlyData[monthKey].transactions++;
            monthlyData[monthKey].balance = tx.runningBalance;
        }

        // Calculate averages
        const months = Object.keys(monthlyData);
        if (months.length > 0) {
            analysis.averageMonthlyIncome = Math.round(
                months.reduce((sum, m) => sum + monthlyData[m].income, 0) / months.length
            );
            analysis.averageMonthlyExpenses = Math.round(
                months.reduce((sum, m) => sum + monthlyData[m].expenses, 0) / months.length
            );
            analysis.averageBalance = Math.round(
                months.reduce((sum, m) => sum + monthlyData[m].balance, 0) / months.length
            );
        }

        // Risk indicators
        if (analysis.averageBalance < 1000) {
            analysis.riskIndicators.push({
                type: 'low_balance',
                severity: 'high',
                description: 'Average balance below R1,000'
            });
        }

        if (analysis.existingDebitOrdersTotal > analysis.averageMonthlyIncome * 0.5) {
            analysis.riskIndicators.push({
                type: 'high_commitments',
                severity: 'high',
                description: 'Existing debit orders exceed 50% of income'
            });
        }

        if (analysis.salaryCreditsCount < 2) {
            analysis.riskIndicators.push({
                type: 'irregular_income',
                severity: 'medium',
                description: 'Fewer than 2 salary credits detected'
            });
        }

        // Calculate confidence score
        let confidence = 50;
        if (analysis.salaryCreditsCount >= 3) confidence += 20;
        if (analysis.riskIndicators.length === 0) confidence += 20;
        if (analysis.averageBalance > 5000) confidence += 10;
        analysis.confidenceScore = Math.min(confidence, 100);

        // Generate summary
        if (analysis.riskIndicators.length === 0) {
            analysis.analysisSummary = 'Bank statement shows stable income and manageable expenses. No significant risk factors identified.';
        } else {
            const highSeverity = analysis.riskIndicators.filter(r => r.severity === 'high');
            if (highSeverity.length > 0) {
                analysis.analysisSummary = `Bank statement analysis identified ${highSeverity.length} high-severity risk factor(s). Manual review recommended.`;
            } else {
                analysis.analysisSummary = 'Bank statement shows some concerns but overall acceptable. Manual review may be needed.';
            }
        }

        // Save analysis to database
        const result = await db.query(
            `INSERT INTO bank_analysis 
             (application_id, user_id, average_monthly_income, average_monthly_expenses, average_balance,
              salary_credits_count, salary_credits_total, latest_salary_date, existing_debit_orders_total,
              risk_indicators, analysis_summary, confidence_score, analyzed_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
             RETURNING id`,
            [
                applicationId, userId, analysis.averageMonthlyIncome, analysis.averageMonthlyExpenses,
                analysis.averageBalance, analysis.salaryCreditsCount, analysis.salaryCreditsTotal,
                analysis.latestSalaryDate, analysis.existingDebitOrdersTotal, JSON.stringify(analysis.riskIndicators),
                analysis.analysisSummary, analysis.confidenceScore
            ]
        );

        return {
            ...analysis,
            id: result.rows[0].id
        };

    } catch (error) {
        console.error('Bank analysis error:', error);
        throw error;
    }
};

/**
 * Get latest bank analysis for a user
 */
const getLatestBankAnalysis = async (userId) => {
    const result = await db.query(
        `SELECT * FROM bank_analysis 
         WHERE user_id = $1 
         ORDER BY created_at DESC LIMIT 1`,
        [userId]
    );

    return result.rows[0] || null;
};

module.exports = {
    analyzeBankStatement,
    getLatestBankAnalysis
};