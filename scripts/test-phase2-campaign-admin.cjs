const http = require('http');

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: 3000,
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
          resolve({ status: res.statusCode, body: json });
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

async function run() {
  console.log('================================================================');
  console.log('🛡️ PHASE 2 VERIFICATION: CAMPAIGN ADMIN DATA ISOLATION & SCOPING');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${total}. ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${total}. ${testName}`);
    }
  }

  // TEST 1: Unauthenticated request
  const t1 = await makeRequest('/api/campaign-admin/data');
  assert(t1.status === 401 && t1.body?.code === 'AUTH_REQUIRED', 'Unauthenticated request returns 401 AUTH_REQUIRED');

  // TEST 2: Campaign Manager Access Attempt
  const t2 = await makeRequest('/api/campaign-admin/data', {
    'x-user-id': 'cm-1789934992817',
    'x-user-role': 'campaign_manager',
    'Authorization': 'Bearer test-cm'
  });
  assert(
    t2.status === 403 && t2.body?.code === 'FORBIDDEN_CAMPAIGN_ADMIN_ACCESS',
    'Campaign Manager is DENIED access to Campaign Admin Dashboard (403 FORBIDDEN_CAMPAIGN_ADMIN_ACCESS)'
  );

  // TEST 3: Candidate Z Basu Scope Verification
  const t3 = await makeRequest('/api/campaign-admin/data', {
    'x-user-id': 'usr-cand-1789853241511',
    'x-candidate-id': 'usr-cand-1789853241511',
    'x-user-role': 'candidate',
    'Authorization': 'Bearer test-zbasu'
  });
  const d3 = t3.body?.data;
  assert(
    t3.status === 200 &&
    d3?.candidate?.name === 'Z Basu' &&
    d3?.candidate?.party === 'Aam Aadmi Party' &&
    d3?.constituency?.name === 'Lucknow Central (AC-101)' &&
    d3?.campaignName === '[ASSEMBLY] Lucknow Central (AC-101) Assembly Campaign' &&
    Number(d3?.metrics?.budgetTotal) === 1500000 &&
    Number(d3?.metrics?.volunteersCount) === 103 &&
    Number(d3?.metrics?.pendingTasksCount) === 30,
    'Candidate Z Basu receives authoritative PostgreSQL campaign data (Z Basu / Lucknow Central / ₹15L / 103 Vols / 30 Tasks)'
  );

  // TEST 4: Candidate Cross-Scope Access Block
  const t4 = await makeRequest('/api/campaign-admin/data?candidateId=cand-001', {
    'x-user-id': 'usr-cand-1789853241511',
    'x-candidate-id': 'usr-cand-1789853241511',
    'x-user-role': 'candidate',
    'Authorization': 'Bearer test-zbasu'
  });
  assert(
    t4.status === 403 && t4.body?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
    'Candidate attempting cross-scope candidateId override is BLOCKED (403 FORBIDDEN_CANDIDATE_ACCESS)'
  );

  // TEST 5: Scoped Admin Access to Assigned Candidate
  const t5 = await makeRequest('/api/campaign-admin/data', {
    'x-user-id': '3035',
    'x-assigned-candidate-id': 'usr-cand-1789853241511',
    'x-user-role': 'admin',
    'Authorization': 'Bearer test-admin'
  });
  assert(
    t5.status === 200 && t5.body?.data?.candidate?.name === 'Z Basu',
    'Campaign Admin assigned to Z Basu resolves authoritative Z Basu campaign data (200)'
  );

  // TEST 6: Scoped Admin Cross-Scope Access Block
  const t6 = await makeRequest('/api/campaign-admin/data?candidateId=cand-001', {
    'x-user-id': '3035',
    'x-assigned-candidate-id': 'usr-cand-1789853241511',
    'x-user-role': 'admin',
    'Authorization': 'Bearer test-admin'
  });
  assert(
    t6.status === 403 && t6.body?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
    'Scoped Campaign Admin attempting to access another candidate is BLOCKED (403 FORBIDDEN_CANDIDATE_ACCESS)'
  );

  // TEST 7: SuperAdmin Access & Candidate Switcher Availability
  const t7 = await makeRequest('/api/campaign-admin/data', {
    'x-user-id': '1',
    'x-user-role': 'super_admin',
    'Authorization': 'Bearer test-super'
  });
  assert(
    t7.status === 200 && Array.isArray(t7.body?.availableCandidates) && t7.body?.availableCandidates.length > 1,
    'Super Admin resolves PostgreSQL campaign data with availableCandidates list for switcher (200)'
  );

  // TEST 8: SuperAdmin Specific Candidate Query
  const t8 = await makeRequest('/api/campaign-admin/data?candidateId=cand-001', {
    'x-user-id': '1',
    'x-user-role': 'super_admin',
    'Authorization': 'Bearer test-super'
  });
  assert(
    t8.status === 200 && t8.body?.data?.candidate?.id === 'cand-001',
    'Super Admin can inspect specific candidate campaign (cand-001) (200)'
  );

  // TEST 9: Candidate updates campaign data
  const t9 = await makeRequest('/api/campaign-admin/update', {
    'x-user-id': 'usr-cand-1789853241511',
    'x-candidate-id': 'usr-cand-1789853241511',
    'x-user-role': 'candidate',
    'Authorization': 'Bearer test-zbasu'
  }, 'POST', { setupProgress: 85 });
  assert(
    t9.status === 200 && t9.body?.success === true,
    'Candidate can update authoritative campaign fields via POST /api/campaign-admin/update (200)'
  );

  // TEST 10: Campaign Manager update block
  const t10 = await makeRequest('/api/campaign-admin/update', {
    'x-user-id': 'cm-1789934992817',
    'x-user-role': 'campaign_manager',
    'Authorization': 'Bearer test-cm'
  }, 'POST', { setupProgress: 90 });
  assert(
    t10.status === 403,
    'Campaign Manager is BLOCKED from POST /api/campaign-admin/update (403)'
  );

  console.log('\n================================================================');
  console.log(`📊 PHASE 2 SUITE SUMMARY: ${passed} / ${total} PASSED`);
  console.log('================================================================');

  if (passed !== total) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
