/**
 * OTP Service
 * Generates and sends one-time passwords for phone verification
 */

const db = require('../database/connection');
const crypto = require('crypto');

/**
 * Generate a 6-digit OTP
 */
const generateOTP = () => {
    return crypto.randomInt(100000, 999999).toString();
};

/**
 * Send OTP via SMS
 * In production, integrate with Twilio, Africa Talking, or similar
 */
const sendOTP = async (phone, otp) => {
    try {
        const formattedPhone = formatPhoneNumber(phone);
        
        // In production, send SMS via gateway
        // Example with Twilio:
        // const client = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
        // await client.messages.create({
        //     body: `Your verification code is: ${otp}. Valid for 5 minutes.`,
        //     from: process.env.TWILIO_PHONE,
        //     to: formattedPhone
        // });

        // For development, log to console
        console.log(`[DEV] OTP for ${formattedPhone}: ${otp}`);
        
        // Store OTP in database
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        
        await db.query(
            `INSERT INTO otp_verification 
             (user_id, phone, otp_code, otp_type, expires_at)
             VALUES ((SELECT id FROM users WHERE phone = $1), $1, $2, 'registration', $3)`,
            [formattedPhone, otp, expiresAt]
        );

        return true;
    } catch (error) {
        console.error('OTP send error:', error);
        throw error;
    }
};

/**
 * Verify OTP
 */
const verifyOTP = async (phone, otp, type = 'registration') => {
    try {
        const formattedPhone = formatPhoneNumber(phone);
        
        const result = await db.query(
            `SELECT * FROM otp_verification 
             WHERE phone = $1 AND otp_type = $2 AND is_used = false
             ORDER BY created_at DESC LIMIT 1`,
            [formattedPhone, type]
        );

        if (result.rows.length === 0) {
            return { valid: false, error: 'No OTP found. Please request a new code.' };
        }

        const otpRecord = result.rows[0];

        // Check expiration
        if (new Date(otpRecord.expires_at) < new Date()) {
            return { valid: false, error: 'OTP has expired. Please request a new code.' };
        }

        // Check attempts
        if (otpRecord.attempts >= 5) {
            return { valid: false, error: 'Too many failed attempts. Please request a new code.' };
        }

        // Verify OTP
        if (otpRecord.otp_code !== otp) {
            await db.query(
                'UPDATE otp_verification SET attempts = attempts + 1 WHERE id = $1',
                [otpRecord.id]
            );
            return { valid: false, error: 'Invalid OTP. Please try again.' };
        }

        // Mark as used
        await db.query(
            'UPDATE otp_verification SET is_used = true WHERE id = $1',
            [otpRecord.id]
        );

        return { 
            valid: true, 
            userId: otpRecord.user_id 
        };
    } catch (error) {
        console.error('OTP verification error:', error);
        throw error;
    }
};

/**
 * Format phone number to South African format
 */
const formatPhoneNumber = (phone) => {
    // Remove all non-digit characters
    let digits = phone.replace(/\D/g, '');
    
    // If starts with 0, replace with 27
    if (digits.startsWith('0')) {
        digits = '27' + digits.substring(1);
    }
    
    // If doesn't start with 27, add it
    if (!digits.startsWith('27')) {
        digits = '27' + digits;
    }
    
    return '+' + digits;
};

module.exports = {
    generateOTP,
    sendOTP,
    verifyOTP,
    formatPhoneNumber
};