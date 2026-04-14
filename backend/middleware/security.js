/**
 * Security Middleware
 * Enterprise-grade security features
 */

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const validator = require('validator');

// Input sanitization middleware
const sanitizeInput = (req, res, next) => {
    // Sanitize string inputs
    for (const key in req.body) {
        if (typeof req.body[key] === 'string') {
            req.body[key] = validator.trim(req.body[key]);
            req.body[key] = validator.escape(req.body[key]);
        }
    }
    next();
};

// Rate limiter for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 attempts per window
    message: { error: 'Too many authentication attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiter for API endpoints
const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 100, // 100 requests per minute
    message: { error: 'Too many requests. Please slow down.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiter for payment endpoints
const paymentLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // 20 payment attempts per window
    message: { error: 'Too many payment attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Request validation middleware
const validateRequest = (schema) => {
    return (req, res, next) => {
        const errors = [];
        
        for (const field of schema.required || []) {
            if (!req.body[field]) {
                errors.push(`${field} is required`);
            }
        }
        
        for (const [field, rules] of Object.entries(schema.properties || {})) {
            const value = req.body[field];
            
            if (value) {
                if (rules.type === 'email' && !validator.isEmail(value)) {
                    errors.push(`${field} must be a valid email`);
                }
                
                if (rules.type === 'string' && rules.minLength && value.length < rules.minLength) {
                    errors.push(`${field} must be at least ${rules.minLength} characters`);
                }
                
                if (rules.type === 'string' && rules.maxLength && value.length > rules.maxLength) {
                    errors.push(`${field} must be at most ${rules.maxLength} characters`);
                }
                
                if (rules.type === 'number') {
                    const num = parseFloat(value);
                    if (isNaN(num)) {
                        errors.push(`${field} must be a number`);
                    } else {
                        if (rules.minimum !== undefined && num < rules.minimum) {
                            errors.push(`${field} must be at least ${rules.minimum}`);
                        }
                        if (rules.maximum !== undefined && num > rules.maximum) {
                            errors.push(`${field} must be at most ${rules.maximum}`);
                        }
                    }
                }
            }
        }
        
        if (errors.length > 0) {
            return res.status(400).json({ error: 'Validation failed', details: errors });
        }
        
        next();
    };
};

// CORS configuration
const corsOptions = {
    origin: (origin, callback) => {
        const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*').split(',');
        if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};

module.exports = {
    sanitizeInput,
    authLimiter,
    apiLimiter,
    paymentLimiter,
    validateRequest,
    corsOptions
};