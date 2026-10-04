const { Pool } = require("pg");
require("dotenv").config();

// We need to require databaseMigrationRoutes functions or test endpoint logic
async function testDryRun() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  
  const bRes = await pool.query("SELECT sql_content FROM system_backups ORDER BY created_at DESC LIMIT 1;");
  if (bRes.rows.length === 0) {
    console.error("No backup found in system_backups table!");
    process.exit(1);
  }

  const sqlContent = bRes.rows[0].sql_content;
  console.log("Testing transactional dry-run on backup SQL length:", sqlContent.length);

  const client = await pool.connect();
  try {
    console.log("Starting BEGIN transaction for dry run...");
    await client.query("BEGIN;");
    console.log("Executing SQL script inside dry-run transaction...");
    await client.query(sqlContent);
    console.log("Executing ROLLBACK...");
    await client.query("ROLLBACK;");
    console.log("✅ Dry-run validation PASSED cleanly!");
  } catch (err) {
    console.error("❌ Dry-run validation FAILED:", err.message);
    try { await client.query("ROLLBACK;"); } catch (e) {}
  } finally {
    client.release();
    await pool.end();
  }
}

testDryRun().catch(console.error);
