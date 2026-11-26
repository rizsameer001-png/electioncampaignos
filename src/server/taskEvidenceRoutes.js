// src/server/taskEvidenceRoutes.js
// Secure Cloudinary Evidence Management & Volunteer Task Submission Backend Routes
// Remediation for Batch 3.4: Strict CM/Admin Authz, Task-Source Isolation, Canonical Cloudinary Public ID, No Demo Fallbacks

import crypto from 'crypto';
import { normalizeTaskStatus, canTransitionTaskStatus, normalizeActorRole } from '../utils/canonicalTaskStatus.js';
import {
  formatEvidenceRow,
  formatSubmissionRow,
  isTrustedCloudinaryUrl,
  normalizeCloudinaryPublicId,
  buildCanonicalPublicId
} from '../utils/evidenceContract.js';
import { requireAuth as defaultRequireAuth, isSuperAdmin, isOwnCandidate } from './authMiddleware.js';
import {
  authorizeCampaignManagerForTask,
  authorizeAdminForTask,
  candidatesEquivalent
} from './cmScopeAuth.js';
import {
  collectVolunteerCallerKeys,
  findAssignmentStateForCaller,
  formatAssignmentRow,
  updateIndividualAssignmentStatus
} from './taskAssignmentService.js';
import { getSchemaCapabilities } from './schemaCapabilities.js';

export { formatEvidenceRow };

const DEFAULT_MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const DEFAULT_MAX_PDF_BYTES = 15 * 1024 * 1024;   // 15MB
const TOKEN_SECRET = process.env.SESSION_SECRET || process.env.JWT_SECRET || 'voterise-evidence-secret-key-2026';
const VALID_TASK_SOURCES = new Set(['tasks', 'scoped_tasks']);

function signUploadParams(params, apiSecret) {
  const sortedString = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(sortedString + apiSecret).digest('hex');
}

function generateUploadToken(payload, secret) {
  const data = JSON.stringify(payload);
  const hmac = crypto.createHmac('sha256', secret).update(data).digest('hex');
  return Buffer.from(JSON.stringify({ data, hmac })).toString('base64');
}

function verifyUploadToken(tokenStr, secret) {
  try {
    const decoded = JSON.parse(Buffer.from(tokenStr, 'base64').toString('utf8'));
    const expectedHmac = crypto.createHmac('sha256', secret).update(decoded.data).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(decoded.hmac), Buffer.from(expectedHmac))) {
      return null;
    }
    const payload = JSON.parse(decoded.data);
    if (payload.exp && Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch (_) {
    return null;
  }
}

function normalizeTaskSourceParam(rawSource) {
  if (rawSource === undefined || rawSource === null) return null;
  const trimmed = String(rawSource).trim().toLowerCase();
  if (!trimmed) return null;
  return trimmed;
}

/**
 * Resolves Cloudinary credentials from environment or system_settings without any demo fallback.
 */
async function resolveCloudinaryCredentials(pool) {
  let cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  let apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  let apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    try {
      const cfgRes = await pool.query(
        `SELECT cloudinary_config FROM system_settings
         WHERE id IN ('global_config', 'main')
         ORDER BY CASE WHEN id = 'global_config' THEN 0 ELSE 1 END
         LIMIT 1;`
      );
      const sysCfg = cfgRes?.rows?.[0]?.cloudinary_config || {};
      if (!cloudName && sysCfg.cloudName) cloudName = String(sysCfg.cloudName).trim();
      if (!apiKey && sysCfg.apiKey) apiKey = String(sysCfg.apiKey).trim();
      if (!apiSecret && sysCfg.apiSecret) apiSecret = String(sysCfg.apiSecret).trim();
    } catch (_) {}
  }

  const isPlaceholder =
    !cloudName ||
    cloudName.toLowerCase() === 'demo' ||
    !apiKey ||
    apiKey === 'demo_key' ||
    !apiSecret ||
    apiSecret === 'demo_secret';

  if (isPlaceholder) {
    return { configured: false, cloudName: '', apiKey: '', apiSecret: '' };
  }

  return { configured: true, cloudName, apiKey, apiSecret };
}

