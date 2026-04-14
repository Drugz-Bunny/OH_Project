-- SA Fintech Database Schema
-- PostgreSQL database for South African short-term loan platform

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    id_number VARCHAR(13) UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    south_african_resident BOOLEAN DEFAULT TRUE,
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(10),
    bank_name VARCHAR(100),
    branch_code VARCHAR(10),
    account_number VARCHAR(20),
    employment_status VARCHAR(50),
    employer_name VARCHAR(200),
    monthly_income DECIMAL(12, 2),
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    credit_score INTEGER,
    risk_category VARCHAR(20),
    popia_consent BOOLEAN DEFAULT FALSE,
    marketing_consent BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for users table
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_id_number ON users(id_number);
CREATE INDEX idx_users_credit_score ON users(credit_score);

-- ============================================
-- APPLICATIONS TABLE
-- ============================================
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    application_reference VARCHAR(20) UNIQUE NOT NULL,
    loan_amount DECIMAL(12, 2) NOT NULL,
    loan_term INTEGER NOT NULL CHECK (loan_term BETWEEN 1 AND 6),
    interest_rate DECIMAL(5, 2) NOT NULL,
    total_repayment DECIMAL(12, 2) NOT NULL,
    monthly_payment DECIMAL(12, 2) NOT NULL,
    purpose VARCHAR(255),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'withdrawn')),
    risk_score INTEGER,
    auto_decision BOOLEAN DEFAULT FALSE,
    rejection_reason VARCHAR(500),
    assigned_officer UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for applications table
CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_reference ON applications(application_reference);
CREATE INDEX idx_applications_created_at ON applications(created_at);

-- ============================================
-- LOANS TABLE
-- ============================================
CREATE TABLE loans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    loan_reference VARCHAR(20) UNIQUE NOT NULL,
    principal_amount DECIMAL(12, 2) NOT NULL,
    interest_rate DECIMAL(5, 2) NOT NULL,
    term_months INTEGER NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    remaining_amount DECIMAL(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paid_off', 'defaulted', 'written_off')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    next_payment_date DATE,
    next_payment_amount DECIMAL(12, 2),
    default_date DATE,
    contract_signed BOOLEAN DEFAULT FALSE,
    contract_signed_at TIMESTAMP,
    contract_document_url VARCHAR(500),
    disbursement_reference VARCHAR(100),
    disbursed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for loans table
CREATE INDEX idx_loans_user_id ON loans(user_id);
CREATE INDEX idx_loans_status ON loans(status);
CREATE INDEX idx_loans_reference ON loans(loan_reference);
CREATE INDEX idx_loans_next_payment ON loans(next_payment_date);

-- ============================================
-- REPAYMENTS TABLE
-- ============================================
CREATE TABLE repayments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID REFERENCES loans(id) ON DELETE CASCADE,
    payment_number INTEGER NOT NULL,
    due_date DATE NOT NULL,
    principal_amount DECIMAL(12, 2) NOT NULL,
    interest_amount DECIMAL(12, 2) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    paid_amount DECIMAL(12, 2) DEFAULT 0,
    balance_amount DECIMAL(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'partial', 'overdue', 'failed')),
    paid_at TIMESTAMP,
    payment_method VARCHAR(50),
    payment_reference VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for repayments table
CREATE INDEX idx_repayments_loan_id ON repayments(loan_id);
CREATE INDEX idx_repayments_due_date ON repayments(due_date);
CREATE INDEX idx_repayments_status ON repayments(status);

-- ============================================
-- PAYMENTS TABLE
-- ============================================
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    loan_id UUID REFERENCES loans(id) ON DELETE SET NULL,
    repayment_id UUID REFERENCES repayments(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_type VARCHAR(20) NOT NULL CHECK (payment_type IN ('disbursement', 'repayment', 'refund')),
    payment_method VARCHAR(50) NOT NULL,
    gateway VARCHAR(50),
    gateway_reference VARCHAR(100),
    gateway_status VARCHAR(20),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for payments table
CREATE INDEX idx_payments_loan_id ON payments(loan_id);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);

-- ============================================
-- AUDIT_LOGS TABLE
-- ============================================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for audit_logs table
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action_type ON audit_logs(action_type);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================
-- DOCUMENTS TABLE
-- ============================================
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
    document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('id_copy', 'proof_of_income', 'bank_statement', 'contract', 'other')),
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER,
    mime_type VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for documents table
CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_application_id ON documents(application_id);
CREATE INDEX idx_documents_type ON documents(document_type);

