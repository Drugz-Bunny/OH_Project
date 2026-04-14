<?php
/**
 * Loan Calculator Page Template
 */
get_header();
?>

<main>
    <section class="hero" style="padding: 2rem 0;">
        <div class="container">
            <h1>Loan Calculator</h1>
            <p>Calculate your monthly repayments instantly</p>
        </div>
    </section>

    <section>
        <div class="container">
            <div class="calculator" style="max-width: 700px;">
                <h2>Estimate Your Loan</h2>
                
                <div class="form-group">
                    <label for="loan-amount">Loan Amount (R)</label>
                    <input type="range" id="loan-amount" min="1000" max="50000" step="500" value="10000" oninput="updateCalculator()">
                    <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
                        <span>R1,000</span>
                        <span style="font-weight: bold; font-size: 1.2rem;">R<span id="amount-display">10,000</span></span>
                        <span>R50,000</span>
                    </div>
                </div>

                <div class="form-group">
                    <label for="loan-term">Repayment Period</label>
                    <select id="loan-term" onchange="updateCalculator()">
                        <option value="1">1 Month</option>
                        <option value="2">2 Months</option>
                        <option value="3" selected>3 Months</option>
                        <option value="4">4 Months</option>
                        <option value="5">5 Months</option>
                        <option value="6">6 Months</option>
                    </select>
                </div>

                <div class="calculator-results">
                    <h3 style="margin-bottom: 1rem; text-align: center;">Repayment Summary</h3>
                    <div class="result-item">
                        <span>Annual Interest Rate (APR)</span>
                        <span>24%</span>
                    </div>
                    <div class="result-item">
                        <span>Monthly Interest</span>
                        <span>R<span id="monthly-interest">200</span></span>
                    </div>
                    <div class="result-item">
                        <span>Total Interest</span>
                        <span>R<span id="total-interest">600</span></span>
                    </div>
                    <div class="result-item">
                        <span>Total Amount to Repay</span>
                        <span>R<span id="total-repay">10,600</span></span>
                    </div>
                    <div class="result-item" style="font-size: 1.1rem;">
                        <span>Monthly Payment</span>
                        <span style="color: var(--secondary-color);">R<span id="monthly-payment">3,534</span></span>
                    </div>
                </div>

                <div style="text-align: center; margin-top: 2rem;">
                    <button class="btn btn-primary" onclick="applyWithCalculator()">Apply for This Loan</button>
                    <button class="btn btn-secondary" onclick="shareCalculation()">Share Calculation</button>
                </div>

                <div style="margin-top: 2rem; padding: 1rem; background: #fff3cd; border-radius: 5px;">
                    <h4 style="color: #856404; margin-bottom: 0.5rem;">Important Note</h4>
                    <p style="font-size: 0.9rem; color: #856404;">
                        * This is an estimate based on 24% APR. The actual interest rate may vary based on your credit assessment. 
                        All loans are subject to approval and the final rate offered may differ from the estimate shown.
                    </p>
                </div>
            </div>
        </div>
    </section>

    <section style="background: #f8f9fa;">
        <div class="container">
            <h2 class="section-title">Understanding Your Loan</h2>
            <div class="features" style="max-width: 900px; margin: 0 auto;">
                <div class="feature-card">
                    <h3>💰 Loan Amount</h3>
                    <p>Borrow between R1,000 and R50,000 depending on your needs and eligibility.</p>
                </div>
                <div class="feature-card">
                    <h3>📅 Repayment Terms</h3>
                    <p>Choose to repay over 1 to 6 months. Shorter terms mean less interest overall.</p>
                </div>
                <div class="feature-card">
                    <h3>📈 Interest Rate</h3>
                    <p>Our standard rate starts at 24% APR. Your actual rate depends on credit assessment.</p>
                </div>
                <div class="feature-card">
                    <h3>🔒 No Hidden Fees</h3>
                    <p>We believe in transparency. No origination fees, no early repayment penalties.</p>
                </div>
            </div>
        </div>
    </section>

    <section>
        <div class="container" style="text-align: center;">
            <h2>Need Help Deciding?</h2>
            <p style="margin: 1rem 0 2rem;">Our team can help you choose the right loan amount and term</p>
            <a href="https://wa.me/27XXXXXXXXX" class="btn btn-primary">Chat on WhatsApp</a>
            <a href="/contact" class="btn btn-secondary" style="margin-left: 1rem;">Contact Us</a>
        </div>
    </section>
</main>

<script>
function updateCalculator() {
    const amount = parseInt(document.getElementById('loan-amount').value);
    const term = parseInt(document.getElementById('loan-term').value);
    const annualRate = 0.24;
    const monthlyRate = annualRate / 12;
    
    document.getElementById('amount-display').textContent = amount.toLocaleString();
    
    const monthlyInterest = Math.round(amount * monthlyRate);
    const totalInterest = Math.round(monthlyInterest * term);
    const totalRepay = amount + totalInterest;
    const monthlyPayment = Math.round(totalRepay / term);
    
    document.getElementById('monthly-interest').textContent = monthlyInterest.toLocaleString();
    document.getElementById('total-interest').textContent = totalInterest.toLocaleString();
    document.getElementById('total-repay').textContent = totalRepay.toLocaleString();
    document.getElementById('monthly-payment').textContent = monthlyPayment.toLocaleString();
}

function applyWithCalculator() {
    const amount = document.getElementById('loan-amount').value;
    const term = document.getElementById('loan-term').value;
    window.location.href = '/apply?amount=' + amount + '&term=' + term;
}

function shareCalculation() {
    const amount = document.getElementById('loan-amount').value;
    const term = document.getElementById('loan-term').value;
    const total = document.getElementById('total-repay').textContent;
    const monthly = document.getElementById('monthly-payment').textContent;
    
    const message = encodeURIComponent(
        'Hi, I\'d like to inquire about a R' + amount + ' loan for ' + term + 
        ' months. Based on the calculator, total repayment would be R' + total + 
        ' (R' + monthly + '/month)'
    );
    
    window.open('https://wa.me/27XXXXXXXXX?text=' + message, '_blank');
}

// Initialize
document.addEventListener('DOMContentLoaded', updateCalculator);
</script>

<?php
get_footer();