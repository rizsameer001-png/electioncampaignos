const http = require('http');
const crypto = require('crypto');
const { Pool } = require('pg');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'election-campaign-os-jwt-secret-key-prod-2026-v1';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function generateToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400
  }));
  const signatureInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signatureInput)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${signatureInput}.${signature}`;
}

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runPart1Tests() {
  console.log('=== PART 1 VMS / CAMPAIGN TEAM SYNC AUDIT & VERIFICATION ===\n');

  let passed = 0;
  let total = 0;

  function assertTest(condition, name, details = '') {
    total++;
    if (condition) {
      passed++;
      console.log(`[PASS] ${total}. ${name}`);
    } else {
      console.error(`[FAIL] ${total}. ${name} - ${details}`);
    }
  }

  // Tokens for 3 key roles
  const superToken = generateToken({
    userId: 1,
    id: 1,
    role: 'super_admin',
    email: 'admin@voterise.in'
  });

  const candidateToken = generateToken({
    userId: 563,
    id: 563,
    userCode: 'usr-cand-1789853241511',
    role: 'candidate',
    candidateId: 'usr-cand-1789853241511',
    candidateName: 'Z Basu',
    constituency: 'Lucknow Central (AC-101)',
    email: 'zbasu1@demo.com'
  });

  const cmToken = generateToken({
    userId: 9278,
    id: 9278,
    userCode: 'cm-1790188392966',
    role: 'campaign_manager',
    candidateId: 'usr-cand-1789853241511',
    candidateName: 'Z Basu',
    constituency: 'Lucknow Central (AC-101)',
    email: 'mangancmanager@voterise.in'
  });

  const candidateHeaders = {
    'Authorization': `Bearer ${candidateToken}`,
    'x-user-id': '563',
    'x-user-role': 'candidate',
    'x-candidate-id': 'usr-cand-1789853241511',
    'x-constituency': 'Lucknow Central (AC-101)'
  };

  const cmHeaders = {
    'Authorization': `Bearer ${cmToken}`,
    'x-user-id': '9278',
    'x-user-role': 'campaign_manager',
    'x-candidate-id': 'usr-cand-1789853241511',
    'x-constituency': 'Lucknow Central (AC-101)'
  };

  // Test 1: Fetch designations from DB API GET /api/campaign/designations
  const desigRes = await makeRequest('/api/campaign/designations');
  assertTest(
    desigRes.status === 200 && desigRes.body.success && Array.isArray(desigRes.body.data) && desigRes.body.data.length >= 24,
    'GET /api/campaign/designations returns authoritative PostgreSQL cadre designations',
    `Status: ${desigRes.status}, count: ${desigRes.body.data ? desigRes.body.data.length : 0}`
  );

  // Test 2: Verify PostgreSQL cadre_designations table
  const dbDesigQuery = await pool.query('SELECT count(*) FROM cadre_designations WHERE is_active = true;');
  const dbCount = parseInt(dbDesigQuery.rows[0].count, 10);
  assertTest(
    dbCount >= 24,
    'PostgreSQL cadre_designations table contains 24 active designations',
    `DB Count: ${dbCount}`
  );

  // Test 3: Add Volunteer under Candidate Z Basu scope
  const testVolId = `vol-part1-test-${Date.now()}`;
  const randomPhone = `+91987${Math.floor(100000 + Math.random() * 900000)}`;
  const addRes = await makeRequest('/api/volunteers', candidateHeaders, 'POST', {
    id: testVolId,
    name: 'Anil Kumar Sharma',
    phone: randomPhone,
    email: `anil.sharma.${Date.now()}@voterise.in`,
    role: 'volunteer',
    designation: 'Ward Coordinator',
    region: 'Ward 1 - Hazratganj',
    assignedBooth: 'Booth #44 - Hazratganj Municipal Inter College Room 1',
    assignedBoothId: 'BTH-101-44',
    currentTask: 'Campaign Ward Supervision'
  });

  assertTest(
    addRes.status === 200 && addRes.body.success,
    'Add Volunteer POST /api/volunteers succeeds for Candidate Z Basu scope',
    `Status: ${addRes.status}, body: ${JSON.stringify(addRes.body)}`
  );

  // Test 4: Verify synchronized persistence in volunteers table
  const volDbCheck = await pool.query('SELECT id, name, designation, role FROM volunteers WHERE id = $1;', [testVolId]);
  assertTest(
    volDbCheck.rows.length === 1 && volDbCheck.rows[0].designation === 'Ward Coordinator',
    'Newly added volunteer persists in volunteers table with correct designation',
    `Rows: ${volDbCheck.rows.length}`
  );

  // Test 5: Verify synchronized persistence in scoped_team_members table (Campaign Team)
  const teamDbCheck = await pool.query('SELECT id, member_id, name, designation, role FROM scoped_team_members WHERE id = $1 OR member_id = $1;', [testVolId]);
  assertTest(
    teamDbCheck.rows.length >= 1 && teamDbCheck.rows[0].designation === 'Ward Coordinator',
    'Newly added volunteer is synchronized into scoped_team_members (Campaign Team)',
    `Rows: ${teamDbCheck.rows.length}`
  );

  // Test 6: Edit Volunteer PUT /api/volunteers/:id under Campaign Manager Sameer scope
  const editRes = await makeRequest(`/api/volunteers/${testVolId}`, cmHeaders, 'PUT', {
    name: 'Anil Kumar Sharma (Updated)',
    phone: randomPhone,
    email: addRes.body.data ? addRes.body.data.email : `anil.sharma.${Date.now()}@voterise.in`,
    designation: 'Booth Pramukh / Captain',
    region: 'Ward 1 - Hazratganj',
    assignedBooth: 'Booth #44 - Hazratganj Municipal Inter College Room 1',
    assignedBoothId: 'BTH-101-44'
  });

  assertTest(
    editRes.status === 200 && editRes.body.success,
    'Edit Volunteer PUT /api/volunteers/:id succeeds under Campaign Manager scope',
    `Status: ${editRes.status}, error: ${editRes.body.error}`
  );

  // Test 7: Verify updated persistence across volunteers and scoped_team_members
  const volEditCheck = await pool.query('SELECT name, designation FROM volunteers WHERE id = $1;', [testVolId]);
  const teamEditCheck = await pool.query('SELECT name, designation FROM scoped_team_members WHERE id = $1 OR member_id = $1;', [testVolId]);

  assertTest(
    volEditCheck.rows[0]?.designation === 'Booth Pramukh / Captain' && teamEditCheck.rows[0]?.designation === 'Booth Pramukh / Captain',
    'Edited designation "Booth Pramukh / Captain" persists in BOTH volunteers and scoped_team_members tables',
    `Vol Desig: ${volEditCheck.rows[0]?.designation}, Team Desig: ${teamEditCheck.rows[0]?.designation}`
  );

  // Cleanup test data
  await pool.query('DELETE FROM volunteers WHERE id = $1;', [testVolId]);
  await pool.query('DELETE FROM scoped_team_members WHERE id = $1 OR member_id = $1;', [testVolId]);

  console.log(`\nPart 1 Audit Results: ${passed}/${total} tests PASSED.`);
  await pool.end();
  process.exit(passed === total ? 0 : 1);
}

runPart1Tests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
