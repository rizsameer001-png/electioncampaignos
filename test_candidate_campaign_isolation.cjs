// test_candidate_campaign_isolation.cjs
const http = require('http');

const BASE_URL = 'http://localhost:3000';

function makeRequest(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        ...headers
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body: body });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('=================================================================');
  console.log('VOTERISE — CANDIDATE IDENTITY & CAMPAIGN ISOLATION TEST SUITE');
  console.log('=================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, name, details = '') {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${total}. ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${total}. ${name}`);
      if (details) console.error(`   Details: ${details}`);
    }
  }

  try {
    // TEST 1: Candidate A Login & Resolution (usr-cand-1789852392965 / 563@voteris.in / AAP / Lucknow Central)
    const t1 = await makeRequest('/api/campaign-admin/data', {
      'x-user-id': '563',
      'x-candidate-id': 'usr-cand-1789852392965',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-a'
    });
    const d1 = t1.body?.data;
    assert(
      t1.status === 200 &&
      d1?.candidate?.name === 'Z Basu' &&
      d1?.candidate?.party === 'Aam Aadmi Party' &&
      d1?.constituency?.name === 'Lucknow Central (AC-101)' &&
      d1?.campaignName === '[ASSEMBLY] Lucknow Central (AC-101) Assembly Campaign',
      'Candidate A resolves to Lucknow Central AAP campaign (camp-lko-174 / AC-UP-174)',
      `Status: ${t1.status}, Candidate: ${d1?.candidate?.name}, Party: ${d1?.candidate?.party}, Constituency: ${d1?.constituency?.name}`
    );

    // TEST 2: Candidate A Alias Resolution (usr-cand-z-basu alias maps to Candidate A)
    const t2 = await makeRequest('/api/campaign-admin/data', {
      'x-user-id': '563',
      'x-candidate-id': 'usr-cand-z-basu',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-a-alias'
    });
    const d2 = t2.body?.data;
    assert(
      t2.status === 200 &&
      d2?.candidate?.party === 'Aam Aadmi Party' &&
      d2?.constituency?.name === 'Lucknow Central (AC-101)',
      'Candidate A session alias "usr-cand-z-basu" resolves to Lucknow Central AAP campaign',
      `Status: ${t2.status}, Party: ${d2?.candidate?.party}, Constituency: ${d2?.constituency?.name}`
    );

    // TEST 3: Candidate B Login & Resolution (usr-cand-1789853241511 / 540 / INC / Agra South)
    const t3 = await makeRequest('/api/campaign-admin/data', {
      'x-user-id': '540',
      'x-candidate-id': 'usr-cand-1789853241511',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-b'
    });
    const d3 = t3.body?.data;
    assert(
      t3.status === 200 &&
      d3?.candidate?.party === 'Indian National Congress' &&
      d3?.constituency?.name === 'Agra South' &&
      d3?.campaignName === '[ASSEMBLY] Agra South Campaign',
      'Candidate B resolves to Agra South INC campaign (camp-agr-087 / AC-UP-087)',
      `Status: ${t3.status}, Party: ${d3?.candidate?.party}, Constituency: ${d3?.constituency?.name}`
    );

    // TEST 4: Cross-Candidate Access Block (Candidate A attempting to access Candidate B)
    const t4 = await makeRequest('/api/campaign-admin/data?candidateId=usr-cand-1789853241511', {
      'x-user-id': '563',
      'x-candidate-id': 'usr-cand-1789852392965',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-a'
    });
    assert(
      t4.status === 403 && t4.body?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
      'Candidate A attempting cross-tenant access to Candidate B is BLOCKED (403 FORBIDDEN_CANDIDATE_ACCESS)',
      `Status: ${t4.status}, Code: ${t4.body?.code}`
    );

    // TEST 5: Cross-Candidate Access Block (Candidate B attempting to access Candidate A)
    const t5 = await makeRequest('/api/campaign-admin/data?candidateId=usr-cand-1789852392965', {
      'x-user-id': '540',
      'x-candidate-id': 'usr-cand-1789853241511',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-b'
    });
    assert(
      t5.status === 403 && t5.body?.code === 'FORBIDDEN_CANDIDATE_ACCESS',
      'Candidate B attempting cross-tenant access to Candidate A is BLOCKED (403 FORBIDDEN_CANDIDATE_ACCESS)',
      `Status: ${t5.status}, Code: ${t5.body?.code}`
    );

    // TEST 6: Missing Campaign Enforcement (Unassigned candidate returns 409 CAMPAIGN_MISSING)
    const t6 = await makeRequest('/api/campaign-admin/data', {
      'x-user-id': '999999',
      'x-candidate-id': 'usr-cand-unassigned-99999',
      'x-user-role': 'candidate',
      'Authorization': 'Bearer test-cand-unassigned'
    });
    assert(
      t6.status === 409 && t6.body?.code === 'CAMPAIGN_MISSING',
      'Candidate with missing campaign returns 409 CAMPAIGN_MISSING',
      `Status: ${t6.status}, Code: ${t6.body?.code}, Message: ${t6.body?.message}`
    );

    console.log(`\n=================================================================`);
    console.log(`SUMMARY: ${passed} / ${total} Tests Passed`);
    console.log(`=================================================================\n`);

  } catch (err) {
    console.error('Test error:', err);
  }
}

runTests();
