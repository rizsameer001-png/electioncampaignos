-- Migration script
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'candidate_id') THEN
        ALTER TABLE donations ADD COLUMN candidate_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_candidate_id ON donations(candidate_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'campaign_id') THEN
        ALTER TABLE donations ADD COLUMN campaign_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_campaign_id ON donations(campaign_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'category') THEN
        ALTER TABLE donations ADD COLUMN category VARCHAR(100) DEFAULT 'Grassroots Supporter';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'pan_number') THEN
        ALTER TABLE donations ADD COLUMN pan_number VARCHAR(20);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'volunteer_id') THEN
        ALTER TABLE donations ADD COLUMN volunteer_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_donations_volunteer_id ON donations(volunteer_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'donations' AND column_name = 'referral_code') THEN
        ALTER TABLE donations ADD COLUMN referral_code VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payment_transactions' AND column_name = 'volunteer_id') THEN
        ALTER TABLE payment_transactions ADD COLUMN volunteer_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_payment_transactions_volunteer_id ON payment_transactions(volunteer_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payment_transactions' AND column_name = 'referral_code') THEN
        ALTER TABLE payment_transactions ADD COLUMN referral_code VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expense_categories' AND column_name = 'critical_threshold') THEN
        ALTER TABLE expense_categories ADD COLUMN critical_threshold NUMERIC DEFAULT 95;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expense_categories' AND column_name = 'warning_threshold') THEN
        ALTER TABLE expense_categories ADD COLUMN warning_threshold NUMERIC DEFAULT 80;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expense_categories' AND column_name = 'spent_amount') THEN
        ALTER TABLE expense_categories ADD COLUMN spent_amount NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'campaign_id') THEN
        ALTER TABLE expenses ADD COLUMN campaign_id VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_expenses_campaign_id ON expenses(campaign_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'ward_id') THEN
        ALTER TABLE expenses ADD COLUMN ward_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'ac_id') THEN
        ALTER TABLE expenses ADD COLUMN ac_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'pc_id') THEN
        ALTER TABLE expenses ADD COLUMN pc_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'district_id') THEN
        ALTER TABLE expenses ADD COLUMN district_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'booth_id') THEN
        ALTER TABLE expenses ADD COLUMN booth_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'status') THEN
        ALTER TABLE expenses ADD COLUMN status VARCHAR(50) DEFAULT 'Paid';
    END IF;
END $$;
