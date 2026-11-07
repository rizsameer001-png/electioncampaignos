const fs = require('fs');

async function checkCand101Details() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    const cma = await pool.query('SELECT * FROM campaign_manager_assignments WHERE candidate_id IN ($1, $2, $3);', ['cand-101', 'usr-cand-1789852392965', 'usr-cand-1789853241511']);
    console.log('Campaign Manager Assignments for cand-101 / A / B:', cma.rows);

    const stm = await pool.query('SELECT role, status, COUNT(*) FROM scoped_team_members WHERE candidate_id IN ($1, $2, $3) GROUP BY role, status;', ['cand-101', 'usr-cand-1789852392965', 'usr-cand-1789853241511']);
    console.log('Scoped team members breakdown for cand-101 / A / B:', stm.rows);

    const vol = await pool.query('SELECT designation, status, COUNT(*) FROM volunteers WHERE candidate_id IN ($1, $2, $3) GROUP BY designation, status;', ['cand-101', 'usr-cand-1789852392965', 'usr-cand-1789853241511']);
    console.log('Volunteers breakdown for cand-101 / A / B:', vol.rows);

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

checkCand101Details();
