/**
 * Authentication Routes
 * Handles user registration, login, and OTP verification
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/connection');
const { generateOTP, sendOTP } = require('../services/otp');
const auditMiddleware = require('../middleware/audit');

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d';

/**
 * POST /api/auth/register
 * Register new user
 */
router.post('/register', async (req, res) => {
    try {
        const { 
            email, 
            phone, 
            password, 
            firstName, 
            lastName,
            idNumber,
            popiaConsent 
        } = req.body;

        // Validate required fields
        if (!email || !phone || !password || !firstName || !lastName) {
            return res.status(400).json({ 
                error: 'Missing required fields: email, phone, password, firstName, lastName' 
            });
        }

        // Validate password strength
        if (password.length < 8) {
            return res.status(400).json({ 
                error: 'Password must be at least 8 characters' 
            });
        }

        // Check if user exists
        const existingUser = await db.query(
            'SELECT id FROM users WHERE email = $1 OR phone = $2',
            [email, phone]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({ 
                error: 'User with this email or phone already exists' 
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user
        const userResult = await db.query(
            `INSERT INTO users (
                email, phone, password_hash, first_name, last_name, 
                id_number, popia_consent
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, email, phone, first_name, last_name, created_at`,
            [email, phone, passwordHash, firstName, lastName, idNumber, popiaConsent || false]
        );

        const user = userResult.rows[0];

        // Generate OTP for phone verification
        const otp = generateOTP();
        await sendOTP(phone, otp);

        // Log consent
        if (popiaConsent) {
            await db.query(
                `INSERT INTO popia_consent_log (user_id, consent_type, consent_given, consent_version, ip_address)
                 VALUES ($1, 'popia', true, '1.0', $2)`,
                [user.id, req.ip]
            );
        }

        // Audit log
        await auditMiddleware.logAction(req, user.id, 'USER_REGISTERED', 'user', user.id, null, { email, phone });

        res.status(201).json({
            message: 'Registration successful. Please verify your phone number.',
            user: {
                id: user.id,
                email: user.email,
                phone: user.phone,
                firstName: user.first_name,
                lastName: user.last_name
            },
            requiresVerification: true
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

/**
 * POST /api/auth/login
 * User login
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ 
                error: 'Email and password are required' 
            });
        }

        // Find user
        const userResult = await db.query(
            `SELECT id, email, phone, password_hash, first_name, last_name, 
                    is_verified, is_active, created_at
             FROM users WHERE email = $1`,
            [email]
        );

        if (userResult.rows.length === 0) {
            return res.status(401).json({ 
                error: 'Invalid email or password' 
            });
        }

        const user = userResult.rows[0];

        // Check if active
        if (!user.is_active) {
            return res.status(403).json({ 
                error: 'Account is deactivated. Please contact support.' 
            });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            // Log failed attempt
            await auditMiddleware.logAction(req, user.id, 'LOGIN_FAILED', 'user', user.id, null, { reason: 'Invalid password' });
            return res.status(401).json({ 
                error: 'Invalid email or password' 
            });
        }

        // Check if verified
        if (!user.is_verified) {
            // Generate new OTP
            const otp = generateOTP();
            await sendOTP(user.phone, otp);
            
            return res.status(403).json({
                error: 'Phone not verified',
                requiresVerification: true,
                phone: user.phone
            });
        }

        // Generate tokens
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRY }
        );

        const refreshToken = jwt.sign(
            { userId: user.id, type: 'refresh' },
            JWT_SECRET,
            { expiresIn: REFRESH_TOKEN_EXPIRY }
        );

        // Update last login
        await db.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
            [user.id]
        );

        // Audit log
        await auditMiddleware.logAction(req, user.id, 'LOGIN_SUCCESS', 'user', user.id, null, null);

        res.json({
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                phone: user.phone,
                firstName: user.first_name,
                lastName: user.last_name
            },
            accessToken,
            refreshToken
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

/**
 * POST /api/auth/otp/send
 * Send OTP for phone verification
 */
router.post('/otp/send', async (req, res) => {
    try {
        const { phone, type = 'registration' } = req.body;

        if (!phone) {
            return res.status(400).json({ 
                error: 'Phone number is required' 
            });
        }

        // Generate and send OTP
        const otp = generateOTP();
        await sendOTP(phone, otp);

        // Store OTP in database (for verification)
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        
        // Delete any existing OTPs for this phone
        await db.query(
            'DELETE FROM otp_verification WHERE phone = $1 AND otp_type = $2',
            [phone, type]
        );

        // Insert new OTP
        await db.query(
            `INSERT INTO otp_verification (user_id, phone, otp_code, otp_type, expires_at)
             VALUES ((SELECT id FROM users WHERE phone = $1), $1, $2, $3, $4)`,
            [phone, otp, type, expiresAt]
        );

        res.json({ 
            message: 'OTP sent successfully',
            expiresIn: 300 // 5 minutes in seconds
        });

    } catch (error) {
        console.error('OTP send error:', error);
        res.status(500).json({ error: 'Failed to send OTP' });
    }
});

/**
 * POST /api/auth/otp/verify
 * Verify OTP and activate account
 */
router.post('/otp/verify', async (req, res) => {
    try {
        const { phone, otp, type = 'registration' } = req.body;

        if (!phone || !otp) {
            return res.status(400).json({ 
                error: 'Phone and OTP are required' 
            });
        }

        // Find valid OTP
        const otpResult = await db.query(
            `SELECT id, user_id, expires_at, attempts, is_used
             FROM otp_verification 
             WHERE phone = $1 AND otp_type = $2 AND is_used = false
             ORDER BY created_at DESC LIMIT 1`,
            [phone, type]
        );

        if (otpResult.rows.length === 0) {
            return res.status(400).json({ 
                error: 'Invalid or expired OTP' 
            });
        }

        const otpRecord = otpResult.rows[0];

        // Check if expired
        if (new Date(otpRecord.expires_at) < new Date()) {
            return res.status(400).json({ 
                error: 'OTP has expired. Please request a new one.' 
            });
        }

        // Check attempts
        if (otpRecord.attempts >= 5) {
            return res.status(400).json({ 
                error: 'Too many failed attempts. Please request a new OTP.' 
            });
        }

        // Verify OTP
        if (otpRecord.otp_code !== otp) {
            await db.query(
                'UPDATE otp_verification SET attempts = attempts + 1 WHERE id = $1',
                [otpRecord.id]
            );
            return res.status(400).json({ 
                error: 'Invalid OTP' 
            });
        }

        // Mark OTP as used
        await db.query(
            'UPDATE otp_verification SET is_used = true WHERE id = $1',
            [otpRecord.id]
        );

        // Update user as verified
        await db.query(
            'UPDATE users SET is_verified = true WHERE id = $1',
            [otpRecord.user_id]
        );

        // Generate tokens
        const userResult = await db.query(
            'SELECT id, email, phone, first_name, last_name FROM users WHERE id = $1',
            [otpRecord.user_id]
        );
        const user = userResult.rows[0];

        const accessToken = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRY }
        );

        const refreshToken = jwt.sign(
            { userId: user.id, type: 'refresh' },
            JWT_SECRET,
            { expiresIn: REFRESH_TOKEN_EXPIRY }
        );

        // Audit log
        await auditMiddleware.logAction(req, user.id, 'PHONE_VERIFIED', 'user', user.id, null, null);

        res.json({
            message: 'Phone verified successfully',
            user: {
                id: user.id,
                email: user.email,
                phone: user.phone,
                firstName: user.first_name,
                lastName: user.last_name
            },
            accessToken,
            refreshToken
        });

    } catch (error) {
        console.error('OTP verification error:', error);
        res.status(500).json({ error: 'Verification failed' });
    }
});

/**
 * POST /api/auth/refresh
 * Refresh access token
 */
router.post('/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ 
                error: 'Refresh token is required' 
            });
        }

        // Verify refresh token
        const decoded = jwt.verify(refreshToken, JWT_SECRET);
        
        if (decoded.type !== 'refresh') {
            return res.status(401).json({ 
                error: 'Invalid refresh token' 
            });
        }

        // Generate new access token
        const userResult = await db.query(
            'SELECT id, email, is_active FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (userResult.rows.length === 0 || !userResult.rows[0].is_active) {
            return res.status(401).json({ 
                error: 'Invalid user' 
            });
        }

        const user = userResult.rows[0];
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRY }
        );

        res.json({ accessToken });

    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(401).json({ 
            error: 'Invalid or expired refresh token' 
        });
    }
});

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', async (req, res) => {
    try {
        // In a production system, you might want to blacklist the token
        // For now, we just log the logout
        if (req.user) {
            await auditMiddleware.logAction(req, req.user.userId, 'LOGOUT', 'user', req.user.userId, null, null);
        }
        
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
    }
});

module.exports = router;