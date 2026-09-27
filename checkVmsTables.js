import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkVmsTables() {
  const vmsAtt = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'vms_attendance_logs'");
  console.log('vms_attendance_logs cols:', vmsAtt.rows.map(r => r.column_name));

  const vmsRal = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'vms_rally_reports'");
  console.log('vms_rally_reports cols:', vmsRal.rows.map(r => r.column_name));

  const vmsBth = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'vms_booths'");
  console.log('vms_booths cols:', vmsBth.rows.map(r => r.column_name));

  process.exit(0);
}

checkVmsTables();
