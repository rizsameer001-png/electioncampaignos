// scripts/final-integrity-audit.js
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function auditIntegrity() {
  console.log('=================================================================');
  console.log('FINAL AUTHENTICATION INTEGRITY AUDIT (READ-ONLY)');
  console.log('=================================================================');

  const client = await pool.connect();
  try {
    // 1. Inspect Super Admin / candidate collision for aftabsyyed007@gmail.com
    console.log('\n--- 1. SUPER ADMIN / CANDIDATE IDENTITY COLLISION INSPECTION ---');
    const user1818 = await client.query("SELECT * FROM users WHERE id = 11818;");
    console.log('User 11818 record:', user1818.rows[0]);

    const candByUserId = await client.query("SELECT * FROM candidates WHERE user_id = '11818' OR id = 'usr-cand-1787300039192';");
    console.log('Candidates matching user 11818 or usr-cand-1787300039192:', candByUserId.rows);

    const cpByUserId = await client.query("SELECT * FROM candidate_profiles WHERE user_id = '11818' OR id = 'usr-cand-1787300039192';");
    console.log('Candidate profiles matching user 11818:', cpByUserId.rows);

    // 2. Reconcile all 10 candidate records
    console.log('\n--- 2. EXACT RECONCILIATION OF ALL 10 CANDIDATE RECORDS ---');
    const allCandidates = await client.query("SELECT * FROM candidates ORDER BY id;");
    console.log(`Total candidate records fetched: ${allCandidates.rows.length}`);

    const candidateReconciliation = [];
    for (const cand of allCandidates.rows) {
      // Find matching candidate_profile
      const cpMatch = await client.query(
        "SELECT * FROM candidate_profiles WHERE user_id = $1 OR id = $1 OR user_id = $2 OR id = $2 LIMIT 1;",
        [cand.id, cand.user_id]
      );
      
      let email = null;
      let hasEmail = 'no';
      if (cpMatch.rows.length > 0 && cpMatch.rows[0].contact) {
        try {
          const contactObj = typeof cpMatch.rows[0].contact === 'string' ? JSON.parse(cpMatch.rows[0].contact) : cpMatch.rows[0].contact;
          if (contactObj?.email) {
            email = contactObj.email.trim().toLowerCase();
            hasEmail = 'yes';
          }
        } catch (_) {}
      }

      let linkedUserId = 'None';
      let linkedUserRole = 'N/A';
      let relStatus = 'Unlinked';
      let safeProvision = 'No (Missing Contact Email)';

      if (email) {
        const uMatch = await client.query("SELECT id, role FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM($1)) LIMIT 1;", [email]);
        if (uMatch.rows.length > 0) {
          linkedUserId = uMatch.rows[0].id;
          linkedUserRole = uMatch.rows[0].role;
          if (linkedUserRole === 'super_admin') {
            relStatus = 'Collision with Super Admin';
            safeProvision = 'No (Super Admin Identity Collision)';
          } else {
            relStatus = 'Linked & Verified';
            safeProvision = 'Yes';
          }
        } else {
          relStatus = 'Email exists in profile but no user account';
          safeProvision = 'Yes (Can provision user)';
        }
      }

      candidateReconciliation.push({
        'Candidate ID': cand.id,
        'Name': cand.candidate_name,
        'Has Email?': hasEmail,
        'Email': email || 'None',
        'Linked User ID': linkedUserId,
        'Linked Role': linkedUserRole,
        'Relationship Status': relStatus,
        'Safe to Provision': safeProvision
      });
    }

    console.table(candidateReconciliation);

    // 3. Inspect the two Z Basu candidate records
    console.log('\n--- 3. Z BASU CANDIDATE RECORDS INSPECTION ---');
    const zBasuRes = await client.query(
      "SELECT * FROM candidates WHERE id IN ('usr-cand-1789853241511', 'usr-cand-1789852392965');"
    );
    console.log('Z Basu candidate records:', zBasuRes.rows);

    const zBasuCpRes = await client.query(
      "SELECT * FROM candidate_profiles WHERE id IN ('usr-cand-1789853241511', 'usr-cand-1789852392965') OR user_id IN ('563', '540');"
    );
    console.log('Z Basu candidate profiles:', zBasuCpRes.rows);

  } catch (err) {
    console.error('Integrity audit error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

auditIntegrity();
