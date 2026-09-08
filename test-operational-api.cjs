const http = require('http');

const PORT = 3000;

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

async function runOperationalTests() {
  console.log('================================================================');
  console.log('🚀 PHASE 3 OPERATIONAL REST API VERIFICATION');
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

  // Candidate A Auth
  const candAAuth = {
    'Authorization': 'Bearer cand-token-a',
    'x-user-id': 'usr-cand-1787300039192',
    'x-user-role': 'candidate',
    'x-candidate-id': 'usr-cand-1787300039192',
    'x-campaign-id': 'camp-delhi-okhla-2025',
    'x-constituency': 'Okhla'
  };

  // Candidate B Auth
  const candBAuth = {
    'Authorization': 'Bearer cand-token-b',
    'x-user-id': 'usr-cand1',
    'x-user-role': 'candidate',
    'x-candidate-id': 'cand-002',
    'x-campaign-id': 'camp-vns-cantt-2024',
    'x-constituency': 'Varanasi'
  };

  // Volunteer Auth
  const volAuth = {
    'Authorization': 'Bearer vol-token',
    'x-user-id': 'usr-vol-001',
    'x-user-role': 'volunteer',
    'x-volunteer-id': 'vol-001'
  };

  // 1. Attendance Check-in
  const checkInRes = await makeRequest('/api/attendance/check-in', volAuth, 'POST', {
    id: `att-test-${Date.now()}`,
    volunteerId: 'vol-001',
    volunteerName: 'Ramesh Field Vol',
    candidateId: 'usr-cand-1787300039192',
    campaignId: 'camp-delhi-okhla-2025',
    boothCode: 'BTH-101',
    boothName: 'Government School Okhla',
    latitude: 28.5612,
    longitude: 77.2891
  });
  assert(checkInRes.status === 201 && checkInRes.data?.success === true, 'Volunteer check-in logs session (201)');

  const attId = checkInRes.data?.data?.id;

  // 2. Attendance Check-out
  const checkOutRes = await makeRequest('/api/attendance/check-out', volAuth, 'POST', {
    id: attId,
    volunteerId: 'vol-001'
  });
  assert(checkOutRes.status === 200 && checkOutRes.data?.data?.status === 'completed', 'Volunteer check-out calculates duration and marks completed (200)');

  // 3. Attendance Query - Candidate A gets own records
  const candAttRes = await makeRequest('/api/attendance?candidateId=usr-cand-1787300039192', candAAuth, 'GET');
  assert(candAttRes.status === 200 && Array.isArray(candAttRes.data?.data), 'Candidate A queries attendance history (200)');

  // 4. Attendance Cross-Tenant Isolation - Candidate A queries Candidate B's attendance -> 403
  const crossAttRes = await makeRequest('/api/attendance?candidateId=cand-002', candAAuth, 'GET');
  assert(crossAttRes.status === 403 && crossAttRes.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', 'Cross-candidate attendance query blocked (403 FORBIDDEN_CANDIDATE_ACCESS)');

  // 5. Telemetry Ping
  const telRes = await makeRequest('/api/telemetry/record', volAuth, 'POST', {
    volunteerId: 'vol-001',
    candidateId: 'usr-cand-1787300039192',
    latitude: 28.5620,
    longitude: 77.2895,
    accuracy: 4.2,
    speed: 1.5,
    batteryLevel: 92.0
  });
  assert(telRes.status === 201 && telRes.data?.success === true, 'Telemetry coordinate ping recorded (201)');

  // 6. Live Telemetry Query
  const liveTelRes = await makeRequest('/api/telemetry/live', candAAuth, 'GET');
  assert(liveTelRes.status === 200 && Array.isArray(liveTelRes.data?.data), 'Candidate queries live telemetry stream (200)');

  // 7. Dashboard Summary - Candidate A
  const dashSumRes = await makeRequest('/api/dashboard/summary', candAAuth, 'GET');
  assert(dashSumRes.status === 200 && dashSumRes.data?.data?.volunteers !== undefined, 'Dashboard summary returns real SQL metrics (200)');

  // 8. Dashboard Cross-Tenant Isolation - Candidate A queries Candidate B dashboard -> 403
  const crossDashRes = await makeRequest('/api/dashboard/summary?candidateId=cand-002', candAAuth, 'GET');
  assert(crossDashRes.status === 403 && crossDashRes.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', 'Candidate A blocked from Candidate B dashboard (403 FORBIDDEN_CANDIDATE_ACCESS)');

  // 9. Dashboard KPIs
  const kpisRes = await makeRequest('/api/dashboard/kpis', candAAuth, 'GET');
  assert(kpisRes.status === 200 && Array.isArray(kpisRes.data?.data), 'Dashboard KPIs cards returned (200)');

  // 10. Dashboard Activity Feed
  const actRes = await makeRequest('/api/dashboard/activity', candAAuth, 'GET');
  assert(actRes.status === 200 && Array.isArray(actRes.data?.data), 'Dashboard activity feed returned (200)');

  // 11. Dashboard Field Telemetry Summary
  const fieldTelRes = await makeRequest('/api/dashboard/field-telemetry', candAAuth, 'GET');
  assert(fieldTelRes.status === 200 && fieldTelRes.data?.data !== undefined, 'Dashboard field telemetry metrics returned (200)');

  // 12. Candidate Team Query
  const teamRes = await makeRequest('/api/campaign/team/usr-cand-1787300039192', candAAuth, 'GET');
  assert(teamRes.status === 200 && teamRes.data?.data?.all?.length > 0, 'Candidate team retrieved from PostgreSQL scoped_team_members (200)');

  // 13. Candidate Cross-Team Query -> 403
  const crossTeamRes = await makeRequest('/api/campaign/team/cand-002', candAAuth, 'GET');
  assert(crossTeamRes.status === 403, 'Cross-candidate team access denied (403)');

  console.log(`\n================================================================`);
  console.log(`📊 OPERATIONAL API TEST RESULT: ${passed} / ${total} PASSED`);
  console.log(`================================================================`);
}

runOperationalTests().catch(console.error);
