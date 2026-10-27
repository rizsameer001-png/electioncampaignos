// scripts/check-aftab.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkAftab() {
  try {
    const res = await pool.query(
      'SELECT id, name, email, role, status, password_hash FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1)) LIMIT 1;',
      ['aftabsyyed007@gmail.com']
    );
    if (res.rows.length > 0) {
      const u = res.rows[0];
      console.log('ACCOUNT FOUND:', {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        hasPasswordHash: Boolean(u.password_hash)
      });
    } else {
      console.log('ACCOUNT NOT FOUND for aftabsyyed007@gmail.com');
    }
  } catch (err) {
    console.error('Error checking account:', err);
  } finally {
    await pool.end();
  }
}

checkAftab();
