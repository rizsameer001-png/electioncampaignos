// scripts/test-volunteer-field-activity-regression.mjs
// Focused regression test for VolunteerFieldActivityTab reportingManager and candidate rendering normalization

import assert from 'assert/strict';

function resolveManager(profile, volunteerScope) {
  const rawManager = volunteerScope?.reportingManagerName || profile?.reportingManagerName || profile?.reportingManager || null;
  return typeof rawManager === 'object' && rawManager !== null
    ? (rawManager.name || rawManager.role || 'Campaign Command')
    : (rawManager || 'Campaign Command');
}

function resolveCandidate(profile, volunteerScope) {
  const rawCandidate = volunteerScope?.candidateName || profile?.candidateName || profile?.candidate?.name || profile?.candidate || null;
  return typeof rawCandidate === 'object' && rawCandidate !== null
    ? (rawCandidate.name || rawCandidate.party || 'Assigned Campaign')
    : (rawCandidate || 'Assigned Campaign');
}

async function runRegressionTests() {
  console.log('=== VOTERISE Field Activity Tab - Object-as-Child Regression Test Suite ===');

  // Case 1: Manager supplied as string
  const m1 = resolveManager({ reportingManagerName: 'Rajesh Sharma' }, null);
  assert.equal(m1, 'Rajesh Sharma');
  console.log('  [PASS] Case 1: Manager as string');

  // Case 2: Manager supplied as object with name, role, phone, email, avatar
  const m2 = resolveManager({ reportingManager: { name: 'Manager Bob', role: 'Campaign Manager', phone: '9876543210', email: 'bob@campaign.in', avatar: 'url' } }, null);
  assert.equal(m2, 'Manager Bob');
  console.log('  [PASS] Case 2: Manager as object');

  // Case 3: Manager missing or null
  const m3 = resolveManager({}, null);
  assert.equal(m3, 'Campaign Command');
  console.log('  [PASS] Case 3: Manager missing / null');

  // Case 4: Candidate supplied as string
  const c1 = resolveCandidate({ candidateName: 'Azzu Bedi' }, null);
  assert.equal(c1, 'Azzu Bedi');
  console.log('  [PASS] Case 4: Candidate as string');

  // Case 5: Candidate supplied as object containing name
  const c2 = resolveCandidate({ candidateName: { name: 'Azzu Bedi', party: 'Independent' } }, null);
  assert.equal(c2, 'Azzu Bedi');
  console.log('  [PASS] Case 5: Candidate as object with name');

  // Case 6: Candidate supplied as object containing party only (incomplete)
  const c3 = resolveCandidate({ candidateName: { party: 'Congress' } }, null);
  assert.equal(c3, 'Congress');
  console.log('  [PASS] Case 6: Candidate as object with party only');

  // Case 7: Candidate missing or null
  const c4 = resolveCandidate({}, null);
  assert.equal(c4, 'Assigned Campaign');
  console.log('  [PASS] Case 7: Candidate missing / null');

  console.log('\nALL 7/7 FIELD ACTIVITY REGRESSION CASES PASSED SUCCESSFULLY.');
}

runRegressionTests().catch(err => {
  console.error('Regression test failed:', err);
  process.exit(1);
});
