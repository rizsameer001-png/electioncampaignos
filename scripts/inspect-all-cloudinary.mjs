import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('--- 1. Search all columns of all tables for "suman" or "verma" ---');
  const colsRes = await pool.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND data_type IN ('text', 'character varying', 'json', 'jsonb');
  `);

  const matches = [];
  for (const row of colsRes.rows) {
    try {
      const q = `SELECT DISTINCT ${row.column_name} as val FROM ${row.table_name} WHERE CAST(${row.column_name} AS TEXT) ILIKE '%suman%' OR CAST(${row.column_name} AS TEXT) ILIKE '%verma%' LIMIT 10;`;
      const res = await pool.query(q);
      if (res.rows.length > 0) {
        for (const r of res.rows) {
          const s = String(r.val);
          if (s.includes('http') || s.includes('cloudinary') || s.includes('upload') || s.includes('jpg') || s.includes('png') || s.includes('webp')) {
            console.log(`[IMAGE MATCH] ${row.table_name}.${row.column_name}:`, s);
            matches.push({ table: row.table_name, col: row.column_name, val: s });
          }
        }
      }
    } catch (_) {}
  }
  console.log('Total image matches for suman/verma:', matches.length);

  console.log('\n--- 2. All Cloudinary URLs anywhere in DB ---');
  const cloudMatches = [];
  for (const row of colsRes.rows) {
    try {
      const q = `SELECT DISTINCT ${row.column_name} as val FROM ${row.table_name} WHERE CAST(${row.column_name} AS TEXT) LIKE '%cloudinary%' LIMIT 10;`;
      const res = await pool.query(q);
      if (res.rows.length > 0) {
        for (const r of res.rows) {
          console.log(`[CLOUDINARY] ${row.table_name}.${row.column_name}:`, r.val);
          cloudMatches.push({ table: row.table_name, col: row.column_name, val: r.val });
        }
      }
    } catch (_) {}
  }

  await pool.end();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
