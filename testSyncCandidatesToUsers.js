import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testSync() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    // 1. Sync candidates table into users table
    const syncCandRes = await client.query(`
      INSERT INTO users (
        name, email, phone, role, status, user_code,
        party_affiliation, state, constituency_name,
        assigned_candidate_id, assigned_candidate_name,
        created_at, updated_at
      )
      SELECT 
        c.candidate_name,
        LOWER(TRIM(COALESCE(NULLIF(c.user_id, ''), c.candidate_code, c.id) || '@voteris.in')),
        '+91 90000 00000',
        'candidate',
        CASE 
          WHEN LOWER(COALESCE(c.approval_status, 'approved')) = 'approved' AND LOWER(COALESCE(c.profile_status, 'active')) = 'active' THEN 'active'
          WHEN LOWER(COALESCE(c.approval_status, '')) = 'rejected' OR LOWER(COALESCE(c.profile_status, '')) = 'rejected' THEN 'rejected'
          WHEN LOWER(COALESCE(c.approval_status, '')) = 'suspended' OR LOWER(COALESCE(c.profile_status, '')) = 'suspended' THEN 'suspended'
          ELSE 'pending_approval'
        END,
        c.id,
        c.party_name,
        COALESCE(c.state, 'Uttar Pradesh'),
        COALESCE(c.constituency_name, 'Constituency Scope'),
        c.id,
        c.candidate_name,
        COALESCE(c.created_at, NOW()),
        NOW()
      FROM candidates c
      WHERE c.candidate_name IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM users u 
          WHERE u.user_code = c.id 
             OR u.user_code = c.candidate_code 
             OR CAST(u.id AS TEXT) = c.user_id
             OR (u.name = c.candidate_name AND u.role = 'candidate')
        )
      ON CONFLICT DO NOTHING;
    `);
    console.log('Candidates synced to users:', syncCandRes.rowCount);

    // 2. Sync candidate_nominations into candidates and users if missing
    const syncNomRes = await client.query(`
      INSERT INTO users (
        name, email, phone, role, status, user_code,
        party_affiliation, state, constituency_name,
        assigned_candidate_id, assigned_candidate_name,
        symbol_name, is_independent, created_at, updated_at
      )
      SELECT 
        n.candidate_name,
        LOWER(TRIM('nom_' || n.id || '@voteris.in')),
        '+91 90000 00000',
        'candidate',
        'active',
        'cand_nom_' || n.id,
        n.party_name,
        'Uttar Pradesh',
        COALESCE(n.nomination_number, 'Constituency Scope'),
        'cand_nom_' || n.id,
        n.candidate_name,
        n.symbol_allocated,
        n.is_independent,
        COALESCE(n.created_at, NOW()),
        NOW()
      FROM candidate_nominations n
      WHERE n.candidate_name IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM users u 
          WHERE u.name = n.candidate_name AND u.role = 'candidate'
        )
      ON CONFLICT DO NOTHING;
    `);
    console.log('Nominations synced to users:', syncNomRes.rowCount);

    // 3. Query resulting candidate users
    const candUsersRes = await client.query(`
      SELECT id, user_code, name, email, role, status, party_affiliation, state, constituency_name 
      FROM users 
      WHERE role = 'candidate' 
      ORDER BY id ASC;
    `);
    console.log('\n--- RESULTING CANDIDATE USERS ---');
    console.table(candUsersRes.rows);

    await client.query('ROLLBACK;'); // Dry run only
  } catch (err) {
    console.error('Test Sync Error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

testSync();
