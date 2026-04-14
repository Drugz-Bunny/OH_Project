<?php
/**
 * Footer template
 */
?>
    <footer>
        <div class="container">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 2rem; margin-bottom: 2rem;">
                <div>
                    <h4>Quick Links</h4>
                    <p><a href="/">Home</a></p>
                    <p><a href="/requirements">Requirements</a></p>
                    <p><a href="/how-it-works">How It Works</a></p>
                    <p><a href="/calculator">Calculator</a></p>
                </div>
                <div>
                    <h4>Legal</h4>
                    <p><a href="/terms-conditions">Terms & Conditions</a></p>
                    <p><a href="/privacy-policy">Privacy Policy</a></p>
                    <p><a href="/compliance">Compliance</a></p>
                </div>
                <div>
                    <h4>Contact</h4>
                    <p>📞 +27 (0) XX XXX XXXX</p>
                    <p>📧 info@example.com</p>
                    <p>💬 <a href="https://wa.me/27XXXXXXXXX">WhatsApp</a></p>
                </div>
            </div>
            
            <div class="ncr-registration" style="text-align: left; margin-bottom: 1rem;">
                <p style="margin-bottom: 0;"><strong>NCR Registered Credit Provider</strong> | NCR Registration No: [NCRCPXXXX]</p>
            </div>
            
            <p>&copy; <?php echo date('Y'); ?> [Company Name]. All rights reserved.</p>
            <p>Powered by responsible lending | <a href="https://www.ncr.org.za" target="_blank">NCR Website</a></p>
        </div>
    </footer>

    <?php wp_footer(); ?>
</body>
</html>