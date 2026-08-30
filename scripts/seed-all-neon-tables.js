import pg from 'pg';

const { Pool } = pg;

async function seedAllNeonTables() {
  const connectionString = process.env.DATABASE_URL;

  console.log('========================================================================');
  console.log(' NEON POSTGRESQL: FULL SCHEMA MIGRATION & SEEDING ENGINE');
  console.log('========================================================================');

  if (!connectionString) {
    console.error('❌ FAILURE: DATABASE_URL environment variable is not defined.');
    process.exit(1);
  }

  const maskedUrl = connectionString.replace(/:([^:@]+)@/, ':****@');
  console.log(`Connecting to Neon Database: ${maskedUrl}`);

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  console.log('✅ Connected to Neon PostgreSQL successfully. Beginning migration...\n');

  try {
    // ------------------------------------------------------------------------
    // STEP 1: CREATE ALL DATABASE TABLES
    // ------------------------------------------------------------------------
    console.log('📦 Step 1: Creating all tables...');

    await client.query(`
      -- 1. Roles Table
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        permissions JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 2. Campaigns Table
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

      -- 3. Constituencies Table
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

      -- 4. Users Table
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(50),
        avatar_url TEXT,
        bio TEXT,
        role VARCHAR(50) DEFAULT 'volunteer' NOT NULL,
        role_id INTEGER REFERENCES roles(id),
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        constituency_name VARCHAR(150),
        party_affiliation VARCHAR(150),
        social_media_links JSONB DEFAULT '{}'::jsonb,
        booth_number INTEGER,
        status VARCHAR(50) DEFAULT 'active' NOT NULL,
        last_login_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- Sequence and default ID hardening for any existing tables
      CREATE SEQUENCE IF NOT EXISTS readiness_reports_id_seq;
      ALTER TABLE readiness_reports ALTER COLUMN id SET DEFAULT nextval('readiness_reports_id_seq');

      CREATE SEQUENCE IF NOT EXISTS readiness_inputs_id_seq;
      ALTER TABLE readiness_inputs ALTER COLUMN id SET DEFAULT nextval('readiness_inputs_id_seq');

      CREATE SEQUENCE IF NOT EXISTS campaign_plans_id_seq;
      ALTER TABLE campaign_plans ALTER COLUMN id SET DEFAULT nextval('campaign_plans_id_seq');

      CREATE SEQUENCE IF NOT EXISTS campaign_metrics_id_seq;
      ALTER TABLE campaign_metrics ALTER COLUMN id SET DEFAULT nextval('campaign_metrics_id_seq');

      CREATE SEQUENCE IF NOT EXISTS booths_id_seq;
      ALTER TABLE booths ALTER COLUMN id SET DEFAULT nextval('booths_id_seq');

      CREATE SEQUENCE IF NOT EXISTS tasks_id_seq;
      ALTER TABLE tasks ALTER COLUMN id SET DEFAULT nextval('tasks_id_seq');

      CREATE SEQUENCE IF NOT EXISTS volunteer_attendance_id_seq;
      ALTER TABLE volunteer_attendance ALTER COLUMN id SET DEFAULT nextval('volunteer_attendance_id_seq');

      CREATE SEQUENCE IF NOT EXISTS rally_reports_id_seq;
      ALTER TABLE rally_reports ALTER COLUMN id SET DEFAULT nextval('rally_reports_id_seq');

      CREATE SEQUENCE IF NOT EXISTS voters_id_seq;
      ALTER TABLE voters ALTER COLUMN id SET DEFAULT nextval('voters_id_seq');

      CREATE SEQUENCE IF NOT EXISTS booth_tasks_id_seq;
      ALTER TABLE booth_tasks ALTER COLUMN id SET DEFAULT nextval('booth_tasks_id_seq');

      CREATE SEQUENCE IF NOT EXISTS volunteers_id_seq;
      ALTER TABLE volunteers ALTER COLUMN id SET DEFAULT nextval('volunteers_id_seq');

      CREATE SEQUENCE IF NOT EXISTS services_id_seq;
      ALTER TABLE services ALTER COLUMN id SET DEFAULT nextval('services_id_seq');

      CREATE SEQUENCE IF NOT EXISTS leads_id_seq;
      ALTER TABLE leads ALTER COLUMN id SET DEFAULT nextval('leads_id_seq');

      CREATE SEQUENCE IF NOT EXISTS notifications_id_seq;
      ALTER TABLE notifications ALTER COLUMN id SET DEFAULT nextval('notifications_id_seq');

      CREATE SEQUENCE IF NOT EXISTS audit_logs_id_seq;
      ALTER TABLE audit_logs ALTER COLUMN id SET DEFAULT nextval('audit_logs_id_seq');

      CREATE SEQUENCE IF NOT EXISTS financial_transactions_id_seq;
      ALTER TABLE financial_transactions ALTER COLUMN id SET DEFAULT nextval('financial_transactions_id_seq');

      CREATE SEQUENCE IF NOT EXISTS ai_usage_logs_id_seq;
      ALTER TABLE ai_usage_logs ALTER COLUMN id SET DEFAULT nextval('ai_usage_logs_id_seq');

      CREATE SEQUENCE IF NOT EXISTS speeches_content_id_seq;
      ALTER TABLE speeches_content ALTER COLUMN id SET DEFAULT nextval('speeches_content_id_seq');

      -- Ensure all tables have all required columns if they previously existed
      ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'volunteer';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES roles(id);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS constituency_name VARCHAR(150);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS party_affiliation VARCHAR(150);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS social_media_links JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS booth_number INTEGER;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS pillar_scores JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS strengths JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS weaknesses JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS recommendations JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS share_token VARCHAR(100);
      ALTER TABLE readiness_reports ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMP;

      ALTER TABLE readiness_inputs ADD COLUMN IF NOT EXISTS social_media_presence_score INTEGER DEFAULT 5;
      ALTER TABLE readiness_inputs ADD COLUMN IF NOT EXISTS volunteer_count INTEGER DEFAULT 50;
      ALTER TABLE readiness_inputs ADD COLUMN IF NOT EXISTS past_victory BOOLEAN DEFAULT false;
      ALTER TABLE readiness_inputs ADD COLUMN IF NOT EXISTS past_victory_details TEXT;

      ALTER TABLE campaign_plans ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE campaign_plans ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE campaign_plans ADD COLUMN IF NOT EXISTS weekly_roadmap JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE campaign_plans ADD COLUMN IF NOT EXISTS budget_allocation JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE campaign_plans ADD COLUMN IF NOT EXISTS progress_pct INTEGER DEFAULT 0;

      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS total_volunteers INTEGER DEFAULT 0;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS active_volunteers_24h INTEGER DEFAULT 0;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS booth_coverage_pct NUMERIC(5, 2) DEFAULT 0.00;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS sentiment_score INTEGER DEFAULT 0;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS survey_responses_count INTEGER DEFAULT 0;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS social_media_reach INTEGER DEFAULT 0;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS funds_utilization_pct NUMERIC(5, 2) DEFAULT 0.00;
      ALTER TABLE campaign_metrics ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE booths ADD COLUMN IF NOT EXISTS total_voters INTEGER DEFAULT 1000;
      ALTER TABLE booths ADD COLUMN IF NOT EXISTS volunteer_count INTEGER DEFAULT 0;
      ALTER TABLE booths ADD COLUMN IF NOT EXISTS coverage_status VARCHAR(50) DEFAULT 'Red';
      ALTER TABLE booths ADD COLUMN IF NOT EXISTS is_critical_swing_booth BOOLEAN DEFAULT false;

      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS title VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_booth_number INTEGER;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_user_id INTEGER REFERENCES users(id);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'Medium';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pending';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completion_notes TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completion_photos JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS booth_number INTEGER;
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS title VARCHAR(255);
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'medium';
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pending';
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS assigned_to_user_id INTEGER REFERENCES users(id);
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS due_date TIMESTAMP;
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE booth_tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS volunteer_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS candidate_id INTEGER REFERENCES users(id);
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS booth_number INTEGER;
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Present';
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7);
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS location_name TEXT;
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE volunteer_attendance ADD COLUMN IF NOT EXISTS is_immutable BOOLEAN DEFAULT false;

      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS submitted_by_user_id INTEGER REFERENCES users(id);
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id);
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS rally_name VARCHAR(255);
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS location TEXT;
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS estimated_crowd INTEGER;
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS issues_faced TEXT;
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE voters ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS name VARCHAR(255);
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS ward VARCHAR(100);
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS booth_number INTEGER;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS support_status VARCHAR(50) DEFAULT 'Undecided';
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS issues_concerned JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS address TEXT;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS assigned_volunteer_id INTEGER REFERENCES users(id);
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE voters ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS custom_id VARCHAR(50);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS name VARCHAR(255);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS address TEXT;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'Volunteer';
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS designation VARCHAR(100);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS assigned_booth_id VARCHAR(50);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS region VARCHAR(100);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS total_hours INTEGER DEFAULT 0;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_completed INTEGER DEFAULT 0;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_total INTEGER DEFAULT 0;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS attendance_rate INTEGER DEFAULT 0;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS last_active VARCHAR(100);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS avatar TEXT;
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE rally_reports ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE services ADD COLUMN IF NOT EXISTS custom_id VARCHAR(50);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS title VARCHAR(255);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE services ADD COLUMN IF NOT EXISTS category VARCHAR(100);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS features JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE services ADD COLUMN IF NOT EXISTS price_info VARCHAR(100);
      ALTER TABLE services ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

      ALTER TABLE leads ADD COLUMN IF NOT EXISTS custom_id VARCHAR(50);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS name VARCHAR(255);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS source VARCHAR(100);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS service_interest VARCHAR(255);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS message TEXT;
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'New';
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(150);
      ALTER TABLE leads ADD COLUMN IF NOT EXISTS notes TEXT;

      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'info';
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS title VARCHAR(255);
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS message TEXT;
      ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false;

      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS performed_by VARCHAR(255) DEFAULT 'System';
      ALTER TABLE audit_logs ALTER COLUMN performed_by DROP NOT NULL;
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS role VARCHAR(50);
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS action VARCHAR(100);
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(50);
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_agent TEXT;
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'::jsonb;

      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS donor_name VARCHAR(255);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS donor_phone VARCHAR(50);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS donor_pan VARCHAR(20);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS amount NUMERIC(12, 2);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS category VARCHAR(100);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Completed';
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS eci_compliant BOOLEAN DEFAULT true;
      ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS transaction_date DATE DEFAULT CURRENT_DATE;

      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS tool_name VARCHAR(100) DEFAULT 'speech_generator';
      ALTER TABLE ai_usage_logs ALTER COLUMN tool_name DROP NOT NULL;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS user_name VARCHAR(255) DEFAULT 'Dr. Ananya Verma';
      ALTER TABLE ai_usage_logs ALTER COLUMN user_name DROP NOT NULL;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS tool_type VARCHAR(100);
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS input_tokens INTEGER DEFAULT 0;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS output_tokens INTEGER DEFAULT 0;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS estimated_cost_usd NUMERIC(8, 6) DEFAULT 0.000000;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS cost_inr NUMERIC(10, 2) DEFAULT 0.00;
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'success';
      ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS title VARCHAR(255);
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS type VARCHAR(50);
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS content TEXT;
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS topic VARCHAR(150);
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS language VARCHAR(50) DEFAULT 'English';
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS audience VARCHAR(150);
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS tone VARCHAR(100);
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      ALTER TABLE speeches_content ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

      -- Ensure constituencies table has all columns
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS constituency_mp VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS mp_constituency VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS constituency_mla VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS mla_constituency VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS population INTEGER DEFAULT 100000;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS electoral_voters INTEGER DEFAULT 80000;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS total_booths INTEGER DEFAULT 100;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS gender_ratio INTEGER DEFAULT 950;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS literacy_rate NUMERIC(5, 2) DEFAULT 78.50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS urban_pct INTEGER DEFAULT 50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS rural_pct INTEGER DEFAULT 50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS youth_pct INTEGER DEFAULT 35;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS agriculture_pct INTEGER DEFAULT 25;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS working_class_pct INTEGER DEFAULT 40;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS urban_rural_mix JSONB DEFAULT '{"urbanPct": 65, "ruralPct": 35}'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS past_winner_name VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS past_winner_party VARCHAR(150);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS victory_margin_votes INTEGER DEFAULT 12500;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS victory_margin_pct NUMERIC(5, 2) DEFAULT 8.50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS top_key_local_issues JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS demographics_data JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS election_history JSONB DEFAULT '[]'::jsonb;

      -- Unique Indexes for ON CONFLICT support
      CREATE UNIQUE INDEX IF NOT EXISTS volunteers_custom_id_idx ON volunteers (custom_id);
      CREATE UNIQUE INDEX IF NOT EXISTS services_custom_id_idx ON services (custom_id);
      CREATE UNIQUE INDEX IF NOT EXISTS leads_custom_id_idx ON leads (custom_id);
      CREATE UNIQUE INDEX IF NOT EXISTS constituencies_name_state_idx ON constituencies (name, state);
      CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email);

      -- 5. Campaign Settings Table
      CREATE TABLE IF NOT EXISTS campaign_settings (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE UNIQUE,
        branding JSONB DEFAULT '{"brandName": "AI Election Campaign", "tagline": "Empowering Democratic Elections", "logoIcon": "Vote", "primaryColor": "#2563eb", "theme": "light"}'::jsonb,
        notifications_enabled BOOLEAN DEFAULT true NOT NULL,
        target_voter_goal INTEGER DEFAULT 100000,
        booth_count INTEGER DEFAULT 150,
        ai_features_enabled BOOLEAN DEFAULT true NOT NULL,
        field_tracking_enabled BOOLEAN DEFAULT true NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR' NOT NULL,
        meta JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 6. Readiness Inputs Table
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

      -- 7. Readiness Reports Table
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

      -- 8. Campaign Plans Table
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

      -- 9. Campaign Metrics Table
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

      -- 10. Booths Table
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

      -- 11. Tasks Table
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

      -- 12. Volunteers Master Table
      CREATE TABLE IF NOT EXISTS volunteers (
        id SERIAL PRIMARY KEY,
        custom_id VARCHAR(50) UNIQUE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50) NOT NULL,
        address TEXT,
        role VARCHAR(100) DEFAULT 'Ground Canvasser' NOT NULL,
        designation VARCHAR(100),
        status VARCHAR(50) DEFAULT 'Active' NOT NULL,
        is_active BOOLEAN DEFAULT true NOT NULL,
        assigned_booth VARCHAR(255),
        assigned_booth_id VARCHAR(50),
        region VARCHAR(150),
        skills JSONB DEFAULT '[]'::jsonb,
        total_hours INTEGER DEFAULT 0,
        tasks_completed INTEGER DEFAULT 0,
        tasks_total INTEGER DEFAULT 0,
        attendance_rate INTEGER DEFAULT 90,
        last_active VARCHAR(100),
        avatar TEXT,
        joined_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 13. Volunteer Attendance Table
      CREATE TABLE IF NOT EXISTS volunteer_attendance (
        id SERIAL PRIMARY KEY,
        volunteer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        candidate_id INTEGER REFERENCES users(id),
        booth_number INTEGER,
        status VARCHAR(50) DEFAULT 'Present' NOT NULL,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        location_name TEXT,
        check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        is_immutable BOOLEAN DEFAULT false NOT NULL
      );

      -- 14. Rally Reports Table
      CREATE TABLE IF NOT EXISTS rally_reports (
        id SERIAL PRIMARY KEY,
        submitted_by_user_id INTEGER REFERENCES users(id),
        campaign_id INTEGER REFERENCES campaigns(id),
        rally_name VARCHAR(255) NOT NULL,
        location TEXT NOT NULL,
        estimated_crowd INTEGER NOT NULL,
        issues_faced TEXT,
        photos JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 15. AI Usage Logs Table
      CREATE TABLE IF NOT EXISTS ai_usage_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        tool_type VARCHAR(100) NOT NULL,
        input_tokens INTEGER DEFAULT 0 NOT NULL,
        output_tokens INTEGER DEFAULT 0 NOT NULL,
        estimated_cost_usd NUMERIC(8, 6) DEFAULT 0.000000 NOT NULL,
        cost_inr NUMERIC(10, 2) DEFAULT 0.00,
        status VARCHAR(50) DEFAULT 'success',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 16. Voters Table
      CREATE TABLE IF NOT EXISTS voters (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        ward VARCHAR(100),
        booth_number INTEGER,
        phone VARCHAR(50),
        support_status VARCHAR(50) DEFAULT 'Undecided' NOT NULL,
        issues_concerned JSONB DEFAULT '[]'::jsonb,
        address TEXT,
        notes TEXT,
        assigned_volunteer_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 17. Booth Tasks Table
      CREATE TABLE IF NOT EXISTS booth_tasks (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        booth_number INTEGER NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(50) DEFAULT 'medium' NOT NULL,
        status VARCHAR(50) DEFAULT 'Pending' NOT NULL,
        assigned_to_user_id INTEGER REFERENCES users(id),
        due_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 18. Services Catalog Table
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        custom_id VARCHAR(50) UNIQUE,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        features JSONB DEFAULT '[]'::jsonb,
        price_info VARCHAR(100),
        is_active BOOLEAN DEFAULT true NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 19. Leads Table
      CREATE TABLE IF NOT EXISTS leads (
        id SERIAL PRIMARY KEY,
        custom_id VARCHAR(50) UNIQUE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        source VARCHAR(100) DEFAULT 'Website Contact',
        service_interest VARCHAR(255),
        message TEXT,
        status VARCHAR(50) DEFAULT 'New' NOT NULL,
        assigned_to VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 20. Notifications Table
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) DEFAULT 'info' NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 21. Audit Logs Table
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        user_email VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        action VARCHAR(100) NOT NULL,
        ip_address VARCHAR(50),
        user_agent TEXT,
        details JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 22. Financial Transactions & Donations Table
      CREATE TABLE IF NOT EXISTS financial_transactions (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE,
        donor_name VARCHAR(255) NOT NULL,
        donor_phone VARCHAR(50),
        donor_pan VARCHAR(50),
        amount NUMERIC(12, 2) NOT NULL,
        category VARCHAR(100) DEFAULT 'Individual Donation',
        payment_method VARCHAR(50) DEFAULT 'UPI',
        status VARCHAR(50) DEFAULT 'Completed',
        eci_compliant BOOLEAN DEFAULT true,
        transaction_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      -- 23. Speeches & Content Table
      CREATE TABLE IF NOT EXISTS speeches_content (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL, -- 'speech', 'manifesto', 'social', 'press_release'
        content TEXT NOT NULL,
        topic VARCHAR(255),
        language VARCHAR(50) DEFAULT 'Hindi',
        audience VARCHAR(100),
        tone VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    console.log('✅ All 23 database tables created/verified successfully in Neon.\n');

    // ------------------------------------------------------------------------
    // STEP 2: SEED DATA FOR ALL TABLES
    // ------------------------------------------------------------------------
    console.log('🌱 Step 2: Seeding all tables with comprehensive campaign data...');

    // 1. Roles
    await client.query(`
      INSERT INTO roles (code, name, description, permissions) VALUES
      ('super_admin', 'Super Admin HQ', 'Full platform control, governance, system settings, and multi-constituency oversight', '["all", "manage_system", "manage_candidates", "view_audit_logs"]'::jsonb),
      ('admin', 'Campaign Admin', 'Manages campaign field operations, volunteer assignments, budget, and booth mapping', '["manage_campaign", "manage_volunteers", "manage_booths", "view_financials"]'::jsonb),
      ('candidate', 'Candidate', 'Constituency leader with access to AI speeches, voter intelligence, readiness scores, and analytics', '["view_analytics", "generate_speech", "view_strategy", "readiness_score"]'::jsonb),
      ('volunteer', 'Ground Volunteer', 'Booth captain or field canvasser logging door-to-door voter feedback, GPS check-ins, and task reports', '["update_voters", "complete_tasks", "check_in_gps"]'::jsonb),
      ('public', 'Public Citizen / Supporter', 'Access to candidate manifesto, public services catalog, rally schedules, and donation channels', '["view_public", "submit_lead"]'::jsonb)
      ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, permissions = EXCLUDED.permissions;
    `);
    console.log('  ✔ Roles seeded (5 system roles with RBAC)');

    // 2. Campaigns
    await client.query(`
      INSERT INTO campaigns (id, title, candidate_name, party_name, constituency_name, state_name, election_year, target_voters, budget_allocated, status) VALUES
      (1, 'Dr. Ananya Verma for Varanasi 2026', 'Dr. Ananya Verma', 'Independent / Progressive Front', 'Varanasi', 'Uttar Pradesh', 2026, 1200000, 2500000.00, 'active'),
      (2, 'South Delhi Clean & Green Mission 2026', 'Ramvir Singh Bidhuri', 'BJP', 'South Delhi', 'Delhi', 2026, 1100000, 2000000.00, 'active'),
      (3, 'Bangalore South Tech & Infrastructure 2026', 'Tejasvi Surya', 'BJP', 'Bangalore South', 'Karnataka', 2026, 1500000, 2200000.00, 'active'),
      (4, 'Baramati Rural Development Front 2026', 'Supriya Sule', 'NCP (SP)', 'Baramati', 'Maharashtra', 2026, 1300000, 1800000.00, 'active'),
      (5, 'Wayanad Eco-Prosperity Campaign 2026', 'Priyanka Gandhi Vadra', 'INC', 'Wayanad', 'Kerala', 2026, 950000, 1500000.00, 'active')
      ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, budget_allocated = EXCLUDED.budget_allocated;
    `);
    console.log('  ✔ Campaigns seeded (5 active constituency campaigns)');

    // 3. Constituencies (All major states)
    await client.query(`
      INSERT INTO constituencies (
        name, state, constituency_mp, mp_constituency, constituency_mla, mla_constituency,
        population, electoral_voters, total_booths, gender_ratio, literacy_rate,
        urban_pct, rural_pct, youth_pct, agriculture_pct, working_class_pct,
        past_winner_name, past_winner_party, victory_margin_votes, victory_margin_pct,
        top_key_local_issues, demographics_data
      ) VALUES
      (
        'Varanasi', 'Uttar Pradesh', 'Varanasi Lok Sabha', 'Varanasi', 'Varanasi Cantt Assembly', 'Varanasi Cantt',
        1850000, 1580000, 1850, 908, 77.10,
        65, 35, 38, 20, 48,
        'Narendra Modi', 'BJP', 479505, 42.40,
        '["Ganga Ghat Cleanliness & Heritage Tourism", "Handloom & Silk Weavers Welfare Scheme", "Urban Traffic & Underground Sewerage", "Youth Employment Hubs"]'::jsonb,
        '{"majorCommunities": [{"name": "OBC (Yadav/Kurmi)", "percentage": 32}, {"name": "General (Brahmin/Bania/Thakur)", "percentage": 28}, {"name": "Muslim", "percentage": 20}, {"name": "SC/ST", "percentage": 15}, {"name": "Others", "percentage": 5}]}'::jsonb
      ),
      (
        'South Delhi', 'Delhi', 'South Delhi Lok Sabha', 'South Delhi', 'Mehrauli Assembly', 'Mehrauli',
        1620000, 1350000, 1420, 885, 86.80,
        92, 8, 42, 5, 46,
        'Ramvir Singh Bidhuri', 'BJP', 124333, 11.20,
        '["Water Supply & Pressure Regularization", "Air Quality & Green Belt Preservation", "Unauthorized Colonies Drainage", "Parking & Metro Last-Mile Feeders"]'::jsonb,
        '{"majorCommunities": [{"name": "Middle & Upper Income Professionals", "percentage": 40}, {"name": "Unorganized Sector & Migrant Workers", "percentage": 30}, {"name": "Punjabi & Baniya", "percentage": 18}, {"name": "Others", "percentage": 12}]}'::jsonb
      ),
      (
        'Bangalore South', 'Karnataka', 'Bangalore South Lok Sabha', 'Bangalore South', 'Jayanagar Assembly', 'Jayanagar',
        2100000, 1720000, 1980, 945, 89.20,
        98, 2, 45, 2, 40,
        'Tejasvi Surya', 'BJP', 277083, 22.80,
        '["Namma Metro Phase 3 Rapid Expansion", "Cauvery Drinking Water 5th Stage", "Silk Board & Outer Ring Road Pothole Elimination", "Startup Incubation & Tech Hub Incentives"]'::jsonb,
        '{"majorCommunities": [{"name": "Brahmin & Upper Caste", "percentage": 30}, {"name": "Vokkaliga", "percentage": 22}, {"name": "Lingayat", "percentage": 15}, {"name": "IT Professionals & Migrants", "percentage": 23}, {"name": "Others", "percentage": 10}]}'::jsonb
      ),
      (
        'Baramati', 'Maharashtra', 'Baramati Lok Sabha', 'Baramati', 'Baramati Assembly', 'Baramati',
        1780000, 1480000, 1650, 922, 82.50,
        32, 68, 36, 48, 48,
        'Supriya Sule', 'NCP (SP)', 158333, 13.50,
        '["Sugarcane Farmers MSP & Timely Cooperative Payment", "Drip Irrigation Subsidies & Nira River Canal Modernization", "Agro-Processing & Cold Storage Hubs", "Rural Road Concrete Network"]'::jsonb,
        '{"majorCommunities": [{"name": "Maratha", "percentage": 42}, {"name": "Dhangar / OBC", "percentage": 24}, {"name": "Dalit (SC/ST)", "percentage": 18}, {"name": "Others", "percentage": 16}]}'::jsonb
      ),
      (
        'Wayanad', 'Kerala', 'Wayanad Lok Sabha', 'Wayanad', 'Kalpetta Assembly', 'Kalpetta',
        1350000, 1080000, 1210, 1035, 93.80,
        18, 82, 35, 52, 47,
        'Priyanka Gandhi Vadra', 'INC', 410931, 44.20,
        '["Human-Wildlife Conflict Mitigation & Solar Fencing", "Coffee, Tea & Spices Plantation Fair Wages", "Night Traffic Relaxation on NH-766", "Eco-Sensitive Zone Demarcation Relief"]'::jsonb,
        '{"majorCommunities": [{"name": "Muslim", "percentage": 41}, {"name": "Hindu (Ezhava/Nair/Paniya)", "percentage": 38}, {"name": "Christian", "percentage": 21}]}'::jsonb
      ),
      (
        'Gorakhpur', 'Uttar Pradesh', 'Gorakhpur Lok Sabha', 'Gorakhpur', 'Gorakhpur Urban Assembly', 'Gorakhpur Urban',
        1480000, 1180000, 1320, 928, 76.80,
        55, 45, 37, 30, 45,
        'Ravi Kishan', 'BJP', 301664, 28.40,
        '["AIIMS Gorakhpur Bed Expansion & Subsidized Chemotherapy", "Rapti River Flood Bund & Siphon Drainage", "Fertilizer Plant Agro Ancillaries", "Ramgarh Tal Tourism Development"]'::jsonb,
        '{"majorCommunities": [{"name": "Yadav & Nishad", "percentage": 34}, {"name": "Brahmin & Rajput", "percentage": 26}, {"name": "Dalit", "percentage": 20}, {"name": "Muslim", "percentage": 15}, {"name": "Others", "percentage": 5}]}'::jsonb
      ),
      (
        'Lucknow', 'Uttar Pradesh', 'Lucknow Lok Sabha', 'Lucknow', 'Lucknow Central Assembly', 'Lucknow Central',
        1850000, 1450000, 1580, 940, 82.50,
        85, 15, 40, 8, 44,
        'Rajnath Singh', 'BJP', 347102, 32.10,
        '["Defence Industrial Corridor Skill Centers", "Gomti Riverfront Ecological Restoration", "Chikan & Zardozi Artisan Export Promotion", "Metro Phase 2 Charbagh-Vasant Kunj Line"]'::jsonb,
        '{"majorCommunities": [{"name": "Muslim (Shia/Sunni)", "percentage": 26}, {"name": "Brahmin & Kayastha", "percentage": 28}, {"name": "OBC", "percentage": 24}, {"name": "SC", "percentage": 14}, {"name": "Others", "percentage": 8}]}'::jsonb
      )
      ON CONFLICT (name, state) DO UPDATE SET
        population = EXCLUDED.population,
        electoral_voters = EXCLUDED.electoral_voters,
        total_booths = EXCLUDED.total_booths,
        top_key_local_issues = EXCLUDED.top_key_local_issues;
    `);
    console.log('  ✔ Constituencies seeded (7 multi-state parliamentary/assembly units)');

    // 4. Users (Upsert by unique email)
    await client.query(`
      INSERT INTO users (name, email, phone, role, constituency_name, party_affiliation, status) VALUES
      ('Super Admin HQ', 'superadmin@aielection.in', '+919876543210', 'super_admin', 'National HQ', 'Non-Partisan System Admin', 'active'),
      ('Rajesh Sharma (Admin)', 'admin@aielection.in', '+919876543211', 'admin', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Dr. Ananya Verma', 'ananya.verma@campaign.in', '+919811223344', 'candidate', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Aarav Kumar', 'aarav.vns@volunteers.in', '+919988776655', 'volunteer', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Priya Sharma', 'priya.s@volunteers.in', '+919876512345', 'volunteer', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Mohd. Salim Ansari', 'salim.weaver@volunteers.in', '+919123456789', 'volunteer', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Vikram Singh', 'vikram.singh@volunteers.in', '+919415099887', 'volunteer', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Sunita Meena', 'sunita.m@volunteers.in', '+919811234567', 'volunteer', 'Varanasi', 'Independent / Progressive Front', 'active'),
      ('Citizen Demo User', 'public@aielection.in', '+919900112233', 'public', 'Varanasi', 'None', 'active')
      ON CONFLICT (email) DO UPDATE SET 
        role = EXCLUDED.role, 
        name = EXCLUDED.name, 
        phone = EXCLUDED.phone,
        constituency_name = EXCLUDED.constituency_name,
        party_affiliation = EXCLUDED.party_affiliation,
        status = EXCLUDED.status;
    `);

    // Fetch user IDs for relational seeds
    const usersRes = await client.query('SELECT id, email, role FROM users;');
    const userMap = {};
    usersRes.rows.forEach((u) => {
      userMap[u.email] = u.id;
    });

    const candidateId = userMap['ananya.verma@campaign.in'] || usersRes.rows[0]?.id || 1;
    const adminId = userMap['admin@aielection.in'] || usersRes.rows[0]?.id || 1;
    const volunteer1Id = userMap['aarav.vns@volunteers.in'] || usersRes.rows[0]?.id || 1;
    const volunteer2Id = userMap['priya.s@volunteers.in'] || usersRes.rows[0]?.id || 1;
    const volunteer3Id = userMap['salim.weaver@volunteers.in'] || usersRes.rows[0]?.id || 1;
    const volunteer4Id = userMap['sunita.m@volunteers.in'] || usersRes.rows[0]?.id || 1;

    console.log(`  ✔ Users seeded (Super Admin, Admins, Candidates, Volunteers, Public - Candidate ID: ${candidateId})`);

    // 5. Campaign Settings
    await client.query(`
      INSERT INTO campaign_settings (campaign_id, branding, target_voter_goal, booth_count, ai_features_enabled, field_tracking_enabled, currency) VALUES
      (1, '{"brandName": "AI Election Campaign 2026", "tagline": "Data Intelligence & Real-Time Micro-Targeting", "logoIcon": "Vote", "primaryColor": "#2563eb", "theme": "light"}'::jsonb, 1200000, 1850, true, true, 'INR')
      ON CONFLICT (campaign_id) DO UPDATE SET target_voter_goal = EXCLUDED.target_voter_goal;
    `);
    console.log('  ✔ Campaign settings seeded');

    // 6. Readiness Inputs & Reports
    await client.query(`
      INSERT INTO readiness_inputs (user_id, state, constituency, election_type, budget, party_affiliation, social_media_presence_score, volunteer_count, past_victory, past_victory_details) VALUES
      (${candidateId}, 'Uttar Pradesh', 'Varanasi', 'Assembly', 2500000.00, 'Independent / Progressive Front', 8, 340, true, 'Won municipal ward election with 64% majority in 2022')
      ON CONFLICT DO NOTHING;

      INSERT INTO readiness_reports (user_id, overall_score, pillar_scores, strengths, weaknesses, recommendations) VALUES
      (${candidateId}, 84, '{"organization": 88, "digitalPresence": 82, "campaignResources": 78, "voterIntelligence": 86, "candidateVisibility": 85}'::jsonb,
       '["Strong booth-level volunteer coverage (84% booths manned)", "Positive youth sentiment across university areas", "Clear localized manifesto addressing weaver & artisan concerns"]'::jsonb,
       '["Lower voter contact frequency in outer rural fringe wards 18-24", "Need faster counter-narrative response for opposition attacks"]'::jsonb,
       '["Deploy targeted WhatsApp broadcast campaign for rural ward booths 110-145", "Increase morning rally frequency in weaver-heavy clusters", "Initiate door-to-door survey on youth employment & skill development"]'::jsonb)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Readiness inputs and calculated reports seeded (Score: 84/100)');

    // 7. Campaign Plans & Metrics
    await client.query(`
      INSERT INTO campaign_plans (campaign_id, user_id, title, budget_inr, election_type, days_until_election, weekly_roadmap, budget_allocation, progress_pct) VALUES
      (1, ${candidateId}, 'Varanasi 6-Week Master Election Strategy Plan', 2500000.00, 'Assembly', 42,
       '[{"week": 1, "theme": "Foundation & Booth Verification", "budget": 350000, "status": "Completed"}, {"week": 2, "theme": "Manifesto Release & Weaver Outreaches", "budget": 450000, "status": "In Progress"}, {"week": 3, "theme": "Mass Youth Rallies & Digital Storm", "budget": 500000, "status": "Pending"}, {"week": 4, "theme": "Door-to-Door Voter Contact Blitz", "budget": 600000, "status": "Pending"}, {"week": 5, "theme": "Town Halls & Senior Citizen Outreach", "budget": 350000, "status": "Pending"}, {"week": 6, "theme": "GOTV & Polling Day Operation", "budget": 250000, "status": "Pending"}]'::jsonb,
       '{"digital": 30, "groundCanvassing": 35, "ralliesAndEvents": 20, "collateral": 10, "emergencyBuffer": 5}'::jsonb, 35)
      ON CONFLICT DO NOTHING;

      INSERT INTO campaign_metrics (campaign_id, user_id, total_volunteers, active_volunteers_24h, booth_coverage_pct, sentiment_score, survey_responses_count, social_media_reach, funds_utilization_pct) VALUES
      (1, ${candidateId}, 342, 283, 84.50, 42, 4280, 185000, 64.20)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Campaign roadmap plans and live metrics seeded');

    // 8. Booths
    await client.query(`
      INSERT INTO booths (constituency_id, booth_number, name, total_voters, volunteer_count, coverage_status, is_critical_swing_booth) VALUES
      (1, 104, 'Booth #104 - Godowlia Girls Inter College', 1150, 4, 'Green', false),
      (1, 108, 'Booth #108 - Assi Inter College North Wing', 980, 3, 'Green', true),
      (1, 112, 'Booth #112 - Madanpura Primary Health Center', 1240, 3, 'Green', true),
      (1, 72, 'Booth #72 - BHU Gate South Hall', 1420, 2, 'Yellow', false),
      (1, 95, 'Booth #95 - Sigra Stadium Community Center', 1050, 3, 'Green', false),
      (1, 61, 'Booth #61 - Cantonment Primary School', 890, 2, 'Yellow', false),
      (1, 134, 'Booth #134 - Chowk Heritage School Room 4', 1100, 1, 'Red', true),
      (1, 142, 'Booth #142 - Luxa Civic Center Ward 14', 1310, 2, 'Yellow', false)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Polling booths mapped (8 critical booths with coverage status)');
    console.log('  ✔ Polling booths mapped (8 critical booths with coverage status)');

    // 9. Volunteers Roster Table
    await client.query(`
      INSERT INTO volunteers (custom_id, name, email, phone, address, role, designation, status, is_active, assigned_booth, assigned_booth_id, region, skills, total_hours, tasks_completed, tasks_total, attendance_rate, last_active, avatar) VALUES
      ('vol-101', 'Aarav Kumar', 'aarav.vns@volunteers.in', '+91 99887 76655', 'B-14/2, Godowlia Main Road, Varanasi', 'Booth Captain', 'Booth Captain', 'Active', true, 'Booth #104 (Godowlia Girls School)', 'BTH-104', 'Ward #12 - Godowlia', '["Door Canvassing", "Bhojpuri & Hindi", "Event Setup"]'::jsonb, 128, 32, 35, 96, '10 mins ago', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
      ('vol-102', 'Priya Sharma', 'priya.s@volunteers.in', '+91 98765 12345', 'Assi Ghat Lane 4, Varanasi', 'Ground Canvasser', 'Ground Canvasser', 'On Duty', true, 'Booth #108 (Assi Inter College)', 'BTH-108', 'Ward #5 - Assi Ghat', '["Youth Mobilization", "Social Media", "Survey Conduct"]'::jsonb, 145, 41, 42, 98, 'Just now (GPS Live)', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'),
      ('vol-103', 'Mohd. Salim Ansari', 'salim.weaver@volunteers.in', '+91 91234 56789', 'Madanpura Handloom Colony, Varanasi', 'Ward Coordinator', 'Ward Coordinator', 'Active', true, 'Booth #112 (Madanpura Primary Center)', 'BTH-112', 'Ward #14 - Madanpura', '["Handloom Weaver Network", "Public Speaking", "Urdu & Hindi"]'::jsonb, 112, 28, 30, 91, '25 mins ago', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
      ('vol-104', 'Vikram Singh', 'vikram.singh@volunteers.in', '+91 94150 99887', 'Lanka Crossing, Varanasi', 'Panna Pramukh', 'Panna Pramukh', 'Inactive', false, 'Booth #72 (BHU Gate South)', 'BTH-072', 'Ward #8 - Lanka', '["Micro-Targeting", "Student Outreach", "Bhojpuri"]'::jsonb, 85, 19, 25, 84, 'Yesterday', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'),
      ('vol-105', 'Kavita Patel', 'kavita.patel@volunteers.in', '+91 98234 11223', 'Sigra Stadium Road, Varanasi', 'Digital Warrior', 'Digital Warrior', 'Active', true, 'Booth #95 (Sigra Stadium Complex)', 'BTH-095', 'Ward #9 - Sigra', '["Content Creation", "WhatsApp Broadcasts", "Graphic Design"]'::jsonb, 160, 54, 55, 99, '5 mins ago', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'),
      ('vol-106', 'Rohan Deshmukh', 'rohan.d@volunteers.in', '+91 97654 32109', 'Godowlia Chowk, Varanasi', 'Polling Day Agent', 'Polling Day Agent', 'On Leave', false, 'Booth #104 (Godowlia Girls School)', 'BTH-104', 'Ward #12 - Godowlia', '["ECI Form 10 Rules", "Mock Poll Protocol", "EVM Monitoring"]'::jsonb, 62, 14, 18, 78, '3 days ago', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80'),
      ('vol-107', 'Sunita Meena', 'sunita.m@volunteers.in', '+91 98112 34567', 'Cantonment Road, Varanasi', 'Ground Canvasser', 'Ground Canvasser', 'On Duty', true, 'Booth #61 (Cantonment Primary)', 'BTH-061', 'Ward #3 - Cantonment', '["Women Voter Group Meetings", "Household Surveys"]'::jsonb, 130, 38, 40, 95, 'Just now (GPS Live)', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80')
      ON CONFLICT (custom_id) DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status, is_active = EXCLUDED.is_active;
    `);
    console.log('  ✔ Volunteers master roster table seeded (7 volunteers with status, booth mapping, hours)');

    // 10. Tasks & Booth Tasks
    await client.query(`
      INSERT INTO tasks (campaign_id, title, description, assigned_booth_number, assigned_user_id, priority, status, deadline, completion_notes) VALUES
      (1, 'Door-to-Door Handloom Pamphlet Distribution', 'Distribute handloom worker welfare pamphlets in Godowlia Ward 12 households.', 104, ${volunteer1Id}, 'High', 'Completed', NOW() + INTERVAL '2 days', 'Covered 140 households. High enthusiasm among silk shop owners.'),
      (1, 'Youth Voter Registration Verification at BHU', 'Verify 50 new voter registration applications from hostel blocks 4 and 5.', 72, ${volunteer2Id}, 'High', 'In Progress', NOW() + INTERVAL '3 days', 'Completed 32 verifications so far.'),
      (1, 'Corner Meeting Setup at Madanpura Center', 'Arrange sound system, 100 chairs, and banners for candidate evening address.', 112, ${volunteer3Id}, 'Medium', 'Pending', NOW() + INTERVAL '4 days', NULL),
      (1, 'Senior Citizen & Differently-Abled Voter List Prep', 'Identify electors requiring wheelchair assistance or postal ballot support.', 108, ${volunteer4Id}, 'Medium', 'In Progress', NOW() + INTERVAL '5 days', NULL)
      ON CONFLICT DO NOTHING;

      INSERT INTO booth_tasks (campaign_id, booth_number, title, description, priority, status, assigned_to_user_id) VALUES
      (1, 104, 'Verify Form 6 Applications for New Residents', 'Audit 45 new voter inclusion receipts', 'high', 'Completed', ${volunteer1Id}),
      (1, 108, 'Install Candidate Bio Standee at Assi Crossing', 'Position near morning tea stalls', 'medium', 'In Progress', ${volunteer2Id}),
      (1, 112, 'Organize Weaver Community Dialogue Session', 'Host discussion on yarn subsidy delays', 'critical', 'Pending', ${volunteer3Id})
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Campaign tasks and booth action items seeded');

    // 11. Volunteer Attendance
    await client.query(`
      INSERT INTO volunteer_attendance (volunteer_id, candidate_id, booth_number, status, latitude, longitude, location_name) VALUES
      (${volunteer1Id}, ${candidateId}, 104, 'Present', 25.3176000, 82.9739000, 'Godowlia Crossing Booth #104'),
      (${volunteer2Id}, ${candidateId}, 108, 'Present', 25.2890000, 83.0068000, 'Assi Ghat Lane 4 Checkpoint'),
      (${volunteer3Id}, ${candidateId}, 112, 'Present', 25.3050000, 83.0010000, 'Madanpura Weavers Community Center'),
      (${volunteer4Id}, ${candidateId}, 61, 'Present', 25.3320000, 82.9850000, 'Cantonment Primary Center')
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Volunteer attendance logs with GPS geotags seeded');

    // 12. Rally Reports
    await client.query(`
      INSERT INTO rally_reports (submitted_by_user_id, campaign_id, rally_name, location, estimated_crowd, issues_faced) VALUES
      (${adminId}, 1, 'Madanpura Handloom Artisans Townhall', 'Madanpura Community Ground, Varanasi', 2400, 'Microphone battery backup required for late evening session'),
      (${adminId}, 1, 'Assi Ghat Youth Sankalp Sabha', 'Assi Ghat Main Steps, Varanasi', 4800, 'High crowd volume overflowed seating area; sound was clear across the ghat')
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Rally crowd estimation reports seeded');

    // 13. Voters CRM Database
    await client.query(`
      INSERT INTO voters (campaign_id, name, ward, booth_number, phone, support_status, issues_concerned, address, notes, assigned_volunteer_id) VALUES
      (1, 'Ramesh Chandra Verma', 'Ward 12 - Godowlia', 104, '+91 98390 11223', 'Strong Support', '["Electricity Tariff for Power Looms", "Clean Tap Water"]'::jsonb, 'House 42, Godowlia Main Bazar', 'Influential local shopkeeper; committed to rally attendance.', ${volunteer1Id}),
      (1, 'Fatima Khatoon', 'Ward 14 - Madanpura', 112, '+91 94150 33445', 'Strong Support', '["Silk Yarn Subsidies", "Women Health Clinic"]'::jsonb, 'Madanpura Weavers Lane 3', 'Organizer for local women artisan self-help group.', ${volunteer3Id}),
      (1, 'Dr. Shashikant Tripathi', 'Ward 5 - Assi Ghat', 108, '+91 98890 55667', 'Leaning', '["Heritage Conservation", "Traffic Congestion"]'::jsonb, 'Assi Ghat Road near BHU', 'Requested detailed manifesto copy on cultural tourism.', ${volunteer2Id}),
      (1, 'Harishanker Pandey', 'Ward 8 - Lanka', 72, '+91 94500 77889', 'Undecided', '["Potholes on Lanka Road", "Underground Parking"]'::jsonb, 'Lanka Crossing Shop #12', 'Follow-up scheduled with Ward Coordinator.', ${volunteer1Id}),
      (1, 'Sunil Kumar Yadav', 'Ward 12 - Godowlia', 104, '+91 99190 99001', 'Strong Support', '["Youth Sports Ground", "Government Job Notifications"]'::jsonb, 'Godowlia Ward 12', 'Enthusiastic first-time voter volunteer.', ${volunteer1Id})
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Voter database CRM entries seeded (5 categorized electors with tags)');

    // 14. Services Catalog
    await client.query(`
      INSERT INTO services (custom_id, title, description, category, features, price_info, is_active) VALUES
      ('srv-1', 'AI Election Campaign Strategy Engine', 'End-to-end data-backed campaign planning leveraging LLM demographic profiling and budget optimization.', 'Campaign Strategy', '["Week-by-week tactical roadmaps", "Dynamic budget allocation", "Voter demographic targeting", "Strengths & weaknesses analysis"]'::jsonb, '₹49,999 / campaign', true),
      ('srv-2', 'Digital Campaign & Social AI Suite', 'Generates Hindi, English & Hinglish social posts, WhatsApp broadcasts, speeches, and AI manifestos instantly.', 'Digital Campaigning', '["Multi-lingual AI speech generator", "Manifesto builder", "Social media post & hashtag creator", "A/B content variants"]'::jsonb, '₹29,999 / month', true),
      ('srv-3', 'Booth-Level Ground Volunteer Management', 'GPS-enabled volunteer check-ins, booth mapping, real-time rally crowd estimation, and task tracking.', 'Ground Operations', '["Booth coverage heatmaps", "Volunteer task assignment & tracking", "Attendance & geotagged reporting", "Offline Excel export"]'::jsonb, '₹39,999 / campaign', true),
      ('srv-4', 'Political Sentiment & Opposition Tracker', 'AI-powered social media sentiment monitoring, voter feedback telemetry, and opponent strategy intelligence.', 'Political Intelligence', '["Real-time sentiment score (-100 to +100)", "Opponent claim rebuttal alerts", "Survey data ingestion", "Custom executive reports"]'::jsonb, '₹59,999 / campaign', true)
      ON CONFLICT (custom_id) DO UPDATE SET title = EXCLUDED.title, price_info = EXCLUDED.price_info;
    `);
    console.log('  ✔ Public services catalog seeded (4 election modules)');

    // 15. Leads
    await client.query(`
      INSERT INTO leads (custom_id, name, email, phone, source, service_interest, message, status, assigned_to, notes) VALUES
      ('ld-1', 'Siddharth Rao', 'siddharth.rao@politico.in', '+91 98200 11223', 'Public Services Page', 'AI Election Campaign Strategy Engine', 'Preparing for upcoming State Assembly elections in Maharashtra. Need complete digital and ground deployment.', 'New', 'Rajesh Sharma (Admin)', 'Candidate team contacted; scheduled demo for Friday.'),
      ('ld-2', 'Kavita Chawla', 'kavita.c@campaignlead.org', '+91 97111 88990', 'Contact Form', 'Booth-Level Ground Volunteer Management', 'Looking to manage 1,200 booth workers across South Delhi constituency.', 'Contacted', 'Rajesh Sharma (Admin)', 'Called candidate office. Scheduled platform briefing.')
      ON CONFLICT (custom_id) DO UPDATE SET status = EXCLUDED.status;
    `);
    console.log('  ✔ Inbound client leads seeded');

    // 16. Notifications
    await client.query(`
      INSERT INTO notifications (user_id, type, title, message, is_read) VALUES
      (${candidateId}, 'success', 'Readiness Score Milestone', 'Your election readiness score reached 84/100 following booth volunteer additions.', false),
      (${candidateId}, 'info', 'Live Volunteer Check-in', 'Priya Sharma checked into Booth #108 (Assi Inter College).', false),
      (${candidateId}, 'warning', 'Booth Coverage Alert', 'Ward 18 outer booths are currently below 50% volunteer assignment.', true)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ System notifications seeded');

    // 17. Audit Logs
    await client.query(`
      INSERT INTO audit_logs (performed_by, user_email, role, action, ip_address, user_agent, details) VALUES
      ('Super Admin HQ', 'superadmin@aielection.in', 'super_admin', 'SYSTEM_BOOT_MIGRATION', '127.0.0.1', 'Node.js Engine', '{"event": "Full Neon PostgreSQL Schema Synced & Seeded"}'::jsonb),
      ('Rajesh Sharma (Admin)', 'admin@aielection.in', 'admin', 'VOLUNTEER_ROSTER_SYNC', '192.168.1.1', 'Chrome / macOS', '{"volunteersCount": 7, "activeStatus": "Live"}'::jsonb),
      ('Dr. Ananya Verma', 'ananya.verma@campaign.in', 'candidate', 'AI_SPEECH_GENERATED', '103.22.14.88', 'Safari / iOS', '{"topic": "Weaver Welfare Subsidies", "tokens": 850}'::jsonb)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Security audit logs seeded');

    // 18. Financial Transactions
    await client.query(`
      INSERT INTO financial_transactions (campaign_id, donor_name, donor_phone, donor_pan, amount, category, payment_method, status, eci_compliant, transaction_date) VALUES
      (1, 'Varanasi Silk Merchants Association', '+91 98390 99887', 'AAAPL1234C', 100000.00, 'Association Contribution', 'Bank Transfer (NEFT)', 'Completed', true, CURRENT_DATE - INTERVAL '3 days'),
      (1, 'Dr. Shashikant Tripathi', '+91 98890 55667', 'ABCDE5678F', 25000.00, 'Individual Donation', 'UPI', 'Completed', true, CURRENT_DATE - INTERVAL '2 days'),
      (1, 'Shri Rameshwar Gupta', '+91 94150 11223', 'FGHIJ9012K', 50000.00, 'Community Leader Donation', 'Cheque', 'Completed', true, CURRENT_DATE - INTERVAL '1 day'),
      (1, 'Youth for Ananya Micro-Fund', '+91 99190 44556', 'KLMNO3456P', 15000.00, 'Micro-Crowdfunding', 'UPI', 'Completed', true, CURRENT_DATE)
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Financial transactions & ECI-compliant donations seeded');

    // 19. AI Usage Logs
    await client.query(`
      INSERT INTO ai_usage_logs (user_id, user_name, tool_name, tool_type, input_tokens, output_tokens, estimated_cost_usd, cost_inr, status) VALUES
      (${candidateId}, 'Dr. Ananya Verma', 'AI Speech Generator', 'speech', 320, 850, 0.000585, 4.85, 'success'),
      (${candidateId}, 'Dr. Ananya Verma', 'AI Manifesto Builder', 'manifesto', 540, 1420, 0.001100, 9.12, 'success'),
      (${candidateId}, 'Dr. Ananya Verma', 'Opposition Counter Strategy', 'opposition', 290, 680, 0.000485, 4.02, 'success'),
      (${candidateId}, 'Dr. Ananya Verma', 'Social Post Generator', 'social', 180, 420, 0.000300, 2.49, 'success')
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ AI usage and token consumption logs seeded');

    // 20. Speeches & Content
    await client.query(`
      INSERT INTO speeches_content (user_id, title, type, content, topic, language, audience, tone) VALUES
      (${candidateId}, 'Reviving Varanasi Handloom Heritage & Power Subsidies', 'speech', 'प्रिय माताओं, बहनों और मेरे बुनकर भाइयों, काशी केवल एक शहर नहीं है—यह भारत की आत्मा है...', 'Weaver Welfare', 'Hindi', 'Handloom Artisans & Youth', 'Inspirational & Direct'),
      (${candidateId}, 'Clean Ghats, 24/7 Water & Zero Waterlogging Manifesto 2026', 'manifesto', 'Vision 2026: 1. Complete desilting of Assi and Varuna rivers within 180 days...', 'Urban Infrastructure', 'English', 'Urban Residents & Professionals', 'Authoritative')
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ✔ Campaign speech & manifesto library seeded');

    // ------------------------------------------------------------------------
    // SUMMARY OF ALL TABLES
    // ------------------------------------------------------------------------
    console.log('\n========================================================================');
    console.log('📊 VERIFYING RECORD COUNTS ACROSS ALL NEON TABLES:');
    console.log('========================================================================');

    const tablesToVerify = [
      'roles',
      'campaigns',
      'constituencies',
      'users',
      'campaign_settings',
      'readiness_inputs',
      'readiness_reports',
      'campaign_plans',
      'campaign_metrics',
      'booths',
      'volunteers',
      'tasks',
      'booth_tasks',
      'volunteer_attendance',
      'rally_reports',
      'voters',
      'services',
      'leads',
      'notifications',
      'audit_logs',
      'financial_transactions',
      'ai_usage_logs',
      'speeches_content'
    ];

    for (const tableName of tablesToVerify) {
      try {
        const countRes = await client.query(`SELECT COUNT(*) as count FROM ${tableName};`);
        const count = countRes.rows[0]?.count || 0;
        console.log(`  🔹 ${tableName.padEnd(25)} : ${count.toString().padStart(4)} rows`);
      } catch (err) {
        console.log(`  ❌ ${tableName.padEnd(25)} : ERROR (${err.message})`);
      }
    }

    console.log('========================================================================');
    console.log('🎉 ALL TABLES CREATED AND SEEDED SUCCESSFULLY IN NEON DATABASE!');
    console.log('========================================================================');
  } catch (error) {
    console.error('❌ Error during Neon DB migration & seeding:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedAllNeonTables()
  .then(() => {
    console.log('Script execution completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Fatal execution error:', err);
    process.exit(1);
  });
