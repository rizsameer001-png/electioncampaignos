const fs = require('fs');

async function inspectWorkforce() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PHASE 1: WORKFORCE INVENTORY & DISCREPANCY RECONCILIATION');
    console.log('=================================================================');

    // 1. Total campaign_managers table
    const cmTotal = await pool.query('SELECT COUNT(*) FROM campaign_managers;');
    console.log('\n--- 1. campaign_managers table total:', cmTotal.rows[0].count);

    // 2. Total campaign_manager_assignments table grouped by candidate_id and status
    const cmaGroup = await pool.query('SELECT candidate_id, status, is_active, COUNT(*) FROM campaign_manager_assignments GROUP BY candidate_id, status, is_active;');
    console.log('\n--- 2. campaign_manager_assignments grouping ---');
    console.log(cmaGroup.rows);

    // 3. Total volunteers table grouped by candidate_id and status
    const volGroup = await pool.query('SELECT candidate_id, status, COUNT(*) FROM volunteers GROUP BY candidate_id, status;');
    console.log('\n--- 3. volunteers table grouping ---');
    console.log(volGroup.rows);

    // 4. Total scoped_team_members table grouped by candidate_id and role
    const stmGroup = await pool.query('SELECT candidate_id, role, COUNT(*) FROM scoped_team_members GROUP BY candidate_id, role;');
    console.log('\n--- 4. scoped_team_members table grouping ---');
    console.log(stmGroup.rows);

    // 5. Let's check all records where candidate_id is null, or points to 540, 563, usr-cand-1789853241511, usr-cand-1789852392965, 13035, 13036
    const allCmas = await pool.query('SELECT * FROM campaign_manager_assignments;');
    console.log('\n--- 5. All campaign_manager_assignments rows (total:', allCmas.rows.length, ') ---');
    allCmas.rows.forEach(r => console.log(r));

    const volCount = await pool.query('SELECT COUNT(*) FROM volunteers;');
    console.log('\n--- 6. Total volunteers count:', volCount.rows[0].count);

    const stmCount = await pool.query('SELECT COUNT(*) FROM scoped_team_members;');
    console.log('\n--- 7. Total scoped_team_members count:', stmCount.rows[0].count);

    await pool.end();
  } catch (err) {
    console.error('Error:', err);
    await pool.end();
  }
}

inspectWorkforce();
