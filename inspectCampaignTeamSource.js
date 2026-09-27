import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function inspectSource() {
  console.log('=== 1. Checking Tables for Roles & Designations ===');
  const tablesRes = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
  const tables = tablesRes.rows.map(r => r.table_name);
  console.log('Tables in DB:', tables);

  if (tables.includes('cadre_designations')) {
    const cadreRes = await pool.query("SELECT * FROM cadre_designations ORDER BY tier_level ASC, name ASC");
    console.log('\n--- cadre_designations ---');
    console.log(cadreRes.rows);
  }

  if (tables.includes('roles')) {
    const rolesRes = await pool.query("SELECT * FROM roles");
    console.log('\n--- roles ---');
    console.log(rolesRes.rows);
  }

  if (tables.includes('campaign_wings')) {
    const wingsRes = await pool.query("SELECT * FROM campaign_wings");
    console.log('\n--- campaign_wings ---');
    console.log(wingsRes.rows);
  }

  process.exit(0);
}

inspectSource().catch(err => {
  console.error(err);
  process.exit(1);
});
