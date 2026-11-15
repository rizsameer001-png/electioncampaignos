const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function repair() {
  const { provisionOrReconcileCampaign } = await import('../src/server/campaignProvisioningService.js');

  console.log('=== BEFORE REPAIR ===');
  const candBefore = await pool.query("SELECT id, candidate_name, party_name, party_id, symbol_name, symbol_url, campaign_id, state_id, district_id, pc_id, ac_id FROM candidates WHERE id = 'cand_1794062171646_1704fb'");
  console.log('Candidate before:', candBefore.rows[0]);

  const userBefore = await pool.query("SELECT id, user_code, name, email, party_affiliation, party_id, symbol_name, symbol_url, campaign_id, state_id, pc_id, ac_id FROM users WHERE email = 'aazuo007@gmail.com'");
  console.log('User before:', userBefore.rows[0]);

  const campBefore = await pool.query("SELECT * FROM campaigns WHERE candidate_id = 'cand_1794062171646_1704fb'");
  console.log('Campaigns before count:', campBefore.rows.length);

  console.log('\n=== EXECUTING AUTHORIZED PROVISIONING & DATA INTEGRITY RECONCILIATION ===');
  const result = await provisionOrReconcileCampaign(pool, {
    candidateId: 'cand_1794062171646_1704fb',
    userCode: 'usr_cand_1794062171646_1704fb',
    initiatedBy: 'AUTHORIZED_P0_REMEDIATION'
  });
  console.log('Provisioning Result:', JSON.stringify(result, null, 2));

  console.log('\n=== AFTER REPAIR ===');
  const candAfter = await pool.query("SELECT id, candidate_name, party_name, party_id, symbol_name, symbol_url, campaign_id, state_id, district_id, pc_id, ac_id, assembly_constituency, parliamentary_constituency FROM candidates WHERE id = 'cand_1794062171646_1704fb'");
  console.log('Candidate after:', candAfter.rows[0]);

  const userAfter = await pool.query("SELECT id, user_code, name, email, party_affiliation, party_id, symbol_name, symbol_url, campaign_id, state_id, pc_id, ac_id, assembly_constituency, parliamentary_constituency FROM users WHERE email = 'aazuo007@gmail.com'");
  console.log('User after:', userAfter.rows[0]);

  const campAfter = await pool.query("SELECT * FROM campaigns WHERE candidate_id = 'cand_1794062171646_1704fb'");
  console.log('Campaigns after:', campAfter.rows[0]);

  await pool.end();
}

repair().catch(err => {
  console.error('Repair failed:', err);
  process.exit(1);
});
