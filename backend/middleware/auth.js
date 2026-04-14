/**
 * JWT Authentication Middleware
 * Verifies access tokens and protects routes
 */

const jwt = require('jsonwebtoken');
const db = require('../database/connection');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Verify access token
 */
const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                error: 'No token provided' 
            });
        }

        const token = authHeader.substring(7);

        // Verify token
        const decoded = jwt.verify(token, JWT_SECRET);

        // Get user from database
        const userResult = await db.query(
            'SELECT id, email, phone, first_name, last_name, is_active, is_verified FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(401).json({ 
                error: 'User not found' 
            });
        }

        const user = userResult.rows[0];

        if (!user.is_active) {
            return res.status(403).json({ 
                error: 'Account is deactivated' 
            });
        }

        if (!user.is_verified) {
            return res.status(403).json({ 
                error: 'Please verify your phone number' 
            });
        }

        // Attach user to request
        req.user = {
            userId: user.id,
            email: user.email,
            phone: user.phone,
            firstName: user.first_name,
            lastName: user.last_name
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                error: 'Invalid token' 
            });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: 'Token expired',
                code: 'TOKEN_EXPIRED'
            });
        }
        console.error('Auth middleware error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
};

/**
 * Optional authentication - attaches user if token present
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, JWT_SECRET);

        const userResult = await db.query(
            'SELECT id, email, phone, first_name, last_name FROM users WHERE id = $1 AND is_active = true',
            [decoded.userId]
        );

        if (userResult.rows.length > 0) {
            const user = userResult.rows[0];
            req.user = {
                userId: user.id,
                email: user.email,
                phone: user.phone,
                firstName: user.first_name,
                lastName: user.last_name
            };
        }

        next();
    } catch (error) {
        // Ignore auth errors for optional auth
        next();
    }
};

/**
 * Require specific roles (for future admin features)
 */
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                error: 'Authentication required' 
            });
        }

        // Add role check when roles are implemented
        next();
    };
};

module.exports = {
    verifyToken,
    optionalAuth,
    requireRole
};