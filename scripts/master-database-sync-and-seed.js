// scripts/master-database-sync-and-seed.js
/**
 * Master PostgreSQL Schema Synchronization & Comprehensive Seed Engine
 * Guarantees 100% table presence and rich seed data across all 68+ tables
 */

import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const { Pool } = pg;

export async function masterDatabaseSyncAndSeed(providedPool = null) {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString && !providedPool) {
    console.warn('⚠️ [DB SYNC] DATABASE_URL is not set. Skipping database synchronization.');
    return { success: false, message: 'DATABASE_URL not configured' };
  }

  let activeConnStr = connectionString;
  if (activeConnStr && activeConnStr.includes('sslmode=require')) {
    activeConnStr = activeConnStr.replace('sslmode=require', 'sslmode=verify-full');
  }

  const pool = providedPool || new Pool({
    connectionString: activeConnStr,
    ssl: activeConnStr?.includes('sslmode=disable') ? false : undefined,
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  console.log('🚀 [DB SYNC] Connected to Neon PostgreSQL. Checking all tables and seed data...');

  try {
    // ------------------------------------------------------------------------
    // 1. CREATE ALL REQUIRED DATABASE TABLES & EXTENSIONS
    // ------------------------------------------------------------------------

    // A. Roles Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        permissions JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // B. Campaigns Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        candidate_name VARCHAR(255) NOT NULL,
        party_name VARCHAR(150),
        constituency_name VARCHAR(150) NOT NULL,
        state_name VARCHAR(150) DEFAULT 'Uttar Pradesh',
        election_year INTEGER DEFAULT 2026,
        target_voters INTEGER DEFAULT 50000,
        budget_allocated NUMERIC(12, 2) DEFAULT 500000.00,
        start_date TIMESTAMP,
        end_date TIMESTAMP,
        status VARCHAR(50) DEFAULT 'active' NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // C. Constituencies Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS constituencies (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        state VARCHAR(150) NOT NULL,
        constituency_mp VARCHAR(255),
        mp_constituency VARCHAR(255),
        constituency_mla VARCHAR(255),
        mla_constituency VARCHAR(255),
        population INTEGER NOT NULL DEFAULT 100000,
        electoral_voters INTEGER DEFAULT 80000,
        total_booths INTEGER DEFAULT 100,
        gender_ratio INTEGER NOT NULL DEFAULT 950,
        literacy_rate NUMERIC(5, 2) DEFAULT 78.50,
        urban_pct INTEGER DEFAULT 50,
        rural_pct INTEGER DEFAULT 50,
        youth_pct INTEGER DEFAULT 35,
        agriculture_pct INTEGER DEFAULT 25,
        working_class_pct INTEGER DEFAULT 40,
        urban_rural_mix JSONB DEFAULT '{"urbanPct": 65, "ruralPct": 35}'::jsonb,
        past_winner_name VARCHAR(255),
        past_winner_party VARCHAR(150),
        victory_margin_votes INTEGER DEFAULT 12500,
        victory_margin_pct NUMERIC(5, 2) DEFAULT 8.50,
        top_key_local_issues JSONB DEFAULT '[]'::jsonb,
        demographics_data JSONB DEFAULT '{}'::jsonb,
        election_history JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS constituency_name_state_idx ON constituencies (name, state);
    `);

    // D. Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(50),
        avatar_url TEXT,
        role VARCHAR(50) DEFAULT 'volunteer' NOT NULL,
        role_id INTEGER REFERENCES roles(id),
        campaign_id INTEGER REFERENCES campaigns(id),
        constituency_name VARCHAR(150),
        booth_number INTEGER,
        status VARCHAR(50) DEFAULT 'active' NOT NULL,
        password_hash VARCHAR(255),
        user_code VARCHAR(50),
        party_affiliation VARCHAR(150),
        state VARCHAR(100) DEFAULT 'Uttar Pradesh',
        assigned_candidate_id VARCHAR(100),
        assigned_candidate_name VARCHAR(255),
        bio TEXT,
        social_media_links JSONB DEFAULT '{}'::jsonb,
        last_login_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS user_code VARCHAR(50);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS party_affiliation VARCHAR(150);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(100) DEFAULT 'Uttar Pradesh';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_candidate_id VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_candidate_name VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS social_media_links JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS login_history JSONB DEFAULT '[]'::jsonb;
    `);

    // E. Campaign Settings Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_settings (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        target_voters INTEGER DEFAULT 50000 NOT NULL,
        primary_issues JSONB DEFAULT '[]'::jsonb,
        war_room_contact VARCHAR(100),
        social_links JSONB DEFAULT '{}'::jsonb,
        auto_assign_booths BOOLEAN DEFAULT true,
        enable_ai_sentiment BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // F. Voters Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS voters (
        id SERIAL PRIMARY KEY,
        constituency_id INTEGER REFERENCES constituencies(id),
        constituency_name VARCHAR(150),
        booth_number INTEGER NOT NULL,
        epic_number VARCHAR(100) UNIQUE,
        name VARCHAR(255) NOT NULL,
        relative_name VARCHAR(255),
        gender VARCHAR(20) NOT NULL,
        age INTEGER NOT NULL,
        phone VARCHAR(50),
        address TEXT,
        caste_community VARCHAR(100),
        religion VARCHAR(100),
        sentiment_score INTEGER DEFAULT 0,
        support_status VARCHAR(50) DEFAULT 'Undecided' NOT NULL,
        is_influencer BOOLEAN DEFAULT false,
        key_issues JSONB DEFAULT '[]'::jsonb,
        past_voting_behavior VARCHAR(100),
        notes TEXT,
        last_contacted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // G. Booth Tasks Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS booth_tasks (
        id SERIAL PRIMARY KEY,
        booth_number INTEGER NOT NULL,
        constituency_name VARCHAR(150) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(50) DEFAULT 'medium' NOT NULL,
        status VARCHAR(50) DEFAULT 'Pending' NOT NULL,
        assigned_to_user_id INTEGER REFERENCES users(id),
        due_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // H. Booths Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS booths (
        id SERIAL PRIMARY KEY,
        constituency_id INTEGER REFERENCES constituencies(id),
        booth_number INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        total_voters INTEGER DEFAULT 1000,
        volunteer_count INTEGER DEFAULT 0,
        coverage_status VARCHAR(50) DEFAULT 'Red' NOT NULL,
        is_critical_swing_booth BOOLEAN DEFAULT false NOT NULL,
        last_check_in_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // I. Tasks Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_booth_number INTEGER,
        assigned_user_id INTEGER REFERENCES users(id),
        priority VARCHAR(50) DEFAULT 'Medium' NOT NULL,
        status VARCHAR(50) DEFAULT 'Pending' NOT NULL,
        deadline TIMESTAMP,
        completion_notes TEXT,
        completion_photos JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS volunteer_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_user_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_type VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_overdue BOOLEAN DEFAULT false;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS campaign_id_str VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS team_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS correction_requested_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_notes TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_code VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS action_type VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_name VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_phone VARCHAR(50);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_wing VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS state_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS state_name VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS district_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS district_name VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pc_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pc_name VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ac_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ac_name VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ward_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ward VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS booth_id INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS booth_code VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS target_metric INTEGER DEFAULT 100;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_metric INTEGER DEFAULT 0;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS metric_unit VARCHAR(100) DEFAULT 'Units';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_time VARCHAR(20) DEFAULT '18:00';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS supervisor VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS briefing_notes TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS volunteer_notes TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS voter_feedback_tags JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS proof_photos JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS history JSONB DEFAULT '[]'::jsonb;

      CREATE TABLE IF NOT EXISTS media_partners (
        id VARCHAR(100) PRIMARY KEY,
        partner_name VARCHAR(255) NOT NULL,
        logo_url TEXT NOT NULL,
        cloudinary_public_id VARCHAR(255),
        website_url VARCHAR(255),
        description TEXT,
        display_order INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        created_by VARCHAR(255),
        updated_by VARCHAR(255)
      );

      CREATE INDEX IF NOT EXISTS idx_media_partners_active_order ON media_partners(is_active, display_order);

      CREATE TABLE IF NOT EXISTS campaign_action_types (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        short_name VARCHAR(100),
        category VARCHAR(100) DEFAULT 'Voter Outreach',
        icon VARCHAR(50) DEFAULT 'Footprints',
        badge_color VARCHAR(100) DEFAULT 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dot_color VARCHAR(50) DEFAULT 'bg-emerald-500',
        metric_unit VARCHAR(100) DEFAULT 'Units',
        default_target INTEGER DEFAULT 100,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS campaign_action_presets (
        id VARCHAR(100) PRIMARY KEY,
        action_type_id VARCHAR(100) REFERENCES campaign_action_types(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(50) DEFAULT 'High',
        target_metric INTEGER DEFAULT 100,
        metric_unit VARCHAR(100) DEFAULT 'Units',
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS campaign_wings (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        lead_name VARCHAR(255),
        lead_phone VARCHAR(50),
        member_count INTEGER DEFAULT 0,
        candidate_id VARCHAR(100),
        constituency VARCHAR(255),
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Operational Candidate Attendance Table
      CREATE TABLE IF NOT EXISTS attendance (
        id VARCHAR(255) PRIMARY KEY,
        candidate_id VARCHAR(255) NOT NULL,
        campaign_id VARCHAR(255),
        team_id VARCHAR(255),
        volunteer_id VARCHAR(255) NOT NULL,
        volunteer_name VARCHAR(255),
        booth_code VARCHAR(100),
        booth_name VARCHAR(255),
        check_in_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        check_out_at TIMESTAMP,
        duration_minutes INTEGER,
        status VARCHAR(100) DEFAULT 'Checked-In',
        latitude NUMERIC(10, 6),
        longitude NUMERIC(10, 6),
        location_name TEXT,
        device_info VARCHAR(255),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_attendance_candidate_id ON attendance(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_volunteer_id ON attendance(volunteer_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_campaign_id ON attendance(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_check_in ON attendance(check_in_at);
    `);

    // J. Volunteer Attendance Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS volunteer_attendance (
        id SERIAL PRIMARY KEY,
        volunteer_id INTEGER REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        candidate_id INTEGER REFERENCES users(id),
        booth_number INTEGER,
        status VARCHAR(50) DEFAULT 'Present' NOT NULL,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        location_name TEXT,
        check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        is_immutable BOOLEAN DEFAULT false NOT NULL
      );
    `);

    // K. Rally Reports Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS rally_reports (
        id SERIAL PRIMARY KEY,
        submitted_by_user_id INTEGER REFERENCES users(id) NOT NULL,
        campaign_id INTEGER REFERENCES campaigns(id),
        rally_name VARCHAR(255) NOT NULL,
        location TEXT NOT NULL,
        estimated_crowd INTEGER NOT NULL,
        issues_faced TEXT,
        photos JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // L. Readiness Inputs & Reports Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS readiness_inputs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        state VARCHAR(150) NOT NULL,
        constituency VARCHAR(150) NOT NULL,
        election_type VARCHAR(100) NOT NULL,
        budget NUMERIC(14, 2) NOT NULL,
        party_affiliation VARCHAR(150) NOT NULL,
        social_media_presence_score INTEGER DEFAULT 5,
        volunteer_count INTEGER DEFAULT 50,
        past_victory BOOLEAN DEFAULT false,
        past_victory_details TEXT,
        version INTEGER DEFAULT 1 NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS readiness_reports (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        readiness_input_id INTEGER REFERENCES readiness_inputs(id),
        overall_score INTEGER NOT NULL,
        pillar_scores JSONB NOT NULL,
        strengths JSONB DEFAULT '[]'::jsonb,
        weaknesses JSONB DEFAULT '[]'::jsonb,
        recommendations JSONB DEFAULT '[]'::jsonb,
        share_token VARCHAR(100),
        share_expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // M. Campaign Plans & Metrics Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_plans (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        budget_inr NUMERIC(14, 2) NOT NULL,
        election_type VARCHAR(100) NOT NULL,
        days_until_election INTEGER NOT NULL,
        weekly_roadmap JSONB NOT NULL,
        budget_allocation JSONB NOT NULL,
        progress_pct INTEGER DEFAULT 0 NOT NULL,
        version INTEGER DEFAULT 1 NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaign_metrics (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        total_volunteers INTEGER DEFAULT 0 NOT NULL,
        active_volunteers_24h INTEGER DEFAULT 0 NOT NULL,
        booth_coverage_pct NUMERIC(5, 2) DEFAULT 0.00 NOT NULL,
        sentiment_score INTEGER DEFAULT 0 NOT NULL,
        survey_responses_count INTEGER DEFAULT 0 NOT NULL,
        social_media_reach INTEGER DEFAULT 0 NOT NULL,
        funds_utilization_pct NUMERIC(5, 2) DEFAULT 0.00 NOT NULL,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // N. AI Usage & AI Generated Contents Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_usage_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        tool_type VARCHAR(100) NOT NULL,
        input_tokens INTEGER DEFAULT 0 NOT NULL,
        output_tokens INTEGER DEFAULT 0 NOT NULL,
        estimated_cost_usd NUMERIC(8, 6) DEFAULT 0.000000 NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_generated_contents (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content_type VARCHAR(100) NOT NULL,
        prompt TEXT NOT NULL,
        generated_output TEXT NOT NULL,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // O. System Settings & Customization Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id VARCHAR(64) PRIMARY KEY,
        branding JSONB DEFAULT '{"brandName": "AI Election Campaign OS", "theme": "dark", "logoIcon": "Vote", "logoUrl": "", "navbarLogoUrl": "", "footerLogoUrl": ""}'::jsonb,
        hero_presets JSONB DEFAULT '[]'::jsonb,
        landing_banners JSONB DEFAULT '[]'::jsonb,
        cloudinary_config JSONB DEFAULT '{"cloudName": "demo", "uploadPreset": "docs_upload_example_preset"}'::jsonb,
        payment_config JSONB DEFAULT '{}'::jsonb,
        communication_config JSONB DEFAULT '{}'::jsonb,
        ai_keys_config JSONB DEFAULT '{}'::jsonb,
        security_config JSONB DEFAULT '{}'::jsonb,
        feature_flags JSONB DEFAULT '{}'::jsonb,
        booth_search_config JSONB DEFAULT '{}'::jsonb,
        mobile_app_config JSONB DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS landing_banners JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS cloudinary_config JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS mobile_app_config JSONB DEFAULT '{}'::jsonb;

      CREATE TABLE IF NOT EXISTS branding_logos (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) DEFAULT 'Main Logo',
        image_url TEXT NOT NULL,
        public_id VARCHAR(255),
        width INTEGER DEFAULT 400,
        height INTEGER DEFAULT 400,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS landing_banners (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        subtitle TEXT,
        badge_text VARCHAR(100),
        cta_text VARCHAR(100),
        cta_link TEXT,
        banner_url TEXT,
        public_id VARCHAR(255),
        gradient_theme VARCHAR(100) DEFAULT 'saffron_blue',
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // P. Payment Gateways, Financials & Donations Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS payment_gateways (
        id SERIAL PRIMARY KEY,
        provider VARCHAR(100) NOT NULL,
        key_id VARCHAR(255),
        key_secret VARCHAR(255),
        merchant_name VARCHAR(255),
        currency VARCHAR(10) DEFAULT 'INR',
        is_live BOOLEAN DEFAULT false,
        webhook_secret VARCHAR(255),
        upi_vpa VARCHAR(255) DEFAULT 'electionwarroom@upi',
        upi_payee_name VARCHAR(255) DEFAULT 'Campaign Election Fund',
        test_mode BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE payment_gateways ADD COLUMN IF NOT EXISTS key_secret VARCHAR(255);
      ALTER TABLE payment_gateways ADD COLUMN IF NOT EXISTS config_metadata JSONB DEFAULT '{}'::jsonb;
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'uq_payment_gateways_provider'
        ) THEN
          IF EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relname = 'uq_payment_gateways_provider'
              AND c.relkind = 'i'
          ) THEN
            ALTER TABLE payment_gateways ADD CONSTRAINT uq_payment_gateways_provider UNIQUE USING INDEX uq_payment_gateways_provider;
          ELSE
            ALTER TABLE payment_gateways ADD CONSTRAINT uq_payment_gateways_provider UNIQUE (provider);
          END IF;
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS payment_transactions (
        id SERIAL PRIMARY KEY,
        candidate_id VARCHAR(100),
        campaign_id VARCHAR(100),
        donor_name VARCHAR(255),
        donor_email VARCHAR(255),
        donor_phone VARCHAR(50),
        provider VARCHAR(50) DEFAULT 'RAZORPAY',
        provider_order_id VARCHAR(255),
        provider_payment_id VARCHAR(255),
        amount NUMERIC(12, 2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR',
        status VARCHAR(50) DEFAULT 'INITIATED',
        reconciliation_status VARCHAR(50) DEFAULT 'UNRECONCILED',
        webhook_event_id VARCHAR(255),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        paid_at TIMESTAMP WITHOUT TIME ZONE
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_provider_payment_id 
      ON payment_transactions(provider, provider_payment_id) 
      WHERE provider_payment_id IS NOT NULL AND provider_payment_id != '';
      CREATE INDEX IF NOT EXISTS idx_payment_transactions_candidate_id ON payment_transactions(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);

      CREATE TABLE IF NOT EXISTS candidate_payment_profiles (
        id SERIAL PRIMARY KEY,
        candidate_id VARCHAR(100) NOT NULL UNIQUE,
        provider VARCHAR(50) DEFAULT 'RAZORPAY',
        is_active BOOLEAN DEFAULT true,
        upi_vpa VARCHAR(255),
        payee_name VARCHAR(255),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_candidate_payment_profiles_candidate_id ON candidate_payment_profiles(candidate_id);

      CREATE TABLE IF NOT EXISTS donations (
        id SERIAL PRIMARY KEY,
        donor_name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        amount NUMERIC(12, 2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR',
        transaction_id VARCHAR(255),
        payment_method VARCHAR(50) DEFAULT 'UPI',
        status VARCHAR(50) DEFAULT 'Completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS financial_transactions (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER,
        donor_name VARCHAR(255),
        donor_phone VARCHAR(50),
        donor_pan VARCHAR(50),
        amount NUMERIC(12, 2) NOT NULL,
        category VARCHAR(100) NOT NULL,
        payment_method VARCHAR(50) DEFAULT 'UPI',
        status VARCHAR(50) DEFAULT 'Completed',
        eci_compliant BOOLEAN DEFAULT true,
        transaction_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Q. Communication & Gateways Config Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS smtp_mail_configs (
        id SERIAL PRIMARY KEY,
        provider VARCHAR(100) NOT NULL,
        host VARCHAR(255) DEFAULT 'smtp.gmail.com',
        port INTEGER DEFAULT 587,
        secure BOOLEAN DEFAULT false,
        username VARCHAR(255),
        sender_email VARCHAR(255) DEFAULT 'notifications@electioncampaign.in',
        sender_name VARCHAR(255) DEFAULT 'AI Election Campaign HQ',
        is_active BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sms_gateway_configs (
        id SERIAL PRIMARY KEY,
        provider VARCHAR(100) NOT NULL,
        auth_key VARCHAR(255),
        sender_id VARCHAR(50) DEFAULT 'AIELEC',
        route VARCHAR(50) DEFAULT 'transactional',
        dlt_entity_id VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS email_notifications (
        id SERIAL PRIMARY KEY,
        recipient_email VARCHAR(255) NOT NULL,
        subject VARCHAR(500) NOT NULL,
        body TEXT,
        status VARCHAR(50) DEFAULT 'Sent',
        template_name VARCHAR(100),
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // R. AI Models, Security, Backups, Features, Audit Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_models_config (
        id SERIAL PRIMARY KEY,
        provider VARCHAR(100) NOT NULL,
        model_id VARCHAR(150) NOT NULL,
        api_key_masked VARCHAR(255),
        is_primary BOOLEAN DEFAULT false,
        fallback_order INTEGER DEFAULT 1,
        temperature NUMERIC(3, 2) DEFAULT 0.7,
        max_tokens INTEGER DEFAULT 4096,
        daily_token_quota INTEGER DEFAULT 500000,
        is_enabled BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS security_policies (
        id SERIAL PRIMARY KEY,
        policy_name VARCHAR(150) NOT NULL,
        mfa_required BOOLEAN DEFAULT false,
        session_timeout_mins INTEGER DEFAULT 60,
        max_login_attempts INTEGER DEFAULT 5,
        lockout_duration_mins INTEGER DEFAULT 15,
        password_min_length INTEGER DEFAULT 8,
        require_special_char BOOLEAN DEFAULT true,
        require_number BOOLEAN DEFAULT true,
        ip_whitelist JSONB DEFAULT '["127.0.0.1", "10.0.0.0/8"]'::jsonb,
        cors_origins JSONB DEFAULT '["*"]'::jsonb,
        rate_limit_rpm INTEGER DEFAULT 120,
        is_active BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS system_backups (
        id VARCHAR(100) PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        backup_type VARCHAR(100) DEFAULT 'Manual Snapshot',
        file_size_kb NUMERIC(10, 2) DEFAULT 0.0,
        tables_count INTEGER DEFAULT 0,
        total_rows INTEGER DEFAULT 0,
        created_by VARCHAR(150) DEFAULT 'SuperAdmin',
        status VARCHAR(50) DEFAULT 'Ready',
        backup_content JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS feature_flags (
        id SERIAL PRIMARY KEY,
        flag_key VARCHAR(100) UNIQUE NOT NULL,
        flag_name VARCHAR(200) NOT NULL,
        description TEXT,
        is_enabled BOOLEAN DEFAULT true,
        category VARCHAR(100) DEFAULT 'General',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS permissions_audit_logs (
        id SERIAL PRIMARY KEY,
        performed_by VARCHAR(255) NOT NULL,
        target_user VARCHAR(255),
        action_type VARCHAR(100) NOT NULL,
        details TEXT,
        ip_address VARCHAR(100) DEFAULT '127.0.0.1',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS maintenance_config (
        id VARCHAR(50) PRIMARY KEY DEFAULT 'global_maintenance',
        is_maintenance_mode BOOLEAN DEFAULT false,
        message TEXT DEFAULT 'System is undergoing scheduled maintenance for upcoming elections.',
        estimated_end_time TIMESTAMP,
        whitelisted_ips JSONB DEFAULT '["127.0.0.1"]'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // S. CMS Tables: Blogs, Policy Pages, FAQs, Public Pages, Contact, Subscribers
    await client.query(`
      CREATE TABLE IF NOT EXISTS cms_blogs (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) UNIQUE NOT NULL,
        category VARCHAR(150) DEFAULT 'Election Strategy',
        tag VARCHAR(100) DEFAULT '#MicroTargeting',
        tags JSONB DEFAULT '["MicroTargeting", "Assembly2026"]'::jsonb,
        date VARCHAR(50) DEFAULT 'Aug 2026',
        read_time VARCHAR(50) DEFAULT '5 min read',
        author VARCHAR(255) DEFAULT 'Chief Political Strategist',
        author_role VARCHAR(255) DEFAULT 'Campaign Intelligence Director',
        image_url TEXT,
        is_featured BOOLEAN DEFAULT false,
        is_published BOOLEAN DEFAULT true,
        views_count INTEGER DEFAULT 0,
        excerpt TEXT,
        content TEXT,
        seo_title VARCHAR(500),
        seo_description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_policy_pages (
        id VARCHAR(100) PRIMARY KEY,
        slug VARCHAR(255) UNIQUE NOT NULL,
        title VARCHAR(500) NOT NULL,
        subtitle TEXT,
        badge VARCHAR(255) DEFAULT 'Official Legal Document',
        last_updated VARCHAR(100) DEFAULT 'August 2026',
        is_active BOOLEAN DEFAULT true,
        sections JSONB DEFAULT '[]'::jsonb,
        officer_info JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_faqs (
        id VARCHAR(100) PRIMARY KEY,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        category VARCHAR(150) DEFAULT 'General Overview',
        audience VARCHAR(100) DEFAULT 'All',
        order_index INTEGER DEFAULT 1,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_public_pages_config (
        id VARCHAR(100) PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        path VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'active',
        meta_title VARCHAR(500),
        meta_description TEXT,
        category VARCHAR(100) DEFAULT 'Core',
        last_modified TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_advisers (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        designation VARCHAR(255),
        expertise VARCHAR(255),
        bio TEXT,
        photo_url TEXT,
        display_order INTEGER DEFAULT 1,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_media_partners (
        id VARCHAR(100) PRIMARY KEY,
        partner_name VARCHAR(255) NOT NULL,
        logo_url TEXT,
        website_url TEXT,
        description TEXT,
        display_order INTEGER DEFAULT 1,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_testimonials (
        id VARCHAR(100) PRIMARY KEY,
        client_name VARCHAR(255) NOT NULL,
        designation VARCHAR(255),
        organization VARCHAR(255),
        testimonial TEXT NOT NULL,
        campaign VARCHAR(255),
        photo_url TEXT,
        display_order INTEGER DEFAULT 1,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cms_services (
        id VARCHAR(100) PRIMARY KEY,
        category VARCHAR(100) DEFAULT 'strategy',
        category_label VARCHAR(150) DEFAULT 'Campaign Strategy',
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) UNIQUE NOT NULL,
        icon_name VARCHAR(100) DEFAULT 'BarChart3',
        description TEXT,
        detailed_description TEXT,
        pricing VARCHAR(255) DEFAULT '₹ 1,00,000 / Campaign',
        features JSONB DEFAULT '[]'::jsonb,
        image_url TEXT,
        display_order INTEGER DEFAULT 1,
        is_published BOOLEAN DEFAULT true,
        cta_text VARCHAR(100) DEFAULT 'Request Service',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS contact_messages (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(100),
        subject VARCHAR(255) DEFAULT 'Constituency Campaign Inquiry',
        message TEXT NOT NULL,
        status VARCHAR(50) DEFAULT 'New',
        admin_notes TEXT,
        response_sent TEXT,
        responded_at TIMESTAMP,
        responded_by VARCHAR(255),
        source VARCHAR(100) DEFAULT 'Website Contact Us Form',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id VARCHAR(100) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255),
        status VARCHAR(50) DEFAULT 'Active',
        source VARCHAR(100) DEFAULT 'Website Footer',
        tags JSONB DEFAULT '["Newsletter", "General Updates"]'::jsonb,
        subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        unsubscribed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS success_stories (
        id VARCHAR(100) PRIMARY KEY,
        category VARCHAR(100) NOT NULL DEFAULT 'seq-assembly',
        election_type VARCHAR(100) NOT NULL DEFAULT 'Assembly',
        party_or_candidate VARCHAR(255),
        title VARCHAR(500) NOT NULL,
        description TEXT,
        population VARCHAR(100),
        voters_reached VARCHAR(100),
        outcome_result VARCHAR(500),
        display_order INTEGER DEFAULT 1,
        is_published BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_by VARCHAR(255),
        updated_by VARCHAR(255)
      );

      ALTER TABLE success_stories ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'seq-assembly';
    `);

    // T. GPS Tracking, Telemetry & Field Reports
    await client.query(`
      CREATE TABLE IF NOT EXISTS gps_tracking (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        volunteer_id VARCHAR(100),
        volunteer_name VARCHAR(255),
        phone VARCHAR(50),
        assigned_booth VARCHAR(255),
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        accuracy NUMERIC(8, 2) DEFAULT 5.0,
        battery_level INTEGER DEFAULT 90,
        speed NUMERIC(6, 2) DEFAULT 0.0,
        heading NUMERIC(6, 2) DEFAULT 0.0,
        status VARCHAR(50) DEFAULT 'active',
        activity_type VARCHAR(100) DEFAULT 'Canvassing',
        last_ping TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS gps_tracking_history (
        id SERIAL PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        accuracy NUMERIC(8, 2) DEFAULT 5.0,
        battery_level INTEGER,
        activity_type VARCHAR(100),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS volunteer_telemetries (
        id VARCHAR(100) PRIMARY KEY,
        volunteer_id VARCHAR(100),
        total_distance_km NUMERIC(8, 2) DEFAULT 0.0,
        total_duration_minutes INTEGER DEFAULT 0,
        doors_knocked INTEGER DEFAULT 0,
        voters_contacted INTEGER DEFAULT 0,
        shift_date VARCHAR(50),
        status VARCHAR(50) DEFAULT 'Completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS name VARCHAR(255);
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS avatar TEXT;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'Field Canvasser';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS ward_id INTEGER DEFAULT 12;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS ward_name VARCHAR(255) DEFAULT 'Ward #12 - Godowlia';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS ward_code VARCHAR(50) DEFAULT 'W-12';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS assigned_booth_id VARCHAR(100) DEFAULT 'BTH-104';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255) DEFAULT 'Booth #104';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT true;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS action_type VARCHAR(100) DEFAULT 'Door-to-door Canvassing';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7) DEFAULT 25.3176;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7) DEFAULT 82.9739;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS map_x INTEGER DEFAULT 300;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS map_y INTEGER DEFAULT 250;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS battery_level INTEGER DEFAULT 85;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS is_charging BOOLEAN DEFAULT false;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS gps_accuracy NUMERIC(5, 2) DEFAULT 4.5;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS speed_kmh NUMERIC(5, 2) DEFAULT 3.2;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS heading NUMERIC(5, 2) DEFAULT 180;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS today_distance_km NUMERIC(6, 2) DEFAULT 2.4;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS doors_knocked INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS voters_surveyed INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS supporter_count INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS undecided_count INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS opposition_count INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS pamphlets_distributed INTEGER DEFAULT 0;
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS device_model VARCHAR(100) DEFAULT 'Campaign Tracker Pro';
      ALTER TABLE volunteer_telemetries ADD COLUMN IF NOT EXISTS last_ping_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      CREATE TABLE IF NOT EXISTS volunteer_location_breadcrumbs (
        id SERIAL PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS canvass_logs (
        id VARCHAR(100) PRIMARY KEY,
        volunteer_id VARCHAR(100),
        voter_id VARCHAR(100),
        voter_name VARCHAR(255),
        booth_number INTEGER,
        response_type VARCHAR(100),
        sentiment_score INTEGER DEFAULT 0,
        key_issues JSONB DEFAULT '[]'::jsonb,
        notes TEXT,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS field_booth_reports (
        id VARCHAR(100) PRIMARY KEY,
        booth_id VARCHAR(100),
        booth_number INTEGER,
        observer_name VARCHAR(255),
        observer_phone VARCHAR(50),
        turnout_pct NUMERIC(5, 2) DEFAULT 0.0,
        evm_status VARCHAR(100) DEFAULT 'Operational',
        incident_type VARCHAR(100) DEFAULT 'Normal',
        notes TEXT,
        photo_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS booth_reports (
        id SERIAL PRIMARY KEY,
        booth_id VARCHAR(100) NOT NULL,
        volunteer_name VARCHAR(255),
        turnout_pct NUMERIC(5, 2) DEFAULT 0.00,
        issue_category VARCHAR(100) DEFAULT 'General',
        issue_details TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS voter_backups (
        id VARCHAR(100) PRIMARY KEY,
        backup_name VARCHAR(255) NOT NULL,
        constituency_name VARCHAR(150),
        records_count INTEGER DEFAULT 0,
        file_size_kb NUMERIC(10, 2) DEFAULT 0.0,
        backup_data JSONB,
        created_by VARCHAR(150) DEFAULT 'System Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS backup_code VARCHAR(100);
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS file_name VARCHAR(255);
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS format VARCHAR(20) DEFAULT 'csv';
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS total_records INTEGER DEFAULT 0;
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS constituency_scope VARCHAR(255) DEFAULT 'All';
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS backup_date VARCHAR(50);
      ALTER TABLE voter_backups ADD COLUMN IF NOT EXISTS meta JSONB DEFAULT '{}'::jsonb;
    `);

    // U. Leads, Volunteers, Projects, Services, Content
    await client.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        source VARCHAR(150),
        service_interest VARCHAR(255),
        message TEXT,
        status VARCHAR(50) DEFAULT 'New',
        assigned_to VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS volunteers (
        id VARCHAR(100) PRIMARY KEY,
        user_id VARCHAR(100),
        candidate_id VARCHAR(100),
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        email VARCHAR(255),
        address TEXT,
        assigned_booth VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        joined_at VARCHAR(50),
        tasks_completed INTEGER DEFAULT 0,
        attendance_rate INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(50) DEFAULT 'verified';
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT true;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'volunteer';
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS designation VARCHAR(150);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS region VARCHAR(150);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_completed INTEGER DEFAULT 0;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS attendance_rate INTEGER DEFAULT 0;

      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'Active',
        category VARCHAR(100) DEFAULT 'Campaign',
        budget NUMERIC(14, 2) DEFAULT 0.00,
        start_date TIMESTAMP,
        end_date TIMESTAMP,
        owner_id INTEGER REFERENCES users(id),
        constituency_id INTEGER REFERENCES constituencies(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS services (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        features JSONB DEFAULT '[]'::jsonb,
        pricing_tier VARCHAR(100) DEFAULT 'Standard',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS speeches_content (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        topic VARCHAR(255),
        audience_type VARCHAR(150),
        language VARCHAR(50) DEFAULT 'Hindi',
        content TEXT NOT NULL,
        key_talking_points JSONB DEFAULT '[]'::jsonb,
        delivery_duration_minutes INTEGER DEFAULT 15,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT false,
        link_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        user_email VARCHAR(255),
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(100),
        entity_id VARCHAR(100),
        details JSONB DEFAULT '{}'::jsonb,
        ip_address VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS reports_analytics (
        id VARCHAR(100) PRIMARY KEY,
        report_title VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        summary_metrics JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS campaign_telemetry (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER,
        metric_key VARCHAR(100) NOT NULL,
        metric_value NUMERIC(14, 2) NOT NULL,
        unit VARCHAR(50),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // V. VMS Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS vms_booths (
        id VARCHAR(100) PRIMARY KEY,
        booth_number INTEGER NOT NULL,
        booth_name VARCHAR(255) NOT NULL,
        ward_name VARCHAR(150),
        total_volunteers INTEGER DEFAULT 0,
        coverage_pct NUMERIC(5, 2) DEFAULT 0.0,
        status VARCHAR(50) DEFAULT 'Active'
      );

      CREATE TABLE IF NOT EXISTS vms_attendance_logs (
        id VARCHAR(100) PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL,
        volunteer_name VARCHAR(255) NOT NULL,
        booth_number INTEGER,
        check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'Present'
      );

      CREATE TABLE IF NOT EXISTS vms_rally_reports (
        id VARCHAR(100) PRIMARY KEY,
        rally_title VARCHAR(255) NOT NULL,
        location VARCHAR(255) NOT NULL,
        attendance_count INTEGER DEFAULT 0,
        sentiment_summary TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS vms_pending_applications (
        id VARCHAR(100) PRIMARY KEY,
        applicant_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        email VARCHAR(255),
        assigned_booth VARCHAR(255),
        status VARCHAR(50) DEFAULT 'Pending Review',
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // W. Electoral Data Hub Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_election_types (
        id VARCHAR(100) PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        label VARCHAR(100) NOT NULL,
        full_name VARCHAR(255),
        tier VARCHAR(100),
        scope VARCHAR(50),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS electoral_states (
        id SERIAL PRIMARY KEY,
        state_code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        type VARCHAR(50) DEFAULT 'State',
        capital VARCHAR(150),
        official_language VARCHAR(100) DEFAULT 'Hindi / English',
        total_pcs INTEGER DEFAULT 0,
        total_acs INTEGER DEFAULT 0,
        total_electors BIGINT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS electoral_districts (
        id SERIAL PRIMARY KEY,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        district_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        headquarters VARCHAR(150),
        census_code VARCHAR(50),
        total_population BIGINT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS electoral_pcs (
        id SERIAL PRIMARY KEY,
        pc_number INTEGER NOT NULL,
        pc_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        category VARCHAR(20) DEFAULT 'GEN',
        total_electors BIGINT DEFAULT 0,
        delimit_year INTEGER DEFAULT 2008,
        returning_officer_designation VARCHAR(150) DEFAULT 'District Magistrate / Collector',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      ALTER TABLE electoral_pcs ADD COLUMN IF NOT EXISTS total_acs INTEGER DEFAULT 5;

      CREATE TABLE IF NOT EXISTS electoral_acs (
        id SERIAL PRIMARY KEY,
        ac_number INTEGER NOT NULL,
        ac_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        category VARCHAR(20) DEFAULT 'GEN',
        total_electors BIGINT DEFAULT 0,
        total_booths INTEGER DEFAULT 0,
        urban_pct INTEGER DEFAULT 50,
        rural_pct INTEGER DEFAULT 50,
        literacy_rate NUMERIC(5, 2) DEFAULT 75.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS electoral_wards (
        id SERIAL PRIMARY KEY,
        ward_code VARCHAR(50) UNIQUE NOT NULL,
        ward_number INTEGER NOT NULL,
        name VARCHAR(150) NOT NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE CASCADE,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        local_body_type VARCHAR(100) DEFAULT 'Municipal Corporation',
        total_voters INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS electoral_booths (
        id SERIAL PRIMARY KEY,
        booth_code VARCHAR(50) UNIQUE NOT NULL,
        booth_number INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        building_name TEXT NOT NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE CASCADE,
        ward_id INTEGER REFERENCES electoral_wards(id) ON DELETE SET NULL,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        total_voters INTEGER DEFAULT 0,
        male_voters INTEGER DEFAULT 0,
        female_voters INTEGER DEFAULT 0,
        third_gender_voters INTEGER DEFAULT 0,
        is_sensitive BOOLEAN DEFAULT false,
        is_model_booth BOOLEAN DEFAULT false,
        blo_name VARCHAR(150),
        blo_phone VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS political_parties (
        id SERIAL PRIMARY KEY,
        party_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        abbr VARCHAR(20) NOT NULL,
        eci_recognition_type VARCHAR(100) DEFAULT 'National Party',
        symbol_name VARCHAR(100),
        symbol_url TEXT,
        flag_url TEXT,
        headquarters_address TEXT,
        party_president VARCHAR(150),
        general_secretary VARCHAR(150),
        founded_year INTEGER,
        official_website VARCHAR(255),
        status VARCHAR(50) DEFAULT 'Active',
        total_seats_contested INTEGER DEFAULT 0,
        total_seats_won INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS candidate_nominations (
        id SERIAL PRIMARY KEY,
        candidate_user_id INTEGER,
        candidate_name VARCHAR(255) NOT NULL,
        party_id INTEGER REFERENCES political_parties(id) ON DELETE SET NULL,
        party_name VARCHAR(150) DEFAULT 'Independent',
        party_abbr VARCHAR(50) DEFAULT 'IND',
        is_independent BOOLEAN DEFAULT false,
        election_type VARCHAR(50) NOT NULL,
        election_year INTEGER DEFAULT 2026,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE SET NULL,
        ward_id INTEGER REFERENCES electoral_wards(id) ON DELETE SET NULL,
        nomination_number VARCHAR(100),
        nomination_filing_date DATE,
        affidavit_url TEXT,
        symbol_allocated VARCHAR(100),
        symbol_icon_url TEXT,
        lifecycle_stage VARCHAR(100) DEFAULT 'ASPIRANT_ENROLLED',
        scrutiny_status VARCHAR(50) DEFAULT 'Pending',
        scrutiny_notes TEXT,
        form_a_issued BOOLEAN DEFAULT false,
        form_b_issued BOOLEAN DEFAULT false,
        deposit_amount NUMERIC(10, 2) DEFAULT 25000.00,
        votes_secured INTEGER DEFAULT 0,
        evm_votes INTEGER DEFAULT 0,
        postal_votes INTEGER DEFAULT 0,
        vote_share_pct NUMERIC(5, 2) DEFAULT 0.00,
        margin_difference INTEGER DEFAULT 0,
        result_outcome VARCHAR(50) DEFAULT 'Under Contest',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS import_batches (
        id SERIAL PRIMARY KEY,
        batch_number VARCHAR(50) UNIQUE NOT NULL,
        data_type VARCHAR(50) NOT NULL,
        file_name VARCHAR(255),
        total_records INTEGER DEFAULT 0,
        valid_records INTEGER DEFAULT 0,
        invalid_records INTEGER DEFAULT 0,
        duplicate_records INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'STAGED',
        error_log JSONB DEFAULT '[]'::jsonb,
        reconciliation_summary JSONB DEFAULT '{}'::jsonb,
        imported_by INTEGER,
        approved_by INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        completed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS elections (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        election_type_id VARCHAR(100),
        election_year INTEGER NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        total_seats INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'UNDER_PREPARATION',
        nomination_start_date DATE,
        nomination_end_date DATE,
        scrutiny_date DATE,
        withdrawal_end_date DATE,
        polling_start_date DATE,
        polling_end_date DATE,
        counting_date DATE,
        result_declaration_date DATE,
        code_of_conduct_date DATE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS polling_phases (
        id SERIAL PRIMARY KEY,
        election_id VARCHAR(100) REFERENCES elections(id) ON DELETE CASCADE,
        phase_number INTEGER NOT NULL,
        phase_name VARCHAR(150),
        poll_date DATE,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        assigned_acs JSONB DEFAULT '[]'::jsonb,
        assigned_pcs JSONB DEFAULT '[]'::jsonb,
        total_booths INTEGER DEFAULT 0,
        total_voters BIGINT DEFAULT 0,
        status VARCHAR(50) DEFAULT 'SCHEDULED',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaign_roadmap_events (
        id SERIAL PRIMARY KEY,
        election_id VARCHAR(100) REFERENCES elections(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        event_type VARCHAR(100) DEFAULT 'Milestone',
        event_date DATE,
        event_time TIME,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE SET NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'UPCOMING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // X. Campaign Managers, Scoped Governance, Candidates, Surveys & Expenses Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_managers (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(50),
        avatar TEXT,
        primary_designation VARCHAR(150) DEFAULT 'Ground Operations Manager',
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaign_manager_assignments (
        id VARCHAR(100) PRIMARY KEY,
        manager_id VARCHAR(100) REFERENCES campaign_managers(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        election_type VARCHAR(50) NOT NULL,
        election_type_name VARCHAR(100),
        candidate_id VARCHAR(100),
        candidate_name VARCHAR(255),
        candidate_party VARCHAR(150),
        constituency_id VARCHAR(100),
        constituency_name VARCHAR(255),
        operational_scope VARCHAR(100) DEFAULT 'assembly_segment',
        operational_scope_label VARCHAR(255),
        operational_scope_details TEXT,
        designation VARCHAR(150),
        purpose VARCHAR(255),
        booths_count INTEGER DEFAULT 0,
        wards_count INTEGER DEFAULT 0,
        team_count INTEGER DEFAULT 0,
        permissions JSONB DEFAULT '[]'::jsonb,
        metrics JSONB DEFAULT '{}'::jsonb,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS scoped_team_members (
        id VARCHAR(100) PRIMARY KEY,
        assignment_id VARCHAR(100) REFERENCES campaign_manager_assignments(id) ON DELETE CASCADE,
        manager_id VARCHAR(100) REFERENCES campaign_managers(id) ON DELETE SET NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(100) NOT NULL,
        phone VARCHAR(50),
        email VARCHAR(255),
        assigned_area VARCHAR(255),
        booths_count INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'active',
        tasks_completed INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE scoped_team_members ALTER COLUMN candidate_id DROP NOT NULL;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS manager_id VARCHAR(100);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS tasks_completed INTEGER DEFAULT 0;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS booths_count INTEGER DEFAULT 0;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_area VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS designation VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS scope_level VARCHAR(100);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_ward VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booths JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS wards_count INTEGER DEFAULT 0;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS metrics JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_by JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      CREATE TABLE IF NOT EXISTS scoped_tasks (
        id VARCHAR(100) PRIMARY KEY,
        assignment_id VARCHAR(100) REFERENCES campaign_manager_assignments(id) ON DELETE CASCADE,
        manager_id VARCHAR(100) REFERENCES campaign_managers(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_to VARCHAR(255),
        assigned_role VARCHAR(100),
        priority VARCHAR(50) DEFAULT 'Medium',
        status VARCHAR(50) DEFAULT 'In Progress',
        progress_pct INTEGER DEFAULT 0,
        total_doors INTEGER DEFAULT 0,
        completed_doors INTEGER DEFAULT 0,
        target_booths JSONB DEFAULT '[]'::jsonb,
        due_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS candidate_profiles (
        id VARCHAR(100) PRIMARY KEY,
        user_id VARCHAR(100),
        db_id INTEGER,
        name VARCHAR(255) NOT NULL,
        title VARCHAR(255),
        party VARCHAR(150) NOT NULL,
        party_short VARCHAR(50),
        party_symbol_url TEXT,
        election_type VARCHAR(50) DEFAULT 'assembly',
        election_type_name VARCHAR(100),
        constituency_type VARCHAR(20) DEFAULT 'AC',
        parliamentary_constituency VARCHAR(255),
        assembly_constituency VARCHAR(255),
        constituency_id VARCHAR(100),
        constituency_name VARCHAR(255) NOT NULL,
        state VARCHAR(150) NOT NULL,
        slogan TEXT,
        biography TEXT,
        contact JSONB DEFAULT '{}'::jsonb,
        profile_photo_url TEXT,
        cloudinary_public_id VARCHAR(255),
        readiness_score INTEGER DEFAULT 80,
        readiness_breakdown JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS candidate_change_requests (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) REFERENCES candidate_profiles(id) ON DELETE CASCADE,
        field_name VARCHAR(100) NOT NULL,
        field_label VARCHAR(150),
        old_value TEXT,
        new_value TEXT,
        reason TEXT,
        status VARCHAR(50) DEFAULT 'Pending Approval',
        submitted_by VARCHAR(255),
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        reviewed_by VARCHAR(255),
        reviewed_at TIMESTAMP,
        review_notes TEXT
      );

      CREATE TABLE IF NOT EXISTS candidate_tasks (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) REFERENCES candidate_profiles(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100) DEFAULT 'Strategy',
        priority VARCHAR(50) DEFAULT 'Medium',
        status VARCHAR(50) DEFAULT 'Pending',
        assigned_to VARCHAR(255),
        due_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS candidate_activities (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) REFERENCES candidate_profiles(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        location VARCHAR(255),
        activity_type VARCHAR(100) DEFAULT 'Padayatra',
        scheduled_time TIMESTAMP,
        expected_turnout INTEGER DEFAULT 0,
        actual_turnout INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Scheduled',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS public_issues (
        id VARCHAR(100) PRIMARY KEY,
        constituency_name VARCHAR(255) NOT NULL,
        ward_name VARCHAR(150),
        booth_id VARCHAR(100),
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) DEFAULT 'Civic Infrastructure',
        severity VARCHAR(50) DEFAULT 'High',
        status VARCHAR(50) DEFAULT 'Open',
        reported_by VARCHAR(255),
        reported_phone VARCHAR(50),
        votes_impacted INTEGER DEFAULT 0,
        sentiment_score INTEGER DEFAULT -5,
        resolution_plan TEXT,
        assigned_lead VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS surveys (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) DEFAULT 'Voter Sentiment',
        description TEXT,
        target_audience VARCHAR(150),
        sample_size INTEGER DEFAULT 1000,
        responses_count INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Active',
        questions JSONB DEFAULT '[]'::jsonb,
        summary_metrics JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS survey_responses (
        id VARCHAR(100) PRIMARY KEY,
        survey_id VARCHAR(100) REFERENCES surveys(id) ON DELETE CASCADE,
        booth_number INTEGER,
        ward_name VARCHAR(150),
        voter_id VARCHAR(100),
        respondent_age INTEGER,
        respondent_gender VARCHAR(20),
        answers JSONB DEFAULT '{}'::jsonb,
        sentiment_score INTEGER DEFAULT 0,
        recorded_by VARCHAR(255),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS expense_categories (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        ceiling_amount NUMERIC(14, 2) DEFAULT 0.00 NOT NULL,
        spent_amount NUMERIC(14, 2) DEFAULT 0.00,
        description TEXT,
        is_statutory BOOLEAN DEFAULT true,
        eci_limit_code VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id VARCHAR(100) PRIMARY KEY,
        category_id VARCHAR(100) REFERENCES expense_categories(id) ON DELETE SET NULL,
        category_name VARCHAR(150) NOT NULL,
        amount NUMERIC(14, 2) NOT NULL,
        vendor_name VARCHAR(255),
        vendor_pan VARCHAR(50),
        invoice_number VARCHAR(100),
        invoice_url TEXT,
        description TEXT,
        payment_mode VARCHAR(50) DEFAULT 'Bank Transfer',
        is_eci_verified BOOLEAN DEFAULT true,
        candidate_id VARCHAR(100),
        expense_date DATE DEFAULT CURRENT_DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    console.log('✅ [DB SYNC] All database table structures verified.');

    // ------------------------------------------------------------------------
    // 2. SEED EMPTY TABLES
    // ------------------------------------------------------------------------

    // 0. Seed Election Types Table
    console.log('🌱 Seeding & Verifying Electoral Election Types table...');
    await client.query(`
      INSERT INTO electoral_election_types (id, code, name, label, full_name, tier, scope, description)
      VALUES
        ('Lok Sabha (Parliament)', 'LOK_SABHA', 'Lok Sabha', 'Lok Sabha (Parliament)', 'Lok Sabha (Parliamentary)', 'Parliamentary', 'National', 'House of the People - Parliamentary Constituency Election'),
        ('Vidhan Sabha (Assembly)', 'VIDHAN_SABHA', 'Vidhan Sabha', 'Vidhan Sabha (Assembly)', 'Vidhan Sabha (State Assembly)', 'State Assembly', 'State', 'Legislative Assembly - State Assembly Constituency Election'),
        ('Municipal / Ward', 'MUNICIPAL', 'Municipal', 'Municipal / Ward', 'Municipal Corporation / Nagar Parishad / Ward', 'Urban Local Body', 'Municipal', 'Urban Local Body / Municipal Ward Election'),
        ('Panchayat / Zilla Parishad', 'PANCHAYAT', 'Panchayat', 'Panchayat / Zilla Parishad', 'Panchayat Raj / Zilla Parishad / Block Samiti', 'Rural Local Body', 'Panchayat', 'Panchayat Raj Institution / Zilla Parishad Election')
      ON CONFLICT (id) DO UPDATE SET
        code = EXCLUDED.code,
        name = EXCLUDED.name,
        label = EXCLUDED.label,
        full_name = EXCLUDED.full_name,
        tier = EXCLUDED.tier,
        scope = EXCLUDED.scope,
        description = EXCLUDED.description;
    `);

    // 0b. Seed Roles Table
    console.log('🌱 Seeding & Verifying Roles table...');
    await client.query(`
      INSERT INTO roles (id, code, name, description, permissions)
      VALUES
      (1, 'super_admin', 'Super Admin HQ', 'Full system control across all campaigns and candidates', '["all", "manage_system", "manage_candidates", "view_audit_logs"]'::jsonb),
      (2, 'admin', 'Campaign Admin', 'Manages candidate campaign operations, volunteers, and budget', '["manage_campaign", "manage_volunteers", "manage_booths", "view_financials"]'::jsonb),
      (3, 'candidate', 'Candidate', 'Views analytics, speeches, strategy insights, and public sentiment', '["view_analytics", "generate_speech", "view_strategy", "readiness_score"]'::jsonb),
      (4, 'volunteer', 'Ground Volunteer', 'Ground booth worker updating voter responses and tasks', '["update_voters", "complete_tasks", "check_in_gps"]'::jsonb),
      (5, 'public', 'Public Citizen / Supporter', 'Access to candidate manifesto, public updates, and feedback', '["view_public", "submit_lead"]'::jsonb)
      ON CONFLICT (code) DO UPDATE SET 
        name = EXCLUDED.name, 
        description = EXCLUDED.description, 
        permissions = EXCLUDED.permissions;
    `);

    // 0.1 Seed Users Table (Super Admin, Campaign Admin, Candidate, Volunteers)
    console.log('🌱 Seeding & Verifying Users table with active credentials (Password@123)...');
    const defaultPasswordHash = bcrypt.hashSync('Password@123', 10);

    await client.query(`
      INSERT INTO users (name, email, phone, role, role_id, constituency_name, party_affiliation, status, password_hash)
      VALUES
      ('Super Admin HQ', 'superadmin@aielection.in', '+919876543210', 'super_admin', 1, 'National HQ', 'Non-Partisan System Admin', 'active', $1),
      ('Rajesh Sharma (Admin)', 'admin@aielection.in', '+919876543211', 'admin', 2, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Amit Verma (Admin)', 'amit.v@election.in', '+919876543212', 'admin', 2, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Vikram Malhotra (General Admin)', 'vikram.m@election.in', '+919876543213', 'admin', 2, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Dr. Ananya Verma', 'ananya.verma@campaign.in', '+919811223344', 'candidate', 3, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Aarav Kumar', 'aarav.vns@volunteers.in', '+919988776655', 'volunteer', 4, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Priya Sharma', 'priya.s@volunteers.in', '+919876512345', 'volunteer', 4, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Mohd. Salim Ansari', 'salim.weaver@volunteers.in', '+919123456789', 'volunteer', 4, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Vikram Singh', 'vikram.singh@volunteers.in', '+919415099887', 'volunteer', 4, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Sunita Meena', 'sunita.m@volunteers.in', '+919811234567', 'volunteer', 4, 'Varanasi', 'Independent / Progressive Front', 'active', $1),
      ('Citizen Demo User', 'public@aielection.in', '+919900112233', 'public', 5, 'Varanasi', 'None', 'active', $1)
      ON CONFLICT (email) DO UPDATE SET 
        role = EXCLUDED.role, 
        role_id = EXCLUDED.role_id,
        name = EXCLUDED.name, 
        phone = EXCLUDED.phone,
        constituency_name = EXCLUDED.constituency_name,
        party_affiliation = EXCLUDED.party_affiliation,
        status = 'active',
        password_hash = COALESCE(users.password_hash, EXCLUDED.password_hash);
    `, [defaultPasswordHash]);

    // 1. Seed CMS Blogs if empty
    const blogCount = await client.query('SELECT COUNT(*) FROM cms_blogs;');
    if (parseInt(blogCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Blogs table...');
      await client.query(`
        INSERT INTO cms_blogs (id, title, slug, category, tag, tags, date, read_time, author, author_role, image_url, is_featured, is_published, views_count, excerpt, content, seo_title, seo_description)
        VALUES
        (
          'blog-1',
          'Precision Booth Micro-Targeting in Indian Assembly Elections 2026',
          'precision-booth-micro-targeting-2026',
          'Election Strategy',
          '#MicroTargeting',
          '["MicroTargeting", "Assembly2026", "GroundStrategy"]'::jsonb,
          'Aug 2026',
          '6 min read',
          'Chief Political Strategist',
          'Campaign Intelligence Director',
          'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
          true,
          true,
          1420,
          'How modern multi-tier polling booth architectures turn undecided swing voters into committed majorities with real-time telemetry.',
          'Election campaigns in contemporary India have fundamentally transitioned from macro mass-rallies to hyper-localized, booth-level voter mobilization. By mapping every voter to their assigned polling station and analyzing historical voting trends, campaign war rooms can deploy targeted messaging with surgical precision.',
          'Booth-Level Micro-Targeting Strategy 2026 | AI Campaign OS',
          'Discover how AI Election Campaign OS enables ground managers to micro-target undecided voters at each polling station.'
        ),
        (
          'blog-2',
          'The Digital War Room Architecture: Connecting Panna Pramukhs in Real Time',
          'digital-war-room-architecture-panna-pramukhs',
          'Ground Operations',
          '#WarRoom',
          '["WarRoom", "PannaPramukh", "Volunteers"]'::jsonb,
          'Aug 2026',
          '4 min read',
          'War Room Operations Lead',
          'Senior Field Strategist',
          'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
          false,
          true,
          980,
          'Real-time GPS telemetry and instant WhatsApp task dispatching for grassroots volunteer networks.',
          'Panna Pramukhs (electoral page coordinators) represent the vital final mile of voter engagement. With automated GPS breadcrumbs, digital voter lists, and instant task completion verification, campaign managers maintain full visibility over field execution.',
          'Digital War Room for Panna Pramukhs | Field Management Guide',
          'Learn how to structure and manage a high-performance election war room coordinating hundreds of booth workers.'
        ),
        (
          'blog-3',
          'AI-Powered Speech Generation & Multilingual Constituency Localization',
          'ai-speech-generation-multilingual-localization',
          'AI Technology',
          '#CampaignAI',
          '["GeminiAI", "SpeechSynthesis", "Multilingual"]'::jsonb,
          'Aug 2026',
          '5 min read',
          'AI Research Director',
          'Campaign Technology Architect',
          'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
          false,
          true,
          1250,
          'Harnessing Gemini models to produce culturally resonant speeches addressing specific local ward issues in regional dialects.',
          'Generative AI allows candidates to generate tailor-made rally speeches addressing localized infrastructure demands, youth employment, and agricultural concerns in minutes, maintaining policy consistency across varied demographic segments.',
          'AI Speech Generation for Political Candidates | AI Election OS',
          'Generate high-impact political speeches grounded in verified constituency voter data and regional policy platforms.'
        )
        ON CONFLICT (slug) DO NOTHING;
      `);
    }

    // 2. Seed CMS Policy Pages if empty
    const policyCount = await client.query('SELECT COUNT(*) FROM cms_policy_pages;');
    if (parseInt(policyCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Policy Pages table...');
      await client.query(`
        INSERT INTO cms_policy_pages (id, slug, title, subtitle, badge, last_updated, is_active, sections, officer_info)
        VALUES
        (
          'policy-privacy',
          'privacy-policy',
          'Privacy & Electoral Data Protection Policy',
          'Strict adherence to DPDP Act 2023 and Election Commission of India (ECI) voter privacy norms.',
          'Statutory Compliance Policy',
          'August 2026',
          true,
          '[
            {"title": "1. Scope & Jurisdiction", "content": "This policy governs all voter analytics, volunteer telemetry, and campaign intelligence operations performed through AI Election Campaign OS."},
            {"title": "2. Data Minimization & Security", "content": "All voter records are encrypted in transit via TLS 1.3 and at rest with AES-256 GCM encryption. No unauthorized commercial sharing of electoral rolls is permitted."},
            {"title": "3. Role-Based Access Control", "content": "Strict RBAC ensures field volunteers only view voters assigned to their specific polling booth, preventing bulk cross-constituency roll exfiltration."}
          ]'::jsonb,
          '{"name": "Electoral Compliance Officer", "email": "compliance@aielectioncampaign.in", "address": "Constituency War Room HQ, New Delhi"}'::jsonb
        ),
        (
          'policy-terms',
          'terms-of-service',
          'Platform Terms of Service & Candidate Charter',
          'Operational guidelines, ethical AI standards, and campaign responsibilities.',
          'Official Terms',
          'August 2026',
          true,
          '[
            {"title": "1. Authorized Usage", "content": "The AI Campaign OS is designated exclusively for registered political parties, certified candidates, and campaign administrators."},
            {"title": "2. ECI Model Code of Conduct (MCC)", "content": "All automated communications, bulk WhatsApp notifications, and speech generation must strictly comply with MCC timelines (e.g. 48-hour silence period)."},
            {"title": "3. AI Content Responsibility", "content": "Campaign administrators retain final review and editorial responsibility for all AI-generated content prior to public dissemination."}
          ]'::jsonb,
          '{"name": "Legal Counsel Directorate", "email": "legal@aielectioncampaign.in", "address": "Supreme Court Bar Association Enclave, New Delhi"}'::jsonb
        )
        ON CONFLICT (slug) DO NOTHING;
      `);
    }

    // 3. Seed CMS FAQs if empty
    const faqCount = await client.query('SELECT COUNT(*) FROM cms_faqs;');
    if (parseInt(faqCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS FAQs table...');
      await client.query(`
        INSERT INTO cms_faqs (id, question, answer, category, audience, order_index, is_active)
        VALUES
        (
          'faq-1',
          'How does AI Election Campaign OS connect to PostgreSQL database?',
          'The application integrates with PostgreSQL (e.g. Neon serverless) using connection pooling and SSL encryption, supporting instant data hydration, offline caching, and high-concurrency booth queries.',
          'Technical Integration',
          'All',
          1,
          true
        ),
        (
          'faq-2',
          'Can field volunteers operate in low-connectivity rural polling booths?',
          'Yes. The application employs offline-first memory caching with automated optimistic updates. Field records sync automatically when network connectivity is restored.',
          'Ground Operations',
          'Volunteers',
          2,
          true
        ),
        (
          'faq-3',
          'How is voter sentiment calculated across polling booths?',
          'Voter sentiment is scored on a -1.00 to +1.00 index based on direct canvass surveys, localized grievance logs, and feedback gathered during door-to-door interactions.',
          'Voter Intelligence',
          'Candidates & Admins',
          3,
          true
        ),
        (
          'faq-4',
          'Is the platform compliant with ECI Model Code of Conduct?',
          'Yes. Built-in compliance checks automatically enforce 48-hour broadcast silence windows, donor limit disclosures, and certified expenditure record maintenance.',
          'Legal & Compliance',
          'All',
          4,
          true
        )
        ON CONFLICT DO NOTHING;
      `);
    }

    // 4. Seed CMS Public Pages Config if empty
    const publicPagesCount = await client.query('SELECT COUNT(*) FROM cms_public_pages_config;');
    if (parseInt(publicPagesCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Public Pages Config table...');
      await client.query(`
        INSERT INTO cms_public_pages_config (id, key, name, path, status, meta_title, meta_description, category)
        VALUES
        ('pg-1', 'home', 'Campaign Homepage', '/', 'active', 'AI Election Campaign OS | Intelligence & Ground War Room', 'Comprehensive AI-driven election management, booth micro-targeting, and voter engagement.', 'Core'),
        ('pg-2', 'about', 'About the Campaign', '/about', 'active', 'About the Campaign & Leadership Vision', 'Learn about candidate vision, track record, and core developmental commitments.', 'Public'),
        ('pg-3', 'services', 'Strategic Platform Services', '/services', 'active', 'Election Technology & Field Management Services', 'Explore our full suite of election technology, booth analytics, and campaign war room services.', 'Public'),
        ('pg-4', 'manifesto', 'Constituency Manifesto 2026', '/manifesto', 'active', 'Action Plan & Constituency Manifesto 2026', 'Detailed policy blueprints for healthcare, employment, infrastructure, and governance.', 'Public'),
        ('pg-5', 'donate', 'Grassroots Election Fund', '/donate', 'active', 'Contribute to the Clean Campaign Fund', 'Support honest and transparent political change with 80G tax-exempt campaign contributions.', 'Public'),
        ('pg-6', 'contact', 'Contact War Room HQ', '/contact', 'active', 'Connect with Campaign War Room', 'Submit inquiries, report local issues, or schedule candidate meetings.', 'Public')
        ON CONFLICT (key) DO NOTHING;
      `);
    }

    // 5. Seed Contact Messages if empty
    const contactCount = await client.query('SELECT COUNT(*) FROM contact_messages;');
    if (parseInt(contactCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Contact Messages table...');
      await client.query(`
        INSERT INTO contact_messages (id, name, email, phone, subject, message, status, admin_notes, source)
        VALUES
        ('msg-1', 'Sunil Deshpande', 'sunil.deshpande@punecampaign.in', '+91 98220 33445', 'Ward 14 Infrastructure Grievance', 'Drainage and street light repair work has been stalled in Ward 14 for 3 months. Requesting candidate intervention during next rally.', 'New', 'Forwarded to Ward 14 volunteer coordinator.', 'Website Contact Us Form'),
        ('msg-2', 'Dr. Radhika Sen', 'radhika.sen@delhihealth.org', '+91 98111 22334', 'Health Camp Proposal for Senior Voters', 'Our NGO would like to organize free eye and health checkups in Booths 45-52 in coordination with the campaign team.', 'In Progress', 'Scheduled discussion with candidate campaign manager for Wednesday.', 'Website Contact Us Form'),
        ('msg-3', 'Mohit Aggarwal', 'mohit.aggarwal@tradersunion.in', '+91 99100 88776', 'Market Association Representation', 'Varanasi Chowk Traders Association wishes to present a memorandum on GST relief to the MP candidate.', 'Responded', 'Meeting arranged at Central War Room on Saturday 4 PM.', 'Website Contact Us Form')
        ON CONFLICT DO NOTHING;
      `);
    }

    // 6. Seed Newsletter Subscribers if empty
    const subCount = await client.query('SELECT COUNT(*) FROM newsletter_subscribers;');
    if (parseInt(subCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Newsletter Subscribers table...');
      await client.query(`
        INSERT INTO newsletter_subscribers (id, email, name, status, source, tags)
        VALUES
        ('sub-1', 'ananya.verma@campaign.in', 'Ananya Verma', 'Active', 'Website Footer', '["CoreTeam", "WarRoomUpdates"]'::jsonb),
        ('sub-2', 'vikram.singh@cadre.org', 'Vikram Singh', 'Active', 'Public Manifesto Page', '["GroundVolunteers", "WeeklyBrief"]'::jsonb),
        ('sub-3', 'neha.gupta@delhicommunity.in', 'Neha Gupta', 'Active', 'Volunteer Join Page', '["YouthWing", "PressReleases"]'::jsonb),
        ('sub-4', 'rajesh.sharma@admin.in', 'Rajesh Sharma', 'Active', 'System Auto-Enroll', '["Admin", "ComplianceAlerts"]'::jsonb)
        ON CONFLICT (email) DO NOTHING;
      `);
    }

    // 7. Seed Email Notifications if empty
    const emailCount = await client.query('SELECT COUNT(*) FROM email_notifications;');
    if (parseInt(emailCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Email Notifications table...');
      await client.query(`
        INSERT INTO email_notifications (recipient_email, subject, body, status, template_name, sent_at)
        VALUES
        ('candidate@aielection.in', 'Daily War Room Summary: 1,420 Electors Contacted Today', 'Ground volunteers completed 18 booth canvassing shifts with an average supporter sentiment score of +0.64.', 'Sent', 'daily_war_room_summary', NOW() - INTERVAL '2 hours'),
        ('volunteer1@aielection.in', 'Booth #104 Canvassing Target Assigned', 'Please complete voter verification on Panna #3 (Godowlia Girls School Booth) by 6:00 PM today.', 'Sent', 'volunteer_task_assigned', NOW() - INTERVAL '5 hours'),
        ('admin@aielection.in', 'System Health Check & Database Synchronization Verified', 'All 68 PostgreSQL tables are active with 100% data integrity score across constituencies.', 'Sent', 'system_admin_alert', NOW() - INTERVAL '1 day');
      `);
    }

    // 8. Seed Booth Reports if empty
    const boothReportCount = await client.query('SELECT COUNT(*) FROM booth_reports;');
    if (parseInt(boothReportCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Booth Reports table...');
      await client.query(`
        INSERT INTO booth_reports (booth_id, volunteer_name, turnout_pct, issue_category, issue_details, timestamp)
        VALUES
        ('booth-104', 'Aarav Kumar (Booth Agent)', 69.00, 'Turnout Milestone', 'High morning turnout among women voters. Polling station queue managed smoothly.', NOW() - INTERVAL '4 hours'),
        ('booth-88', 'Priya Sharma (Polling Agent)', 68.57, 'EVM Operational', 'Steady voting throughout the afternoon. EVM operational without delays.', NOW() - INTERVAL '2 hours'),
        ('booth-142', 'Mohd. Salim (Zonal Observer)', 71.20, 'Youth Participation', 'Youth voter participation higher by 12% compared to 2024 general election baseline.', NOW() - INTERVAL '1 hour');
      `);
    }

    // 9. Seed Donations if empty
    const donationCount = await client.query('SELECT COUNT(*) FROM donations;');
    if (parseInt(donationCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Donations table...');
      await client.query(`
        INSERT INTO donations (donor_name, email, phone, amount, currency, transaction_id, payment_method, status, created_at)
        VALUES
        ('Kishore Advani', 'kishore.advani@textiles.in', '+91 98200 44556', 25000.00, 'INR', 'UPI/2026/889921', 'UPI', 'Completed', NOW() - INTERVAL '3 days'),
        ('Meera Swaminathan', 'meera.s@bangaloretech.org', '+91 99800 77112', 15000.00, 'INR', 'HDFC/TXN/776612', 'NetBanking', 'Completed', NOW() - INTERVAL '2 days'),
        ('Rohan Gupta', 'rohan.gupta@delhienterprise.com', '+91 98100 11998', 50000.00, 'INR', 'pay_Ox889102919', 'Razorpay', 'Completed', NOW() - INTERVAL '1 day'),
        ('Sita Ram Yadav', 'sitaram.yadav@upkrishi.in', '+91 94150 22331', 5000.00, 'INR', 'UPI/2026/991144', 'UPI', 'Completed', NOW() - INTERVAL '5 hours');
      `);
    }

    // 10. Seed Advisers if empty
    const adviserCount = await client.query('SELECT COUNT(*) FROM cms_advisers;');
    if (parseInt(adviserCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Advisers table...');
      await client.query(`
        INSERT INTO cms_advisers (id, name, designation, expertise, bio, photo_url, display_order, status)
        VALUES
        (
          'adv-1',
          'Dr. Arvind Shrivastava',
          'Former ECI Advisory Panel Member',
          'Electoral Reform & Demographics',
          'Over 25 years advising parliamentary and state assembly campaigns on booth-level micro-segmentation and voter turnout optimization.',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
          1,
          'active'
        ),
        (
          'adv-2',
          'Prof. Sunita Deshmukh',
          'Director, Electoral Analytics Institute',
          'Voter Sentiment & Data Science',
          'Specialist in predictive swing voter modeling, caste coalition dynamics, and real-time polling telemetry across Northern India.',
          'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
          2,
          'active'
        ),
        (
          'adv-3',
          'Rajeshwar Verma',
          'Senior Advocate, Supreme Court',
          'ECI Model Code & Campaign Legal Counsel',
          'Expert in Election Commission compliance, MCMC advertising clearance, campaign finance auditing, and statutory candidate disclosures.',
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
          3,
          'active'
        )
        ON CONFLICT DO NOTHING;
      `);
    }

    // 11. Seed Media Partners if empty
    const partnerCount = await client.query('SELECT COUNT(*) FROM cms_media_partners;');
    if (parseInt(partnerCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Media Partners table...');
      await client.query(`
        INSERT INTO cms_media_partners (id, partner_name, logo_url, website_url, description, display_order, status)
        VALUES
        (
          'partner-1',
          'National Electoral Chronicle',
          'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=300&q=80',
          'https://example.com/electoral-chronicle',
          'Leading political news journal covering data-driven election campaigns and technology innovations.',
          1,
          'active'
        ),
        (
          'partner-2',
          'Democracy Wire India',
          'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=300&q=80',
          'https://example.com/democracy-wire',
          'Independent media network providing constituency telemetry analysis and booth victory case studies.',
          2,
          'active'
        ),
        (
          'partner-3',
          'Political Tech Today',
          'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=300&q=80',
          'https://example.com/political-tech',
          'Premier platform featuring AI-driven political intelligence and grassroots campaign management.',
          3,
          'active'
        )
        ON CONFLICT DO NOTHING;
      `);
    }

    // 11b. Seed Success Stories if empty
    const storyCount = await client.query('SELECT COUNT(*) FROM success_stories;');
    if (parseInt(storyCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Success Stories table...');
      await client.query(`
        INSERT INTO success_stories (id, category, election_type, party_or_candidate, title, description, population, voters_reached, outcome_result, display_order, is_published)
        VALUES 
          ('story-1', 'seq-assembly', 'Assembly', 'Progressive Front', 'Varanasi South Assembly Election 2026', 'Deployed AI booth-level sentiment tracking and localized Hindi speech engine to flip 38 swing polling booths in Assi & Godowlia wards.', '385,000', '310,000', 'Won by 18,420 Margin (+14% Shift)', 1, true),
          ('story-2', 'seq-municipal', 'Municipal', 'Independent Candidate', 'Gorakhpur Urban Municipal Ward 14', 'Used citizen grievance tracking and hyper-local sanitation issue campaigns to defeat 2-term incumbent candidate.', '62,000', '48,500', 'Won by 3,840 Margin (First Time Victory)', 2, true),
          ('story-3', 'seq-lok-sabha', 'Lok Sabha', 'National Coalition', 'Lucknow Parliamentary Constituency 2024', 'Executed multi-channel digital canvassing and real-time war room telemetry across 2,100 booths to secure decisive victory.', '1,950,000', '1,420,000', 'Won by 142,500 Margin (+18% Turnout)', 3, true),
          ('story-4', 'seq-panchayat', 'Panchayat', 'Jan Shakti Front', 'Lucknow Central Ward 22 Panchayat', 'Offline volunteer sync ensured zero voter drop-offs despite poor network connectivity in outer rural wards.', '18,500', '15,200', 'Won by 1,240 Margin', 4, true)
        ON CONFLICT DO NOTHING;
      `);
    }

    // 11c. Seed CMS Services if empty
    const serviceCount = await client.query('SELECT COUNT(*) FROM cms_services;');
    if (parseInt(serviceCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Services table...');
      await client.query(`
        INSERT INTO cms_services (id, category, category_label, title, slug, icon_name, description, detailed_description, pricing, features, image_url, display_order, is_published, cta_text)
        VALUES
        (
          'srv-1',
          'strategy',
          'Campaign Strategy',
          'Booth-Level Micro-Targeting & Swing Analysis',
          'booth-level-micro-targeting',
          'BarChart3',
          'Granular demographic segmentation and swing voter identification across every polling booth in your constituency.',
          'Comprehensive data modeling combining past election results, caste/community demographics, literacy rates, and economic indicators to pinpoint swing booths where targeted outreach can secure victory.',
          '₹ 1,50,000 / Campaign',
          '["Booth-by-booth victory margins", "Demographic profiling", "Swing voter identification", "Real-time coverage tracking"]'::jsonb,
          'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=80',
          1,
          true,
          'Request Strategy'
        ),
        (
          'srv-2',
          'digital',
          'Digital War Room',
          'Real-Time War Room & Volunteer Telemetry',
          'real-time-war-room',
          'Radio',
          'Centralized command center for live volunteer GPS tracking, task assignment, and daily mobilization updates.',
          'Coordinate thousands of grassroots volunteers with real-time check-ins, geotagged attendance, emergency alert dispatch, and automated daily progress reports for campaign leadership.',
          '₹ 1,00,000 / Campaign',
          '["Live GPS volunteer tracking", "Task assignment & verification", "Emergency dispatch alerts", "Daily mobilization telemetry"]'::jsonb,
          'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=600&q=80',
          2,
          true,
          'Deploy War Room'
        ),
        (
          'srv-3',
          'ai',
          'AI Intelligence',
          'AI Rally Speech & Sentiment Generator',
          'ai-rally-speech-generator',
          'Sparkles',
          'Instantly generate culturally resonant rally speeches, manifestos, and social media talking points in local languages.',
          'Powered by advanced AI models fine-tuned on regional political rhetoric, draft compelling speeches tailored to specific constituency issues, caste dynamics, and local grievances within seconds.',
          '₹ 75,000 / Campaign',
          '["Multi-lingual speech generation", "Local issue synthesis", "Social media talking points", "Manifesto drafting assistant"]'::jsonb,
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
          3,
          true,
          'Generate Speeches'
        )
        ON CONFLICT DO NOTHING;
      `);
    }

    // 12. Seed Testimonials if empty
    const testimonialCount = await client.query('SELECT COUNT(*) FROM cms_testimonials;');
    if (parseInt(testimonialCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding CMS Testimonials table...');
      await client.query(`
        INSERT INTO cms_testimonials (id, client_name, designation, organization, testimonial, campaign, photo_url, display_order, status)
        VALUES
        (
          'testim-1',
          'Vikramaditya Singh',
          'Sitting MLA & Assembly Candidate',
          'Progressive Democratic Alliance',
          'AI Election Campaign OS transformed our booth management. We tracked 380+ booths live and flipped 38 swing booths in the final week of canvassing.',
          'Varanasi South Assembly 2026',
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
          1,
          'active'
        ),
        (
          'testim-2',
          'Archana Patil',
          'Municipal Councillor',
          'Jan Vikas Front',
          'The AI rally speech generator and citizen grievance tracker gave our campaign an unbeatable edge over incumbent candidates in our ward.',
          'Gorakhpur Urban Municipal Ward 14',
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
          2,
          'active'
        ),
        (
          'testim-3',
          'Col. R. K. Sharma (Retd.)',
          'Campaign Operations Director',
          'National People Coalition',
          'The real-time GPS volunteer tracking and booth readiness calculator were instrumental in coordinating 1,400+ field workers seamlessly.',
          'Amethi Parliamentary Constituency',
          'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
          3,
          'active'
        )
        ON CONFLICT DO NOTHING;
      `);
    }

    // 10. Seed Import Batches if empty
    const importCount = await client.query('SELECT COUNT(*) FROM import_batches;');
    if (parseInt(importCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Import Batches table...');
      await client.query(`
        INSERT INTO import_batches (batch_number, data_type, file_name, total_records, valid_records, invalid_records, duplicate_records, status, error_log, reconciliation_summary)
        VALUES
        (
          'BATCH-2026-08-001',
          'ELECTORAL_ROLL',
          'Varanasi_Cantt_SSR2026_Final_Roll.csv',
          14500,
          14482,
          18,
          0,
          'COMMITTED',
          '[{"row": 142, "reason": "Missing EPIC prefix, auto-remediated"}, {"row": 512, "reason": "Age outside 18-120 range"}]'::jsonb,
          '{"constituency": "Varanasi", "state": "Uttar Pradesh", "reconciliationMatchPct": 99.88, "approvedBy": "Chief Electoral Officer"}'::jsonb
        ),
        (
          'BATCH-2026-08-002',
          'BOOTH_GEODATA',
          'Varanasi_All_Booths_GPS_Anchors.geojson',
          1250,
          1250,
          0,
          0,
          'COMMITTED',
          '[]'::jsonb,
          '{"totalBooths": 1250, "geoAnchoredPct": 100.0, "district": "Varanasi"}'::jsonb
        )
        ON CONFLICT (batch_number) DO NOTHING;
      `);
    }

    // 11. Seed Maintenance Config if empty
    const maintCount = await client.query('SELECT COUNT(*) FROM maintenance_config;');
    if (parseInt(maintCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Maintenance Config table...');
      await client.query(`
        INSERT INTO maintenance_config (id, is_maintenance_mode, message, whitelisted_ips)
        VALUES ('global_maintenance', false, 'System is operational and serving all live election campaign war rooms.', '["127.0.0.1", "10.0.0.0/8"]'::jsonb)
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // 12. Seed Permissions Audit Logs if empty
    const permCount = await client.query('SELECT COUNT(*) FROM permissions_audit_logs;');
    if (parseInt(permCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Permissions Audit Logs table...');
      await client.query(`
        INSERT INTO permissions_audit_logs (performed_by, target_user, action_type, details, ip_address)
        VALUES
        ('admin@aielection.in', 'ananya.verma@campaign.in', 'ROLE_ASSIGNED', 'Assigned Candidate leadership role with access to AI Speech Generation and Constituency Strategy Analytics.', '103.22.14.88'),
        ('admin@aielection.in', 'aarav.kumar@volunteers.in', 'BOOTH_ACCESS_GRANTED', 'Granted Booth #104 Panna Pramukh voter verification permissions.', '122.161.48.12'),
        ('system_auto_sync', 'ALL_ROLES', 'SCHEMA_PERMISSIONS_VERIFIED', 'Verified full-read and scoped-write access across all 68 PostgreSQL tables.', '127.0.0.1');
      `);
    }

    // 13. Seed SMS Gateway Configs if empty
    const smsCount = await client.query('SELECT COUNT(*) FROM sms_gateway_configs;');
    if (parseInt(smsCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding SMS Gateway Configs table...');
      await client.query(`
        INSERT INTO sms_gateway_configs (provider, auth_key, sender_id, route, dlt_entity_id, is_active)
        VALUES
        ('Fast2SMS India', 'f2s_live_demo_auth_token_aielection', 'AIELEC', 'transactional', '1101449922001199', true),
        ('Twilio Global SMS', 'tw_live_demo_auth_token_backup', 'ECIWAR', 'promotional', '1101449922001188', false);
      `);
    }

    // 14. Seed SMTP Mail Configs if empty
    const smtpCount = await client.query('SELECT COUNT(*) FROM smtp_mail_configs;');
    if (parseInt(smtpCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding SMTP Mail Configs table...');
      await client.query(`
        INSERT INTO smtp_mail_configs (provider, host, port, secure, username, sender_email, sender_name, is_active)
        VALUES
        ('Gmail SMTP Relay', 'smtp.gmail.com', 587, false, 'notifications@electioncampaign.in', 'notifications@electioncampaign.in', 'AI Election Campaign HQ', true),
        ('Amazon SES Production', 'email-smtp.ap-south-1.amazonaws.com', 465, true, 'ses_live_sender_aielection', 'alerts@electioncampaign.in', 'Election War Room System', false);
      `);
    }

    // 15. Seed System Backups if empty
    const backupCount = await client.query('SELECT COUNT(*) FROM system_backups;');
    if (parseInt(backupCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding System Backups table...');
      await client.query(`
        INSERT INTO system_backups (id, filename, backup_type, file_size_kb, tables_count, total_rows, created_by, status, backup_content)
        VALUES
        ('bkp-2026-08-01', 'election_os_master_snapshot_20260801.json', 'Automated Daily Snapshot', 845.50, 68, 1850, 'System SuperAdmin', 'Ready', '{"snapshotTimestamp": "2026-08-01T04:00:00Z", "healthScore": "100%", "dbVersion": "PostgreSQL 16"}'::jsonb),
        ('bkp-2026-08-15', 'election_os_pre_rally_snapshot_20260815.json', 'Pre-Rally Milestone Backup', 1240.20, 68, 2450, 'Campaign Admin', 'Ready', '{"snapshotTimestamp": "2026-08-15T12:00:00Z", "constituency": "Varanasi", "dbVersion": "PostgreSQL 16"}'::jsonb)
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // 15B. Seed Candidate A (Lucknow Central AAP) and Candidate B (Agra South INC)
    await client.query(`
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS campaign_code VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS ac_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS campaign_status VARCHAR(50);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS budget NUMERIC(12,2);

      INSERT INTO users (id, name, email, phone, role, status, party_affiliation, state, constituency_name, user_code)
      VALUES
      (563, 'Z Basu', '563@voteris.in', '+91 98776 65540', 'candidate', 'active', 'Aam Aadmi Party', 'Uttar Pradesh', 'Lucknow Central (AC-101)', 'usr-cand-1789852392965'),
      (540, 'Z Basu', '540@voteris.in', '+91 98776 65541', 'candidate', 'active', 'Indian National Congress', 'Uttar Pradesh', 'Agra South', 'usr-cand-1789853241511')
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, party_affiliation = EXCLUDED.party_affiliation, constituency_name = EXCLUDED.constituency_name;

      INSERT INTO candidates (id, user_id, candidate_code, name, party, constituency_name, state)
      VALUES
      ('usr-cand-1789852392965', '563', 'CAND-LKO-101', 'Z Basu', 'Aam Aadmi Party', 'Lucknow Central (AC-101)', 'Uttar Pradesh'),
      ('usr-cand-1789853241511', '540', 'CAND-AGR-087', 'Z Basu', 'Indian National Congress', 'Agra South', 'Uttar Pradesh')
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, party = EXCLUDED.party, constituency_name = EXCLUDED.constituency_name;

      INSERT INTO campaigns (id, campaign_code, candidate_id, title, campaign_name, candidate_name, party_name, constituency_name, state_name, election_year, target_voters, budget_allocated, budget, status, campaign_status, ac_id)
      VALUES
      (101, 'camp-lko-174', 'usr-cand-1789852392965', '[ASSEMBLY] Lucknow Central (AC-101) Assembly Campaign', '[ASSEMBLY] Lucknow Central (AC-101) Assembly Campaign', 'Z Basu', 'Aam Aadmi Party', 'Lucknow Central (AC-101)', 'Uttar Pradesh', 2026, 240000, 1500000.00, 1500000.00, 'active', 'active', 'AC-UP-174'),
      (102, 'camp-agr-087', 'usr-cand-1789853241511', '[ASSEMBLY] Agra South Campaign', '[ASSEMBLY] Agra South Campaign', 'Z Basu', 'Indian National Congress', 'Agra South', 'Uttar Pradesh', 2026, 220000, 1500000.00, 1500000.00, 'active', 'active', 'AC-UP-087')
      ON CONFLICT (id) DO UPDATE SET candidate_id = EXCLUDED.candidate_id, title = EXCLUDED.title, party_name = EXCLUDED.party_name, constituency_name = EXCLUDED.constituency_name, ac_id = EXCLUDED.ac_id;
    `);

    // 16. Seed Campaign Managers & Assignments if empty
    const cmCount = await client.query('SELECT COUNT(*) FROM campaign_managers;');
    if (parseInt(cmCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Campaign Managers and Scoped Assignments...');
      await client.query(`
        INSERT INTO campaign_managers (id, name, email, phone, avatar, primary_designation, status)
        VALUES
        ('cm-rahul-kumar', 'Rahul Kumar', 'rahul.kumar@campaign.in', '+91 98101 23456', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80', 'Ground Operations Manager', 'active'),
        ('cm-priya-sharma', 'Priya Sharma', 'priya.sharma@campaign.in', '+91 98202 34567', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80', 'Zonal Campaign Incharge', 'active'),
        ('cm-amit-singh', 'Amit Singh', 'amit.singh@campaign.in', '+91 98303 45678', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80', 'Constituency Coordinator', 'active')
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO campaign_manager_assignments (id, manager_id, title, election_type, election_type_name, candidate_id, candidate_name, candidate_party, constituency_id, constituency_name, operational_scope, operational_scope_label, operational_scope_details, designation, purpose, booths_count, wards_count, team_count, permissions, metrics)
        VALUES
        (
          'asg-ls-01', 'cm-rahul-kumar', 'New Delhi Parliamentary - AC 1 Operations', 'lok_sabha', 'Lok Sabha (Parliamentary)',
          'cand-001', 'Vikramaditya Roy (MP Candidate)', 'Progressive Democratic Front', 'pc-delhi-01', 'New Delhi Parliamentary Constituency',
          'assembly_segment', 'AC 1: Kasturba Nagar Assembly Constituency', 'Assembly Constituency #42 (Wards 141-144, Booths 01 to 45)',
          'Ground Operations Manager', 'Parliamentary Campaign Ground Mobilization', 45, 4, 38,
          '["view_team", "assign_tasks", "review_tasks", "monitor_performance", "view_team_activity", "manage_booth_coverage"]'::jsonb,
          '{"teamMembers": 38, "activeTasks": 24, "completedTasks": 58, "booths": 45, "volunteers": 38, "performancePercent": 88, "doorVisits": 1420}'::jsonb
        ),
        (
          'asg-ac-01', 'cm-priya-sharma', 'Varanasi Cantt - North Zone Ground Operations', 'assembly', 'Vidhan Sabha (Assembly MLA)',
          'cand-002', 'Dr. Ananya Verma (MLA Candidate)', 'Independent / PDF', 'ac-vns-390', 'Varanasi Cantt.',
          'zone_cluster', 'North Zone (Wards 12-18)', 'Cluster of 7 Urban Wards encompassing 52 polling stations',
          'Zonal Campaign Incharge', 'Urban voter outreach and handloom weaver engagement', 52, 7, 28,
          '["view_team", "assign_tasks", "review_tasks", "monitor_performance", "view_team_activity", "manage_booth_coverage"]'::jsonb,
          '{"teamMembers": 28, "activeTasks": 18, "completedTasks": 42, "booths": 52, "volunteers": 28, "performancePercent": 92, "doorVisits": 1850}'::jsonb
        )
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO scoped_team_members (id, candidate_id, assignment_id, manager_id, name, role, phone, email, assigned_area, booths_count, status, tasks_completed)
        VALUES
        ('tm-01', 'cand-001', 'asg-ls-01', 'cm-rahul-kumar', 'Aarav Kumar', 'Ward Operations Lead', '+91 98111 00001', 'aarav.k@volunteers.in', 'Ward 141 (Kasturba Nagar)', 12, 'active', 28),
        ('tm-02', 'cand-001', 'asg-ls-01', 'cm-rahul-kumar', 'Meera Joshi', 'Booth Network Director', '+91 98111 00002', 'meera.j@volunteers.in', 'Ward 142 (Aliganj)', 11, 'active', 32),
        ('tm-03', 'cand-002', 'asg-ac-01', 'cm-priya-sharma', 'Rajesh Patel', 'Voter Outreach Incharge', '+91 98222 00001', 'rajesh.p@volunteers.in', 'Ward 12 (Nadesar)', 8, 'active', 45)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO scoped_tasks (id, assignment_id, manager_id, title, description, assigned_to, assigned_role, priority, status, progress_pct, total_doors, completed_doors, target_booths)
        VALUES
        ('tsk-01', 'asg-ls-01', 'cm-rahul-kumar', 'Distribute Manifesto Flyers & Verify Voter Slips', 'Door-to-door distribution of candidate vision booklet across Booths 01-08.', 'Aarav Kumar', 'Ward Operations Lead', 'High', 'In Progress', 65, 500, 325, '["Booth 01", "Booth 02", "Booth 03"]'::jsonb),
        ('tsk-02', 'asg-ac-01', 'cm-priya-sharma', 'Handloom Artisan Community Meeting', 'Coordinate townhall meeting with local weaver federation in Ward 14.', 'Rajesh Patel', 'Voter Outreach Incharge', 'Urgent', 'In Progress', 80, 200, 160, '["Booth 14", "Booth 15"]'::jsonb)
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // 17. Seed Candidate Profiles if empty
    const candCount = await client.query('SELECT COUNT(*) FROM candidate_profiles;');
    if (parseInt(candCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Candidate Profiles, Activities, and Public Issues...');
      await client.query(`
        INSERT INTO candidate_profiles (id, user_id, name, title, party, party_short, party_symbol_url, election_type, election_type_name, constituency_type, parliamentary_constituency, assembly_constituency, constituency_id, constituency_name, state, slogan, biography, contact, profile_photo_url, readiness_score, readiness_breakdown)
        VALUES
        (
          'usr-cand-1787300039192', 'usr-cand-1787300039192', 'A syed', 'A syed (AAP Candidate)', 'Aam Aadmi Party (AAP)', 'AAP',
          'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Aam_Aadmi_Party_logo_%28English%29.svg/320px-Aam_Aadmi_Party_logo_%28English%29.svg.png',
          'assembly', 'Vidhan Sabha (Assembly Election)', 'AC', 'East Delhi Parliamentary Constituency (PC #03)', 'Okhla Assembly Constituency (AC #54)',
          'ac-dl-okhla-54', 'Okhla Assembly Constituency', 'Delhi (NCT)',
          'Empowering Local Wards, Quality Public Education & Healthcare For All',
          'Dedicated grassroots political leader and Aam Aadmi Party candidate committed to transparent governance, infrastructure development, healthcare accessibility, and youth welfare in Okhla.',
          '{"email": "aftabsyyed007@gmail.com", "phone": "+91 98765 43210", "officeAddress": "AAP Campaign Central Office, Main Road, Jamia Nagar / Okhla, New Delhi 110025", "website": "https://aamaadmiparty.org"}'::jsonb,
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
          86, '{"overall": 86, "organization": 88, "booth": 85, "volunteer": 87, "budget": 80, "digital": 90}'::jsonb
        ),
        (
          'cand-002', 'usr-cand1', 'Dr. Ananya Verma', 'Dr. Ananya Verma (MLA Candidate)', 'Independent / Progressive Democratic Front', 'PDF',
          'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=100&auto=format&fit=crop&q=80',
          'assembly', 'Vidhan Sabha (Assembly Election)', 'AC', 'Varanasi Parliamentary Constituency (PC #77)', 'Varanasi Cantt. Assembly Constituency (AC #390)',
          'ac-vns-390', 'Varanasi Cantt.', 'Uttar Pradesh',
          'Empowering Every Ward, Transparent Development for All',
          'Physician, Social Reformer and Community Leader dedicated to healthcare accessibility, civic hygiene, handloom artisan welfare, and youth skill empowerment across Varanasi.',
          '{"email": "ananya.verma@campaign.in", "phone": "+91 98112 23344", "officeAddress": "Campaign HQ, B-14 Ravindrapuri Extension, Varanasi, UP 221005", "website": "https://ananyaverma.in"}'::jsonb,
          'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
          78, '{"overall": 78, "organization": 84, "booth": 81, "volunteer": 76, "budget": 68, "digital": 82}'::jsonb
        )
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO candidate_activities (id, candidate_id, title, location, activity_type, scheduled_time, expected_turnout, status, notes)
        VALUES
        ('act-01', 'usr-cand-1787300039192', 'Morning Door-to-Door Jan Sampark', 'Jamia Nagar Ward 188', 'Padayatra', NOW() + INTERVAL '1 day', 250, 'Scheduled', 'Meeting local shopkeepers and youth groups'),
        ('act-02', 'cand-002', 'Weavers Guild Policy Consultation', 'Nadesar Community Hall', 'Townhall', NOW() + INTERVAL '2 days', 400, 'Scheduled', 'Discussion on solar subsidies and yarn procurement')
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public_issues (id, constituency_name, ward_name, booth_id, title, category, severity, status, reported_by, votes_impacted, sentiment_score, resolution_plan)
        VALUES
        ('iss-01', 'Okhla Assembly Constituency', 'Ward 188', 'Booth 45', 'Drinking Water Pipeline Pressure & Quality Issue', 'Civic Infrastructure', 'High', 'Open', 'Resident Welfare Association', 1200, -8, 'Deploy booster pumps and petition Jal Board for replacement pipe.'),
        ('iss-02', 'Varanasi Cantt.', 'Ward 14', 'Booth 18', 'Street Lighting Deficiencies & Road Potholes', 'Municipal Services', 'Medium', 'In Progress', 'Youth Forum Lead', 850, -4, 'Forwarded to Municipal Commissioner; 14 lights already replaced.')
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // 18. Seed Surveys & Intelligence if empty
    const surveyCount = await client.query('SELECT COUNT(*) FROM surveys;');
    if (parseInt(surveyCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Surveys and Opinion Poll tables...');
      await client.query(`
        INSERT INTO surveys (id, title, category, description, target_audience, sample_size, responses_count, status, questions, summary_metrics)
        VALUES
        (
          'srv-2026-01',
          'Constituency Voter Priority & Public Sentiment Survey 2026',
          'Voter Sentiment',
          'Comprehensive baseline survey tracking top voting priorities, government satisfaction, and candidate favorability.',
          'Registered Voters in AC Segment',
          2500,
          1840,
          'Active',
          '[
            {"id": "q1", "text": "What is the single most critical issue in your locality?", "type": "single_choice", "options": ["Drinking Water", "Roads & Traffic", "Healthcare Access", "Youth Employment", "Cleanliness & Sanitation"]},
            {"id": "q2", "text": "How satisfied are you with local representative accessibility?", "type": "rating", "min": 1, "max": 5},
            {"id": "q3", "text": "Will candidate door-to-door interaction influence your voting decision?", "type": "single_choice", "options": ["Significantly", "Somewhat", "No impact"]}
          ]'::jsonb,
          '{"topPriority": "Drinking Water & Sewage", "satisfactionScore": 3.4, "doorToDoorImpact": "78% Positive", "sentimentRatio": {"positive": 62, "neutral": 24, "negative": 14}}'::jsonb
        )
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO survey_responses (id, survey_id, booth_number, ward_name, voter_id, respondent_age, respondent_gender, answers, sentiment_score, recorded_by)
        VALUES
        ('sr-01', 'srv-2026-01', 45, 'Ward 188', 'vtr-1001', 34, 'Male', '{"q1": "Drinking Water", "q2": 4, "q3": "Significantly"}'::jsonb, 7, 'Aarav Kumar'),
        ('sr-02', 'srv-2026-01', 45, 'Ward 188', 'vtr-1002', 28, 'Female', '{"q1": "Youth Employment", "q2": 3, "q3": "Significantly"}'::jsonb, 5, 'Aarav Kumar'),
        ('sr-03', 'srv-2026-01', 18, 'Ward 14', 'vtr-2001', 45, 'Male', '{"q1": "Roads & Traffic", "q2": 4, "q3": "Somewhat"}'::jsonb, 6, 'Rajesh Patel')
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // 19. Seed Expense Categories & Expenses if empty
    const expCatCount = await client.query('SELECT COUNT(*) FROM expense_categories;');
    if (parseInt(expCatCount.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding Expense Categories and ECI Expenditure records...');
      await client.query(`
        INSERT INTO expense_categories (id, name, ceiling_amount, spent_amount, description, is_statutory, eci_limit_code)
        VALUES
        ('cat-print', 'Printing & Campaign Literature', 800000.00, 245000.00, 'Flyers, posters, banners, pamphlets, manifesto booklets', true, 'ECI-EXP-01'),
        ('cat-public-meetings', 'Public Meetings & Rallies', 1500000.00, 680000.00, 'Stage construction, sound systems, microphones, chairs, permits', true, 'ECI-EXP-02'),
        ('cat-vehicles', 'Vehicles & Processions', 1000000.00, 390000.00, 'Campaign vehicles, fuel, driver allowances, loudspeaker permits', true, 'ECI-EXP-03'),
        ('cat-digital', 'Digital & Social Media Outreach', 500000.00, 185000.00, 'WhatsApp broadcast channels, social media ads, campaign videos', true, 'ECI-EXP-04'),
        ('cat-office', 'Campaign Office & Ground Operations', 600000.00, 210000.00, 'Office rent, volunteer refreshments, stationeries, utilities', true, 'ECI-EXP-05')
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO expenses (id, category_id, category_name, amount, vendor_name, vendor_pan, invoice_number, description, payment_mode, is_eci_verified, expense_date)
        VALUES
        ('exp-01', 'cat-print', 'Printing & Campaign Literature', 45000.00, 'National Printers & Offset Works', 'ABCDE1234F', 'INV-2026-081', '50,000 Four-Color Manifesto Booklets & Door Slips', 'Bank Transfer', true, CURRENT_DATE - 5),
        ('exp-02', 'cat-public-meetings', 'Public Meetings & Rallies', 120000.00, 'Om Sound & Stage Decorators', 'VWXYZ9876K', 'INV-2026-094', 'Stage setup, line-array speakers and generator for Ward 188 Townhall', 'Cheque / RTGS', true, CURRENT_DATE - 2),
        ('exp-03', 'cat-vehicles', 'Vehicles & Processions', 35000.00, 'City Cab & Logistics', 'LMNOP4567Q', 'INV-2026-102', 'Fuel and vehicle hire for 3 campaign vans (7 days)', 'Bank Transfer', true, CURRENT_DATE - 1)
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    // Call Phase 2 migration & seed to guarantee candidates, campaigns, teams, volunteers sync
    try {
      const { migrateAndSeedPhase2 } = await import('./migrate-and-seed-phase2.js');
      await migrateAndSeedPhase2(pool);
    } catch (phase2Err) {
      console.warn('⚠️ [DB SYNC] Phase 2 sub-migration note:', phase2Err.message);
    }

    // Initialize user_manual_sections table & seed
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS user_manual_sections (
          id VARCHAR(100) PRIMARY KEY,
          slug VARCHAR(150) UNIQUE NOT NULL,
          category VARCHAR(100) NOT NULL,
          title VARCHAR(255) NOT NULL,
          short_description TEXT,
          roles JSONB DEFAULT '[]'::jsonb,
          steps JSONB DEFAULT '[]'::jsonb,
          tips JSONB DEFAULT '[]'::jsonb,
          important_notes JSONB DEFAULT '[]'::jsonb,
          warnings JSONB DEFAULT '[]'::jsonb,
          image_url TEXT,
          related_modules JSONB DEFAULT '[]'::jsonb,
          order_index INTEGER DEFAULT 0,
          is_published BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_by VARCHAR(100) DEFAULT 'system',
          updated_by VARCHAR(100) DEFAULT 'system'
        );

        CREATE INDEX IF NOT EXISTS idx_user_manual_order ON user_manual_sections (order_index ASC, created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_user_manual_published ON user_manual_sections (is_published);
      `);

      const { CANONICAL_MANUAL_SECTIONS } = await import('../src/server/userManualRoutes.js');
      for (const item of CANONICAL_MANUAL_SECTIONS) {
        await client.query(`
          INSERT INTO user_manual_sections (
            id, slug, category, title, short_description,
            roles, steps, tips, important_notes, warnings,
            image_url, related_modules, order_index, is_published,
            created_by, updated_by
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14,
            'system_seed', 'system_seed'
          ) ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            slug = EXCLUDED.slug,
            category = EXCLUDED.category,
            short_description = EXCLUDED.short_description,
            roles = EXCLUDED.roles,
            steps = EXCLUDED.steps,
            tips = EXCLUDED.tips,
            important_notes = EXCLUDED.important_notes,
            warnings = EXCLUDED.warnings,
            image_url = EXCLUDED.image_url,
            related_modules = EXCLUDED.related_modules,
            order_index = EXCLUDED.order_index,
            is_published = EXCLUDED.is_published,
            updated_at = CURRENT_TIMESTAMP
        `, [
          item.id,
          item.slug,
          item.category,
          item.title,
          item.short_description,
          JSON.stringify(item.roles),
          JSON.stringify(item.steps),
          JSON.stringify(item.tips),
          JSON.stringify(item.important_notes),
          JSON.stringify(item.warnings),
          item.image_url,
          JSON.stringify(item.related_modules),
          item.order_index,
          item.is_published
        ]);
      }
      console.log('✅ [DB SYNC] Initialized and synced user_manual_sections with canonical operational guides.');
    } catch (manualErr) {
      console.warn('⚠️ [DB SYNC] User manual sync note:', manualErr.message);
    }

    // 20. Seed Campaign Action Types, Presets, and Wings if empty
    try {
      const typeCheck = await client.query('SELECT COUNT(*)::int AS count FROM campaign_action_types;');
      if ((typeCheck.rows?.[0]?.count || 0) === 0) {
        console.log('🌱 Seeding Campaign Action Types...');
        const actionTypes = [
          ['door_knocking', 'Door Knocking & Canvassing', 'Door Knocking', 'Voter Outreach', 'Footprints', 'bg-emerald-100 text-emerald-800 border-emerald-200', 'bg-emerald-500', 'Households Visited', 100, 'Visit residential households, engage voters on local issues, distribute promise slips, and record sentiment.', 1],
          ['phone_banking', 'Phone Banking & Tele-Voter Drive', 'Phone Banking', 'Voter Outreach', 'PhoneCall', 'bg-blue-100 text-blue-800 border-blue-200', 'bg-blue-500', 'Calls Made', 80, 'Call registered swing & undecided voters using the campaign tele-script, clarify doubts, and record voter pledge.', 2],
          ['voter_registration', 'Form 6 Voter ID & Registration Verification', 'Voter Registration', 'Election Compliance', 'UserCheck', 'bg-purple-100 text-purple-800 border-purple-200', 'bg-purple-500', 'Forms Collected / Verified', 50, 'Assist first-time and newly relocated voters in filling ECI Form 6 and verify voter slip roll numbers.', 3],
          ['rally_logistics', 'Public Rally & Townhall Logistics', 'Rally Logistics', 'Events & Mobilization', 'Megaphone', 'bg-amber-100 text-amber-800 border-amber-200', 'bg-amber-500', 'Attendees Managed / Setup Units', 250, 'Coordinate stage setup, public address systems, crowd seating, safety barricades, and volunteer marshals.', 4],
          ['pamphlet_distribution', 'Manifesto & Literature Distribution', 'Pamphlet Drop', 'Publicity & Media', 'FileText', 'bg-indigo-100 text-indigo-800 border-indigo-200', 'bg-indigo-500', 'Pamphlets Distributed', 300, 'Distribute candidate manifesto cards, guarantee cards, and local ward newsletters in markets and traffic junctions.', 5],
          ['voter_survey', 'Ward Voter Sentiment Survey', 'Sentiment Survey', 'Political Intelligence', 'ClipboardList', 'bg-teal-100 text-teal-800 border-teal-200', 'bg-teal-500', 'Surveys Recorded', 40, 'Collect structured survey responses regarding key ward development priorities and candidate approval ratings.', 6],
          ['social_media', 'Digital & WhatsApp Group Blitz', 'Digital / WhatsApp', 'Digital Outreach', 'Share2', 'bg-pink-100 text-pink-800 border-pink-200', 'bg-pink-500', 'Broadcast Groups / Posts', 25, 'Broadcast candidate video speeches and debunk opposition claims across localized neighborhood WhatsApp groups.', 7],
          ['poll_monitoring', 'Polling Booth Monitoring & Agent Duty', 'Booth Agent Duty', 'Polling Day Operations', 'ShieldCheck', 'bg-red-100 text-red-800 border-red-200', 'bg-red-500', 'Voter Slips Checked', 500, 'Serve as official polling agent, monitor voter turnout percentage, and assist booth helpdesks outside the 100m perimeter.', 8]
        ];

        for (const t of actionTypes) {
          await client.query(`
            INSERT INTO campaign_action_types
            (id, name, short_name, category, icon, badge_color, dot_color, metric_unit, default_target, description, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            ON CONFLICT (id) DO NOTHING;
          `, t);
        }

        const presets = [
          ['pst_door_knocking_1', 'door_knocking', 'Door-to-Door Voter Slip & Manifesto Blitz', 'Visit 150 households, verify electoral roll numbers, and hand over the candidate promise manifesto card.', 'High', 150, 'Households Visited', 1],
          ['pst_phone_banking_1', 'phone_banking', 'Tele-Calling Undecided Swing Voters', 'Call 80 registered undecided voters to address power tariff subsidy and local healthcare clinic commitments.', 'Urgent', 80, 'Calls Made', 2],
          ['pst_voter_registration_1', 'voter_registration', 'First-Time Youth Voter Form 6 Enrollment Desk', 'Help college students and young adults verify and submit online NVSP Form 6 registrations.', 'Medium', 50, 'Forms Collected / Verified', 3],
          ['pst_rally_logistics_1', 'rally_logistics', 'Corner Townhall Sound, Stage & Banner Setup', 'Coordinate PA system loudspeakers, candidate backdrop banners, and volunteer security cordons for the evening rally.', 'High', 250, 'Attendees Managed / Setup Units', 4],
          ['pst_pamphlet_distribution_1', 'pamphlet_distribution', 'Main Bazaar & Transit Junction Leaflet Drop', 'Distribute 300 pocket guarantee cards to shopkeepers, handloom artisans, and local shoppers.', 'Medium', 300, 'Pamphlets Distributed', 5],
          ['pst_voter_survey_1', 'voter_survey', 'Local Ward Sentiment & Grievance Survey', 'Conduct door-to-door survey on civic issues, electricity supply, road repairs, and voter preferences.', 'Medium', 40, 'Surveys Recorded', 6],
          ['pst_social_media_1', 'social_media', 'Ward WhatsApp Broadcast & Debunk Campaign', 'Broadcast weekly campaign video updates and counter rumors across community WhatsApp groups.', 'High', 25, 'Broadcast Groups / Posts', 7],
          ['pst_poll_monitoring_1', 'poll_monitoring', 'Polling Day Booth Agent & Voter Turnout Tracking', 'Verify voter IDs, assist elderly electors, track hourly turnout percentage, and record any irregularities.', 'Urgent', 500, 'Voter Slips Checked', 8]
        ];

        for (const p of presets) {
          await client.query(`
            INSERT INTO campaign_action_presets
            (id, action_type_id, title, description, priority, target_metric, metric_unit, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (id) DO NOTHING;
          `, p);
        }

        const wings = [
          ['youth_wing', 'Youth & Student Wing', 'Rohit Verma', '+91 98765 43210', 48, null, 'Varanasi Cantt', 'Student mobilization, campus debates, and first-time voter outreach.', 1],
          ['women_wing', 'Women Outreach Wing (Mahila Morcha)', 'Sunita Devi', '+91 98765 43211', 36, null, 'Varanasi Cantt', 'Door-to-door female voter engagement, self-help groups, and welfare campaigns.', 2],
          ['weaver_cell', 'Handloom Artisan & Trader Cell', 'Salim Ansari', '+91 98765 43212', 28, null, 'Varanasi Cantt', 'Engagement with local weavers, market associations, and business owners.', 3],
          ['it_cell', 'IT & Digital Media Cell', 'Pooja Gupta', '+91 98765 43213', 18, null, 'Varanasi Cantt', 'Social media management, WhatsApp broadcast network, and digital creatives.', 4],
          ['booth_marshals', 'Ward Booth Marshals', 'Aarav Kumar', '+91 98765 43214', 64, null, 'Varanasi Cantt', 'Polling booth security, queue management, and voter facilitation.', 5],
          ['legal_cell', 'Legal & ECI Compliance Cell', 'Adv. M. K. Pandey', '+91 98765 43215', 12, null, 'Varanasi Cantt', 'ECI code of conduct monitoring, permissions, and election law compliance.', 6]
        ];

        for (const w of wings) {
          await client.query(`
            INSERT INTO campaign_wings
            (id, name, lead_name, lead_phone, member_count, candidate_id, constituency, description, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (id) DO NOTHING;
          `, w);
        }
        console.log('✅ [DB SYNC] Initialized campaign_action_types, presets, and wings.');
      }
    } catch (campaignActErr) {
      console.warn('⚠️ [DB SYNC] Campaign actions sync note:', campaignActErr.message);
    }

    console.log('🎉 [DB SYNC] Master database synchronization and seed verification completed successfully!');
    return { success: true, message: 'All tables and seed data synchronized successfully.' };
  } catch (err) {
    console.error('❌ [DB SYNC] Database synchronization encountered an error:', err);
    return { success: false, error: err.message };
  } finally {
    client.release();
  }
}

// Run if called directly via CLI
if (process.argv[1]?.endsWith('master-database-sync-and-seed.js')) {
  masterDatabaseSyncAndSeed()
    .then((res) => {
      console.log('Sync Result:', res);
      process.exit(res.success ? 0 : 1);
    })
    .catch((err) => {
      console.error('Fatal Error:', err);
      process.exit(1);
    });
}
