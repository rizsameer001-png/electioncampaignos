const http = require('http');
const pg = require('pg');
const bcrypt = require('bcryptjs');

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

async function run() {
  console.log('================================================================');
  console.log('🛡️ DELETED CANDIDATE LOGIN CLASSIFICATION & STATE MACHINE TEST');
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

  const timestamp = Date.now();
  const deletedCandId = `usr-cand-del-${timestamp}`;
  const deletedEmail = `deleted.cand.${timestamp}@campaign.in`;

  const suspendedCandId = `usr-cand-susp-${timestamp}`;
  const suspendedEmail = `susp.cand.${timestamp}@campaign.in`;

  const rejectedCandId = `usr-cand-rej-${timestamp}`;
  const rejectedEmail = `rej.cand.${timestamp}@campaign.in`;

  const pendingCandId = `usr-cand-pend-${timestamp}`;
  const pendingEmail = `pend.cand.${timestamp}@campaign.in`;

  const approvedCandId = `usr-cand-appr-${timestamp}`;
  const approvedEmail = `appr.cand.${timestamp}@campaign.in`;

  const passwordHash = bcrypt.hashSync('Password@123', 10);

  try {
    // 1. Create Deleted Candidate (profile_status='deleted', approval_status='rejected', users.status='inactive')
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Deleted Candidate', 'Democratic Party', 'Varanasi North', 'assembly', 'rejected', 'deleted');
    `, [deletedCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, password_hash)
      VALUES ($1, 'Deleted Candidate', $2, 'candidate', 'inactive', 'Varanasi North', $3);
    `, [deletedCandId, deletedEmail, passwordHash]);

    // 2. Create Suspended Candidate (profile_status='suspended', approval_status='suspended', users.status='suspended')
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Suspended Candidate', 'Democratic Party', 'Varanasi South', 'assembly', 'suspended', 'suspended');
    `, [suspendedCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, password_hash)
      VALUES ($1, 'Suspended Candidate', $2, 'candidate', 'suspended', 'Varanasi South', $3);
    `, [suspendedCandId, suspendedEmail, passwordHash]);

    // 3. Create Rejected Candidate (profile_status='rejected', approval_status='rejected', users.status='rejected')
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Rejected Candidate', 'Democratic Party', 'Lucknow Central', 'assembly', 'rejected', 'rejected');
    `, [rejectedCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, password_hash)
      VALUES ($1, 'Rejected Candidate', $2, 'candidate', 'rejected', 'Lucknow Central', $3);
    `, [rejectedCandId, rejectedEmail, passwordHash]);

    // 4. Create Pending Candidate (profile_status='pending_approval', approval_status='pending', users.status='pending_approval')
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Pending Candidate', 'Democratic Party', 'Kanpur Cantt', 'assembly', 'pending', 'pending_approval');
    `, [pendingCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, password_hash)
      VALUES ($1, 'Pending Candidate', $2, 'candidate', 'pending_approval', 'Kanpur Cantt', $3);
    `, [pendingCandId, pendingEmail, passwordHash]);

    // 5. Create Approved Candidate (profile_status='active', approval_status='approved', users.status='active')
    await pool.query(`
      INSERT INTO candidates (id, candidate_code, candidate_name, party_name, constituency_name, election_type, approval_status, profile_status)
      VALUES ($1, $1, 'Approved Candidate', 'Democratic Party', 'Delhi Central', 'assembly', 'approved', 'active');
    `, [approvedCandId]);

    await pool.query(`
      INSERT INTO candidate_profiles (id, user_id, name, party, constituency_name, election_type, state)
      VALUES ($1, $1, 'Approved Candidate', 'Democratic Party', 'Delhi Central', 'assembly', 'Delhi (NCT)');
    `, [approvedCandId]);

    await pool.query(`
      INSERT INTO users (user_code, name, email, role, status, constituency_name, password_hash)
      VALUES ($1, 'Approved Candidate', $2, 'candidate', 'active', 'Delhi Central', $3);
    `, [approvedCandId, approvedEmail, passwordHash]);

    // TEST 1: Deleted candidate attempts to login -> HTTP 403, CANDIDATE_ACCOUNT_DELETED
    const resDeleted = await makeRequest('/api/auth/login', {}, 'POST', {
      email: deletedEmail,
      password: 'Password@123',
      requestedRole: 'candidate'
    });

    assert(
      resDeleted.status === 403,
      `Deleted candidate login returns HTTP 403 (got ${resDeleted.status})`
    );
    assert(
      resDeleted.body?.code === 'CANDIDATE_ACCOUNT_DELETED',
      `Deleted candidate response code is 'CANDIDATE_ACCOUNT_DELETED' (got '${resDeleted.body?.code}')`
    );
    assert(
      resDeleted.body?.error === 'This candidate account has been deleted by SuperAdmin HQ. Login and campaign access are disabled.',
      `Deleted candidate error message matches specification`
    );
    assert(
      !resDeleted.body?.token && !resDeleted.body?.user,
      `Deleted candidate response does NOT issue a JWT token or user session`
    );
    assert(
      resDeleted.body?.code !== 'CANDIDATE_APPROVAL_PENDING',
      `Deleted candidate response is NOT classified as CANDIDATE_APPROVAL_PENDING`
    );

    // TEST 2: Suspended candidate attempts to login -> ACCOUNT_SUSPENDED
    const resSuspended = await makeRequest('/api/auth/login', {}, 'POST', {
      email: suspendedEmail,
      password: 'Password@123',
      requestedRole: 'candidate'
    });

    assert(
      resSuspended.body?.code === 'ACCOUNT_SUSPENDED',
      `Suspended candidate returns ACCOUNT_SUSPENDED (got '${resSuspended.body?.code}')`
    );

    // TEST 3: Rejected candidate attempts to login -> CANDIDATE_REJECTED
    const resRejected = await makeRequest('/api/auth/login', {}, 'POST', {
      email: rejectedEmail,
      password: 'Password@123',
      requestedRole: 'candidate'
    });

    assert(
      resRejected.body?.code === 'CANDIDATE_REJECTED',
      `Rejected candidate returns CANDIDATE_REJECTED (got '${resRejected.body?.code}')`
    );

    // TEST 4: Pending candidate attempts to login -> CANDIDATE_APPROVAL_PENDING
    const resPending = await makeRequest('/api/auth/login', {}, 'POST', {
      email: pendingEmail,
      password: 'Password@123',
      requestedRole: 'candidate'
    });

    assert(
      resPending.body?.code === 'CANDIDATE_APPROVAL_PENDING',
      `Pending candidate returns CANDIDATE_APPROVAL_PENDING (got '${resPending.body?.code}')`
    );

    // TEST 5: Approved + Active candidate logs in successfully -> HTTP 200, JWT token
    const resApproved = await makeRequest('/api/auth/login', {}, 'POST', {
      email: approvedEmail,
      password: 'Password@123',
      requestedRole: 'candidate'
    });

    assert(
      resApproved.status === 200 && resApproved.body?.success === true && !!resApproved.body?.token,
      `Approved and active candidate logs in successfully with valid JWT token (200)`
    );

    // TEST 6: Deleted candidate token against /api/auth/me
    const deletedToken = Buffer.from(JSON.stringify({
      role: 'candidate',
      email: deletedEmail,
      userId: deletedCandId,
      status: 'inactive'
    })).toString('base64');

    const resMeDeleted = await makeRequest('/api/auth/me', {
      'Authorization': `Bearer ${deletedToken}`
    });

    assert(
      resMeDeleted.status === 403 && resMeDeleted.body?.code === 'CANDIDATE_ACCOUNT_DELETED',
      `Deleted candidate session validation via /api/auth/me returns HTTP 403 CANDIDATE_ACCOUNT_DELETED`
    );

  } finally {
    // Cleanup temporary test records
    await pool.query('DELETE FROM candidates WHERE id IN ($1, $2, $3, $4, $5);', [deletedCandId, suspendedCandId, rejectedCandId, pendingCandId, approvedCandId]).catch(() => {});
    await pool.query('DELETE FROM candidate_profiles WHERE id IN ($1, $2, $3, $4, $5);', [deletedCandId, suspendedCandId, rejectedCandId, pendingCandId, approvedCandId]).catch(() => {});
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3, $4, $5);', [deletedEmail, suspendedEmail, rejectedEmail, pendingEmail, approvedEmail]).catch(() => {});
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passed} / ${total} PASSED`);
  console.log('================================================================');

  if (passed !== total) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
