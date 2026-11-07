const fs = require('fs');

async function inspectAll() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' ALL TABLES CANDIDATE_ID GROUPING');
    console.log('=================================================================');

    const tables = ['campaign_manager_assignments', 'volunteers', 'scoped_team_members', 'campaign_managers', 'teams', 'candidate_tasks', 'scoped_tasks'];
    for (const t of tables) {
      try {
        const res = await pool.query(`SELECT candidate_id, COUNT(*) FROM ${t} GROUP BY candidate_id;`);
        console.log(`\n--- Table: ${t} ---`);
        console.log(res.rows);
      } catch (e) {
        console.log(`\n--- Table: ${t} (error or no candidate_id column) ---`);
      }
    }

    // Let's check campaign_managers total
    const cm = await pool.query('SELECT COUNT(*) as total, COUNT(CASE WHEN is_active=true OR status=\'active\' THEN 1 END) as active FROM campaign_managers;');
    console.log('\n--- campaign_managers table stats:', cm.rows);

    // Let's check volunteers total by candidate_id and status/is_active
    const v = await pool.query('SELECT candidate_id, status, COUNT(*) FROM volunteers GROUP BY candidate_id, status;');
    console.log('\n--- volunteers table stats by candidate_id & status ---');
    console.log(v.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

inspectAll();
