// src/server/firstRunProvisioning.js
/**
 * Secure First-Run Super Admin Provisioning Service
 * AI Election Campaign OS
 * 
 * Provisioning Rules:
 * - Executes only when the users table is completely empty.
 * - Requires explicit, secure environment variables (INITIAL_SUPER_ADMIN_EMAIL, INITIAL_SUPER_ADMIN_PASSWORD, INITIAL_SUPER_ADMIN_NAME).
 * - Enforces password complexity, database transactions, concurrency locking, and zero secret logging.
 */

import bcrypt from 'bcryptjs';

// Password Complexity Validator
function validatePasswordComplexity(pass) {
  if (!pass || typeof pass !== 'string') return false;
  // Minimum 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
  return regex.test(pass);
}

export async function ensureFirstRunSuperAdmin(pool) {
  if (!pool) return { success: false, message: 'Database pool unavailable' };

  try {
    // 1. Check if users table has any records
    const countRes = await pool.query('SELECT COUNT(*) FROM users;');
    const userCount = parseInt(countRes.rows[0]?.count || 0, 10);

    if (userCount > 0) {
      // Database already initialized; do not alter existing users or passwords
      return { success: true, initialized: true, message: 'Database already contains user accounts. Provisioning skipped.' };
    }

    // 2. Check for authorized initial provisioning environment variables
    const initEmail = (process.env.INITIAL_SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
    const initPassword = (process.env.INITIAL_SUPER_ADMIN_PASSWORD || '').trim();
    const initName = (process.env.INITIAL_SUPER_ADMIN_NAME || '').trim() || 'Super Admin HQ';

    if (!initEmail || !initPassword) {
      console.warn('⚠️ [First-Run Provisioning] Database users table is empty, but INITIAL_SUPER_ADMIN_EMAIL / INITIAL_SUPER_ADMIN_PASSWORD are not configured. Controlled initial Super Admin provisioning required.');
      return { success: false, reason: 'MISSING_AUTHORIZED_CREDENTIALS', message: 'No initial Super Admin credentials configured in environment.' };
    }

    // 3. Validate email format
    const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailPattern.test(initEmail)) {
      console.error('❌ [First-Run Provisioning] INITIAL_SUPER_ADMIN_EMAIL is invalid.');
      return { success: false, reason: 'INVALID_EMAIL', message: 'Invalid initial super admin email format.' };
    }

    // 4. Validate password complexity
    if (!validatePasswordComplexity(initPassword)) {
      console.error('❌ [First-Run Provisioning] INITIAL_SUPER_ADMIN_PASSWORD does not meet security complexity requirements (min 8 chars, uppercase, lowercase, number, special char).');
      return { success: false, reason: 'WEAK_PASSWORD', message: 'Initial password does not meet security complexity requirements.' };
    }

    // 5. Hash password securely (bcrypt salt rounds = 10)
    const passwordHash = bcrypt.hashSync(initPassword, 10);

    // 6. Transactional provisioning with advisory locking for concurrency safety
    const client = await pool.connect();
    try {
      await client.query('BEGIN;');

      // Acquire advisory lock to prevent concurrent initialization race conditions
      await client.query('SELECT pg_advisory_xact_lock(987654321);');

      // Re-check user count inside transaction
      const innerCountRes = await client.query('SELECT COUNT(*) FROM users;');
      const innerUserCount = parseInt(innerCountRes.rows[0]?.count || 0, 10);

      if (innerUserCount > 0) {
        await client.query('ROLLBACK;');
        return { success: true, initialized: true, message: 'Concurrent initialization detected. Super Admin already provisioned.' };
      }

      // Insert initial Super Admin account
      const insertRes = await client.query(
        `INSERT INTO users (name, email, role, status, password_hash, token_version, created_at, updated_at)
         VALUES ($1, $2, 'super_admin', 'active', $3, 0, NOW(), NOW())
         RETURNING id, email, role, created_at;`,
        [initName, initEmail, passwordHash]
      );

      await client.query('COMMIT;');

      const createdUser = insertRes.rows[0];
      console.log(`🔒 [First-Run Provisioning] Successfully provisioned initial Super Admin account (${createdUser.email}, ID: ${createdUser.id}) securely from authorized environment configuration.`);

      return {
        success: true,
        provisioned: true,
        user: {
          id: createdUser.id,
          email: createdUser.email,
          role: createdUser.role
        }
      };
    } catch (txErr) {
      await client.query('ROLLBACK;').catch(() => {});
      console.error('❌ [First-Run Provisioning] Transaction error during Super Admin provisioning:', txErr.message);
      return { success: false, error: txErr.message };
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ [First-Run Provisioning] Unexpected error:', err.message);
    return { success: false, error: err.message };
  }
}
