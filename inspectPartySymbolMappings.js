import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const psmCols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'party_symbol_mappings';`);
  console.log('=== PARTY_SYMBOL_MAPPINGS COLUMNS ===');
  console.table(psmCols.rows);

  const esCols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'election_symbols';`);
  console.log('=== ELECTION_SYMBOLS COLUMNS ===');
  console.table(esCols.rows);

  await pool.end();
}

main();
