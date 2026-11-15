const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testResolution() {
  const client = await pool.connect();
  try {
    const partyName = 'Bharatiya Janata Party';
    const stateName = 'Punjab';
    const acName = 'Bathinda Urban';

    const partyRes = await client.query(`
      SELECT id, party_code, name, symbol_name, symbol_url 
      FROM political_parties 
      WHERE name ILIKE $1 OR party_code ILIKE $1 
      LIMIT 1;
    `, [partyName]);
    console.log('Resolved Party:', partyRes.rows[0]);

    const stateRes = await client.query(`
      SELECT id, name, state_code 
      FROM electoral_states 
      WHERE name ILIKE $1 
      LIMIT 1;
    `, [stateName]);
    console.log('Resolved State:', stateRes.rows[0]);
    const stateId = stateRes.rows[0]?.id;

    const acRes = await client.query(`
      SELECT id, name, ac_code, state_id, district_id, pc_id 
      FROM electoral_acs 
      WHERE name ILIKE $1 AND state_id = $2 
      LIMIT 1;
    `, [acName, stateId]);
    console.log('Resolved AC:', acRes.rows[0]);
    const ac = acRes.rows[0];

    const pcRes = await client.query(`
      SELECT id, name, pc_code 
      FROM electoral_pcs 
      WHERE id = $1;
    `, [ac.pc_id]);
    console.log('Resolved PC:', pcRes.rows[0]);

    const distRes = await client.query(`
      SELECT id, name, district_code 
      FROM electoral_districts 
      WHERE id = $1;
    `, [ac.district_id]);
    console.log('Resolved District:', distRes.rows[0]);

  } finally {
    client.release();
    await pool.end();
  }
}
testResolution().catch(console.error);
