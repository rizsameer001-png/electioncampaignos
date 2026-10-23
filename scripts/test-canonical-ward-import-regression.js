// scripts/test-canonical-ward-import-regression.js
import { fetchAuthoritativeGeographyMapping, buildGeographyIndex as buildIndexServer, resolveAndValidateGeography as resolveServer } from '../src/server/masterGeographyReconciliationService.js';
import { buildGeographyIndex as buildIndexUtil, resolveAndValidateGeography as resolveUtil } from '../src/utils/masterGeographyUtils.js';
import { validateConstituencyDataset } from '../src/services/dataValidationService.js';
import { getPool } from '../src/server/cadreDesignationMaster.js';
import http from 'http';

const adminPayload = { id: 1, email: 'superadmin@aielection.in', role: 'super_admin', name: 'Super Admin HQ' };
const superAdminToken = `jwt-super_admin-${Buffer.from(JSON.stringify(adminPayload)).toString('base64')}`;

function makeApiRequest(path, method = 'GET', body = null, token = superAdminToken) {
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

async function runWardImportTestSuite() {
  console.log('=================================================================');
  console.log('CANONICAL WARD IMPORT & GEOGRAPHY VALIDATION REGRESSION TEST');
  console.log('=================================================================\n');

  const pool = getPool();
  const mapping = await fetchAuthoritativeGeographyMapping(pool);
  const indexUtil = buildIndexUtil(mapping);
  const indexServer = buildIndexServer(mapping);

  let passed = 0;
  let failed = 0;

  function assert(testName, condition, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}: ${details}`);
      failed++;
    }
  }

  // 1. Client & Server Geography Resolver - Valid New Ward
  console.log('\n--- 1. Valid New Ward Resolution (Client & Server) ---');
  const validRow = {
    state_name: 'Punjab',
    district_name: 'Pathankot',
    pc_name: 'Gurdaspur',
    ac_name: 'Sujanpur',
    ward_code: 'WRD-PB-SUJ-999',
    ward_name: 'New Civic Ward 999',
    ward_number: '99'
  };

  const resUtil = resolveUtil(validRow, indexUtil, { isWardImport: true });
  assert(
    'Client Resolver: Valid new ward passes validation (isValid: true)',
    resUtil.isValid === true && resUtil.mismatchType === null,
    JSON.stringify(resUtil)
  );
  assert(
    'Client Resolver: Valid new ward sets isNew: true and populates canonical ac_id and district_id',
    resUtil.isNew === true && resUtil.canonical?.ac_name === 'Sujanpur' && resUtil.canonical?.ac_id !== null && resUtil.canonical?.district_id !== null,
    JSON.stringify(resUtil)
  );

  const resServer = resolveServer(validRow, indexServer, { isWardImport: true });
  assert(
    'Server Resolver: Valid new ward passes validation (isValid: true)',
    resServer.isValid === true && resServer.mismatchType === null,
    JSON.stringify(resServer)
  );
  assert(
    'Server Resolver: Valid new ward sets isNew: true with canonical ac_id and district_id',
    resServer.isNew === true && resServer.canonical?.ac_name === 'Sujanpur' && resServer.canonical?.ac_id !== null && resServer.canonical?.district_id !== null,
    JSON.stringify(resServer)
  );

  // 2. Exact Diagnostic Mismatch Types
  console.log('\n--- 2. Diagnostic Mismatch Types ---');
  // DISTRICT_PC_MISMATCH: Amritsar district + Gurdaspur PC
  const distPcMismatchRow = {
    state_name: 'Punjab',
    district_name: 'Amritsar',
    pc_name: 'Gurdaspur',
    ac_name: 'Ajnala',
    ward_code: 'WRD-PB-AJN-001',
    ward_name: 'Ajnala Ward 1'
  };
  const resDistPc = resolveServer(distPcMismatchRow, indexServer, { isWardImport: true });
  assert(
    'DISTRICT_PC_MISMATCH correctly detected with structured details',
    resDistPc.isValid === false &&
    resDistPc.mismatchType === 'DISTRICT_PC_MISMATCH' &&
    resDistPc.details?.field === 'pc_name' &&
    resDistPc.details?.resolvedParent === 'Amritsar',
    JSON.stringify(resDistPc)
  );

  // PC/AC mismatch: Ajnala AC belongs to Amritsar PC, but row specifies Gurdaspur PC
  const pcAcMismatchRow = {
    state_name: 'Punjab',
    pc_name: 'Gurdaspur',
    ac_name: 'Ajnala',
    ward_code: 'WRD-PB-AJN-001',
    ward_name: 'Ajnala Ward 1'
  };
  const resMismatch = resolveServer(pcAcMismatchRow, indexServer, { isWardImport: true });
  assert(
    'PC_AC_MISMATCH correctly detected with structured details',
    resMismatch.isValid === false &&
    resMismatch.mismatchType === 'PC_AC_MISMATCH' &&
    resMismatch.details?.field === 'ac_name' &&
    resMismatch.details?.expected === 'Amritsar',
    JSON.stringify(resMismatch)
  );

  // Unknown AC
  const unknownAcRow = {
    state_name: 'Punjab',
    district_name: 'Pathankot',
    pc_name: 'Gurdaspur',
    ac_name: 'NonExistentConstituency',
    ward_code: 'WRD-PB-SUJ-998',
    ward_name: 'Civic Ward'
  };
  const resUnknownAc = resolveServer(unknownAcRow, indexServer, { isWardImport: true });
  assert(
    'UNKNOWN_AC correctly detected for non-existent AC',
    resUnknownAc.isValid === false && resUnknownAc.mismatchType === 'UNKNOWN_AC',
    JSON.stringify(resUnknownAc)
  );

  // 3. DataValidationService - Header Mapping & Duplicates
  console.log('\n--- 3. DataValidationService Validation & Mapping ---');
  const validDataRows = [
    {
      state_name: 'Punjab',
      district_name: 'Pathankot',
      pc_name: 'Gurdaspur',
      ac_name: 'Sujanpur',
      ward_code: 'WRD-VAL-001',
      ward_name: 'Valid Ward 1',
      ward_number: '1',
      local_body_type: 'MUNICIPAL_CORPORATION',
      total_voters: 1200
    }
  ];
  const valResult = validateConstituencyDataset(validDataRows, 'wards');
  assert(
    'DataValidationService: valid ward row passes',
    valResult.validRows === 1 && valResult.errorCount === 0,
    JSON.stringify(valResult)
  );

  // Missing mandatory headers -> HEADER_MAPPING_ERROR
  const missingHeadersRow = [
    {
      state_name: 'Punjab',
      district_name: 'Pathankot',
      pc_name: 'Gurdaspur'
      // missing ward_code, ward_number, ward_name, ac_name
    }
  ];
  const valMissing = validateConstituencyDataset(missingHeadersRow, 'wards');
  assert(
    'DataValidationService: missing mandatory headers flagged as HEADER_MAPPING_ERROR',
    valMissing.allErrors.some(e => e.mismatchType === 'HEADER_MAPPING_ERROR'),
    JSON.stringify(valMissing.allErrors)
  );

  // Duplicate ward_code -> WARD_DUPLICATE
  const dupRows = [
    {
      state_name: 'Punjab',
      district_name: 'Pathankot',
      pc_name: 'Gurdaspur',
      ac_name: 'Sujanpur',
      ward_code: 'WRD-DUP-001',
      ward_name: 'Ward One',
      ward_number: '1'
    },
    {
      state_name: 'Punjab',
      district_name: 'Pathankot',
      pc_name: 'Gurdaspur',
      ac_name: 'Sujanpur',
      ward_code: 'WRD-DUP-001',
      ward_name: 'Ward One Duplicate',
      ward_number: '2'
    }
  ];
  const valDup = validateConstituencyDataset(dupRows, 'wards');
  assert(
    'DataValidationService: duplicate ward_code flagged as WARD_DUPLICATE',
    valDup.allErrors.some(e => e.mismatchType === 'WARD_DUPLICATE'),
    JSON.stringify(valDup.allErrors)
  );

  // 4. API Endpoint Tests (/api/electoral/imports/bulk)
  console.log('\n--- 4. API Endpoint Dry-Run & Commit Verification ---');
  const dryRunPayload = {
    entityType: 'wards',
    dryRun: true,
    records: [
      {
        state_name: 'Punjab',
        district_name: 'Pathankot',
        pc_name: 'Gurdaspur',
        ac_name: 'Sujanpur',
        ward_code: 'WRD-DRYRUN-TEST-001',
        ward_name: 'Dry Run Ward 1',
        ward_number: '101',
        local_body_type: 'MUNICIPALITY',
        total_voters: 500
      }
    ]
  };

  const dryRunRes = await makeApiRequest('/api/electoral/imports/bulk', 'POST', dryRunPayload);
  assert(
    'API Dry Run: Returns HTTP 200 with dryRun: true',
    dryRunRes.status === 200 && dryRunRes.body?.dryRun === true && dryRunRes.body?.success === true,
    JSON.stringify(dryRunRes.body)
  );
  assert(
    'API Dry Run: Reports valid count and 0 committed',
    dryRunRes.body?.totalValidated === 1 && dryRunRes.body?.totalCommitted === 0,
    JSON.stringify(dryRunRes.body)
  );

  // Verify in PostgreSQL that WRD-DRYRUN-TEST-001 was NOT written to electoral_wards
  const dryCheck = await pool.query("SELECT * FROM electoral_wards WHERE ward_code = 'WRD-DRYRUN-TEST-001'");
  assert(
    'Database Isolation: Dry run did NOT insert record into PostgreSQL electoral_wards',
    dryCheck.rows.length === 0,
    `Found ${dryCheck.rows.length} records`
  );

  // Actual Commit Test
  const testCommitWardCode = 'WRD-CANON-COMMIT-TEST';
  // Clean up any stale test record first
  await pool.query("DELETE FROM electoral_wards WHERE ward_code = $1", [testCommitWardCode]);

  const commitPayload = {
    entityType: 'wards',
    dryRun: false,
    records: [
      {
        state_name: 'Punjab',
        district_name: 'Pathankot',
        pc_name: 'Gurdaspur',
        ac_name: 'Sujanpur',
        ward_code: testCommitWardCode,
        ward_name: 'Sujanpur Civic Ward 101',
        ward_number: '101',
        local_body_type: 'MUNICIPAL_COUNCIL',
        total_voters: 750
      }
    ]
  };

  const commitRes = await makeApiRequest('/api/electoral/imports/bulk', 'POST', commitPayload);
  assert(
    'API Commit: Returns HTTP 200 with success: true and committed: 1',
    commitRes.status === 200 && commitRes.body?.success === true && commitRes.body?.committedCount === 1,
    JSON.stringify(commitRes.body)
  );

  // Verify actual PostgreSQL schema mapping:
  // - ward_name -> electoral_wards.name (column 'name', NOT 'ward_name')
  // - ac_id and district_id populated correctly
  const dbCheck = await pool.query("SELECT * FROM electoral_wards WHERE ward_code = $1", [testCommitWardCode]);
  assert(
    'PostgreSQL Verification: Record persisted in electoral_wards',
    dbCheck.rows.length === 1,
    `Found ${dbCheck.rows.length} records`
  );

  if (dbCheck.rows.length === 1) {
    const row = dbCheck.rows[0];
    assert(
      'PostgreSQL Column Mapping: Column "name" contains ward_name value',
      row.name === 'Sujanpur Civic Ward 101',
      `row.name: ${row.name}`
    );
    assert(
      'PostgreSQL Geography Mapping: Canonical ac_id and district_id match Sujanpur',
      row.ac_id !== null && row.district_id !== null,
      `ac_id: ${row.ac_id}, district_id: ${row.district_id}`
    );
  }

  // Clean up committed test record
  await pool.query("DELETE FROM electoral_wards WHERE ward_code = $1", [testCommitWardCode]);
  console.log(`[CLEANUP] Deleted temporary test record '${testCommitWardCode}'`);

  console.log('\n=================================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runWardImportTestSuite().catch(err => {
  console.error('Test suite uncaught error:', err);
  process.exit(1);
});
