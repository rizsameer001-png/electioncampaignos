const http = require('http');
const { Pool } = require('pg');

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

async function runDryRunEndpointTests() {
  console.log('=== TESTING POST /api/voters/dry-run & /api/voters/bulk HTTP ENDPOINTS ===\n');

  // Generate valid Super Admin token format
  const adminPayload = { id: 1, email: 'superadmin@aielection.in', role: 'super_admin', name: 'Super Admin HQ' };
  const token = `jwt-super_admin-${Buffer.from(JSON.stringify(adminPayload)).toString('base64')}`;
  console.log('Using Super Admin authorization token.');

  let passed = 0;
  let failed = 0;

  function assert(title, condition, details = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${title} -> ${details}`);
      failed++;
    }
  }

  // 1. Dry run with valid row containing all 3 required fields and valid electoral hierarchy
  const validBatch = [
    {
      epic_no: 'DL/01/100/999001',
      name: 'Ramesh Verma',
      house_no: 'Flat 12B',
      'father / husband / guardian_name': 'Kishan Lal Verma',
      relationship: 'Father',
      state: 'Delhi (NCT)',
      district_name: 'South East Delhi',
      parliamentary_constituency: 'South Delhi',
      assembly_name: 'Kalkaji',
      ward: 'Ward #176 Chittaranjan Park',
      booth_number: 28,
      booth_id: 'Booth #28 - Raisina Bengali Senior Secondary School'
    }
  ];

  const dryRes1 = await makeApiRequest('/api/voters/dry-run', 'POST', {
    rawRows: validBatch
  }, token);

  assert('Valid row dry-run succeeds with HTTP 200', dryRes1.status === 200, `Status: ${dryRes1.status}`);
  assert('Valid row has canCommit === true', dryRes1.body?.canCommit === true, `Body: ${JSON.stringify(dryRes1.body)}`);
  assert('The 3 mandated fields are reported as mapped', 
    dryRes1.body?.requiredFieldsStatus?.house_no?.mapped === true &&
    dryRes1.body?.requiredFieldsStatus?.relative_name?.mapped === true &&
    dryRes1.body?.requiredFieldsStatus?.relation_type?.mapped === true,
    `Status: ${JSON.stringify(dryRes1.body?.requiredFieldsStatus)}`
  );

  // 2. Dry run with missing house_no
  const missingHouseNoBatch = [
    {
      epic_no: 'DL/01/100/999002',
      name: 'Pooja Sharma',
      house_no: '',
      'father / husband / guardian_name': 'Anil Sharma',
      relationship: 'Husband'
    }
  ];

  const dryRes2 = await makeApiRequest('/api/voters/dry-run', 'POST', {
    rawRows: missingHouseNoBatch
  }, token);

  assert('Missing house_no blocks commit (canCommit === false)', dryRes2.body?.canCommit === false, `Body: ${JSON.stringify(dryRes2.body)}`);
  assert('Missing house_no reported in rowIssues', 
    dryRes2.body?.rowIssues?.some(i => i.errors?.some(e => e.field === 'house_no')),
    `Issues: ${JSON.stringify(dryRes2.body?.rowIssues)}`
  );

  // 3. Dry run with unmapped extra columns
  const unmappedColBatch = [
    {
      epic_no: 'DL/01/100/999003',
      name: 'Suresh Gupta',
      house_no: 'House 45',
      'father / husband / guardian_name': 'Mukesh Gupta',
      relationship: 'Father',
      arbitrary_custom_column_x: 'some_val',
      another_random_column_y: '123'
    }
  ];

  const dryRes3 = await makeApiRequest('/api/voters/dry-run', 'POST', {
    rawRows: unmappedColBatch
  }, token);

  assert('Unmapped columns disclosed in dry-run report', 
    dryRes3.body?.unmappedColumns?.includes('arbitrary_custom_column_x') &&
    dryRes3.body?.unmappedColumns?.includes('another_random_column_y'),
    `Unmapped: ${JSON.stringify(dryRes3.body?.unmappedColumns)}`
  );

  // 4. Dry run with in-batch duplicate EPIC
  const duplicateBatch = [
    {
      epic_no: 'DL/01/100/999004',
      name: 'Elector One',
      house_no: 'H-1',
      'father / husband / guardian_name': 'Relative One',
      relationship: 'Father'
    },
    {
      epic_no: 'DL/01/100/999004', // duplicate
      name: 'Elector Two',
      house_no: 'H-2',
      'father / husband / guardian_name': 'Relative Two',
      relationship: 'Father'
    }
  ];

  const dryRes4 = await makeApiRequest('/api/voters/dry-run', 'POST', {
    rawRows: duplicateBatch
  }, token);

  assert('Duplicate EPIC in spreadsheet blocks commit', dryRes4.body?.canCommit === false, `Body: ${JSON.stringify(dryRes4.body)}`);
  assert('Duplicate EPIC issue reported with first seen row', 
    dryRes4.body?.rowIssues?.some(i => i.errors?.some(e => e.message?.includes('Duplicate EPIC'))),
    `Issues: ${JSON.stringify(dryRes4.body?.rowIssues)}`
  );

  // 5. Test safe commit on POST /api/voters/bulk with valid row
  const commitTestEpic = `DL/01/100/COMMIT_${Date.now()}`;
  const commitRes = await makeApiRequest('/api/voters/bulk', 'POST', {
    voters: [
      {
        epic_no: commitTestEpic,
        name: 'Authorized Test Constituent',
        house_no: 'Flat 99Z',
        relative_name: 'Dharmendra Singh',
        relation_type: 'Father',
        state: 'Delhi (NCT)',
        district_name: 'South East Delhi',
        parliamentary_constituency: 'South Delhi',
        assembly_name: 'Kalkaji',
        ward: 'Ward #176 Chittaranjan Park',
        booth_number: 28,
        booth_id: 'Booth #28 - Raisina Bengali Senior Secondary School'
      }
    ]
  }, token);

  assert('Safe commit endpoint succeeds with HTTP 200', commitRes.status === 200, `Status: ${commitRes.status}, Body: ${JSON.stringify(commitRes.body)}`);
  assert('Commit persisted voter record', commitRes.body?.insertedCount === 1 || commitRes.body?.created === 1 || commitRes.body?.updatedCount === 1 || commitRes.body?.updated === 1, `Body: ${JSON.stringify(commitRes.body)}`);

  // Verify directly in PostgreSQL
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const dbCheck = await pool.query('SELECT name, house_no, relative_name, relation_type FROM voters WHERE epic_no = $1', [commitTestEpic]);
  assert('Voter record confirmed in PostgreSQL', dbCheck.rows.length === 1, `Rows: ${dbCheck.rows.length}`);
  assert('Persisted house_no matches', dbCheck.rows[0]?.house_no === 'Flat 99Z', `House: ${dbCheck.rows[0]?.house_no}`);
  assert('Persisted relative_name matches', dbCheck.rows[0]?.relative_name === 'Dharmendra Singh', `Relative: ${dbCheck.rows[0]?.relative_name}`);
  assert('Persisted relation_type matches', dbCheck.rows[0]?.relation_type === 'Father', `Relation: ${dbCheck.rows[0]?.relation_type}`);

  // Clean up test voter record to keep live database pristine
  await pool.query('DELETE FROM voters WHERE epic_no = $1', [commitTestEpic]);
  console.log('  🛡️ Test record cleanly deleted from PostgreSQL.');
  await pool.end();

  console.log(`\n=== API TEST SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

runDryRunEndpointTests().catch(err => {
  console.error('API test run failed:', err);
  process.exit(1);
});
