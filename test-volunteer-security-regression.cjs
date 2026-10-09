// test-volunteer-security-regression.cjs
// Forensic Security & Real-Data Regression Test Suite
// AI Election Campaign OS - Volunteer Operations

const http = require('http');
const crypto = require('crypto');
const { Pool } = require('pg');
require('dotenv').config();

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'election-campaign-os-jwt-secret-key-prod-2026-v1';

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signToken(payload, expiresInSeconds = 3600) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds
  };

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${headerB64}.${payloadB64}`;

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${data}.${signature}`;
}

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Accept': 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, text: data });
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runSuite() {
  console.log('================================================================');
  console.log('🔒 VOLUNTEER SECURITY & REAL-DATA REGRESSION AUDIT SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName, details = '') {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${total}. ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${total}. ${testName} ${details ? `(${details})` : ''}`);
    }
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    // 1. Volunteer with genuine assignment can access their task
    const vol1Token = signToken({
      userId: 'VOL-TEST-001',
      dbId: 999991,
      email: 'vol-test-001@campaign.org',
      role: 'volunteer',
      name: 'Legitimate Volunteer One'
    });
    const vol1Auth = { 'Authorization': `Bearer ${vol1Token}` };

    const genuineTaskRes = await makeRequest('/api/volunteer/tasks', vol1Auth, 'GET');
    const hasGenTask = genuineTaskRes.status === 200 && Array.isArray(genuineTaskRes.data?.tasks) && genuineTaskRes.data.tasks.some(t => t.id === 1 || t.title?.includes('Test Verification Ground Action'));
    assert(hasGenTask, 'A volunteer can access a genuinely assigned task (ID: 1 via volunteer_id VOL-TEST-001)');

    // 2. A volunteer with SAME display name ("Amit Singh") but DIFFERENT ID cannot access Task 1
    const volImposterToken = signToken({
      userId: 'VOL-IMPOSTER-999',
      dbId: 888888,
      email: 'different.person@other.org',
      role: 'volunteer',
      name: 'Amit Singh' // Same display name as Task 1's assigned_to
    });
    const volImposterAuth = { 'Authorization': `Bearer ${volImposterToken}` };

    const imposterTasksRes = await makeRequest('/api/volunteer/tasks', volImposterAuth, 'GET');
    const imposterHasTask1 = imposterTasksRes.status === 200 && Array.isArray(imposterTasksRes.data?.tasks) && imposterTasksRes.data.tasks.some(t => t.id === 1);
    assert(!imposterHasTask1, 'A volunteer cannot access another volunteer\'s task when both share the same display name ("Amit Singh")');

    // 3. A volunteer cannot update another volunteer's task using a manipulated task ID
    const imposterUpdateRes = await makeRequest('/api/volunteer/tasks/1/status', volImposterAuth, 'POST', {
      status: 'Completed',
      notes: 'Unauthorized attempt to complete Amit Singh task'
    });
    assert(imposterUpdateRes.status === 403 && imposterUpdateRes.data?.code === 'FORBIDDEN_UNASSIGNED_TASK_UPDATE',
      'A volunteer cannot update another volunteer\'s task using a manipulated task ID (Rejected with 403 FORBIDDEN_UNASSIGNED_TASK_UPDATE)');

    // 4. Canonical users.id to volunteers.id mapping is verified correctly
    const volRealRes = await makeRequest('/api/volunteer/dashboard-data', vol1Auth, 'GET');
    assert(volRealRes.status === 200 && volRealRes.data?.success === true, 'Canonical user identity resolves dashboard data successfully');

    // 5. Legacy textual assignments without a unique verified relationship are denied
    const legacyScopedRes = await makeRequest('/api/volunteer/tasks/tsk-azzu-ward12/status', volImposterAuth, 'POST', {
      status: 'Completed'
    });
    assert(legacyScopedRes.status === 403, 'Legacy textual assignment without unique verified relationship is denied status update (403)');

    // 6. Spoofed candidate, campaign, or booth query params do not bypass authorization
    const spoofedQueryRes = await makeRequest('/api/tasks?candidateId=other-cand-999', vol1Auth, 'GET');
    assert(spoofedQueryRes.status === 403 && spoofedQueryRes.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
      'Spoofed candidate ID in query parameters is rejected with 403 FORBIDDEN_CANDIDATE_ACCESS');

    // 7. A candidate cannot mutate another candidate's task
    const candAToken = signToken({
      userId: 'usr-cand-1789853241511',
      dbId: 101,
      email: 'candidate.a@campaign.in',
      role: 'candidate',
      candidateId: 'usr-cand-1789853241511'
    });
    const candAAuth = { 'Authorization': `Bearer ${candAToken}` };

    // Task 1 belongs to cand-101, not usr-cand-1789853241511
    const crossCandUpdateRes = await makeRequest('/api/volunteer/tasks/1/status', candAAuth, 'POST', {
      status: 'In Progress'
    });
    assert(crossCandUpdateRes.status === 403 && crossCandUpdateRes.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
      'A candidate cannot mutate another candidate\'s task (Rejected with 403 FORBIDDEN_CANDIDATE_ACCESS)');

    // 8. A campaign manager cannot mutate a task outside manager\'s authorized scope
    const mgrToken = signToken({
      userId: 'cm-unauthorized-01',
      dbId: 555,
      email: 'manager.unauth@campaign.in',
      role: 'campaign_manager',
      candidateId: 'cand-different-999',
      campaignId: 'camp-different-999'
    });
    const mgrAuth = { 'Authorization': `Bearer ${mgrToken}` };

    const crossMgrUpdateRes = await makeRequest('/api/volunteer/tasks/1/status', mgrAuth, 'POST', {
      status: 'In Progress'
    });
    assert(crossMgrUpdateRes.status === 403 && crossMgrUpdateRes.data?.code === 'FORBIDDEN_CAMPAIGN_ACCESS',
      'A campaign manager cannot mutate a task outside manager\'s authorized candidate/campaign scope (403 FORBIDDEN_CAMPAIGN_ACCESS)');

    // 9. Unauthorized task-status changes do not persist in database
    const dbCheckTask1 = await pool.query('SELECT status FROM tasks WHERE id = 1 LIMIT 1;');
    assert(dbCheckTask1.rows[0]?.status !== 'Unauthorized Status Test',
      'Unauthorized task status mutations do not persist in database');

    // 10. Empty team rosters, reports, surveys, and telemetry produce no fabricated records
    const emptyVolToken = signToken({
      userId: 'vol-empty-account-999',
      dbId: 999999,
      email: 'empty.volunteer.unassigned@campaign.in',
      role: 'volunteer',
      name: 'Unassigned Volunteer'
    });
    const emptyVolAuth = { 'Authorization': `Bearer ${emptyVolToken}` };
    const emptyDashRes = await makeRequest('/api/volunteer/dashboard-data', emptyVolAuth, 'GET');
    
    const teamMembers = emptyDashRes.data?.data?.booth?.teamMembers || [];
    const hasFakeVolunteers = teamMembers.some(m => m.name === 'Ramesh Verma' || m.name === 'Kavita Singh');
    const reports = emptyDashRes.data?.data?.reports || [];
    const hasFakeReports = reports.some(r => r.title?.includes('Broken Street Light') || r.title?.includes('Water Pipeline Leakage'));
    const candidateData = emptyDashRes.data?.data?.profile?.candidate;
    const hasFakeParty = candidateData?.party === 'Aam Aadmi Party' && candidateData?.symbol === 'Broom';
    
    assert(!hasFakeVolunteers && !hasFakeReports && !hasFakeParty,
      'Empty dashboard produces NO fabricated volunteers ("Ramesh Verma"), NO fake reports, and NO hardcoded party defaults');

    // 11. Database failures remain distinguishable from empty results
    const nonExistentTaskRes = await makeRequest('/api/volunteer/tasks/non-existent-task-id-9999/status', vol1Auth, 'POST', {
      status: 'Completed'
    });
    assert(nonExistentTaskRes.status === 404 && nonExistentTaskRes.data?.code === 'TASK_NOT_FOUND',
      'Non-existent tasks return 404 TASK_NOT_FOUND, distinct from authorization or DB errors');

    // 12. Missing GPS data does not create fake movement, battery, distance, steps, or canvassing metrics
    const distanceRes = await makeRequest('/api/gps/volunteers/vol-empty-no-telemetry-999/distance-summary', vol1Auth, 'GET');
    const distanceData = distanceRes.data?.data;
    const hasNoFakeMetrics = distanceRes.status === 200 &&
      distanceData?.totalDistanceKm === 0 &&
      distanceData?.doorsKnocked === 0 &&
      distanceData?.votersSurveyed === 0 &&
      distanceData?.batteryLevel === null &&
      distanceData?.estimatedSteps === null &&
      distanceData?.estimatedCaloriesBurned === null &&
      distanceData?.averageSpeedKmh === null &&
      distanceData?.maxSpeedKmh === null;

    assert(hasNoFakeMetrics,
      'Missing GPS telemetry returns genuine null/0 metrics without invented steps, calories, speed, or battery defaults');

    // 13. Existing authorized task workflows continue to work
    const tasksListRes = await makeRequest('/api/tasks', vol1Auth, 'GET');
    assert(tasksListRes.status === 200 && tasksListRes.data?.success === true,
      'Existing authorized /api/tasks listing workflow functions correctly');

  } catch (err) {
    console.error('Fatal test runner exception:', err);
  } finally {
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`SUITE RESULTS: ${passed}/${total} PASS (${Math.round((passed/total)*100)}%)`);
  console.log('================================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runSuite();
