// inspect-voter-schema.js
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/campaign_os'
});

async function main() {
  try {
    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'voters' 
      ORDER BY ordinal_position;
    `);
    console.log('--- VOTERS TABLE COLUMNS ---');
    console.log(res.rows);

    const voterCount = await pool.query('SELECT COUNT(*) FROM voters;');
    console.log(`\nTotal Voters in DB: ${voterCount.rows[0].count}`);

    const sampleVoter = await pool.query('SELECT * FROM voters LIMIT 3;');
    console.log('\n--- SAMPLE VOTERS ---');
    console.log(sampleVoter.rows);
  } catch (err) {
    console.error('Error querying DB:', err.message);
  } finally {
    await pool.end();
  }
}

main();
