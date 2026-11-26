import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('=== USERS for Suman Verma ===');
  const uRes = await pool.query(`
    SELECT * FROM users WHERE LOWER(name) LIKE '%suman%' OR LOWER(email) LIKE '%suman%';
  `);
  console.log('users:', uRes.rows);

  console.log('\n=== SCOPED TEAM MEMBERS for Suman Verma ===');
  const stmRes = await pool.query(`
    SELECT * FROM scoped_team_members WHERE LOWER(name) LIKE '%suman%' OR LOWER(email) LIKE '%suman%';
  `);
  console.log('scoped_team_members:', stmRes.rows);

  console.log('\n=== VOLUNTEERS for Suman Verma ===');
  const volRes = await pool.query(`
    SELECT * FROM volunteers WHERE LOWER(name) LIKE '%suman%' OR LOWER(email) LIKE '%suman%';
  `);
  console.log('volunteers:', volRes.rows);

  console.log('\n=== CAMPAIGN MANAGERS ===');
  const cmRes = await pool.query(`
    SELECT * FROM campaign_managers;
  `);
  console.log('campaign_managers:', cmRes.rows);

  console.log('\n=== CAMPAIGN MANAGER ASSIGNMENTS ===');
  const cmaRes = await pool.query(`
    SELECT * FROM campaign_manager_assignments;
  `);
  console.log('campaign_manager_assignments:', cmaRes.rows);

  console.log('\n=== CANDIDATE PROFILES columns & rows ===');
  const cpCols = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'candidate_profiles';
  `);
  console.log('candidate_profiles cols:', cpCols.rows.map(r => r.column_name));
  const cpRows = await pool.query(`SELECT * FROM candidate_profiles;`);
  console.log('candidate_profiles rows:', cpRows.rows);

  console.log('\n=== Any other table with Suman? ===');
  const tables = ['team_members', 'users', 'volunteers', 'scoped_team_members', 'campaign_managers', 'candidate_team_members', 'staff', 'members'];
  for (const t of tables) {
    try {
      const res = await pool.query(`SELECT * FROM ${t} WHERE CAST(to_jsonb(${t}) AS text) ILIKE '%suman%';`);
      if (res.rows.length > 0) {
        console.log(`Table ${t} matched suman:`, res.rows);
      }
    } catch (_) {}
  }

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
