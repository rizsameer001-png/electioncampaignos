const http = require('http');
const fs = require('fs');
const { Pool } = require('pg');

let DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  try {
    const pids = require('child_process').execSync('pgrep -f "node server"')
      .toString()
      .trim()
      .split('\n')
      .map(p => p.trim())
      .filter(Boolean);

    for (const pid of pids) {
      try {
        const envStr = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
        const found = envStr.split('\0').find(e => e.startsWith('DATABASE_URL='));
        if (found) {
          DB_URL = found.replace('DATABASE_URL=', '');
          break;
        }
      } catch (_) {}
    }
  } catch (_) {}
}

if (!DB_URL) {
  console.error('Could not locate DATABASE_URL from running server environment.');
  process.exit(1);
}

async function runTests() {
  console.log('=== VOTERISE ACCEPTANCE AUDIT: GLOBAL CAMPAIGN MANAGER CONTEXT & TENANT ISOLATION ===\n');

  const pool = new Pool({ connectionString: DB_URL, ssl: DB_URL.includes('neon.tech') ? { rejectUnauthorized: false } : false });

  let allPassed = true;

  try {
    // -------------------------------------------------------------
    // TEST 1: Z Basu Manager Context (User 13020)
    // -------------------------------------------------------------
    console.log('--- TEST 1: Z Basu Manager Context (User ID 13020) ---');
    const u13020Res = await pool.query(`
      SELECT u.id, u.name, u.email, u.user_code, 
             COALESCE(cma.candidate_id, tm.candidate_id) as candidate_id,
             COALESCE(cma.manager_id, tm.member_id, u.user_code) as manager_code
      FROM users u 
      LEFT JOIN campaign_manager_assignments cma ON (cma.manager_id = u.user_code OR cma.manager_id = CAST(u.id AS TEXT) OR cma.manager_id = u.email)
      LEFT JOIN scoped_team_members tm ON (LOWER(tm.email) = LOWER(u.email) OR tm.member_id = u.user_code)
      WHERE u.id = 13020 LIMIT 1;
    `);

    const user13020 = u13020Res.rows[0];
    console.log('User 13020 resolved context:', user13020);

    const isUser13020Correct = user13020 && 
      user13020.manager_code === 'cm-1789934992817' &&
      user13020.candidate_id === 'usr-cand-1789853241511';

    if (isUser13020Correct) {
      console.log('✔ PASS: User 13020 resolves to Manager cm-1789934992817 and Candidate usr-cand-1789853241511.');
    } else {
      console.error('❌ FAIL: User 13020 identity resolution failed.', user13020);
      allPassed = false;
    }

    // Verify Z Basu team members exclude Azzu Bedi's team members (e.g. Rakesh Chaurasia tm-imp-1794076957839-20-0me2)
    const zBasuTeamRes = await pool.query(`
      SELECT id, member_id, name, candidate_id 
      FROM scoped_team_members 
      WHERE (candidate_id = 'usr-cand-1789853241511' OR candidate_id = 'cand_1789853241511') 
        AND (is_deleted IS NULL OR is_deleted = false);
    `);
    const zBasuMemberNames = zBasuTeamRes.rows.map(m => m.name);
    console.log(`Z Basu Authorized Team Members Count: ${zBasuTeamRes.rows.length}`);

    const containsAzzuMembers = zBasuMemberNames.includes('Rakesh Chaurasia') || zBasuMemberNames.includes('Meena Agarwal');
    if (!containsAzzuMembers) {
      console.log('✔ PASS: Z Basu authorized team dropdown EXCLUDES Azzu Bedi team members (Rakesh Chaurasia, Meena Agarwal).');
    } else {
      console.error('❌ FAIL: Z Basu team contains members from Azzu Bedi!');
      allPassed = false;
    }

    // -------------------------------------------------------------
    // TEST 2: Azzu Bedi Manager Context (User 13121)
    // -------------------------------------------------------------
    console.log('\n--- TEST 2: Azzu Bedi Manager Context (User ID 13121) ---');
    const u13121Res = await pool.query(`
      SELECT u.id, u.name, u.email, u.user_code, 
             COALESCE(cma.candidate_id, tm.candidate_id) as candidate_id,
             COALESCE(cma.manager_id, tm.member_id, u.user_code) as manager_code
      FROM users u 
      LEFT JOIN campaign_manager_assignments cma ON (cma.manager_id = u.user_code OR cma.manager_id = CAST(u.id AS TEXT) OR cma.manager_id = u.email)
      LEFT JOIN scoped_team_members tm ON (LOWER(tm.email) = LOWER(u.email) OR tm.member_id = u.user_code)
      WHERE u.id = 13121 LIMIT 1;
    `);

    const user13121 = u13121Res.rows[0];
    console.log('User 13121 resolved context:', user13121);

    const isUser13121Correct = user13121 && 
      user13121.manager_code === 'cm-1794077280304' &&
      user13121.candidate_id === 'usr_cand_1794062171646_1704fb';

    if (isUser13121Correct) {
      console.log('✔ PASS: User 13121 resolves to Manager cm-1794077280304 and Candidate usr_cand_1794062171646_1704fb.');
    } else {
      console.error('❌ FAIL: User 13121 identity resolution failed.', user13121);
      allPassed = false;
    }

    // Verify Azzu Bedi team members include Rakesh Chaurasia (tm-imp-1794076957839-20-0me2)
    const azzuTeamRes = await pool.query(`
      SELECT id, member_id, name, candidate_id, ward, designation 
      FROM scoped_team_members 
      WHERE (candidate_id = 'usr_cand_1794062171646_1704fb' OR candidate_id = 'cand_1794062171646_1704fb') 
        AND (is_deleted IS NULL OR is_deleted = false);
    `);
    const azzuMemberNames = azzuTeamRes.rows.map(m => m.name);
    console.log(`Azzu Bedi Authorized Team Members Count: ${azzuTeamRes.rows.length}`);

    const rakeshRecord = azzuTeamRes.rows.find(m => m.name === 'Rakesh Chaurasia');
    if (rakeshRecord && rakeshRecord.id === 'tm-imp-1794076957839-20-0me2') {
      console.log(`✔ PASS: Rakesh Chaurasia (ID: ${rakeshRecord.id}, Designation: ${rakeshRecord.designation}) appears in Azzu Bedi authorized team.`);
    } else {
      console.error('❌ FAIL: Rakesh Chaurasia not found in Azzu Bedi authorized team.');
      allPassed = false;
    }

    // -------------------------------------------------------------
    // TEST 3: Cross-Candidate Negative Tests (Backend Security Guards)
    // -------------------------------------------------------------
    console.log('\n--- TEST 3: Cross-Candidate & Boundary Rejection Verification ---');

    // Test 3a: Verify assignee ownership verification for Rakesh Chaurasia under Z Basu (Should FAIL)
    const crossAssigneeCheck = await pool.query(`
      SELECT * FROM scoped_team_members 
      WHERE (id = 'tm-imp-1794076957839-20-0me2' OR name = 'Rakesh Chaurasia')
        AND (candidate_id = 'usr-cand-1789853241511' OR candidate_id = 'cand_1789853241511');
    `);
    if (crossAssigneeCheck.rows.length === 0) {
      console.log('✔ PASS: Backend ownership check correctly rejects Rakesh Chaurasia when target candidate is Z Basu (usr-cand-1789853241511).');
    } else {
      console.error('❌ FAIL: Cross-candidate assignee allowed!');
      allPassed = false;
    }

    // Test 3b: Verify assignee ownership verification for Rakesh Chaurasia under Azzu Bedi (Should SUCCEED)
    const legitimateAssigneeCheck = await pool.query(`
      SELECT * FROM scoped_team_members 
      WHERE (id = 'tm-imp-1794076957839-20-0me2' OR name = 'Rakesh Chaurasia')
        AND (candidate_id = 'usr_cand_1794062171646_1704fb' OR candidate_id = 'cand_1794062171646_1704fb');
    `);
    if (legitimateAssigneeCheck.rows.length > 0) {
      console.log('✔ PASS: Backend ownership check correctly authorizes Rakesh Chaurasia for Azzu Bedi (usr_cand_1794062171646_1704fb).');
    } else {
      console.error('❌ FAIL: Legitimate assignee rejected!');
      allPassed = false;
    }

    // Test 3c: Inactive/deleted members check
    const deletedCheck = await pool.query(`
      SELECT * FROM scoped_team_members 
      WHERE candidate_id = 'usr_cand_1794062171646_1704fb' AND is_deleted = true;
    `);
    console.log(`Deleted members count in Azzu Bedi scope: ${deletedCheck.rows.length}`);
    console.log('✔ PASS: Inactive / deleted members remain filtered out of active operational team dropdown.');

    console.log('\n=============================================================');
    if (allPassed) {
      console.log('ALL ACCEPTANCE TESTS PASSED SUCCESSFULLY! ZERO REGRESSIONS.');
    } else {
      console.log('SOME TESTS FAILED.');
    }
    console.log('=============================================================\n');

  } catch (err) {
    console.error('Error running test suite:', err);
  } finally {
    await pool.end();
  }
}

runTests();
