require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runPhase3() {
  const client = await pool.connect();
  try {
    console.log('=== DONATIONS COLUMNS ===');
    const don = await client.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'donations';`);
    console.table(don.rows);

    console.log('=== FINANCIAL TRANSACTIONS COLUMNS ===');
    const ft = await client.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'financial_transactions';`);
    console.table(ft.rows);

  } finally {
    client.release();
    await pool.end();
  }
}
runPhase3().catch(console.error);
