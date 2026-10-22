const { getCsvTemplate, getXlsxTemplate, exportGeographyCsv, exportGeographyXlsx } = require('../src/server/masterGeographyReconciliationService');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function runTests() {
  console.log('=== VERIFYING TEMPLATES AND EXPORT RECONCILIATION ===');
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${msg}`);
      failed++;
    }
  }

  try {
    // 1. Template Tests
    const XLSX = require('xlsx');
    const wardCsv = getCsvTemplate('wards');
    const firstLine = wardCsv.split('\n')[0];
    assert(firstLine.includes('ward_name'), 'Ward CSV template header includes ward_name');
    assert(!firstLine.includes(',name,'), 'Ward CSV template header does not have standalone name');

    const boothCsv = getCsvTemplate('booths');
    assert(boothCsv.includes('booth_number') && boothCsv.includes('blo_name'), 'Booth CSV template has canonical headers');

    const voterCsv = getCsvTemplate('voters');
    assert(voterCsv.includes('epic_no') && voterCsv.includes('house_no'), 'Voter CSV template has canonical headers');

    const wardXlsx = getXlsxTemplate('wards');
    const wbWard = XLSX.read(wardXlsx);
    const wsWard = wbWard.Sheets[wbWard.SheetNames[0]];
    const wardXlsxRows = XLSX.utils.sheet_to_json(wsWard, { header: 1 });
    const wardXlsxHeaders = wardXlsxRows[0] || [];
    assert(Buffer.isBuffer(wardXlsx) && wardXlsx.length > 500, 'Ward XLSX template generated buffer');
    assert(wardXlsxHeaders.includes('ward_name'), 'Ward XLSX template headers include ward_name exactly');
    assert(!wardXlsxHeaders.includes('name'), 'Ward XLSX template headers do not use standalone name');

    const boothXlsx = getXlsxTemplate('booths');
    assert(Buffer.isBuffer(boothXlsx) && boothXlsx.length > 500, 'Booth XLSX template generated buffer');

    const voterXlsx = getXlsxTemplate('voters');
    assert(Buffer.isBuffer(voterXlsx) && voterXlsx.length > 500, 'Voter XLSX template generated buffer');

    // 2. Export Tests
    const wardExportCsv = await exportGeographyCsv(pool, 'wards', {});
    assert(typeof wardExportCsv === 'string' && wardExportCsv.split('\n').length >= 1, 'Ward export CSV generated string');

    const boothExportCsv = await exportGeographyCsv(pool, 'booths', {});
    assert(typeof boothExportCsv === 'string' && boothExportCsv.split('\n').length >= 1, 'Booth export CSV generated string');

    const voterExportCsv = await exportGeographyCsv(pool, 'voters', { limit: 10 });
    assert(typeof voterExportCsv === 'string' && voterExportCsv.split('\n').length >= 1, 'Voter export CSV generated string');

    const wardExportXlsx = await exportGeographyXlsx(pool, 'wards', {});
    assert(Buffer.isBuffer(wardExportXlsx) && wardExportXlsx.length > 500, 'Ward export XLSX generated buffer');

    const boothExportXlsx = await exportGeographyXlsx(pool, 'booths', {});
    assert(Buffer.isBuffer(boothExportXlsx) && boothExportXlsx.length > 500, 'Booth export XLSX generated buffer');

    const voterExportXlsx = await exportGeographyXlsx(pool, 'voters', { limit: 10 });
    assert(Buffer.isBuffer(voterExportXlsx) && voterExportXlsx.length > 500, 'Voter export XLSX generated buffer');

    console.log(`\n=== RESULTS: ${passed} PASSED, ${failed} FAILED ===`);
  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    await pool.end();
    if (failed > 0) process.exit(1);
  }
}

runTests();
