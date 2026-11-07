const fs = require('fs');

async function auditZBose() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' Z BOSE & AGRA PC-UP-18 READ-ONLY FORENSIC AUDIT');
    console.log('=================================================================');

    // 1. Inspect users for 540@voteris.in and 563@voteris.in
    const usersRes = await pool.query(`
      SELECT id, name, email, role, status, user_code, constituency_name, party_affiliation 
      FROM users 
      WHERE email IN ('540@voteris.in', '563@voteris.in', 'zbose@voteris.in');
    `);
    console.log('\n--- 1. Users Records ---');
    console.log(usersRes.rows);

    // 2. Inspect candidates for user_id 540 and 563 or candidate codes
    const candsRes = await pool.query(`
      SELECT * FROM candidates 
      WHERE user_id IN ('540', '563', '13035', '13036') OR id IN ('usr-cand-1789852392965', 'usr-cand-1789853241511');
    `);
    console.log('\n--- 2. Candidates Records ---');
    candsRes.rows.forEach(c => console.log(c));

    // 3. Inspect campaigns for candidate IDs or campaign codes
    const campsRes = await pool.query(`
      SELECT * FROM campaigns 
      WHERE candidate_id IN ('usr-cand-1789852392965', 'usr-cand-1789853241511', '540', '563') OR campaign_code IN ('camp-lko-174', 'camp-agr-087');
    `);
    console.log('\n--- 3. Campaigns Records ---');
    campsRes.rows.forEach(cp => console.log(cp));

    // 4. Inspect electoral_pcs for Agra (PC-UP-18 or pc_code or name)
    const pcRes = await pool.query(`
      SELECT * FROM electoral_pcs 
      WHERE name ILIKE '%agra%' OR pc_code ILIKE '%18%' OR id::text ILIKE '%18%';
    `);
    console.log('\n--- 4. Electoral PCs (Agra PC-UP-18) ---');
    console.log(pcRes.rows);

    // 5. Inspect candidate_candidacies if table exists
    try {
      const ccRes = await pool.query('SELECT * FROM candidate_candidacies WHERE candidate_id IN (\'usr-cand-1789852392965\', \'usr-cand-1789853241511\');');
      console.log('\n--- 5. Candidate Candidacies ---');
      console.log(ccRes.rows);
    } catch (e) {
      console.log('\n--- 5. candidate_candidacies table not present or empty ---');
    }

    await pool.end();
  } catch (err) {
    console.error('Audit error:', err);
    await pool.end();
  }
}

auditZBose();
