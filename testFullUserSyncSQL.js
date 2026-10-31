import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runTestSync() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    // 1. Sync volunteers
    await client.query(`
      INSERT INTO users (
        name, email, phone, role, role_id, constituency_name, status, user_code,
        assigned_candidate_id, assigned_candidate_name, password_hash, created_at, updated_at
      )
      SELECT 
        v.name,
        LOWER(TRIM(v.email)),
        v.phone,
        'volunteer',
        4,
        COALESCE(v.constituency_name, v.ward, 'Constituency Scope'),
        CASE 
          WHEN LOWER(COALESCE(v.status, 'active')) IN ('active', 'approved', 'verified') THEN 'active'
          ELSE LOWER(COALESCE(v.status, 'active'))
        END,
        v.id,
        v.candidate_id,
        v.candidate_name,
        '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm',
        COALESCE(v.created_at, NOW()),
        NOW()
      FROM volunteers v
      WHERE v.email IS NOT NULL AND TRIM(v.email) != ''
        AND NOT EXISTS (
          SELECT 1 FROM users u WHERE LOWER(TRIM(u.email)) = LOWER(TRIM(v.email))
        )
      ON CONFLICT (email) DO NOTHING;
    `);

    // 2. Sync scoped_team_members
    await client.query(`
      INSERT INTO users (
        name, email, phone, role, role_id, constituency_name, status, user_code,
        assigned_candidate_id, assigned_candidate_name, password_hash, created_at, updated_at
      )
      SELECT 
        tm.name,
        LOWER(TRIM(tm.email)),
        tm.phone,
        CASE WHEN tm.role = 'campaign_manager' THEN 'campaign_manager' ELSE 'volunteer' END,
        CASE WHEN tm.role = 'campaign_manager' THEN 2 ELSE 4 END,
        COALESCE(tm.ward, tm.assigned_scope, 'Constituency Scope'),
        CASE WHEN LOWER(COALESCE(tm.status, 'active')) IN ('active', 'approved', 'verified') THEN 'active' ELSE LOWER(COALESCE(tm.status, 'active')) END,
        COALESCE(tm.member_id, tm.id),
        tm.candidate_id,
        tm.candidate_name,
        '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm',
        COALESCE(tm.created_at, NOW()),
        NOW()
      FROM scoped_team_members tm
      WHERE tm.email IS NOT NULL AND TRIM(tm.email) != ''
        AND NOT EXISTS (
          SELECT 1 FROM users u WHERE LOWER(TRIM(u.email)) = LOWER(TRIM(tm.email))
        )
      ON CONFLICT (email) DO NOTHING;
    `);

    // 3. Sync candidates table into users table
    await client.query(`
      INSERT INTO users (
        name, email, phone, role, status, user_code,
        party_affiliation, state, constituency_name,
        assigned_candidate_id, assigned_candidate_name,
        password_hash, created_at, updated_at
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
        '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm',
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

    // 4. Sync candidate_nominations into users table
    await client.query(`
      INSERT INTO users (
        name, email, phone, role, status, user_code,
        party_affiliation, state, constituency_name,
        assigned_candidate_id, assigned_candidate_name,
        symbol_name, is_independent, password_hash, created_at, updated_at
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
        '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm',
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

    // 5. Update existing candidate status in users table
    await client.query(`
      UPDATE users u
      SET 
        status = CASE 
          WHEN LOWER(COALESCE(c.approval_status, 'approved')) = 'approved' AND LOWER(COALESCE(c.profile_status, 'active')) = 'active' THEN 'active'
          WHEN LOWER(COALESCE(c.approval_status, '')) = 'rejected' OR LOWER(COALESCE(c.profile_status, '')) = 'rejected' THEN 'rejected'
          WHEN LOWER(COALESCE(c.approval_status, '')) = 'suspended' OR LOWER(COALESCE(c.profile_status, '')) = 'suspended' THEN 'suspended'
          ELSE 'pending_approval'
        END,
        constituency_name = COALESCE(NULLIF(u.constituency_name, ''), c.constituency_name),
        party_affiliation = COALESCE(NULLIF(u.party_affiliation, ''), c.party_name),
        state = COALESCE(NULLIF(u.state, ''), c.state),
        updated_at = NOW()
      FROM candidates c
      WHERE (u.user_code = c.id OR u.user_code = c.candidate_code OR CAST(u.id AS TEXT) = c.user_id)
        AND u.role = 'candidate';
    `);

    await client.query('COMMIT;');

    const res = await pool.query(`SELECT id, user_code, name, email, role, status, party_affiliation, state, constituency_name FROM users WHERE role = 'candidate' ORDER BY id;`);
    console.log('Final Candidate Users Count:', res.rows.length);
    console.table(res.rows);
  } catch (err) {
    await client.query('ROLLBACK;');
    console.error('Error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

runTestSync();
