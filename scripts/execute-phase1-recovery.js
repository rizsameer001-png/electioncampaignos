// scripts/execute-phase1-recovery.js
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function recoverSuperAdmin() {
  console.log('=== PHASE 1: SUPER ADMIN PASSWORD RECOVERY FOR ID 11818 ===');
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    // 1. Verify user 11818 exists and is super_admin
    const userRes = await client.query(
      'SELECT id, email, role, status FROM users WHERE id = $1;',
      [11818]
    );

    if (userRes.rows.length === 0) {
      throw new Error('Super Admin user ID 11818 not found in users table.');
    }

    const user = userRes.rows[0];
    console.log('Target user verified:', { id: user.id, email: user.email, role: user.role, status: user.status });

    if (user.role !== 'super_admin' || user.email !== 'aftabsyyed007@gmail.com') {
      throw new Error('User ID 11818 does not match expected super_admin aftabsyyed007@gmail.com identity.');
    }

    // 2. Check if must_change_password column exists in users table
    const colCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'must_change_password';
    `);
    const hasMustChangeCol = colCheck.rows.length > 0;
    console.log('must_change_password column exists in users table:', hasMustChangeCol);

    // 3. Hash temporary password securely (Admin@321)
    const tempPassword = process.env.INITIAL_SUPER_ADMIN_PASSWORD || 'Admin@321';
    const passwordHash = bcrypt.hashSync(tempPassword, 10);

    // 4. Update password (and must_change_password if column exists)
    if (hasMustChangeCol) {
      await client.query(
        'UPDATE users SET password_hash = $1, must_change_password = TRUE, updated_at = NOW() WHERE id = 11818;',
        [passwordHash]
      );
    } else {
      await client.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = 11818;',
        [passwordHash]
      );
    }

    // 5. Verify password comparison
    const verifyRes = await client.query('SELECT password_hash FROM users WHERE id = 11818;');
    const storedHash = verifyRes.rows[0].password_hash;
    const match = bcrypt.compareSync(tempPassword, storedHash);
    console.log('Password verification test (bcrypt.compareSync):', match ? 'SUCCESS' : 'FAILED');

    if (!match) {
      throw new Error('Password verification test failed after update.');
    }

    await client.query('COMMIT;');
    console.log('✅ Phase 1 Super Admin password recovery completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('❌ Phase 1 recovery error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

recoverSuperAdmin();
