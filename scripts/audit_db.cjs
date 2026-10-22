const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
async function audit() {
  const tables = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
  console.log('Public tables:', tables.rows.map(r => r.table_name));

  for (const t of ['electoral_states', 'electoral_districts', 'electoral_pcs', 'electoral_acs', 'electoral_wards', 'electoral_booths', 'voters']) {
    try {
      const cols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1", [t]);
      console.log(`\nTable ${t}:`, cols.rows.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    } catch(e) {
      console.log(`\nTable ${t} does not exist or error.`);
    }
  }
  await pool.end();
}
audit().catch(console.error);
