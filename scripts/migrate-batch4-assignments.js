// scripts/migrate-batch4-assignments.js
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import pkg from 'pg';

const { Pool } = pkg;

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString === 'false' || connectionString === 'true') {
    console.log('[Batch 4 Migration] DATABASE_URL not set or inactive. Skipping live Neon DDL execution.');
    return;
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  const getCounts = async (client) => {
    const res = await client.query(`
      SELECT 'tasks' AS table_name, COUNT(*)::int AS row_count FROM tasks
      UNION ALL SELECT 'scoped_tasks', COUNT(*)::int FROM scoped_tasks
      UNION ALL SELECT 'task_evidence', COUNT(*)::int FROM task_evidence
      UNION ALL SELECT 'task_submissions', COUNT(*)::int FROM task_submissions
      UNION ALL SELECT 'volunteers', COUNT(*)::int FROM volunteers
      UNION ALL SELECT 'scoped_team_members', COUNT(*)::int FROM scoped_team_members
      UNION ALL SELECT 'campaign_manager_assignments', COUNT(*)::int FROM campaign_manager_assignments
      UNION ALL SELECT 'users', COUNT(*)::int FROM users
    `);
    return Object.fromEntries(res.rows.map(r => [r.table_name, r.row_count]));
  };

  const client = await pool.connect();
  try {
    const beforeCounts = await getCounts(client);
    console.log('[Batch 4 Migration] Row counts BEFORE:', JSON.stringify(beforeCounts));

    const sqlPath = path.join(process.cwd(), 'migrations', 'batch4_multi_volunteer_assignments.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');

    const afterCounts = await getCounts(client);
    console.log('[Batch 4 Migration] Row counts AFTER:', JSON.stringify(afterCounts));

    for (const tbl of Object.keys(beforeCounts)) {
      if (beforeCounts[tbl] !== afterCounts[tbl]) {
        throw new Error(`Integrity violation: row count changed for ${tbl} (${beforeCounts[tbl]} -> ${afterCounts[tbl]})`);
      }
    }

    const verifyCols = await client.query(`
      SELECT table_name, COUNT(*)::int AS col_count
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('task_assignments', 'task_assignment_history')
      GROUP BY table_name
      ORDER BY table_name;
    `);
    console.log('[Batch 4 Migration] New tables verified:', JSON.stringify(verifyCols.rows));
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('[Batch 4 Migration] Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
