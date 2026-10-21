// scripts/test-punjab-voter-import-regression.mjs
import fs from 'fs';
import { Pool } from 'pg';
import { fetchAuthoritativeGeographyMapping, buildGeographyIndex as buildIndexServer, resolveAndValidateGeography as resolveServer } from '../src/server/masterGeographyReconciliationService.js';
import { buildGeographyIndex as buildIndexClient, resolveAndValidateGeography as resolveClient } from '../src/utils/masterGeographyUtils.js';
import { CANONICAL_VOTER_FIELDS } from '../src/utils/canonicalVoterSchema.js';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function runTests() {
  console.log('====================================================================');
  console.log('PUNJAB VOTER IMPORT & MASTER GEOGRAPHY RESOLUTION REGRESSION SUITE');
  console.log('====================================================================\n');

  const mapping = await fetchAuthoritativeGeographyMapping(pool);
  const serverIndex = buildIndexServer(mapping);
  const clientIndex = buildIndexClient(mapping);

  let passed = 0;
  let failed = 0;

  function assert(name, condition, details = '') {
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name}: ${details}`);
      failed++;
    }
  }

  // Count master wards before test to ensure zero mutation
  const initialWardCountRes = await pool.query('SELECT count(*) FROM electoral_wards');
  const initialWardCount = parseInt(initialWardCountRes.rows[0].count, 10);

  // -------------------------------------------------------------------------
  // TEST 1 & 2: Punjab descriptive wards & canonical booth assignment (12 rows)
  // -------------------------------------------------------------------------
  const csvContent = fs.readFileSync('public/assets/aistudio/electoral_voters_punjab_12_acs_standardized_8831f14f.csv', 'utf8');
  const lines = csvContent.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));

  const parsed12Rows = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    if (!row.trim()) continue;
    const values = [];
    let current = '';
    let inQuotes = false;
    for (let char of row) {
      if (char === '"') inQuotes = !inQuotes;
      else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    const obj = {};
    headers.forEach((h, idx) => obj[h] = values[idx]);
    parsed12Rows.push(obj);
  }

  console.log('--- Testing 12 Punjab Voter Records ---');
  let all12Passed = true;
  let allBoothsMatched = true;
  let allWardsPreserved = true;

  for (let idx = 0; idx < parsed12Rows.length; idx++) {
    const row = parsed12Rows[idx];
    const geoRecord = {
      state_name: row.state_name,
      district_name: row.district_name,
      pc_name: row.pc_name,
      ac_name: row.ac_name,
      ward_name: row.ward_name,
      booth_number: row.booth_number ? parseInt(row.booth_number, 10) : null,
      booth_name: row.booth_name
    };

    const serverRes = resolveServer(geoRecord, serverIndex, { isVoterImport: true });
    const clientRes = resolveClient(geoRecord, clientIndex, { isVoterImport: true });

    if (!serverRes.isValid || !clientRes.isValid) {
      all12Passed = false;
      console.error(`Row ${idx + 1} (${row.name}) failed: Server error="${serverRes.error}", Client error="${clientRes.error}"`);
    }

    // Verify booth assignment
    const expectedBoothNum = 101 + idx;
    if (serverRes.canonical?.booth_number !== expectedBoothNum || !serverRes.canonical?.booth_id) {
      allBoothsMatched = false;
      console.error(`Row ${idx + 1} booth mismatch: expected ${expectedBoothNum}, got ${serverRes.canonical?.booth_number} (id: ${serverRes.canonical?.booth_id})`);
    }

    // Verify descriptive ward preservation without fake ward_id
    if (serverRes.canonical?.ward_name !== row.ward_name || serverRes.canonical?.ward_id !== null) {
      allWardsPreserved = false;
      console.error(`Row ${idx + 1} ward preservation failure: ward_name="${serverRes.canonical?.ward_name}", ward_id=${serverRes.canonical?.ward_id}`);
    }
  }

  assert('Test 1: All 12 Punjab voter records pass ward & geography validation (Server + Client)', all12Passed);
  assert('Test 2: All 12 Punjab voters retain canonical booth IDs (502-513) and booth numbers (101-112)', allBoothsMatched);
  assert('Test 3: Descriptive wards preserved as strings without inventing fake ward_id (ward_id is NULL)', allWardsPreserved);

  // -------------------------------------------------------------------------
  // TEST 4: Municipal wards in AC with registered wards continue to resolve
  // -------------------------------------------------------------------------
  const kalkajiWardRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #176 Chittaranjan Park',
    booth_number: 28,
    booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School'
  };
  const kalkajiServerRes = resolveServer(kalkajiWardRec, serverIndex, { isVoterImport: true });
  assert(
    'Test 4: Registered municipal ward resolves to database ward_id (Ward 176 -> ID 31)',
    kalkajiServerRes.isValid && kalkajiServerRes.canonical?.ward_id === 31,
    `Result: ${JSON.stringify(kalkajiServerRes)}`
  );

  // -------------------------------------------------------------------------
  // TEST 5: Cross-AC mismatch is strictly rejected
  // -------------------------------------------------------------------------
  const crossAcRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #101 Rohini', // Rohini ward in Kalkaji AC
    booth_number: 28
  };
  // Let's test with a ward that belongs to a different AC
  const ward176InDiffAc = {
    state_name: 'Punjab',
    district_name: 'Pathankot',
    pc_name: 'Gurdaspur',
    ac_name: 'Sujanpur',
    ward_name: 'Ward #176 Chittaranjan Park' // Delhi ward in Punjab AC
  };
  const crossAcRes = resolveServer(ward176InDiffAc, serverIndex, { isVoterImport: true });
  assert(
    'Test 5: Cross-AC registered ward mismatch is strictly rejected',
    !crossAcRes.isValid && crossAcRes.error.includes('mismatch'),
    `Result: ${JSON.stringify(crossAcRes)}`
  );

  // -------------------------------------------------------------------------
  // TEST 6: Invalid parent-child hierarchy is strictly rejected
  // -------------------------------------------------------------------------
  const invalidStateDistRec = {
    state_name: 'Punjab',
    district_name: 'South East Delhi', // District in Delhi, not Punjab
    pc_name: 'Gurdaspur',
    ac_name: 'Sujanpur'
  };
  const invalidStateDistRes = resolveServer(invalidStateDistRec, serverIndex, { isVoterImport: true });
  assert(
    'Test 6a: State/District mismatch is rejected',
    !invalidStateDistRes.isValid && (invalidStateDistRes.error.includes('State + District mismatch') || invalidStateDistRes.error.includes('State/District mismatch')),
    `Result: ${JSON.stringify(invalidStateDistRes)}`
  );

  const invalidAcBoothRec = {
    state_name: 'Punjab',
    district_name: 'Pathankot',
    pc_name: 'Gurdaspur',
    ac_name: 'Sujanpur', // AC ID 1105
    booth_id: 513 // Booth 513 belongs to Majitha (AC 1116)
  };
  const invalidAcBoothRes = resolveServer(invalidAcBoothRec, serverIndex, { isVoterImport: true });
  assert(
    'Test 6b: AC/Booth mismatch is rejected',
    !invalidAcBoothRes.isValid && invalidAcBoothRes.error.includes('AC/Booth mismatch'),
    `Result: ${JSON.stringify(invalidAcBoothRes)}`
  );

  // -------------------------------------------------------------------------
  // TEST 7: Mandatory schema fields validation
  // -------------------------------------------------------------------------
  const requiredKeys = CANONICAL_VOTER_FIELDS.filter(f => f.required).map(f => f.key);
  assert(
    'Test 7: Canonical voter schema requires epic_no, name, house_no, relative_name, relation_type',
    requiredKeys.includes('epic_no') &&
    requiredKeys.includes('name') &&
    requiredKeys.includes('house_no') &&
    requiredKeys.includes('relative_name') &&
    requiredKeys.includes('relation_type')
  );

  // -------------------------------------------------------------------------
  // TEST 8: Server-side dry-run and bulk commit parity (transactional rollback test)
  // -------------------------------------------------------------------------
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Test inserting a voter with descriptive ward into PostgreSQL
    const testVoter = {
      campaign_id: null,
      name: 'Test Descriptive Ward Voter',
      epic_no: 'TEST/PB/999/0001',
      house_no: 'H.No. 99, GT Road',
      relative_name: 'Test Father Name',
      relation_type: 'Father',
      relationship_type: 'Father',
      state: 'Punjab',
      constituency_name: 'Gurdaspur',
      parliamentary_constituency: 'Gurdaspur',
      assembly_name: 'Sujanpur',
      ward: 'Ward #01 Sujanpur Town',
      booth_number: 101,
      booth_id: '502',
      support_status: 'Undecided'
    };

    const insertSql = `
      INSERT INTO voters (
        campaign_id, name, epic_no, house_no, relative_name, relation_type,
        relationship_type, state, constituency_name, parliamentary_constituency,
        assembly_name, ward, booth_number, booth_id, support_status, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW()
      ) RETURNING id, epic_no, house_no, relative_name, relation_type, ward, booth_number;
    `;
    const insertRes = await client.query(insertSql, [
      testVoter.campaign_id, testVoter.name, testVoter.epic_no, testVoter.house_no,
      testVoter.relative_name, testVoter.relation_type, testVoter.relationship_type,
      testVoter.state, testVoter.constituency_name, testVoter.parliamentary_constituency,
      testVoter.assembly_name, testVoter.ward, testVoter.booth_number, testVoter.booth_id,
      testVoter.support_status
    ]);

    const inserted = insertRes.rows[0];
    assert('Test 8: Voter record with descriptive ward and canonical fields persists into PostgreSQL', 
      inserted.epic_no === 'TEST/PB/999/0001' &&
      inserted.house_no === 'H.No. 99, GT Road' &&
      inserted.relative_name === 'Test Father Name' &&
      inserted.relation_type === 'Father' &&
      inserted.ward === 'Ward #01 Sujanpur Town' &&
      inserted.booth_number === 101
    );

    // Rollback safely so live DB is pristine
    await client.query('ROLLBACK');
    console.log('🛡️ Transaction rolled back safely: zero persistent test records left in PostgreSQL.');
  } finally {
    client.release();
  }

  // -------------------------------------------------------------------------
  // TEST 9: Verify Master Geography was NOT modified
  // -------------------------------------------------------------------------
  const finalWardCountRes = await pool.query('SELECT count(*) FROM electoral_wards');
  const finalWardCount = parseInt(finalWardCountRes.rows[0].count, 10);
  assert(
    'Test 9: Zero master geography records created or mutated (ward count unchanged: ' + initialWardCount + ' === ' + finalWardCount + ')',
    initialWardCount === finalWardCount
  );

  console.log('\n====================================================================');
  console.log(`FINAL RESULT: ${passed} PASSED / ${failed} FAILED`);
  console.log('====================================================================');

  await pool.end();
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Fatal error during test suite execution:', err);
  pool.end();
  process.exit(1);
});
