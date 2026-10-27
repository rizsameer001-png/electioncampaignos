import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

dotenv.config();
const { Pool } = pg;

async function debugAuthTx() {
  let connectionString = process.env.DATABASE_URL;
  if (connectionString && connectionString.includes('sslmode=require')) {
    connectionString = connectionString.replace('sslmode=require', 'sslmode=verify-full');
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString?.includes('sslmode=disable') ? false : undefined,
    connectionTimeoutMillis: 10000
  });

  const testEmail = `dbg.${Date.now()}@test.in`;
  const initialPass = 'InitPass#123';
  const initialHash = bcrypt.hashSync(initialPass, 10);

  const client = await pool.connect();
  try {
    console.log('Inserting test user...');
    const insRes = await client.query(
      'INSERT INTO users (name, email, role, status, password_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) RETURNING id;',
      ['Debug User', testEmail, 'super_admin', 'active', initialHash]
    );
    const userId = insRes.rows[0].id;
    console.log('Inserted user ID:', userId);

    const newPass = 'NewSecurePass#999';
    const newHash = bcrypt.hashSync(newPass, 10);

    console.log('Beginning transaction...');
    await client.query('BEGIN;');

    const updateRes = await client.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 OR LOWER(TRIM(email)) = LOWER(TRIM($3));',
      [newHash, userId, testEmail]
    );
    console.log('Update rowCount:', updateRes.rowCount);

    await client.query('COMMIT;');
    console.log('Committed transaction.');

    const checkRes = await pool.query('SELECT password_hash FROM users WHERE id = $1;', [userId]);
    const storedHash = checkRes.rows[0].password_hash;
    console.log('New pass matches stored hash?', bcrypt.compareSync(newPass, storedHash));
    console.log('Old pass matches stored hash?', bcrypt.compareSync(initialPass, storedHash));

    await pool.query('DELETE FROM users WHERE id = $1;', [userId]);
  } catch (err) {
    console.error('TX Error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

debugAuthTx();
