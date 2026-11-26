import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  const tables = [
    'users', 'volunteers', 'scoped_team_members', 'campaign_managers', 
    'candidates', 'candidate_profiles', 'candidate_photos', 'campaigns',
    'team_members', 'canvass_logs', 'task_evidence', 'task_submissions'
  ];

  for (const t of tables) {
    try {
      const cols = await pool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = $1 AND data_type IN ('text', 'character varying');
      `, [t]);
      for (const c of cols.rows) {
        const col = c.column_name;
        const res = await pool.query(`
          SELECT ${col} as url, * FROM ${t} 
          WHERE ${col} LIKE '%cloudinary%' OR ${col} LIKE '%election_os%'
          LIMIT 10;
        `);
        if (res.rows.length > 0) {
          console.log(`Found in ${t}.${col}:`);
          for (const r of res.rows) {
            console.log(`  - [${r.name || r.title || r.id}]: ${r.url}`);
          }
        }
      }
    } catch (e) {
      console.log(`Error checking ${t}:`, e.message);
    }
  }

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
