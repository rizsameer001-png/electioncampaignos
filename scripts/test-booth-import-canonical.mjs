// scripts/test-booth-import-canonical.mjs
import { getCsvTemplate, getXlsxTemplate, fetchAuthoritativeGeographyMapping, buildGeographyIndex, resolveAndValidateGeography } from '../src/server/masterGeographyReconciliationService.js';
import { validateConstituencyDataset } from '../src/services/dataValidationService.js';
import { getPool } from '../src/server/cadreDesignationMaster.js';
import http from 'http';
import XLSX from 'xlsx';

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

async function runBoothCanonicalTestSuite() {
  console.log('=================================================================');
  console.log('CANONICAL POLLING BOOTHS & STATIONS IMPORT REGRESSION TEST');
  console.log('=================================================================\n');

  const pool = getPool();
  const mapping = await fetchAuthoritativeGeographyMapping(pool);
  const geoIndex = buildGeographyIndex(mapping);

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

  // 1. Template Column Count & Schema Verification (Exactly 18 columns, includes pc_name & booth_code, excludes id & created_at)
  console.log('\n--- 1. Template Column Count & Schema Verification ---');
  const csvTemplateText = getCsvTemplate('booths');
  const csvHeaders = csvTemplateText.split('\n')[0].split(',');

  assert(
    'Booth CSV template contains exactly 18 columns',
    csvHeaders.length === 18,
    `Found ${csvHeaders.length} columns: ${csvHeaders.join(', ')}`
  );
  assert(
    'Booth CSV template includes booth_code',
    csvHeaders.includes('booth_code'),
    `Headers: ${csvHeaders.join(', ')}`
  );
  assert(
    'Booth CSV template includes pc_name',
    csvHeaders.includes('pc_name'),
    `Headers: ${csvHeaders.join(', ')}`
  );
  assert(
    'Booth template excludes system-generated id and created_at',
    !csvHeaders.includes('id') && !csvHeaders.includes('created_at'),
    `Headers: ${csvHeaders.join(', ')}`
  );

  const xlsxBuffer = getXlsxTemplate('booths');
  const wb = XLSX.read(xlsxBuffer, { type: 'buffer' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const xlsxJson = XLSX.utils.sheet_to_json(ws, { header: 1 });
  const xlsxHeaders = xlsxJson[0] || [];

  assert(
    'Booth XLSX template contains exactly 18 columns',
    xlsxHeaders.length === 18,
    `Found ${xlsxHeaders.length} columns: ${xlsxHeaders.join(', ')}`
  );

  // 2. DataValidationService - booth_code required and alias mapping
  console.log('\n--- 2. DataValidationService Validation & booth_code Alias Mapping ---');
  const validBoothRows = [
    {
      booth_number: 101,
      booth_code: 'BTH-388-101',
      booth_name: 'Primary School Sigra Room 1',
      state_name: 'Uttar Pradesh',
      district_name: 'Varanasi',
      pc_name: 'Varanasi',
      ac_name: 'Varanasi North',
      total_voters: 1100
    }
  ];
  const valResult = validateConstituencyDataset(validBoothRows, { entityType: 'booths' });
  assert(
    'DataValidationService: valid booth row passes validation with booth_code',
    valResult.validRows === 1 && valResult.errorCount === 0,
    JSON.stringify(valResult)
  );

  // Test alias mapping (e.g. 'Station Code', 'code')
  const aliasBoothRows = [
    {
      booth_number: 102,
      'Station Code': 'BTH-388-102',
      'Polling Station Name': 'Primary School Sigra Room 2',
      state_name: 'Uttar Pradesh',
      district_name: 'Varanasi',
      pc_name: 'Varanasi',
      ac_name: 'Varanasi North',
      total_voters: 1050
    }
  ];
  const valAliasResult = validateConstituencyDataset(aliasBoothRows, { entityType: 'booths' });
  assert(
    'DataValidationService: alias "Station Code" correctly maps to booth_code',
    valAliasResult.validRows === 1 && valAliasResult.validatedRecords[0]?.booth_code === 'BTH-388-102',
    JSON.stringify(valAliasResult)
  );

  // Missing booth_code -> Error
  const missingCodeRows = [
    {
      booth_number: 103,
      booth_name: 'Sigra School Room 3',
      state_name: 'Uttar Pradesh',
      district_name: 'Varanasi',
      pc_name: 'Varanasi',
      ac_name: 'Varanasi North'
    }
  ];
  const valMissing = validateConstituencyDataset(missingCodeRows, { entityType: 'booths' });
  assert(
    'DataValidationService: missing booth_code triggers validation error',
    valMissing.errorCount === 1 && valMissing.allErrors.some(e => e.field === 'booth_code'),
    JSON.stringify(valMissing.allErrors)
  );

  // 3. Geography Resolution & pc_name Validation
  console.log('\n--- 3. Geography Resolution & pc_name Validation ---');
  const boothGeoRow = {
    state_name: 'Uttar Pradesh',
    district_name: 'Varanasi',
    pc_name: 'Varanasi',
    ac_name: 'Varanasi North',
    booth_code: 'BTH-388-500',
    booth_number: 500,
    booth_name: 'Test Booth 500'
  };

  const geoRes = resolveAndValidateGeography(boothGeoRow, geoIndex, { isBoothImport: true });
  assert(
    'Geography Resolver: Booth row with pc_name resolves successfully',
    geoRes.isValid === true && geoRes.canonical?.ac_id !== null && geoRes.canonical?.pc_name === 'Varanasi',
    JSON.stringify(geoRes)
  );

  // 4. API Endpoint Dry-Run & Commit Verification
  console.log('\n--- 4. API Endpoint Dry-Run & Commit Verification ---');
  const testBoothCode = 'BTH-REGRESSION-BOOTH-01';
  await pool.query("DELETE FROM electoral_booths WHERE booth_code = $1", [testBoothCode]);

  const dryRunPayload = {
    entityType: 'booths',
    dryRun: true,
    records: [
      {
        booth_number: 777,
        booth_code: testBoothCode,
        booth_name: 'Regression Test Booth',
        building_name: 'Test Complex',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi',
        ac_name: 'Varanasi North',
        total_voters: 900
      }
    ]
  };

  const dryRunRes = await makeApiRequest('/api/electoral/imports/bulk', 'POST', dryRunPayload);
  assert(
    'API Dry Run: Returns HTTP 200 with dryRun: true and 0 committed',
    dryRunRes.status === 200 && dryRunRes.body?.dryRun === true && dryRunRes.body?.totalCommitted === 0,
    JSON.stringify(dryRunRes.body)
  );

  // Verify in PostgreSQL that test booth was NOT written during dry run
  const dryCheck = await pool.query("SELECT * FROM electoral_booths WHERE booth_code = $1", [testBoothCode]);
  assert(
    'Database Isolation: Dry run did NOT insert record into PostgreSQL electoral_booths',
    dryCheck.rows.length === 0,
    `Found ${dryCheck.rows.length} records`
  );

  // Actual Commit Test
  const commitPayload = {
    entityType: 'booths',
    dryRun: false,
    records: [
      {
        booth_number: 777,
        booth_code: testBoothCode,
        booth_name: 'Regression Test Booth Committed',
        building_name: 'Test Complex',
        state_name: 'Uttar Pradesh',
        district_name: 'Varanasi',
        pc_name: 'Varanasi',
        ac_name: 'Varanasi North',
        total_voters: 950
      }
    ]
  };

  const commitRes = await makeApiRequest('/api/electoral/imports/bulk', 'POST', commitPayload);
  assert(
    'API Commit: Returns HTTP 200 with success: true and committedCount: 1',
    commitRes.status === 200 && commitRes.body?.success === true && commitRes.body?.committedCount === 1,
    JSON.stringify(commitRes.body)
  );

  // Verify record persisted in PostgreSQL and ID / created_at were generated by DB
  const dbCheck = await pool.query("SELECT * FROM electoral_booths WHERE booth_code = $1", [testBoothCode]);
  assert(
    'PostgreSQL Verification: Record persisted in electoral_booths',
    dbCheck.rows.length === 1,
    `Found ${dbCheck.rows.length} records`
  );

  if (dbCheck.rows.length === 1) {
    const row = dbCheck.rows[0];
    assert(
      'PostgreSQL System-Managed Fields: ID and created_at generated successfully',
      row.id !== null && row.created_at !== null,
      `id: ${row.id}, created_at: ${row.created_at}`
    );
  }

  // Cleanup
  await pool.query("DELETE FROM electoral_booths WHERE booth_code = $1", [testBoothCode]);
  console.log(`[CLEANUP] Deleted temporary test booth '${testBoothCode}'`);

  console.log('\n=================================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runBoothCanonicalTestSuite().catch(err => {
  console.error('Test suite uncaught error:', err);
  process.exit(1);
});
