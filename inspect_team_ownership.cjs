const fs = require('fs');

async function runAudit() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' PHASE 1: READ-ONLY TEAM OWNERSHIP FORENSIC AUDIT');
    console.log('=================================================================');

    // 1. Inspect campaigns table
    const camps = await pool.query('SELECT id, campaign_code, title, candidate_id, election_type FROM campaigns;');
    console.log('\n--- Campaigns ---');
    camps.rows.forEach(cp => console.log(cp));

    // 2. Inspect campaign_manager_assignments & campaign_managers
    const mgrAssignments = await pool.query(`
      SELECT cma.*, cm.name as mgr_name, cm.email as mgr_email, cm.phone as mgr_phone, cm.primary_designation as mgr_desig
      FROM campaign_manager_assignments cma
      LEFT JOIN campaign_managers cm ON cma.manager_id = cm.id;
    `);
    console.log('\n--- Campaign Manager Assignments ---');
    console.log(`Total manager assignments: ${mgrAssignments.rows.length}`);
    mgrAssignments.rows.forEach((m, idx) => {
      console.log(`[Mgr Assignment ${idx+1}] ID: ${m.id}, ManagerID: ${m.manager_id}, Name: ${m.mgr_name}, Email: ${m.mgr_email}, CandidateID: ${m.candidate_id}, Scope: ${m.operational_scope_details}, Status: ${m.status || (m.is_active ? 'active' : 'inactive')}`);
    });

    // 3. Inspect volunteers table for Candidate A / B IDs ('usr-cand-1789852392965', 'usr-cand-1789853241511') or similar
    const volunteers = await pool.query(`
      SELECT * FROM volunteers WHERE candidate_id IN ('usr-cand-1789852392965', 'usr-cand-1789853241511', '13035', '540', '563') OR candidate_id LIKE '%178985%' OR constituency_name ILIKE '%lucknow%' OR constituency_name ILIKE '%agra%' OR ward ILIKE '%dashashwamedh%' OR ward ILIKE '%central%';
    `);
    console.log('\n--- Volunteers (Matching Z Basu / Lucknow / Agra / Test) ---');
    console.log(`Matching volunteers count: ${volunteers.rows.length}`);
    volunteers.rows.forEach((v, idx) => {
      console.log(`[Vol ${idx+1}] ID: ${v.id}, Name: ${v.name}, Email: ${v.email}, CandidateID: ${v.candidate_id}, CampaignID: ${v.campaign_id}, Constituency: ${v.constituency_name}, Ward: ${v.ward}, Booth: ${v.assigned_booth}, Designation: ${v.designation}, Status: ${v.status}`);
    });

    // Volunteers count grouped by candidate_id
    const volDist = await pool.query(`
      SELECT candidate_id, COUNT(*) as count 
      FROM volunteers 
      GROUP BY candidate_id;
    `);
    console.log('\n--- Volunteers Count by Candidate ID ---');
    console.log(volDist.rows);

    // Scoped team members grouped by candidate_id
    const smDist = await pool.query(`
      SELECT candidate_id, COUNT(*) as count 
      FROM scoped_team_members 
      GROUP BY candidate_id;
    `);
    console.log('\n--- Scoped Team Members Count by Candidate ID ---');
    console.log(smDist.rows);

    const scopedMembers = await pool.query(`
      SELECT * FROM scoped_team_members WHERE candidate_id IN ('usr-cand-1789852392965', 'usr-cand-1789853241511', '13035', '540', '563');
    `);
    console.log('\n--- Scoped Team Members for Z Basu IDs ---');
    console.log(`Count: ${scopedMembers.rows.length}`);
    scopedMembers.rows.forEach((sm, idx) => {
      console.log(`[Member ${idx+1}] ID: ${sm.id}, Name: ${sm.name}, CandidateID: ${sm.candidate_id}, Role: ${sm.role}, Scope: ${sm.assigned_scope}`);
    });

    await pool.end();
  } catch (err) {
    console.error('Audit error:', err);
    await pool.end();
  }
}

runAudit();
