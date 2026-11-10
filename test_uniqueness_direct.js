import { checkTeamMemberUniqueness } from './src/server/teamMemberUniquenessService.js';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  console.log('Testing email check for manoj.kumar@campaign.in...');
  const res1 = await checkTeamMemberUniqueness(pool, { email: 'manoj.kumar@campaign.in' });
  console.log('Result 1:', JSON.stringify(res1, null, 2));

  console.log('Testing phone check for +91 98108 25840...');
  const res2 = await checkTeamMemberUniqueness(pool, { phone: '+91 98108 25840' });
  console.log('Result 2:', JSON.stringify(res2, null, 2));

  await pool.end();
}

run().catch(console.error);
