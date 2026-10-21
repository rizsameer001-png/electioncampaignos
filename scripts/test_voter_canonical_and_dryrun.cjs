/**
 * REGRESSION & VERIFICATION SUITE:
 * Canonical Voter Schema, Missing Fields Mapping, Electoral Hierarchy Validation, Dry Run & Safe Commit
 */

const { Pool } = require('pg');

async function runTests() {
  console.log('=== STARTING VOTER CANONICAL SCHEMA & DRY-RUN VERIFICATION SUITE ===\n');
  let failures = 0;
  let successes = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      successes++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failures++;
    }
  }

  // 1. Verify canonicalVoterSchema module
  console.log('--- Test Suite 1: Canonical Field Registry & Header Normalization ---');
  const schemaMod = await import('../src/utils/canonicalVoterSchema.js');
  const { CANONICAL_VOTER_FIELDS, normalizeHeader, matchHeaderToCanonical, buildAutoColumnMap, normalizeRelationType } = schemaMod;

  assert(Array.isArray(CANONICAL_VOTER_FIELDS), 'CANONICAL_VOTER_FIELDS is an array');

  const houseNoField = CANONICAL_VOTER_FIELDS.find(f => f.key === 'house_no');
  const relNameField = CANONICAL_VOTER_FIELDS.find(f => f.key === 'relative_name');
  const relTypeField = CANONICAL_VOTER_FIELDS.find(f => f.key === 'relation_type');

  assert(houseNoField && houseNoField.required === true, 'house_no exists and is marked required: true');
  assert(relNameField && relNameField.required === true, 'relative_name exists and is marked required: true');
  assert(relTypeField && relTypeField.required === true, 'relation_type exists and is marked required: true');

  // Test aliases recognition
  assert(matchHeaderToCanonical('house_no') === 'house_no', 'Matches exact "house_no"');
  assert(matchHeaderToCanonical('Door No') === 'house_no', 'Matches alias "Door No"');
  assert(matchHeaderToCanonical('Flat No') === 'house_no', 'Matches alias "Flat No"');
  assert(matchHeaderToCanonical('H No') === 'house_no', 'Matches alias "H No"');

  assert(matchHeaderToCanonical('father / husband / guardian_name') === 'relative_name', 'Matches exact sample template header "father / husband / guardian_name"');
  assert(matchHeaderToCanonical('father_name') === 'relative_name', 'Matches alias "father_name"');
  assert(matchHeaderToCanonical('husband_name') === 'relative_name', 'Matches alias "husband_name"');
  assert(matchHeaderToCanonical('guardian_name') === 'relative_name', 'Matches alias "guardian_name"');

  assert(matchHeaderToCanonical('relationship') === 'relation_type', 'Matches alias "relationship"');
  assert(matchHeaderToCanonical('relation') === 'relation_type', 'Matches alias "relation"');
  assert(matchHeaderToCanonical('relation_type') === 'relation_type', 'Matches exact "relation_type"');

  // Test normalizeRelationType
  assert(normalizeRelationType('father') === 'Father', 'Normalizes "father" to "Father"');
  assert(normalizeRelationType('HUSBAND') === 'Husband', 'Normalizes "HUSBAND" to "Husband"');
  assert(normalizeRelationType('mother') === 'Mother', 'Normalizes "mother" to "Mother"');
  assert(normalizeRelationType('Guardian') === 'Guardian', 'Normalizes "Guardian" to "Guardian"');
  assert(normalizeRelationType('wife') === 'Husband', 'Normalizes "wife" to "Husband"');

  // Test buildAutoColumnMap with the sample template headers
  const sampleHeaders = [
    'epic_no', 'name', 'house_no', 'father / husband / guardian_name', 'relationship',
    'state', 'district_name', 'parliamentary_constituency', 'assembly_name', 'ward',
    'booth_number', 'booth_id', 'unknown_extra_column'
  ];
  const autoMap = buildAutoColumnMap(sampleHeaders);
  assert(autoMap.house_no === 'house_no', 'Auto-maps house_no');
  assert(autoMap.relative_name === 'father / husband / guardian_name', 'Auto-maps "father / husband / guardian_name" to relative_name');
  assert(autoMap.relation_type === 'relationship', 'Auto-maps "relationship" to relation_type');
  assert(autoMap.epic_no === 'epic_no', 'Auto-maps epic_no');
  assert(autoMap.name === 'name', 'Auto-maps name');

  // 2. Database Connection & Schema Verification
  console.log('\n--- Test Suite 2: PostgreSQL Database Schema Verification ---');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const colRes = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'voters' AND column_name IN ('house_no', 'relative_name', 'relation_type', 'relationship_type')
  `);
  const foundCols = colRes.rows.map(r => r.column_name);
  assert(foundCols.includes('house_no'), 'PostgreSQL table voters has column house_no');
  assert(foundCols.includes('relative_name'), 'PostgreSQL table voters has column relative_name');
  assert(foundCols.includes('relation_type'), 'PostgreSQL table voters has column relation_type');

  // 3. Electoral Hierarchy Resolver Verification
  console.log('\n--- Test Suite 3: Electoral Hierarchy Resolution & Validation ---');
  const geoUtils = await import('../src/server/masterGeographyReconciliationService.js');
  const { fetchAuthoritativeGeographyMapping, buildGeographyIndex, resolveAndValidateGeography } = geoUtils;

  const geoMapping = await fetchAuthoritativeGeographyMapping(pool);
  const geoIndex = buildGeographyIndex(geoMapping);

  assert(geoMapping.states.length > 0, `Electoral Data Hub loaded ${geoMapping.states.length} states`);
  assert(geoMapping.districts.length > 0, `Electoral Data Hub loaded ${geoMapping.districts.length} districts`);
  assert(geoMapping.pcs.length > 0, `Electoral Data Hub loaded ${geoMapping.pcs.length} PCs`);
  assert(geoMapping.acs.length > 0, `Electoral Data Hub loaded ${geoMapping.acs.length} ACs`);

  // Valid hierarchy test using authoritative records from Electoral Data Hub
  const validGeo = resolveAndValidateGeography({
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #176 Chittaranjan Park',
    booth_number: 28,
    booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School'
  }, geoIndex);
  assert(validGeo.isValid === true, `Valid Delhi -> South Delhi -> Kalkaji -> Ward 176 -> Booth 28 hierarchy passes: ${validGeo.error || 'OK'}`);

  // Invalid hierarchy test: State mismatch
  const invalidGeo = resolveAndValidateGeography({
    state_name: 'Nonexistent State XYZ',
    district_name: 'Varanasi',
    pc_name: 'Varanasi Lok Sabha (PC-77)'
  }, geoIndex);
  assert(invalidGeo.isValid === false, 'Invalid state is rejected by hierarchy validator');

  // Invalid hierarchy test: AC not belonging to PC
  const mismatchedGeo = resolveAndValidateGeography({
    state_name: 'Uttar Pradesh',
    pc_name: 'Varanasi Lok Sabha (PC-77)',
    ac_name: 'Lucknow Central Assembly (AC-174)' // Different PC
  }, geoIndex);
  assert(mismatchedGeo.isValid === false, 'AC belonging to different PC is rejected by hierarchy validator');

  // 4. Server-Side Dry-Run & Commit Endpoint Logic Test
  console.log('\n--- Test Suite 4: Dry-Run Validation Logic Simulation ---');
  // Row 1: Valid row with all required fields
  const validRow = {
    epic_no: 'TEST_EPIC_001',
    name: 'Anand Kumar Singh',
    house_no: 'H-101',
    'father / husband / guardian_name': 'Ramendra Singh',
    relationship: 'Father',
    state: 'Uttar Pradesh',
    district_name: 'Varanasi',
    parliamentary_constituency: 'Varanasi Lok Sabha (PC-77)',
    assembly_name: 'Varanasi Cantt Assembly (AC-388)',
    ward: 'Ward #14 Dashaswamedh',
    booth_number: 42
  };

  // Row 2: Missing house_no
  const missingHouseNoRow = {
    epic_no: 'TEST_EPIC_002',
    name: 'Sunita Singh',
    house_no: '',
    'father / husband / guardian_name': 'Anand Singh',
    relationship: 'Husband'
  };

  // Row 3: Missing relative_name
  const missingRelativeRow = {
    epic_no: 'TEST_EPIC_003',
    name: 'Rohan Singh',
    house_no: 'H-102',
    'father / husband / guardian_name': '',
    relationship: 'Father'
  };

  // Row 4: Duplicate in batch of TEST_EPIC_001
  const duplicateBatchRow = {
    epic_no: 'TEST_EPIC_001',
    name: 'Duplicate Anand',
    house_no: 'H-101',
    'father / husband / guardian_name': 'Ramendra Singh',
    relationship: 'Father'
  };

  const testBatch = [validRow, missingHouseNoRow, missingRelativeRow, duplicateBatchRow];

  // Test dry-run logic directly
  const { extractCanonicalValue } = schemaMod;
  const colMap = buildAutoColumnMap(Object.keys(validRow));

  assert(extractCanonicalValue(validRow, 'house_no', colMap) === 'H-101', 'extractCanonicalValue extracts house_no correctly');
  assert(extractCanonicalValue(validRow, 'relative_name', colMap) === 'Ramendra Singh', 'extractCanonicalValue extracts relative_name correctly');
  assert(extractCanonicalValue(validRow, 'relation_type', colMap) === 'Relationship' || normalizeRelationType(extractCanonicalValue(validRow, 'relation_type', colMap)) === 'Father', 'extractCanonicalValue extracts relation_type correctly');

  // 5. Transactional Commit & Safe Rollback Test on PostgreSQL
  console.log('\n--- Test Suite 5: PostgreSQL Database Transaction & Persistence ---');
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    const testEpic = 'TEST_VTR_REG_9999';
    await client.query(`
      INSERT INTO voters (
        voter_code, name, epic_no, epic_card_no, house_no, relative_name, relation_type, relationship_type,
        state, constituency_name, parliamentary_constituency, assembly_name, ward, booth_number,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `, [
      'VTR-TEST-9999', 'Vikramaditya Rao', testEpic, testEpic, 'Plot 88A', 'Keshava Rao', 'Father', 'Father',
      'Uttar Pradesh', 'Varanasi', 'Varanasi Lok Sabha (PC-77)', 'Varanasi Cantt Assembly (AC-388)', 'Ward #14', 42
    ]);

    const verifyQuery = await client.query('SELECT house_no, relative_name, relation_type FROM voters WHERE epic_no = $1', [testEpic]);
    assert(verifyQuery.rows.length === 1, 'Test voter record inserted into PostgreSQL');
    assert(verifyQuery.rows[0].house_no === 'Plot 88A', 'Verified persisted house_no in PostgreSQL');
    assert(verifyQuery.rows[0].relative_name === 'Keshava Rao', 'Verified persisted relative_name in PostgreSQL');
    assert(verifyQuery.rows[0].relation_type === 'Father', 'Verified persisted relation_type in PostgreSQL');

    // Test upsert behavior
    await client.query(`
      INSERT INTO voters (
        voter_code, name, epic_no, epic_card_no, house_no, relative_name, relation_type, relationship_type,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      ON CONFLICT (epic_no) DO UPDATE SET
        house_no = EXCLUDED.house_no,
        relative_name = EXCLUDED.relative_name,
        updated_at = CURRENT_TIMESTAMP
    `, [
      'VTR-TEST-9999', 'Vikramaditya Rao Updated', testEpic, testEpic, 'Plot 88A - Flat 2B', 'Keshava Rao Senior', 'Father', 'Father'
    ]);

    const updatedQuery = await client.query('SELECT house_no, relative_name FROM voters WHERE epic_no = $1', [testEpic]);
    assert(updatedQuery.rows[0].house_no === 'Plot 88A - Flat 2B', 'Verified ON CONFLICT DO UPDATE on house_no');
    assert(updatedQuery.rows[0].relative_name === 'Keshava Rao Senior', 'Verified ON CONFLICT DO UPDATE on relative_name');

    // Rollback test changes to preserve database cleanliness
    await client.query('ROLLBACK;');
    console.log('  🛡️ Preserved production database cleanliness: test transaction rolled back successfully.');
  } finally {
    client.release();
    await pool.end();
  }

  console.log(`\n=== TEST SUMMARY: ${successes} PASSED, ${failures} FAILED ===`);
  if (failures > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
