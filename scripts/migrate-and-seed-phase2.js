// scripts/migrate-and-seed-phase2.js
/**
 * Idempotent PostgreSQL Migration & Seed Engine for Phase 2:
 * Candidates, Campaigns, Campaign Managers, Assignments, Teams, Volunteers
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export async function migrateAndSeedPhase2(providedPool = null) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString && !providedPool) {
    console.warn('[Phase 2 Seed] DATABASE_URL not configured');
    return { success: false };
  }

  const pool = providedPool || new Pool({
    connectionString,
    ssl: connectionString?.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  console.log('🚀 [Phase 2] Running Schema Migration & Idempotent Seeding...');

  try {
    // 1. Ensure candidates table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS candidates (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255),
        candidate_code VARCHAR(100),
        candidate_name VARCHAR(255) NOT NULL,
        party_id VARCHAR(100),
        party_name VARCHAR(255),
        election_type VARCHAR(100),
        state_id VARCHAR(100),
        state VARCHAR(255),
        district_id VARCHAR(100),
        pc_id VARCHAR(100),
        ac_id VARCHAR(100),
        ward_id VARCHAR(100),
        constituency_id VARCHAR(100),
        constituency_name VARCHAR(255),
        campaign_id VARCHAR(255),
        approval_status VARCHAR(50) DEFAULT 'approved',
        profile_status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE candidates ADD COLUMN IF NOT EXISTS constituency_id VARCHAR(100);
      ALTER TABLE candidates ADD COLUMN IF NOT EXISTS constituency_name VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_candidates_user_id ON candidates(user_id);
      CREATE INDEX IF NOT EXISTS idx_candidates_approval_status ON candidates(approval_status);
    `);

    // 2. Ensure campaigns table columns exist
    await client.query(`
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(255);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS campaign_name VARCHAR(255);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS campaign_code VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS election_type VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS state_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS district_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS pc_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS ac_id VARCHAR(100);
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS campaign_status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS budget NUMERIC(15,2);
      CREATE INDEX IF NOT EXISTS idx_campaigns_candidate_id ON campaigns(candidate_id);
    `);

    // 3. Ensure campaign_managers table columns exist
    await client.query(`
      ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(255);
      ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_campaign_managers_candidate_id ON campaign_managers(candidate_id);
    `);

    // 4. Ensure campaign_manager_assignments columns exist
    await client.query(`
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(255);
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS assigned_by VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_cma_candidate_id ON campaign_manager_assignments(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_cma_manager_id ON campaign_manager_assignments(manager_id);
      CREATE INDEX IF NOT EXISTS idx_cma_campaign_id ON campaign_manager_assignments(campaign_id);
    `);

    // 5. Ensure teams table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id VARCHAR(255) PRIMARY KEY,
        campaign_id VARCHAR(255),
        candidate_id VARCHAR(255),
        manager_id VARCHAR(255),
        team_name VARCHAR(255) NOT NULL,
        designation VARCHAR(255),
        geographic_scope VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_teams_campaign_id ON teams(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_teams_candidate_id ON teams(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_teams_manager_id ON teams(manager_id);
    `);

    // 6. Ensure volunteers columns exist
    await client.query(`
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(255);
      ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS team_id VARCHAR(255);
      CREATE INDEX IF NOT EXISTS idx_volunteers_candidate_id ON volunteers(candidate_id);
      CREATE INDEX IF NOT EXISTS idx_volunteers_campaign_id ON volunteers(campaign_id);
      CREATE INDEX IF NOT EXISTS idx_volunteers_team_id ON volunteers(team_id);
    `);

    // ------------------------------------------------------------------------
    // SEEDING (IDEMPOTENT)
    // ------------------------------------------------------------------------

    // A. Seed candidates
    await client.query(`
      INSERT INTO candidates (id, user_id, candidate_code, candidate_name, party_name, election_type, state, ac_id, constituency_id, campaign_id, approval_status, profile_status)
      VALUES
      ('usr-cand-1787300039192', '185', 'usr-cand-1787300039192', 'A syed', 'Aam Aadmi Party (AAP)', 'assembly', 'Delhi (NCT)', 'ac-dl-okhla-54', 'Okhla Assembly Constituency', 'camp-usr-cand-1787300039192', 'approved', 'active'),
      ('cand-002', '5', 'cand-002', 'Dr. Ananya Verma', 'Independent / Progressive Democratic Front', 'assembly', 'Uttar Pradesh', 'ac-vns-390', 'Varanasi Cantt.', 'camp-cand-002', 'approved', 'active'),
      ('cand-001', '1197', 'cand-001', 'Vikramaditya Roy', 'Progressive Democratic Front', 'lok_sabha', 'Delhi (NCT)', 'pc-delhi-01', 'New Delhi Parliamentary Constituency', 'camp-cand-001', 'approved', 'active')
      ON CONFLICT (id) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        candidate_name = EXCLUDED.candidate_name,
        party_name = EXCLUDED.party_name,
        election_type = EXCLUDED.election_type,
        state = EXCLUDED.state,
        campaign_id = EXCLUDED.campaign_id,
        updated_at = NOW();
    `);
    console.log('✓ Candidates seeded/verified');

    // B. Seed Campaigns
    await client.query(`
      SELECT setval('campaigns_id_seq', (SELECT COALESCE(MAX(id), 1) FROM campaigns));
    `).catch(() => {});

    await client.query(`
      UPDATE campaigns SET
        candidate_id = 'cand-002',
        campaign_name = COALESCE(campaign_name, title),
        campaign_code = 'camp-cand-002',
        election_type = 'assembly',
        campaign_status = 'active',
        budget = COALESCE(budget, budget_allocated)
      WHERE id = 1;
    `);

    const campACheck = await client.query("SELECT id FROM campaigns WHERE candidate_id = 'usr-cand-1787300039192' OR campaign_code = 'camp-usr-cand-1787300039192';");
    if (campACheck.rows.length === 0) {
      await client.query(`
        INSERT INTO campaigns (title, campaign_name, candidate_name, candidate_id, campaign_code, party_name, constituency_name, state_name, election_year, target_voters, budget_allocated, budget, status, campaign_status)
        VALUES ('A syed for Okhla 2026', 'A syed for Okhla 2026', 'A syed', 'usr-cand-1787300039192', 'camp-usr-cand-1787300039192', 'Aam Aadmi Party (AAP)', 'Okhla Assembly Constituency', 'Delhi (NCT)', 2026, 120000, 1500000.00, 1500000.00, 'active', 'active');
      `);
    } else {
      await client.query(`
        UPDATE campaigns SET
          candidate_id = 'usr-cand-1787300039192',
          campaign_name = 'A syed for Okhla 2026',
          title = 'A syed for Okhla 2026',
          campaign_code = 'camp-usr-cand-1787300039192',
          campaign_status = 'active'
        WHERE id = $1;
      `, [campACheck.rows[0].id]);
    }

    const campVikramCheck = await client.query("SELECT id FROM campaigns WHERE candidate_id = 'cand-001' OR campaign_code = 'camp-cand-001';");
    if (campVikramCheck.rows.length === 0) {
      await client.query(`
        INSERT INTO campaigns (title, campaign_name, candidate_name, candidate_id, campaign_code, party_name, constituency_name, state_name, election_year, target_voters, budget_allocated, budget, status, campaign_status)
        VALUES ('Vikramaditya Roy for New Delhi 2026', 'Vikramaditya Roy for New Delhi 2026', 'Vikramaditya Roy', 'cand-001', 'camp-cand-001', 'Progressive Democratic Front', 'New Delhi Parliamentary Constituency', 'Delhi (NCT)', 2026, 500000, 2500000.00, 2500000.00, 'active', 'active');
      `);
    }
    console.log('✓ Campaigns seeded/verified');

    // C. Campaign Manager Assignments
    await client.query(`
      UPDATE campaign_manager_assignments SET
        campaign_id = 'camp-cand-002',
        status = 'active'
      WHERE candidate_id = 'cand-002' AND (campaign_id IS NULL OR campaign_id = '');

      UPDATE campaign_manager_assignments SET
        campaign_id = 'camp-usr-cand-1787300039192',
        status = 'active'
      WHERE candidate_id = 'usr-cand-1787300039192' AND (campaign_id IS NULL OR campaign_id = '');

      UPDATE campaign_manager_assignments SET
        campaign_id = 'camp-cand-001',
        status = 'active'
      WHERE candidate_id = 'cand-001' AND (campaign_id IS NULL OR campaign_id = '');
    `);
    console.log('✓ Campaign Manager Assignments verified');

    // D. Seed Teams
    await client.query(`
      INSERT INTO teams (id, campaign_id, candidate_id, manager_id, team_name, designation, geographic_scope, status)
      VALUES
      ('team-okhla-01', 'camp-usr-cand-1787300039192', 'usr-cand-1787300039192', 'cm-rahul-kumar', 'Okhla Ground Force - Team Alpha', 'Ward & Booth Mobilization', 'Ward 188 (Zakir Nagar / Jamia)', 'active'),
      ('team-okhla-02', 'camp-usr-cand-1787300039192', 'usr-cand-1787300039192', 'cm-rahul-kumar', 'Okhla Digital & Youth Cell', 'Digital Outreach & Canvassing', 'Okhla AC', 'active'),
      ('team-vns-01', 'camp-cand-002', 'cand-002', 'cm-priya-sharma', 'Varanasi Cantt Outreach Unit', 'Door-to-Door Canvassing Team', 'North Zone (Wards 12-18)', 'active'),
      ('team-ls-01', 'camp-cand-001', 'cand-001', 'cm-rahul-kumar', 'New Delhi Parliamentary Central Unit', 'Parliamentary Coordination', 'AC 1: Kasturba Nagar', 'active')
      ON CONFLICT (id) DO UPDATE SET
        team_name = EXCLUDED.team_name,
        designation = EXCLUDED.designation,
        geographic_scope = EXCLUDED.geographic_scope,
        status = EXCLUDED.status,
        updated_at = NOW();
    `);
    console.log('✓ Teams seeded/verified');

    // E. Seed Volunteers with candidate_id, campaign_id, team_id
    await client.query(`
      INSERT INTO volunteers (id, candidate_id, campaign_id, team_id, name, phone, email, designation, role, status, region, assigned_booth, tasks_completed, attendance_rate)
      VALUES
      ('vol-okhla-01', 'usr-cand-1787300039192', 'camp-usr-cand-1787300039192', 'team-okhla-01', 'Farhan Khan', '+91 98111 22334', 'farhan.k@okhla.in', 'Booth Captain', 'Booth Captain', 'active', 'Ward 188 (Zakir Nagar)', 'Booth 101', 34, 95),
      ('vol-okhla-02', 'usr-cand-1787300039192', 'camp-usr-cand-1787300039192', 'team-okhla-01', 'Zoya Parveen', '+91 98111 22335', 'zoya.p@okhla.in', 'Field Volunteer', 'Field Volunteer', 'active', 'Ward 188 (Jamia Nagar)', 'Booth 102', 28, 92),
      ('vol-vns-01', 'cand-002', 'camp-cand-002', 'team-vns-01', 'Salim Ansari', '+91 98222 33445', 'salim.a@vns.in', 'Outreach Volunteer', 'Outreach Volunteer', 'active', 'Ward 12 (Nadesar)', 'Booth 12', 45, 96),
      ('vol-vns-02', 'cand-002', 'camp-cand-002', 'team-vns-01', 'Kavita Pandey', '+91 98222 33446', 'kavita.p@vns.in', 'Field Volunteer', 'Field Volunteer', 'active', 'Ward 14 (Chetganj)', 'Booth 15', 38, 90)
      ON CONFLICT (id) DO UPDATE SET
        candidate_id = EXCLUDED.candidate_id,
        campaign_id = EXCLUDED.campaign_id,
        team_id = EXCLUDED.team_id,
        name = EXCLUDED.name,
        designation = EXCLUDED.designation,
        status = EXCLUDED.status;
    `);
    console.log('✓ Volunteers seeded/verified');

    return { success: true };
  } finally {
    client.release();
    if (!providedPool) {
      await pool.end();
    }
  }
}

// Run directly if invoked from CLI
if (process.argv[1]?.endsWith('migrate-and-seed-phase2.js')) {
  migrateAndSeedPhase2().then(() => {
    console.log('🎉 Phase 2 Database Migration & Seeding Complete.');
    process.exit(0);
  }).catch(err => {
    console.error('💥 Phase 2 Migration Error:', err);
    process.exit(1);
  });
}
