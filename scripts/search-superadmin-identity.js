// scripts/search-superadmin-identity.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function searchIdentity() {
  console.log('=== PHASE 2: SEARCHING FOR "superadmin@aielection.in" IN DATABASE ===');
  
  // 1. Search users table
  const uRes = await pool.query("SELECT * FROM users WHERE email ILIKE '%superadmin@aielection.in%';");
  console.log('Users matching superadmin@aielection.in:', uRes.rows);

  // 2. Search security audit logs or email logs if table exists
  try {
    const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public';
    `);
    const tables = tablesRes.rows.map(r => r.table_name);
    console.log('Available tables in public schema:', tables);

    if (tables.includes('security_audit_logs')) {
      const logsRes = await pool.query("SELECT * FROM security_audit_logs WHERE details ILIKE '%superadmin@aielection.in%' OR actor ILIKE '%superadmin@aielection.in%';");
      console.log('Security audit logs matches:', logsRes.rows);
    }
  } catch (e) {
    console.log('Audit table search note:', e.message);
  }

  await pool.end();
}

searchIdentity().catch(console.error);
