// scripts/targeted-forensic-audit.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function audit() {
  console.log('=== PHASE 1: TARGETED READ-ONLY FORENSIC AUDIT (CANDIDATES SCHEMA) ===');
  
  const cols = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'candidates';
  `);
  console.log('Candidates table columns:', cols.rows.map(r => r.column_name));

  const sampleCandidates = await pool.query('SELECT * FROM candidates LIMIT 2;');
  console.log('Sample candidate records:', sampleCandidates.rows);

  await pool.end();
}

audit().catch(console.error);