export async function ensureTaskEvidenceSchema(pool) {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_submissions (
        id VARCHAR(100) PRIMARY KEY,
        task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
        task_id VARCHAR(100) NOT NULL,
        submitted_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        completion_notes TEXT,
        total_doors_claimed INTEGER DEFAULT 0,
        status_transitioned_to VARCHAR(50) NOT NULL DEFAULT 'Submitted for Review',
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_task_submissions_lookup ON task_submissions (task_source, task_id);

      CREATE TABLE IF NOT EXISTS task_evidence (
        id VARCHAR(100) PRIMARY KEY,
        task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
        task_id VARCHAR(100) NOT NULL,
        submission_id VARCHAR(100) REFERENCES task_submissions(id) ON DELETE SET NULL,
        public_id VARCHAR(255) NOT NULL,
        secure_url TEXT NOT NULL,
        resource_type VARCHAR(32) NOT NULL DEFAULT 'image' CHECK (resource_type IN ('image', 'raw', 'video')),
        format VARCHAR(32),
        bytes INTEGER DEFAULT 0,
        original_filename VARCHAR(255),
        uploaded_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_task_evidence_lookup ON task_evidence (task_source, task_id);
      CREATE INDEX IF NOT EXISTS idx_task_evidence_submission ON task_evidence (submission_id);
      CREATE UNIQUE INDEX IF NOT EXISTS uq_task_evidence_public_id ON task_evidence (public_id);

      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS parent_task_id VARCHAR(100);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS attendance_id VARCHAR(100);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS field_activity_id VARCHAR(100);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS submission_version INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS review_decision VARCHAR(64);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS reviewed_by_id VARCHAR(100);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS reviewed_by_role VARCHAR(64);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS review_comments TEXT;
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
    `);
    console.log('[Batch 3.4] task_evidence and task_submissions schema verified successfully.');
  } catch (err) {
    console.warn('[Batch 3.4] Schema initialization warning:', err.message);
  }
}

/**
 * Strict, source-isolated task lookup supporting both `scoped_tasks` (VARCHAR id, NO task_code)
 * and `tasks` (INTEGER id, VARCHAR task_code).
 *
 * When `taskSource` is omitted and the identifier matches rows in BOTH `scoped_tasks` and `tasks`,
 * fails explicitly with `{ ambiguous: true, sources: ['scoped_tasks', 'tasks'] }` rather than silently shadowing `tasks`.
 */
export async function findTaskRecord(pool, taskId, taskSource = null) {
  if (!taskId && taskId !== 0) return null;
  const sId = String(taskId).trim();
  if (!sId) return null;

  const normalizedSource = normalizeTaskSourceParam(taskSource);
  if (normalizedSource && !VALID_TASK_SOURCES.has(normalizedSource)) {
    return {
      invalidSource: true,
      error: `Invalid taskSource '${normalizedSource}'. Must be 'tasks' or 'scoped_tasks'.`
    };
  }

  const queryScoped = async () => {
    const scopedRes = await pool.query('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [sId]);
    return scopedRes?.rows?.[0] ? { source: 'scoped_tasks', row: scopedRes.rows[0] } : null;
  };

  const queryStandard = async () => {
    const isInteger = /^[0-9]+$/.test(sId);
    if (isInteger) {
      const numId = parseInt(sId, 10);
      const tasksRes = await pool.query(
        'SELECT * FROM tasks WHERE id = $1 OR task_code = $2 LIMIT 1;',
        [numId, sId]
      );
      return tasksRes?.rows?.[0] ? { source: 'tasks', row: tasksRes.rows[0] } : null;
    }
    const tasksRes = await pool.query(
      'SELECT * FROM tasks WHERE task_code = $1 LIMIT 1;',
      [sId]
    );
    return tasksRes?.rows?.[0] ? { source: 'tasks', row: tasksRes.rows[0] } : null;
  };

  if (normalizedSource === 'scoped_tasks') {
    return await queryScoped();
  }
  if (normalizedSource === 'tasks') {
    return await queryStandard();
  }

  // Unspecified taskSource: check both stores to prevent silent cross-store collisions
  const [scopedMatch, tasksMatch] = await Promise.all([queryScoped(), queryStandard()]);
  if (scopedMatch && tasksMatch) {
    return {
      ambiguous: true,
      sources: ['scoped_tasks', 'tasks'],
      error: `Ambiguous task identifier '${sId}' exists in both 'scoped_tasks' and 'tasks'. Specify taskSource explicitly.`
    };
  }

  return scopedMatch || tasksMatch || null;
}

/**
 * Strict role-bounded tenant and assignment authorization check.
 * Propagates SQL errors rather than swallowing them.
 */
export async function authorizeTaskAccess(pool, user, taskEntry, action) {
  if (!user || user.role === 'public') {
    return { authorized: false, status: 401, reason: 'Authentication required' };
  }

  const role = normalizeActorRole(user.role);

  // 1. Super Admin ONLY: global access
  if (isSuperAdmin(user) || role === 'super_admin') {
    return { authorized: true };
  }

  const taskCandidateId = taskEntry?.row?.candidate_id !== null && taskEntry?.row?.candidate_id !== undefined
    ? String(taskEntry.row.candidate_id).trim()
    : '';

  // 2. Admin / Party Admin: bounded to assigned candidate scope (NO global bypass)
  if (role === 'admin') {
    return await authorizeAdminForTask(pool, user, taskEntry?.row);
  }

  // 3. Candidate: must own the task's candidate scope
  if (role === 'candidate') {
    if (!taskCandidateId) {
      return { authorized: false, status: 403, reason: 'Task has no candidate scope attached' };
    }
    const callerCand = user.candidateId || user.assignedCandidateId || user.userCode || user.userId || user.id;
    const owns = isOwnCandidate(user, taskCandidateId) || await candidatesEquivalent(pool, callerCand, taskCandidateId);
    if (!owns) {
      return { authorized: false, status: 403, reason: "Candidate is not authorized for this task's candidate scope" };
    }
    return { authorized: true };
  }

  // 4. Campaign Manager: strict active assignment + candidate + campaign + operational scope check
  if (role === 'campaign_manager') {
    return await authorizeCampaignManagerForTask(pool, user, taskEntry, {
      requireExplicitTaskBinding: taskEntry?.source === 'scoped_tasks'
    });
  }

  // 5. Volunteer / Field roles (volunteer, survey, coordinator)
  if (role === 'volunteer' || role === 'survey' || role === 'coordinator') {
    if (taskCandidateId) {
      const volCandId = String(user.candidateId || user.assignedCandidateId || '').trim();
      if (volCandId && !isOwnCandidate(user, taskCandidateId)) {
        const equiv = await candidatesEquivalent(pool, volCandId, taskCandidateId);
        if (!equiv) {
          return { authorized: false, status: 403, reason: 'Volunteer belongs to a different candidate scope' };
        }
      }
    }

    const callerKeys = await collectVolunteerCallerKeys(pool, user);
    if (callerKeys.ambiguous) {
      return {
        authorized: false,
        status: 409,
        code: 'AMBIGUOUS_VOLUNTEER_IDENTITY',
        reason: callerKeys.reason
      };
    }

    const asgState = await findAssignmentStateForCaller(
      pool,
      taskEntry.source,
      String(taskEntry.row.id),
      callerKeys
    );

    if (asgState.hasAnyAssignmentsForTask) {
      if (!asgState.activeAssignment) {
        return {
          authorized: false,
          status: 403,
          code: 'FORBIDDEN_UNASSIGNED_OR_REVOKED',
          reason: 'Volunteer does not have an active assignment on this task'
        };
      }
      return {
        authorized: true,
        activeAssignment: asgState.activeAssignment,
        callerKeys
      };
    }

    const uDbId = user.dbId ? String(user.dbId) : (user.id ? String(user.id) : '');
    const uUserId = String(user.userId || user.userCode || '').trim();
    const uEmail = String(user.email || '').toLowerCase().trim();

    if (taskEntry.source === 'scoped_tasks') {
      const assignedTo = String(taskEntry.row.assigned_to || '').trim();
      const assignedToId = String(taskEntry.row.assigned_to_id || '').trim();

      const match = (uEmail && (assignedTo.toLowerCase() === uEmail || assignedToId.toLowerCase() === uEmail)) ||
                    (uUserId && (assignedTo === uUserId || assignedToId === uUserId)) ||
                    (uDbId && (assignedTo === uDbId || assignedToId === uDbId));

      if (!match) {
        return { authorized: false, status: 403, reason: 'Volunteer is not assigned to this task' };
      }
      return { authorized: true, activeAssignment: null, callerKeys };
    }

    const assignedUserId = taskEntry.row.assigned_user_id !== null && taskEntry.row.assigned_user_id !== undefined
      ? String(taskEntry.row.assigned_user_id)
      : '';
    const volId = String(taskEntry.row.volunteer_id || '').trim();
    const assignedToId = String(taskEntry.row.assigned_to_id || '').trim();
    const assignedTo = String(taskEntry.row.assigned_to || '').trim();

    const match = (uDbId && (assignedUserId === uDbId || volId === uDbId || assignedToId === uDbId || assignedTo === uDbId)) ||
                  (uUserId && (volId === uUserId || assignedToId === uUserId || assignedTo === uUserId)) ||
                  (uEmail && assignedTo.toLowerCase() === uEmail);

    if (!match) {
      return { authorized: false, status: 403, reason: 'Volunteer is not assigned to this task' };
    }
    return { authorized: true, activeAssignment: null, callerKeys };
  }

  return { authorized: false, status: 403, reason: 'User role is not authorized for task operations' };
}

export function registerTaskEvidenceRoutes(app, { getDbPool, requireAuth = defaultRequireAuth, fetchImpl = global.fetch } = {}) {
  if (typeof requireAuth !== 'function') {
    throw new Error('[Batch 3.4] requireAuth middleware function is required for registerTaskEvidenceRoutes');
  }

  const getPool = () => {
    if (typeof getDbPool === 'function') return getDbPool();
    return getDbPool;
  };

  // 0. GET /api/media/config-status — Honest Cloudinary upload readiness status (never exposes apiSecret)
  app.get('/api/media/config-status', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      const creds = await resolveCloudinaryCredentials(pool);
      return res.json({
        success: true,
        configured: creds.configured,
        code: creds.configured ? 'CLOUDINARY_READY' : 'CLOUDINARY_NOT_CONFIGURED',
        cloudName: creds.configured ? creds.cloudName : null,
        maxImageBytes: DEFAULT_MAX_IMAGE_BYTES,
        maxPdfBytes: DEFAULT_MAX_PDF_BYTES,
        allowedImageFormats: ['jpg', 'jpeg', 'png', 'webp'],
        allowedRawFormats: ['pdf'],
        reason: creds.configured
          ? 'Signed Cloudinary media uploads are enabled.'
          : 'Cloudinary media credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured on the server.'
      });
    } catch (err) {
      return res.status(500).json({ success: false, configured: false, error: err.message });
    }
  });

  // 1. POST /api/media/sign — Generate Secure Cloudinary Upload Signature & Token
  app.post('/api/media/sign', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const {
        taskId,
        taskSource,
        scope = 'task',
        resourceType = 'image',
        originalFilename = 'evidence.jpg'
      } = req.body || {};

      const normalizedScope = String(scope || 'task').trim().toLowerCase();
      const isFieldActivityScope = normalizedScope === 'field_activity';

      if (!taskId && !isFieldActivityScope) {
        return res.status(400).json({ success: false, error: 'Task ID is required for evidence signing' });
      }

      const user = req.user || {};
      const callerRole = normalizeActorRole(user.role);
      const userId = user.dbId || user.userId || null;
      let taskEntry = null;

      if (taskId) {
        taskEntry = await findTaskRecord(pool, taskId, taskSource);
        if (taskEntry?.invalidSource) {
          return res.status(400).json({ success: false, code: 'INVALID_TASK_SOURCE', error: taskEntry.error });
        }
        if (taskEntry?.ambiguous) {
          return res.status(409).json({
            success: false,
            code: 'AMBIGUOUS_TASK_SOURCE',
            error: taskEntry.error,
            sources: taskEntry.sources
          });
        }
        if (!taskEntry) {
          return res.status(404).json({ success: false, error: 'Task not found in database' });
        }

        const auth = await authorizeTaskAccess(pool, user, taskEntry, 'sign');
        if (!auth.authorized) {
          return res.status(auth.status || 403).json({
            success: false,
            ...(auth.code ? { code: auth.code } : {}),
            error: auth.reason
          });
        }
      } else {
        // Standalone field activity upload scope
        const allowedFieldRoles = new Set([
          'volunteer', 'survey', 'coordinator', 'booth_incharge',
          'candidate', 'campaign_manager', 'admin', 'super_admin'
        ]);
        if (!allowedFieldRoles.has(callerRole) && !isSuperAdmin(user)) {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_FIELD_EVIDENCE_SIGN',
            error: 'Your role is not authorized to upload field activity evidence.'
          });
        }
      }

      const creds = await resolveCloudinaryCredentials(pool);
      if (!creds.configured) {
        console.error('[Batch 3.4] Media signing aborted: Cloudinary credentials are not configured.');
        return res.status(503).json({
          success: false,
          code: 'CLOUDINARY_NOT_CONFIGURED',
          error: 'Cloudinary media upload service is not configured on the server.'
        });
      }

      const timestamp = Math.round(Date.now() / 1000);
      const lowerFilename = String(originalFilename || '').toLowerCase().trim();
      const isPdf = lowerFilename.endsWith('.pdf') || resourceType === 'raw';
      if (!isPdf && resourceType === 'image') {
        const extMatch = lowerFilename.match(/\.([a-z0-9]+)$/);
        if (extMatch && !['jpg', 'jpeg', 'png', 'webp'].includes(extMatch[1])) {
          return res.status(400).json({
            success: false,
            code: 'INVALID_FILE_FORMAT',
            error: `Disallowed file extension '.${extMatch[1]}'. Allowed image formats: jpg, jpeg, png, webp, or PDF.`
          });
        }
      }

      const effectiveResourceType = isPdf ? 'raw' : 'image';
      const candScope = taskEntry?.row?.candidate_id || user.candidateId || user.assignedCandidateId || 'general';
      const folder = taskEntry
        ? `voterise/evidence/${candScope}/${taskEntry.source}_${taskEntry.row.id}`
        : `voterise/field_activity/${String(candScope).replace(/[^a-zA-Z0-9_-]/g, '_')}/${String(userId || 'vol').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const assetLeafId = `ev_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${isPdf ? '.pdf' : ''}`;
      const canonicalPublicId = buildCanonicalPublicId(folder, assetLeafId);

      // Sign using single canonical folder-prefixed public_id so Cloudinary upload & Admin API match identically
      const signParams = {
        timestamp,
        public_id: canonicalPublicId,
        ...(effectiveResourceType === 'image' ? { allowed_formats: 'jpg,jpeg,png,webp' } : {})
      };

      const signature = signUploadParams(signParams, creds.apiSecret);
      const uploadToken = generateUploadToken(
        {
          userId,
          scope: isFieldActivityScope ? 'field_activity' : 'task',
          candidateId: candScope ? String(candScope) : null,
          taskSource: taskEntry ? taskEntry.source : null,
          taskId: taskEntry ? String(taskEntry.row.id) : null,
          folder,
          publicId: canonicalPublicId,
          resourceType: effectiveResourceType,
          exp: Date.now() + 15 * 60 * 1000
        },
        TOKEN_SECRET
      );

      const uploadUrl = `https://api.cloudinary.com/v1_1/${creds.cloudName}/${effectiveResourceType}/upload`;

      return res.json({
        success: true,
        scope: isFieldActivityScope ? 'field_activity' : 'task',
        cloudName: creds.cloudName,
        apiKey: creds.apiKey,
        timestamp,
        signature,
        folder,
        publicId: canonicalPublicId,
        resourceType: effectiveResourceType,
        uploadUrl,
        uploadToken,
        maxBytes: effectiveResourceType === 'raw' ? DEFAULT_MAX_PDF_BYTES : DEFAULT_MAX_IMAGE_BYTES
      });
    } catch (err) {
      console.error('Error signing upload:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. POST /api/media/complete — Verify with Cloudinary Admin API & Persist Uploaded Evidence
  app.post('/api/media/complete', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const { uploadToken, publicId, resourceType = 'image', format, bytes, originalFilename } = req.body || {};
      if (!uploadToken || !publicId) {
        return res.status(400).json({ success: false, error: 'Missing required upload completion parameters' });
      }

      const tokenPayload = verifyUploadToken(uploadToken, TOKEN_SECRET);
      if (!tokenPayload) {
        return res.status(403).json({ success: false, error: 'Invalid or expired upload verification token' });
      }

      const { scope: tokenScope = 'task', taskSource, taskId, userId, candidateId: tokenCandidateId, folder, publicId: rawExpectedPublicId } = tokenPayload;
      const isStandaloneFieldActivity = tokenScope === 'field_activity' && !taskId;
      const expectedPublicId = normalizeCloudinaryPublicId(rawExpectedPublicId);
      const normalizedSubmittedPublicId = normalizeCloudinaryPublicId(publicId);

      if (!expectedPublicId || !folder || normalizedSubmittedPublicId !== expectedPublicId || !normalizedSubmittedPublicId.startsWith(`${normalizeCloudinaryPublicId(folder)}/`)) {
        return res.status(403).json({ success: false, error: 'Public ID or folder mismatch with upload token' });
      }

      const user = req.user || {};
      if (userId && !isSuperAdmin(user)) {
        const callerId = user.dbId ? String(user.dbId) : String(user.userId || '');
        if (callerId && callerId !== String(userId)) {
          return res.status(403).json({ success: false, error: 'Authenticated user does not match upload token owner' });
        }
      }

      let taskEntry = null;
      let auth = { authorized: true, activeAssignment: null };
      if (!isStandaloneFieldActivity) {
        taskEntry = await findTaskRecord(pool, taskId, taskSource);
        if (!taskEntry || taskEntry.source !== taskSource) {
          return res.status(404).json({ success: false, error: 'Associated task no longer exists' });
        }

        auth = await authorizeTaskAccess(pool, user, taskEntry, 'complete');
        if (!auth.authorized) {
          return res.status(auth.status || 403).json({
            success: false,
            ...(auth.code ? { code: auth.code } : {}),
            error: auth.reason
          });
        }

        // Idempotency: If this public_id has already been verified and persisted, return existing normalized row
        const existingRes = await pool.query(
          'SELECT * FROM task_evidence WHERE public_id = $1 LIMIT 1;',
          [expectedPublicId]
        );
        if (existingRes.rows && existingRes.rows[0]) {
          return res.json({
            success: true,
            idempotent: true,
            evidence: formatEvidenceRow(existingRes.rows[0])
          });
        }
      } else {
        const caps = await getSchemaCapabilities(pool);
        if (caps.hasFieldActivityEvidenceTable) {
          const existingFieldRes = await pool.query(
            'SELECT * FROM field_activity_evidence WHERE public_id = $1 LIMIT 1;',
            [expectedPublicId]
          ).catch(() => ({ rows: [] }));
          if (existingFieldRes.rows && existingFieldRes.rows[0]) {
            const row = existingFieldRes.rows[0];
            return res.json({
              success: true,
              idempotent: true,
              persistedInEvidenceTable: true,
              evidence: {
                id: row.id,
                scope: 'field_activity',
                fieldActivityId: row.field_activity_id || null,
                publicId: row.public_id,
                secureUrl: row.secure_url,
                resourceType: row.resource_type,
                format: row.format,
                bytes: Number(row.bytes || 0),
                originalFilename: row.original_filename,
                uploadedByUserId: row.uploaded_by_user_id,
                createdAt: row.created_at
              }
            });
          }
        }
      }

      const creds = await resolveCloudinaryCredentials(pool);
      if (!creds.configured) {
        console.error('[Batch 3.4] Media completion aborted: Cloudinary credentials are not configured.');
        return res.status(503).json({
          success: false,
          code: 'CLOUDINARY_NOT_CONFIGURED',
          error: 'Cloudinary media verification service is not configured on the server.'
        });
      }

      const effectiveResourceType = tokenPayload.resourceType || resourceType || 'image';
      const encodedPublicId = encodeURIComponent(expectedPublicId).replace(/%2F/g, '/');
      const adminApiUrl = `https://api.cloudinary.com/v1_1/${creds.cloudName}/resources/${effectiveResourceType}/upload/${encodedPublicId}`;
      const basicAuth = Buffer.from(`${creds.apiKey}:${creds.apiSecret}`).toString('base64');

      let verifiedAsset = null;
      try {
        const verifyRes = await fetchImpl(adminApiUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${basicAuth}`
          }
        });
        if (!verifyRes.ok) {
          return res.status(400).json({
            success: false,
            error: `Cloudinary asset verification failed (HTTP ${verifyRes.status}). Asset does not exist or credentials invalid.`
          });
        }
        verifiedAsset = await verifyRes.json();
      } catch (fetchErr) {
        return res.status(400).json({
          success: false,
          error: `Cloudinary asset verification request failed: ${fetchErr.message}`
        });
      }

      if (!verifiedAsset || (!verifiedAsset.public_id && !verifiedAsset.secure_url)) {
        return res.status(400).json({
          success: false,
          error: 'Cloudinary asset verification failed: invalid asset response'
        });
      }

      // Verify exact public_id, folder, and resource_type returned by Cloudinary Admin API
      const returnedPublicId = normalizeCloudinaryPublicId(verifiedAsset.public_id || '');
      if (!returnedPublicId || returnedPublicId !== expectedPublicId) {
        return res.status(400).json({
          success: false,
          error: 'Cloudinary asset verification failed: returned public_id does not match signed publicId'
        });
      }

      if (verifiedAsset.asset_folder && normalizeCloudinaryPublicId(verifiedAsset.asset_folder) !== normalizeCloudinaryPublicId(folder)) {
        return res.status(400).json({
          success: false,
          error: 'Cloudinary asset verification failed: folder mismatch'
        });
      }

      if (verifiedAsset.resource_type && String(verifiedAsset.resource_type).toLowerCase() !== effectiveResourceType) {
        return res.status(400).json({
          success: false,
          error: 'Cloudinary asset verification failed: resource type mismatch'
        });
      }

      // Validate format and size from Cloudinary verified asset
      const assetFormat = String(verifiedAsset.format || format || (originalFilename?.endsWith('.pdf') ? 'pdf' : 'jpg')).toLowerCase();
      if (effectiveResourceType === 'image' && !['jpg', 'jpeg', 'png', 'webp'].includes(assetFormat)) {
        return res.status(400).json({
          success: false,
          error: `Disallowed format '${assetFormat}' for image evidence. Allowed: jpg, jpeg, png, webp.`
        });
      }
      if (effectiveResourceType === 'raw' && assetFormat !== 'pdf' && !String(originalFilename).toLowerCase().endsWith('.pdf')) {
        return res.status(400).json({
          success: false,
          error: 'Disallowed file type for raw evidence. Only PDF documents are allowed.'
        });
      }

      const assetBytes = Number(verifiedAsset.bytes || bytes || 0);
      const maxAllowed = effectiveResourceType === 'raw' ? DEFAULT_MAX_PDF_BYTES : DEFAULT_MAX_IMAGE_BYTES;
      if (assetBytes <= 0 || assetBytes > maxAllowed) {
        return res.status(400).json({
          success: false,
          error: `File size (${assetBytes} bytes) exceeds limit of ${maxAllowed} bytes or is invalid.`
        });
      }

      // Require HTTPS URL from trusted Cloudinary CDN host (reject http://, javascript:, external hosts)
      const verifiedSecureUrl = verifiedAsset.secure_url;
      if (!isTrustedCloudinaryUrl(verifiedSecureUrl)) {
        return res.status(400).json({
          success: false,
          error: 'Cloudinary verification failed: asset URL must be an HTTPS URL served from cloudinary.com'
        });
      }

      const evidenceId = `${isStandaloneFieldActivity ? 'fevid' : 'evid'}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const cleanOriginalFilename = originalFilename || verifiedAsset.original_filename || 'evidence_file';

      if (isStandaloneFieldActivity) {
        const caps = await getSchemaCapabilities(pool);
        if (caps.hasFieldActivityEvidenceTable) {
          const insFieldRes = await pool.query(
            `INSERT INTO field_activity_evidence (
              id, candidate_id, volunteer_id, public_id, secure_url, resource_type, format, bytes, original_filename, uploaded_by_user_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *;`,
            [
              evidenceId,
              tokenCandidateId || user.candidateId || null,
              user.userId || String(userId || ''),
              expectedPublicId,
              verifiedSecureUrl,
              effectiveResourceType,
              assetFormat,
              assetBytes,
              cleanOriginalFilename,
              /^\d+$/.test(String(userId || '')) ? Number(userId) : null
            ]
          );
          const row = insFieldRes.rows[0];
          return res.json({
            success: true,
            persistedInEvidenceTable: true,
            evidence: {
              id: row.id,
              scope: 'field_activity',
              fieldActivityId: row.field_activity_id || null,
              publicId: row.public_id,
              secureUrl: row.secure_url,
              resourceType: row.resource_type,
              format: row.format,
              bytes: Number(row.bytes || 0),
              originalFilename: row.original_filename,
              uploadedByUserId: row.uploaded_by_user_id,
              createdAt: row.created_at
            }
          });
        }

        // Fallback when field_activity_evidence table is awaiting migration: return Cloudinary-verified metadata only
        return res.json({
          success: true,
          persistedInEvidenceTable: false,
          evidence: {
            id: evidenceId,
            scope: 'field_activity',
            taskSource: null,
            taskId: null,
            publicId: expectedPublicId,
            secureUrl: verifiedSecureUrl,
            resourceType: effectiveResourceType,
            format: assetFormat,
            bytes: assetBytes,
            originalFilename: cleanOriginalFilename,
            uploadedByUserId: userId || null,
            createdAt: new Date().toISOString()
          }
        });
      }

      const insertRes = await pool.query(
        `INSERT INTO task_evidence (
          id, task_source, task_id, public_id, secure_url, resource_type, format, bytes, original_filename, uploaded_by_user_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *;`,
        [
          evidenceId,
          taskSource,
          String(taskId),
          expectedPublicId,
          verifiedSecureUrl,
          effectiveResourceType,
          assetFormat,
          assetBytes,
          cleanOriginalFilename,
          userId || null
        ]
      );

      let persistedRow = insertRes.rows[0];
      if (auth.activeAssignment?.id) {
        const asgEvUpd = await pool.query(
          `UPDATE task_evidence SET assignment_id = $1 WHERE id = $2 RETURNING *;`,
          [auth.activeAssignment.id, evidenceId]
        );
        if (asgEvUpd?.rows?.[0]) {
          persistedRow = asgEvUpd.rows[0];
        }
      }

      return res.json({
        success: true,
        evidence: formatEvidenceRow(persistedRow)
      });
    } catch (err) {
      console.error('Error completing evidence upload:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. POST /api/volunteer/tasks/:id/submit & /api/tasks/:id/submit — Transactional Task Submission
  const handleTaskSubmission = async (req, res) => {
    const dbPool = getPool();
    if (!dbPool) return res.status(500).json({ success: false, error: 'Database unavailable' });
    const client = await dbPool.connect();
    try {
      await client.query('BEGIN');
      const pool = client;

      const taskId = req.params.id;
      const {
        taskSource: bodyTaskSource,
        completionNotes,
        totalDoorsClaimed,
        evidenceIds = [],
        attendanceId = null,
        fieldActivityId = null
      } = req.body || {};
      const requestedSource = bodyTaskSource ?? req.query?.taskSource;
      const user = req.user || {};
      const userId = user.dbId || user.userId || null;

      const taskEntry = await findTaskRecord(pool, taskId, requestedSource);
      if (taskEntry?.invalidSource) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, code: 'INVALID_TASK_SOURCE', error: taskEntry.error });
      }
      if (taskEntry?.ambiguous) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          code: 'AMBIGUOUS_TASK_SOURCE',
          error: taskEntry.error,
          sources: taskEntry.sources
        });
      }
      if (!taskEntry) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Task not found' });
      }

      const auth = await authorizeTaskAccess(pool, user, taskEntry, 'submit');
      if (!auth.authorized) {
        await client.query('ROLLBACK');
        return res.status(auth.status || 403).json({
          success: false,
          ...(auth.code ? { code: auth.code } : {}),
          error: auth.reason
        });
      }

      const effectiveRole = user.role || 'volunteer';

      // Batch 4 Multi-Volunteer Path: volunteer operates strictly on their own individual assignment
      if (auth.activeAssignment?.id) {
        if (Array.isArray(evidenceIds) && evidenceIds.length > 0) {
          const evCheck = await pool.query(
            `SELECT id, uploaded_by_user_id, assignment_id FROM task_evidence WHERE task_source = $1 AND task_id = $2 AND id = ANY($3);`,
            [taskEntry.source, String(taskEntry.row.id), evidenceIds]
          );
          const callerDbNum = /^\d+$/.test(String(userId || '')) ? Number(userId) : null;
          const allOwned = evCheck.rows.length === evidenceIds.length && evCheck.rows.every(ev =>
            ev.assignment_id === auth.activeAssignment.id ||
            (!ev.assignment_id && callerDbNum !== null && Number(ev.uploaded_by_user_id) === callerDbNum)
          );
          if (!allOwned) {
            await client.query('ROLLBACK');
            return res.status(403).json({
              success: false,
              error: 'One or more evidence items do not belong to your active task assignment.'
            });
          }
        }

        const currentAsgStatus = normalizeTaskStatus(auth.activeAssignment.status) || 'Assigned';
        const targetSubmitStatus = currentAsgStatus === 'Correction Required' ? 'Resubmitted' : 'Submitted for Review';
        if (!canTransitionTaskStatus(currentAsgStatus, targetSubmitStatus, effectiveRole)) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            code: 'INVALID_TASK_TRANSITION',
            error: `Cannot transition assignment from '${currentAsgStatus}' to '${targetSubmitStatus}'`
          });
        }

        const verRes = await pool.query(
          `SELECT COALESCE(MAX(submission_version), 0)::int AS max_ver FROM task_submissions WHERE task_source = $1 AND task_id = $2 AND assignment_id = $3;`,
          [taskEntry.source, String(taskEntry.row.id), auth.activeAssignment.id]
        ).catch(() => ({ rows: [{ max_ver: 0 }] }));
        const nextVersion = Number(verRes?.rows?.[0]?.max_ver || 0) + 1;
        const campaignIdVal = auth.activeAssignment.campaign_id || taskEntry.row.campaign_id_str || taskEntry.row.campaign_id || null;
        const parentTaskIdVal = taskEntry.row.parent_task_id || null;

        const submissionId = `sub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const doorsCount = Number(totalDoorsClaimed) || Number(auth.activeAssignment.completed_metric) || 0;

        await pool.query(
          `INSERT INTO task_submissions (
            id, task_source, task_id, assignment_id, submitted_by_user_id, completion_notes, total_doors_claimed, status_transitioned_to,
            campaign_id, parent_task_id, attendance_id, field_activity_id, submission_version
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13);`,
          [
            submissionId,
            taskEntry.source,
            String(taskEntry.row.id),
            auth.activeAssignment.id,
            userId || null,
            completionNotes || 'Task submitted for review with attached evidence.',
            doorsCount,
            targetSubmitStatus,
            campaignIdVal ? String(campaignIdVal) : null,
            parentTaskIdVal ? String(parentTaskIdVal) : null,
            attendanceId ? String(attendanceId) : null,
            fieldActivityId ? String(fieldActivityId) : null,
            nextVersion
          ]
        );

        if (Array.isArray(evidenceIds) && evidenceIds.length > 0) {
          await pool.query(
            `UPDATE task_evidence
             SET submission_id = COALESCE(submission_id, $1),
                 assignment_id = COALESCE(assignment_id, $5)
             WHERE task_source = $2 AND task_id = $3 AND id = ANY($4);`,
            [submissionId, taskEntry.source, String(taskEntry.row.id), evidenceIds, auth.activeAssignment.id]
          );
        }

        const { assignment, summary } = await updateIndividualAssignmentStatus(
          pool,
          user,
          taskEntry,
          auth.activeAssignment.id,
          targetSubmitStatus,
          {
            notes: completionNotes || null,
            completedMetric: doorsCount
          }
        );

        let updatedTask = taskEntry.row;
        if (taskEntry.source === 'scoped_tasks') {
          const updMetric = await pool.query(
            `UPDATE scoped_tasks
             SET completed_doors = GREATEST(completed_doors, $1),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *;`,
            [doorsCount, taskEntry.row.id]
          );
          if (updMetric?.rows?.[0]) updatedTask = updMetric.rows[0];
        } else {
          const updMetric = await pool.query(
            `UPDATE tasks
             SET completed_metric = GREATEST(completed_metric, $1),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *;`,
            [doorsCount, taskEntry.row.id]
          );
          if (updMetric?.rows?.[0]) updatedTask = updMetric.rows[0];
        }

        await client.query('COMMIT');

        const [evRes, subRes] = await Promise.all([
          pool.query(
            `SELECT * FROM task_evidence WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
            [taskEntry.source, String(taskEntry.row.id)]
          ),
          pool.query(
            `SELECT * FROM task_submissions WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
            [taskEntry.source, String(taskEntry.row.id)]
          )
        ]);

        const callerDbNum = /^\d+$/.test(String(userId || '')) ? Number(userId) : null;
        const ownEv = (evRes.rows || []).filter(ev =>
          ev.assignment_id === auth.activeAssignment.id ||
          (!ev.assignment_id && callerDbNum !== null && Number(ev.uploaded_by_user_id) === callerDbNum)
        );
        const ownSubs = (subRes.rows || []).filter(sub =>
          sub.assignment_id === auth.activeAssignment.id ||
          (!sub.assignment_id && callerDbNum !== null && Number(sub.submitted_by_user_id) === callerDbNum)
        );

        return res.json({
          success: true,
          assignment,
          summary,
          task: {
            ...updatedTask,
            source: taskEntry.source,
            status: assignment.status,
            taskStatus: normalizeTaskStatus(updatedTask?.status) || assignment.status,
            myAssignment: assignment,
            myAssignmentId: assignment.id,
            evidence: ownEv.map(formatEvidenceRow),
            submissions: ownSubs.map(formatSubmissionRow)
          }
        });
      }

      // Legacy single-assignee path (when task has no Batch 4 task_assignments rows)
      const currentStatus = normalizeTaskStatus(taskEntry.row.status) || 'Pending';
      const targetSubmitStatus = currentStatus === 'Correction Required' ? 'Resubmitted' : 'Submitted for Review';

      if (!canTransitionTaskStatus(currentStatus, targetSubmitStatus, effectiveRole)) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          code: 'INVALID_TASK_TRANSITION',
          error: `Cannot transition task from '${currentStatus}' to '${targetSubmitStatus}'`
        });
      }

      // Verify evidence items belong strictly to this (task_source, task_id)
      if (Array.isArray(evidenceIds) && evidenceIds.length > 0) {
        const evCheck = await pool.query(
          `SELECT id FROM task_evidence WHERE task_source = $1 AND task_id = $2 AND id = ANY($3);`,
          [taskEntry.source, String(taskEntry.row.id), evidenceIds]
        );
        if (evCheck.rows.length !== evidenceIds.length) {
          await client.query('ROLLBACK');
          return res.status(403).json({
            success: false,
            error: 'One or more evidence items do not belong to this task or were not verified.'
          });
        }
      }

      const verRes = await pool.query(
        `SELECT COALESCE(MAX(submission_version), 0)::int AS max_ver FROM task_submissions WHERE task_source = $1 AND task_id = $2;`,
        [taskEntry.source, String(taskEntry.row.id)]
      ).catch(() => ({ rows: [{ max_ver: 0 }] }));
      const nextVersion = Number(verRes?.rows?.[0]?.max_ver || 0) + 1;
      const campaignIdVal = taskEntry.row.campaign_id_str || taskEntry.row.campaign_id || null;
      const parentTaskIdVal = taskEntry.row.parent_task_id || null;

      const submissionId = `sub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const doorsCount = Number(totalDoorsClaimed) || Number(taskEntry.row.completed_doors) || Number(taskEntry.row.completed_metric) || 0;

      // Insert immutable submission record
      await pool.query(
        `INSERT INTO task_submissions (
          id, task_source, task_id, submitted_by_user_id, completion_notes, total_doors_claimed, status_transitioned_to,
          campaign_id, parent_task_id, attendance_id, field_activity_id, submission_version
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);`,
        [
          submissionId,
          taskEntry.source,
          String(taskEntry.row.id),
          userId || null,
          completionNotes || 'Task submitted for review with attached evidence.',
          doorsCount,
          targetSubmitStatus,
          campaignIdVal ? String(campaignIdVal) : null,
          parentTaskIdVal ? String(parentTaskIdVal) : null,
          attendanceId ? String(attendanceId) : null,
          fieldActivityId ? String(fieldActivityId) : null,
          nextVersion
        ]
      );

      // Link evidence items strictly within the same (task_source, task_id)
      if (Array.isArray(evidenceIds) && evidenceIds.length > 0) {
        await pool.query(
          `UPDATE task_evidence SET submission_id = COALESCE(submission_id, $1) WHERE task_source = $2 AND task_id = $3 AND id = ANY($4);`,
          [submissionId, taskEntry.source, String(taskEntry.row.id), evidenceIds]
        );
      }

      // Update task status in authoritative table (mirroring ONLY within same candidate scope)
      let updatedTask = null;
      if (taskEntry.source === 'scoped_tasks') {
        const updateRes = await pool.query(
          `UPDATE scoped_tasks
           SET status = $4,
               submission_notes = COALESCE($1, submission_notes),
               completed_doors = GREATEST(completed_doors, $2),
               progress_pct = CASE WHEN total_doors > 0 THEN LEAST(100, ROUND((GREATEST(completed_doors, $2)::NUMERIC / total_doors) * 100)) ELSE progress_pct END,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [completionNotes || null, doorsCount, taskEntry.row.id, targetSubmitStatus]
        );
        updatedTask = updateRes.rows[0];

        if (taskEntry.row.candidate_id) {
          try {
            await pool.query(
              `UPDATE tasks SET status = $4, completion_notes = COALESCE($1, completion_notes), updated_at = CURRENT_TIMESTAMP WHERE task_code = $2 AND candidate_id = $3;`,
              [completionNotes || null, String(taskEntry.row.id), taskEntry.row.candidate_id, targetSubmitStatus]
            );
          } catch (_) {}
        }
      } else {
        const updateRes = await pool.query(
          `UPDATE tasks
           SET status = $4,
               completion_notes = COALESCE($1, completion_notes),
               completed_metric = GREATEST(completed_metric, $2),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [completionNotes || null, doorsCount, taskEntry.row.id, targetSubmitStatus]
        );
        updatedTask = updateRes.rows[0];

        if (updatedTask?.task_code && updatedTask?.candidate_id) {
          try {
            await pool.query(
              `UPDATE scoped_tasks SET status = $4, submission_notes = COALESCE($1, submission_notes), updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND candidate_id = $3;`,
              [completionNotes || null, updatedTask.task_code, updatedTask.candidate_id, targetSubmitStatus]
            );
          } catch (_) {}
        }
      }

      await client.query('COMMIT');

      // Fetch all evidence & submissions strictly for (task_source, task_id)
      const evRes = await pool.query(
        `SELECT * FROM task_evidence WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
        [taskEntry.source, String(taskEntry.row.id)]
      );
      const subRes = await pool.query(
        `SELECT * FROM task_submissions WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
        [taskEntry.source, String(taskEntry.row.id)]
      );

      return res.json({
        success: true,
        task: {
          ...updatedTask,
          source: taskEntry.source,
          status: targetSubmitStatus,
          evidence: (evRes.rows || []).map(formatEvidenceRow),
          submissions: (subRes.rows || []).map(formatSubmissionRow)
        }
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error submitting task:', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      client.release();
    }
  };

  app.post('/api/volunteer/tasks/:id/submit', requireAuth, handleTaskSubmission);
  app.post('/api/tasks/:id/submit', requireAuth, handleTaskSubmission);

  // 4. GET /api/volunteer/tasks/:id/evidence & /api/tasks/:id/evidence — Retrieve Task Evidence & Submissions
  const getTaskEvidenceHandler = async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const taskId = req.params.id;
      const requestedSource = req.query?.taskSource;
      const taskEntry = await findTaskRecord(pool, taskId, requestedSource);

      if (taskEntry?.invalidSource) {
        return res.status(400).json({ success: false, code: 'INVALID_TASK_SOURCE', error: taskEntry.error });
      }
      if (taskEntry?.ambiguous) {
        return res.status(409).json({
          success: false,
          code: 'AMBIGUOUS_TASK_SOURCE',
          error: taskEntry.error,
          sources: taskEntry.sources
        });
      }
      if (!taskEntry) {
        return res.status(404).json({ success: false, error: 'Task not found' });
      }

      const user = req.user || {};
      const auth = await authorizeTaskAccess(pool, user, taskEntry, 'evidence');
      if (!auth.authorized) {
        return res.status(auth.status || 403).json({
          success: false,
          ...(auth.code ? { code: auth.code } : {}),
          error: auth.reason
        });
      }

      const evRes = await pool.query(
        `SELECT * FROM task_evidence WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
        [taskEntry.source, String(taskEntry.row.id)]
      );
      const subRes = await pool.query(
        `SELECT * FROM task_submissions WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
        [taskEntry.source, String(taskEntry.row.id)]
      );

      let evRows = evRes.rows || [];
      let subRows = subRes.rows || [];

      const callerRole = String(user.role || '').toLowerCase().trim();
      if (callerRole === 'volunteer' || callerRole === 'survey' || callerRole === 'coordinator') {
        const callerDbRaw = user.dbId ?? user.id ?? user.userId ?? '';
        const callerDbNum = /^\d+$/.test(String(callerDbRaw)) ? Number(callerDbRaw) : null;
        if (auth.activeAssignment?.id) {
          evRows = evRows.filter(ev =>
            ev.assignment_id === auth.activeAssignment.id ||
            (!ev.assignment_id && callerDbNum !== null && Number(ev.uploaded_by_user_id) === callerDbNum)
          );
          subRows = subRows.filter(sub =>
            sub.assignment_id === auth.activeAssignment.id ||
            (!sub.assignment_id && callerDbNum !== null && Number(sub.submitted_by_user_id) === callerDbNum)
          );
        } else if (callerDbNum !== null) {
          evRows = evRows.filter(ev => !ev.assignment_id && (!ev.uploaded_by_user_id || Number(ev.uploaded_by_user_id) === callerDbNum));
          subRows = subRows.filter(sub => !sub.assignment_id && (!sub.submitted_by_user_id || Number(sub.submitted_by_user_id) === callerDbNum));
        }
      }

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        ...(auth.activeAssignment ? { myAssignment: formatAssignmentRow(auth.activeAssignment) } : {}),
        evidence: evRows.map(formatEvidenceRow),
        submissions: subRows.map(formatSubmissionRow)
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  app.get('/api/volunteer/tasks/:id/evidence', requireAuth, getTaskEvidenceHandler);
  app.get('/api/tasks/:id/evidence', requireAuth, getTaskEvidenceHandler);
}
