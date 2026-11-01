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

async function runIndependentModulesSuite() {
  console.log('================================================================');
  console.log('🚀 TWO INDEPENDENT MEDIA CMS MODULES ARCHITECTURE AUDIT');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, description, detail = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description} ${detail ? `[Detail: ${JSON.stringify(detail)}]` : ''}`);
      failed++;
    }
  }

  try {
    const superAdminAuth = {
      'Authorization': 'Bearer admin-token-root',
      'x-user-id': 'admin-001',
      'x-user-role': 'super_admin'
    };

    const candidateAuth = {
      'Authorization': 'Bearer cand-token-a',
      'x-user-id': 'usr-cand-1787300039192',
      'x-user-role': 'candidate'
    };

    // --- STEP 1: Security RBAC Verification ---
    console.log('--- STEP 1: SECURITY & RBAC AUTHORIZATION ---');
    const unauthPartners = await makeRequest('/api/admin/media-partners', {}, 'POST', { partnerName: 'Test' });
    assert(unauthPartners.status === 401 || unauthPartners.status === 403, 'Unauthenticated POST /api/admin/media-partners -> 401/403', unauthPartners);

    const unauthLogos = await makeRequest('/api/admin/media-logos', {}, 'POST', { logoName: 'Test' });
    assert(unauthLogos.status === 401 || unauthLogos.status === 403, 'Unauthenticated POST /api/admin/media-logos -> 401/403', unauthLogos);

    const candPartners = await makeRequest('/api/admin/media-partners', candidateAuth, 'POST', { partnerName: 'Test' });
    assert(candPartners.status === 403, 'Candidate role POST /api/admin/media-partners -> 403 Forbidden', candPartners);

    const candLogos = await makeRequest('/api/admin/media-logos', candidateAuth, 'POST', { logoName: 'Test' });
    assert(candLogos.status === 403, 'Candidate role POST /api/admin/media-logos -> 403 Forbidden', candLogos);

    // --- STEP 2: Creating Test Records in Both Tables ---
    console.log('\n--- STEP 2: CREATING INDEPENDENT RECORDS ---');
    const partnerId = `test-partner-${Date.now()}`;
    const logoId = `test-logo-${Date.now()}`;

    // Add Media Partner (Saves ONLY to media_partners)
    const addPartnerRes = await makeRequest('/api/admin/media-partners', superAdminAuth, 'POST', {
      id: partnerId,
      partnerName: 'Electoral Press International',
      logoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/voterise/media-partners/press_partner.png',
      cloudinaryPublicId: 'voterise/media-partners/press_partner',
      websiteUrl: 'https://press-partner.example.com',
      description: 'Exclusive press coverage and election analysis desk.',
      displayOrder: 1,
      status: 'active'
    });
    assert(addPartnerRes.status === 200 && addPartnerRes.data?.success, 'Add Media Partner succeeded (HTTP 200)', addPartnerRes);

    // Add Media Logo (Saves ONLY to media_logos)
    const addLogoRes = await makeRequest('/api/admin/media-logos', superAdminAuth, 'POST', {
      id: logoId,
      logoName: 'Apex Election Bureau',
      logoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/voterise/media-logos/apex_logo.png',
      cloudinaryPublicId: 'voterise/media-logos/apex_logo',
      websiteUrl: 'https://apex-bureau.example.com',
      displayOrder: 1,
      status: 'active'
    });
    assert(addLogoRes.status === 200 && addLogoRes.data?.success, 'Add Media Logo succeeded (HTTP 200)', addLogoRes);

    // --- STEP 3: Verify Public API Isolation ---
    console.log('\n--- STEP 3: VERIFYING PUBLIC API ISOLATION ---');
    const pubPartners = await makeRequest('/api/public/media-partners');
    const partnerInPartnersApi = pubPartners.data?.data?.some(p => p.id === partnerId);
    const logoInPartnersApi = pubPartners.data?.data?.some(p => p.id === logoId);

    assert(partnerInPartnersApi, 'Media Partner record appears in GET /api/public/media-partners');
    assert(!logoInPartnersApi, 'Media Logo record is NOT present in GET /api/public/media-partners');

    const pubLogos = await makeRequest('/api/public/media-logos');
    const logoInLogosApi = pubLogos.data?.data?.some(l => l.id === logoId);
    const partnerInLogosApi = pubLogos.data?.data?.some(l => l.id === partnerId);

    assert(logoInLogosApi, 'Media Logo record appears in GET /api/public/media-logos');
    assert(!partnerInLogosApi, 'Media Partner record is NOT present in GET /api/public/media-logos');

    // --- STEP 4: Editing Isolation ---
    console.log('\n--- STEP 4: EDITING INDEPENDENCE AUDIT ---');
    // Edit Media Partner
    const editPartnerRes = await makeRequest(`/api/admin/media-partners/${partnerId}`, superAdminAuth, 'PUT', {
      partnerName: 'Electoral Press International UPDATED',
      logoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/voterise/media-partners/press_partner_v2.png',
      websiteUrl: 'https://press-partner.example.com',
      description: 'Updated coverage description',
      displayOrder: 2,
      status: 'active'
    });
    assert(editPartnerRes.status === 200, 'Edit Media Partner returned 200', editPartnerRes);

    // Verify Media Logo remained untouched
    const adminLogosCheck = await makeRequest('/api/admin/media-logos', superAdminAuth);
    const logoRecordAfterPartnerEdit = adminLogosCheck.data?.data?.find(l => l.id === logoId);
    assert(logoRecordAfterPartnerEdit && logoRecordAfterPartnerEdit.logoName === 'Apex Election Bureau', 'Media Logo remains completely untouched after editing Media Partner');

    // --- STEP 5: Deactivation Isolation ---
    console.log('\n--- STEP 5: DEACTIVATION ISOLATION ---');
    // Deactivate Media Logo
    await makeRequest(`/api/admin/media-logos/${logoId}/status`, superAdminAuth, 'PATCH', { status: 'inactive' });
    const pubLogosAfterDeactivate = await makeRequest('/api/public/media-logos');
    const logoVisibleAfterDeactivate = pubLogosAfterDeactivate.data?.data?.some(l => l.id === logoId);
    assert(!logoVisibleAfterDeactivate, 'Deactivated Media Logo disappears from GET /api/public/media-logos');

    const pubPartnersAfterLogoDeactivate = await makeRequest('/api/public/media-partners');
    const partnerVisibleAfterLogoDeactivate = pubPartnersAfterLogoDeactivate.data?.data?.some(p => p.id === partnerId);
    assert(partnerVisibleAfterLogoDeactivate, 'Media Partner remains active and visible in GET /api/public/media-partners');

    // --- STEP 6: Deletion Isolation & Cleanup ---
    console.log('\n--- STEP 6: DELETION ISOLATION & CLEANUP ---');
    // Delete Media Partner
    await makeRequest(`/api/admin/media-partners/${partnerId}`, superAdminAuth, 'DELETE');
    const checkLogosExist = await makeRequest('/api/admin/media-logos', superAdminAuth);
    const logoExistsAfterPartnerDelete = checkLogosExist.data?.data?.some(l => l.id === logoId);
    assert(logoExistsAfterPartnerDelete, 'Media Logo record still exists after deleting Media Partner');

    // Delete Media Logo
    await makeRequest(`/api/admin/media-logos/${logoId}`, superAdminAuth, 'DELETE');
    const checkLogosAfterDelete = await makeRequest('/api/admin/media-logos', superAdminAuth);
    const logoExistsAfterDelete = checkLogosAfterDelete.data?.data?.some(l => l.id === logoId);
    assert(!logoExistsAfterDelete, 'Media Logo successfully deleted from PostgreSQL media_logos table');

    console.log('\n================================================================');
    console.log(`AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    process.exit(failed === 0 ? 0 : 1);

  } catch (err) {
    console.error('Fatal execution error during test:', err);
    process.exit(1);
  }
}

runIndependentModulesSuite();
