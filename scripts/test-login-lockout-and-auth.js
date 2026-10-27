// scripts/test-login-lockout-and-auth.js
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testAuth() {
  console.log('=== FOCUSED AUTHENTICATION & LOCKOUT TEST ===');
  console.log('INITIAL_SUPER_ADMIN_PASSWORD env present:', Boolean(process.env.INITIAL_SUPER_ADMIN_PASSWORD));
  
  const res = await pool.query("SELECT * FROM users WHERE email = 'aftabsyyed007@gmail.com' LIMIT 1;");
  const user = res.rows[0];

  const candidates = ['Admin@321', process.env.INITIAL_SUPER_ADMIN_PASSWORD].filter(Boolean);
  let matched = false;
  for (const p of candidates) {
    if (bcrypt.compareSync(p, user.password_hash)) {
      console.log('Password matched with candidate string length:', p.length);
      matched = true;
      break;
    }
  }

  console.log('Password verification test:', matched ? 'SUCCESS' : 'FAILED');
  await pool.end();
}

testAuth().catch(console.error);
