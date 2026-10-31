import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function runAudit() {
  try {
    console.log('=== FORENSIC DATABASE RECORD AUDIT ===');
    
    // 1. Users table
    const usersCountRes = await pool.query(`
      SELECT role, status, COUNT(*) as count 
      FROM users 
      GROUP BY role, status 
      ORDER BY role, status;
    `);
    console.log('\n--- USERS TABLE (BY ROLE & STATUS) ---');
    console.table(usersCountRes.rows);

    // Candidate Users details
    const candidateUsersRes = await pool.query(`
      SELECT id, user_code, name, email, role, status, party_affiliation, state, constituency_name, is_independent, symbol_name 
      FROM users 
      WHERE role = 'candidate' 
      ORDER BY id DESC;
    `);
    console.log('\n--- CANDIDATE USERS (users table) ---');
    console.table(candidateUsersRes.rows);

    // 2. Candidates table
    const candidatesCountRes = await pool.query(`
      SELECT approval_status, profile_status, COUNT(*) as count 
      FROM candidates 
      GROUP BY approval_status, profile_status;
    `).catch(err => ({ error: err.message, rows: [] }));
    console.log('\n--- CANDIDATES TABLE ---');
    console.table(candidatesCountRes.rows);

    const candidatesListRes = await pool.query(`
      SELECT id, user_id, candidate_code, candidate_name, party_name, election_type, state, constituency_name, approval_status, profile_status 
      FROM candidates 
      ORDER BY id DESC;
    `).catch(err => ({ error: err.message, rows: [] }));
    console.log('\n--- CANDIDATES LIST ---');
    console.table(candidatesListRes.rows);

    // 3. Candidate Nominations table
    const nominationsCountRes = await pool.query(`
      SELECT lifecycle_stage, scrutiny_status, COUNT(*) as count 
      FROM candidate_nominations 
      GROUP BY lifecycle_stage, scrutiny_status;
    `).catch(err => ({ error: err.message, rows: [] }));
    console.log('\n--- CANDIDATE_NOMINATIONS TABLE ---');
    console.table(nominationsCountRes.rows);

    const nominationsListRes = await pool.query(`
      SELECT id, candidate_name, nomination_number, party_id, party_name, party_abbr, is_independent, symbol_allocated, lifecycle_stage, scrutiny_status, state_id, pc_id, ac_id 
      FROM candidate_nominations 
      ORDER BY id DESC 
      LIMIT 10;
    `).catch(err => ({ error: err.message, rows: [] }));
    console.log('\n--- CANDIDATE_NOMINATIONS SAMPLES (Top 10) ---');
    console.table(nominationsListRes.rows);

    // 4. Political Parties table
    const partiesRes = await pool.query(`
      SELECT id, party_code, name, abbr, symbol_name, is_active 
      FROM political_parties 
      ORDER BY id ASC;
    `).catch(err => ({ error: err.message, rows: [] }));
    console.log('\n--- POLITICAL PARTIES ---');
    console.table(partiesRes.rows);

  } catch (err) {
    console.error('Audit Error:', err);
  } finally {
    await pool.end();
  }
}

runAudit();
