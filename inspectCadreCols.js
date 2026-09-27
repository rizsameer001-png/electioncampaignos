import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function inspectCadre() {
  const cadreCols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'cadre_designations'");
  console.log('cadre_designations columns:', cadreCols.rows.map(r => r.column_name));

  const cadreRows = await pool.query("SELECT * FROM cadre_designations");
  console.log('\n--- cadre_designations rows ---');
  console.log(cadreRows.rows);

  const rolesCols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'roles'");
  console.log('\nroles columns:', rolesCols.rows.map(r => r.column_name));

  const rolesRows = await pool.query("SELECT * FROM roles");
  console.log('\n--- roles rows ---');
  console.log(rolesRows.rows);

  if ((await pool.query("SELECT table_name FROM information_schema.tables WHERE table_name = 'campaign_wings'")).rows.length > 0) {
    const wingsRows = await pool.query("SELECT * FROM campaign_wings");
    console.log('\n--- campaign_wings rows ---');
    console.log(wingsRows.rows);
  }

  process.exit(0);
}

inspectCadre().catch(err => {
  console.error(err);
  process.exit(1);
});
