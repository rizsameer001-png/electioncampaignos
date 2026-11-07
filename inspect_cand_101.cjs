const fs = require('fs');

async function inspectCand101() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' INSPECTING cand-101 vs usr-cand-1789852392965 vs usr-cand-1789853241511');
    console.log('=================================================================');

    // 1. Candidate cand-101
    const c101 = await pool.query('SELECT * FROM candidates WHERE id = $1 OR candidate_code = $1;', ['cand-101']);
    console.log('Candidate cand-101:', c101.rows);

    // 2. Volunteers for cand-101
    const v101 = await pool.query('SELECT designation, status, COUNT(*) FROM volunteers WHERE candidate_id = $1 GROUP BY designation, status;', ['cand-101']);
    console.log('Volunteers for cand-101 breakdown:', v101.rows);

    // 3. Scoped team members for cand-101 or cand-1
    const stm101 = await pool.query('SELECT role, status, COUNT(*) FROM scoped_team_members WHERE candidate_id IN ($1, $2) GROUP BY role, status;', ['cand-101', 'cand-1']);
    console.log('Scoped team members for cand-101 / cand-1:', stm101.rows);

    // 4. Let's check total managers and volunteers across candidates
    const allCands = await pool.query('SELECT id, candidate_name, constituency_name, campaign_id FROM candidates;');
    console.log('All candidates in DB:');
    allCands.rows.forEach(c => console.log(c));

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

inspectCand101();
