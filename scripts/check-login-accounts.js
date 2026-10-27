// scripts/check-login-accounts.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkAccounts() {
  const roles = ['super_admin', 'candidate', 'campaign_manager', 'volunteer'];
  const results = [];

  for (const role of roles) {
    const res = await pool.query(
      'SELECT id, email, role, status, password_hash FROM users WHERE role = $1 ORDER BY id ASC LIMIT 1;',
      [role]
    );

    if (res.rows.length > 0) {
      const u = res.rows[0];
      const hasPassword = Boolean(u.password_hash && u.password_hash.trim() !== '' && u.password_hash !== 'NULL');
      results.push({
        Role: u.role,
        'Existing User ID': u.id,
        'Login Email': u.email,
        Status: u.status,
        'Password Credential Available (Yes/No)': hasPassword ? 'Yes' : 'No',
        'Recommended Next Step': hasPassword ? 'Ready for login / password rotation' : 'Provision initial password via authorized script'
      });
    } else {
      results.push({
        Role: role,
        'Existing User ID': 'N/A (Not Found)',
        'Login Email': 'N/A',
        Status: 'N/A',
        'Password Credential Available (Yes/No)': 'No',
        'Recommended Next Step': 'Creating this account requires an authorized account-provisioning mechanism.'
      });
    }
  }

  console.log('AUTHORITATIVE LOGIN ACCOUNT CHECK REPORT:');
  console.table(results);
  await pool.end();
}

checkAccounts();
