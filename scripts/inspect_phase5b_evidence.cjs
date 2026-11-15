require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runEvidence() {
  const client = await pool.connect();
  try {
    console.log('=== 1. FOREIGN KEY CONSTRAINTS ===');
    const fk = await client.query(`
      SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      LEFT JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name IN ('campaigns', 'financial_transactions', 'expenses', 'donations', 'candidates');
    `);
    console.table(fk.rows);

    console.log('=== 2. ORPHAN CHECK: Campaigns without valid candidate ===');
    const orphanCamps = await client.query(`
      SELECT c.id, c.title, c.candidate_id 
      FROM campaigns c 
      LEFT JOIN candidates cand ON (c.candidate_id = cand.id OR c.candidate_id = cand.user_id)
      WHERE cand.id IS NULL;
    `);
    console.log('Orphan campaigns count:', orphanCamps.rows.length);
    console.table(orphanCamps.rows);

    console.log('=== 3. ORPHAN CHECK: Financial transactions without valid campaign ===');
    const orphanTx = await client.query(`
      SELECT ft.id, ft.campaign_id 
      FROM financial_transactions ft 
      LEFT JOIN campaigns c ON ft.campaign_id = c.id 
      WHERE c.id IS NULL;
    `);
    console.log('Orphan financial transactions count:', orphanTx.rows.length);
    console.table(orphanTx.rows);

    console.log('=== 4. ORPHAN CHECK: Expenses without valid candidate ===');
    const orphanExp = await client.query(`
      SELECT e.id, e.candidate_id 
      FROM expenses e 
      LEFT JOIN candidates c ON (e.candidate_id = c.id OR e.candidate_id = c.user_id)
      WHERE c.id IS NULL;
    `);
    console.log('Orphan expenses count:', orphanExp.rows.length);
    console.table(orphanExp.rows);

    console.log('=== 5. DUPLICATE CAMPAIGN OWNERSHIP CHECK ===');
    const dupCamps = await client.query(`
      SELECT candidate_id, count(*) 
      FROM campaigns 
      WHERE candidate_id IS NOT NULL 
      GROUP BY candidate_id 
      HAVING count(*) > 1;
    `);
    console.log('Duplicate campaigns per candidate count:', dupCamps.rows.length);
    console.table(dupCamps.rows);

  } finally {
    client.release();
    await pool.end();
  }
}

runEvidence().catch(console.error);
