// scripts/migrate-phase3-operational-schema.js
// Idempotent migration script for Phase 3 operational tables and indexes

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/election_campaign_db'
});

async function migrateOperationalSchema() {
  const client = await pool.connect();
  try {
    console.log('🚀 Starting Phase 3 Operational Schema Migration...');
    await client.query('BEGIN;');

    // 1. CAMPAIGN MANAGERS
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_managers (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255),
        candidate_id VARCHAR(255),
        campaign_id VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(255),
        avatar TEXT,
        designation VARCHAR(255),
        primary_designation VARCHAR(255),
        status VARCHAR(100) DEFAULT 'active',
        reporting_to VARCHAR(255),
        scope_type VARCHAR(100),
        scope_id VARCHAR(255),
        appointed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_cm_candidate_id ON campaign_managers(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_cm_campaign_id ON campaign_managers(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_cm_status ON campaign_managers(status);
    `);

    // 2. CAMPAIGN MANAGER ASSIGNMENTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_manager_assignments (
        id VARCHAR(255) PRIMARY KEY,
        manager_id VARCHAR(255),
        campaign_manager_id VARCHAR(255),
        campaign_id VARCHAR(255),
        candidate_id VARCHAR(255),
        candidate_name VARCHAR(255),
        candidate_party VARCHAR(255),
        constituency_id VARCHAR(255),
        constituency_name VARCHAR(255),
        title VARCHAR(255) NOT NULL,
        designation VARCHAR(255),
        purpose VARCHAR(255),
        operational_scope VARCHAR(255),
        operational_scope_label VARCHAR(255),
        operational_scope_details TEXT,
        scope_type VARCHAR(100),
        scope_id VARCHAR(255),
        booths_count INTEGER DEFAULT 0,
        wards_count INTEGER DEFAULT 0,
        team_count INTEGER DEFAULT 0,
        permissions JSONB DEFAULT '[]'::jsonb,
        metrics JSONB DEFAULT '{}'::jsonb,
        is_active BOOLEAN DEFAULT true,
        status VARCHAR(100) DEFAULT 'active',
        assigned_by VARCHAR(255),
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_cma_candidate_id ON campaign_manager_assignments(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_cma_campaign_id ON campaign_manager_assignments(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_cma_manager_id ON campaign_manager_assignments(manager_id);
    `);

    // 3. TEAMS & TEAM MEMBERS
    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id VARCHAR(255) PRIMARY KEY,
        campaign_id VARCHAR(255),
        candidate_id VARCHAR(255),
        manager_id VARCHAR(255),
        team_name VARCHAR(255) NOT NULL,
        designation VARCHAR(255),
        geographic_scope VARCHAR(255),
        scope_type VARCHAR(100),
        scope_id VARCHAR(255),
        lead_volunteer_id VARCHAR(255),
        member_count INTEGER DEFAULT 0,
        status VARCHAR(100) DEFAULT 'active',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_teams_candidate_id ON teams(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_teams_campaign_id ON teams(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_teams_manager_id ON teams(manager_id);

      CREATE TABLE IF NOT EXISTS scoped_team_members (
        id VARCHAR(255) PRIMARY KEY,
        candidate_id VARCHAR(255),
        campaign_id VARCHAR(255),
        assignment_id VARCHAR(255),
        manager_id VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        role VARCHAR(100) NOT NULL,
        phone VARCHAR(255),
        email VARCHAR(255),
        designation VARCHAR(255),
        scope_level VARCHAR(100),
        assigned_area VARCHAR(255),
        assigned_ward VARCHAR(255),
        assigned_booths JSONB DEFAULT '[]'::jsonb,
        booths_count INTEGER DEFAULT 0,
        wards_count INTEGER DEFAULT 0,
        status VARCHAR(100) DEFAULT 'Active',
        permissions JSONB DEFAULT '[]'::jsonb,
        metrics JSONB DEFAULT '{}'::jsonb,
        tasks_completed INTEGER DEFAULT 0,
        assigned_by JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS designation VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS scope_level VARCHAR(100);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_ward VARCHAR(255);
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booths JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS wards_count INTEGER DEFAULT 0;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS metrics JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS tasks_completed INTEGER DEFAULT 0;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_by JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

      CREATE INDEX IF NOT EXISTS idx_stm_candidate_id ON scoped_team_members(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_stm_manager_id ON scoped_team_members(manager_id);
    `);

    // 4. VOLUNTEERS
    await client.query(`
      CREATE TABLE IF NOT EXISTS volunteers (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255),
        candidate_id VARCHAR(255),
        campaign_id VARCHAR(255),
        team_id VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(255),
        email VARCHAR(255),
        address TEXT,
        assigned_area VARCHAR(255),
        assigned_ward VARCHAR(255),
        assigned_booth VARCHAR(255),
        assigned_booth_id VARCHAR(255),
        booth_preference VARCHAR(255),
        designation VARCHAR(255),
        role VARCHAR(100) DEFAULT 'volunteer',
        status VARCHAR(100) DEFAULT 'active',
        region VARCHAR(255),
        constituency_id VARCHAR(255),
        constituency_name VARCHAR(255),
        candidate_name VARCHAR(255),
        skills JSONB DEFAULT '[]'::jsonb,
        total_hours INTEGER DEFAULT 0,
        tasks_total INTEGER DEFAULT 0,
        tasks_completed INTEGER DEFAULT 0,
        attendance_rate INTEGER DEFAULT 100,
        avatar TEXT,
        recent_logs JSONB DEFAULT '[]'::jsonb,
        custom_id VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        last_active VARCHAR(255),
        is_deleted BOOLEAN DEFAULT false,
        deleted_at TIMESTAMP,
        deleted_by VARCHAR(255),
        deleted_by_role VARCHAR(100),
        joined_at VARCHAR(255) DEFAULT CURRENT_DATE::text,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_volunteers_candidate_id ON volunteers(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_volunteers_campaign_id ON volunteers(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_volunteers_team_id ON volunteers(team_id);
      CREATE INDEX IF NOT EXISTS idx_volunteers_status ON volunteers(status);
    `);

    // 5. TASKS
    await client.query(`
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS campaign_id_str VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS team_id VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_by VARCHAR(255);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS correction_requested_at TIMESTAMP;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_notes TEXT;

      CREATE INDEX IF NOT EXISTS idx_tasks_candidate_id ON tasks(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    `);

    // 6. ATTENDANCE TABLE
    await client.query(`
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

    // 7. TELEMETRY & GPS TRACKING
    await client.query(`
      CREATE TABLE IF NOT EXISTS telemetry (
        id VARCHAR(255) PRIMARY KEY,
        candidate_id VARCHAR(255) NOT NULL,
        campaign_id VARCHAR(255),
        team_id VARCHAR(255),
        volunteer_id VARCHAR(255) NOT NULL,
        volunteer_name VARCHAR(255),
        latitude NUMERIC(10, 6) NOT NULL,
        longitude NUMERIC(10, 6) NOT NULL,
        accuracy NUMERIC(8, 2) DEFAULT 5.0,
        speed_kmh NUMERIC(8, 2) DEFAULT 0.0,
        heading NUMERIC(8, 2) DEFAULT 0.0,
        battery_percentage NUMERIC(5, 2),
        activity_status VARCHAR(100) DEFAULT 'ACTIVE',
        event_type VARCHAR(100) DEFAULT 'LOCATION_UPDATE',
        metadata JSONB DEFAULT '{}'::jsonb,
        recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_telemetry_candidate_id ON telemetry(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_telemetry_campaign_id ON telemetry(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_telemetry_volunteer_id ON telemetry(volunteer_id);
      CREATE INDEX IF NOT EXISTS idx_telemetry_recorded_at ON telemetry(recorded_at DESC);
    `);

    // Ensure audit_logs has index
    await client.query(`
      ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_candidate_id ON audit_logs(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
    `);

    await client.query('COMMIT;');
    console.log('✅ Phase 3 Operational Schema Migration completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK;');
    console.error('❌ Migration error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrateOperationalSchema().then(() => process.exit(0)).catch(() => process.exit(1));
