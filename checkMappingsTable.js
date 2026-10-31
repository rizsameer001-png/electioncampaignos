import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const psm = await pool.query(`
    SELECT m.id, m.party_id, p.name as party_name, m.symbol_id, s.symbol_name 
    FROM party_symbol_mappings m 
    LEFT JOIN election_symbols s ON s.id = m.symbol_id 
    LEFT JOIN political_parties p ON p.id = m.party_id;
  `);
  console.log('=== PARTY SYMBOL MAPPINGS IN DB ===');
  console.table(psm.rows);

  const syms = await pool.query(`SELECT id, symbol_name, classification FROM election_symbols;`);
  console.log('=== ELECTION SYMBOLS IN DB ===');
  console.table(syms.rows);

  await pool.end();
}

main();
