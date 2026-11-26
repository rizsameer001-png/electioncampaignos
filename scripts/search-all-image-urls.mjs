import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log('=== SEARCHING ALL TABLES FOR ANY IMAGE URLS ===');
  const cols = await pool.query(`
    SELECT table_name, column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND (
        column_name LIKE '%url%' OR column_name LIKE '%avatar%' 
        OR column_name LIKE '%photo%' OR column_name LIKE '%image%'
      );
  `);

  for (const c of cols.rows) {
    try {
      const res = await pool.query(`
        SELECT ${c.column_name} as img, id FROM ${c.table_name} 
        WHERE ${c.column_name} IS NOT NULL 
          AND CAST(${c.column_name} AS TEXT) != ''
        LIMIT 50;
      `);
      if (res.rows.length > 0) {
        console.log(`\nTable ${c.table_name}.${c.column_name} (${res.rows.length} rows):`);
        for (const r of res.rows) {
          const str = String(r.img);
          if (str.includes('cloudinary') || str.includes('unsplash') || str.includes('uploads') || str.includes('jpg') || str.includes('png') || str.includes('webp')) {
            console.log(`  id=${r.id}: ${str}`);
          }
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
