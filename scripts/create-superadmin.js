// scripts/create-superadmin.js

import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL is not configured in .env');
  process.exit(1);
}

const email = (
  process.env.INITIAL_SUPERADMIN_EMAIL || 'admin@voterise.in'
).trim().toLowerCase();

const name = (
  process.env.INITIAL_SUPERADMIN_NAME || 'Super Admin'
).trim();

const password = process.env.INITIAL_SUPERADMIN_PASSWORD;

if (!password) {
  console.error(
    '❌ INITIAL_SUPERADMIN_PASSWORD is not configured in .env'
  );
  console.error('');
  console.error(
    'Add INITIAL_SUPERADMIN_PASSWORD=YourStrongPasswordHere to .env'
  );
  process.exit(1);
}

if (password.length < 12) {
  console.error('❌ Super Admin password must be at least 12 characters.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('sslmode=disable')
    ? false
    : { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

async function createSuperAdmin() {
  const client = await pool.connect();

  try {
    console.log('🔐 Creating/verifying Super Admin...');
    console.log(`📧 Email: ${email}`);

    await client.query('BEGIN');

    // ------------------------------------------------------------
    // 1. Verify users table exists
    // ------------------------------------------------------------
    const usersTable = await client.query(`
      SELECT to_regclass('public.users') AS table_name
    `);

    if (!usersTable.rows[0].table_name) {
      throw new Error(
        'users table does not exist. Run "npm run db:sync" first.'
      );
    }

    // ------------------------------------------------------------
    // 2. Ensure password_hash column exists
    // ------------------------------------------------------------
    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS password_hash TEXT
    `);

    console.log('✅ users.password_hash verified.');

    // ------------------------------------------------------------
    // 3. Ensure SUPER_ADMIN role exists
    // ------------------------------------------------------------
    await client.query(
      `
      INSERT INTO roles (
        code,
        name,
        description,
        permissions
      )
      VALUES (
        'SUPER_ADMIN',
        'Super Administrator',
        'Full platform-level administrative access',
        '["*"]'::jsonb
      )
      ON CONFLICT (code) DO NOTHING
      `,
    );

    const roleResult = await client.query(
      `
      SELECT id, code
      FROM roles
      WHERE code = 'SUPER_ADMIN'
      LIMIT 1
      `,
    );

    if (roleResult.rows.length === 0) {
      throw new Error('Unable to create/find SUPER_ADMIN role.');
    }

    const roleId = roleResult.rows[0].id;

    console.log(`✅ SUPER_ADMIN role verified. Role ID: ${roleId}`);

    // ------------------------------------------------------------
    // 4. Check whether Super Admin already exists
    // ------------------------------------------------------------
    const existingResult = await client.query(
      `
      SELECT
        id,
        name,
        email,
        role,
        role_id,
        status,
        password_hash
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
      `,
      [email],
    );

    // ------------------------------------------------------------
    // 5. Existing account
    // ------------------------------------------------------------
    if (existingResult.rows.length > 0) {
      const existingUser = existingResult.rows[0];

      console.log(
        `ℹ️ Existing user found. User ID: ${existingUser.id}`,
      );

      // Never silently convert another user's account
      // into Super Admin.
      if (
        existingUser.role !== 'SUPER_ADMIN' ||
        Number(existingUser.role_id) !== Number(roleId)
      ) {
        throw new Error(
          `User "${email}" already exists but is not a SUPER_ADMIN. ` +
          `No changes were made to this account.`,
        );
      }

      // If password already exists, DO NOT overwrite it.
      if (existingUser.password_hash) {
        await client.query(
          `
          UPDATE users
          SET
            name = $1,
            status = 'active',
            role = 'SUPER_ADMIN',
            role_id = $2,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $3
          `,
          [name, roleId, existingUser.id],
        );

        console.log('✅ Existing Super Admin verified.');
        console.log('🔒 Existing password preserved.');
      } else {
        // Existing Super Admin has no password yet.
        const passwordHash = await bcrypt.hash(password, 12);

        await client.query(
          `
          UPDATE users
          SET
            name = $1,
            status = 'active',
            role = 'SUPER_ADMIN',
            role_id = $2,
            password_hash = $3,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $4
          `,
          [name, roleId, passwordHash, existingUser.id],
        );

        console.log('✅ Password hash added to existing Super Admin.');
      }
    }

    // ------------------------------------------------------------
    // 6. Create new Super Admin
    // ------------------------------------------------------------
    else {
      const passwordHash = await bcrypt.hash(password, 12);

      const insertResult = await client.query(
        `
        INSERT INTO users (
          name,
          email,
          role,
          role_id,
          status,
          password_hash,
          created_at,
          updated_at
        )
        VALUES (
          $1,
          $2,
          'SUPER_ADMIN',
          $3,
          'active',
          $4,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        )
        RETURNING id, name, email, role, role_id, status
        `,
        [
          name,
          email,
          roleId,
          passwordHash,
        ],
      );

      const user = insertResult.rows[0];

      console.log('');
      console.log('🎉 Super Admin created successfully!');
      console.log(`🆔 User ID: ${user.id}`);
      console.log(`👤 Name: ${user.name}`);
      console.log(`📧 Email: ${user.email}`);
      console.log(`🔑 Role: ${user.role}`);
      console.log(`🛡️ Role ID: ${user.role_id}`);
      console.log(`📌 Status: ${user.status}`);
      console.log('🔒 Password stored as bcrypt hash.');
    }

    await client.query('COMMIT');

    console.log('');
    console.log('========================================');
    console.log('✅ SUPER ADMIN SETUP COMPLETE');
    console.log('========================================');
    console.log(`Email: ${email}`);
    console.log('Password: supplied from .env');
    console.log('========================================');
  } catch (error) {
    await client.query('ROLLBACK');

    console.error('');
    console.error('❌ Super Admin creation failed.');
    console.error(`Reason: ${error.message}`);

    if (error.code) {
      console.error(`PostgreSQL Code: ${error.code}`);
    }

    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

createSuperAdmin();