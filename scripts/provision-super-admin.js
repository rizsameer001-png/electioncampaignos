// scripts/provision-super-admin.js
/**
 * Minimal Super Admin Account Provisioning Script
 * AI Election Campaign OS
 */

import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

function validatePasswordComplexity(pass) {
  if (!pass || typeof pass !== 'string') return false;
  // Minimum 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
  return regex.test(pass);
}

async function provisionSuperAdmin() {
  const targetEmail = 'aftabsyyed007@gmail.com';
  const targetName = 'Aftab Syed (Super Admin)';
  const password = process.env.INITIAL_SUPER_ADMIN_PASSWORD;

  if (!password) {
    console.error('❌ Error: INITIAL_SUPER_ADMIN_PASSWORD environment variable is not set.');
    process.exit(1);
  }

  if (!validatePasswordComplexity(password)) {
    console.error('❌ Error: Password does not meet security complexity requirements (min 8 chars, uppercase, lowercase, number, special char).');
    process.exit(1);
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

  const client = await pool.connect();

  try {
    await client.query('BEGIN;');

    // 1. Refuse if account already exists (never promote or overwrite existing users)
    const existing = await client.query(
      'SELECT id, email FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1));',
      [targetEmail]
    );

    if (existing.rows.length > 0) {
      await client.query('ROLLBACK;');
      console.error('❌ Error: Account with email aftabsyyed007@gmail.com already exists in database. Provisioning aborted.');
      process.exit(1);
    }

    // 2. Hash password securely using bcrypt (salt rounds = 10)
    const passwordHash = bcrypt.hashSync(password, 10);

    // 3. Insert new super_admin account
    const insertRes = await client.query(
      `INSERT INTO users (name, email, role, status, password_hash, token_version, created_at, updated_at)
       VALUES ($1, $2, 'super_admin', 'active', $3, 0, NOW(), NOW())
       RETURNING id, name, email, role, status, created_at;`,
      [targetName, targetEmail, passwordHash]
    );

    await client.query('COMMIT;');

    const u = insertRes.rows[0];
    console.log('✅ Successfully provisioned Super Admin account:');
    console.log(`   - ID: ${u.id}`);
    console.log(`   - Email: ${u.email}`);
    console.log(`   - Role: ${u.role}`);
    console.log(`   - Status: ${u.status}`);
    console.log('🔒 Password hash securely stored. No plaintext credentials or hashes logged.');
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('❌ Provisioning transaction failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

provisionSuperAdmin();
