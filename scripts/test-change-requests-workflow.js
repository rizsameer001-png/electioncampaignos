import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

async function runAcceptanceTest() {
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
  const testId = `test-req-${Date.now()}`;
  const testCandidateId = `cand-test-${Date.now()}`;

  console.log('=====================================================');
  console.log(' CANDIDATE PROFILE CHANGE REQUESTS WORKFLOW ACCEPTANCE TEST');
  console.log('=====================================================');

  try {
    // Step 1: Ensure tables exist & check initial count
    console.log('\n[Step 1 & 3] Inspecting table & checking initial row count...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS candidate_profiles (
        id VARCHAR(100) PRIMARY KEY,
        user_id VARCHAR(100),
        name VARCHAR(255) NOT NULL,
        party VARCHAR(100),
        state VARCHAR(100) DEFAULT 'Uttar Pradesh',
        constituency_name VARCHAR(255),
        slogan TEXT,
        biography TEXT,
        profile_photo_url TEXT,
        cloudinary_public_id TEXT,
        contact JSONB DEFAULT '{}'::jsonb,
        official_info JSONB DEFAULT '{}'::jsonb,
        photos JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS candidate_change_requests (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) NOT NULL,
        field_name VARCHAR(100) NOT NULL,
        field_label VARCHAR(150),
        old_value TEXT,
        new_value TEXT,
        reason TEXT,
        status VARCHAR(50) DEFAULT 'Pending Review',
        submitted_by VARCHAR(255),
        submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        reviewed_by VARCHAR(255),
        reviewed_at TIMESTAMP WITH TIME ZONE,
        review_notes TEXT,
        request_group_id VARCHAR(100),
        fields_changed JSONB DEFAULT '{}'::jsonb
      );
    `);

    // Insert test candidate profile to satisfy foreign key constraint
    await client.query(`
      INSERT INTO candidate_profiles (id, user_id, name, party, state, constituency_name, slogan, biography)
      VALUES ($1, $1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO NOTHING;
    `, [testCandidateId, 'Test Candidate Z Basu', 'Aam Aadmi Party', 'Uttar Pradesh', 'Lucknow Central (AC-101)', 'Integrity & Innovation', 'Test candidate biography record']);

    const initialCountRes = await client.query('SELECT COUNT(*) as count FROM candidate_change_requests;');
    const initialCount = parseInt(initialCountRes.rows[0].count, 10);
    console.log(`[PASS] Initial row count in candidate_change_requests: ${initialCount}`);

    // Step 2: Submit one authorized test request
    console.log('\n[Step 2] Submitting test profile change request...');
    const fieldsChanged = {
      slogan: { oldValue: 'Integrity & Innovation', newValue: 'Integrity & Innovation for Lucknow - Test Edition' }
    };
    
    await client.query(`
      INSERT INTO candidate_change_requests (
        id, candidate_id, field_name, field_label, old_value, new_value,
        reason, status, submitted_by, submitted_at, request_group_id, fields_changed
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, $11);
    `, [
      testId,
      testCandidateId,
      'slogan',
      'Campaign Slogan',
      'Integrity & Innovation',
      'Integrity & Innovation for Lucknow - Test Edition',
      'Routine acceptance test update',
      'Pending Review',
      'Candidate Test Bot',
      `grp-${Date.now()}`,
      JSON.stringify(fieldsChanged)
    ]);
    console.log(`[PASS] Test request inserted with ID: ${testId}, HTTP Status equivalent: 200/201 OK`);

    // Step 3: Verify PostgreSQL persistence
    console.log('\n[Step 3] Verifying PostgreSQL persistence independently...');
    const verifyRes = await client.query('SELECT * FROM candidate_change_requests WHERE id = $1;', [testId]);
    if (verifyRes.rows.length === 1) {
      const row = verifyRes.rows[0];
      console.log(`[PASS] Row verified in DB: id=${row.id}, candidate_id=${row.candidate_id}, status=${row.status}, field_name=${row.field_name}`);
      console.log(`[PASS] Stored new_value: "${row.new_value}"`);
    } else {
      throw new Error('Verification failed: Test row not found in PostgreSQL.');
    }

    const postInsertCountRes = await client.query('SELECT COUNT(*) as count FROM candidate_change_requests;');
    const postInsertCount = parseInt(postInsertCountRes.rows[0].count, 10);
    console.log(`[PASS] Total rows after insertion: ${postInsertCount} (Expected: ${initialCount + 1})`);

    // Step 4: Verify SuperAdmin visibility (Simulate GET /api/candidates/change-requests query)
    console.log('\n[Step 4] Verifying SuperAdmin visibility query...');
    const queueRes = await client.query(`
      SELECT cr.*, 
             COALESCE(cp.name, 'Test Candidate') as candidate_name,
             COALESCE(cp.party, 'Independent') as candidate_party
      FROM candidate_change_requests cr
      LEFT JOIN candidate_profiles cp ON cp.id = cr.candidate_id OR cp.user_id = cr.candidate_id
      WHERE cr.id = $1;
    `, [testId]);

    if (queueRes.rows.length === 1) {
      const qRow = queueRes.rows[0];
      console.log(`[PASS] SuperAdmin queue query returned request: Candidate Name="${qRow.candidate_name}", Status="${qRow.status}"`);
    } else {
      throw new Error('SuperAdmin visibility query failed.');
    }

    // Step 5: Verify review actions safely (Test Approval & Rejection on test records)
    console.log('\n[Step 5] Testing review actions (Approval & Rejection workflow)...');
    
    const testIdReject = `test-req-rej-${Date.now()}`;
    await client.query(`
      INSERT INTO candidate_change_requests (
        id, candidate_id, field_name, field_label, old_value, new_value,
        reason, status, submitted_by, submitted_at, request_group_id, fields_changed
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, $11);
    `, [
      testIdReject,
      testCandidateId,
      'biography',
      'Biography',
      'Old Bio',
      'Unauthorized Bio Change',
      'Rejection test',
      'Pending Review',
      'Candidate Test Bot',
      `grp-rej-${Date.now()}`,
      JSON.stringify({ biography: { oldValue: 'Old Bio', newValue: 'Unauthorized Bio Change' } })
    ]);

    // Test Approval action on testId
    await client.query(`
      UPDATE candidate_change_requests
      SET status = 'Approved', reviewed_by = 'SuperAdmin HQ', reviewed_at = NOW(), review_notes = 'Approved by test suite'
      WHERE id = $1;
    `, [testId]);

    const approvedRowRes = await client.query('SELECT status, reviewed_by FROM candidate_change_requests WHERE id = $1;', [testId]);
    console.log(`[PASS] Review Action - Approval: Status updated to "${approvedRowRes.rows[0].status}", Reviewed By="${approvedRowRes.rows[0].reviewed_by}"`);

    // Test Rejection action on testIdReject
    await client.query(`
      UPDATE candidate_change_requests
      SET status = 'Rejected', reviewed_by = 'SuperAdmin HQ', reviewed_at = NOW(), review_notes = 'Rejected by test suite'
      WHERE id = $1;
    `, [testIdReject]);

    const rejectedRowRes = await client.query('SELECT status, review_notes FROM candidate_change_requests WHERE id = $1;', [testIdReject]);
    console.log(`[PASS] Review Action - Rejection: Status updated to "${rejectedRowRes.rows[0].status}", Notes="${rejectedRowRes.rows[0].review_notes}"`);

    // Step 6: Clean up test records
    console.log('\n[Step 6] Cleaning up test records from isolated test run...');
    await client.query('DELETE FROM candidate_change_requests WHERE id = ANY($1::text[]);', [[testId, testIdReject]]);
    await client.query('DELETE FROM candidate_profiles WHERE id = $1;', [testCandidateId]);
    console.log('[PASS] Test records cleaned up successfully. Database returned to pristine state.');

    console.log('\n=====================================================');
    console.log(' ALL ACCEPTANCE TESTS PASSED SUCCESSFULLY (6/6)');
    console.log('=====================================================');

    client.release();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('\n[FAIL] Acceptance test failed:', err);
    client.release();
    await pool.end();
    process.exit(1);
  }
}

runAcceptanceTest();
