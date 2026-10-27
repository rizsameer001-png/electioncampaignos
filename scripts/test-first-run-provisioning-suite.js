// scripts/test-first-run-provisioning-suite.js
/**
 * Comprehensive Test Suite for First-Run Account Provisioning & Security
 * AI Election Campaign OS
 */

import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { ensureFirstRunSuperAdmin } from '../src/server/firstRunProvisioning.js';

dotenv.config();

const { Pool } = pg;

async function runTests() {
  console.log('=================================================================');
  console.log('FIRST-RUN ACCOUNT PROVISIONING & SECURITY REGRESSION TEST SUITE');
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

  try {
    // Save original env vars
    const origEmail = process.env.INITIAL_SUPER_ADMIN_EMAIL;
    const origPass = process.env.INITIAL_SUPER_ADMIN_PASSWORD;

    // Test 1: Empty database without authorized credentials does not receive an invented account
    console.log('\n--- Test 1: Empty DB without authorized credentials ---');
    await pool.query('DELETE FROM users;'); // Ensure empty
    process.env.INITIAL_SUPER_ADMIN_EMAIL = '';
    process.env.INITIAL_SUPER_ADMIN_PASSWORD = '';

    const res1 = await ensureFirstRunSuperAdmin(pool);
    const count1 = await pool.query('SELECT COUNT(*) FROM users;');
    assert('Empty DB without credentials does not create accounts', parseInt(count1.rows[0].count, 10) === 0 && res1.success === false);

    // Test 2: Empty database with valid authorized credentials provisions exactly one Super Admin
    console.log('\n--- Test 2: Empty DB with valid authorized credentials ---');
    const testAdminEmail = `firstrun.admin.${Date.now()}@electioncampaign.in`;
    const testAdminPass = 'SecureAdmin#2026!';
    process.env.INITIAL_SUPER_ADMIN_EMAIL = testAdminEmail;
    process.env.INITIAL_SUPER_ADMIN_PASSWORD = testAdminPass;

    const res2 = await ensureFirstRunSuperAdmin(pool);
    const count2 = await pool.query('SELECT COUNT(*) FROM users;');
    assert('Empty DB with valid credentials provisions exactly one Super Admin', parseInt(count2.rows[0].count, 10) === 1 && res2.success === true && res2.provisioned === true);

    // Verify password hash and role
    const userRow = await pool.query('SELECT * FROM users WHERE email = $1;', [testAdminEmail]);
    assert('Provisioned user has role "super_admin"', userRow.rows[0].role === 'super_admin');
    assert('Provisioned user has valid bcrypt hash stored', bcrypt.compareSync(testAdminPass, userRow.rows[0].password_hash));

    // Test 3: Database with existing users is not automatically promoted or reseeded
    console.log('\n--- Test 3: Database with existing users (idempotency & no overwrite) ---');
    const oldHash = userRow.rows[0].password_hash;
    process.env.INITIAL_SUPER_ADMIN_EMAIL = 'another.admin@electioncampaign.in';
    process.env.INITIAL_SUPER_ADMIN_PASSWORD = 'AnotherPass#2026!';

    const res3 = await ensureFirstRunSuperAdmin(pool);
    const count3 = await pool.query('SELECT COUNT(*) FROM users;');
    const userRowAfter = await pool.query('SELECT * FROM users WHERE email = $1;', [testAdminEmail]);
    assert('Database with existing users does not reseed or overwrite', parseInt(count3.rows[0].count, 10) === 1 && userRowAfter.rows[0].password_hash === oldHash && res3.initialized === true);

    // Test 4: Weak password rejection
    console.log('\n--- Test 4: Weak initial password rejection ---');
    await pool.query('DELETE FROM users;');
    process.env.INITIAL_SUPER_ADMIN_EMAIL = 'weak.admin@electioncampaign.in';
    process.env.INITIAL_SUPER_ADMIN_PASSWORD = 'weakpassword'; // no uppercase, number, special char

    const res4 = await ensureFirstRunSuperAdmin(pool);
    const count4 = await pool.query('SELECT COUNT(*) FROM users;');
    assert('Weak initial password is rejected and no account is created', parseInt(count4.rows[0].count, 10) === 0 && res4.success === false);

    // Restore env
    process.env.INITIAL_SUPER_ADMIN_EMAIL = origEmail;
    process.env.INITIAL_SUPER_ADMIN_PASSWORD = origPass;

    // Clean up test records
    await pool.query('DELETE FROM users WHERE email LIKE $1 OR email LIKE $2;', ['%firstrun.admin%', '%weak.admin%']);

    console.log('\n=================================================================');
    console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('=================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test suite error:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runTests();
