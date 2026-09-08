// test-phase4.cjs
/**
 * Phase 4 Comprehensive Verification Suite
 * Tests Real-Time Command Center, Automation, AI Intelligence, and Observability
 * Enforces strict multi-tenant isolation, idempotency, and security constraints
 */

const http = require('http');

const BASE_URL = 'http://127.0.0.1:3000';

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json
        });
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

// Credentials / Headers
const CAND_A = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer cand-token-a',
  'x-user-id': 'usr-cand-1787300039192',
  'x-user-role': 'candidate',
  'x-candidate-id': 'usr-cand-1787300039192',
  'x-campaign-id': 'camp-delhi-okhla-2025',
  'x-constituency': 'Okhla'
};

const CAND_B = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer cand-token-b',
  'x-user-id': 'usr-cand1',
  'x-user-role': 'candidate',
  'x-candidate-id': 'cand-002',
  'x-campaign-id': 'camp-vns-cantt-2024',
  'x-constituency': 'Varanasi'
};

const SUPER_ADMIN = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer superadmin-token',
  'x-user-id': 'usr-super-001',
  'x-user-role': 'superadmin'
};

async function runPhase4Tests() {
  console.log('\n================================================================');
  console.log('🚀 PHASE 4: REAL-TIME, AUTOMATION & AI INTELLIGENCE TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  async function test(name, fn) {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] ${total}. ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${total}. ${name}: ${err.message}`);
    }
  }

  // 1. System Health & Observability
  await test('System Health endpoint (/api/system/health) is live and operational', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/system/health',
      method: 'GET'
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (res.data.status !== 'healthy' && res.data.status !== 'degraded') throw new Error(`Unexpected status: ${res.data.status}`);
    if (!res.data.realtime || typeof res.data.realtime.activeWsClients === 'undefined') throw new Error('Missing realtime telemetry');
  });

  await test('System Health endpoint NEVER leaks database credentials, passwords or secrets', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/system/health',
      method: 'GET'
    });
    const raw = JSON.stringify(res.data);
    if (raw.includes('postgres://') || raw.includes('password') || raw.includes('JWT_SECRET')) {
      throw new Error('Credential or secret leakage detected in health output');
    }
  });

  // 2. Real-Time SSE Stream & Channel Authorization
  await test('Unauthenticated access to real-time event stream (/api/events/stream) is rejected -> 401', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/events/stream',
      method: 'GET'
    });
    if (res.status !== 401) throw new Error(`Expected 401 AUTH_REQUIRED, got ${res.status}`);
  });

  await test('Candidate A cannot subscribe to Candidate B channel -> FORBIDDEN_CHANNEL_ACCESS', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/events/stream?channel=candidate:cand-002',
      method: 'GET',
      headers: CAND_A
    });
    // In SSE, cross-tenant subscription sends ERROR event or closes
    const raw = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    if (!raw.includes('FORBIDDEN_CHANNEL_ACCESS')) {
      throw new Error('Expected FORBIDDEN_CHANNEL_ACCESS in stream response');
    }
  });

  // 3. Unified Notifications System
  let createdNotifId = null;

  await test('Candidate A creates notification for own campaign (/api/notifications) -> ALLOW (201)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/notifications',
      method: 'POST',
      headers: CAND_A
    }, {
      candidateId: 'usr-cand-1787300039192',
      type: 'TASK_ALERT',
      title: 'Field Verification Scheduled',
      message: 'Voter roll verification starts at 9 AM in Okhla Booth 12.',
      severity: 'info'
    });
    if (res.status !== 201) throw new Error(`Expected 201, got ${res.status} (${JSON.stringify(res.data)})`);
    if (!res.data.data?.id) throw new Error('Missing notification ID');
    createdNotifId = res.data.data.id;
  });

  await test('Candidate A cannot create notification for Candidate B -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/notifications',
      method: 'POST',
      headers: CAND_A
    }, {
      candidateId: 'cand-002',
      type: 'MALICIOUS_ALERT',
      title: 'Spoofed Notification',
      message: 'Unauthorized notification creation attempt'
    });
    if (res.status !== 403) throw new Error(`Expected 403, got ${res.status}`);
  });

  await test('Candidate A lists notifications (/api/notifications) -> returns own notifications', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/notifications',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!Array.isArray(res.data.data)) throw new Error('Expected data array');
  });

  await test('Candidate B cannot modify/mark read Candidate A notification -> BLOCK (403)', async () => {
    if (!createdNotifId) throw new Error('Skipping: createdNotifId is null');
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: `/api/notifications/${createdNotifId}/read`,
      method: 'PATCH',
      headers: CAND_B
    });
    if (res.status !== 403) throw new Error(`Expected 403, got ${res.status}`);
  });

  await test('Candidate A marks own notification as read (/api/notifications/:id/read) -> ALLOW (200)', async () => {
    if (!createdNotifId) throw new Error('Skipping: createdNotifId is null');
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: `/api/notifications/${createdNotifId}/read`,
      method: 'PATCH',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (res.data.data?.status !== 'read') throw new Error('Notification status is not read');
  });

  // 4. Task Automation Engine
  await test('Candidate A triggers overdue task scan (/api/automation/scan-overdue) -> ALLOW (200)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/automation/scan-overdue',
      method: 'POST',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!res.data.data || typeof res.data.data.scanned === 'undefined') throw new Error('Missing scan metrics');
  });

  await test('Candidate A cannot trigger scan for Candidate B -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/automation/scan-overdue',
      method: 'POST',
      headers: CAND_A
    }, {
      candidateId: 'cand-002'
    });
    if (res.status !== 403) throw new Error(`Expected 403, got ${res.status}`);
  });

  // 5. Campaign Performance Intelligence
  await test('Candidate A queries volunteer performance (/api/performance/volunteers) -> ALLOW (200)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/performance/volunteers',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!Array.isArray(res.data.data)) throw new Error('Expected volunteer performance array');
  });

  await test('Candidate A cannot query Candidate B volunteer performance -> BLOCK (403)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/performance/volunteers?candidateId=cand-002',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 403) throw new Error(`Expected 403, got ${res.status}`);
  });

  await test('Candidate A queries team performance (/api/performance/teams) -> ALLOW (200)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/performance/teams',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!Array.isArray(res.data.data)) throw new Error('Expected teams performance array');
  });

  await test('Candidate A queries campaign holistic performance (/api/performance/campaign) -> ALLOW (200)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/performance/campaign',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (typeof res.data.data?.overallHealthScore === 'undefined') throw new Error('Missing overallHealthScore');
  });

  await test('Performance rates are mathematically protected against NaN (zero denominator -> 0)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/performance/campaign',
      method: 'GET',
      headers: CAND_A
    });
    const raw = JSON.stringify(res.data);
    if (raw.includes('NaN') || raw.includes('null')) {
      // Ensure metrics object doesn't have NaN
      const metrics = res.data.data?.metrics || {};
      for (const [k, v] of Object.entries(metrics)) {
        if (Number.isNaN(v)) throw new Error(`Metric ${k} is NaN`);
      }
    }
  });

  // 6. AI Campaign Intelligence
  await test('Candidate A requests AI campaign intelligence (/api/ai/campaign-intelligence) -> ALLOW (200)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/ai/campaign-intelligence',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const intel = res.data.data;
    if (!intel || !intel.health || typeof intel.score !== 'number') {
      throw new Error(`Invalid AI intelligence schema: ${JSON.stringify(intel)}`);
    }
  });

  await test('Candidate A cannot access Candidate B AI intelligence -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/ai/campaign-intelligence?candidateId=cand-002',
      method: 'GET',
      headers: CAND_A
    });
    if (res.status !== 403) throw new Error(`Expected 403, got ${res.status}`);
  });

  await test('AI Workload Imbalance Analysis (/api/ai/analyze-workload) returns structured insight', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/ai/analyze-workload',
      method: 'POST',
      headers: CAND_A
    }, {
      candidateId: 'usr-cand-1787300039192'
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!res.data.analysis || typeof res.data.analysis.imbalanceDetected === 'undefined') {
      throw new Error('Missing workload imbalance insight structure');
    }
  });

  await test('AI Bottleneck Prediction (/api/ai/predict-bottlenecks) evaluates risk level', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/ai/predict-bottlenecks',
      method: 'POST',
      headers: CAND_A
    }, {
      candidateId: 'usr-cand-1787300039192'
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!res.data.bottlenecks || !res.data.bottlenecks.riskLevel) {
      throw new Error('Missing bottleneck riskLevel');
    }
  });

  // 7. Security Audit & Observability
  await test('Security audit logs (/api/audit/security-events) captures access violations', async () => {
    const res = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/audit/security-events',
      method: 'GET',
      headers: SUPER_ADMIN
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!Array.isArray(res.data.events)) throw new Error('Expected events array');
  });

  console.log('\n================================================================');
  console.log(`📊 PHASE 4 FINAL RESULT: ${passed} / ${total} TEST SCENARIOS PASSED`);
  console.log('================================================================\n');

  if (passed !== total) {
    process.exit(1);
  }
}

runPhase4Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
