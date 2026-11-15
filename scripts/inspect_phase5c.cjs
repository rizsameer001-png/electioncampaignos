require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function verifyFinance() {
  const client = await pool.connect();
  try {
    console.log('=== DONATIONS COUNT & SAMPLE ===');
    const don = await client.query('SELECT id, donor_name, amount, transaction_id, created_at FROM donations LIMIT 5;');
    console.table(don.rows);
    const donCount = await client.query('SELECT count(*) FROM donations;');
    console.log('Total donations count:', donCount.rows[0].count);

    console.log('=== FINANCIAL TRANSACTIONS COUNT & SAMPLE ===');
    const ft = await client.query('SELECT id, campaign_id, donor_name, amount, status, created_at FROM financial_transactions LIMIT 5;');
    console.table(ft.rows);
    const ftCount = await client.query('SELECT count(*) FROM financial_transactions;');
    console.log('Total financial transactions count:', ftCount.rows[0].count);

    console.log('=== MATCHING BETWEEN donations AND financial_transactions (by transaction_id) ===h');
    const matchTx = await client.query(`
      SELECT d.id as donation_id, ft.id as tx_id, d.transaction_id, d.amount as don_amount, ft.amount as tx_amount
      FROM donations d
      INNER JOIN financial_transactions ft ON d.transaction_id = ft.id::text OR (d.transaction_id IS NOT NULL AND d.transaction_id = ft.donor_name);
    `);
    console.log('Matching by transaction_id count:', matchTx.rows.length);

    console.log('=== MATCHING BY amount AND donor_name ===');
    const matchAmt = await client.query(`
      SELECT d.id as donation_id, ft.id as tx_id, d.donor_name, d.amount
      FROM donations d
      INNER JOIN financial_transactions ft ON d.amount = ft.amount AND LOWER(TRIM(d.donor_name)) = LOWER(TRIM(ft.donor_name));
    `);
    console.log('Matching by amount + donor_name count:', matchAmt.rows.length);
    console.table(matchAmt.rows);

  } finally {
    client.release();
    await pool.end();
  }
}

verifyFinance().catch(console.error);
