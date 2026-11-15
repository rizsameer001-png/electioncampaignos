const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const client = await pool.connect();
  try {
    console.log('--- 1. All Tables in Public Schema ---');
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    console.log(tablesRes.rows.map(r => r.table_name));

    console.log('\n--- 2. Political Parties ---');
    const parties = await client.query(`SELECT * FROM political_parties;`);
    console.log(parties.rows);

    console.log('\n--- 3. Party Symbol Mappings ---');
    try {
      const symbols = await client.query(`SELECT * FROM party_symbol_mappings;`);
      console.log(symbols.rows);
    } catch (e) {
      console.log('party_symbol_mappings table error or not present:', e.message);
    }

    console.log('\n--- 4. Constituencies ---');
    try {
      const consts = await client.query(`SELECT * FROM constituencies;`);
      console.log(consts.rows);
    } catch (e) {
      console.log('constituencies table error:', e.message);
    }

    console.log('\n--- 5. States / Districts / Geography tables if any ---');
    for (const tbl of ['states', 'districts', 'elections', 'cadre_designations', 'campaign_manager_assignments']) {
      try {
        const r = await client.query(`SELECT * FROM ${tbl} LIMIT 5;`);
        console.log(`Table ${tbl}:`, r.rows);
      } catch (e) {
        console.log(`Table ${tbl}: ${e.message}`);
      }
    }

    console.log('\n--- 6. Candidate Azzu Bedi Record ---');
    const azzu = await client.query(`SELECT * FROM candidates WHERE id = 'cand_1794062171646_1704fb' OR candidate_name ILIKE '%Azzu%';`);
    console.log(azzu.rows);

    console.log('\n--- 7. User Record for Azzu Bedi ---');
    const user = await client.query(`SELECT * FROM users WHERE email = 'aazuo007@gmail.com' OR name ILIKE '%Azzu%';`);
    console.log(user.rows);

  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(console.error);
