require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT column_name, data_type FROM information_schema.columns WHERE table_name = \'donations\' ORDER BY ordinal_position;');
    console.table(res.rows);
  } finally {
    client.release();
    await pool.end();
  }
}
check().catch(console.error);
