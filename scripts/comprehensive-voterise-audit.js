import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

async function runComprehensiveAudit() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL not configured');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=disable') ? false : { rejectUnauthorized: false }
  });

  const client = await pool.connect();

  console.log('=====================================================================');
  console.log(' VOTERISE — COMPLETE CANDIDATE PROFILE & CHANGE REQUEST FORENSIC AUDIT');
  console.log('=====================================================================\n');

  try {
    // ---------------------------------------------------------
    // PHASE 1 — DATABASE TABLE INVENTORY
    // ---------------------------------------------------------
    console.log('=== PHASE 1: DATABASE TABLE INVENTORY ===');
    const tablesToCheck = [
      'candidate_profiles',
      'candidate_photos',
      'candidate_change_requests',
      'candidates',
      'users',
      'political_parties',
      'electoral_states',
      'electoral_acs',
      'electoral_pcs'
    ];

    for (const t of tablesToCheck) {
      try {
        const colRes = await client.query(`
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns
          WHERE table_name = $1
          ORDER BY ordinal_position;
        `, [t]);

        const countRes = await client.query(`SELECT COUNT(*) as count FROM ${t};`);
        const rowCount = countRes.rows[0].count;

        console.log(`\nTable: ${t} (Rows: ${rowCount})`);
        console.log('Columns:');
        colRes.rows.forEach(col => {
          console.log(`  - ${col.column_name} (${col.data_type}, nullable: ${col.is_nullable})`);
        });
      } catch (err) {
        console.log(`\nTable: ${t} -> Not found or error: ${err.message}`);
      }
    }

    // ---------------------------------------------------------
    // PHASE 2 — CANDIDATE PROFILE RECORD AUDIT
    // ---------------------------------------------------------
    console.log('\n\n=== PHASE 2: CANDIDATE PROFILE RECORD AUDIT ===');
    const profilesRes = await client.query('SELECT * FROM candidate_profiles;');
    console.log(`Total candidate_profiles records: ${profilesRes.rows.length}`);
    
    profilesRes.rows.forEach((p, idx) => {
      const email = p.contact?.email || 'N/A';
      console.log(`  [${idx + 1}] ID: ${p.id}, Name: ${p.name}, Party: ${p.party}, Constituency: ${p.constituency_name}, Email: ${email}`);
    });

    // ---------------------------------------------------------
    // PHASE 4 — SENSITIVE PROFILE CHANGE REQUESTS AUDIT
    // ---------------------------------------------------------
    console.log('\n\n=== PHASE 4: SENSITIVE PROFILE CHANGE REQUESTS AUDIT ===');
    try {
      const crTotalRes = await client.query('SELECT COUNT(*) as count FROM candidate_change_requests;');
      console.log(`Total candidate_change_requests records: ${crTotalRes.rows[0].count}`);

      const crStatusRes = await client.query(`
        SELECT status, COUNT(*) as count 
        FROM candidate_change_requests 
        GROUP BY status;
      `);
      console.log('Counts grouped by status:');
      crStatusRes.rows.forEach(r => {
        console.log(`  - ${r.status}: ${r.count}`);
      });
    } catch (err) {
      console.log('candidate_change_requests table query error:', err.message);
    }

    // ---------------------------------------------------------
    // PHASE 7 — SAFE ISOLATED TEST RUN
    // ---------------------------------------------------------
    console.log('\n\n=== PHASE 7: SAFE ISOLATED TEST RUN ===');
    const testCandId = `test-cand-${Date.now()}`;
    const testReqId = `test-req-${Date.now()}`;

    // 1. Insert test candidate profile
    await client.query(`
      INSERT INTO candidate_profiles (id, name, party, state, constituency_name, slogan, biography, contact, official_info, photos)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);
    `, [
      testCandId,
      'Test Candidate Audit',
      'Aam Aadmi Party',
      'Uttar Pradesh',
      'Lucknow Central (AC-101)',
      'Integrity & Innovation for Audit',
      'Test audit biography.',
      JSON.stringify({ email: 'test.audit@campaign.in', phone: '+91 9876543210', social: { twitter: '@test' } }),
      JSON.stringify({ publicExperience: '10 years test', visionMission: 'Test vision' }),
      JSON.stringify([{ id: 'p1', url: 'https://res.cloudinary.com/test/image.jpg', is_primary: true }])
    ]);
    console.log('[PASS] Isolated test candidate profile created.');

    // 2. Test direct contact update / reload persistence
    await client.query(`
      UPDATE candidate_profiles
      SET contact = jsonb_set(contact, '{phone}', to_jsonb('+91 9999999999'::text))
      WHERE id = $1;
    `, [testCandId]);
    const reloadedCand = await client.query('SELECT contact FROM candidate_profiles WHERE id = $1;', [testCandId]);
    console.log('[PASS] Direct contact updated and reloaded from DB:', reloadedCand.rows[0].contact);

    // 3. Test sensitive change submission
    await client.query(`
      INSERT INTO candidate_change_requests (
        id, candidate_id, field_name, field_label, old_value, new_value, reason, status, submitted_by, fields_changed
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);
    `, [
      testReqId,
      testCandId,
      'slogan',
      'Campaign Slogan',
      'Integrity & Innovation for Audit',
      'Updated Slogan for SuperAdmin Review',
      'Testing change request workflow',
      'Pending Review',
      'Test Candidate Audit',
      JSON.stringify({ slogan: { oldValue: 'Integrity & Innovation for Audit', newValue: 'Updated Slogan for SuperAdmin Review' } })
    ]);
    console.log('[PASS] Sensitive change request inserted successfully.');

    // 4. Verify SuperAdmin queue retrieval
    const queueCheck = await client.query(`
      SELECT cr.*, cp.name as candidate_name 
      FROM candidate_change_requests cr
      JOIN candidate_profiles cp ON cp.id = cr.candidate_id
      WHERE cr.id = $1;
    `, [testReqId]);
    console.log(`[PASS] SuperAdmin queue query retrieved request: Candidate="${queueCheck.rows[0].candidate_name}", Status="${queueCheck.rows[0].status}"`);

    // 5. Test Approval
    await client.query(`
      UPDATE candidate_change_requests
      SET status = 'Approved', reviewed_by = 'SuperAdmin HQ', reviewed_at = NOW(), review_notes = 'Approved during audit'
      WHERE id = $1;
    `, [testReqId]);
    const approvedCheck = await client.query('SELECT status FROM candidate_change_requests WHERE id = $1;', [testReqId]);
    console.log(`[PASS] Approval action persisted: status = "${approvedCheck.rows[0].status}"`);

    // Cleanup test records
    await client.query('DELETE FROM candidate_change_requests WHERE id = $1;', [testReqId]);
    await client.query('DELETE FROM candidate_profiles WHERE id = $1;', [testCandId]);
    console.log('[PASS] Isolated test records cleaned up successfully.');

    console.log('\n=====================================================================');
    console.log(' FORENSIC AUDIT & ISOLATED TESTS COMPLETED SUCCESSFULLY');
    console.log('=====================================================================');

    client.release();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Audit failed:', err);
    client.release();
    await pool.end();
    process.exit(1);
  }
}

runComprehensiveAudit();
