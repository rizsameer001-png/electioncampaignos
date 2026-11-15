require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const client = await pool.connect();
  try {
    const tables = ['donations', 'expenses', 'financial_transactions'];
    for (const t of tables) {
      const res = await client.query('SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1;', [t]);
      console.log('TABLE:', t);
      if (res.rows.length === 0) {
        console.log('DOES NOT EXIST');
      } else {
        console.table(res.rows);
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}
check().catch(console.error);
