// scripts/verify-target-accounts.js
/**
 * Read-Only Account Identity Verification Script
 * AI Election Campaign OS
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

async function verifyAccounts() {
  const targetEmails = [
    'rizsameer001@gmail.com',
    'candidate.varanasi@electioncampaign.in',
    'manager.varanasi@electioncampaign.in',
    'volunteer.booth42@electioncampaign.in'
  ];

  let connectionString = process.env.DATABASE_URL;
  if (connectionString && connectionString.includes('sslmode=require')) {
    connectionString = connectionString.replace('sslmode=require', 'sslmode=verify-full');
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString?.includes('sslmode=disable') ? false : undefined,
    connectionTimeoutMillis: 10000
  });

  try {
    console.log('=================================================================');
    console.log('TARGET ACCOUNT IDENTITY VERIFICATION REPORT');
    console.log('=================================================================');

    for (const email of targetEmails) {
      const res = await pool.query(
        'SELECT id, name, email, role, status, constituency_name, created_at FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1)) LIMIT 1;',
        [email]
      );

      if (res.rows.length > 0) {
        const u = res.rows[0];
        console.log(`[MATCH FOUND] Email: ${u.email} | ID: ${u.id} | Name: ${u.name} | Role: ${u.role} | Status: ${u.status} | Constituency: ${u.constituency_name || 'N/A'}`);
      } else {
        console.log(`[NOT FOUND] Email: ${email} -> No authoritative user record matched.`);
      }
    }
    console.log('=================================================================');
  } catch (err) {
    console.error('Error verifying accounts:', err);
  } finally {
    await pool.end();
  }
}

verifyAccounts();
