/**
 * SA Fintech Backend Server
 * Express.js REST API for South African short-term loan platform
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const winston = require('winston');

// Import routes
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const loanRoutes = require('./routes/loans');
const paymentRoutes = require('./routes/payments');
const userRoutes = require('./routes/users');

// Import middleware
const authMiddleware = require('./middleware/auth');
const auditMiddleware = require('./middleware/audit');
const securityMiddleware = require('./middleware/security');

// Import services
const creditScoringService = require('./services/credit-scoring');
const bankAnalysisService = require('./services/bank-analysis');
const contractService = require('./services/contracts');
const repaymentService = require('./services/repayments');
const popiaService = require('./services/popia');

const app = express();

// Configure Winston logger
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
        new winston.transports.Console()
    ]
});

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS || '*',
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTTP request logging
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Audit trail middleware
app.use(auditMiddleware.logRequest);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/applications', authMiddleware.verifyToken, applicationRoutes);
app.use('/api/loans', authMiddleware.verifyToken, loanRoutes);
app.use('/api/payments', authMiddleware.verifyToken, paymentRoutes);
app.use('/api/users', authMiddleware.verifyToken, userRoutes);

// POPIA endpoint for data subject requests
app.use('/api/popia', popiaService.router);

// Error handling middleware
app.use((err, req, res, next) => {
    logger.error(err.stack);
    
    const statusCode = err.statusCode || 500;
    const message = process.env.NODE_ENV === 'production' 
        ? 'Internal server error' 
        : err.message;
    
    res.status(statusCode).json({
        error: message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Database connection and startup
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Initialize database connection
        const db = require('./database/connection');
        await db.connect();
        logger.info('Database connected successfully');
        
        // Start scheduled jobs
        repaymentService.initScheduledJobs();
        logger.info('Scheduled jobs initialized');
        
        // Start server
        app.listen(PORT, () => {
            logger.info(`SA Fintech API running on port ${PORT}`);
            logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

startServer();

module.exports = app;