import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function wipe() {
  await pool.query('DROP TABLE IF EXISTS user_manual_sections;');
  console.log('Table dropped!');
  process.exit(0);
}
wipe();
