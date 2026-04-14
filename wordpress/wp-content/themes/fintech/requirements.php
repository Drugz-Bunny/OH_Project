<?php
/**
 * Requirements Page Template
 */
get_header();
?>

<main>
    <section class="hero" style="padding: 2rem 0;">
        <div class="container">
            <h1>Borrowing Requirements</h1>
            <p>Check if you qualify for a loan with us</p>
        </div>
    </section>

    <section>
        <div class="container">
            <div class="requirements-list">
                <h2>Who Qualifies?</h2>
                <p>To be eligible for a short-term loan from us, you must meet all of the following requirements:</p>
                <ul>
                    <li><strong>South African Resident</strong> - You must be a permanent resident of South Africa</li>
                    <li><strong>Age 18 or Older</strong> - You must be at least 18 years of age</li>
                    <li><strong>Valid ID</strong> - You must have a valid South African Identity Document (ID Card or Book)</li>
                    <li><strong>Bank Account</strong> - You must have an active South African bank account</li>
                    <li><strong>Regular Income</strong> - You must have a regular source of income (salary, pension, or self-employed income)</li>
                    <li><strong>Credit Check Consent</strong> - You must consent to a credit check as part of our assessment process</li>
                    <li><strong>Mobile Phone</strong> - You must have a valid South African mobile number for OTP verification</li>
                </ul>

                <h2>What You'll Need</h2>
                <p>To complete your application, please have the following ready:</p>
                <ul>
                    <li><strong>Identity Document</strong> - Valid SA ID or passport</li>
                    <li><strong>Bank Account Details</strong> - For loan disbursement and repayments</li>
                    <li><strong>Proof of Income</strong> - Recent payslip or bank statement showing salary credits</li>
                    <li><strong>Contact Details</strong> - Phone number and email address</li>
                </ul>

                <h2>Not Eligible?</h2>
                <p class="prohibited">The following applicants may not qualify:</p>
                <ul>
                    <li class="prohibited"><strong>Under 18 years of age</strong></li>
                    <li class="prohibited"><strong>Unemployed with no regular income</strong></li>
                    <li class="prohibited"><strong>Currently under debt review</strong></li>
                    <li class="prohibited"><strong>Has recent adverse credit listings</strong></li>
                    <li class="prohibited"><strong>Non-South African residents</strong></li>
                </ul>

                <div style="text-align: center; margin-top: 2rem;">
                    <p>Not sure if you qualify? Our team is here to help.</p>
                    <a href="https://wa.me/27XXXXXXXXX" class="btn btn-primary">Chat on WhatsApp</a>
                    <a href="/contact" class="btn btn-secondary" style="margin-left: 1rem;">Contact Us</a>
                </div>
            </div>
        </div>
    </section>
</main>

<?php
get_footer();