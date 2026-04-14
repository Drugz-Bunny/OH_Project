<?php
/**
 * Main template file for SA Fintech Loan Theme
 */
get_header();
?>

<main>
    <!-- Hero Section -->
    <section class="hero">
        <div class="container">
            <h1>Quick & Easy South African Loans</h1>
            <p class="loan-amounts">Borrow from <strong>R1,000</strong> to <strong>R50,000</strong></p>
            <p>Competitive interest rates starting from 24% APR | Fast approval within minutes</p>
            <div style="margin-top: 2rem;">
                <a href="#calculator" class="btn btn-primary">Calculate Your Loan</a>
                <a href="/requirements" class="btn btn-secondary" style="margin-left: 1rem;">Check Eligibility</a>
            </div>
        </div>
    </section>

    <!-- Trust Signals -->
    <section style="background: #f8f9fa; padding: 1.5rem 0;">
        <div class="container">
            <div class="trust-signals">
                <div class="trust-badge">
                    <span>🔒</span>
                    <span>256-bit SSL Encryption</span>
                </div>
                <div class="trust-badge">
                    <span>✅</span>
                    <span>NCR Registered</span>
                </div>
                <div class="trust-badge">
                    <span>🛡️</span>
                    <span>POPIA Compliant</span>
                </div>
                <div class="trust-badge">
                    <span>⚡</span>
                    <span>Same-Day Payouts</span>
                </div>
            </div>
        </div>
    </section>

    <!-- Features Section -->
    <section>
        <div class="container">
            <h2 class="section-title">Why Choose Us?</h2>
            <div class="features">
                <div class="feature-card">
                    <h3>⚡ Fast Approval</h3>
                    <p>Get approved within minutes. No lengthy paperwork or waiting periods.</p>
                </div>
                <div class="feature-card">
                    <h3>📝 No Paperwork</h3>
                    <p>Complete your application entirely online. Simple digital process.</p>
                </div>
                <div class="feature-card">
                    <h3>💰 Competitive Rates</h3>
                    <p>Transparent interest rates starting from 24% APR. No hidden fees.</p>
                </div>
                <div class="feature-card">
                    <h3>🔐 Secure & Private</h3>
                    <p>Your data is protected with enterprise-grade security and POPIA compliance.</p>
                </div>
                <div class="feature-card">
                    <h3>📱 WhatsApp Apply</h3>
                    <p>Apply conveniently via WhatsApp. We make it simple!</p>
                </div>
                <div class="feature-card">
                    <h3>💳 Flexible Terms</h3>
                    <p>Choose repayment terms from 1 to 6 months that suit your budget.</p>
                </div>
            </div>
        </div>
    </section>

    <!-- Loan Calculator Preview -->
    <section id="calculator" style="background: #f8f9fa;">
        <div class="container">
            <div class="calculator">
                <h2>Loan Calculator</h2>
                <div class="form-group">
                    <label for="loan-amount">Loan Amount (R)</label>
                    <input type="range" id="loan-amount" min="1000" max="50000" step="500" value="10000" oninput="updateCalculator()">
                    <div style="text-align: center; font-weight: bold; font-size: 1.2rem; margin-top: 0.5rem;">R<span id="amount-display">10,000</span></div>
                </div>
                <div class="form-group">
                    <label for="loan-term">Repayment Period (Months)</label>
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
                    <div class="result-item">
                        <span>Interest Rate (APR)</span>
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
                        <span>Total to Repay</span>
                        <span>R<span id="total-repay">10,600</span></span>
                    </div>
                    <div class="result-item">
                        <span>Monthly Payment</span>
                        <span>R<span id="monthly-payment">3,534</span></span>
                    </div>
                </div>
                <div style="text-align: center; margin-top: 1.5rem;">
                    <button class="btn btn-primary" onclick="applyWithCalculator()">Apply Now</button>
                </div>
                <p style="text-align: center; margin-top: 1rem; font-size: 0.85rem; color: #666;">
                    *Example calculation based on 24% APR. Actual rates may vary based on credit assessment.
                </p>
            </div>
        </div>
    </section>

    <!-- How It Works -->
    <section>
        <div class="container">
            <h2 class="section-title">How It Works</h2>
            <div class="process-steps">
                <div class="step">
                    <div class="step-number">1</div>
                    <h3>Choose Amount</h3>
                    <p>Select how much you need from R1,000 to R50,000</p>
                </div>
                <div class="step">
                    <div class="step-number">2</div>
                    <h3>Fill Application</h3>
                    <p>Complete our simple online form with your details</p>
                </div>
                <div class="step">
                    <div class="step-number">3</div>
                    <h3>Verify OTP</h3>
                    <p>Confirm your phone number with a secure OTP</p>
                </div>
                <div class="step">
                    <div class="step-number">4</div>
                    <h3>Get Decision</h3>
                    <p>Receive instant approval decision within minutes</p>
                </div>
                <div class="step">
                    <div class="step-number">5</div>
                    <h3>Receive Funds</h3>
                    <p>Get money in your bank account the same day</p>
                </div>
            </div>
            <div style="text-align: center;">
                <a href="/how-it-works" class="btn btn-primary">Learn More</a>
            </div>
        </div>
    </section>

    <!-- Testimonials -->
    <section style="background: #f8f9fa;">
        <div class="container">
            <h2 class="section-title">What Our Customers Say</h2>
            <div class="features">
                <div class="feature-card">
                    <p>"Applied on WhatsApp and had R10,000 in my account within 2 hours. Amazing service!"</p>
                    <p style="margin-top: 1rem; font-weight: bold;">- Thabo M., Johannesburg</p>
                </div>
                <div class="feature-card">
                    <p>"The calculator helped me understand exactly what I'd be paying. No hidden surprises."</p>
                    <p style="margin-top: 1rem; font-weight: bold;">- Sarah K., Cape Town</p>
                </div>
                <div class="feature-card">
                    <p>"Needed urgent funds for emergency home repairs. Process was so quick and easy!"</p>
                    <p style="margin-top: 1rem; font-weight: bold;">- David L., Durban</p>
                </div>
            </div>
        </div>
    </section>

    <!-- CTA Section -->
    <section>
        <div class="container" style="text-align: center;">
            <h2>Ready to Get Started?</h2>
            <p style="margin: 1rem 0 2rem;">Apply now and get a decision within minutes</p>
            <a href="#calculator" class="btn btn-primary">Apply Now</a>
            <a href="https://wa.me/27XXXXXXXXX" class="btn btn-secondary" style="margin-left: 1rem;">Apply via WhatsApp</a>
        </div>
    </section>
</main>

<!-- WhatsApp Float Button -->
<a href="https://wa.me/27XXXXXXXXX?text=Hi,%20I'd%20like%20to%20apply%20for%20a%20loan" class="whatsapp-float" target="_blank" title="Apply via WhatsApp">💬</a>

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
    // Redirect to application with pre-filled values
    window.location.href = '/apply?amount=' + amount + '&term=' + term;
}

// Initialize calculator on page load
document.addEventListener('DOMContentLoaded', updateCalculator);
</script>

<?php
get_footer();