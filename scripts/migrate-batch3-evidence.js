// scripts/migrate-batch3-evidence.js
import fs from 'fs';
import path from 'path';
import pkg from 'pg';
const { Pool } = pkg;

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString === 'false' || connectionString === 'true') {
    console.log('[Batch 3 Migration] DATABASE_URL not set or inactive. Skipping live Neon DDL execution.');
    return;
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    const sqlPath = path.join(process.cwd(), 'migrations', 'batch3_task_evidence_and_submissions.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('[Batch 3 Migration] Executing evidence and submissions migration on Neon PostgreSQL...');
    await pool.query(sql);
    console.log('[Batch 3 Migration] Successfully applied Batch 3 tables and indexes.');
  } catch (err) {
    console.error('[Batch 3 Migration] Migration error:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
