// scripts/test-geography-resolver-regression.js
import { fetchAuthoritativeGeographyMapping } from '../src/server/masterGeographyReconciliationService.js';
import { buildGeographyIndex as buildIndexUtil, resolveAndValidateGeography as resolveUtil } from '../src/utils/masterGeographyUtils.js';
import { buildGeographyIndex as buildIndexServer, resolveAndValidateGeography as resolveServer } from '../src/server/masterGeographyReconciliationService.js';
import { getPool } from '../src/server/cadreDesignationMaster.js';
import http from 'http';

function makeApiRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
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

async function runRegressionSuite() {
  console.log('=================================================================');
  console.log('CANONICAL MASTER GEOGRAPHY ↔ IMPORTER SYNCHRONIZATION TEST SUITE');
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

  // -------------------------------------------------------------------------
  // TEST 1: Delhi -> South East Delhi -> South Delhi -> Kalkaji -> Ward 176 -> Booth 28
  // -------------------------------------------------------------------------
  const rec1 = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #176 Chittaranjan Park',
    booth_number: 28,
    booth_code: 'BTH-DL-51-028',
    booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School'
  };
  const res1Util = resolveUtil(rec1, indexUtil, { isBoothImport: true });
  const res1Server = resolveServer(rec1, indexServer, { isBoothImport: true });
  assert(
    'TEST 1: Ward #176 Chittaranjan Park + Booth 28 resolves successfully',
    res1Util.isValid && res1Server.isValid &&
    res1Util.canonical?.ward_id === 31 &&
    res1Util.canonical?.booth_id === 484 &&
    res1Server.canonical?.ward_id === 31 &&
    res1Server.canonical?.booth_id === 484,
    `Util: ${JSON.stringify(res1Util)}, Server: ${JSON.stringify(res1Server)}`
  );

  // -------------------------------------------------------------------------
  // TEST 2: Ward #174 Kalkaji resolves
  // -------------------------------------------------------------------------
  const res2 = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #174 Kalkaji' }, indexUtil);
  assert('TEST 2: Ward #174 Kalkaji resolves to ID 29', res2.isValid && res2.canonical?.ward_id === 29, `Result: ${JSON.stringify(res2)}`);

  // -------------------------------------------------------------------------
  // TEST 3: Ward #175 Govindpuri resolves
  // -------------------------------------------------------------------------
  const res3 = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #175 Govindpuri' }, indexUtil);
  assert('TEST 3: Ward #175 Govindpuri resolves to ID 30', res3.isValid && res3.canonical?.ward_id === 30, `Result: ${JSON.stringify(res3)}`);

  // -------------------------------------------------------------------------
  // TEST 4: Ward #177 Alaknanda resolves
  // -------------------------------------------------------------------------
  const res4 = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #177 Alaknanda' }, indexUtil);
  assert('TEST 4: Ward #177 Alaknanda resolves to ID 32', res4.isValid && res4.canonical?.ward_id === 32, `Result: ${JSON.stringify(res4)}`);

  // -------------------------------------------------------------------------
  // TEST 5: Ward #178 Giri Nagar resolves
  // -------------------------------------------------------------------------
  const res5 = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #178 Giri Nagar' }, indexUtil);
  assert('TEST 5: Ward #178 Giri Nagar resolves to ID 33', res5.isValid && res5.canonical?.ward_id === 33, `Result: ${JSON.stringify(res5)}`);

  // -------------------------------------------------------------------------
  // TEST 6: Ward #179 Nehru Place & Extension resolves
  // -------------------------------------------------------------------------
  const res6 = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #179 Nehru Place & Extension' }, indexUtil);
  assert('TEST 6: Ward #179 Nehru Place & Extension resolves to ID 34', res6.isValid && res6.canonical?.ward_id === 34, `Result: ${JSON.stringify(res6)}`);

  // -------------------------------------------------------------------------
  // TEST 7: Booth template row for Booth 28 resolves to SAME canonical IDs as Voter row
  // -------------------------------------------------------------------------
  const boothRow = {
    booth_number: 28,
    booth_code: 'BTH-DL-51-028',
    booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School',
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #176 Chittaranjan Park'
  };
  const resBooth = resolveUtil(boothRow, indexUtil, { isBoothImport: true });
  assert(
    'TEST 7: Booth template row resolves to identical canonical IDs (2, 141, 6, 1080, 31, 484)',
    resBooth.isValid &&
    resBooth.canonical?.state_id === res1Util.canonical?.state_id &&
    resBooth.canonical?.district_id === res1Util.canonical?.district_id &&
    resBooth.canonical?.pc_id === res1Util.canonical?.pc_id &&
    resBooth.canonical?.ac_id === res1Util.canonical?.ac_id &&
    resBooth.canonical?.ward_id === res1Util.canonical?.ward_id &&
    resBooth.canonical?.booth_id === res1Util.canonical?.booth_id,
    `Booth result: ${JSON.stringify(resBooth.canonical)}, Voter result: ${JSON.stringify(res1Util.canonical)}`
  );

  // -------------------------------------------------------------------------
  // TEST 8: Volunteer Ward #178 Giri Nagar + Booth 55 resolves identically
  // -------------------------------------------------------------------------
  const volRow = {
    name: 'Suresh Raina',
    phone: '+91 98112 77889',
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #178 Giri Nagar',
    booth_number: 55,
    booth_name: 'Booth #55 - Govt Sarvodaya Vidyalaya Giri Nagar'
  };
  const resVol = resolveUtil(volRow, indexUtil);
  assert(
    'TEST 8: Volunteer Ward 178 + Booth 55 resolves identically (Ward 33, Booth 485)',
    resVol.isValid && resVol.canonical?.ward_id === 33 && resVol.canonical?.booth_id === 485,
    `Volunteer result: ${JSON.stringify(resVol)}`
  );

  // -------------------------------------------------------------------------
  // TEST 9: Wrong Ward -> AC relationship is rejected
  // -------------------------------------------------------------------------
  const badWardRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #01 Hazratganj'
  };
  const resBadWard = resolveUtil(badWardRec, indexUtil);
  assert(
    'TEST 9: Wrong Ward -> AC mismatch is rejected',
    !resBadWard.isValid && resBadWard.error?.includes('mismatch'),
    `Result: ${JSON.stringify(resBadWard)}`
  );

  // -------------------------------------------------------------------------
  // TEST 10: Unknown Ward is rejected
  // -------------------------------------------------------------------------
  const unknownWardRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Nonexistent Imaginary Ward'
  };
  const resUnknownWard = resolveUtil(unknownWardRec, indexUtil);
  assert(
    'TEST 10: Unknown Ward is rejected',
    !resUnknownWard.isValid && resUnknownWard.error?.includes('Unknown Ward'),
    `Result: ${JSON.stringify(resUnknownWard)}`
  );

  // -------------------------------------------------------------------------
  // TEST 11: Wrong District -> PC relationship is rejected
  // -------------------------------------------------------------------------
  const badPcRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'East Delhi', // District 136 is not mapped to South Delhi PC 6
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji'
  };
  const resBadPc = resolveUtil(badPcRec, indexUtil);
  assert(
    'TEST 11: Wrong District -> PC mismatch is rejected',
    !resBadPc.isValid && resBadPc.error?.includes('mismatch'),
    `Result: ${JSON.stringify(resBadPc)}`
  );

  // -------------------------------------------------------------------------
  // TEST 12: South East Delhi does NOT resolve to East Delhi
  // -------------------------------------------------------------------------
  const resSED = resolveUtil({ state_name: 'Delhi (NCT)', district_name: 'South East Delhi' }, indexUtil);
  assert(
    'TEST 12: South East Delhi resolves strictly to District 141 and NOT District 136',
    resSED.canonical?.district_id === 141 && resSED.canonical?.district_name === 'South East Delhi',
    `Result: ${JSON.stringify(resSED)}`
  );

  // -------------------------------------------------------------------------
  // TEST 13: Full 9-row Kalkaji Voter Dataset with Wards and Booths
  // -------------------------------------------------------------------------
  const sample9VotersWithWards = [
    { epic_No: 'DL/01/051/001001', name: 'Aarav Sharma', age: 29, gender: 'Male', phone: '+91 98111 22331', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #176 Chittaranjan Park', booth_number: 28, booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School' },
    { epic_No: 'DL/01/051/001002', name: 'Priya Mehra', age: 34, gender: 'Female', phone: '+91 98111 22332', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #176 Chittaranjan Park', booth_number: 28, booth_name: 'Booth #28 - Raisina Bengali Senior Secondary School' },
    { epic_No: 'DL/01/051/001003', name: 'Vikram Malhotra', age: 45, gender: 'Male', phone: '+91 98111 22333', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #174 Kalkaji' },
    { epic_No: 'DL/01/051/001004', name: 'Ananya Gupta', age: 22, gender: 'Female', phone: '+91 98111 22334', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #175 Govindpuri' },
    { epic_No: 'DL/01/051/001005', name: 'Rajesh Khanna', age: 58, gender: 'Male', phone: '+91 98111 22335', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #177 Alaknanda' },
    { epic_No: 'DL/01/051/001006', name: 'Sunita Devi', age: 52, gender: 'Female', phone: '+91 98111 22336', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #178 Giri Nagar', booth_number: 55, booth_name: 'Booth #55 - Govt Sarvodaya Vidyalaya Giri Nagar' },
    { epic_No: 'DL/01/051/001007', name: 'Karan Singh', age: 31, gender: 'Male', phone: '+91 98111 22337', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #179 Nehru Place & Extension' },
    { epic_No: 'DL/01/051/001008', name: 'Pooja Verma', age: 27, gender: 'Female', phone: '+91 98111 22338', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #176 Chittaranjan Park', booth_number: 28 },
    { epic_No: 'DL/01/051/001009', name: 'Manish Kumar', age: 40, gender: 'Male', phone: '+91 98111 22339', state_name: 'Delhi (NCT)', district_name: 'South East Delhi', pc_name: 'South Delhi', ac_name: 'Kalkaji', ward_name: 'Ward #178 Giri Nagar', booth_number: 55 }
  ];

  const results9 = sample9VotersWithWards.map(r => resolveUtil(r, indexUtil));
  const valid9 = results9.filter(r => r.isValid).length;
  const invalid9 = results9.filter(r => !r.isValid && !r.isAmbiguous).length;
  const ambiguous9 = results9.filter(r => r.isAmbiguous).length;
  assert(
    'TEST 13: 9-row Kalkaji Voter CSV: 9 parsed, 9 valid, 0 invalid, 0 ambiguous',
    valid9 === 9 && invalid9 === 0 && ambiguous9 === 0,
    `Valid: ${valid9}, Invalid: ${invalid9}, Ambiguous: ${ambiguous9}`
  );

  // -------------------------------------------------------------------------
  // TEST 14: Mapping API returns pure PostgreSQL dataset without static fallback
  // -------------------------------------------------------------------------
  const mapApiRes = await makeApiRequest('/api/electoral/master-reconciliation/mapping', 'GET');
  assert(
    'TEST 14: Mapping API returns full live PostgreSQL geography mapping (states, districts, pcs, acs, wards, booths)',
    mapApiRes.status === 200 &&
    mapApiRes.body?.states?.length > 0 &&
    mapApiRes.body?.districts?.length > 0 &&
    mapApiRes.body?.pcs?.length > 0 &&
    mapApiRes.body?.acs?.length > 0 &&
    mapApiRes.body?.wards?.length >= 20 &&
    mapApiRes.body?.booths?.length >= 20,
    `Wards: ${mapApiRes.body?.wards?.length}, Booths: ${mapApiRes.body?.booths?.length}`
  );
  
  // -------------------------------------------------------------------------
  // TEST 15: New Ward resolves correctly even if not in Master Geography
  // -------------------------------------------------------------------------
  const newWardRec = {
    state_name: 'Delhi (NCT)',
    district_name: 'South East Delhi',
    pc_name: 'South Delhi',
    ac_name: 'Kalkaji',
    ward_name: 'Ward #999 New Ward',
    ward_number: 999
  };
  const resNewWard = resolveUtil(newWardRec, indexUtil, { isWardImport: true });
  assert(
    'TEST 15: New Ward resolves successfully when AC exists',
    resNewWard.isValid && resNewWard.canonical?.ward_name === 'Ward #999 New Ward',
    `Result: ${JSON.stringify(resNewWard)}`
  );

  console.log(`\n=================================================================`);
  console.log(`SUMMARY: ${passed} PASSED / ${failed} FAILED`);
  console.log(`=================================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runRegressionSuite().then(() => process.exit(0)).catch(e => {
  console.error('Test suite error:', e);
  process.exit(1);
});
