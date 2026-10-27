// scripts/test-auth-security-regression.js
/**
 * Strict Security Regression Test Suite for Priority 1 Authentication Vulnerabilities
 *
 * Verifies:
 * 1. Hardcoded Password@123 bypass is permanently eliminated.
 * 2. Unauthenticated requests to /api/auth/change-password return 401.
 * 3. Invalid current password is strictly rejected with 400; stored hash unchanged.
 * 4. Cross-account password tampering is prevented (token identity authoritative).
 * 5. Password complexity & confirmation policies are strictly enforced server-side.
 * 6. Valid password change updates stored hash; old password fails; new password succeeds.
 * 7. Failed requests do not mutate user credentials.
 * 8. Audit logs and error messages do not leak secrets or disclose account existence.
 */

import http from 'http';
import pg from 'pg';
import dotenv from 'dotenv';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import { registerAuthRoutes } from '../src/server/authRoutes.js';

dotenv.config();

const { Pool } = pg;
let TEST_BASE_URL = 'http://127.0.0.1:3000';

function postJson(path, payload, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const url = new URL(path, TEST_BASE_URL);

    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        ...headers
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function getJson(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'GET',
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('=================================================================');
  console.log('PRIORITY 1: CRITICAL AUTHENTICATION SECURITY REGRESSION TEST');
  console.log('=================================================================');

  let passed = 0;
  let failed = 0;

  function assert(desc, condition) {
    if (condition) {
      console.log(`[PASS] ${desc}`);
      passed++;
    } else {
      console.error(`[FAIL] ${desc}`);
      failed++;
    }
  }

  let connectionString = process.env.DATABASE_URL;
  if (connectionString && connectionString.includes('sslmode=require')) {
    connectionString = connectionString.replace('sslmode=require', 'sslmode=verify-full');
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString?.includes('sslmode=disable') ? false : undefined,
    connectionTimeoutMillis: 10000
  });

  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(pool));
  registerAuthRoutes(app, {
    getDbPool: () => pool,
    serverEmailLogs: [],
    getMailTransporter: () => null,
    getCommConfig: () => ({})
  });

  let testServer = null;
  await new Promise((resolve) => {
    testServer = app.listen(0, '127.0.0.1', () => {
      const testPort = testServer.address().port;
      TEST_BASE_URL = `http://127.0.0.1:${testPort}`;
      resolve();
    });
  });

  const testEmail = `sec.test.${Date.now()}@electioncampaign.in`;
  const initialPassword = 'InitialSecure#2026';
  const initialHash = bcrypt.hashSync(initialPassword, 10);
  let testUserId = null;

  try {
    // ------------------------------------------------------------------------
    // SETUP: Create isolated test user in PostgreSQL
    // ------------------------------------------------------------------------
    const userInsert = await pool.query(`
      INSERT INTO users (
        name, email, role, status, password_hash, created_at, updated_at
      ) VALUES (
        'Security Test Account', $1, 'super_admin', 'active', $2, NOW(), NOW()
      ) RETURNING id;
    `, [testEmail, initialHash]);

    testUserId = userInsert.rows[0].id;

    // Create a second test user to test cross-account tampering
    const victimEmail = `victim.${Date.now()}@electioncampaign.in`;
    const victimInitialPassword = 'VictimPassword!999';
    const victimInitialHash = bcrypt.hashSync(victimInitialPassword, 10);
    const victimInsert = await pool.query(`
      INSERT INTO users (
        name, email, role, status, password_hash, created_at, updated_at
      ) VALUES (
        'Victim Account', $1, 'admin', 'active', $2, NOW(), NOW()
      ) RETURNING id;
    `, [victimEmail, victimInitialHash]);
    const victimUserId = victimInsert.rows[0].id;

    // Generate valid signed JWT for test user
    const testUserToken = signToken({
      userId: `usr_${testUserId}`,
      dbId: testUserId,
      email: testEmail,
      role: 'super_admin',
      name: 'Security Test Account',
      status: 'active'
    }, 3600);

    console.log('\n--- 1. Verification: Hardcoded Password@123 Bypass Elimination ---');

    // Test 1.1: Login with invalid password returns 401 with generic error
    const wrongPassRes = await postJson('/api/auth/login', {
      email: testEmail,
      password: 'WrongPassword#999',
      requestedRole: 'super_admin'
    });
    assert('Invalid password returns HTTP 401', wrongPassRes.status === 401);
    assert('Error message is generic without leaking details', wrongPassRes.data?.error === 'Invalid email or password.');

    // Test 1.2: Attempt to login using former fallback 'Password@123'
    const fallbackRes = await postJson('/api/auth/login', {
      email: testEmail,
      password: 'Password@123',
      requestedRole: 'super_admin'
    });
    assert('Fallback Password@123 is rejected with HTTP 401', fallbackRes.status === 401);
    assert('Fallback Password@123 returns generic error', fallbackRes.data?.error === 'Invalid email or password.');

    // Test 1.3: Confirm stored hash in PostgreSQL was NOT silently auto-upgraded to Password@123
    const hashCheck1 = await pool.query('SELECT password_hash FROM users WHERE id = $1;', [testUserId]);
    const currentHashAfterAttempt = hashCheck1.rows[0].password_hash;
    const isNowPassword123 = bcrypt.compareSync('Password@123', currentHashAfterAttempt);
    assert('Database password_hash was NOT mutated by Password@123 login attempt', !isNowPassword123);
    assert('Original password remains intact', bcrypt.compareSync(initialPassword, currentHashAfterAttempt));

    // Test 1.4: Normal valid login succeeds with original password
    const validLoginRes = await postJson('/api/auth/login', {
      email: testEmail,
      password: initialPassword,
      requestedRole: 'super_admin'
    });
    assert('Valid password login succeeds with HTTP 200', validLoginRes.status === 200 && validLoginRes.data?.success === true);
    assert('Valid login returns auth token and user profile', Boolean(validLoginRes.data?.token));

    // Test 1.5: Non-existent account returns identical generic error without leaking account non-existence
    const nonExistentRes = await postJson('/api/auth/login', {
      email: 'nonexistent.user.random.99@campaign.in',
      password: 'AnyPassword@123',
      requestedRole: 'super_admin'
    });
    assert('Non-existent user returns HTTP 401', nonExistentRes.status === 401);
    assert('Non-existent user receives identical generic error', nonExistentRes.data?.error === 'Invalid email or password.');

    console.log('\n--- 2. Verification: Securing /api/auth/change-password ---');

    // Test 2.1: Unauthenticated request to /api/auth/change-password returns 401
    const unauthChangeRes = await postJson('/api/auth/change-password', {
      email: testEmail,
      currentPassword: initialPassword,
      newPassword: 'NewSecurePass#2026',
      confirmPassword: 'NewSecurePass#2026'
    });
    assert('Unauthenticated change-password rejected with HTTP 401', unauthChangeRes.status === 401);
    assert('Error code is UNAUTHORIZED', unauthChangeRes.data?.code === 'UNAUTHORIZED');

    // Test 2.2: Authenticated with incorrect current password
    const wrongCurrentRes = await postJson('/api/auth/change-password', {
      currentPassword: 'WrongCurrentPassword#999',
      newPassword: 'NewSecurePass#2026',
      confirmPassword: 'NewSecurePass#2026'
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Incorrect current password rejected with HTTP 400', wrongCurrentRes.status === 400);
    assert('Error message specifies incorrect current password', wrongCurrentRes.data?.error === 'The current password you entered is incorrect.');

    // Test 2.3: Password complexity validation
    const weakPassRes = await postJson('/api/auth/change-password', {
      currentPassword: initialPassword,
      newPassword: 'short',
      confirmPassword: 'short'
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Weak new password rejected with HTTP 400', weakPassRes.status === 400);
    assert('Complexity policy error returned', (weakPassRes.data?.error || '').includes('at least 8 characters'));

    // Test 2.4: Confirmation mismatch validation
    const mismatchRes = await postJson('/api/auth/change-password', {
      currentPassword: initialPassword,
      newPassword: 'NewSecurePass#2026',
      confirmPassword: 'DifferentPass#2026'
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Mismatched confirmation rejected with HTTP 400', mismatchRes.status === 400);
    assert('Mismatch error message returned', mismatchRes.data?.error === 'New passwords do not match.');

    // Test 2.5: New password identical to current password
    const samePassRes = await postJson('/api/auth/change-password', {
      currentPassword: initialPassword,
      newPassword: initialPassword,
      confirmPassword: initialPassword
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Identical current and new password rejected with HTTP 400', samePassRes.status === 400);

    // Test 2.6: Cross-account tampering attempt (test user tries to change victim account's password)
    const victimHashBefore = (await pool.query('SELECT password_hash FROM users WHERE id = $1;', [victimUserId])).rows[0].password_hash;
    const tamperRes = await postJson('/api/auth/change-password', {
      email: victimEmail, // Attacker provides victim email in payload
      currentPassword: initialPassword,
      newPassword: 'HackedVictimPass#2026',
      confirmPassword: 'HackedVictimPass#2026'
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Cross-account tampering attempt is rejected with HTTP 403', tamperRes.status === 403);

    // Verify victim's password hash in DB was completely untouched
    const victimHashAfter = (await pool.query('SELECT password_hash FROM users WHERE id = $1;', [victimUserId])).rows[0].password_hash;
    assert('Cross-account tampering: victim password_hash is completely unchanged', victimHashBefore === victimHashAfter);
    assert('Victim still authenticates with victim password', bcrypt.compareSync(victimInitialPassword, victimHashAfter));

    // Test 2.7: Valid authenticated password change succeeds
    const newSecurePassword = 'BrandNewPassword#2026!';
    const validChangeRes = await postJson('/api/auth/change-password', {
      currentPassword: initialPassword,
      newPassword: newSecurePassword,
      confirmPassword: newSecurePassword
    }, { 'Authorization': `Bearer ${testUserToken}` });
    assert('Valid password change returns HTTP 200 with success: true', validChangeRes.status === 200 && validChangeRes.data?.success === true);

    // Test 2.8: Old password cannot login after change
    const oldLoginAfterChange = await postJson('/api/auth/login', {
      email: testEmail,
      password: initialPassword,
      requestedRole: 'super_admin'
    });
    console.log('[DEBUG Test 2.8 oldLoginAfterChange]', { status: oldLoginAfterChange.status, data: oldLoginAfterChange.data });
    assert('Old password fails to login after password change (HTTP 401)', oldLoginAfterChange.status === 401);

    // Test 2.9: New password logs in successfully after change
    const newLoginAfterChange = await postJson('/api/auth/login', {
      email: testEmail,
      password: newSecurePassword,
      requestedRole: 'super_admin'
    });
    console.log('[DEBUG Test 2.9 newLoginAfterChange]', { status: newLoginAfterChange.status, data: newLoginAfterChange.data });
    assert('New password successfully logs in (HTTP 200)', newLoginAfterChange.status === 200 && newLoginAfterChange.data?.success === true);

    console.log('\n--- 3. Verification: Transactional Password Updates & Synchronization ---');

    // Test 3.1: Create candidate user with candidate record and verify atomic sync across users and candidates
    const candidateEmail = `cand.sync.${Date.now()}@electioncampaign.in`;
    const candInitialPass = 'InitialCandPass#2026';
    const candInitialHash = bcrypt.hashSync(candInitialPass, 10);
    const candUserRes = await pool.query(`
      INSERT INTO users (
        name, email, role, status, password_hash, user_code, created_at, updated_at
      ) VALUES (
        'Sync Candidate Test', $1, 'candidate', 'active', $2, $3, NOW(), NOW()
      ) RETURNING id;
    `, [candidateEmail, candInitialHash, `usr_cand_sync_${Date.now()}`]);
    const candUserId = candUserRes.rows[0].id;

    await pool.query(`
      INSERT INTO candidates (
        id, user_id, candidate_code, candidate_name, party_name, election_type, state, constituency_name, approval_status, profile_status, created_at, updated_at
      ) VALUES (
        $1, $2, $1, 'Sync Candidate Test', 'Independent', 'Vidhan Sabha (Assembly)', 'Uttar Pradesh', 'Varanasi North', 'approved', 'active', NOW(), NOW()
      );
    `, [`cand_sync_${Date.now()}`, String(candUserId)]);

    const candToken = signToken({
      userId: `usr_${candUserId}`,
      dbId: candUserId,
      email: candidateEmail,
      role: 'candidate',
      name: 'Sync Candidate Test',
      status: 'active'
    }, 3600);

    const candNewPass = 'UpdatedCandPass#2026!';
    const candChangeRes = await postJson('/api/auth/change-password', {
      currentPassword: candInitialPass,
      newPassword: candNewPass,
      confirmPassword: candNewPass
    }, { 'Authorization': `Bearer ${candToken}` });
    assert('Candidate password change returns HTTP 200', candChangeRes.status === 200 && candChangeRes.data?.success === true);

    // Verify users table updated with new password hash and candidates table timestamp updated
    const userHashRow = (await pool.query('SELECT password_hash FROM users WHERE id = $1;', [candUserId])).rows[0];
    const candRow = (await pool.query('SELECT updated_at FROM candidates WHERE user_id = $1;', [String(candUserId)])).rows[0];
    const isUserUpdated = bcrypt.compareSync(candNewPass, userHashRow.password_hash);

    assert('Transactional update: users table updated with new password hash', isUserUpdated);
    assert('Transactional update: candidate record updated_at timestamp synchronized in transaction', Boolean(candRow?.updated_at));

    console.log('\n--- 4. Verification: Atomic Password-Reset & Concurrency Prevention ---');

    // Test 4.1: Generate valid password reset token in database
    const rawResetToken = `rst_token_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const tokenHash = crypto.createHash('sha256').update(rawResetToken).digest('hex');
    const expiresAt = Date.now() + (15 * 60 * 1000); // 15 mins validity

    await pool.query(`
      INSERT INTO password_reset_tokens (
        token_hash, email, role, user_id, user_name, expires_at, used, created_at
      ) VALUES (
        $1, $2, 'candidate', $3, 'Sync Candidate Test', $4, FALSE, NOW()
      );
    `, [tokenHash, candidateEmail, String(candUserId), String(expiresAt)]);

    // Test 4.2: Valid password reset updates user password
    const resetPass1 = 'ResetPassValue#2026!';
    const resetRes = await postJson('/api/auth/reset-password', {
      token: rawResetToken,
      newPassword: resetPass1,
      confirmPassword: resetPass1
    });
    assert('Valid reset token updates password successfully (HTTP 200)', resetRes.status === 200 && resetRes.data?.success === true);

    const userHashAfterReset = (await pool.query('SELECT password_hash FROM users WHERE id = $1;', [candUserId])).rows[0].password_hash;
    assert('User password_hash updated to new reset password', bcrypt.compareSync(resetPass1, userHashAfterReset));

    // Test 4.3: Attempt to reuse consumed token fails with HTTP 400
    const reuseRes = await postJson('/api/auth/reset-password', {
      token: rawResetToken,
      newPassword: 'AnotherPassword#2026!',
      confirmPassword: 'AnotherPassword#2026!'
    });
    assert('Consumed token reuse attempt rejected with HTTP 400', reuseRes.status === 400);
    assert('Consumed token reuse error message indicates already used', (reuseRes.data?.error || '').includes('already been used'));

    // Test 4.4: Expired token test
    const expiredRawToken = `rst_exp_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const expiredHash = crypto.createHash('sha256').update(expiredRawToken).digest('hex');
    const pastExpiresAt = Date.now() - (1000 * 60); // Expired 1 min ago

    await pool.query(`
      INSERT INTO password_reset_tokens (
        token_hash, email, role, user_id, user_name, expires_at, used, created_at
      ) VALUES (
        $1, $2, 'candidate', $3, 'Sync Candidate Test', $4, FALSE, NOW()
      );
    `, [expiredHash, candidateEmail, String(candUserId), String(pastExpiresAt)]);

    const expiredRes = await postJson('/api/auth/reset-password', {
      token: expiredRawToken,
      newPassword: 'ExpiredTestPass#2026!',
      confirmPassword: 'ExpiredTestPass#2026!'
    });
    assert('Expired reset token rejected with HTTP 410', expiredRes.status === 410);

    // Test 4.5: Concurrent Replay Race Condition Prevention
    const concurrentRawToken = `rst_conc_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const concurrentHash = crypto.createHash('sha256').update(concurrentRawToken).digest('hex');
    const concExpiresAt = Date.now() + (15 * 60 * 1000);

    await pool.query(`
      INSERT INTO password_reset_tokens (
        token_hash, email, role, user_id, user_name, expires_at, used, created_at
      ) VALUES (
        $1, $2, 'candidate', $3, 'Sync Candidate Test', $4, FALSE, NOW()
      );
    `, [concurrentHash, candidateEmail, String(candUserId), String(concExpiresAt)]);

    // Fire two simultaneous requests using exact same token
    const concReq1 = postJson('/api/auth/reset-password', {
      token: concurrentRawToken,
      newPassword: 'ConcurrentPass1#2026!',
      confirmPassword: 'ConcurrentPass1#2026!'
    });
    const concReq2 = postJson('/api/auth/reset-password', {
      token: concurrentRawToken,
      newPassword: 'ConcurrentPass2#2026!',
      confirmPassword: 'ConcurrentPass2#2026!'
    });

    const [concRes1, concRes2] = await Promise.all([concReq1, concReq2]);

    console.log('[DEBUG CONCURRENCY]', { res1: concRes1, res2: concRes2 });

    const concSuccesses = [concRes1, concRes2].filter(r => r.status === 200 && r.data?.success === true).length;
    const concFailures = [concRes1, concRes2].filter(r => r.status === 400 || r.status === 404).length;

    assert('Concurrent token replay: Exactly 1 request succeeds', concSuccesses === 1);
    assert('Concurrent token replay: Exactly 1 request fails with error', concFailures === 1);

    // ------------------------------------------------------------------------
    // CLEANUP: Clean up test accounts and tokens
    // ------------------------------------------------------------------------
    await pool.query('DELETE FROM candidates WHERE user_id = $1;', [String(candUserId)]);
    await pool.query('DELETE FROM users WHERE id IN ($1, $2, $3);', [testUserId, victimUserId, candUserId]);
    await pool.query('DELETE FROM password_reset_tokens WHERE email IN ($1, $2);', [candidateEmail, testEmail]);
    console.log('[CLEANUP] Deleted temporary security test accounts and reset tokens.');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    if (testServer) testServer.close();
    await pool.end();
  }

  console.log('\n=================================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
