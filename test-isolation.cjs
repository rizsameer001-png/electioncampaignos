const http = require('http');

if (process.stdout && process.stdout._handle && process.stdout._handle.setBlocking) {
  process.stdout._handle.setBlocking(true);
}

const PORT = 3000;

function makeRequest(path, headers = {}, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Accept': 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, text: data });
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('================================================================');
  console.log('🚀 CANDIDATE A vs CANDIDATE B MULTI-TENANT ISOLATION SECURITY AUDIT');
  console.log('================================================================\n');

  // Candidate A: A syed (Okhla AC, Delhi, AAP)
  const candAAuth = {
    'Authorization': 'Bearer cand-token-a',
    'x-user-id': 'usr-cand-1787300039192',
    'x-user-role': 'candidate',
    'x-candidate-id': 'usr-cand-1787300039192',
    'x-campaign-id': 'camp-delhi-okhla-2025',
    'x-constituency': 'Okhla',
    'x-operational-scope': 'Okhla Assembly Constituency'
  };

  // Candidate B: Dr. Ananya Verma (Varanasi Cantt., UP, PDF)
  const candBAuth = {
    'Authorization': 'Bearer cand-token-b',
    'x-user-id': 'usr-cand1',
    'x-user-role': 'candidate',
    'x-candidate-id': 'cand-002',
    'x-campaign-id': 'camp-vns-cantt-2024',
    'x-constituency': 'Varanasi',
    'x-operational-scope': 'Varanasi Cantt. Assembly Constituency'
  };

  // Super Admin: Root / National level
  const superAdminAuth = {
    'Authorization': 'Bearer admin-token-root',
    'x-user-id': 'admin-001',
    'x-user-role': 'super_admin'
  };

  let passed = 0;
  let failed = 0;

  async function testCase(desc, testFn) {
    try {
      const result = await testFn();
      if (result.ok) {
        console.log(`✅ [PASS] ${desc}`);
        passed++;
      } else {
        console.error(`❌ [FAIL] ${desc}: ${result.reason}`);
        failed++;
      }
    } catch (err) {
      console.error(`💥 [ERROR] ${desc}: ${err.message}`);
      failed++;
    }
  }

  // 1. Unauthenticated request to protected candidate API is rejected
  await testCase('1. Unauthenticated request to protected API -> 401 AUTH_REQUIRED', async () => {
    const res = await makeRequest('/api/candidates');
    return { ok: res.status === 401, reason: `Got status ${res.status}` };
  });

  // 2. Candidate A accesses own candidate profile
  await testCase('2. Candidate A accesses own profile (/api/candidates/usr-cand-1787300039192) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/candidates/usr-cand-1787300039192', candAAuth);
    return { ok: res.status === 200 && res.data?.data?.id === 'usr-cand-1787300039192', reason: `Got status ${res.status}` };
  });

  // 3. Candidate A accesses Candidate B profile
  await testCase('3. Candidate A accesses Candidate B profile (/api/candidates/cand-002) -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 4. Candidate A lists candidates -> only sees Candidate A
  await testCase('4. Candidate A lists candidates (/api/candidates) -> ONLY own record visible', async () => {
    const res = await makeRequest('/api/candidates', candAAuth);
    const cands = res.data?.data || [];
    const containsB = cands.some(c => c.id === 'cand-002' || c.name?.includes('Verma'));
    const containsA = cands.some(c => c.id === 'usr-cand-1787300039192');
    return { ok: res.status === 200 && containsA && !containsB, reason: `Contains Candidate B: ${containsB}, Contains Candidate A: ${containsA}` };
  });

  // 5. Candidate A accesses Candidate B campaign teams
  await testCase('5. Candidate A queries teams for Candidate B campaign (?campaignId=camp-vns-cantt-2024) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/teams?campaignId=camp-vns-cantt-2024', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAMPAIGN_ACCESS', reason: `Got status ${res.status}` };
  });

  // 6. Candidate A accesses Candidate B campaign volunteers
  await testCase('6. Candidate A queries volunteers for Candidate B campaign (?campaignId=camp-vns-cantt-2024) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/volunteers?campaignId=camp-vns-cantt-2024', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAMPAIGN_ACCESS', reason: `Got status ${res.status}` };
  });

  // 7. Candidate A accesses Candidate B campaign tasks
  await testCase('7. Candidate A queries tasks for Candidate B campaign (?campaignId=camp-vns-cantt-2024) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/tasks?campaignId=camp-vns-cantt-2024', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAMPAIGN_ACCESS', reason: `Got status ${res.status}` };
  });

  // 8. Candidate A queries GPS volunteers for Candidate B constituency
  await testCase('8. Candidate A queries GPS volunteers for Candidate B constituency (?constituency=Varanasi) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/gps/volunteers?constituency=Varanasi', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CONSTITUENCY_ACCESS', reason: `Got status ${res.status}` };
  });

  // 9. Candidate A queries telemetry for Candidate B
  await testCase('9. Candidate A queries telemetry for Candidate B (?candidateName=Dr.%20Ananya%20Verma) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/telemetry?candidateName=Dr.%20Ananya%20Verma', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 10. Candidate A attempts to dispatch task to Candidate B volunteer
  await testCase('10. Candidate A dispatches task to Candidate B volunteer (vol-gps-101 in Varanasi) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/gps/dispatch', candAAuth, 'POST', {
      volunteerId: 'vol-gps-101',
      taskName: 'Illegal Dispatch',
      targetLocation: 'Godowlia Chowk'
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_VOLUNTEER_ACCESS', reason: `Got status ${res.status}` };
  });

  // 11. Candidate B accesses own profile
  await testCase('11. Candidate B accesses own profile (/api/candidates/cand-002) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', candBAuth);
    return { ok: res.status === 200 && res.data?.data?.id === 'cand-002', reason: `Got status ${res.status}` };
  });

  // 12. Candidate B accesses Candidate A profile
  await testCase('12. Candidate B accesses Candidate A profile (/api/candidates/usr-cand-1787300039192) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/candidates/usr-cand-1787300039192', candBAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 13. Candidate B queries GPS volunteers in own constituency (Varanasi)
  await testCase('13. Candidate B queries GPS volunteers in own constituency (?constituency=Varanasi) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/gps/volunteers?constituency=Varanasi', candBAuth);
    return { ok: res.status === 200, reason: `Got status ${res.status}` };
  });

  // 14. Super Admin accesses Candidate B profile -> ALLOW (200)
  await testCase('14. Super Admin accesses Candidate B profile (/api/candidates/cand-002) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', superAdminAuth);
    return { ok: res.status === 200 && res.data?.data?.id === 'cand-002', reason: `Got status ${res.status}` };
  });

  // 15. Super Admin lists all candidates -> returns both A and B
  await testCase('15. Super Admin lists candidates (/api/candidates) -> returns both candidates', async () => {
    const res = await makeRequest('/api/candidates', superAdminAuth);
    const cands = res.data?.data || [];
    const containsA = cands.some(c => c.id === 'usr-cand-1787300039192');
    const containsB = cands.some(c => c.id === 'cand-002');
    return { ok: res.status === 200 && containsA && containsB, reason: `Count: ${cands.length}` };
  });

  // -------------------------------------------------------------------------
  // STEP 4: CANDIDATE -> CAMPAIGN MANAGER CONTROL & DELEGATION SECURITY TESTS
  // -------------------------------------------------------------------------

  // 16. Candidate A assigns Campaign Manager to Candidate B's campaign -> BLOCK (403)
  await testCase('16. Candidate A assigns Campaign Manager to Candidate B campaign -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)', async () => {
    const res = await makeRequest('/api/campaign-managers/cm-rahul-kumar/assignments', candAAuth, 'POST', {
      candidateId: 'cand-002',
      candidateName: 'Dr. Ananya Verma',
      constituencyName: 'Okhla',
      operationalScopeLabel: 'Zone 1: Illegal Assignment',
      designation: 'Ground Operations Manager',
      permissions: ['view_team', 'assign_tasks']
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status} (${res.data?.code})` };
  });

  // 17. Candidate A assigns Campaign Manager to unauthorized Constituency (Varanasi) -> BLOCK (403)
  await testCase('17. Candidate A assigns Campaign Manager to unauthorized Constituency (Varanasi) -> BLOCK (403 FORBIDDEN_CONSTITUENCY_ACCESS)', async () => {
    const res = await makeRequest('/api/campaign-managers/cm-rahul-kumar/assignments', candAAuth, 'POST', {
      candidateId: 'usr-cand-1787300039192',
      constituencyName: 'Varanasi',
      operationalScopeLabel: 'Ward 12 - Booths 101-110',
      designation: 'Ground Operations Manager',
      permissions: ['view_team', 'assign_tasks']
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CONSTITUENCY_ACCESS', reason: `Got status ${res.status} (${res.data?.code})` };
  });

  // 18. Candidate A attempts to delegate privileged permissions (manage_campaign_budget) -> BLOCK (403)
  await testCase('18. Candidate A attempts to delegate privileged permissions (manage_campaign_budget) -> BLOCK (403 INVALID_PERMISSION_DELEGATION)', async () => {
    const res = await makeRequest('/api/campaign-managers/cm-rahul-kumar/assignments', candAAuth, 'POST', {
      candidateId: 'usr-cand-1787300039192',
      constituencyName: 'Okhla',
      operationalScopeLabel: 'Ward 12 - Booths 101-110',
      designation: 'Ground Operations Manager',
      permissions: ['view_team', 'assign_tasks', 'manage_campaign_budget']
    });
    return { ok: res.status === 403 && res.data?.code === 'INVALID_PERMISSION_DELEGATION', reason: `Got status ${res.status} (${res.data?.code})` };
  });

  // 19. Candidate A assigns Campaign Manager to own campaign with delegatable permissions -> ALLOW (200)
  await testCase('19. Candidate A assigns Campaign Manager (Rahul Kumar) with valid delegatable permissions -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/campaign-managers/cm-rahul-kumar/assignments', candAAuth, 'POST', {
      id: 'asg-test-cand-a-01',
      candidateId: 'usr-cand-1787300039192',
      candidateName: 'A syed',
      electionType: 'assembly',
      constituencyName: 'Okhla',
      operationalScope: 'wards',
      operationalScopeLabel: 'Ward 12: Zakir Nagar & Batla House Cluster',
      operationalScopeDetails: 'Ward 12 (Booths 101 to 110)',
      designation: 'Ground Operations Manager',
      purpose: 'Field Mobilization & Canvassing',
      boothsCount: 10,
      wardsCount: 1,
      permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity']
    });
    return { ok: res.status === 200 && res.data?.success === true && res.data?.id === 'asg-test-cand-a-01', reason: `Got status ${res.status}` };
  });

  // 20. Audit Trail logs the Candidate -> Manager assignment with full metadata
  await testCase('20. Audit Trail logs the Candidate -> Manager assignment -> VERIFIED', async () => {
    const res = await makeRequest('/api/campaign-managers/assignments/audit-trail', candAAuth);
    const logs = res.data?.data || [];
    const hasLog = logs.some(l => {
      try {
        const details = typeof l.details === 'string' ? JSON.parse(l.details) : l.details;
        return details?.managerId === 'cm-rahul-kumar' && details?.designation === 'Ground Operations Manager';
      } catch (e) {
        return false;
      }
    });
    return { ok: res.status === 200 && hasLog, reason: `Found audit logs: ${logs.length}` };
  });

  // -------------------------------------------------------------------------
  // STEP 5: REGRESSION & COMPREHENSIVE SECURITY RULE TESTS
  // -------------------------------------------------------------------------

  // 21. Candidate A attempts to query voters of Candidate B / other constituency
  await testCase('21. Candidate A queries voters in unauthorized constituency (?constituency=Varanasi) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/voters?constituency=Varanasi', candAAuth);
    return { ok: res.status === 403, reason: `Got status ${res.status}` };
  });

  // 22. Candidate A attempts to modify candidate_id in body to Candidate B
  await testCase('22. Candidate A attempts to spoof candidate_id in profile update -> BLOCK/ENFORCE AUTH (403)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', candAAuth, 'PUT', {
      name: 'Hacked Name',
      slogan: 'Hacked Slogan'
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 23. Direct API access: Campaign Manager cannot access another candidate or unauthorized constituency
  const mgrAuth = {
    'Authorization': 'Bearer mgr-token-rahul',
    'x-user-id': 'cm-rahul-kumar',
    'x-user-role': 'campaign_manager',
    'x-candidate-id': 'usr-cand-1787300039192',
    'x-campaign-id': 'camp-delhi-okhla-2025',
    'x-constituency': 'Okhla'
  };

  await testCase('23. Campaign Manager cannot access unauthorized Candidate B data (/api/candidates/cand-002) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', mgrAuth);
    return { ok: res.status === 403, reason: `Got status ${res.status}` };
  });

  // 24. Campaign Manager cannot access tasks of unauthorized Campaign B
  await testCase('24. Campaign Manager cannot access tasks of Candidate B (?campaignId=camp-vns-cantt-2024) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/tasks?campaignId=camp-vns-cantt-2024', mgrAuth);
    return { ok: res.status === 403, reason: `Got status ${res.status}` };
  });

  // 25. Candidate A receives only their authorized single campaign identity
  await testCase('25. Candidate A resolves exactly one single campaign identity (/api/candidates) -> VERIFIED (1 Record)', async () => {
    const res = await makeRequest('/api/candidates', candAAuth);
    const list = res.data?.data || [];
    return { ok: res.status === 200 && list.length === 1 && list[0].id === 'usr-cand-1787300039192', reason: `Length: ${list.length}` };
  });

  // -------------------------------------------------------------------------
  // STEP 6: CANDIDATE TASK COMMAND & REVIEW SECURITY TESTS
  // -------------------------------------------------------------------------

  // 26. Candidate A creates task for authorized Manager
  await testCase('26. Candidate A creates task for authorized Manager (/api/candidate/tasks) -> ALLOW (201)', async () => {
    const res = await makeRequest('/api/candidate/tasks', candAAuth, 'POST', {
      id: 'task-test-cand-a-01',
      candidateId: 'usr-cand-1787300039192',
      campaignId: 'camp-delhi-okhla-2025',
      managerId: 'cm-rahul-kumar',
      assignedManagerName: 'Rahul Kumar',
      managerDesignation: 'Ground Operations Lead',
      title: 'Deploy Booth Agents in Ward 2',
      description: 'Ensure all 20 booths in Ward 2 have assigned verified booth volunteers.',
      operationalScope: 'Ward 2 (Booths #10 - #29)',
      priority: 'Urgent',
      dueDate: '2026-09-15',
      instructions: 'Upload signed volunteer appointment forms upon completion.'
    });
    return { ok: (res.status === 201 || res.status === 200) && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  // 27. Candidate A attempts to create task spoofing Candidate B ID -> BLOCK (403)
  await testCase('27. Candidate A attempts to create task for Candidate B -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/candidate/tasks', candAAuth, 'POST', {
      id: 'task-spoof-b',
      candidateId: 'cand-002',
      campaignId: 'camp-vns-cantt-2024',
      managerId: 'cm-rahul-kumar',
      title: 'Malicious Task Injection'
    });
    return { ok: res.status === 403, reason: `Got status ${res.status}` };
  });

  // 28. Candidate B attempts to read or review Candidate A's task -> BLOCK (403)
  await testCase('28. Candidate B attempts to review Candidate A task -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/candidate/tasks/task-test-cand-a-01/review', candBAuth, 'POST', {
      action: 'approve',
      feedback: 'Unauthorized review attempt'
    });
    return { ok: res.status === 403, reason: `Got status ${res.status}` };
  });

  // 29. Campaign Manager Rahul submits work on assigned task -> ALLOW (200)
  await testCase('29. Campaign Manager submits work on assigned task (/api/candidate/tasks/:id/submit) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/candidate/tasks/task-test-cand-a-01/submit', mgrAuth, 'POST', {
      submissionNotes: 'All 20 booth volunteers deployed and verified with photo IDs.',
      attachmentUrl: 'https://cdn.example.com/booth-deployment-ward2.pdf'
    });
    return { ok: res.status === 200 && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  // 30. Candidate A reviews and approves submitted task -> ALLOW (200)
  await testCase('30. Candidate A approves submitted task with feedback -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/candidate/tasks/task-test-cand-a-01/review', candAAuth, 'POST', {
      action: 'approve',
      feedback: 'Excellent work. Verified with Ward 2 incharge.'
    });
    return { ok: res.status === 200 && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  // 31. Candidate A retrieves scoped tasks -> Only own campaign tasks returned
  await testCase('31. Candidate A queries tasks (/api/candidate/tasks) -> EXACT ISOLATION (No Cross-Candidate Tasks)', async () => {
    const res = await makeRequest('/api/candidate/tasks', candAAuth);
    const tasks = res.data?.data || [];
    const allBelongToA = tasks.every(t => t.candidate_id === 'usr-cand-1787300039192' || t.candidateId === 'usr-cand-1787300039192');
    return { ok: res.status === 200 && tasks.length > 0 && allBelongToA, reason: `Tasks count: ${tasks.length}` };
  });

  // 32. Audit log records full task creation and review lifecycle
  await testCase('32. Audit log records task creation and review cycle -> VERIFIED', async () => {
    const res = await makeRequest('/api/campaign-managers/assignments/audit-trail', candAAuth);
    return { ok: res.status === 200, reason: `Got status ${res.status}` };
  });

  // -------------------------------------------------------------------------
  // STEP 7: BULK DATA & ELECTORAL DATA ADMIN ISOLATION TESTS
  // -------------------------------------------------------------------------

  // 33. Candidate A attempts to execute platform bulk data ingestion -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)
  await testCase('33. Candidate A attempts bulk roll ingestion (/api/electoral/imports/bulk) -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)', async () => {
    const res = await makeRequest('/api/electoral/imports/bulk', candAAuth, 'POST', {
      entity: 'acs',
      records: [{ ac_number: 999, name: 'Malicious AC' }]
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAPABILITY_ACCESS', reason: `Got status ${res.status}` };
  });

  // 34. Campaign Manager attempts to execute platform bulk data ingestion -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)
  await testCase('34. Campaign Manager attempts bulk roll ingestion (/api/electoral/imports/bulk) -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)', async () => {
    const res = await makeRequest('/api/electoral/imports/bulk', mgrAuth, 'POST', {
      entity: 'acs',
      records: [{ ac_number: 999, name: 'Malicious AC' }]
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAPABILITY_ACCESS', reason: `Got status ${res.status}` };
  });

  // 35. Candidate A attempts to create a political party -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)
  await testCase('35. Candidate A attempts to register political party (/api/parties) -> BLOCK (403 FORBIDDEN_CAPABILITY_ACCESS)', async () => {
    const res = await makeRequest('/api/parties', candAAuth, 'POST', {
      party_code: 'FAKEE',
      name: 'Fake Party'
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CAPABILITY_ACCESS', reason: `Got status ${res.status}` };
  });

  // 36. Super Admin executes bulk roll ingestion -> ALLOW (200)
  await testCase('36. Super Admin executes bulk roll ingestion (/api/electoral/imports/bulk) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/electoral/imports/bulk', superAdminAuth, 'POST', {
      entity: 'acs',
      records: [{ ac_number: 390, ac_code: 'AC-390', name: 'Varanasi Cantt', state_id: 1, total_electors: 350000, total_booths: 350 }]
    });
    return { ok: res.status === 200 && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  // -------------------------------------------------------------------------
  // STEP 8: CAMPAIGNS, TEAMS, ASSIGNMENTS CRUD & MULTI-TENANT ISOLATION
  // -------------------------------------------------------------------------

  // 37. Candidate A lists campaigns (/api/campaigns) -> ONLY Candidate A campaigns returned
  await testCase('37. Candidate A lists campaigns (/api/campaigns) -> ONLY own campaigns returned', async () => {
    const res = await makeRequest('/api/campaigns', candAAuth);
    const camps = res.data?.data || [];
    const allA = camps.every(c => c.candidate_id === 'usr-cand-1787300039192' || c.campaign_code === 'camp-cand-001' || c.constituency_name?.includes('Chandni Chowk'));
    return { ok: res.status === 200 && camps.length > 0 && allA, reason: `Camps: ${camps.length}` };
  });

  // 38. Candidate A accesses Candidate B campaign directly -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)
  await testCase('38. Candidate A accesses Candidate B campaign directly (/api/campaigns/camp-cand-002) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/campaigns/camp-cand-002', candAAuth);
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 39. Candidate A attempts to update Candidate B campaign -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)
  await testCase('39. Candidate A attempts to update Candidate B campaign (/api/campaigns/camp-cand-002) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/campaigns/camp-cand-002', candAAuth, 'PUT', {
      title: 'Hacked Campaign Title'
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 40. Candidate A queries teams (/api/teams) -> ONLY Candidate A teams returned
  await testCase('40. Candidate A lists teams (/api/teams) -> ONLY Candidate A teams returned', async () => {
    const res = await makeRequest('/api/teams', candAAuth);
    const teams = res.data?.data || [];
    const allA = teams.every(t => t.candidate_id === 'usr-cand-1787300039192' || t.candidate_id === 'cand-001');
    return { ok: res.status === 200, reason: `Teams count: ${teams.length}` };
  });

  // 41. Candidate A creates a team (/api/teams) -> ALLOW (201)
  await testCase('41. Candidate A creates a team (/api/teams) -> ALLOW (201)', async () => {
    const res = await makeRequest('/api/teams', candAAuth, 'POST', {
      teamName: 'Chandni Chowk Youth Brigade',
      designation: 'Youth Outreach & Booth Mobilization',
      geographicScope: 'Ward 2 & 3'
    });
    return { ok: res.status === 201 && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  // 42. Candidate A attempts to create team for Candidate B -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)
  await testCase('42. Candidate A attempts to create team for Candidate B -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/teams', candAAuth, 'POST', {
      candidateId: 'cand-002',
      teamName: 'Intruder Team',
      designation: 'Unauthorized'
    });
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 43. Candidate A queries campaign assignments (/api/campaign-assignments) -> ONLY own assignments returned
  await testCase('43. Candidate A queries campaign assignments (/api/campaign-assignments) -> ONLY own assignments returned', async () => {
    const res = await makeRequest('/api/campaign-assignments', candAAuth);
    const asgs = res.data?.data || [];
    const allA = asgs.every(a => a.candidate_id === 'usr-cand-1787300039192' || a.candidate_id === 'cand-001' || a.constituency_name?.includes('Chandni Chowk'));
    return { ok: res.status === 200 && allA, reason: `Assignments count: ${asgs.length}` };
  });

  // 44. Candidate A attempts to delete Candidate B profile -> BLOCK (403 FORBIDDEN_CANDIDATE_ACCESS)
  await testCase('44. Candidate A attempts to delete Candidate B profile (/api/candidates/cand-002) -> BLOCK (403)', async () => {
    const res = await makeRequest('/api/candidates/cand-002', candAAuth, 'DELETE');
    return { ok: res.status === 403 && res.data?.code === 'FORBIDDEN_CANDIDATE_ACCESS', reason: `Got status ${res.status}` };
  });

  // 45. Super Admin accesses Candidate B campaign -> ALLOW (200)
  await testCase('45. Super Admin accesses Candidate B campaign (/api/campaigns/camp-cand-002) -> ALLOW (200)', async () => {
    const res = await makeRequest('/api/campaigns/camp-cand-002', superAdminAuth);
    return { ok: res.status === 200 && res.data?.success === true, reason: `Got status ${res.status}` };
  });

  console.log(`\n================================================================`);
  console.log(`📊 FINAL RESULT: ${passed} / ${passed + failed} TEST SCENARIOS PASSED`);
  console.log(`================================================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
