// scripts/fix-super-admin-role.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function fixRole() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');
    await client.query(`
      UPDATE users 
      SET role = 'super_admin', role_id = 1, updated_at = NOW() 
      WHERE email = 'aftabsyyed007@gmail.com';
    `);
    await client.query('COMMIT;');
    console.log('✅ Restored role = super_admin for aftabsyyed007@gmail.com');
  } catch (e) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('Error fixing super admin role:', e);
  } finally {
    client.release();
    await pool.end();
  }
}

fixRole();
