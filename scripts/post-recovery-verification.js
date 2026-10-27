// scripts/post-recovery-verification.js
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function verifyPostRecovery() {
  console.log('=================================================================');
  console.log('POST-RECOVERY VERIFICATION AUDIT (READ-ONLY)');
  console.log('=================================================================');

  const client = await pool.connect();
  try {
    // 1. Verify Super Admin aftabsyyed007@gmail.com
    console.log('\n--- 1. SUPER ADMIN VERIFICATION ---');
    const adminRes = await client.query(
      "SELECT id, email, role, status, password_hash FROM users WHERE LOWER(TRIM(email)) = LOWER('aftabsyyed007@gmail.com');"
    );
    console.log(`Total records matching aftabsyyed007@gmail.com in users: ${adminRes.rows.length}`);
    if (adminRes.rows.length === 1) {
      const admin = adminRes.rows[0];
      const tempPassword = process.env.INITIAL_SUPER_ADMIN_PASSWORD || 'Admin@321';
      const hashValid = bcrypt.compareSync(tempPassword, admin.password_hash);
      console.log('Super Admin Details:', {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        status: admin.status,
        passwordHashValid: hashValid ? 'SUCCESS' : 'FAILED'
      });
    } else {
      console.error('❌ ERROR: Expected exactly 1 Super Admin record, found:', adminRes.rows.length);
    }

    // Check for any other super_admin accounts
    const allAdmins = await client.query("SELECT id, email, role, status FROM users WHERE role = 'super_admin';");
    console.log('All Super Admin accounts in users table:', allAdmins.rows);

    // 2. Verify original Super Admin identity (superadmin@aielection.in)
    console.log('\n--- 2. ORIGINAL SUPER ADMIN IDENTITY CHECK ---');
    const origAdminRes = await client.query(
      "SELECT id, email FROM users WHERE LOWER(TRIM(email)) = LOWER('superadmin@aielection.in');"
    );
    console.log(`Does 'superadmin@aielection.in' exist in users? ${origAdminRes.rows.length > 0 ? 'YES' : 'NO (Absent as expected)'}`);

    // 3. Audit candidate accounts & reconciliation
    console.log('\n--- 3. CANDIDATE RECONCILIATION AUDIT ---');
    const candTableCount = await client.query('SELECT COUNT(*) FROM candidates;');
    const candUserCount = await client.query("SELECT COUNT(*) FROM users WHERE role = 'candidate';");
    console.log(`Total records in candidates table: ${candTableCount.rows[0].count}`);
    console.log(`Total records with role = 'candidate' in users table: ${candUserCount.rows[0].count}`);

    const reconciliationQuery = await client.query(`
      SELECT 
        c.id as candidate_id, 
        c.candidate_code, 
        c.candidate_name, 
        c.constituency_name,
        c.approval_status,
        c.profile_status,
        cp.contact,
        u.id as linked_user_id,
        u.email as linked_user_email,
        u.role as linked_user_role,
        u.status as linked_user_status
      FROM candidates c
      LEFT JOIN candidate_profiles cp ON (cp.user_id = c.user_id OR cp.id = c.id OR cp.user_id = c.candidate_code)
      LEFT JOIN users u ON (LOWER(TRIM(u.email)) = LOWER(TRIM(cp.contact->>'email')))
    `);

    const reconciliationRows = reconciliationQuery.rows.map(row => {
      let email = 'N/A';
      try {
        if (row.contact) {
          const cObj = typeof row.contact === 'string' ? JSON.parse(row.contact) : row.contact;
          email = cObj?.email || 'N/A';
        }
      } catch (_) {}

      let outcome = 'Linked & Verified';
      if (email === 'N/A') {
        outcome = 'Unlinked (Missing Contact Email)';
      } else if (!row.linked_user_id) {
        outcome = 'Unlinked (User Record Missing)';
      } else if (row.linked_user_role !== 'candidate') {
        outcome = `Warning: Linked User Role is ${row.linked_user_role}`;
      }

      return {
        'Candidate ID': row.candidate_id,
        'Name': row.candidate_name,
        'Email': email,
        'Linked User ID': row.linked_user_id || 'None',
        'Role': row.linked_user_role || 'N/A',
        'Status': row.linked_user_status || 'N/A',
        'Outcome': outcome
      };
    });

    console.table(reconciliationRows);

    // 4. Verify authorization and data integrity
    console.log('\n--- 4. AUTHORIZATION & DATA INTEGRITY ---');
    const roleCheck = await client.query("SELECT role, COUNT(*) FROM users GROUP BY role;");
    console.log('User counts by role:', roleCheck.rows);

    const candidatePermissionsCheck = await client.query(`
      SELECT COUNT(*) as invalid_candidates 
      FROM users 
      WHERE role = 'candidate' AND email = 'aftabsyyed007@gmail.com';
    `);
    console.log('Super Admin incorrectly mapped as candidate:', candidatePermissionsCheck.rows[0].invalid_candidates === '0' ? 'None (Pass)' : 'FAIL');

  } catch (err) {
    console.error('Verification error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

verifyPostRecovery();
