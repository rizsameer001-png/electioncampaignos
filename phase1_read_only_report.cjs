const fs = require('fs');

async function phase1Report() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PHASE 1: READ-ONLY PERSONNEL INVENTORY & OWNERSHIP AUDIT');
    console.log('=================================================================');

    // 1. Campaign Manager Assignments currently under usr-cand-1789853241511 (540 / candidate B)
    const cma = await pool.query(`
      SELECT cma.id, cma.manager_id, cma.candidate_id, cma.designation, cma.status, cma.is_active,
             cm.name, cm.email, cm.primary_designation
      FROM campaign_manager_assignments cma
      LEFT JOIN campaign_managers cm ON cma.manager_id = cm.id
      WHERE cma.candidate_id = 'usr-cand-1789853241511';
    `);
    console.log('\n--- Campaign Manager Assignments currently under usr-cand-1789853241511 ---');
    cma.rows.forEach(r => console.log(r));

    // 2. Scoped team members under usr-cand-1789853241511
    const stm = await pool.query(`
      SELECT role, status, COUNT(*) 
      FROM scoped_team_members 
      WHERE candidate_id = 'usr-cand-1789853241511' 
      GROUP BY role, status;
    `);
    console.log('\n--- Scoped Team Members under usr-cand-1789853241511 ---');
    console.log(stm.rows);

    // 3. Volunteers under usr-cand-1789853241511
    const vol = await pool.query(`
      SELECT designation, status, COUNT(*) 
      FROM volunteers 
      WHERE candidate_id = 'usr-cand-1789853241511' 
      GROUP BY designation, status;
    `);
    console.log('\n--- Volunteers under usr-cand-1789853241511 ---');
    console.log(vol.rows);

    // 4. Check if there are any records under usr-cand-1789852392965 (Candidate A)
    const cmaA = await pool.query('SELECT COUNT(*) FROM campaign_manager_assignments WHERE candidate_id = $1;', ['usr-cand-1789852392965']);
    const volA = await pool.query('SELECT COUNT(*) FROM volunteers WHERE candidate_id = $1;', ['usr-cand-1789852392965']);
    const stmA = await pool.query('SELECT COUNT(*) FROM scoped_team_members WHERE candidate_id = $1;', ['usr-cand-1789852392965']);
    console.log('\n--- Current counts for Candidate A (usr-cand-1789852392965) ---');
    console.log('Manager assignments:', cmaA.rows[0].count);
    console.log('Volunteers:', volA.rows[0].count);
    console.log('Scoped team members:', stmA.rows[0].count);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

phase1Report();
