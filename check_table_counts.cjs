const fs = require('fs');

async function checkCounts() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    const cmCount = await pool.query('SELECT COUNT(*) FROM campaign_managers;');
    console.log('campaign_managers count:', cmCount.rows[0].count);

    const cmAll = await pool.query('SELECT id, name, status, is_active FROM campaign_managers;');
    console.log('campaign_managers:', cmAll.rows);

    const stmCounts = await pool.query('SELECT candidate_id, role, status, COUNT(*) FROM scoped_team_members GROUP BY candidate_id, role, status;');
    console.log('scoped_team_members:', stmCounts.rows);

    const volCounts = await pool.query('SELECT candidate_id, status, COUNT(*) FROM volunteers GROUP BY candidate_id, status;');
    console.log('volunteers:', volCounts.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

checkCounts();
