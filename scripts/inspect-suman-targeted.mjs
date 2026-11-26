import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('--- 1. scoped_team_members WHERE name ILIKE %suman verma% OR email ILIKE %suman.verma% OR member_id = bp-38yz-3 ---');
  const res1 = await pool.query(`
    SELECT id, member_id, name, email, role, designation, avatar, candidate_id, reporting_manager_name, reporting_manager_id
    FROM scoped_team_members
    WHERE member_id = 'bp-38yz-3' OR LOWER(email) = 'suman.verma@campaign.in' OR LOWER(name) LIKE '%suman verma%';
  `);
  console.log('scoped_team_members for Suman Verma:', res1.rows);

  console.log('\n--- 2. volunteers WHERE name ILIKE %suman verma% OR email ILIKE %suman.verma% ---');
  const res2 = await pool.query(`
    SELECT id, user_id, name, email, role, designation, avatar, candidate_id, reporting_manager_name
    FROM volunteers
    WHERE LOWER(email) = 'suman.verma@campaign.in' OR LOWER(name) LIKE '%suman verma%';
  `);
  console.log('volunteers for Suman Verma:', res2.rows);

  console.log('\n--- 3. users WHERE name ILIKE %suman% OR email ILIKE %suman% ---');
  const res3 = await pool.query(`
    SELECT id, user_code, name, email, phone, role, status, avatar_url, assigned_candidate_id, assigned_candidate_name
    FROM users
    WHERE LOWER(email) LIKE '%suman%' OR LOWER(name) LIKE '%suman%';
  `);
  console.log('users for Suman:', res3.rows);

  console.log('\n--- 4. Check for any uploaded files / assets in evidence, uploads, etc. ---');
  const res4 = await pool.query(`
    SELECT * FROM information_schema.tables WHERE table_name LIKE '%upload%' OR table_name LIKE '%media%' OR table_name LIKE '%asset%' OR table_name LIKE '%photo%' OR table_name LIKE '%avatar%';
  `);
  console.log('Related tables:', res4.rows.map(r => r.table_name));

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
