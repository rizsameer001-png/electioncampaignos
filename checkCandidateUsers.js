import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function main() {
  const res = await pool.query(`SELECT id, user_code, name, email, role, status FROM users WHERE role = 'candidate' OR role LIKE '%cand%' ORDER BY id;`);
  console.log('Candidate Users in users table:');
  console.log(JSON.stringify(res.rows, null, 2));
  await pool.end();
}

main();
