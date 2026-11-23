// scripts/test-batch3-evidence.mjs
// VOTERISE Batch 3.1 Comprehensive Automated Integration Test Suite
// Verifies all 22 required scenarios with real Express app, real requireAuth, real Cloudinary verification & zero fake middleware

import express from 'express';
import assert from 'assert/strict';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware, requireAuth } from '../src/server/authMiddleware.js';
import { registerTaskEvidenceRoutes, findTaskRecord } from '../src/server/taskEvidenceRoutes.js';

function createMockDbState() {
  const candAId = 'usr-cand-101';
  const candBId = 'usr-cand-202';

  return {
    users: [
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 1 },
      { id: 563, user_code: candAId, email: '563@voteris.in', role: 'candidate', name: 'Candidate A', status: 'active', token_version: 1 },
      { id: 540, user_code: candBId, email: '540@voteris.in', role: 'candidate', name: 'Candidate B', status: 'active', token_version: 1 },
      { id: 801, user_code: 'vol-a-801', email: 'vola1@voterise.in', role: 'volunteer', name: 'Volunteer A1', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 802, user_code: 'vol-a-802', email: 'vola2@voterise.in', role: 'volunteer', name: 'Volunteer A2', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 803, user_code: 'vol-b-803', email: 'volb1@voterise.in', role: 'volunteer', name: 'Volunteer B1', assigned_candidate_id: candBId, status: 'active', token_version: 1 }
    ],
    tasks: [
      {
        id: 1001,
        task_code: 'tsk-1001',
        candidate_id: candAId,
        volunteer_id: 'vol-a-801',
        assigned_user_id: 801,
        title: 'Booth Canvassing Verification',
        description: 'Verify voter turnout in Ward 1',
        status: 'In Progress',
        completed_metric: 45
      },
      {
        id: 3001,
        task_code: 'tsk-3001',
        candidate_id: candBId,
        volunteer_id: 'vol-b-803',
        assigned_user_id: 803,
        title: 'Candidate B Secret Task',
        description: 'Voter data collection in Agra',
        status: 'In Progress',
        completed_metric: 10
      }
    ],
    scoped_tasks: [
      {
        id: 'stask-2001',
        candidate_id: candAId,
        assigned_to: 'vola1@voterise.in',
        assigned_to_id: 'vol-a-801',
        title: 'Scoped Voter List Audit',
        description: 'Audit door-to-door registrations',
        status: 'In Progress',
        total_doors: 100,
        completed_doors: 50
      }
    ],
    task_evidence: [],
    task_submissions: [],
    queriesExecuted: []
  };
}

