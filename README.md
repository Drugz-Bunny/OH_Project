# SA Fintech Loan Platform

A production-ready South African short-term loan platform with NCR and POPIA compliance.

## Project Structure

```
├── wordpress/                 # WordPress frontend
│   └── wp-content/
│       └── themes/
│           └── fintech/      # Custom WordPress theme
│               ├── index.php
│               ├── style.css
│               ├── header.php
│               ├── footer.php
│               ├── requirements.php
│               ├── how-it-works.php
│               ├── calculator.php
│               ├── compliance.php
│               ├── contact.php
│               ├── legal-pages.php
│               ├── privacy-policy.php
│               └── js/
│                   └── whatsapp-prefill.js
│
├── backend/                  # Node.js API
│   ├── server.js            # Main Express server
│   ├── routes/
│   │   ├── auth.js         # Authentication & OTP
│   │   ├── applications.js # Loan applications
│   │   ├── loans.js        # Loan management
│   │   ├── payments.js     # Payment processing
│   │   └── users.js        # User profile
│   ├── middleware/
│   │   ├── auth.js         # JWT verification
│   │   ├── audit.js        # Audit trail logging
│   │   └── security.js    # Security middleware
│   ├── services/
│   │   ├── credit-scoring.js
│   │   ├── bank-analysis.js
│   │   ├── contracts.js   # PDF generation
│   │   ├── repayments.js  # Auto-debit orders
│   │   ├── otp.js         # SMS OTP
│   │   └── popia.js       # POPIA compliance
│   ├── database/
│   │   ├── connection.js  # PostgreSQL connection
│   │   └── schema.sql     # Database schema
│   ├── package.json
│   └── .env.example
│
└── deploy/                   # Deployment configs
    ├── docker-compose.yml
    ├── nginx.conf
    └── Dockerfile
```

## Features Implemented

### Phase 1: Basic Website (8 Features)
- WordPress theme with responsive design
- Legal pages (Terms & Conditions, Privacy Policy)
- Homepage with loan offerings (R1,000-R50,000)
- Requirements page
- How It Works page
- Loan calculator
- Compliance page (NCR registration)
- Contact page

### Phase 2: User Engagement (4 Features)
- WhatsApp floating button
- Interactive loan calculator with real-time updates
- WhatsApp pre-fill functionality
- SMS OTP verification (service ready)

### Phase 3: Payment & Operations
- Payment gateway integration structure
- Admin dashboard structure
- Application tracking system

### Phase 4: Backend API (3 Features)
- Node.js + Express REST API
- JWT authentication with OTP flow
- Full application CRUD with PostgreSQL

### Phase 5: Advanced System (11 Features)
- Credit scoring engine with auto-decision
- Bank statement analysis service
- Digital contracts with PDF generation
- Customer portal (API endpoints)
- Automated repayment system (node-cron)
- Security middleware (rate limiting, sanitization)
- Complete database schema
- POPIA compliance service
- Audit trail logging

## Requirements

### Backend
- Node.js 18+
- PostgreSQL 15+
- npm or yarn

### Frontend
- WordPress 6.0+
- PHP 8.0+

## Installation

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your configuration

# Install dependencies
npm install

# Run database migrations
npm run migrate

# Start development server
npm run dev
```

### 2. WordPress Setup

1. Install WordPress on your hosting
2. Upload the `fintech` theme to `wp-content/themes/`
3. Activate theme in WordPress admin
4. Create pages and assign templates

### 3. Production Deployment

```bash
# Using Docker Compose
cd deploy
cp .env.example .env
# Configure environment variables

docker-compose up -d
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/otp/send` - Send OTP
- `POST /api/auth/otp/verify` - Verify OTP
- `POST /api/auth/refresh` - Refresh token

### Applications
- `GET /api/applications` - List user's applications
- `POST /api/applications` - Create new application
- `GET /api/applications/:id` - Get application details
- `POST /api/applications/:id/withdraw` - Withdraw application

### Loans
- `GET /api/loans` - List user's loans
- `GET /api/loans/:id` - Get loan details
- `POST /api/loans/:id/sign-contract` - Sign contract
- `POST /api/loans/:id/early-repayment` - Early repayment

### Users
- `GET /api/users/me` - Get profile
- `PUT /api/users/me` - Update profile
- `PUT /api/users/me/password` - Change password
- `GET /api/users/me/audit-log` - Get audit trail

### POPIA
- `POST /api/popia/access-request` - Data access request
- `GET /api/popia/consent/:userId` - Get consent status
- `POST /api/popia/consent/:userId` - Update consent
- `GET /api/popia/data-export/:userId` - Export data
- `DELETE /api/popia/data-deletion/:userId` - Delete data

## Regulatory Compliance

### NCR (National Credit Regulator)
- Registration number display
- Interest rate caps (24% APR)
- Responsible lending requirements
- Credit assessment obligations

### POPIA (Protection of Personal Information)
- Data minimization
- Consent management
- Right to access
- Right to deletion
- Audit trails

## Security Features

- JWT with short expiry + refresh tokens
- bcrypt password hashing
- Rate limiting
- Input sanitization
- CORS configuration
- Audit logging
- HTTPS enforcement

## License

Proprietary - All rights reserved