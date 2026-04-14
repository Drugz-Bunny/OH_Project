<?php
/**
 * How It Works Page Template
 */
get_header();
?>

<main>
    <section class="hero" style="padding: 2rem 0;">
        <div class="container">
            <h1>How It Works</h1>
            <p>Get the money you need in 5 simple steps</p>
        </div>
    </section>

    <section>
        <div class="container">
            <div class="process-steps" style="max-width: 1000px; margin: 0 auto;">
                <div class="step">
                    <div class="step-number">1</div>
                    <h3>Choose Your Loan</h3>
                    <p>Use our loan calculator to select the amount you need (R1,000 - R50,000) and your preferred repayment term (1-6 months)</p>
                    <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #666;">Est. time: 2 minutes</p>
                </div>
                <div class="step">
                    <div class="step-number">2</div>
                    <h3>Complete Application</h3>
                    <p>Fill in your personal details, banking information, and employment details through our secure online form</p>
                    <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #666;">Est. time: 5-10 minutes</p>
                </div>
                <div class="step">
                    <div class="step-number">3</div>
                    <h3>Phone Verification</h3>
                    <p>We send a One-Time PIN (OTP) to your mobile number. Enter it to verify your phone and continue</p>
                    <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #666;">Est. time: 1 minute</p>
                </div>
                <div class="step">
                    <div class="step-number">4</div>
                    <h3>Instant Decision</h3>
                    <p>Our system reviews your application and provides an instant approval or review decision</p>
                    <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #666;">Est. time: 2-5 minutes</p>
                </div>
                <div class="step">
                    <div class="step-number">5</div>
                    <h3>Receive Funds</h3>
                    <p>Once approved, funds are transferred directly to your bank account. Same-day payout for approved applications</p>
                    <p style="margin-top: 0.5rem; font-size: 0.9rem; color: #666;">Est. time: Same day</p>
                </div>
            </div>
        </div>
    </section>

    <section style="background: #f8f9fa;">
        <div class="container">
            <h2 class="section-title">What Happens After Approval?</h2>
            <div class="features" style="max-width: 1000px; margin: 0 auto;">
                <div class="feature-card">
                    <h3>📋 Digital Contract</h3>
                    <p>You'll receive a digital loan agreement via email. Review and sign electronically.</p>
                </div>
                <div class="feature-card">
                    <h3>💰 Fund Transfer</h3>
                    <p>Once signed, funds are released immediately to your specified bank account.</p>
                </div>
                <div class="feature-card">
                    <h3>📅 Repayment Schedule</h3>
                    <p>You'll receive a clear repayment schedule with due dates and amounts.</p>
                </div>
                <div class="feature-card">
                    <h3>🔔 Reminders</h3>
                    <p>We send SMS reminders before each due date to help you stay on track.</p>
                </div>
            </div>
        </div>
    </section>

    <section>
        <div class="container">
            <h2 class="section-title">Frequently Asked Questions</h2>
            <div style="max-width: 800px; margin: 0 auto;">
                <div style="margin-bottom: 1.5rem;">
                    <h3>How long does the application take?</h3>
                    <p>Most applications are completed in 10-15 minutes. The approval decision is usually instant.</p>
                </div>
                <div style="margin-bottom: 1.5rem;">
                    <h3>When will I receive the money?</h3>
                    <p>Approved applications typically receive funds on the same business day, depending on your bank.</p>
                </div>
                <div style="margin-bottom: 1.5rem;">
                    <h3>Can I apply via WhatsApp?</h3>
                    <p>Yes! Click the WhatsApp button to start your application through WhatsApp Business.</p>
                </div>
                <div style="margin-bottom: 1.5rem;">
                    <h3>What documents do I need?</h3>
                    <p>You'll need your ID, bank account details, and proof of income. Everything can be submitted digitally.</p>
                </div>
            </div>
            <div style="text-align: center; margin-top: 2rem;">
                <a href="#calculator" class="btn btn-primary">Apply Now</a>
                <a href="/requirements" class="btn btn-secondary" style="margin-left: 1rem;">Check Eligibility</a>
            </div>
        </div>
    </section>
</main>

<?php
get_footer();