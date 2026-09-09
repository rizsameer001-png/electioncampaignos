// scripts/seed-users.js
/**
 * Dedicated Users & Roles Seeding Engine
 * Seeds / Restores Superadmin, Campaign Admin, Candidate, and Volunteers
 * with pre-hashed 'Password@123' bcrypt credentials.
 */

import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const { Pool } = pg;

export async function seedUsersAndRoles(providedPool = null) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString && !providedPool) {
    console.error('❌ [SEED USERS] DATABASE_URL is not set.');
    process.exit(1);
  }

  const pool = providedPool || new Pool({
    connectionString,
    ssl: connectionString?.includes('sslmode=disable') ? false : { rejectUnauthorized: false }
  });

  const client = await pool.connect();

  try {
    console.log('🚀 [SEED USERS] Connecting to database...');

    // 1. Ensure Table and Columns Exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        permissions JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(50),
        avatar_url TEXT,
        role VARCHAR(50) DEFAULT 'volunteer' NOT NULL,
        role_id INTEGER REFERENCES roles(id),
        campaign_id INTEGER,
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
      ALTER TABLE users ADD COLUMN IF NOT EXISTS party_affiliation VARCHAR(150);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS user_code VARCHAR(50);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(100) DEFAULT 'Uttar Pradesh';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_candidate_id VARCHAR(100);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_candidate_name VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS social_media_links JSONB DEFAULT '{}'::jsonb;
    `);

    // 2. Seed Roles
    console.log('🌱 Seeding Roles...');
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

    // 3. Compute Real Bcrypt Hash for Password@123
    const defaultPassword = 'Password@123';
    const passwordHash = bcrypt.hashSync(defaultPassword, 10);
    console.log('🔒 Generated valid bcrypt hash for Password@123:', passwordHash);

    // 4. Seed / Upsert Core Accounts
    const usersToSeed = [
      {
        name: 'Super Admin HQ',
        email: 'superadmin@aielection.in',
        phone: '+919876543210',
        role: 'super_admin',
        role_id: 1,
        constituency: 'National HQ',
        party: 'Non-Partisan System Admin',
        user_code: 'SA-001'
      },
      {
        name: 'Rajesh Sharma (Admin)',
        email: 'admin@aielection.in',
        phone: '+919876543211',
        role: 'admin',
        role_id: 2,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'ADM-001'
      },
      {
        name: 'Amit Verma (Admin)',
        email: 'amit.v@election.in',
        phone: '+919876543212',
        role: 'admin',
        role_id: 2,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'ADM-002'
      },
      {
        name: 'Vikram Malhotra (General Admin)',
        email: 'vikram.m@election.in',
        phone: '+919876543213',
        role: 'admin',
        role_id: 2,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'ADM-003'
      },
      {
        name: 'Dr. Ananya Verma',
        email: 'ananya.verma@campaign.in',
        phone: '+919811223344',
        role: 'candidate',
        role_id: 3,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'CAND-001'
      },
      {
        name: 'Aarav Kumar',
        email: 'aarav.vns@volunteers.in',
        phone: '+919988776655',
        role: 'volunteer',
        role_id: 4,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'VOL-001'
      },
      {
        name: 'Priya Sharma',
        email: 'priya.s@volunteers.in',
        phone: '+919876512345',
        role: 'volunteer',
        role_id: 4,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'VOL-002'
      },
      {
        name: 'Mohd. Salim Ansari',
        email: 'salim.weaver@volunteers.in',
        phone: '+919123456789',
        role: 'volunteer',
        role_id: 4,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'VOL-003'
      },
      {
        name: 'Vikram Singh',
        email: 'vikram.singh@volunteers.in',
        phone: '+919415099887',
        role: 'volunteer',
        role_id: 4,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'VOL-004'
      },
      {
        name: 'Sunita Meena',
        email: 'sunita.m@volunteers.in',
        phone: '+919811234567',
        role: 'volunteer',
        role_id: 4,
        constituency: 'Varanasi',
        party: 'Independent / Progressive Front',
        user_code: 'VOL-005'
      },
      {
        name: 'Citizen Demo User',
        email: 'public@aielection.in',
        phone: '+919900112233',
        role: 'public',
        role_id: 5,
        constituency: 'Varanasi',
        party: 'None',
        user_code: 'PUB-001'
      }
    ];

    for (const u of usersToSeed) {
      await client.query(`
        INSERT INTO users (name, email, phone, role, role_id, constituency_name, party_affiliation, status, user_code, password_hash)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, $9)
        ON CONFLICT (email) DO UPDATE SET
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          role = EXCLUDED.role,
          role_id = EXCLUDED.role_id,
          constituency_name = EXCLUDED.constituency_name,
          party_affiliation = EXCLUDED.party_affiliation,
          status = 'active',
          user_code = EXCLUDED.user_code,
          password_hash = $9;
      `, [u.name, u.email, u.phone, u.role, u.role_id, u.constituency, u.party, u.user_code, passwordHash]);
    }

    // 5. Update any remaining active users without a valid password_hash
    await client.query(`
      UPDATE users SET password_hash = $1 WHERE password_hash IS NULL OR password_hash = '';
    `, [passwordHash]);

    const countRes = await client.query('SELECT COUNT(*) FROM users;');
    console.log(`✅ [SEED USERS] Successfully seeded/verified users! Total user count: ${countRes.rows[0].count}`);

    return { success: true, count: countRes.rows[0].count };
  } catch (err) {
    console.error('❌ [SEED USERS] Error seeding users:', err);
    throw err;
  } finally {
    client.release();
    if (!providedPool) {
      await pool.end();
    }
  }
}

// CLI execution
if (process.argv[1]?.endsWith('seed-users.js')) {
  seedUsersAndRoles()
    .then(r => {
      console.log('Done!', r);
      process.exit(0);
    })
    .catch(e => {
      console.error(e);
      process.exit(1);
    });
}
