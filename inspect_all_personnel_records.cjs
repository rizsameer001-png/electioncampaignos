const fs = require('fs');

async function inspectAllPersonnelRecords() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' ALL PERSONNEL RECORDS ACROSS ALL TABLES');
    console.log('=================================================================');

    const cm = await pool.query('SELECT id, name, email, role, primary_designation, status, is_active FROM campaign_managers;');
    console.log('\n--- campaign_managers (Total:', cm.rows.length, ') ---');
    cm.rows.forEach(r => console.log(r));

    const cma = await pool.query('SELECT id, manager_id, candidate_id, designation, status, is_active FROM campaign_manager_assignments;');
    console.log('\n--- campaign_manager_assignments (Total:', cma.rows.length, ') ---');
    cma.rows.forEach(r => console.log(r));

    const stmCounts = await pool.query('SELECT candidate_id, role, status, COUNT(*) FROM scoped_team_members GROUP BY candidate_id, role, status;');
    console.log('\n--- scoped_team_members summary ---');
    console.log(stmCounts.rows);

    const volCounts = await pool.query('SELECT candidate_id, status, COUNT(*) FROM volunteers GROUP BY candidate_id, status;');
    console.log('\n--- volunteers summary ---');
    console.log(volCounts.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

inspectAllPersonnelRecords();
