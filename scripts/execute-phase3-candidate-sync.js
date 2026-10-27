// scripts/execute-phase3-candidate-sync.js
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function syncCandidates() {
  console.log('=== PHASE 3: CANDIDATE RECONCILIATION & SYNC ===');
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    // 1. Fetch all candidates and join with candidate_profiles to get verified emails
    const res = await client.query(`
      SELECT c.id as cand_table_id, c.candidate_code, c.candidate_name, c.constituency_name,
             cp.contact, cp.id as profile_id
      FROM candidates c
      LEFT JOIN candidate_profiles cp ON (cp.user_id = c.user_id OR cp.id = c.id OR cp.user_id = c.candidate_code);
    `);

    console.log(`Found ${res.rows.length} candidate records for reconciliation.`);
    
    const reconciliationMap = [];
    const tempPassword = process.env.INITIAL_CANDIDATE_PASSWORD || 'Candidate@321';
    const passwordHash = bcrypt.hashSync(tempPassword, 10);

    for (const row of res.rows) {
      let email = null;
      if (row.contact) {
        try {
          const contactObj = typeof row.contact === 'string' ? JSON.parse(row.contact) : row.contact;
          email = contactObj?.email;
        } catch (_) {}
      }

      if (!email) {
        // Fallback or skip unverified emails as instructed ("Do not invent email addresses")
        console.warn(`⚠️ Candidate ${row.candidate_name} (${row.cand_table_id}) has no verified email in candidate_profiles. Skipping automatic user provisioning.`);
        continue;
      }

      email = email.trim().toLowerCase();
      reconciliationMap.push({
        candidateId: row.cand_table_id,
        candidateCode: row.candidate_code,
        name: row.candidate_name,
        email: email,
        constituency: row.constituency_name
      });

      // Check if user already exists in users table
      const existingUser = await client.query(
        'SELECT id, email, role FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1));',
        [email]
      );

      if (existingUser.rows.length > 0) {
        const u = existingUser.rows[0];
        console.log(`User already exists for email ${email} (ID: ${u.id}, Role: ${u.role}). Updating role to candidate if needed.`);
        await client.query(
          `UPDATE users SET role = 'candidate', role_id = 3, user_code = $1, constituency_name = COALESCE(NULLIF(constituency_name, ''), $2), updated_at = NOW() WHERE id = $3;`,
          [row.candidate_code || row.cand_table_id, row.constituency_name, u.id]
        );
      } else {
        console.log(`Provisioning new user record for candidate ${row.candidate_name} (${email})...`);
        await client.query(
          `INSERT INTO users (name, email, role, role_id, constituency_name, status, user_code, password_hash, created_at, updated_at)
           VALUES ($1, $2, 'candidate', 3, $3, 'active', $4, $5, NOW(), NOW())
           ON CONFLICT (email) DO UPDATE SET role = 'candidate', role_id = 3, updated_at = NOW();`,
          [row.candidate_name, email, row.constituency_name || 'Constituency Scope', row.candidate_code || row.cand_table_id, passwordHash]
        );
      }
    }

    console.log('Reconciliation & Synchronization Report:');
    console.table(reconciliationMap);

    await client.query('COMMIT;');
    console.log('✅ Phase 3 Candidate reconciliation and sync completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('❌ Phase 3 sync error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

syncCandidates();
