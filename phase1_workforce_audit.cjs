const fs = require('fs');

async function phase1Audit() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PHASE 1: WORKFORCE INVENTORY & OWNERSHIP AUDIT');
    console.log('=================================================================');

    // 1. Check campaign_manager_assignments candidate_id distribution
    const cmaRes = await pool.query(`
      SELECT candidate_id, COUNT(*) as total_assignments,
             COUNT(CASE WHEN is_active = true OR status = 'active' THEN 1 END) as active_count
      FROM campaign_manager_assignments
      GROUP BY candidate_id;
    `);
    console.log('\n--- Campaign Manager Assignments by Candidate ID ---');
    console.log(cmaRes.rows);

    // 2. Check volunteers candidate_id distribution
    const volRes = await pool.query(`
      SELECT candidate_id, COUNT(*) as total_volunteers,
             COUNT(CASE WHEN status ILIKE '%active%' OR status IS NULL OR is_deleted = false THEN 1 END) as active_count
      FROM volunteers
      GROUP BY candidate_id;
    `);
    console.log('\n--- Volunteers by Candidate ID ---');
    console.log(volRes.rows);

    // 3. Check scoped_team_members candidate_id distribution
    const stmRes = await pool.query(`
      SELECT candidate_id, role, COUNT(*) as count
      FROM scoped_team_members
      GROUP BY candidate_id, role;
    `);
    console.log('\n--- Scoped Team Members by Candidate ID & Role ---');
    console.log(stmRes.rows);

    // 4. Check campaign_managers table total and statuses
    const cmRes = await pool.query(`
      SELECT status, is_active, COUNT(*) 
      FROM campaign_managers 
      GROUP BY status, is_active;
    `);
    console.log('\n--- Campaign Managers Table Status/Active Breakdown ---');
    console.log(cmRes.rows);

    // 5. Total count of campaign_managers
    const cmTotal = await pool.query('SELECT COUNT(*) FROM campaign_managers;');
    console.log('Total campaign_managers rows:', cmTotal.rows[0].count);

    // 6. Total count of volunteers
    const volTotal = await pool.query('SELECT COUNT(*) FROM volunteers;');
    console.log('Total volunteers rows:', volTotal.rows[0].count);

    await pool.end();
  } catch (err) {
    console.error('Audit error:', err);
    await pool.end();
  }
}

phase1Audit();
