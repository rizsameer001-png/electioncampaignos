const fs = require('fs');

async function detailedAudit() {
  const pid = require('child_process').execSync('pgrep -f "node server.js"').toString().trim().split('\n')[0];
  const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
  const dbUrl = envStr.split('\0').find(e => e.startsWith('DATABASE_URL=')).replace('DATABASE_URL=', '');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

  try {
    console.log('=================================================================');
    console.log(' DETAILED TEAM OWNERSHIP FORENSIC AUDIT (PHASE 1)');
    console.log('=================================================================');

    // 1. Campaign Manager Assignments
    const cma = await pool.query(`
      SELECT cma.id, cma.manager_id, cma.candidate_id, cma.status, cma.operational_scope_details, 
             cm.name, cm.email, cm.primary_designation
      FROM campaign_manager_assignments cma
      LEFT JOIN campaign_managers cm ON cma.manager_id = cm.id;
    `);
    console.log('\n--- Campaign Manager Assignments (Total:', cma.rows.length, ') ---');
    cma.rows.forEach(r => {
      console.log(`Assignment ID: ${r.id} | Manager: ${r.name} (${r.email}) | CandidateID: ${r.candidate_id} | Scope: ${r.operational_scope_details} | Status: ${r.status}`);
    });

    // 2. Scoped Team Members with Lucknow / Hazratganj / Agra / Varanasi
    const stm = await pool.query(`
      SELECT id, candidate_id, name, role, designation, assigned_scope, ward, assigned_booth
      FROM scoped_team_members
      WHERE assigned_scope ILIKE '%lucknow%' OR assigned_scope ILIKE '%agra%' OR assigned_scope ILIKE '%varanasi%' OR assigned_scope ILIKE '%hazratganj%' OR name ILIKE '%aman%' OR name ILIKE '%azzu%' OR name ILIKE '%sameer%' OR name ILIKE '%alam%';
    `);
    console.log('\n--- Key Scoped Team Members (Lucknow/Agra/Varanasi/Key Names) ---');
    stm.rows.forEach(r => {
      console.log(`ID: ${r.id} | Name: ${r.name} | Role: ${r.role} | CandidateID: ${r.candidate_id} | Scope: ${r.assigned_scope}`);
    });

    // 3. All volunteers with candidate_id = '13035'
    const v13035 = await pool.query(`SELECT id, candidate_id, name, ward, assigned_booth, status, designation FROM volunteers WHERE candidate_id = '13035';`);
    console.log('\n--- Volunteers with candidate_id = \'13035\' ---');
    v13035.rows.forEach(r => console.log(r));

    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

detailedAudit();