-- ============================================
-- OTP_VERIFICATION TABLE
-- ============================================
CREATE TABLE otp_verification (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(20) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    otp_type VARCHAR(20) NOT NULL CHECK (otp_type IN ('registration', 'login', 'phone_change')),
    expires_at TIMESTAMP NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    attempts INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for otp_verification table
CREATE INDEX idx_otp_user_id ON otp_verification(user_id);
CREATE INDEX idx_otp_phone ON otp_verification(phone);
CREATE INDEX idx_otp_code ON otp_verification(otp_code);

-- ============================================
-- BANK_ANALYSIS TABLE
-- ============================================
CREATE TABLE bank_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    average_monthly_income DECIMAL(12, 2),
    average_monthly_expenses DECIMAL(12, 2),
    average_balance DECIMAL(12, 2),
    salary_credits_count INTEGER,
    salary_credits_total DECIMAL(12, 2),
    latest_salary_date DATE,
    existing_debit_orders_total DECIMAL(12, 2),
    risk_indicators JSONB,
    analysis_summary TEXT,
    confidence_score DECIMAL(5, 2),
    analyzed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for bank_analysis table
CREATE INDEX idx_bank_analysis_application ON bank_analysis(application_id);
CREATE INDEX idx_bank_analysis_user ON bank_analysis(user_id);

-- ============================================
-- CREDIT_SCORE HISTORY TABLE
-- ============================================
CREATE TABLE credit_score_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    risk_category VARCHAR(20) NOT NULL,
    factors JSONB,
    previous_score INTEGER,
    change_reason VARCHAR(100),
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for credit_score_history table
CREATE INDEX idx_credit_history_user ON credit_score_history(user_id);
CREATE INDEX idx_credit_history_calculated ON credit_score_history(calculated_at);

-- ============================================
-- POPIA CONSENT LOG TABLE
-- ============================================
CREATE TABLE popia_consent_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    consent_type VARCHAR(50) NOT NULL,
    consent_given BOOLEAN NOT NULL,
    consent_version VARCHAR(20),
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for popia_consent_log table
CREATE INDEX idx_popia_consent_user ON popia_consent_log(user_id);
CREATE INDEX idx_popia_consent_type ON popia_consent_log(consent_type);

-- ============================================
-- FUNCTIONS AND TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_loans_updated_at BEFORE UPDATE ON loans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_repayments_updated_at BEFORE UPDATE ON repayments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate application reference
CREATE OR REPLACE FUNCTION generate_application_reference()
RETURNS TRIGGER AS $$
DECLARE
    ref_prefix VARCHAR(4) := 'APP';
    seq_num INTEGER;
    ref_string VARCHAR(20);
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(application_reference FROM 5 FOR 10) AS INTEGER)), 0) + 1
    INTO seq_num
    FROM applications
    WHERE application_reference LIKE ref_prefix || '%';
    
    ref_string := ref_prefix || LPAD(seq_num::TEXT, 8, '0');
    NEW.application_reference := ref_string;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for application reference
CREATE TRIGGER generate_app_reference BEFORE INSERT ON applications
    FOR EACH ROW 
    WHEN (NEW.application_reference IS NULL)
    EXECUTE FUNCTION generate_application_reference();

-- Function to generate loan reference
CREATE OR REPLACE FUNCTION generate_loan_reference()
RETURNS TRIGGER AS $$
DECLARE
    ref_prefix VARCHAR(4) := 'LN';
    seq_num INTEGER;
    ref_string VARCHAR(20);
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(loan_reference FROM 5 FOR 10) AS INTEGER)), 0) + 1
    INTO seq_num
    FROM loans
    WHERE loan_reference LIKE ref_prefix || '%';
    
    ref_string := ref_prefix || LPAD(seq_num::TEXT, 8, '0');
    NEW.loan_reference := ref_string;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for loan reference
CREATE TRIGGER generate_loan_ref BEFORE INSERT ON loans
    FOR EACH ROW 
    WHEN (NEW.loan_reference IS NULL)
    EXECUTE FUNCTION generate_loan_reference();

-- ============================================
-- VIEWS
-- ============================================

-- View for active loans with user details
CREATE VIEW v_active_loans AS
SELECT 
    l.id,
    l.loan_reference,
    u.id_number,
    u.first_name,
    u.last_name,
    u.email,
    u.phone,
    l.principal_amount,
    l.term_months,
    l.total_amount,
    l.remaining_amount,
    l.status,
    l.start_date,
    l.end_date,
    l.next_payment_date,
    l.next_payment_amount
FROM loans l
JOIN users u ON l.user_id = u.id
WHERE l.status = 'active';

-- View for application status summary
CREATE VIEW v_application_summary AS
SELECT 
    status,
    COUNT(*) as count,
    SUM(loan_amount) as total_amount,
    AVG(loan_amount) as average_amount
FROM applications
GROUP BY status;

-- View for overdue repayments
CREATE VIEW v_overdue_repayments AS
SELECT 
    r.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone,
    l.loan_reference
FROM repayments r
JOIN loans l ON r.loan_id = l.id
JOIN users u ON l.user_id = u.id
WHERE r.status IN ('overdue', 'pending') 
    AND r.due_date < CURRENT_DATE;

-- ============================================
-- SEQUENCES
-- ============================================

-- Sequence for OTP codes
CREATE SEQUENCE otp_code_seq;

-- ============================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================

COMMENT ON TABLE users IS 'Registered users of the platform';
COMMENT ON TABLE applications IS 'Loan applications submitted by users';
COMMENT ON TABLE loans IS 'Approved and active loans';
COMMENT ON TABLE repayments IS 'Scheduled repayment entries for each loan';
COMMENT ON TABLE payments IS 'Actual payment transactions';
COMMENT ON TABLE audit_logs IS 'Audit trail for POPIA compliance';
COMMENT ON TABLE documents IS 'Uploaded documents (ID, bank statements, etc.)';
COMMENT ON TABLE otp_verification IS 'One-time password verification records';
COMMENT ON TABLE bank_analysis IS 'Bank statement analysis results';
COMMENT ON TABLE credit_score_history IS 'Historical credit score calculations';
COMMENT ON TABLE popia_consent_log IS 'POPIA consent tracking';