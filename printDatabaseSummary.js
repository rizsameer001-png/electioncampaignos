import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function main() {
  const usersRes = await pool.query(`SELECT id, name, email, role, status, party_affiliation, state, constituency_name FROM users ORDER BY id;`);
  console.log('=== ALL USERS IN DB ===');
  console.log(JSON.stringify(usersRes.rows, null, 2));

  const candRes = await pool.query(`SELECT id, user_id, candidate_code, candidate_name, party_name, approval_status, profile_status FROM candidates ORDER BY id;`);
  console.log('=== ALL CANDIDATES TABLE RECS IN DB ===');
  console.log(JSON.stringify(candRes.rows, null, 2));

  const nomRes = await pool.query(`SELECT id, candidate_name, nomination_number, party_id, party_name, party_abbr, is_independent, symbol_allocated, lifecycle_stage, scrutiny_status, state_id, pc_id, ac_id FROM candidate_nominations ORDER BY id;`);
  console.log('=== ALL CANDIDATE NOMINATIONS IN DB ===');
  console.log(JSON.stringify(nomRes.rows, null, 2));

  await pool.end();
}

main();
