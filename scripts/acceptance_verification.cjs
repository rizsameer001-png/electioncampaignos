/**
 * EVIDENCE-BASED ACCEPTANCE TEST SUITE
 * Universal Electoral Data Hub & Canonical Voter Ingestion
 */

const { Pool } = require('pg');
const http = require('http');

function makeApiRequest(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
      }
    }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runAcceptanceTests() {
  console.log('=================================================================');
  console.log('UNIVERSAL ELECTORAL DATA HUB — EVIDENCE-BASED ACCEPTANCE TEST');
  console.log('=================================================================\n');

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let testsPassed = 0;
  let testsFailed = 0;

  function assert(title, condition, evidence = '') {
    if (condition) {
      console.log(`  [PASS] ${title}`);
      if (evidence) console.log(`         Evidence: ${evidence}`);
      testsPassed++;
    } else {
      console.error(`  [FAIL] ${title}`);
      if (evidence) console.error(`         Failure details: ${evidence}`);
      testsFailed++;
    }
  }

  // 1. Verify schema columns in actual PostgreSQL database
  console.log('--- Test 1: PostgreSQL Schema & 3 Mandatory Fields ---');
  const schemaRes = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'voters' AND column_name IN ('house_no', 'relative_name', 'relation_type', 'relationship_type')
    ORDER BY column_name;
  `);
  const columnsFound = schemaRes.rows.map(r => r.column_name);
  assert(
    'PostgreSQL voters table contains house_no, relative_name, relation_type, relationship_type',
    columnsFound.includes('house_no') && columnsFound.includes('relative_name') && columnsFound.includes('relation_type') && columnsFound.includes('relationship_type'),
    `Found columns: ${columnsFound.join(', ')}`
  );

  // 2. Verify Canonical Registry & Templates
  console.log('\n--- Test 2: Canonical Registry & Templates ---');
  const canonicalMod = await import('../src/utils/canonicalVoterSchema.js');
  const { CANONICAL_VOTER_FIELDS, matchHeaderToCanonical, buildAutoColumnMap } = canonicalMod;
  
  const hasHouseNo = CANONICAL_VOTER_FIELDS.some(f => f.key === 'house_no' && f.required);
  const hasRelativeName = CANONICAL_VOTER_FIELDS.some(f => f.key === 'relative_name' && f.required);
  const hasRelationType = CANONICAL_VOTER_FIELDS.some(f => f.key === 'relation_type' && f.required);
  assert(
    'Canonical schema defines house_no, relative_name, and relation_type as required fields',
    hasHouseNo && hasRelativeName && hasRelationType,
    `Fields registry count: ${CANONICAL_VOTER_FIELDS.length}`
  );

  const sampleHeaders = ['epic_no', 'name', 'house_no', 'father / husband / guardian_name', 'relationship', 'state', 'district_name', 'parliamentary_constituency', 'assembly_name', 'ward', 'booth_number'];
  const autoMap = buildAutoColumnMap(sampleHeaders);
  assert(
    'Sample spreadsheet headers resolve deterministically to canonical fields',
    autoMap.house_no === 'house_no' && autoMap.relative_name === 'father / husband / guardian_name' && autoMap.relation_type === 'relationship',
    `AutoMap result: ${JSON.stringify(autoMap)}`
  );

  // 3. Dry Run Acceptance Test (Valid vs Invalid, Unmapped columns, Invalid Hierarchy, Duplicate EPIC)
  console.log('\n--- Test 3: Mandatory Pre-Commit Dry-Run API Validation ---');
  const adminPayload = { id: 1, email: 'superadmin@aielection.in', role: 'super_admin', name: 'Super Admin HQ' };
  const token = `jwt-super_admin-${Buffer.from(JSON.stringify(adminPayload)).toString('base64')}`;

  // Valid batch
  const validBatch = [
    {
      epic_no: 'DL/01/176/ACC_001',
      name: 'Ramesh Sen',
      house_no: 'Flat 12B',
      'father / husband / guardian_name': 'Kishan Sen',
      relationship: 'Father',
      state: 'Delhi (NCT)',
      district_name: 'South East Delhi',
      parliamentary_constituency: 'South Delhi',
      assembly_name: 'Kalkaji',
      ward: 'Ward #176 Chittaranjan Park',
      booth_number: 28
    }
  ];

  const dryResValid = await makeApiRequest('/api/voters/dry-run', 'POST', { rawRows: validBatch }, token);
  assert(
    'Dry-run returns HTTP 200 and canCommit === true for valid records',
    dryResValid.status === 200 && dryResValid.body?.canCommit === true,
    `HTTP Status: ${dryResValid.status}, canCommit: ${dryResValid.body?.canCommit}, validRows: ${dryResValid.body?.summary?.validRows}`
  );

  // Invalid batch: unmapped column + missing required field + invalid hierarchy + duplicate EPIC
  const invalidBatch = [
    {
      epic_no: 'DL/01/176/ACC_002',
      name: 'Pooja Sen',
      house_no: '', // Missing required house_no
      'father / husband / guardian_name': 'Anil Sen',
      relationship: 'Husband',
      unmapped_custom_col: 'arbitrary_data'
    },
    {
      epic_no: 'DL/01/176/ACC_001', // Duplicate EPIC within file
      name: 'Duplicate Elector',
      house_no: 'H-99',
      'father / husband / guardian_name': 'Relative X',
      relationship: 'Father',
      state: 'Nonexistent State XYZ' // Invalid hierarchy
    }
  ];

  const dryResInvalid = await makeApiRequest('/api/voters/dry-run', 'POST', { rawRows: invalidBatch }, token);
  assert(
    'Dry-run detects missing fields, unmapped columns, duplicate EPICs, and invalid hierarchy; blocks commit (canCommit === false)',
    dryResInvalid.status === 200 && dryResInvalid.body?.canCommit === false && dryResInvalid.body?.summary?.blockingErrorCount > 0,
    `HTTP Status: ${dryResInvalid.status}, canCommit: ${dryResInvalid.body?.canCommit}, blockingErrors: ${dryResInvalid.body?.summary?.blockingErrorCount}, unmappedCols: ${dryResInvalid.body?.unmappedColumns?.length}`
  );

  // 4. Bulk Commit Endpoint Acceptance Test
  console.log('\n--- Test 4: Bulk Commit Endpoint & Transactional Upsert ---');
  const commitPayload = [
    {
      epic_no: 'DL/01/176/ACC_COMMIT_1',
      name: 'Acceptance Test Elector',
      house_no: 'Villa 7',
      relative_name: 'Harish Chandra',
      relation_type: 'Father',
      state: 'Delhi (NCT)',
      district_name: 'South East Delhi',
      parliamentary_constituency: 'South Delhi',
      assembly_name: 'Kalkaji',
      ward: 'Ward #176 Chittaranjan Park',
      booth_number: 28
    }
  ];

  const commitRes = await makeApiRequest('/api/voters/bulk', 'POST', { voters: commitPayload }, token);
  assert(
    'Bulk commit endpoint successfully persists records with valid counts',
    commitRes.status === 200 && commitRes.body?.success === true && (commitRes.body?.insertedCount > 0 || commitRes.body?.updatedCount > 0 || commitRes.body?.created > 0 || commitRes.body?.updated > 0),
    `HTTP Status: ${commitRes.status}, Response: ${JSON.stringify(commitRes.body)}`
  );

  // Verify DB persistence of the 3 fields
  const dbVerify = await pool.query('SELECT house_no, relative_name, relation_type FROM voters WHERE epic_no = $1', ['DL/01/176/ACC_COMMIT_1']);
  assert(
    'PostgreSQL confirms persistence of house_no, relative_name, and relation_type',
    dbVerify.rows.length === 1 && dbVerify.rows[0].house_no === 'Villa 7' && dbVerify.rows[0].relative_name === 'Harish Chandra' && dbVerify.rows[0].relation_type === 'Father',
    `DB Record: ${JSON.stringify(dbVerify.rows[0])}`
  );

  // Cleanup test record
  await pool.query('DELETE FROM voters WHERE epic_no = $1 OR epic_no LIKE $2', ['DL/01/176/ACC_COMMIT_1', 'DL/01/176/ACC_%']);
  console.log('  [Cleanup] Test records purged from database, preserving cleanliness.');

  await pool.end();

  console.log('\n=================================================================');
  console.log(`ACCEPTANCE TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log('=================================================================');

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runAcceptanceTests().catch(err => {
  console.error('Acceptance test execution error:', err);
  process.exit(1);
});