function createMockPool(state) {
  const queryFn = async (text, params = []) => {
    state.queriesExecuted.push({ text, params });
    const upper = text.trim().toUpperCase();

    // 1. Users lookup for createAuthMiddleware
    if (upper.includes('FROM USERS WHERE') || upper.includes('FROM USERS')) {
      const p0 = String(params[0] ?? '').toLowerCase();
      const p1 = String(params[1] ?? '').toLowerCase();
      const p2 = String(params[2] ?? '').toLowerCase();
      const found = state.users.find(u =>
        String(u.id).toLowerCase() === p0 ||
        String(u.user_code || '').toLowerCase() === p0 ||
        (u.email && (u.email.toLowerCase() === p0 || (p1 && u.email.toLowerCase() === p1) || (p2 && u.email.toLowerCase() === p2))) ||
        (p1 && (String(u.id).toLowerCase() === p1 || String(u.user_code || '').toLowerCase() === p1)) ||
        (p2 && (String(u.id).toLowerCase() === p2 || String(u.user_code || '').toLowerCase() === p2))
      );
      if (found) {
        return {
          rows: [{
            id: found.id,
            user_code: found.user_code,
            email: found.email,
            role: found.role,
            name: found.name,
            status: found.status,
            token_version: found.token_version,
            assigned_candidate_id: found.assigned_candidate_id || null,
            candidate_id: found.assigned_candidate_id || (found.role === 'candidate' ? found.user_code : null)
          }],
          rowCount: 1
        };
      }
      return { rows: [], rowCount: 0 };
    }

    // 2. Scoped tasks lookup (must NOT reference task_code!)
    if (upper.startsWith('SELECT * FROM SCOPED_TASKS')) {
      if (upper.includes('TASK_CODE')) {
        throw new Error('FATAL: Column "task_code" does not exist in scoped_tasks');
      }
      const id = params[0];
      const found = state.scoped_tasks.find(t => String(t.id) === String(id));
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    // 3. Tasks lookup
    if (upper.startsWith('SELECT * FROM TASKS')) {
      const p1 = params[0];
      const p2 = params[1];
      const found = state.tasks.find(t =>
        (p1 !== undefined && (t.id === Number(p1) || String(t.id) === String(p1) || t.task_code === String(p1))) ||
        (p2 !== undefined && (t.task_code === String(p2) || String(t.id) === String(p2)))
      );
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    // 4. System settings
    if (upper.includes('FROM SYSTEM_SETTINGS')) {
      return { rows: [{ cloudinary_config: { cloudName: 'demo_cloud', apiKey: 'test_key', apiSecret: 'test_secret' } }], rowCount: 1 };
    }

    // 5. Task evidence lookup by public_id (Idempotency)
    if (upper.startsWith('SELECT * FROM TASK_EVIDENCE WHERE PUBLIC_ID = $1')) {
      const pubId = params[0];
      const found = state.task_evidence.find(e => e.public_id === pubId);
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    // 6. Insert into task_evidence
    if (upper.startsWith('INSERT INTO TASK_EVIDENCE')) {
      const pubId = params[3];
      // Check unique constraint
      if (state.task_evidence.some(e => e.public_id === pubId)) {
        const err = new Error('duplicate key value violates unique constraint "uq_task_evidence_public_id"');
        err.code = '23505';
        throw err;
      }
      const row = {
        id: params[0],
        task_source: params[1],
        task_id: params[2],
        public_id: params[3],
        secure_url: params[4],
        resource_type: params[5],
        format: params[6],
        bytes: params[7],
        original_filename: params[8],
        uploaded_by_user_id: params[9],
        created_at: new Date().toISOString()
      };
      state.task_evidence.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    // 7. Insert into task_submissions
    if (upper.startsWith('INSERT INTO TASK_SUBMISSIONS')) {
      const row = {
        id: params[0],
        task_source: params[1],
        task_id: params[2],
        submitted_by_user_id: params[3],
        completion_notes: params[4],
        total_doors_claimed: params[5],
        status_transitioned_to: params[6],
        created_at: new Date().toISOString()
      };
      state.task_submissions.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    // 8. Update task_evidence with submission_id
    if (upper.startsWith('UPDATE TASK_EVIDENCE')) {
      const subId = params[0];
      const source = params[1];
      const tId = params[2];
      const evIds = params[3] || [];
      for (const ev of state.task_evidence) {
        if (ev.task_source === source && ev.task_id === tId && evIds.includes(ev.id)) {
          ev.submission_id = subId;
        }
      }
      return { rows: [], rowCount: evIds.length };
    }

    // 9. Select evidence IDs for submission validation
    if (upper.startsWith('SELECT ID FROM TASK_EVIDENCE')) {
      const source = params[0];
      const tId = params[1];
      const evIds = params[2] || [];
      const matching = state.task_evidence.filter(ev => ev.task_source === source && ev.task_id === tId && evIds.includes(ev.id));
      return { rows: matching.map(e => ({ id: e.id })), rowCount: matching.length };
    }

    // 10. Update scoped_tasks
    if (upper.startsWith('UPDATE SCOPED_TASKS')) {
      if (upper.includes('TASK_CODE')) {
        throw new Error('FATAL: Column "task_code" does not exist in scoped_tasks');
      }
      const notes = params[0];
      const doors = params[1];
      const id = params[2];
      const t = state.scoped_tasks.find(x => String(x.id) === String(id));
      if (t) {
        t.status = 'Submitted for Review';
        t.submission_notes = notes;
        t.completed_doors = doors;
        return { rows: [{ ...t }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }

    // 11. Update tasks
    if (upper.startsWith('UPDATE TASKS')) {
      const notes = params[0];
      const metric = params[1];
      const id = params[2];
      const t = state.tasks.find(x => String(x.id) === String(id) || String(x.task_code) === String(id));
      if (t) {
        t.status = 'Submitted for Review';
        t.completion_notes = notes;
        t.completed_metric = metric;
        return { rows: [{ ...t }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }

    // 12. Query task evidence for a task
    if (upper.includes('FROM TASK_EVIDENCE WHERE TASK_SOURCE')) {
      const source = params[0];
      const tId = params[1];
      const rows = state.task_evidence.filter(e => e.task_source === source && e.task_id === tId);
      return { rows, rowCount: rows.length };
    }

    // 13. Query task submissions for a task
    if (upper.includes('FROM TASK_SUBMISSIONS WHERE TASK_SOURCE')) {
      const source = params[0];
      const tId = params[1];
      const rows = state.task_submissions.filter(s => s.task_source === source && s.task_id === tId);
      return { rows, rowCount: rows.length };
    }

    if (upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK') {
      return { rows: [], rowCount: 0 };
    }

    return { rows: [], rowCount: 0 };
  };

  return {
    query: queryFn,
    connect: async () => ({
      query: queryFn,
      release: () => {}
    })
  };
}

// Configurable mock fetch for Cloudinary Admin API verification
function createMockCloudinaryFetch() {
  let simulatedMode = 'success'; // 'success' | 'not_found' | 'oversized' | 'invalid_url'

  const fetchImpl = async (url, opts = {}) => {
    if (simulatedMode === 'not_found') {
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: { message: 'Resource not found' } })
      };
    }

    const match = url.match(/upload\/(.+)$/);
    const pubId = match ? decodeURIComponent(match[1]) : 'ev_default_test';
    const isPdf = pubId.endsWith('.pdf');

    if (simulatedMode === 'oversized') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          public_id: pubId,
          secure_url: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${pubId}.jpg`,
          format: 'jpg',
          bytes: 20 * 1024 * 1024 // 20MB exceeds 10MB limit
        })
      };
    }

    if (simulatedMode === 'invalid_url') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          public_id: pubId,
          secure_url: 'https://evil-attacker.com/malicious.jpg',
          format: 'jpg',
          bytes: 2048
        })
      };
    }

    // Default: success
    return {
      ok: true,
      status: 200,
      json: async () => ({
        public_id: pubId,
        secure_url: `https://res.cloudinary.com/demo_cloud/${isPdf ? 'raw' : 'image'}/upload/v1/${pubId}`,
        format: isPdf ? 'pdf' : 'jpg',
        bytes: 12540
      })
    };
  };

  return {
    fetchImpl,
    setMode: (m) => { simulatedMode = m; }
  };
}

async function runBatch31Tests() {
  console.log('=== VOTERISE Batch 3.1 Mandatory 22-Scenario Acceptance & Security Suite ===');
  console.log('[ENV] Mode: STRICT SIMULATED (Isolated mock pool, real createAuthMiddleware, real requireAuth)');

  const state = createMockDbState();
  const mockPool = createMockPool(state);
  const mockCloud = createMockCloudinaryFetch();

  const app = express();
  app.use(express.json());

  // Mount REAL production authentication middleware
  app.use(createAuthMiddleware(mockPool));

  // Mount Batch 3.1 routes with real requireAuth and injectable Cloudinary fetch
  registerTaskEvidenceRoutes(app, {
    getDbPool: () => mockPool,
    requireAuth,
    fetchImpl: mockCloud.fetchImpl
  });

  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Helper tokens
  const volA1Token = signToken({
    userId: 'vol-a-801',
    dbId: 801,
    role: 'volunteer',
    candidateId: 'usr-cand-101',
    email: 'vola1@voterise.in',
    tokenVersion: 1
  });
  const volA2Token = signToken({
    userId: 'vol-a-802',
    dbId: 802,
    role: 'volunteer',
    candidateId: 'usr-cand-101',
    email: 'vola2@voterise.in',
    tokenVersion: 1
  });
  const volB1Token = signToken({
    userId: 'vol-b-803',
    dbId: 803,
    role: 'volunteer',
    candidateId: 'usr-cand-202',
    email: 'volb1@voterise.in',
    tokenVersion: 1
  });
  const candAToken = signToken({
    userId: 'usr-cand-101',
    dbId: 563,
    role: 'candidate',
    candidateId: 'usr-cand-101',
    email: '563@voteris.in',
    tokenVersion: 1
  });

  const request = async (path, opts = {}) => {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (opts.token) {
      headers['Authorization'] = `Bearer ${opts.token}`;
    }
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts.method || 'GET',
      headers,
      ...(opts.body ? { body: JSON.stringify(opts.body) } : {})
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  };

  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed++;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      console.error(`  [FAIL] ${name}:`, err.message);
      throw err;
    }
  };

  try {
    // 1-6: Unauthenticated 401 checks on all Batch 3 endpoints
    await test('B3-01. Unauthenticated POST /api/media/sign returns 401', async () => {
      const res = await request('/api/media/sign', { method: 'POST', body: { taskId: '1001' } });
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    await test('B3-02. Unauthenticated POST /api/media/complete returns 401', async () => {
      const res = await request('/api/media/complete', { method: 'POST', body: { uploadToken: 'x', publicId: 'y' } });
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    await test('B3-03. Unauthenticated POST /api/volunteer/tasks/:id/submit returns 401', async () => {
      const res = await request('/api/volunteer/tasks/1001/submit', { method: 'POST', body: { completionNotes: 'Done' } });
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    await test('B3-04. Unauthenticated POST /api/tasks/:id/submit returns 401', async () => {
      const res = await request('/api/tasks/1001/submit', { method: 'POST', body: { completionNotes: 'Done' } });
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    await test('B3-05. Unauthenticated GET /api/volunteer/tasks/:id/evidence returns 401', async () => {
      const res = await request('/api/volunteer/tasks/1001/evidence');
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    await test('B3-06. Unauthenticated GET /api/tasks/:id/evidence returns 401', async () => {
      const res = await request('/api/tasks/1001/evidence');
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    // 7. Invalid / spoofed token returns 401
    await test('B3-07. Invalid / spoofed token returns 401', async () => {
      const res = await request('/api/media/sign', {
        method: 'POST',
        headers: { Authorization: 'Bearer fake-token-12345' },
        body: { taskId: '1001' }
      });
      assert.equal(res.status, 401);
      assert.equal(res.json.success, false);
    });

    // 8. Volunteer signing task of another candidate returns 403
    await test('B3-08. Volunteer signing task of another candidate returns 403', async () => {
      // Volunteer B1 (Cand B) trying to sign Candidate A's task 1001
      const res = await request('/api/media/sign', {
        method: 'POST',
        token: volB1Token,
        body: { taskId: '1001', resourceType: 'image' }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 9. Volunteer signing unassigned task of same candidate returns 403
    await test('B3-09. Volunteer signing unassigned task of same candidate returns 403', async () => {
      // Volunteer A2 (Cand A) trying to sign task 1001 (assigned to Vol A1)
      const res = await request('/api/media/sign', {
        method: 'POST',
        token: volA2Token,
        body: { taskId: '1001', resourceType: 'image' }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 10. Assigned volunteer signing task returns valid Cloudinary signature, publicId in scoped folder, uploadToken
    let validUploadToken = null;
    let validPublicId = null;
    await test('B3-10. Assigned volunteer signing task returns valid Cloudinary signature, publicId in scoped folder, uploadToken', async () => {
      const res = await request('/api/media/sign', {
        method: 'POST',
        token: volA1Token,
        body: { taskId: '1001', resourceType: 'image', originalFilename: 'ward1_voter_proof.jpg' }
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.ok(res.json.signature);
      assert.ok(res.json.uploadToken);
      assert.ok(res.json.uploadUrl);
      assert.ok(res.json.folder.includes('usr-cand-101'));
      assert.ok(res.json.publicId.startsWith(res.json.folder));
      assert.ok(res.json.publicId.includes('ev_'));
      validUploadToken = res.json.uploadToken;
      validPublicId = res.json.publicId;
    });

    // 11. POST /api/media/complete with expired / tampered token returns 403
    await test('B3-11. POST /api/media/complete with expired / tampered token returns 403', async () => {
      const tamperedToken = validUploadToken.slice(0, -6) + 'abcdef';
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: tamperedToken,
          publicId: validPublicId,
          secureUrl: 'https://res.cloudinary.com/demo_cloud/image/upload/v1/test.jpg'
        }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 12. POST /api/media/complete with publicId mismatch returns 403
    await test('B3-12. POST /api/media/complete with publicId mismatch returns 403', async () => {
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: validUploadToken,
          publicId: 'ev_completely_different_id',
          secureUrl: 'https://res.cloudinary.com/demo_cloud/image/upload/v1/diff.jpg'
        }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 13. POST /api/media/complete when Cloudinary Admin API verification returns 404 returns 400
    await test('B3-13. POST /api/media/complete when Cloudinary Admin API verification returns 404 returns 400', async () => {
      mockCloud.setMode('not_found');
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: validUploadToken,
          publicId: validPublicId,
          secureUrl: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${validPublicId}.jpg`
        }
      });
      assert.equal(res.status, 400);
      assert.equal(res.json.success, false);
      assert.ok(res.json.error.includes('verification failed'));
    });

    // 14. POST /api/media/complete when Cloudinary Admin API returns oversized file returns 400
    await test('B3-14. POST /api/media/complete when Cloudinary Admin API returns oversized file returns 400', async () => {
      mockCloud.setMode('oversized');
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: validUploadToken,
          publicId: validPublicId,
          secureUrl: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${validPublicId}.jpg`
        }
      });
      assert.equal(res.status, 400);
      assert.equal(res.json.success, false);
      assert.ok(res.json.error.includes('exceeds limit'));
    });

    // 15. POST /api/media/complete with verified Cloudinary asset persists to task_evidence and returns 200
    let savedEvidenceId = null;
    await test('B3-15. POST /api/media/complete with verified Cloudinary asset persists to task_evidence and returns 200', async () => {
      mockCloud.setMode('success');
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: validUploadToken,
          publicId: validPublicId,
          secureUrl: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${validPublicId}.jpg`,
          resourceType: 'image',
          format: 'jpg',
          bytes: 12540,
          originalFilename: 'ward1_voter_proof.jpg'
        }
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.ok(res.json.evidence);
      assert.equal(res.json.evidence.publicId, validPublicId);
      assert.equal(res.json.evidence.taskId, '1001');
      assert.ok(res.json.evidence.secureUrl.startsWith('https://res.cloudinary.com/'));
      savedEvidenceId = res.json.evidence.id;
    });

    // 16. Duplicate POST /api/media/complete with same public_id is idempotent (no duplicate rows, returns 200)
    await test('B3-16. Duplicate POST /api/media/complete with same public_id is idempotent (no duplicate rows, returns 200)', async () => {
      const prevCount = state.task_evidence.length;
      const res = await request('/api/media/complete', {
        method: 'POST',
        token: volA1Token,
        body: {
          uploadToken: validUploadToken,
          publicId: validPublicId,
          secureUrl: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${validPublicId}.jpg`,
          resourceType: 'image'
        }
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.equal(res.json.idempotent, true);
      assert.equal(state.task_evidence.length, prevCount); // No duplicate rows created
    });

    // 17. Unassigned volunteer submitting task returns 403
    await test('B3-17. Unassigned volunteer submitting task returns 403', async () => {
      const res = await request('/api/volunteer/tasks/1001/submit', {
        method: 'POST',
        token: volA2Token,
        body: {
          completionNotes: 'Unauthorized submission attempt'
        }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 18. Assigned volunteer submitting task with foreign evidence IDs returns 403
    await test('B3-18. Assigned volunteer submitting task with foreign evidence IDs returns 403', async () => {
      const res = await request('/api/volunteer/tasks/1001/submit', {
        method: 'POST',
        token: volA1Token,
        body: {
          completionNotes: 'Completed door knocking',
          evidenceIds: ['evid_foreign_unverified_9999']
        }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    // 19. Assigned volunteer submitting task transitions status to 'Submitted for Review', creates task_submissions row, links evidence
    await test('B3-19. Assigned volunteer submitting task transitions status to "Submitted for Review", creates task_submissions row, links evidence', async () => {
      const res = await request('/api/volunteer/tasks/1001/submit', {
        method: 'POST',
        token: volA1Token,
        body: {
          completionNotes: 'Completed 60 doors in Ward 1 with attached GPS proof photos',
          totalDoorsClaimed: 60,
          evidenceIds: [savedEvidenceId]
        }
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      assert.equal(res.json.task.status, 'Submitted for Review');
      assert.ok(res.json.task.submissions.length > 0);
      assert.equal(res.json.task.submissions[0].completion_notes, 'Completed 60 doors in Ward 1 with attached GPS proof photos');

      // Verify submission row in DB
      const dbSub = state.task_submissions.find(s => s.task_id === '1001');
      assert.ok(dbSub);
      assert.equal(dbSub.status_transitioned_to, 'Submitted for Review');

      // Verify evidence linked
      const dbEv = state.task_evidence.find(e => e.id === savedEvidenceId);
      assert.equal(dbEv.submission_id, dbSub.id);
    });

    // 20. Scoped task lookup queries scoped_tasks by id only (no task_code column queried)
    await test('B3-20. Scoped task lookup queries scoped_tasks by id only (no task_code column queried)', async () => {
      state.queriesExecuted = [];
      const res = await findTaskRecord(mockPool, 'stask-2001');
      assert.ok(res);
      assert.equal(res.source, 'scoped_tasks');
      assert.equal(res.row.id, 'stask-2001');

      const scopedQueries = state.queriesExecuted.filter(q => q.text.toUpperCase().includes('SCOPED_TASKS'));
      assert.ok(scopedQueries.length > 0);
      for (const q of scopedQueries) {
        assert.equal(q.text.toUpperCase().includes('TASK_CODE'), false, 'Query to scoped_tasks must not contain task_code');
      }
    });

    // 21. Standard task lookup queries tasks by integer id or task_code
    await test('B3-21. Standard task lookup queries tasks by integer id or task_code', async () => {
      // Lookup by integer ID
      const resInt = await findTaskRecord(mockPool, 1001);
      assert.ok(resInt);
      assert.equal(resInt.source, 'tasks');
      assert.equal(resInt.row.id, 1001);

      // Lookup by task_code string
      const resCode = await findTaskRecord(mockPool, 'tsk-1001');
      assert.ok(resCode);
      assert.equal(resCode.source, 'tasks');
      assert.equal(resCode.row.id, 1001);
    });

    // 22. Candidate A cannot view evidence for Candidate B's task (returns 403)
    await test('B3-22. Candidate A cannot view evidence for Candidate B\'s task (returns 403)', async () => {
      const res = await request('/api/candidate/tasks/3001/evidence', {
        headers: { Authorization: `Bearer ${candAToken}` }
      });
      // The endpoint in taskEvidenceRoutes is /api/tasks/:id/evidence
      const resCore = await request('/api/tasks/3001/evidence', {
        token: candAToken
      });
      assert.equal(resCore.status, 403);
      assert.equal(resCore.json.success, false);
    });

  } finally {
    server.close();
  }

  console.log(`\nALL ${passed}/22 BATCH 3.1 ACCEPTANCE TESTS PASSED (SIMULATED MODE).`);
}

runBatch31Tests().catch(err => {
  console.error('\nBatch 3.1 Test Suite Failure:', err);
  process.exit(1);
});
