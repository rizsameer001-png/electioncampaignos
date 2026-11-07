const fs = require('fs');

async function inspectAllPersonnel() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PERSONNEL INVENTORY AUDIT');
    console.log('=================================================================');

    // 1. Campaign Managers table
    const cms = await pool.query('SELECT id, name, email, role, primary_designation, status, is_active FROM campaign_managers;');
    console.log('\n--- campaign_managers table (Total:', cms.rows.length, ') ---');
    cms.rows.forEach(r => console.log(r));

    // 2. Campaign Manager Assignments
    const cmas = await pool.query('SELECT id, manager_id, candidate_id, designation, status, is_active FROM campaign_manager_assignments;');
    console.log('\n--- campaign_manager_assignments table (Total:', cmas.rows.length, ') ---');
    cmas.rows.forEach(r => console.log(r));

    // 3. Volunteers grouped by candidate_id and designation
    const vols = await pool.query('SELECT candidate_id, designation, status, COUNT(*) FROM volunteers GROUP BY candidate_id, designation, status;');
    console.log('\n--- volunteers breakdown by candidate_id, designation, status ---');
    console.log(vols.rows);

    // 4. Scoped Team Members grouped by candidate_id and role
    const stms = await pool.query('SELECT candidate_id, role, status, COUNT(*) FROM scoped_team_members GROUP BY candidate_id, role, status;');
    console.log('\n--- scoped_team_members breakdown by candidate_id, role, status ---');
    console.log(stms.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

inspectAllPersonnel();
