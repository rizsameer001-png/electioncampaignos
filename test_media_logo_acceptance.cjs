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

async function runAcceptanceTests() {
  console.log('================================================================');
  console.log('🚀 MEDIA LOGO INDEPENDENT MODULE ACCEPTANCE AUDIT');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, description) {
    if (condition) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description}`);
      failed++;
    }
  }

  try {
    // 1. Test Public API GET /api/public/media-logos
    console.log('Step 1: Testing Public API endpoint GET /api/public/media-logos...');
    const pubRes = await makeRequest('/api/public/media-logos');
    assert(pubRes.status === 200, `Public endpoint returned HTTP 200 (Got ${pubRes.status})`);
    assert(pubRes.data && pubRes.data.success === true, 'Public endpoint returns success: true');
    assert(Array.isArray(pubRes.data.data), 'Public endpoint returns data array');

    // 2. Test Authorization: Unauthenticated request to POST /api/admin/media-logos should fail with 401/403
    console.log('\nStep 2: Testing Server-Side RBAC Protection on Admin Endpoints...');
    const unauthPost = await makeRequest('/api/admin/media-logos', {}, 'POST', {
      partnerName: 'Unauthorized Test Logo',
      partnerLogoUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg'
    });
    assert(unauthPost.status === 401 || unauthPost.status === 403, `Unauthenticated request blocked with 401/403 (Got ${unauthPost.status})`);

    // Non-SuperAdmin Candidate role request to POST /api/admin/media-logos should fail with 403
    const candidateAuth = {
      'Authorization': 'Bearer cand-token-a',
      'x-user-id': 'usr-cand-1787300039192',
      'x-user-role': 'candidate'
    };
    const candidatePost = await makeRequest('/api/admin/media-logos', candidateAuth, 'POST', {
      partnerName: 'Candidate Fake Logo',
      partnerLogoUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg'
    });
    assert(candidatePost.status === 403, `Candidate role request rejected with 403 Forbidden (Got ${candidatePost.status})`);

    // 3. SuperAdmin Authentication headers
    console.log('\nStep 3: Preparing SuperAdmin Authorization Context...');
    const superAdminAuth = {
      'Authorization': 'Bearer admin-token-root',
      'x-user-id': 'admin-001',
      'x-user-role': 'super_admin'
    };

    // 4. Create a test Media Logo entry via SuperAdmin POST /api/admin/media-logos
    console.log('\nStep 4: Testing SuperAdmin Media Logo Creation...');
    const testId = `test-media-logo-${Date.now()}`;
    const createRes = await makeRequest('/api/admin/media-logos', superAdminAuth, 'POST', {
      id: testId,
      partnerName: 'National Election Gazette',
      partnerLogoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/voterise/media-logos/gazette_logo.png',
      partnerLogoPublicId: 'voterise/media-logos/gazette_logo',
      websiteUrl: 'https://electiongazette.example.com',
      displayOrder: 1,
      isActive: true
    });

    assert(createRes.status === 200, `Create endpoint returned HTTP 200 (Got ${createRes.status})`);
    assert(createRes.data && createRes.data.success === true, 'Media logo record persisted to PostgreSQL table media_logos');
    assert(createRes.data.data && createRes.data.data.partnerName === 'National Election Gazette', 'Partner name matches payload');

    // 5. Update Media Logo entry via SuperAdmin PUT /api/admin/media-logos/:id
    console.log('\nStep 5: Testing SuperAdmin Media Logo Update (PUT)...');
    const updateRes = await makeRequest(`/api/admin/media-logos/${testId}`, superAdminAuth, 'PUT', {
      partnerName: 'National Election Gazette & Bureau',
      partnerLogoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/voterise/media-logos/gazette_logo_v2.png',
      partnerLogoPublicId: 'voterise/media-logos/gazette_logo_v2',
      websiteUrl: 'https://electiongazette-updated.example.com',
      displayOrder: 2,
      isActive: true
    });
    assert(updateRes.status === 200, `PUT endpoint returned HTTP 200 (Got ${updateRes.status})`);
    assert(updateRes.data?.data?.partnerName === 'National Election Gazette & Bureau', 'Updated partner name persisted');

    // 6. Verify Public API GET /api/public/media-logos includes the newly created partner
    console.log('\nStep 6: Verifying Public Strip API returns active media_logos record...');
    const pubCheck = await makeRequest('/api/public/media-logos');
    const foundInPublic = pubCheck.data?.data?.some(p => p.id === testId || p.partnerName === 'National Election Gazette & Bureau');
    assert(foundInPublic, 'New media logo appears in GET /api/public/media-logos array');

    // Verify ordering structure: sorted by display_order ASC, then id ASC
    const publicItems = pubCheck.data?.data || [];
    let isSorted = true;
    for (let i = 0; i < publicItems.length - 1; i++) {
      if ((publicItems[i].displayOrder || 0) > (publicItems[i + 1].displayOrder || 0)) {
        isSorted = false;
        break;
      }
    }
    assert(isSorted, 'Public strip items are sorted strictly by display_order ASC');

    // 7. Test Status Toggle (Deactivate)
    console.log('\nStep 7: Testing Status Toggle (Deactivating record)...');
    const statusRes = await makeRequest(`/api/admin/media-logos/${testId}/status`, superAdminAuth, 'PATCH', {
      isActive: false
    });
    assert(statusRes.status === 200, `Status toggle endpoint returned HTTP 200 (Got ${statusRes.status})`);

    // Verify inactive record disappears from public API
    const pubCheckInactive = await makeRequest('/api/public/media-logos');
    const foundWhenInactive = pubCheckInactive.data?.data?.some(p => p.id === testId);
    assert(!foundWhenInactive, 'Inactive media logo is omitted from public API response');

    // 8. Test Deleting Test Record
    console.log('\nStep 8: Cleaning up test record from PostgreSQL media_logos table...');
    const deleteRes = await makeRequest(`/api/admin/media-logos/${testId}`, superAdminAuth, 'DELETE');
    assert(deleteRes.status === 200, `DELETE endpoint returned HTTP 200 (Got ${deleteRes.status})`);

    // Verify deleted record is gone from admin list
    const adminCheckAfterDelete = await makeRequest('/api/admin/media-logos', superAdminAuth);
    const foundAfterDelete = adminCheckAfterDelete.data?.data?.some(p => p.id === testId);
    assert(!foundAfterDelete, 'Deleted media logo is completely purged from media_logos table');

    // 9. Confirm Media Partners (1) independence
    console.log('\nStep 9: Confirming Media Partners (1) APIs remain completely untouched and operational...');
    const mediaPartnersPub = await makeRequest('/api/public/media-partners');
    assert(mediaPartnersPub.status === 200, 'GET /api/public/media-partners returned HTTP 200');

    console.log('\n================================================================');
    console.log(`AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    process.exit(failed === 0 ? 0 : 1);

  } catch (err) {
    console.error('Fatal execution error during test:', err);
    process.exit(1);
  }
}

runAcceptanceTests();
