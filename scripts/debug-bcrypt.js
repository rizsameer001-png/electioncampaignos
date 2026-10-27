import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();
const { Pool } = pg;

async function checkHash() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const pass1 = 'UpdatedCandPass#2026!';
  const hash1 = bcrypt.hashSync(pass1, 10);
  console.log('pass1:', pass1);
  console.log('hash1:', hash1);
  console.log('compareSync:', bcrypt.compareSync(pass1, hash1));
  await pool.end();
}

checkHash();
