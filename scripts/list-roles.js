// scripts/list-roles.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function listRoles() {
  const res = await pool.query('SELECT role, COUNT(*) FROM users GROUP BY role;');
  console.log('USER COUNTS BY ROLE:');
  console.table(res.rows);

  const samples = await pool.query(`
    (SELECT id, email, role FROM users WHERE role = 'super_admin' LIMIT 1)
    UNION ALL
    (SELECT id, email, role FROM users WHERE role = 'candidate' LIMIT 1)
    UNION ALL
    (SELECT id, email, role FROM users WHERE role = 'campaign_manager' LIMIT 1)
    UNION ALL
    (SELECT id, email, role FROM users WHERE role = 'volunteer' LIMIT 1);
  `);
  console.log('SAMPLE USERS BY ROLE:');
  console.table(samples.rows);

  await pool.end();
}

listRoles();
