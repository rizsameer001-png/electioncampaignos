// scripts/list-active-users.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function listUsers() {
  const res = await pool.query('SELECT id, name, email, role, status FROM users ORDER BY role, id;');
  console.log('AUTHORITATIVE USERS IN DATABASE:');
  console.table(res.rows);
  await pool.end();
}

listUsers();
