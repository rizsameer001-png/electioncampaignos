// test-cascade-api.js
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000/api/electoral';

async function runTests() {
  console.log('=== STARTING CASCADE API RUNTIME VERIFICATION ===\n');

  // Step 1: Select State
  console.log('--- Step 1: State Selection ---');
  const statesRes = await fetch(`${BASE_URL}/states`);
  const statesJson = await statesRes.json();
  const states = statesJson.data || [];
  console.log(`Total States in DB: ${states.length}`);
  
  const upState = states.find(s => s.name === 'Uttar Pradesh' || s.state_code === 'UP') || states[0];
  console.log(`Selected State: ${upState.name} (ID: ${upState.id}, Code: ${upState.state_code})`);

  // Request Districts for Selected State
  const req1 = `${BASE_URL}/districts?stateId=${upState.id}`;
  console.log(`API Request: GET ${req1}`);
  const distRes = await fetch(req1);
  const distJson = await distRes.json();
  const districts = distJson.data || [];
  console.log(`Returned Count: ${districts.length}`);

  // Global total districts for comparison
  const allDistRes = await fetch(`${BASE_URL}/districts`);
  const allDistJson = await allDistRes.json();
  const totalGlobalDistricts = (allDistJson.data || []).length;
  console.log(`Global All-India Districts Count: ${totalGlobalDistricts}`);
  console.log(`Scoped count (${districts.length}) < Global count (${totalGlobalDistricts}): ${districts.length < totalGlobalDistricts ? 'PASSED ✓' : 'FAILED'}`);

  // Verify all returned districts belong to selected state
  const invalidDistricts = districts.filter(d => String(d.state_id) !== String(upState.id));
  console.log(`All returned districts belong to State ${upState.id}: ${invalidDistricts.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  if (districts.length > 0) {
    console.log(`First Valid Record: ${districts[0].name} (ID: ${districts[0].id}, State ID: ${districts[0].state_id})`);
    console.log(`Last Valid Record: ${districts[districts.length - 1].name} (ID: ${districts[districts.length - 1].id}, State ID: ${districts[districts.length - 1].state_id})\n`);
  }

  // Step 2: Select District
  console.log('--- Step 2: District Selection ---');
  const varanasiDist = districts.find(d => d.name.toLowerCase().includes('varanasi')) || districts[0];
  console.log(`Selected District: ${varanasiDist.name} (ID: ${varanasiDist.id}, State ID: ${varanasiDist.state_id})`);

  const req2 = `${BASE_URL}/pcs?stateId=${upState.id}&districtId=${varanasiDist.id}`;
  console.log(`API Request: GET ${req2}`);
  const pcsRes = await fetch(req2);
  const pcsJson = await pcsRes.json();
  const pcs = pcsJson.data || [];
  console.log(`Returned Count: ${pcs.length}`);

  const allPcsRes = await fetch(`${BASE_URL}/pcs`);
  const totalGlobalPcs = ((await allPcsRes.json()).data || []).length;
  console.log(`Global All-India PCs Count: ${totalGlobalPcs}`);
  console.log(`Scoped count (${pcs.length}) < Global count (${totalGlobalPcs}): ${pcs.length < totalGlobalPcs ? 'PASSED ✓' : 'FAILED'}`);

  const invalidPcs = pcs.filter(p => String(p.state_id) !== String(upState.id));
  console.log(`All returned PCs belong to State ${upState.id}: ${invalidPcs.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  if (pcs.length > 0) {
    console.log(`First Valid Record: ${pcs[0].name} (ID: ${pcs[0].id}, PC #: ${pcs[0].pc_number || pcs[0].pcNumber})`);
    console.log(`Last Valid Record: ${pcs[pcs.length - 1].name} (ID: ${pcs[pcs.length - 1].id}, PC #: ${pcs[pcs.length - 1].pc_number || pcs[pcs.length - 1].pcNumber})\n`);
  }

  // Step 3: Select PC
  console.log('--- Step 3: PC Selection ---');
  const varanasiPc = pcs[0];
  console.log(`Selected PC: ${varanasiPc.name} (ID: ${varanasiPc.id}, State ID: ${varanasiPc.state_id})`);

  const req3 = `${BASE_URL}/acs?stateId=${upState.id}&districtId=${varanasiDist.id}&pcId=${varanasiPc.id}`;
  console.log(`API Request: GET ${req3}`);
  const acsRes = await fetch(req3);
  const acsJson = await acsRes.json();
  const acs = acsJson.data || [];
  console.log(`Returned Count: ${acs.length}`);

  const allAcsRes = await fetch(`${BASE_URL}/acs`);
  const totalGlobalAcs = ((await allAcsRes.json()).data || []).length;
  console.log(`Global All-India ACs Count: ${totalGlobalAcs}`);
  console.log(`Scoped count (${acs.length}) < Global count (${totalGlobalAcs}): ${acs.length < totalGlobalAcs ? 'PASSED ✓' : 'FAILED'}`);

  const invalidAcs = acs.filter(a => String(a.state_id) !== String(upState.id) || (a.district_id && String(a.district_id) !== String(varanasiDist.id)) || (a.pc_id && String(a.pc_id) !== String(varanasiPc.id)));
  console.log(`All returned ACs belong to hierarchy (State ${upState.id}, Dist ${varanasiDist.id}, PC ${varanasiPc.id}): ${invalidAcs.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  if (acs.length > 0) {
    console.log(`First Valid Record: ${acs[0].name} (ID: ${acs[0].id}, AC #: ${acs[0].ac_number || acs[0].acNumber})`);
    console.log(`Last Valid Record: ${acs[acs.length - 1].name} (ID: ${acs[acs.length - 1].id}, AC #: ${acs[acs.length - 1].ac_number || acs[acs.length - 1].acNumber})\n`);
  }

  // Step 4: Select AC
  console.log('--- Step 4: AC Selection ---');
  const selectedAc = acs[0];
  console.log(`Selected AC: ${selectedAc.name} (ID: ${selectedAc.id}, AC #: ${selectedAc.ac_number})`);

  const req4 = `${BASE_URL}/wards?acId=${selectedAc.id}`;
  console.log(`API Request: GET ${req4}`);
  const wardsRes = await fetch(req4);
  const wardsJson = await wardsRes.json();
  const wards = wardsJson.data || [];
  console.log(`Returned Count: ${wards.length}`);

  const invalidWards = wards.filter(w => String(w.ac_id) !== String(selectedAc.id));
  console.log(`All returned Wards belong to AC ${selectedAc.id}: ${invalidWards.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  if (wards.length > 0) {
    console.log(`First Valid Record: ${wards[0].name} (ID: ${wards[0].id}, AC ID: ${wards[0].ac_id})`);
    console.log(`Last Valid Record: ${wards[wards.length - 1].name} (ID: ${wards[wards.length - 1].id}, AC ID: ${wards[wards.length - 1].ac_id})\n`);
  } else {
    console.log(`(No wards in DB for AC ${selectedAc.id})\n`);
  }

  // Step 5: Select Ward / Booth
  console.log('--- Step 5: Booth Selection ---');
  const selectedWard = wards.length > 0 ? wards[0] : null;
  const boothReqUrl = selectedWard ? `${BASE_URL}/booths?wardId=${selectedWard.id}` : `${BASE_URL}/booths?acId=${selectedAc.id}`;
  console.log(`API Request: GET ${boothReqUrl}`);
  const boothsRes = await fetch(boothReqUrl);
  const boothsJson = await boothsRes.json();
  const booths = boothsJson.data || [];
  console.log(`Returned Count: ${booths.length}`);

  if (selectedWard) {
    const invalidBooths = booths.filter(b => String(b.ward_id) !== String(selectedWard.id));
    console.log(`All returned Booths belong to Ward ${selectedWard.id}: ${invalidBooths.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  } else {
    const invalidBooths = booths.filter(b => String(b.ac_id) !== String(selectedAc.id));
    console.log(`All returned Booths belong to AC ${selectedAc.id}: ${invalidBooths.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);
  }

  if (booths.length > 0) {
    console.log(`First Valid Record: ${booths[0].name} (ID: ${booths[0].id}, Booth #: ${booths[0].booth_number})`);
    console.log(`Last Valid Record: ${booths[booths.length - 1].name} (ID: ${booths[booths.length - 1].id}, Booth #: ${booths[booths.length - 1].booth_number})\n`);
  } else {
    console.log(`(No booths in DB for selected scope)\n`);
  }

  // Step 6: Regression & Search Containment Tests
  console.log('--- Step 6: Regression & Search Isolation Test ---');
  
  // Test 6a: Search for Lucknow inside Varanasi PC filter -> must NOT show Lucknow PCs
  const regReq1 = `${BASE_URL}/pcs?stateId=${upState.id}&districtId=${varanasiDist.id}&q=Lucknow`;
  console.log(`Regression Test 1: GET ${regReq1}`);
  const reg1Res = await fetch(regReq1);
  const reg1Pcs = (await reg1Res.json()).data || [];
  console.log(`Returned Lucknow PCs inside Varanasi District scope: ${reg1Pcs.length}`);
  console.log(`Search restricted to parent scope: ${reg1Pcs.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);

  // Test 6b: Search for Lucknow AC inside Varanasi PC scope -> must NOT show Lucknow ACs
  const regReq2 = `${BASE_URL}/acs?stateId=${upState.id}&districtId=${varanasiDist.id}&pcId=${varanasiPc.id}&q=Lucknow`;
  console.log(`Regression Test 2: GET ${regReq2}`);
  const reg2Res = await fetch(regReq2);
  const reg2Acs = (await reg2Res.json()).data || [];
  console.log(`Returned Lucknow ACs inside Varanasi PC scope: ${reg2Acs.length}`);
  console.log(`Search restricted to parent scope: ${reg2Acs.length === 0 ? 'PASSED ✓' : 'FAILED ✗'}`);

  console.log('\n=== CASCADE API RUNTIME VERIFICATION COMPLETE ===');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
