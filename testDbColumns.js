import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkCols() {
  const booths = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'electoral_booths'");
  console.log('electoral_booths columns:', booths.rows.map(r => r.column_name));

  const att = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'volunteer_attendance'");
  console.log('volunteer_attendance columns:', att.rows.map(r => r.column_name));

  const tasks = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'campaign_tasks'");
  console.log('campaign_tasks columns:', tasks.rows.map(r => r.column_name));

  process.exit(0);
}

checkCols();
