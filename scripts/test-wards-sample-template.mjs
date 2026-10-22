/**
 * Targeted regression test for Municipal Wards & Zones Sample Template (Sample_WARDS_Template)
 * and legacy name import support.
 */
import { getCsvTemplate, getXlsxTemplate } from '../src/server/masterGeographyReconciliationService.js';
import { validateConstituencyDataset } from '../src/services/dataValidationService.js';
import XLSX from 'xlsx';

async function runTest() {
  console.log('=== TARGETED TEST: MUNICIPAL WARDS & ZONES SAMPLE TEMPLATE ===');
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

  // 1. Test CSV Template Header
  const csvTemplate = getCsvTemplate('wards');
  const firstLine = csvTemplate.split('\n')[0];
  console.log('Generated CSV Header:', firstLine);
  assert(firstLine.includes('ward_name'), 'CSV header includes ward_name');
  assert(!firstLine.includes(',name,'), 'CSV header does not have standalone name');

  // 2. Test XLSX Template Header
  const xlsxBuffer = getXlsxTemplate('wards');
  const wb = XLSX.read(xlsxBuffer);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
  const headers = rows[0] || [];
  console.log('Generated XLSX Headers:', headers);
  assert(headers.includes('ward_name'), 'XLSX headers include ward_name');
  assert(!headers.includes('name'), 'XLSX headers do not include standalone name');

  // 3. Test Import Validation with ward_name
  const validRecords = [
    { ward_number: 1, ward_name: 'Ward #01 Dashaswamedh', ac_name: 'Varanasi North' }
  ];
  const validationRes1 = validateConstituencyDataset(validRecords, 'wards');
  assert(validationRes1.errorCount === 0 && validationRes1.valid === 1, 'Valid ward_name record passes validation');

  // 4. Test Import Validation with legacy name alias
  const legacyRecords = [
    { ward_number: 2, name: 'Ward #02 Chowk', ac_name: 'Varanasi North' }
  ];
  const validationRes2 = validateConstituencyDataset(legacyRecords, 'wards');
  assert(validationRes2.errorCount === 0 && validationRes2.valid === 1, 'Legacy name record imports successfully as backward-compatible alias');

  console.log(`\n=== WARD SAMPLE TEMPLATE TEST RESULTS: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
