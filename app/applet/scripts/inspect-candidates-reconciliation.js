// scripts/inspect-candidates-reconciliation.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function inspectCandidates() {
  console.log('=== PHASE 3: CANDIDATE RECONCILIATION INSPECTION ===');
  
  const res = await pool.query(`
    SELECT id, user_id, candidate_code, candidate_name, constituency_name, approval_status, profile_status, created_at 
    FROM candidates;
  `);

  console.log(`Found ${res.rows.length} candidates in candidates table:`);
  console.table(res.rows);

  const cpRes = await pool.query('SELECT * FROM candidate_profiles LIMIT 5;').catch(() => ({ rows: [] }));
  console.log('Sample candidate_profiles:', cpRes.rows);

  await pool.end();
}

inspectCandidates().catch(console.error);
