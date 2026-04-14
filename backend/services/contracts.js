/**
 * Contract Service
 * Generates PDF contracts with digital signature
 */

const PDFDocument = require('pdfkit');
const db = require('../database/connection');
const fs = require('fs');
const path = require('path');

/**
 * Generate loan contract PDF
 */
const generateContract = async (loanId, signatureData) => {
    try {
        // Get loan and user details
        const loanResult = await db.query(
            `SELECT l.*, u.first_name, u.last_name, u.id_number, u.email, u.phone,
                    u.address_line1, u.address_line2, u.city, u.province, u.postal_code
             FROM loans l
             JOIN users u ON l.user_id = u.id
             WHERE l.id = $1`,
            [loanId]
        );

        if (loanResult.rows.length === 0) {
            throw new Error('Loan not found');
        }

        const loan = loanResult.rows[0];

        // Generate PDF
        const doc = new PDFDocument({ margin: 50 });
        const filename = `contract_${loan.loan_reference}.pdf`;
        const filepath = path.join(__dirname, '../../uploads/contracts', filename);
        
        // Ensure directory exists
        const dir = path.dirname(filepath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        // Header
        doc.fontSize(20).fillColor('#1e3a5f').text('LOAN AGREEMENT', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).fillColor('#333').text(`Loan Reference: ${loan.loan_reference}`, { align: 'center' });
        doc.moveDown(2);

        // Parties
        doc.fontSize(14).fillColor('#1e3a5f').text('PARTIES');
        doc.moveDown();
        doc.fontSize(11).fillColor('#333');
        doc.text(`Lender: [Company Name] (NCR Registration No: [NCRCPXXXX])`);
        doc.text(`Borrower: ${loan.first_name} ${loan.last_name}`);
        doc.text(`ID Number: ${loan.id_number}`);
        doc.text(`Address: ${loan.address_line1}${loan.address_line2 ? ', ' + loan.address_line2 : ''}, ${loan.city}, ${loan.province} ${loan.postal_code}`);
        doc.moveDown(2);

        // Loan Details
        doc.fontSize(14).fillColor('#1e3a5f').text('LOAN DETAILS');
        doc.moveDown();
        doc.fontSize(11).fillColor('#333');
        doc.text(`Principal Amount: R${loan.principal_amount.toLocaleString()}`);
        doc.text(`Interest Rate: ${loan.interest_rate}% APR (${(loan.interest_rate/12).toFixed(2)}% per month)`);
        doc.text(`Repayment Term: ${loan.term_months} months`);
        doc.text(`Total Amount Due: R${loan.total_amount.toLocaleString()}`);
        doc.text(`Monthly Payment: R${Math.round(loan.total_amount / loan.term_months).toLocaleString()}`);
        doc.moveDown(2);

        // Payment Schedule
        doc.fontSize(14).fillColor('#1e3a5f').text('PAYMENT SCHEDULE');
        doc.moveDown();
        
        const repaymentResult = await db.query(
            `SELECT payment_number, due_date, total_amount 
             FROM repayments 
             WHERE loan_id = $1 
             ORDER BY payment_number`,
            [loanId]
        );

        doc.fontSize(10).fillColor('#333');
        for (const repayment of repaymentResult.rows) {
            doc.text(`Payment ${repayment.payment_number}: Due ${repayment.due_date} - R${repayment.total_amount.toLocaleString()}`);
        }
        doc.moveDown(2);

        // Terms and Conditions
        doc.fontSize(14).fillColor('#1e3a5f').text('TERMS AND CONDITIONS');
        doc.moveDown();
        doc.fontSize(9).fillColor('#333');
        
        const terms = [
            '1. The borrower agrees to repay the loan in accordance with the payment schedule above.',
            '2. Late payments will incur interest at 1.5% per month on overdue amounts.',
            '3. Early repayment is allowed without penalty.',
            '4. Default on payments may result in legal action and adverse credit reporting.',
            '5. The lender reserves the right to debit the borrower\'s bank account on due dates.',
            '6. This agreement is governed by the laws of South Africa, including the National Credit Act.',
            '7. The borrower confirms receipt of a copy of this agreement.',
            '8. Both parties agree to the electronic signing of this document.'
        ];

        for (const term of terms) {
            doc.text(term);
            doc.moveDown(0.5);
        }
        doc.moveDown(2);

        // Signatures
        doc.fontSize(14).fillColor('#1e3a5f').text('SIGNATURES');
        doc.moveDown(2);

        // Lender signature
        doc.fontSize(11).fillColor('#333');
        doc.text('For Lender:', 50, doc.y);
        doc.moveDown(2);
        doc.text('_____________________________', 50, doc.y);
        doc.text('Authorized Signatory', 50, doc.y + 15);
        doc.text(`Date: ${new Date().toLocaleDateString()}`, 50, doc.y + 30);
        doc.moveDown(2);

        // Borrower signature
        doc.text('Borrower:', 300, doc.y - 80);
        doc.moveDown(2);
        doc.text('_____________________________', 300, doc.y - 80);
        doc.text(`${loan.first_name} ${loan.last_name}`, 300, doc.y - 65);
        doc.text('Date: ' + (signatureData?.signedAt ? new Date(signatureData.signedAt).toLocaleDateString() : new Date().toLocaleDateString()), 300, doc.y - 50);
        
        // Add digital signature if provided
        if (signatureData?.signature) {
            doc.moveDown(2);
            doc.fontSize(10).fillColor('#666');
            doc.text(`Digital Signature: ${signatureData.signature}`);
            doc.text(`Signed at: ${signatureData.signedAt || new Date().toISOString()}`);
        }

        // Footer
        doc.fontSize(8).fillColor('#999');
        doc.text('This document was generated electronically and is valid without physical signature.', 50, doc.page.height - 50, { align: 'center' });

        doc.end();

        // Wait for stream to finish
        await new Promise((resolve, reject) => {
            stream.on('finish', resolve);
            stream.on('error', reject);
        });

        // Update loan with contract URL
        await db.query(
            `UPDATE loans 
             SET contract_signed = true, 
                 contract_signed_at = CURRENT_TIMESTAMP,
                 contract_document_url = $1 
             WHERE id = $2`,
            [`/uploads/contracts/${filename}`, loanId]
        );

        return {
            filepath,
            filename,
            url: `/uploads/contracts/${filename}`
        };

    } catch (error) {
        console.error('Contract generation error:', error);
        throw error;
    }
};

/**
 * Get contract document
 */
const getContract = async (loanId) => {
    const result = await db.query(
        'SELECT contract_document_url, contract_signed, contract_signed_at FROM loans WHERE id = $1',
        [loanId]
    );

    return result.rows[0] || null;
};

module.exports = {
    generateContract,
    getContract
};