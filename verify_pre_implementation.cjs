const fs = require('fs');

async function preImplVerify() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PRE-IMPLEMENTATION READ-ONLY VERIFICATION');
    console.log('=================================================================');

    // 1. Joined users and candidates
    const joined = await pool.query(`
      SELECT u.id as user_id, u.email, u.name as user_name, u.user_code, u.assigned_candidate_id,
             c.id as cand_id, c.user_id as cand_user_id, c.candidate_name, c.election_type, c.pc_id, c.ac_id, c.constituency_name
      FROM users u
      LEFT JOIN candidates c ON (c.user_id = u.id::text OR c.id = u.user_code OR c.candidate_code = u.user_code)
      WHERE u.id IN (13035, 13036) OR u.email IN ('540@voteris.in', '563@voteris.in', 'zbose@voteris.in');
    `);
    console.log('\n--- 1. Joined Users & Candidates ---');
    console.log(joined.rows);

    // 2. Workforce foreign key ownership check
    const cmaCount = await pool.query('SELECT candidate_id, COUNT(*) FROM campaign_manager_assignments GROUP BY candidate_id;');
    console.log('\n--- 2A. campaign_manager_assignments by candidate_id ---');
    console.log(cmaCount.rows);

    const stmCount = await pool.query('SELECT candidate_id, COUNT(*) FROM scoped_team_members GROUP BY candidate_id;');
    console.log('\n--- 2B. scoped_team_members by candidate_id ---');
    console.log(stmCount.rows);

    const volCount = await pool.query('SELECT candidate_id, COUNT(*) FROM volunteers GROUP BY candidate_id;');
    console.log('\n--- 2C. volunteers by candidate_id ---');
    console.log(volCount.rows);

    // Check unique personnel vs assignment rows
    const uniqueVolEmails = await pool.query('SELECT candidate_id, COUNT(DISTINCT email) as unique_emails, COUNT(*) as total_rows FROM volunteers GROUP BY candidate_id;');
    console.log('\n--- 2D. Unique personnel vs rows in volunteers ---');
    console.log(uniqueVolEmails.rows);

    // 3. Electoral PC check for Agra (PC-UP-18)
    const pcAgra = await pool.query('SELECT * FROM electoral_pcs WHERE pc_code = \'PC-UP-18\' OR name ILIKE \'agra\';');
    console.log('\n--- 3. Agra Electoral PC Record ---');
    console.log(pcAgra.rows);

    // 4. Check if zbose@voteris.in exists
    const checkZbose = await pool.query('SELECT id, email FROM users WHERE email = \'zbose@voteris.in\';');
    console.log('\n--- 4. Check if zbose@voteris.in exists ---');
    console.log(checkZbose.rows);

    await pool.end();
  } catch (err) {
    console.error('Error:', err);
    await pool.end();
  }
}

preImplVerify();
