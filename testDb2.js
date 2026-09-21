import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const res = await pool.query("SELECT * FROM user_manual_sections WHERE id = 'campaign-manager-operations'");
  console.log(res.rows[0].steps[0].title);
  process.exit(0);
}
check();
