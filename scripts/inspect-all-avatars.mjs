import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('--- 1. candidate_profiles ---');
  const cpRes = await pool.query(`SELECT * FROM candidate_profiles;`);
  console.log('candidate_profiles rows:', cpRes.rows);

  console.log('\n--- 2. candidate_photos ---');
  const cphotosRes = await pool.query(`SELECT * FROM candidate_photos;`);
  console.log('candidate_photos rows:', cphotosRes.rows);

  console.log('\n--- 3. Users with avatar_url not null ---');
  const uAvatars = await pool.query(`SELECT id, user_code, name, email, role, avatar_url FROM users WHERE avatar_url IS NOT NULL;`);
  console.log('Users with avatar_url:', uAvatars.rows);

  console.log('\n--- 4. scoped_team_members with avatar containing cloudinary or not dicebear ---');
  const stmAvatars = await pool.query(`SELECT id, member_id, name, email, role, designation, avatar FROM scoped_team_members WHERE avatar IS NOT NULL AND avatar NOT LIKE '%dicebear%';`);
  console.log('scoped_team_members with custom avatar:', stmAvatars.rows);

  console.log('\n--- 5. volunteers with avatar containing cloudinary or not dicebear ---');
  const volAvatars = await pool.query(`SELECT id, user_id, name, email, role, designation, avatar FROM volunteers WHERE avatar IS NOT NULL AND avatar NOT LIKE '%dicebear%';`);
  console.log('volunteers with custom avatar:', volAvatars.rows);

  console.log('\n--- 6. campaign_managers with custom avatar ---');
  const cmAvatars = await pool.query(`SELECT id, name, email, role, avatar FROM campaign_managers WHERE avatar IS NOT NULL;`);
  console.log('campaign_managers avatars:', cmAvatars.rows);

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
