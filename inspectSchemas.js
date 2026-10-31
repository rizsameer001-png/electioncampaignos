import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const cCols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'candidates';`);
  console.log('=== CANDIDATES COLUMNS ===');
  console.table(cCols.rows);

  const nCols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'candidate_nominations';`);
  console.log('=== CANDIDATE_NOMINATIONS COLUMNS ===');
  console.table(nCols.rows);

  const uCols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users';`);
  console.log('=== USERS COLUMNS ===');
  console.table(uCols.rows);

  const candFull = await pool.query(`SELECT * FROM candidates;`);
  console.log('=== CANDIDATES FULL DATA ===');
  console.log(JSON.stringify(candFull.rows, null, 2));

  await pool.end();
}

main();
