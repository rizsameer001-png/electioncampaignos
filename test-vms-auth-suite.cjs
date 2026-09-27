const http = require('http');
const crypto = require('crypto');

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'election-campaign-os-jwt-secret-key-prod-2026-v1';

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signToken(payload, expiresInSeconds = 7 * 24 * 3600) {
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

async function runAuthSuite() {
  console.log('================================================================');
  console.log('🛡️ VMS ROLE & DESIGNATION AUTHORIZATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${total}. ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${total}. ${message}`);
    }
  }

  // Tokens
  const superAdminToken = signToken({
    userId: 'usr-super-admin',
    role: 'super_admin',
    email: 'superadmin@electionos.internal'
  });

  const candidateAToken = signToken({
    userId: 'usr-cand-A',
    role: 'candidate',
    candidateId: 'cand-A',
    email: 'candidateA@campaign.org'
  });

  const candidateBToken = signToken({
    userId: 'usr-cand-B',
    role: 'candidate',
    candidateId: 'cand-B',
    email: 'candidateB@campaign.org'
  });

  const managerAToken = signToken({
    userId: 'usr-mgr-A',
    role: 'campaign_manager',
    candidateId: 'cand-A',
    designation: 'Campaign Manager',
    email: 'managerA@campaign.org'
  });

  const coordinatorAToken = signToken({
    userId: 'usr-coord-A',
    role: 'coordinator',
    candidateId: 'cand-A',
    ward: 'Ward 10',
    designation: 'Ward Coordinator',
    email: 'coordA@campaign.org'
  });

  const boothCaptainAToken = signToken({
    userId: 'usr-captain-A',
    role: 'booth_captain',
    candidateId: 'cand-A',
    booth: 'Booth 45',
    designation: 'Booth Captain',
    email: 'captainA@campaign.org'
  });

  const volunteerAToken = signToken({
    userId: 'usr-vol-A',
    role: 'volunteer',
    candidateId: 'cand-A',
    booth: 'Booth 45',
    designation: 'Volunteer',
    email: 'volunteerA@campaign.org'
  });

  // 1. Unauthenticated requests -> 401
  const unauthRes = await makeRequest('/api/volunteers');
  assert(unauthRes.status === 401, 'Unauthenticated GET /api/volunteers rejected with 401');

  // 2. Super Admin access
  const superRes = await makeRequest('/api/volunteers', { 'Authorization': `Bearer ${superAdminToken}` });
  assert(superRes.status === 200, 'Super Admin GET /api/volunteers succeeds with 200');

  // 3. Candidate A access own volunteers
  const candARes = await makeRequest('/api/volunteers', { 'Authorization': `Bearer ${candidateAToken}` });
  assert(candARes.status === 200, 'Candidate A GET /api/volunteers succeeds with 200');

  // 4. Candidate A attempting cross-candidate query parameter override
  const crossCandRes = await makeRequest('/api/volunteers?candidateId=cand-B', { 'Authorization': `Bearer ${candidateAToken}` });
  assert(crossCandRes.status === 403 || (crossCandRes.status === 200 && (crossCandRes.data.volunteers || crossCandRes.data || []).length === 0), 'Candidate A cannot query Candidate B volunteers');

  // 5. Candidate A attempting to export volunteers -> Authorized for Candidate
  const candExportRes = await makeRequest('/api/volunteers/export', { 'Authorization': `Bearer ${candidateAToken}` });
  assert(candExportRes.status === 200, 'Candidate A allowed to export volunteers (200)');

  // 6. Volunteer attempting to export volunteers -> Blocked (403)
  const volExportRes = await makeRequest('/api/volunteers/export', { 'Authorization': `Bearer ${volunteerAToken}` });
  assert(volExportRes.status === 403, 'Volunteer export rejected with 403');

  // 7. Coordinator attempting to create task -> Allowed for own candidate/ward
  const coordTaskRes = await makeRequest('/api/tasks', { 'Authorization': `Bearer ${coordinatorAToken}` }, 'POST', {
    actionType: 'door_knocking',
    title: 'Test Ward Task',
    assignedType: 'individual',
    assignedToName: 'Test Volunteer',
    targetMetric: 100,
    candidateId: 'cand-A',
    ward: 'Ward 10'
  });
  assert(coordTaskRes.status === 201 || coordTaskRes.status === 200, 'Coordinator creates task in assigned ward (201/200)');

  // 8. Volunteer attempting to create task -> Blocked (403)
  const volTaskCreate = await makeRequest('/api/tasks', { 'Authorization': `Bearer ${volunteerAToken}` }, 'POST', {
    title: 'Unauthorized Task',
    candidateId: 'cand-A'
  });
  assert(volTaskCreate.status === 403, 'Volunteer task creation rejected with 403');

  // 9. VMS Booths access
  const superBooths = await makeRequest('/api/vms/booths', { 'Authorization': `Bearer ${superAdminToken}` });
  console.log('Super booths status:', superBooths.status, superBooths.data);
  assert(superBooths.status === 200, 'Super Admin GET /api/vms/booths succeeds (200)');

  // 10. VMS Attendance access
  const candAttendance = await makeRequest('/api/vms/attendance', { 'Authorization': `Bearer ${candidateAToken}` });
  console.log('Cand attendance status:', candAttendance.status, candAttendance.data);
  assert(candAttendance.status === 200, 'Candidate A GET /api/vms/attendance succeeds (200)');

  // 11. GPS Telemetry POST for Volunteer -> 201 / 200
  const volGpsRes = await makeRequest('/api/gps/ping', { 'Authorization': `Bearer ${volunteerAToken}` }, 'POST', {
    lat: 28.5355,
    lng: 77.2610,
    speed: 0
  });
  assert(volGpsRes.status === 200 || volGpsRes.status === 201, 'Volunteer posts GPS telemetry (200/201)');

  console.log('\n================================================================');
  console.log(`📊 AUTHORIZATION SUITE SUMMARY: ${passed} / ${total} PASSED`);
  console.log('================================================================');
}

runAuthSuite().catch(console.error);
