import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

async function runDatabaseDiagnostic() {
  const connectionString = process.env.DATABASE_URL;

  console.log('=====================================================');
  console.log(' NEON POSTGRESQL DATABASE CONNECTION DIAGNOSTIC');
  console.log('=====================================================');

  if (!connectionString) {
    console.error('❌ FAILURE: DATABASE_URL environment variable is not defined.');
    console.error('Please configure DATABASE_URL in your environment or settings.');
    process.exit(1);
  }

  // Mask password for display
  const maskedUrl = connectionString.replace(/:([^:@]+)@/, ':****@');
  console.log(`Connecting to: ${maskedUrl}`);

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000
  });

  const startTime = Date.now();

  try {
    const client = await pool.connect();
    const queryStart = Date.now();
    
    // Execute simple SELECT 1 diagnostic query
    const result = await client.query('SELECT 1 as ping, NOW() as server_time, current_database() as db, version() as version;');
    const latency = Date.now() - queryStart;
    const totalTime = Date.now() - startTime;

    client.release();
    await pool.end();

    const row = result.rows[0];

    console.log('-----------------------------------------------------');
    console.log('✅ STATUS: CONNECTED & OPERATIONAL');
    console.log(`Query Executed: SELECT 1`);
    console.log(`Query Ping Result: ${row.ping}`);
    console.log(`Query Latency: ${latency} ms (Total handshake: ${totalTime} ms)`);
    console.log(`Database Name: ${row.db}`);
    console.log(`Server Time: ${row.server_time}`);
    console.log(`PostgreSQL Version: ${row.version.split(' ')[0]}`);
    console.log('-----------------------------------------------------');
    console.log('Neon database connection verified successfully!');
    console.log('=====================================================');
    process.exit(0);
  } catch (error) {
    console.error('-----------------------------------------------------');
    console.error('❌ STATUS: CONNECTION FAILED');
    console.error(`Error Code: ${error.code || 'UNKNOWN'}`);
    console.error(`Error Message: ${error.message}`);
    if (error.detail) console.error(`Error Detail: ${error.detail}`);
    if (error.hint) console.error(`Error Hint: ${error.hint}`);
    console.error('-----------------------------------------------------');
    console.error('Troubleshooting Tips:');
    console.error('1. Check if the Neon database password and user in DATABASE_URL are correct.');
    console.error('2. Ensure sslmode=require is appended to your connection string.');
    console.error('3. Verify that your Neon project host is active and accepting connections.');
    console.log('=====================================================');
    await pool.end().catch(() => {});
    process.exit(1);
  }
}

runDatabaseDiagnostic();
