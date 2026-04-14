/**
 * WhatsApp Prefill Functionality
 * Allows users to pre-populate WhatsApp messages with loan details
 */

document.addEventListener('DOMContentLoaded', function() {
    initWhatsAppForms();
});

function initWhatsAppForms() {
    // Check if there's a WhatsApp form on the page
    const whatsAppBtn = document.querySelector('.whatsapp-float, .whatsapp-btn, [data-whatsapp]');
    if (!whatsAppBtn) return;

    // Add click handler for WhatsApp buttons
    document.querySelectorAll('[data-whatsapp]').forEach(btn => {
        btn.addEventListener('click', handleWhatsAppClick);
    });
}

function handleWhatsAppClick(e) {
    e.preventDefault();
    
    const amount = document.getElementById('loan-amount')?.value || '10,000';
    const term = document.getElementById('loan-term')?.value || '3';
    
    const message = generateWhatsAppMessage(amount, term);
    openWhatsApp(message);
}

function generateWhatsAppMessage(amount, term) {
    const formattedAmount = typeof amount === 'string' ? amount : amount.toLocaleString();
    
    return encodeURIComponent(
        `Hi, I'd like to apply for a R${formattedAmount} loan for ${term} months. ` +
        `Please help me with the application process.`
    );
}

function openWhatsApp(message) {
    const phoneNumber = '+27XXXXXXXXX'; // Replace with actual WhatsApp Business number
    const url = `https://wa.me/${phoneNumber}?text=${message}`;
    window.open(url, '_blank');
}

// Also expose functions globally for inline handlers
window.generateWhatsAppMessage = generateWhatsAppMessage;
window.openWhatsApp = openWhatsApp;

/**
 * WhatsApp Application Form
 * For pre-filling loan applications via WhatsApp
 */
class WhatsAppLoanForm {
    constructor() {
        this.phoneNumber = '+27XXXXXXXXX';
    }

    generateApplicationMessage(formData) {
        const { amount, term, name, idNumber, phone } = formData;
        
        let message = `🏦 *Loan Application Request*\n\n`;
        message += `*Amount:* R${amount}\n`;
        message += `*Term:* ${term} months\n\n`;
        
        if (name) message += `*Name:* ${name}\n`;
        if (idNumber) message += `*ID:* ${idNumber}\n`;
        if (phone) message += `*Phone:* ${phone}\n`;
        
        message += `\nPlease contact me to complete my application.`;
        
        return encodeURIComponent(message);
    }

    openWithData(formData) {
        const message = this.generateApplicationMessage(formData);
        window.open(`${this.phoneNumber}?text=${message}`, '_blank');
    }
}

// Initialize
window.whatsAppLoanForm = new WhatsAppLoanForm();