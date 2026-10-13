-- ============================================================================
-- MIGRATION: 001_harmonize_campaign_finance_schema.sql
-- TARGET: Neon PostgreSQL / voterise.in
-- OBJECTIVE: Harmonize campaign finance, payment transactions, and donations tables.
-- STRICT POLICY: PREPARED & REVIEWED SCRIPT ONLY.
--                DO NOT EXECUTE AUTOMATICALLY AGAINST PRODUCTION.
--                REQUIRES SEPARATE EXPLICIT USER APPROVAL.
-- ============================================================================

-- 1. Harmonize `donations` table columns
-- Add candidate_id, campaign_id, volunteer_id, referral_id, eci_receipt_no, etc. if not present
DO $$
BEGIN
    -- candidate_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'candidate_id'
    ) THEN
        ALTER TABLE donations ADD COLUMN candidate_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_candidate_id ON donations(candidate_id);
    END IF;

    -- campaign_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'campaign_id'
    ) THEN
        ALTER TABLE donations ADD COLUMN campaign_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_campaign_id ON donations(campaign_id);
    END IF;

    -- category
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'category'
    ) THEN
        ALTER TABLE donations ADD COLUMN category VARCHAR(100) DEFAULT 'Grassroots Supporter';
    END IF;

    -- pan_number
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'pan_number'
    ) THEN
        ALTER TABLE donations ADD COLUMN pan_number VARCHAR(20);
    END IF;

    -- donor_address
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'donor_address'
    ) THEN
        ALTER TABLE donations ADD COLUMN donor_address TEXT;
    END IF;

    -- volunteer_id / referral_code
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'volunteer_id'
    ) THEN
        ALTER TABLE donations ADD COLUMN volunteer_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_volunteer_id ON donations(volunteer_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'referral_code'
    ) THEN
        ALTER TABLE donations ADD COLUMN referral_code VARCHAR(100);
    END IF;

    -- verified_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'verified_at'
    ) THEN
        ALTER TABLE donations ADD COLUMN verified_at TIMESTAMP;
    END IF;

    -- eci_receipt_no
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'donations' AND column_name = 'eci_receipt_no'
    ) THEN
        ALTER TABLE donations ADD COLUMN eci_receipt_no VARCHAR(100);
    END IF;
END $$;

-- 2. Harmonize `payment_transactions` constraints and columns
DO $$
BEGIN
    -- Ensure indexes for fast lookup on order ID and provider payment ID
    CREATE INDEX IF NOT EXISTS idx_payment_transactions_provider_order_id ON payment_transactions(provider_order_id);
    CREATE INDEX IF NOT EXISTS idx_payment_transactions_candidate_id ON payment_transactions(candidate_id);
    CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);

    -- Ensure volunteer_id and referral_code are available for volunteer attribution
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payment_transactions' AND column_name = 'volunteer_id'
    ) THEN
        ALTER TABLE payment_transactions ADD COLUMN volunteer_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_payment_transactions_volunteer_id ON payment_transactions(volunteer_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payment_transactions' AND column_name = 'referral_code'
    ) THEN
        ALTER TABLE payment_transactions ADD COLUMN referral_code VARCHAR(100);
    END IF;
END $$;

-- 3. Harmonize `expense_categories` threshold and spent columns
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expense_categories' AND column_name = 'critical_threshold'
    ) THEN
        ALTER TABLE expense_categories ADD COLUMN critical_threshold NUMERIC DEFAULT 95;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expense_categories' AND column_name = 'warning_threshold'
    ) THEN
        ALTER TABLE expense_categories ADD COLUMN warning_threshold NUMERIC DEFAULT 80;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expense_categories' AND column_name = 'spent_amount'
    ) THEN
        ALTER TABLE expense_categories ADD COLUMN spent_amount NUMERIC DEFAULT 0;
    END IF;
END $$;

-- 4. Harmonize `expenses` geography columns (ward_id, ac_id, pc_id, district_id, booth_id)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'campaign_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN campaign_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_expenses_campaign_id ON expenses(campaign_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'ward_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN ward_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'ac_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN ac_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'pc_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN pc_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'district_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN district_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'booth_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN booth_id VARCHAR(100);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expenses' AND column_name = 'status'
    ) THEN
        ALTER TABLE expenses ADD COLUMN status VARCHAR(50) DEFAULT 'Paid';
    END IF;
END $$;

-- ============================================================================
-- ROLLBACK SCRIPT (FOR REFERENCE):
--
-- ALTER TABLE donations DROP COLUMN IF EXISTS candidate_id;
-- ALTER TABLE donations DROP COLUMN IF EXISTS campaign_id;
-- ALTER TABLE donations DROP COLUMN IF EXISTS category;
-- ALTER TABLE donations DROP COLUMN IF EXISTS pan_number;
-- ALTER TABLE donations DROP COLUMN IF EXISTS donor_address;
-- ALTER TABLE donations DROP COLUMN IF EXISTS volunteer_id;
-- ALTER TABLE donations DROP COLUMN IF EXISTS referral_code;
-- ALTER TABLE donations DROP COLUMN IF EXISTS verified_at;
-- ALTER TABLE donations DROP COLUMN IF EXISTS eci_receipt_no;
-- ALTER TABLE payment_transactions DROP COLUMN IF EXISTS volunteer_id;
-- ALTER TABLE payment_transactions DROP COLUMN IF EXISTS referral_code;
-- ALTER TABLE expense_categories DROP COLUMN IF EXISTS critical_threshold;
-- ALTER TABLE expense_categories DROP COLUMN IF EXISTS warning_threshold;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS campaign_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS ward_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS ac_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS pc_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS district_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS booth_id;
-- ALTER TABLE expenses DROP COLUMN IF EXISTS status;
-- ============================================================================
