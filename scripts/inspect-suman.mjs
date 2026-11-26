import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('--- 1. scoped_team_members where member_id = bp-38yz-3 OR email = suman.verma@campaign.in ---');
  const res1 = await pool.query(`
    SELECT * FROM scoped_team_members
    WHERE member_id = 'bp-38yz-3' OR LOWER(email) = 'suman.verma@campaign.in' OR LOWER(name) LIKE '%suman verma%';
  `);
  console.log('scoped_team_members:', res1.rows);

  console.log('\n--- 2. volunteers where email = suman.verma@campaign.in ---');
  const res2 = await pool.query(`
    SELECT * FROM volunteers
    WHERE LOWER(email) = 'suman.verma@campaign.in' OR LOWER(name) LIKE '%suman verma%';
  `);
  console.log('volunteers:', res2.rows);

  console.log('\n--- 3. Any cloudinary URL matching suman or verma ---');
  const tables = ['users', 'scoped_team_members', 'volunteers', 'campaign_managers', 'candidate_photos'];
  for (const t of tables) {
    const res = await pool.query(`
      SELECT * FROM ${t} WHERE CAST(to_jsonb(${t}) AS text) ILIKE '%suman%' OR CAST(to_jsonb(${t}) AS text) ILIKE '%verma%';
    `);
    console.log(`Table ${t} rows matching suman/verma:`, res.rows);
  }

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
