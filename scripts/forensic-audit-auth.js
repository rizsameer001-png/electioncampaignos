// scripts/forensic-audit-auth.js
import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const { Pool } = pg;

async function audit() {
  console.log('=================================================================');
  console.log('PHASE 1: READ-ONLY FORENSIC AUDIT — AUTHENTICATION & DATABASE');
  console.log('=================================================================');

  // 1. Check env files presence
  console.log('Checking .env and .env.local files:');
  console.log('  - .env exists:', fs.existsSync('.env'));
  console.log('  - .env.local exists:', fs.existsSync('.env.local'));

  // 2. Inspect DATABASE_URL in environment
  const dbUrl = process.env.DATABASE_URL;
  console.log('DATABASE_URL present:', Boolean(dbUrl));
  if (dbUrl) {
    // Redacted DB host/dbname check
    const sanitizedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@');
    console.log('DATABASE_URL connection target:', sanitizedUrl);
  }

  const pool = new Pool({
    connectionString: dbUrl,
    ssl: dbUrl?.includes('sslmode=disable') ? false : undefined,
    connectionTimeoutMillis: 5000
  });

  try {
    const client = await pool.connect();
    console.log('Database connection: SUCCESS');

    // 3. Inspect database version & current user/db name
    const dbInfo = await client.query('SELECT current_database(), current_user, version();');
    console.log('Connected DB:', dbInfo.rows[0]);

    // 4. Inspect users table for aftabsyyed007@gmail.com and candidates
    const adminCheck = await client.query(
      'SELECT id, name, email, role, status, constituency_name, created_at FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1));',
      ['aftabsyyed007@gmail.com']
    );
    console.log('Super Admin aftabsyyed007@gmail.com records found:', adminCheck.rows);

    // 5. Inspect candidate accounts
    const candCheck = await client.query(
      'SELECT id, name, email, role, status FROM users WHERE role = $1 LIMIT 5;',
      ['candidate']
    );
    console.log('Candidate user records found (limit 5):', candCheck.rows);

    // 6. Inspect candidates table
    const candTableCheck = await client.query('SELECT COUNT(*) FROM candidates;');
    console.log('Total records in candidates table:', candTableCheck.rows[0].count);

    client.release();
  } catch (err) {
    console.error('Database forensic audit error:', err.message);
  } finally {
    await pool.end();
  }
}

audit();
