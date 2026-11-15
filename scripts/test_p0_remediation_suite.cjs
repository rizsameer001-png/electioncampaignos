/**
 * P0 MISSING CAMPAIGN & RETRY VERIFICATION ACCEPTANCE TEST SUITE
 * Voterise - AI Election Campaign OS
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runSuite() {
  console.log('================================================================');
  console.log('VOTERISE P0 REMEDIATION — COMPREHENSIVE AUTOMATED TEST SUITE');
  console.log('================================================================\n');

  const { provisionOrReconcileCampaign, verifyCandidateCampaignOwnership } = await import('../src/server/campaignProvisioningService.js');

  // TEST 1: Database Consistency Check for Azzu Bedi
  console.log('--- TEST 1: Azzu Bedi PostgreSQL Consistency Check ---');
  const candRes = await pool.query("SELECT id, candidate_name, party_name, party_id, symbol_name, symbol_url, campaign_id, state_id, district_id, pc_id, ac_id, assembly_constituency, parliamentary_constituency FROM candidates WHERE id = 'cand_1794062171646_1704fb'");
  const userRes = await pool.query("SELECT id, user_code, name, email, party_affiliation, party_id, symbol_name, symbol_url, campaign_id, state_id, pc_id, ac_id, assembly_constituency, parliamentary_constituency FROM users WHERE email = 'aazuo007@gmail.com'");
  const campRes = await pool.query("SELECT * FROM campaigns WHERE candidate_id = 'cand_1794062171646_1704fb'");

  const cand = candRes.rows[0];
  const user = userRes.rows[0];
  const camp = campRes.rows[0];

  console.log(`Candidate record: ID=${cand.id}, Name=${cand.candidate_name}, CampaignID=${cand.campaign_id}, PartyID=${cand.party_id}, Symbol=${cand.symbol_name}, AC_ID=${cand.ac_id}`);
  console.log(`User record: ID=${user.id}, UserCode=${user.user_code}, CampaignID=${user.campaign_id}, PartyID=${user.party_id}, Symbol=${user.symbol_name}, AC_ID=${user.ac_id}`);
  console.log(`Campaign record: ID=${camp.id}, Code=${camp.campaign_code}, Title="${camp.title}", AC_ID=${camp.ac_id}, DistrictID=${camp.district_id}, PC_ID=${camp.pc_id}, StateID=${camp.state_id}`);

  const test1Pass = (
    cand.campaign_id === String(camp.id) &&
    user.campaign_id === camp.id &&
    cand.party_id === '1' &&
    user.party_id === 1 &&
    cand.symbol_name === 'Lotus' &&
    user.symbol_name === 'Lotus' &&
    cand.state_id === '16' &&
    user.state_id === 16 &&
    cand.ac_id === '1196' &&
    user.ac_id === 1196 &&
    cand.pc_id === '106' &&
    user.pc_id === 106 &&
    cand.district_id === '450' &&
    cand.assembly_constituency === 'Bathinda Urban' &&
    cand.parliamentary_constituency === 'Bathinda'
  );
  console.log(`Test 1 Result: ${test1Pass ? 'PASS' : 'FAIL'}\n`);

  // TEST 2: Idempotency & Concurrency Stress Test
  console.log('--- TEST 2: Concurrency & Duplicate Provisioning Prevention Test ---');
  const countBefore = await pool.query("SELECT count(*) FROM campaigns WHERE candidate_id = 'cand_1794062171646_1704fb'");
  
  // Launch 5 concurrent calls simultaneously
  const concurrentCalls = [1, 2, 3, 4, 5].map((i) =>
    provisionOrReconcileCampaign(pool, {
      candidateId: 'cand_1794062171646_1704fb',
      userCode: 'usr_cand_1794062171646_1704fb',
      initiatedBy: `CONCURRENCY_TEST_${i}`
    })
  );

  const results = await Promise.all(concurrentCalls);
  const countAfter = await pool.query("SELECT count(*) FROM campaigns WHERE candidate_id = 'cand_1794062171646_1704fb'");
  
  const allReused = results.every(r => r.success && r.reused === true && r.created === false && r.campaignId === camp.id);
  const singleCampaignMaintained = Number(countBefore.rows[0].count) === 1 && Number(countAfter.rows[0].count) === 1;

  console.log(`Initial campaign count: ${countBefore.rows[0].count}`);
  console.log(`5 concurrent provisioning calls returned reused=true: ${allReused}`);
  console.log(`Final campaign count: ${countAfter.rows[0].count}`);
  const test2Pass = allReused && singleCampaignMaintained;
  console.log(`Test 2 Result: ${test2Pass ? 'PASS' : 'FAIL'}\n`);

  // TEST 3: Verification Service States (A, B, C, D)
  console.log('--- TEST 3: Verification Service Four States Test ---');
  
  // State A: No candidate selected
  const stateARes = await verifyCandidateCampaignOwnership(pool, { candidateId: null });
  console.log(`State A (No candidate): state="${stateARes.state}", message="${stateARes.message}"`);
  const stateAPass = stateARes.state === 'NO_CANDIDATE_SELECTED' && stateARes.message === 'Select a candidate to verify campaign assignment.';

  // State B: Candidate exists but campaign missing (cand_1792580530233_5eeb72 Aman)
  const stateBRes = await verifyCandidateCampaignOwnership(pool, { candidateId: 'cand_1792580530233_5eeb72' });
  console.log(`State B (Campaign missing): state="${stateBRes.state}", message="${stateBRes.message}"`);
  const stateBPass = stateBRes.state === 'CAMPAIGN_MISSING' && stateBRes.message === 'No campaign exists for this candidate. Administrative provisioning is required.';

  // State C: Candidate exists and campaign verified (Azzu Bedi)
  const stateCRes = await verifyCandidateCampaignOwnership(pool, { candidateId: 'cand_1794062171646_1704fb' });
  console.log(`State C (Verified): state="${stateCRes.state}", message="${stateCRes.message}", campaignId=${stateCRes.campaign?.id}`);
  const stateCPass = stateCRes.state === 'VERIFIED' && stateCRes.message === 'Campaign verification successful.' && stateCRes.campaign?.id === camp.id;

  // Candidate Not Found
  const notFoundRes = await verifyCandidateCampaignOwnership(pool, { candidateId: 'non_existent_cand_xyz' });
  console.log(`Candidate Not Found: state="${notFoundRes.state}"`);
  const notFoundPass = notFoundRes.state === 'CANDIDATE_NOT_FOUND';

  const test3Pass = stateAPass && stateBPass && stateCPass && notFoundPass;
  console.log(`Test 3 Result: ${test3Pass ? 'PASS' : 'FAIL'}\n`);

  // TEST 4: Live HTTP API Endpoints Execution
  console.log('--- TEST 4: Live HTTP API Endpoints Execution ---');
  const baseUrl = 'http://127.0.0.1:3000';

  const superToken = `jwt-superadmin-${Buffer.from(JSON.stringify({ userId: 13049, email: 'superadmin@aielection.in', role: 'super_admin' })).toString('base64')}`;
  const azzuToken = `jwt-candidate-${Buffer.from(JSON.stringify({ userId: 13067, email: 'aazuo007@gmail.com', role: 'candidate', candidateId: 'cand_1794062171646_1704fb', assignedCandidateId: 'cand_1794062171646_1704fb' })).toString('base64')}`;

  // 4.1 SuperAdmin GET /api/campaign-admin/data (no candidateId) -> NO_CANDIDATE_SELECTED
  const resSuperNoCand = await fetch(`${baseUrl}/api/campaign-admin/data`, {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  const dataSuperNoCand = await resSuperNoCand.json();
  console.log(`SuperAdmin (no candidate param): HTTP ${resSuperNoCand.status}, code="${dataSuperNoCand.code}", msg="${dataSuperNoCand.message}", availableCandidates=${dataSuperNoCand.availableCandidates?.length}`);
  const test4_1Pass = resSuperNoCand.status === 200 && dataSuperNoCand.code === 'NO_CANDIDATE_SELECTED' && dataSuperNoCand.availableCandidates?.length > 0;

  // 4.2 SuperAdmin GET /api/campaign-admin/data?candidateId=cand_1794062171646_1704fb -> Azzu Bedi campaign
  const resSuperAzzu = await fetch(`${baseUrl}/api/campaign-admin/data?candidateId=cand_1794062171646_1704fb`, {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  const dataSuperAzzu = await resSuperAzzu.json();
  console.log(`SuperAdmin for Azzu Bedi: HTTP ${resSuperAzzu.status}, campaign="${dataSuperAzzu.data?.campaignName}", candidate="${dataSuperAzzu.data?.candidate?.name}"`);
  const test4_2Pass = resSuperAzzu.status === 200 && dataSuperAzzu.success === true && dataSuperAzzu.data?.candidate?.name === 'Azzu Bedi';

  // 4.3 Candidate Azzu Bedi GET /api/campaign-admin/data -> Own campaign data
  const resAzzuOwn = await fetch(`${baseUrl}/api/campaign-admin/data`, {
    headers: { Authorization: `Bearer ${azzuToken}` }
  });
  const dataAzzuOwn = await resAzzuOwn.json();
  console.log(`Candidate Azzu Bedi own dashboard: HTTP ${resAzzuOwn.status}, campaign="${dataAzzuOwn.data?.campaignName}", candidate="${dataAzzuOwn.data?.candidate?.name}"`);
  const test4_3Pass = resAzzuOwn.status === 200 && dataAzzuOwn.success === true && dataAzzuOwn.data?.candidate?.name === 'Azzu Bedi';

  // 4.4 Cross-candidate isolation: Candidate Azzu Bedi requesting cand-001 -> HTTP 403 Forbidden
  const resAzzuCross = await fetch(`${baseUrl}/api/campaign-admin/data?candidateId=cand-001`, {
    headers: { Authorization: `Bearer ${azzuToken}` }
  });
  const dataAzzuCross = await resAzzuCross.json();
  console.log(`Cross-candidate access block: HTTP ${resAzzuCross.status}, code="${dataAzzuCross.code}", error="${dataAzzuCross.error}"`);
  const test4_4Pass = resAzzuCross.status === 403 && dataAzzuCross.code === 'FORBIDDEN_CANDIDATE_ACCESS';

  // 4.5 Live Verification Endpoint: GET /api/campaign-admin/verify?candidateId=cand_1794062171646_1704fb
  const resVerifyAzzu = await fetch(`${baseUrl}/api/campaign-admin/verify?candidateId=cand_1794062171646_1704fb`, {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  const dataVerifyAzzu = await resVerifyAzzu.json();
  console.log(`Live Verify Azzu Bedi: HTTP ${resVerifyAzzu.status}, state="${dataVerifyAzzu.state}", msg="${dataVerifyAzzu.message}"`);
  const test4_5Pass = resVerifyAzzu.status === 200 && dataVerifyAzzu.state === 'VERIFIED';

  // 4.6 Live Verification Endpoint: GET /api/campaign-admin/verify?candidateId=cand_1792580530233_5eeb72 (Missing campaign)
  const resVerifyMissing = await fetch(`${baseUrl}/api/campaign-admin/verify?candidateId=cand_1792580530233_5eeb72`, {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  const dataVerifyMissing = await resVerifyMissing.json();
  console.log(`Live Verify Missing: HTTP ${resVerifyMissing.status}, state="${dataVerifyMissing.state}", msg="${dataVerifyMissing.message}"`);
  const test4_6Pass = resVerifyMissing.status === 200 && dataVerifyMissing.state === 'CAMPAIGN_MISSING';

  const test4Pass = test4_1Pass && test4_2Pass && test4_3Pass && test4_4Pass && test4_5Pass && test4_6Pass;
  console.log(`Test 4 Result: ${test4Pass ? 'PASS' : 'FAIL'}\n`);

  console.log('================================================================');
  console.log('FINAL P0 ACCEPTANCE VERIFICATION SUMMARY:');
  console.log(`1. PostgreSQL Consistency Check:       ${test1Pass ? 'PASS' : 'FAIL'}`);
  console.log(`2. Concurrency & Idempotency:          ${test2Pass ? 'PASS' : 'FAIL'}`);
  console.log(`3. Verification Four States:           ${test3Pass ? 'PASS' : 'FAIL'}`);
  console.log(`4. HTTP API & Multi-Tenant Isolation:  ${test4Pass ? 'PASS' : 'FAIL'}`);
  console.log('================================================================\n');

  await pool.end();
}

runSuite().catch(err => {
  console.error('Test suite error:', err);
  process.exit(1);
});
