import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkActionTypes() {
  const res = await pool.query("SELECT * FROM campaign_action_types");
  console.log('campaign_action_types count:', res.rows.length);
  console.log('rows:', res.rows);
  process.exit(0);
}

checkActionTypes();
