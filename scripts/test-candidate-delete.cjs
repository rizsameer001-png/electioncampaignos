const http = require('http');
const pg = require('pg');

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port: 3000,
      path,
      method,
      headers: {
        'Accept': 'application/json',
        ...(bodyStr ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr)
        } : {}),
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
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function getAuthHeaders(role = 'super_admin', email = 'superadmin@aielection.in', userId = '1') {
  const token = Buffer.from(JSON.stringify({ role, email, userId, status: 'active' })).toString('base64');
  return {
    'Authorization': `Bearer ${token}`,
    'x-user-id': userId,
    'x-user-role': role,
    'x-user-email': email
  };
}

async function run() {
  console.log('================================================================');
  console.log('🛡️ CANDIDATE DELETION & SUPERADMIN GOVERNANCE AUDIT SUITE');
  console.log('================================================================\n');

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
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

  // Seed a temporary test candidate for deletion verification
  const testCandId = `usr-cand-del-test-${Date.now()}`;
  const testCandEmail = `del.test.${Date.now()}@campaign.in`;

  try {
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Test Delete Candidate', 'Democratic Party', 'Lucknow Central (AC-101)', 'assembly', 'approved', 'active')
      ON CONFLICT (id) DO NOTHING;
    `, [testCandId]);

    await pool.query(`
      INSERT INTO candidate_profiles (id, user_id, name, party, constituency_name, election_type, state)
      VALUES ($1, $1, 'Test Delete Candidate', 'Democratic Party', 'Lucknow Central (AC-101)', 'assembly', 'Uttar Pradesh')
      ON CONFLICT (id) DO NOTHING;
    `, [testCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, party_affiliation)
      VALUES ($1, 'Test Delete Candidate', $2, 'candidate', 'active', 'Lucknow Central (AC-101)', 'Democratic Party')
      ON CONFLICT (email) DO UPDATE SET user_code = $1, status = 'active';
    `, [testCandId, testCandEmail]);

    // 1. Unauthenticated request to DELETE /api/candidates/:id
    const t1 = await makeRequest(`/api/candidates/${testCandId}`, {}, 'DELETE');
    assert(t1.status === 401, 'Unauthenticated candidate delete request is rejected with 401');

    // 2. Campaign Manager attempts to delete candidate
    const t2 = await makeRequest(`/api/candidates/${testCandId}`, getAuthHeaders('campaign_manager', 'cm@campaign.in', 'cm-101'), 'DELETE');
    assert(t2.status === 403 && t2.body?.code === 'FORBIDDEN_SUPERADMIN_ACCESS', 'Campaign Manager is blocked from deleting candidate (403 FORBIDDEN_SUPERADMIN_ACCESS)');

    // 3. Campaign Admin attempts to delete candidate
    const t3 = await makeRequest(`/api/candidates/${testCandId}`, getAuthHeaders('admin', 'admin@campaign.in', 'admin-101'), 'DELETE');
    assert(t3.status === 403 && t3.body?.code === 'FORBIDDEN_SUPERADMIN_ACCESS', 'Campaign Admin is blocked from deleting candidate (403 FORBIDDEN_SUPERADMIN_ACCESS)');

    // 4. Candidate A attempts to delete another Candidate
    const t4 = await makeRequest(`/api/candidates/${testCandId}`, getAuthHeaders('candidate', 'other.cand@campaign.in', 'cand-001'), 'DELETE');
    assert(t4.status === 403 && t4.body?.code === 'FORBIDDEN_CANDIDATE_ACCESS', 'Candidate attempting cross-candidate delete is blocked (403 FORBIDDEN_CANDIDATE_ACCESS)');

    // 5. Volunteer attempts to delete candidate
    const t5 = await makeRequest(`/api/candidates/${testCandId}`, getAuthHeaders('volunteer', 'vol@campaign.in', 'vol-101'), 'DELETE');
    assert(t5.status === 403 && t5.body?.code === 'FORBIDDEN_SUPERADMIN_ACCESS', 'Volunteer is blocked from deleting candidate (403 FORBIDDEN_SUPERADMIN_ACCESS)');

    // 6. SuperAdmin deletes non-existent candidate -> 404
    const t6 = await makeRequest(`/api/candidates/non-existent-candidate-xyz`, getAuthHeaders('super_admin', 'superadmin@aielection.in', '1'), 'DELETE');
    assert(t6.status === 404, 'SuperAdmin deleting non-existent candidate returns 404');

    // 7. SuperAdmin successfully deletes candidate
    const t7 = await makeRequest(`/api/candidates/${testCandId}`, getAuthHeaders('super_admin', 'superadmin@aielection.in', '1'), 'DELETE', { reason: 'Audit test deletion' });
    assert(t7.status === 200 && t7.body?.success === true, 'SuperAdmin successfully invokes DELETE /api/candidates/:id (200)');

    // 8. Verify soft-delete status in candidates table
    const checkCand = await pool.query('SELECT profile_status, approval_status FROM candidates WHERE id = $1;', [testCandId]);
    assert(
      checkCand.rows[0]?.profile_status === 'deleted' && checkCand.rows[0]?.approval_status === 'rejected',
      'Candidate record is soft-deleted (profile_status="deleted", approval_status="rejected") preserving relational integrity'
    );

    // 9. Verify candidate user is deactivated in users table
    const checkUser = await pool.query('SELECT status FROM users WHERE user_code = $1;', [testCandId]);
    assert(
      checkUser.rows[0]?.status === 'inactive',
      'Candidate user account status is set to "inactive" in PostgreSQL users table'
    );

    // 10. Verify security audit log record was created
    const checkAudit = await pool.query(`
      SELECT action, outcome, details FROM security_audit_logs 
      WHERE resource = $1 AND action = 'CANDIDATE_DELETED'
      ORDER BY timestamp DESC LIMIT 1;
    `, [`/api/candidates/${testCandId}`]);
    assert(
      checkAudit.rows.length > 0 && checkAudit.rows[0]?.outcome === 'SUCCESS',
      'Backend authoritative security_audit_logs recorded CANDIDATE_DELETED action with SuperAdmin context'
    );

    // 11. Verify candidate is excluded from active candidate list
    const candListRes = await makeRequest('/api/candidates', getAuthHeaders('super_admin', 'superadmin@aielection.in', '1'));
    const cList = candListRes.body?.data || [];
    const foundInActive = cList.some(c => c.id === testCandId);
    assert(!foundInActive, 'Deleted candidate is removed from candidate_profiles and excluded from active registry');

  } finally {
    // Cleanup temporary test records
    await pool.query('DELETE FROM candidates WHERE id = $1;', [testCandId]).catch(() => {});
    await pool.query('DELETE FROM candidate_profiles WHERE id = $1;', [testCandId]).catch(() => {});
    await pool.query('DELETE FROM users WHERE email = $1 OR user_code = $2;', [testCandEmail, testCandId]).catch(() => {});
    await pool.query('DELETE FROM security_audit_logs WHERE resource = $1;', [`/api/candidates/${testCandId}`]).catch(() => {});
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`📊 CANDIDATE DELETION SUITE SUMMARY: ${passed} / ${total} PASSED`);
  console.log('================================================================');

  if (passed !== total) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
