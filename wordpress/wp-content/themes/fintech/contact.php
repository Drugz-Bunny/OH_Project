<?php
/**
 * Contact Page Template
 */
get_header();
?>

<main>
    <section class="hero" style="padding: 2rem 0;">
        <div class="container">
            <h1>Contact Us</h1>
            <p>We'd love to hear from you. Get in touch with our team.</p>
        </div>
    </section>

    <section>
        <div class="container">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; max-width: 1000px; margin: 0 auto;">
                <div>
                    <h2>Get In Touch</h2>
                    <p>Have questions about our loans? Need help with your application? Our team is here to assist you.</p>
                    
                    <div style="margin-top: 2rem;">
                        <h3>📍 Physical Address</h3>
                        <p>[Business Address]<br>South Africa</p>
                        
                        <h3 style="margin-top: 1.5rem;">📞 Phone</h3>
                        <p><a href="tel:+27XXXXXXXXX">+27 (0) XX XXX XXXX</a></p>
                        
                        <h3 style="margin-top: 1.5rem;">📧 Email</h3>
                        <p><a href="mailto:info@example.com">info@example.com</a></p>
                        
                        <h3 style="margin-top: 1.5rem;">💬 WhatsApp</h3>
                        <p><a href="https://wa.me/27XXXXXXXXX">Apply via WhatsApp</a></p>
                        
                        <h3 style="margin-top: 1.5rem;">🕐 Operating Hours</h3>
                        <p>Monday - Friday: 8:00 AM - 5:00 PM<br>Saturday: 9:00 AM - 1:00 PM<br>Sunday: Closed</p>
                    </div>
                </div>
                
                <div>
                    <h2>Send Us a Message</h2>
                    <form class="contact-form" action="/wp-json/api/v1/contact" method="POST">
                        <div class="form-group">
                            <label for="name">Full Name *</label>
                            <input type="text" id="name" name="name" required>
                        </div>
                        <div class="form-group">
                            <label for="email">Email Address *</label>
                            <input type="email" id="email" name="email" required>
                        </div>
                        <div class="form-group">
                            <label for="phone">Phone Number</label>
                            <input type="tel" id="phone" name="phone">
                        </div>
                        <div class="form-group">
                            <label for="subject">Subject *</label>
                            <select id="subject" name="subject" required>
                                <option value="">Select a topic</option>
                                <option value="general">General Inquiry</option>
                                <option value="application">Loan Application</option>
                                <option value="existing-loan">Existing Loan</option>
                                <option value="complaint">Complaint</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="message">Message *</label>
                            <textarea id="message" name="message" rows="5" required></textarea>
                        </div>
                        <button type="submit" class="btn btn-primary">Send Message</button>
                    </form>
                </div>
            </div>
        </div>
    </section>

    <section style="background: #f8f9fa;">
        <div class="container" style="text-align: center;">
            <h2>Prefer WhatsApp?</h2>
            <p style="margin: 1rem 0;">Chat with us instantly on WhatsApp for quick assistance</p>
            <a href="https://wa.me/27XXXXXXXXX" class="btn btn-primary">Open WhatsApp</a>
        </div>
    </section>
</main>

<?php
get_footer();