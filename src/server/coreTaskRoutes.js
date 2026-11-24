/**
 * Core Tasks REST API (/api/tasks*)
 * Neon PostgreSQL - Transactional Task Lifecycle, Bulk Import & Bulk Status Update
 */

import * as XLSX from 'xlsx';
import {
  requireAuth,
  isSuperAdmin,
  isOwnCandidate,
  isOwnCampaign,
  isOwnWard,
  isOwnBooth,
  resolveCanonicalCandidateId
} from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import {
  resolveStrictManagerContext,
  authorizeCampaignManagerForTask,
  authorizeAdminForTask,
  candidatesEquivalent,
  campaignScopeMatches,
  operationalScopeCoversTask
} from './cmScopeAuth.js';
import {
  normalizeTaskStatus,
  isValidTaskStatus,
  TERMINAL_STATUSES,
  CANONICAL_TASK_STATUSES,
  isTaskOverdue,
  validateTaskTransition,
  normalizeActorRole
} from '../utils/canonicalTaskStatus.js';
import {
  attachAssignmentsToTasks,
  assignVolunteersToTask,
  resolveAndVerifyVolunteerTarget,
  collectVolunteerCallerKeys,
  fetchVolunteerBatch4TaskRecords,
  findAssignmentStateForCaller,
  updateIndividualAssignmentStatus,
  formatAssignmentRow
} from './taskAssignmentService.js';
import { findTaskRecord } from './taskEvidenceRoutes.js';

async function resolveCoreTaskEntryOrRespond(pool, res, rawTaskId, rawTaskSource) {
  const entry = await findTaskRecord(pool, rawTaskId, rawTaskSource);
  if (entry?.invalidSource) {
    res.status(400).json({ success: false, code: 'INVALID_TASK_SOURCE', error: entry.error });
    return null;
  }
  if (entry?.ambiguous) {
    res.status(409).json({
      success: false,
      code: 'AMBIGUOUS_TASK_SOURCE',
      error: entry.error,
      sources: entry.sources
    });
    return null;
  }
  if (!entry) {
    res.status(404).json({ success: false, code: 'TASK_NOT_FOUND', error: `Task not found with identifier ${rawTaskId}` });
    return null;
  }
  return entry;
}

function isLegacyVolunteerMatch(existingTask, source, callerKeys, vId) {
  if (!existingTask) return false;
  const email = callerKeys?.userEmail || '';
  const keys = callerKeys?.keys || new Set();
  const uIdNum = callerKeys?.dbUserIdNum ?? null;
  const taskAssignedTo = String(existingTask.assigned_to || '').trim();
  const taskAssignedToLower = taskAssignedTo.toLowerCase();

  if (source === 'scoped_tasks') {
    if (!taskAssignedTo) return false;
    return Boolean((email && taskAssignedToLower === email) || keys.has(taskAssignedTo));
  }

  return (
    (uIdNum !== null && existingTask.assigned_user_id === uIdNum) ||
    (keys.size > 0 && (
      keys.has(String(existingTask.volunteer_id || '')) ||
      keys.has(String(existingTask.assigned_to_id || '')) ||
      keys.has(String(existingTask.assigned_user_id || ''))
    )) ||
    (vId !== '' && (
      String(existingTask.volunteer_id || '') === vId ||
      String(existingTask.assigned_to_id || '') === vId
    )) ||
    (email !== '' && taskAssignedToLower === email)
  );
}

async function resolveVolunteerIdStrict(db, uEmail, uId) {
  const res = await db.query(
    `SELECT id FROM volunteers WHERE ($1 <> '' AND LOWER(email) = $1) OR ($2 <> '' AND (user_id = $2 OR CAST(id AS TEXT) = $2));`,
    [uEmail || '', uId || '']
  );
  const rows = res?.rows || [];
  if (rows.length === 0) return { volunteerId: '', ambiguous: false };
  const distinctIds = Array.from(new Set(rows.map(r => String(r.id)).filter(Boolean)));
  if (distinctIds.length > 1) {
    return { volunteerId: '', ambiguous: true, count: distinctIds.length };
  }
  return { volunteerId: distinctIds[0] || '', ambiguous: false };
}

export function registerCoreTaskRoutes(app, { getDbPool }) {
  // --------------------------------------------------------------------------
  // GET /api/tasks
  // --------------------------------------------------------------------------
  app.get('/api/tasks', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      if (!isSuper) {
        const reqCand = req.query.candidateId || req.query.candidate_id;
        const reqCamp = req.query.campaignId || req.query.campaign_id;

        if (reqCand && !isOwnCandidate(user, reqCand)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate's tasks (${reqCand}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (reqCamp && !isOwnCampaign(user, reqCamp)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign's tasks (${reqCamp}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      }

      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const userCandRaw = user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : null);
      const userCandCanonical = userCandRaw ? (resolveCanonicalCandidateId(userCandRaw, user.email) || String(userCandRaw)) : null;

      if (!isSuper && role !== 'volunteer' && role !== 'survey' && !userCandCanonical) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Authenticated user lacks valid candidate or campaign scope.',
          code: 'FORBIDDEN_CANDIDATE_CONTEXT'
        });
      }

      let sql = "SELECT * FROM tasks WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror'";
      const params = [];

      const reqCand = req.query.candidateId || req.query.candidate_id;
      const effectiveCand = reqCand || (!isSuper ? userCandCanonical : null);

      if (effectiveCand && (isSuper || (role !== 'volunteer' && role !== 'survey'))) {
        const resolved = await resolveCanonicalCandidate(pool, effectiveCand);
        const candAliases = Array.from(new Set([
          ...(resolved?.allIdentifiers || []),
          String(effectiveCand)
        ].filter(Boolean)));
        params.push(candAliases);
        sql += ` AND candidate_id = ANY($${params.length})`;
      }

      if (!isSuper) {
        if (role === 'coordinator') {
          if (user.assignedWard) {
            params.push(`%${user.assignedWard}%`);
            sql += ` AND (ward ILIKE $${params.length} OR ac_name ILIKE $${params.length})`;
          }
        } else if (role === 'booth_incharge' || role === 'booth_captain') {
          if (user.assignedBooth || user.assignedBoothId) {
            const bTarget = user.assignedBooth || user.assignedBoothId;
            params.push(`%${bTarget}%`);
            sql += ` AND (assigned_booth ILIKE $${params.length} OR booth_code ILIKE $${params.length})`;
          }
        } else if (role === 'volunteer' || role === 'survey') {
          if (userCandCanonical) {
            const resolved = await resolveCanonicalCandidate(pool, userCandCanonical);
            const candAliases = Array.from(new Set([
              ...(resolved?.allIdentifiers || []),
              String(userCandCanonical)
            ].filter(Boolean)));
            params.push(candAliases);
            sql += ` AND candidate_id = ANY($${params.length})`;
          }

          const uId = String(user.userId || user.dbId || '');
          const uIdNum = typeof user.dbId === 'number' ? user.dbId : (parseInt(user.dbId, 10) || null);
          const uCode = user.userId || '';
          const uEmail = (user.email || '').trim().toLowerCase();

          let vId = '';
          try {
            const vRes = await resolveVolunteerIdStrict(pool, uEmail, uId);
            if (vRes.ambiguous) {
              return res.status(409).json({
                success: false,
                error: 'Conflict: Ambiguous volunteer identity detected across multiple records.',
                code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
              });
            }
            vId = vRes.volunteerId;
          } catch (_) {}

          params.push(uIdNum);
          params.push(uId);
          params.push(uCode);
          params.push(vId);
          sql += ` AND (
            ($${params.length - 3}::integer IS NOT NULL AND assigned_user_id = $${params.length - 3}::integer)
            OR ($${params.length - 2} <> '' AND (volunteer_id = $${params.length - 2} OR assigned_to_id = $${params.length - 2}))
            OR ($${params.length - 1} <> '' AND (volunteer_id = $${params.length - 1} OR assigned_to_id = $${params.length - 1}))
            OR ($${params.length} <> '' AND (volunteer_id = $${params.length} OR assigned_to_id = $${params.length}))
          )`;
        }
      }

      if (req.query.actionType) {
        params.push(req.query.actionType);
        sql += ` AND action_type = $${params.length}`;
      }
      if (req.query.status) {
        const normFilter = normalizeTaskStatus(String(req.query.status));
        params.push(normFilter || req.query.status);
        sql += ` AND status = $${params.length}`;
      }
      if (req.query.priority) {
        params.push(req.query.priority);
        sql += ` AND priority = $${params.length}`;
      }

      sql += ' ORDER BY created_at DESC;';

      const dbRes = await pool.query(sql, params);
      let rawTaskRows = dbRes.rows || [];

      let batch4TasksById = new Map();
      let revokedTaskKeys = new Set();

      if (!isSuper && (role === 'volunteer' || role === 'survey')) {
        try {
          const callerKeys = await collectVolunteerCallerKeys(pool, user);
          if (callerKeys.ambiguous) {
            return res.status(409).json({
              success: false,
              error: `Conflict: ${callerKeys.reason}`,
              code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
            });
          }
          const candAliasesForVol = userCandCanonical
            ? Array.from(new Set([...((await resolveCanonicalCandidate(pool, userCandCanonical).catch(() => null))?.allIdentifiers || []), String(userCandCanonical)].filter(Boolean)))
            : [];
          const b4 = await fetchVolunteerBatch4TaskRecords(pool, callerKeys, candAliasesForVol);
          revokedTaskKeys = b4.revokedKeys || new Set();
          for (const entry of (b4.tasks || [])) {
            if (entry?.row?.id !== undefined && entry?.row?.id !== null) {
              batch4TasksById.set(String(entry.row.id), entry);
            }
          }
        } catch (_) {}

        // Filter out legacy rows explicitly revoked (Reassigned/Cancelled) for this volunteer
        rawTaskRows = rawTaskRows.filter(r => !revokedTaskKeys.has(`tasks::${String(r.id)}`));

        // Merge any Batch 4 assigned rows not captured by legacy WHERE clause
        const existingIds = new Set(rawTaskRows.map(r => String(r.id)));
        for (const [tid, entry] of batch4TasksById.entries()) {
          if (!existingIds.has(tid)) {
            const r = entry.row;
            if (req.query.actionType && r.action_type !== req.query.actionType) continue;
            if (req.query.priority && r.priority !== req.query.priority) continue;
            if (req.query.status) {
              const normF = normalizeTaskStatus(String(req.query.status));
              if (normalizeTaskStatus(entry.assignment?.status || r.status) !== (normF || req.query.status)) continue;
            }
            rawTaskRows.push(r);
          }
        }
      }

      if (!isSuper && role === 'campaign_manager') {
        const cmCtx = await resolveStrictManagerContext(pool, user);
        if (cmCtx.managerAccountDisabled || cmCtx.activeAssignments.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active verified Campaign Manager assignment found.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        const authorizedRows = [];
        for (const r of rawTaskRows) {
          const cmCheck = await authorizeCampaignManagerForTask(pool, user, { source: 'tasks', row: r });
          if (cmCheck.authorized) {
            authorizedRows.push(r);
          }
        }
        rawTaskRows = authorizedRows;
      }

      let mapped = rawTaskRows.map(r => {
        const b4Entry = batch4TasksById.get(String(r.id));
        const myAsg = b4Entry?.assignment ? formatAssignmentRow(b4Entry.assignment) : null;
        const effectiveStatus = myAsg ? (normalizeTaskStatus(myAsg.status) || myAsg.status) : (normalizeTaskStatus(r.status) || 'Pending');
        return {
          id: r.task_code || String(r.id),
          taskCode: r.task_code || String(r.id),
          dbId: r.id,
          source: 'tasks',
          actionType: r.action_type || '',
          actionTypeId: r.action_type || '',
          candidateId: r.candidate_id || null,
          volunteerId: r.volunteer_id || r.assigned_to_id || '',
          assignedBooth: r.assigned_booth || '',
          assignedType: r.assigned_type || 'individual',
          assignedToId: r.assigned_to_id || r.volunteer_id || '',
          assignedTo: r.assigned_to || r.assigned_to_name || '',
          assignedToName: r.assigned_to_name || r.assigned_to || '',
          assignedToPhone: r.assigned_to_phone || '',
          assignedWing: r.assigned_wing || '',
          title: r.title,
          description: r.description || '',
          stateId: r.state_id,
          stateName: r.state_name || '',
          districtId: r.district_id,
          districtName: r.district_name || '',
          pcId: r.pc_id,
          pcName: r.pc_name || '',
          acId: r.ac_id,
          acName: r.ac_name || '',
          wardId: r.ward_id,
          ward: r.ward || '',
          boothId: r.booth_id,
          boothCode: r.booth_code || '',
          targetMetric: Number(r.target_metric || 100),
          completedMetric: myAsg ? Number(myAsg.completedMetric || 0) : Number(r.completed_metric || 0),
          metricUnit: r.metric_unit || 'Units',
          priority: r.priority || 'Medium',
          status: effectiveStatus,
          taskStatus: normalizeTaskStatus(r.status) || 'Pending',
          ...(myAsg ? { myAssignment: myAsg, myAssignmentId: myAsg.id, assignedAt: myAsg.assignedAt } : {}),
          deadline: r.deadline ? (r.deadline instanceof Date ? r.deadline.toISOString().split('T')[0] : String(r.deadline).split('T')[0]) : (r.due_date || ''),
          dueDate: r.due_date || (r.deadline ? String(r.deadline).split('T')[0] : ''),
          dueTime: r.due_time || '18:00',
          supervisor: r.supervisor || '',
          briefingNotes: r.briefing_notes || '',
          volunteerNotes: r.volunteer_notes || '',
          voterFeedbackTags: (() => { try { return typeof r.voter_feedback_tags === 'string' ? JSON.parse(r.voter_feedback_tags) : (r.voter_feedback_tags || []); } catch (_) { return []; } })(),
          proofPhotos: (() => { try { return typeof r.proof_photos === 'string' ? JSON.parse(r.proof_photos) : (r.proof_photos || []); } catch (_) { return []; } })(),
          photos: (() => { try { return typeof r.photos === 'string' ? JSON.parse(r.photos) : (r.photos || []); } catch (_) { return []; } })(),
          history: (() => { try { return typeof r.history === 'string' ? JSON.parse(r.history) : (r.history || []); } catch (_) { return []; } })(),
          completionNotes: r.completion_notes || '',
          isOverdue: isTaskOverdue({ status: effectiveStatus, dueDate: r.due_date, deadline: r.deadline }),
          createdAt: r.created_at,
          updatedAt: r.updated_at
        };
      });

      if (!isSuper && role === 'candidate') {
        mapped = mapped.filter(t => t.candidateId && isOwnCandidate(user, t.candidateId));
      }

      if (isSuper || (role !== 'volunteer' && role !== 'survey')) {
        mapped = await attachAssignmentsToTasks(pool, 'tasks', mapped);
      }

      return res.json({ success: true, count: mapped.length, data: mapped });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/tasks
  // --------------------------------------------------------------------------
  app.post('/api/tasks', requireAuth, async (req, res) => {
    const pool = getDbPool();
    if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

    const client = await pool.connect();
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const role = normalizeActorRole(user.role);
      const canCreateRoles = ['candidate', 'campaign_manager', 'admin', 'coordinator', 'booth_incharge', 'booth_captain'];
      if (!isSuper && !canCreateRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot create campaign ground tasks.`,
          code: 'FORBIDDEN_TASK_CREATION'
        });
      }

      const t = req.body;
      const suppliedCandidateId = t.candidateId || t.candidate_id || null;
      const authCandidateRaw = user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : null);
      const authCandidateId = authCandidateRaw ? (resolveCanonicalCandidateId(authCandidateRaw, user.email) || String(authCandidateRaw)) : null;

      if (!isSuper && suppliedCandidateId && !isOwnCandidate(user, suppliedCandidateId)) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Cannot create task for another candidate.',
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
      }

      const candidateId = isSuper
        ? (suppliedCandidateId || authCandidateId)
        : authCandidateId;

      if (!candidateId) {
        return res.status(isSuper ? 400 : 403).json({
          success: false,
          error: isSuper ? 'candidateId is required' : 'Forbidden: Authenticated principal lacks an authorized candidate or campaign context.',
          code: isSuper ? 'CANDIDATE_ID_REQUIRED' : 'CANDIDATE_CONTEXT_REQUIRED'
        });
      }

      if (!isSuper && role === 'campaign_manager') {
        const cmAuth = await authorizeCampaignManagerForTask(client, user, {
          source: 'tasks',
          row: {
            candidate_id: candidateId,
            campaign_id_str: t.campaignId || t.campaign_id || '',
            assignment_id: t.assignmentId || t.assignment_id || '',
            ward: t.ward || '',
            zone: t.zone || '',
            assigned_booth: t.assignedBooth || t.assigned_booth || '',
            ac_name: t.acName || t.ac_name || ''
          }
        });
        if (!cmAuth.authorized) {
          return res.status(cmAuth.status || 403).json({
            success: false,
            error: `Forbidden: ${cmAuth.reason}`,
            code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
          });
        }
      }

      const actionType = t.actionType || t.action_type;
      if (!actionType) {
        return res.status(400).json({ success: false, error: 'actionType is required' });
      }

      const typeCheck = await client.query('SELECT id, name, metric_unit FROM campaign_action_types WHERE id = $1 AND is_active = true;', [actionType]);
      if (typeCheck.rows.length === 0) {
        return res.status(400).json({
          success: false,
          error: `Invalid campaign action type '${actionType}'. Must be a dynamic type from campaign_action_types table.`
        });
      }

      if (!t.title || !t.title.trim()) {
        return res.status(400).json({ success: false, error: 'Task title is required' });
      }

      const assignedType = t.assignedType || 'individual';
      const rawVolunteerIds = Array.isArray(t.volunteerIds)
        ? t.volunteerIds
        : (Array.isArray(t.volunteer_ids) ? t.volunteer_ids : []);
      const cleanVolunteerIds = Array.from(new Set(rawVolunteerIds.map(v => String(v || '').trim()).filter(Boolean)));

      let assignedToId = t.assignedToId || t.volunteerId || null;
      let assignedToName = t.assignedToName || t.assignedTo || '';
      let assignedToPhone = t.assignedToPhone || '';
      let assignedWing = t.assignedWing || null;
      let verifiedMultiVolunteers = [];

      if (assignedType === 'individual') {
        if (cleanVolunteerIds.length > 0) {
          const syntheticTaskForVerify = {
            source: 'tasks',
            row: {
              id: null,
              candidate_id: candidateId,
              campaign_id_str: t.campaignId || t.campaign_id || '',
              assignment_id: t.assignmentId || t.assignment_id || '',
              ward: t.ward || '',
              zone: t.zone || '',
              assigned_booth: t.assignedBooth || t.assigned_booth || '',
              ac_name: t.acName || t.ac_name || ''
            }
          };
          for (const vid of cleanVolunteerIds) {
            const vCheck = await resolveAndVerifyVolunteerTarget(client, user, syntheticTaskForVerify, vid);
            if (!vCheck.authorized) {
              return res.status(vCheck.status || 403).json({
                success: false,
                error: vCheck.error,
                code: vCheck.code || 'FORBIDDEN_VOLUNTEER_ACCESS'
              });
            }
            if (!verifiedMultiVolunteers.some(x => x.volunteerId === vCheck.volunteer.volunteerId)) {
              verifiedMultiVolunteers.push(vCheck.volunteer);
            }
          }
          if (verifiedMultiVolunteers.length === 1) {
            assignedToId = verifiedMultiVolunteers[0].volunteerId;
            assignedToName = assignedToName || verifiedMultiVolunteers[0].name;
            assignedToPhone = assignedToPhone || verifiedMultiVolunteers[0].phone || '';
          } else if (verifiedMultiVolunteers.length > 1) {
            assignedToId = null;
            assignedToName = `${verifiedMultiVolunteers[0].name} (+${verifiedMultiVolunteers.length - 1} more)`;
            assignedToPhone = '';
          }
        } else {
          if (!assignedToId && !assignedToName) {
            return res.status(400).json({ success: false, error: 'Individual assignee volunteer is required' });
          }
          if (assignedToId) {
            const volCheck = await client.query('SELECT id, name, phone, assigned_booth, candidate_id FROM volunteers WHERE CAST(id AS TEXT) = $1 OR volunteer_code = $1 LIMIT 1;', [String(assignedToId)]);
            if (volCheck.rows.length > 0) {
              const vol = volCheck.rows[0];
              if (!isSuper && vol.candidate_id && !isOwnCandidate(user, vol.candidate_id)) {
                return res.status(403).json({
                  success: false,
                  error: 'Forbidden: Target volunteer belongs to another candidate campaign.',
                  code: 'FORBIDDEN_VOLUNTEER_ACCESS'
                });
              }
              assignedToName = assignedToName || vol.name;
              assignedToPhone = assignedToPhone || vol.phone;
            }
          }
        }
      } else {
        if (!assignedWing && !assignedToName) {
          return res.status(400).json({ success: false, error: 'Campaign wing / group is required for group assignment' });
        }
        if (assignedWing) {
          const wingCheck = await client.query('SELECT id, name, lead_name, lead_phone, candidate_id FROM campaign_wings WHERE CAST(id AS TEXT) = $1 LIMIT 1;', [String(assignedWing)]);
          if (wingCheck.rows.length > 0) {
            const wing = wingCheck.rows[0];
            if (!isSuper && wing.candidate_id && !isOwnCandidate(user, wing.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Target campaign wing belongs to another candidate campaign.',
                code: 'FORBIDDEN_WING_ACCESS'
              });
            }
            assignedToName = assignedToName || wing.name;
            assignedToPhone = assignedToPhone || wing.lead_phone;
          }
        }
      }

      const targetMetric = parseInt(t.targetMetric, 10) || 100;
      if (targetMetric <= 0) {
        return res.status(400).json({ success: false, error: 'targetMetric must be greater than 0' });
      }

      const metricUnit = t.metricUnit || typeCheck.rows[0].metric_unit || 'Units';
      const deadline = t.deadline || new Date().toISOString().split('T')[0];
      const dueTime = t.dueTime || '18:00';
      const priority = t.priority || 'High';
      const supervisor = t.supervisor || (user.name ? `${user.name} (${user.role})` : 'Campaign Operations Command');
      const briefingNotes = t.briefingNotes || t.description || '';
      const taskCode = t.taskCode || t.id || `tsk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

      const initialHistory = [
        {
          timestamp: new Date().toISOString(),
          action: 'Dispatched via Ground Command',
          user: user.name || user.email || 'Admin',
          details: `Assigned to ${assignedToName} (${assignedType}) with target of ${targetMetric} ${metricUnit}.`
        }
      ];

      const parseOptionalStrictInt = (val, fieldName) => {
        if (val === undefined || val === null || val === '') return null;
        if (typeof val === 'number') {
          if (!Number.isInteger(val)) throw new Error(`Invalid integer value for ${fieldName}`);
          return val;
        }
        const str = String(val).trim();
        if (!/^-?\d+$/.test(str)) {
          throw new Error(`Invalid integer value for ${fieldName}`);
        }
        const num = Number(str);
        if (!Number.isSafeInteger(num)) {
          throw new Error(`Invalid integer value for ${fieldName}`);
        }
        return num;
      };

      let stateIdVal, districtIdVal, pcIdVal, acIdVal, wardIdVal, boothIdVal;
      try {
        stateIdVal = parseOptionalStrictInt(t.stateId, 'stateId');
        districtIdVal = parseOptionalStrictInt(t.districtId, 'districtId');
        pcIdVal = parseOptionalStrictInt(t.pcId, 'pcId');
        acIdVal = parseOptionalStrictInt(t.acId, 'acId');
        wardIdVal = parseOptionalStrictInt(t.wardId, 'wardId');
        boothIdVal = parseOptionalStrictInt(t.boothId, 'boothId');
      } catch (intErr) {
        return res.status(400).json({ success: false, error: intErr.message, code: 'INVALID_INTEGER_INPUT' });
      }

      await client.query('BEGIN');

      const taskRoute = t.taskRoute || (t.parentTaskId ? 'child_execution' : 'direct_volunteer');
      const assigningAuthority = role === 'campaign_manager' ? 'Campaign Manager' : (role === 'candidate' ? 'Candidate' : 'Admin');
      const assignedById = String(user.dbId ?? user.id ?? user.userId ?? '');
      const assignedByName = user.name || user.email || assigningAuthority;

      const insertQuery = `
        INSERT INTO tasks (
          task_code, action_type, candidate_id, volunteer_id,
          assigned_type, assigned_to_id, assigned_to, assigned_to_name, assigned_to_phone, assigned_wing,
          state_id, state_name, district_id, district_name, pc_id, pc_name, ac_id, ac_name,
          ward_id, ward, booth_id, booth_code, assigned_booth,
          title, description, priority, status,
          target_metric, completed_metric, metric_unit,
          deadline, due_date, due_time,
          supervisor, briefing_notes, volunteer_notes,
          voter_feedback_tags, proof_photos, photos, history,
          is_overdue, task_route, parent_task_id, measurable_target, evidence_requirements, review_requirements,
          assigning_authority, assigned_by_id, assigned_by_name,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23,
          $24, $25, $26, $27,
          $28, $29, $30,
          $31, $32, $33,
          $34, $35, $36,
          $37, $38, $39, $40,
          $41, $42, $43, $44, $45, $46,
          $47, $48, $49,
          CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
        RETURNING *;
      `;

      const insertValues = [
        taskCode, actionType, candidateId, assignedToId,
        assignedType, assignedToId, assignedToName, assignedToName, assignedToPhone, assignedWing,
        stateIdVal, t.stateName || null,
        districtIdVal, t.districtName || null,
        pcIdVal, t.pcName || null,
        acIdVal, t.acName || null,
        wardIdVal, t.ward || null,
        boothIdVal, t.boothCode || null, t.assignedBooth || t.boothName || null,
        t.title.trim(), t.description || briefingNotes, priority, 'Pending',
        targetMetric, 0, metricUnit,
        deadline, deadline, dueTime,
        supervisor, briefingNotes, '',
        JSON.stringify(t.voterFeedbackTags || []),
        JSON.stringify(t.proofPhotos || []),
        JSON.stringify(t.photos || []),
        JSON.stringify(initialHistory),
        false,
        taskRoute,
        t.parentTaskId || null,
        t.measurableTarget || null,
        t.evidenceRequirements || null,
        t.reviewRequirements || null,
        assigningAuthority,
        assignedById || null,
        assignedByName
      ];

      const inserted = await client.query(insertQuery, insertValues);

      let batch4Result = null;
      if (verifiedMultiVolunteers.length > 0) {
        batch4Result = await assignVolunteersToTask(
          client,
          user,
          { source: 'tasks', row: inserted.rows[0] },
          verifiedMultiVolunteers.map(v => v.volunteerId),
          { notes: briefingNotes || null, operationalScope: t.ward || t.assignedBooth || null }
        );
        for (const v of verifiedMultiVolunteers) {
          await client.query(
            `UPDATE volunteers SET tasks_total = COALESCE(tasks_total, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1;`,
            [v.volunteerId]
          ).catch(() => {});
        }
      } else if (assignedToId) {
        await client.query(`
          UPDATE volunteers
          SET tasks_total = COALESCE(tasks_total, 0) + 1,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $1;
        `, [assignedToId]);
      }

      await client.query('COMMIT');

      const r = inserted.rows[0];
      const resultObj = {
        id: r.task_code || String(r.id),
        taskCode: r.task_code || String(r.id),
        dbId: r.id,
        source: 'tasks',
        actionType: r.action_type,
        actionTypeId: r.action_type,
        candidateId: r.candidate_id,
        volunteerId: r.volunteer_id,
        assignedType: r.assigned_type,
        assignedToId: r.assigned_to_id,
        assignedTo: r.assigned_to,
        assignedToName: r.assigned_to_name,
        assignedToPhone: r.assigned_to_phone,
        assignedWing: r.assigned_wing,
        stateId: r.state_id,
        stateName: r.state_name,
        districtId: r.district_id,
        districtName: r.district_name,
        pcId: r.pc_id,
        pcName: r.pc_name,
        acId: r.ac_id,
        acName: r.ac_name,
        wardId: r.ward_id,
        ward: r.ward,
        boothId: r.booth_id,
        boothCode: r.booth_code,
        assignedBooth: r.assigned_booth,
        title: r.title,
        description: r.description,
        priority: r.priority,
        status: batch4Result ? 'Assigned' : r.status,
        targetMetric: r.target_metric,
        completedMetric: r.completed_metric,
        metricUnit: r.metric_unit,
        deadline: r.deadline ? String(r.deadline).split('T')[0] : '',
        dueDate: r.due_date,
        dueTime: r.due_time,
        supervisor: r.supervisor,
        briefingNotes: r.briefing_notes,
        volunteerNotes: r.volunteer_notes,
        voterFeedbackTags: typeof r.voter_feedback_tags === 'string' ? JSON.parse(r.voter_feedback_tags) : r.voter_feedback_tags,
        proofPhotos: typeof r.proof_photos === 'string' ? JSON.parse(r.proof_photos) : r.proof_photos,
        history: typeof r.history === 'string' ? JSON.parse(r.history) : r.history,
        isOverdue: r.is_overdue,
        createdAt: r.created_at,
        ...(batch4Result ? {
          assignments: batch4Result.assignments,
          activeAssignments: batch4Result.assignments.filter(a => a.isActive),
          assignmentSummary: batch4Result.summary
        } : {})
      };

      return res.status(201).json({
        success: true,
        message: 'Campaign ground action committed and dispatched successfully to PostgreSQL.',
        data: resultObj
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error creating task in PostgreSQL:', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // Template download routes for Bulk Task Import
  app.get('/api/tasks/template/csv', (req, res) => {
    const headers = [
      'Action Type', 'Title', 'Description', 'Volunteer ID', 'Campaign Wing ID',
      'Priority', 'Target Goal', 'Deadline Date', 'Due Time', 'State',
      'District', 'PC', 'AC', 'Zone', 'Ward', 'Booth'
    ];
    const sampleRow = [
      'door_knocking', 'Sample Voter Outreach Task',
      'Distribute manifesto and engage households in assigned ward', 'VOL-101', '',
      'High', '100', '2026-10-10', '18:00', '<State>',
      '<District>', '<Parliamentary Constituency>', '<Assembly Constituency>', '<Zone>', '<Ward>', '<Booth>'
    ];
    const csv = [headers.join(','), sampleRow.map(v => `"${v}"`).join(',')].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="campaign_tasks_import_template.csv"');
    res.send(csv);
  });

  app.get('/api/tasks/template/xlsx', (req, res) => {
    try {
      const headers = [
        'Action Type', 'Title', 'Description', 'Volunteer ID', 'Campaign Wing ID',
        'Priority', 'Target Goal', 'Deadline Date', 'Due Time', 'State',
        'District', 'PC', 'AC', 'Zone', 'Ward', 'Booth'
      ];
      const sampleRow = [
        'door_knocking', 'Sample Voter Outreach Task',
        'Distribute manifesto and engage households in assigned ward', 'VOL-101', '',
        'High', 100, '2026-10-10', '18:00', '<State>',
        '<District>', '<Parliamentary Constituency>', '<Assembly Constituency>', '<Zone>', '<Ward>', '<Booth>'
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
      XLSX.utils.book_append_sheet(wb, ws, 'Task Import Template');
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="campaign_tasks_import_template.xlsx"');
      res.send(buf);
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/tasks/bulk
  // --------------------------------------------------------------------------
  app.post('/api/tasks/bulk', requireAuth, async (req, res) => {
    const pool = getDbPool();
    if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

    const client = await pool.connect();
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      const canBulkCreateRoles = ['candidate', 'campaign_manager', 'admin', 'coordinator', 'booth_incharge', 'booth_captain'];
      if (!isSuper && !canBulkCreateRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot bulk import campaign tasks.`,
          code: 'FORBIDDEN_TASK_CREATION'
        });
      }

      const authCandRaw = user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : null);
      const authCandId = authCandRaw ? (resolveCanonicalCandidateId(authCandRaw, user.email) || String(authCandRaw)) : null;

      if (!isSuper && !authCandId) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Authenticated principal lacks an authorized candidate context for bulk task import.',
          code: 'CANDIDATE_CONTEXT_REQUIRED'
        });
      }

      if (!isSuper && role === 'campaign_manager') {
        const cmCtx = await resolveStrictManagerContext(client, user);
        if (cmCtx.managerAccountDisabled || cmCtx.activeAssignments.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active Campaign Manager assignment found for bulk task import.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
      }

      const rawBody = req.body;
      const tasksArr = Array.isArray(rawBody) ? rawBody : (Array.isArray(rawBody?.tasks) ? rawBody.tasks : null);
      if (!tasksArr) return res.status(400).json({ success: false, error: 'Expected array of tasks or { tasks: [...] }' });

      const rowErrors = [];
      const validTasks = [];

      for (let i = 0; i < tasksArr.length; i++) {
        const t = tasksArr[i];
        const rowNum = i + 1;
        const actionType = t.actionType || t['Action Type'] || '';
        const title = t.title || t['Title'] || '';
        const volunteerId = t.volunteerId || t['Volunteer ID'] || t.assignedToId || '';
        const assignedWing = t.assignedWing || t['Campaign Wing ID'] || t.wing || '';
        const rowCandId = t.candidateId || t.candidate_id || null;

        if (!isSuper && rowCandId && !isOwnCandidate(user, rowCandId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Row ${rowNum} targets unauthorized candidate (${rowCandId}). Bulk import aborted.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        const effectiveCandidateId = isSuper ? (rowCandId || authCandId) : authCandId;
        if (!isSuper && role === 'campaign_manager' && effectiveCandidateId) {
          const cmRowAuth = await authorizeCampaignManagerForTask(client, user, {
            source: 'tasks',
            row: {
              candidate_id: effectiveCandidateId,
              campaign_id_str: t.campaignId || t.campaign_id || '',
              assignment_id: t.assignmentId || t.assignment_id || '',
              ward: t.ward || t['Ward'] || '',
              zone: t.zone || t['Zone'] || '',
              assigned_booth: t.assignedBooth || t['Booth'] || '',
              ac_name: t.acName || t['AC'] || ''
            }
          });
          if (!cmRowAuth.authorized) {
            return res.status(cmRowAuth.status || 403).json({
              success: false,
              error: `Forbidden: Row ${rowNum}: ${cmRowAuth.reason}`,
              code: cmRowAuth.code || 'FORBIDDEN_TASK_ACCESS'
            });
          }
        }
        if (!effectiveCandidateId) {
          rowErrors.push({ row: rowNum, error: 'Missing required candidateId' });
          continue;
        }

        if (!actionType) {
          rowErrors.push({ row: rowNum, error: 'Missing required field: Action Type' });
          continue;
        }
        if (!title) {
          rowErrors.push({ row: rowNum, error: 'Missing required field: Title' });
          continue;
        }
        if (!volunteerId && !assignedWing) {
          rowErrors.push({ row: rowNum, error: 'Missing assignee: Either Volunteer ID or Campaign Wing ID must be provided' });
          continue;
        }

        if (volunteerId) {
          const vRes = await client.query('SELECT id, name, candidate_id FROM volunteers WHERE CAST(id AS TEXT) = $1 OR volunteer_code = $1 LIMIT 1', [String(volunteerId)]);
          if (vRes.rows.length > 0) {
            const vol = vRes.rows[0];
            if (!isSuper && vol.candidate_id && !isOwnCandidate(user, vol.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Row ${rowNum} references volunteer (${volunteerId}) outside your candidate campaign.`,
                code: 'FORBIDDEN_VOLUNTEER_ACCESS'
              });
            }
          } else {
            const uRes = await client.query('SELECT id, name, assigned_candidate_id FROM users WHERE CAST(id AS TEXT) = $1 OR user_code = $1 LIMIT 1', [String(volunteerId)]);
            if (uRes.rows.length === 0) {
              rowErrors.push({ row: rowNum, error: `Invalid Volunteer ID "${volunteerId}": Not found in PostgreSQL registry` });
              continue;
            }
            const uRow = uRes.rows[0];
            if (!isSuper && uRow.assigned_candidate_id && !isOwnCandidate(user, uRow.assigned_candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Row ${rowNum} references user (${volunteerId}) outside your candidate campaign.`,
                code: 'FORBIDDEN_VOLUNTEER_ACCESS'
              });
            }
          }
        }

        validTasks.push({
          ...t,
          effectiveCandidateId,
          actionType,
          title,
          volunteerId,
          assignedWing,
          description: t.description || t['Description'] || '',
          priority: t.priority || t['Priority'] || 'Medium',
          targetMetric: parseInt(t.targetMetric || t['Target Goal'], 10) || 100,
          deadline: t.deadline || t['Deadline Date'] || '',
          dueTime: t.dueTime || t['Due Time'] || '18:00',
          stateName: t.stateName || t['State'] || '',
          districtName: t.districtName || t['District'] || '',
          pcName: t.pcName || t['PC'] || '',
          acName: t.acName || t['AC'] || '',
          zone: t.zone || t['Zone'] || '',
          ward: t.ward || t['Ward'] || '',
          assignedBooth: t.assignedBooth || t['Booth'] || ''
        });
      }

      if (rowErrors.length > 0) {
        return res.status(400).json({
          success: false,
          error: `Bulk import validation failed for ${rowErrors.length} row(s).`,
          rowErrors
        });
      }

      await client.query('BEGIN');
      let count = 0;
      const insertedRecords = [];

      for (const t of validTasks) {
        const candidateId = t.effectiveCandidateId;
        const taskCode = t.taskCode || `tsk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const insRes = await client.query(`
          INSERT INTO tasks (
            task_code, candidate_id, volunteer_id, action_type, assigned_booth, assigned_type,
            assigned_to, assigned_to_name, assigned_to_phone, assigned_wing,
            title, description, deadline, priority, status, due_date, due_time,
            target_metric, completed_metric, metric_unit, state_name, district_name,
            pc_name, ac_name, zone, ward, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          RETURNING id, task_code, candidate_id, title, action_type, status, created_at;
        `, [
          taskCode,
          candidateId,
          t.volunteerId || null,
          t.actionType,
          t.assignedBooth || '',
          t.assignedWing ? 'wing' : 'individual',
          t.volunteerId || t.assignedWing || '',
          t.assignedToName || t.volunteerId || 'Field Assignee',
          t.assignedToPhone || '',
          t.assignedWing || null,
          t.title,
          t.description,
          t.deadline,
          t.priority,
          'Pending',
          t.deadline,
          t.dueTime,
          t.targetMetric,
          0,
          'Units',
          t.stateName,
          t.districtName,
          t.pcName,
          t.acName,
          t.zone,
          t.ward
        ]);

        if (insRes.rows.length > 0) {
          insertedRecords.push(insRes.rows[0]);
          count++;
        }
      }

      await client.query('COMMIT');
      return res.json({
        success: true,
        count,
        message: `${count} bulk tasks successfully committed to PostgreSQL database with authoritative IDs.`,
        data: insertedRecords
      });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      console.error('Error in bulk task import:', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/tasks/bulk-status & /api/tasks/bulk-update
  // --------------------------------------------------------------------------
  app.post(['/api/tasks/bulk-status', '/api/tasks/bulk-update'], requireAuth, async (req, res) => {
    const pool = getDbPool();
    if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

    const client = await pool.connect();
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      const allowedBulkRoles = ['candidate', 'campaign_manager', 'admin', 'coordinator', 'booth_incharge', 'booth_captain', 'volunteer'];
      if (!isSuper && !allowedBulkRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' is not authorized for bulk task status updates.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const { taskIds, status, notes } = req.body || {};
      const rawTaskSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource ?? req.query?.task_source ?? null;
      if (!Array.isArray(taskIds) || taskIds.length === 0) {
        return res.status(400).json({ success: false, error: 'taskIds array is required' });
      }
      if (!status || typeof status !== 'string') {
        return res.status(400).json({ success: false, error: 'status is required' });
      }

      if (!isValidTaskStatus(status)) {
        return res.status(400).json({
          success: false,
          error: `Invalid task status '${status}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`,
          code: 'INVALID_TASK_STATUS'
        });
      }

      const canonicalStatus = normalizeTaskStatus(status);
      const isTerminal = TERMINAL_STATUSES.has(canonicalStatus);

      if (!isSuper && role !== 'candidate' && role !== 'admin' && isTerminal) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot set final review status '${canonicalStatus}' via bulk status update.`,
          code: 'FORBIDDEN_FINAL_STATUS_CHANGE'
        });
      }

      const sanitizedNotes = typeof notes === 'string' ? notes.slice(0, 1000) : '';

      let volunteerIdForUser = '';
      let callerKeys = null;
      if (!isSuper && role === 'volunteer') {
        callerKeys = await collectVolunteerCallerKeys(client, user);
        if (callerKeys.ambiguous) {
          return res.status(409).json({
            success: false,
            error: callerKeys.reason || 'Conflict: Ambiguous volunteer identity detected across multiple records.',
            code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
          });
        }
        const uId = String(user.userId || user.dbId || '');
        const uEmail = (user.email || '').toLowerCase().trim();
        try {
          const vRes = await resolveVolunteerIdStrict(client, uEmail, uId);
          if (vRes.ambiguous) {
            return res.status(409).json({
              success: false,
              error: 'Conflict: Ambiguous volunteer identity detected across multiple records.',
              code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
            });
          }
          volunteerIdForUser = vRes.volunteerId;
        } catch (_) {}
      }

      await client.query('BEGIN');

      const resolvedItems = [];
      for (const rawTid of taskIds) {
        const tid = String(rawTid || '').trim();
        if (!tid) {
          await client.query('ROLLBACK');
          return res.status(400).json({ success: false, error: 'taskIds cannot contain empty identifiers.' });
        }

        const taskEntry = await findTaskRecord(client, tid, rawTaskSource);
        if (taskEntry?.invalidSource) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            error: taskEntry.error,
            code: 'INVALID_TASK_SOURCE'
          });
        }
        if (taskEntry?.ambiguous) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            success: false,
            error: taskEntry.error,
            code: 'AMBIGUOUS_TASK_SOURCE',
            sources: taskEntry.sources
          });
        }
        if (!taskEntry) {
          await client.query('ROLLBACK');
          return res.status(404).json({
            success: false,
            error: `Task not found with identifier ${tid}. Bulk operation aborted.`,
            code: 'TASK_NOT_FOUND'
          });
        }

        const existingTask = taskEntry.row;
        let updateMode = 'parent';
        let activeAssignment = null;
        let currentStatusForTransition = existingTask.status;

        if (!isSuper) {
          if (role === 'admin') {
            const adminAuth = await authorizeAdminForTask(client, user, existingTask);
            if (!adminAuth.authorized) {
              await client.query('ROLLBACK');
              return res.status(adminAuth.status || 403).json({
                success: false,
                error: `Forbidden: Task ${tid}: ${adminAuth.reason}`,
                code: adminAuth.code || 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }
          } else {
            const callerCand = user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : '');
            const ownsCand = existingTask.candidate_id && (
              isOwnCandidate(user, existingTask.candidate_id) ||
              (callerCand ? await candidatesEquivalent(client, callerCand, existingTask.candidate_id) : false)
            );
            if (!ownsCand) {
              await client.query('ROLLBACK');
              return res.status(403).json({
                success: false,
                error: `Forbidden: Task ${tid} belongs to another candidate. Bulk operation aborted.`,
                code: 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }

            if (role === 'volunteer') {
              const asgState = await findAssignmentStateForCaller(
                client,
                taskEntry.source,
                String(existingTask.id),
                callerKeys
              );
              if (asgState.hasAnyAssignmentsForTask) {
                if (!asgState.activeAssignment) {
                  await client.query('ROLLBACK');
                  return res.status(403).json({
                    success: false,
                    error: `Forbidden: Volunteer does not hold an active assignment on task ${tid}. Bulk operation aborted.`,
                    code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
                  });
                }
                updateMode = 'assignment';
                activeAssignment = asgState.activeAssignment;
                currentStatusForTransition = activeAssignment.status;
              } else {
                const isLegacyAssigned = isLegacyVolunteerMatch(existingTask, taskEntry.source, callerKeys, volunteerIdForUser);
                if (!isLegacyAssigned) {
                  await client.query('ROLLBACK');
                  return res.status(403).json({
                    success: false,
                    error: `Forbidden: Volunteer is not assigned to task ${tid}. Bulk operation aborted.`,
                    code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
                  });
                }
              }
            } else if (role === 'campaign_manager') {
              const cmAuth = await authorizeCampaignManagerForTask(client, user, taskEntry, {
                requireExplicitTaskBinding: taskEntry.source === 'scoped_tasks'
              });
              if (!cmAuth.authorized) {
                await client.query('ROLLBACK');
                return res.status(cmAuth.status || 403).json({
                  success: false,
                  error: `Forbidden: Task ${tid}: ${cmAuth.reason}`,
                  code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
                });
              }
            } else if (role === 'coordinator') {
              if (user.assignedWard && existingTask.ward && !isOwnWard(user, existingTask.ward)) {
                await client.query('ROLLBACK');
                return res.status(403).json({
                  success: false,
                  error: `Forbidden: Task ${tid} is outside assigned ward (${user.assignedWard}). Bulk operation aborted.`,
                  code: 'FORBIDDEN_WARD_ACCESS'
                });
              }
            } else if (role === 'booth_incharge' || role === 'booth_captain') {
              if ((user.assignedBooth || user.assignedBoothId) && existingTask.assigned_booth && !isOwnBooth(user, existingTask.assigned_booth)) {
                await client.query('ROLLBACK');
                return res.status(403).json({
                  success: false,
                  error: `Forbidden: Task ${tid} is outside assigned booth (${user.assignedBooth}). Bulk operation aborted.`,
                  code: 'FORBIDDEN_BOOTH_ACCESS'
                });
              }
            }
          }
        }

        const transition = validateTaskTransition(currentStatusForTransition, canonicalStatus, isSuper ? 'super_admin' : role);
        if (!transition.valid) {
          await client.query('ROLLBACK');
          return res.status(transition.statusCode).json({
            success: false,
            error: `Task ${tid}: ${transition.error}`,
            code: transition.code
          });
        }

        resolvedItems.push({ taskEntry, updateMode, activeAssignment });
      }

      const historyEntry = {
        timestamp: new Date().toISOString(),
        action: `Bulk Status Update to ${canonicalStatus}`,
        user: user.name || user.email || 'Supervisor',
        details: sanitizedNotes
      };
      const serializedHistory = JSON.stringify([historyEntry]);

      for (const item of resolvedItems) {
        if (item.updateMode === 'assignment' && item.activeAssignment) {
          await updateIndividualAssignmentStatus(
            client,
            user,
            item.taskEntry,
            item.activeAssignment.id,
            canonicalStatus,
            { notes: sanitizedNotes || null }
          );
        } else if (item.taskEntry.source === 'scoped_tasks') {
          await client.query(
            `UPDATE scoped_tasks
             SET status = $1,
                 submission_notes = COALESCE($2, submission_notes),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3;`,
            [canonicalStatus, sanitizedNotes || null, item.taskEntry.row.id]
          );
        } else {
          await client.query(
            `UPDATE tasks
             SET status = $1,
                 history = COALESCE(history, '[]'::jsonb) || $2::jsonb,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3;`,
            [canonicalStatus, serializedHistory, item.taskEntry.row.id]
          );
        }
      }

      await client.query('COMMIT');
      return res.json({ success: true, count: resolvedItems.length, message: `Updated ${resolvedItems.length} tasks to ${canonicalStatus}.` });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(err.statusCode || 500).json({ success: false, code: err.code, error: err.message });
    } finally {
      client.release();
    }
  });

  // --------------------------------------------------------------------------
  // PUT / PATCH /api/tasks/:id
  // --------------------------------------------------------------------------
  app.put('/api/tasks/:id', requireAuth, async (req, res) => {
    return handleTaskUpdate(req, res);
  });

  app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
    return handleTaskUpdate(req, res);
  });

  async function handleTaskUpdate(req, res) {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const { id } = req.params;
      const t = { ...(req.body || {}) };
      const rawTaskSource = t.taskSource ?? t.task_source ?? req.query?.taskSource ?? req.query?.task_source ?? null;

      const taskEntry = await resolveCoreTaskEntryOrRespond(pool, res, id, rawTaskSource);
      if (!taskEntry) return;

      const existingTask = taskEntry.row;
      const normalizedUpdateRole = normalizeActorRole(user.role);
      const allowedUpdateRoles = ['candidate', 'campaign_manager', 'admin', 'coordinator', 'booth_incharge', 'booth_captain', 'volunteer', 'survey'];

      let batch4ActiveAssignment = null;

      if (!isSuper) {
        if (!allowedUpdateRoles.includes(normalizedUpdateRole)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Role '${normalizedUpdateRole || 'unknown'}' is not authorized to update tasks.`,
            code: 'FORBIDDEN_ROLE'
          });
        }

        if (normalizedUpdateRole === 'admin') {
          const adminAuth = await authorizeAdminForTask(pool, user, existingTask);
          if (!adminAuth.authorized) {
            return res.status(adminAuth.status || 403).json({
              success: false,
              error: `Forbidden: ${adminAuth.reason}`,
              code: adminAuth.code || 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else if (normalizedUpdateRole === 'campaign_manager') {
          const cmAuth = await authorizeCampaignManagerForTask(pool, user, taskEntry, {
            requireExplicitTaskBinding: taskEntry.source === 'scoped_tasks'
          });
          if (!cmAuth.authorized) {
            return res.status(cmAuth.status || 403).json({
              success: false,
              error: `Forbidden: ${cmAuth.reason}`,
              code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
            });
          }
        } else {
          const callerCand = user.candidateId || user.assignedCandidateId || (normalizedUpdateRole === 'candidate' ? user.userId : '');
          const ownsCand = existingTask.candidate_id && (
            isOwnCandidate(user, existingTask.candidate_id) ||
            (callerCand ? await candidatesEquivalent(pool, callerCand, existingTask.candidate_id) : false)
          );
          if (!ownsCand) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot modify task belonging to another candidate.',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }

          if (normalizedUpdateRole === 'volunteer' || normalizedUpdateRole === 'survey') {
            const callerKeys = await collectVolunteerCallerKeys(pool, user);
            if (callerKeys.ambiguous) {
              return res.status(409).json({
                success: false,
                error: callerKeys.reason || 'Conflict: Ambiguous volunteer identity detected across multiple records.',
                code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
              });
            }

            const asgState = await findAssignmentStateForCaller(
              pool,
              taskEntry.source,
              String(existingTask.id),
              callerKeys
            );

            if (asgState.hasAnyAssignmentsForTask) {
              if (!asgState.activeAssignment) {
                return res.status(403).json({
                  success: false,
                  error: 'Forbidden: You do not hold an active volunteer assignment on this task.',
                  code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
                });
              }
              batch4ActiveAssignment = asgState.activeAssignment;
            } else {
              const uId = String(user.userId || user.dbId || '');
              const uEmail = (user.email || '').toLowerCase().trim();
              let vId = '';
              try {
                const vRes = await resolveVolunteerIdStrict(pool, uEmail, uId);
                if (vRes.ambiguous) {
                  return res.status(409).json({
                    success: false,
                    error: 'Conflict: Ambiguous volunteer identity detected across multiple records.',
                    code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
                  });
                }
                vId = vRes.volunteerId;
              } catch (_) {}

              const isLegacyAssigned = isLegacyVolunteerMatch(existingTask, taskEntry.source, callerKeys, vId);
              if (!isLegacyAssigned) {
                return res.status(403).json({
                  success: false,
                  error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
                  code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
                });
              }
            }

            delete t.targetMetric;
            delete t.target_metric;
            delete t.deadline;
            delete t.due_date;
            delete t.priority;
            delete t.assignedToId;
            delete t.volunteerId;
            delete t.assignedWing;
            delete t.title;
            delete t.description;
            delete t.instructions;
            delete t.operationalScope;
          } else if (normalizedUpdateRole === 'coordinator') {
            if (user.assignedWard && existingTask.ward && !isOwnWard(user, existingTask.ward)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside your assigned ward (${user.assignedWard}).`,
                code: 'FORBIDDEN_WARD_ACCESS'
              });
            }
          } else if (normalizedUpdateRole === 'booth_incharge' || normalizedUpdateRole === 'booth_captain') {
            if ((user.assignedBooth || user.assignedBoothId) && existingTask.assigned_booth && !isOwnBooth(user, existingTask.assigned_booth)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task outside your assigned booth (${user.assignedBooth}).`,
                code: 'FORBIDDEN_BOOTH_ACCESS'
              });
            }
          }
        }
      }

      const parseStrictIntMetric = (rawVal, fieldName) => {
        if (typeof rawVal === 'number') {
          if (!Number.isInteger(rawVal)) throw new Error(`Invalid integer value for ${fieldName}`);
          return rawVal;
        }
        const s = String(rawVal ?? '').trim();
        if (!/^-?\d+$/.test(s)) {
          throw new Error(`Invalid integer value for ${fieldName}`);
        }
        const n = Number(s);
        if (!Number.isSafeInteger(n)) throw new Error(`Invalid integer value for ${fieldName}`);
        return n;
      };

      if (t.status !== undefined) {
        const rawSt = typeof t.status === 'string' ? t.status.trim() : '';
        if (!rawSt || !isValidTaskStatus(rawSt)) {
          return res.status(400).json({
            success: false,
            error: `Invalid task status '${rawSt}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`,
            code: 'INVALID_TASK_STATUS'
          });
        }
        t.status = normalizeTaskStatus(rawSt);
      }

      // If this is a volunteer updating their Batch 4 multi-assignment slot, isolate the update strictly
      // to `task_assignments` via `updateIndividualAssignmentStatus` rather than clobbering the parent row!
      if (batch4ActiveAssignment) {
        let parsedCompletedMetric = null;
        if (t.completedMetric !== undefined || t.completed_metric !== undefined) {
          try {
            parsedCompletedMetric = parseStrictIntMetric(t.completedMetric ?? t.completed_metric, 'completedMetric');
          } catch (metricErr) {
            return res.status(400).json({ success: false, error: metricErr.message, code: 'INVALID_INTEGER_INPUT' });
          }
        }
        const volNotes = t.volunteerNotes ?? t.completionNotes ?? t.completion_notes ?? t.submissionNotes ?? null;
        const targetNextStatus = t.status !== undefined ? t.status : batch4ActiveAssignment.status;

        const txClient = typeof pool.connect === 'function' ? await pool.connect() : null;
        const dbRunner = txClient || pool;
        try {
          if (txClient) await txClient.query('BEGIN');
          const b4Upd = await updateIndividualAssignmentStatus(
            dbRunner,
            user,
            taskEntry,
            batch4ActiveAssignment.id,
            targetNextStatus,
            { notes: volNotes, completedMetric: parsedCompletedMetric }
          );
          if (txClient) await txClient.query('COMMIT');

          return res.json({
            success: true,
            taskSource: taskEntry.source,
            assignment: b4Upd.assignment,
            summary: b4Upd.summary,
            data: {
              id: existingTask.task_code || String(existingTask.id),
              taskCode: existingTask.task_code || String(existingTask.id),
              dbId: existingTask.id,
              source: taskEntry.source,
              title: existingTask.title,
              status: b4Upd.assignment.status,
              myAssignment: b4Upd.assignment,
              assignmentSummary: b4Upd.summary
            }
          });
        } catch (asgErr) {
          if (txClient) {
            try { await txClient.query('ROLLBACK'); } catch (_) {}
          }
          return res.status(asgErr.statusCode || 500).json({
            success: false,
            code: asgErr.code || 'ASSIGNMENT_STATUS_ERROR',
            error: asgErr.message
          });
        } finally {
          if (txClient) txClient.release();
        }
      }

      if (t.status !== undefined) {
        const transition = validateTaskTransition(
          existingTask.status,
          t.status,
          isSuper ? 'super_admin' : normalizedUpdateRole
        );
        if (!transition.valid) {
          return res.status(transition.statusCode).json({
            success: false,
            error: transition.error,
            code: transition.code
          });
        }
      }

      // Column-safe scoped_tasks update branch (never touches tasks-only columns like task_code or history)
      if (taskEntry.source === 'scoped_tasks') {
        if (!isSuper && normalizedUpdateRole === 'campaign_manager') {
          if (t.reviewedBy !== undefined || t.reviewedAt !== undefined || t.reviewed_by !== undefined || t.reviewed_at !== undefined) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Review identity and timestamps cannot be supplied by Campaign Managers.',
              code: 'FORBIDDEN_REVIEW_FORGERY'
            });
          }
        }

        const scopedUpdates = [];
        const scopedValues = [];
        if (t.status !== undefined) {
          scopedValues.push(t.status);
          scopedUpdates.push(`status = $${scopedValues.length}`);
        }
        if (t.completedMetric !== undefined || t.completed_metric !== undefined || t.completedDoors !== undefined) {
          let cDoors;
          try {
            cDoors = parseStrictIntMetric(t.completedDoors ?? t.completedMetric ?? t.completed_metric, 'completedMetric');
          } catch (metricErr) {
            return res.status(400).json({ success: false, error: metricErr.message, code: 'INVALID_INTEGER_INPUT' });
          }
          scopedValues.push(cDoors);
          scopedUpdates.push(`completed_doors = $${scopedValues.length}`);
        }
        if (t.targetMetric !== undefined || t.target_metric !== undefined || t.totalDoors !== undefined) {
          let tDoors;
          try {
            tDoors = parseStrictIntMetric(t.totalDoors ?? t.targetMetric ?? t.target_metric, 'targetMetric');
          } catch (metricErr) {
            return res.status(400).json({ success: false, error: metricErr.message, code: 'INVALID_INTEGER_INPUT' });
          }
          scopedValues.push(tDoors);
          scopedUpdates.push(`total_doors = $${scopedValues.length}`);
        }
        if (t.volunteerNotes !== undefined || t.completionNotes !== undefined || t.completion_notes !== undefined || t.submissionNotes !== undefined) {
          const notesVal = t.submissionNotes ?? t.volunteerNotes ?? t.completionNotes ?? t.completion_notes;
          scopedValues.push(notesVal);
          scopedUpdates.push(`submission_notes = $${scopedValues.length}`);
        }
        if (t.priority !== undefined) {
          scopedValues.push(t.priority);
          scopedUpdates.push(`priority = $${scopedValues.length}`);
        }
        if (t.title !== undefined) {
          scopedValues.push(t.title);
          scopedUpdates.push(`title = $${scopedValues.length}`);
        }
        if (t.description !== undefined) {
          scopedValues.push(t.description);
          scopedUpdates.push(`description = $${scopedValues.length}`);
        }
        if (t.deadline !== undefined || t.dueDate !== undefined) {
          const rawDue = t.dueDate ?? t.deadline;
          const dt = rawDue ? new Date(rawDue) : null;
          if (dt && Number.isNaN(dt.getTime())) {
            return res.status(400).json({ success: false, error: 'Invalid dueDate/deadline value.' });
          }
          scopedValues.push(dt);
          scopedUpdates.push(`due_date = $${scopedValues.length}`);
        }

        scopedUpdates.push('updated_at = CURRENT_TIMESTAMP');
        if (scopedUpdates.length === 1) {
          return res.json({ success: true, taskSource: 'scoped_tasks', data: existingTask });
        }

        scopedValues.push(existingTask.id);
        const scopedSql = `
          UPDATE scoped_tasks SET ${scopedUpdates.join(', ')}
          WHERE id = $${scopedValues.length}
          RETURNING *;
        `;
        const scopedRes = await pool.query(scopedSql, scopedValues);
        const sr = scopedRes.rows[0];
        const srStatus = normalizeTaskStatus(sr.status) || 'Pending';
        return res.json({
          success: true,
          taskSource: 'scoped_tasks',
          data: {
            id: sr.id,
            dbId: sr.id,
            source: 'scoped_tasks',
            title: sr.title,
            description: sr.description,
            priority: sr.priority,
            status: srStatus,
            isOverdue: isTaskOverdue({ status: srStatus, dueDate: sr.due_date }),
            completedMetric: sr.completed_doors || 0,
            targetMetric: sr.total_doors || 0,
            submissionNotes: sr.submission_notes || null,
            dueDate: sr.due_date,
            updatedAt: sr.updated_at
          }
        });
      }

      const updates = [];
      const values = [];

      if (t.status !== undefined) {
        values.push(t.status);
        updates.push(`status = $${values.length}`);
      }
      if (t.completedMetric !== undefined || t.completed_metric !== undefined) {
        let cMetric;
        try {
          cMetric = parseStrictIntMetric(t.completedMetric ?? t.completed_metric, 'completedMetric');
        } catch (metricErr) {
          return res.status(400).json({ success: false, error: metricErr.message, code: 'INVALID_INTEGER_INPUT' });
        }
        values.push(cMetric);
        updates.push(`completed_metric = $${values.length}`);
      }
      if (t.targetMetric !== undefined || t.target_metric !== undefined) {
        let tMetric;
        try {
          tMetric = parseStrictIntMetric(t.targetMetric ?? t.target_metric, 'targetMetric');
        } catch (metricErr) {
          return res.status(400).json({ success: false, error: metricErr.message, code: 'INVALID_INTEGER_INPUT' });
        }
        values.push(tMetric);
        updates.push(`target_metric = $${values.length}`);
      }
      if (t.volunteerNotes !== undefined || t.completionNotes !== undefined || t.completion_notes !== undefined) {
        const notes = t.volunteerNotes ?? t.completionNotes ?? t.completion_notes;
        values.push(notes);
        updates.push(`volunteer_notes = $${values.length}`);
        updates.push(`completion_notes = $${values.length}`);
      }
      if (t.voterFeedbackTags !== undefined) {
        values.push(JSON.stringify(t.voterFeedbackTags));
        updates.push(`voter_feedback_tags = $${values.length}`);
      }
      if (t.proofPhotos !== undefined || t.photos !== undefined) {
        const photos = t.proofPhotos ?? t.photos;
        values.push(JSON.stringify(photos));
        updates.push(`proof_photos = $${values.length}`);
        updates.push(`photos = $${values.length}`);
      }
      if (t.priority !== undefined) {
        values.push(t.priority);
        updates.push(`priority = $${values.length}`);
      }
      if (t.deadline !== undefined) {
        values.push(t.deadline);
        updates.push(`deadline = $${values.length}`);
        updates.push(`due_date = $${values.length}`);
      }

      if (t.historyEntry) {
        const newHist = (existingTask.history || []).concat([t.historyEntry]);
        values.push(JSON.stringify(newHist));
        updates.push(`history = $${values.length}`);
      } else if (t.status && t.status !== existingTask.status) {
        const autoHist = (existingTask.history || []).concat([{
          timestamp: new Date().toISOString(),
          action: `Status changed to ${t.status}`,
          user: user.name || user.email || 'Supervisor',
          details: t.volunteerNotes || ''
        }]);
        values.push(JSON.stringify(autoHist));
        updates.push(`history = $${values.length}`);
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');

      if (updates.length === 1) {
        return res.json({ success: true, taskSource: 'tasks', data: existingTask });
      }

      values.push(existingTask.id);
      const updateQuery = `
        UPDATE tasks SET ${updates.join(', ')}
        WHERE id = $${values.length}
        RETURNING *;
      `;

      const result = await pool.query(updateQuery, values);
      const r = result.rows[0];

      const normalizedPrevStatus = normalizeTaskStatus(existingTask.status) || '';
      const alreadyCreditedCompletion =
        normalizedPrevStatus === 'Completed' ||
        normalizedPrevStatus === 'Approved' ||
        (Array.isArray(existingTask.history) && existingTask.history.some(h => {
          const act = String(h?.action || '').toLowerCase();
          return act.includes('changed to completed') || act.includes('changed to approved') || act.includes('marked completed');
        }));

      if (normalizeTaskStatus(t.status) === 'Completed' && !alreadyCreditedCompletion && existingTask.volunteer_id) {
        await pool.query(`
          UPDATE volunteers
          SET tasks_completed = COALESCE(tasks_completed, 0) + 1,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $1;
        `, [existingTask.volunteer_id]);
      }

      const finalCanonicalStatus = normalizeTaskStatus(r.status) || 'Pending';

      return res.json({
        success: true,
        taskSource: 'tasks',
        data: {
          id: r.task_code || String(r.id),
          taskCode: r.task_code || String(r.id),
          dbId: r.id,
          source: 'tasks',
          actionType: r.action_type,
          title: r.title,
          description: r.description,
          priority: r.priority,
          status: finalCanonicalStatus,
          isOverdue: isTaskOverdue({ status: finalCanonicalStatus, dueDate: r.due_date, deadline: r.deadline }),
          targetMetric: r.target_metric,
          completedMetric: r.completed_metric,
          metricUnit: r.metric_unit,
          deadline: r.deadline ? String(r.deadline).split('T')[0] : '',
          volunteerNotes: r.volunteer_notes,
          voterFeedbackTags: typeof r.voter_feedback_tags === 'string' ? JSON.parse(r.voter_feedback_tags) : r.voter_feedback_tags,
          proofPhotos: typeof r.proof_photos === 'string' ? JSON.parse(r.proof_photos) : r.proof_photos,
          history: typeof r.history === 'string' ? JSON.parse(r.history) : r.history,
          updatedAt: r.updated_at
        }
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ success: false, code: err.code, error: err.message });
    }
  }

  // --------------------------------------------------------------------------
  // DELETE /api/tasks/:id
  // --------------------------------------------------------------------------
  app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      if (!isSuper && !['candidate', 'campaign_manager', 'admin'].includes(role)) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: User role '${role || 'unknown'}' is not authorized to delete tasks.`,
          code: 'FORBIDDEN_TASK_DELETION'
        });
      }

      const { id } = req.params;
      const rawTaskSource = req.query?.taskSource ?? req.query?.task_source ?? req.body?.taskSource ?? req.body?.task_source ?? null;

      const taskEntry = await resolveCoreTaskEntryOrRespond(pool, res, id, rawTaskSource);
      if (!taskEntry) return;
      const existingTask = taskEntry.row;

      if (!isSuper) {
        if (role === 'admin') {
          const adminAuth = await authorizeAdminForTask(pool, user, existingTask);
          if (!adminAuth.authorized) {
            return res.status(adminAuth.status || 403).json({
              success: false,
              error: `Forbidden: ${adminAuth.reason}`,
              code: adminAuth.code || 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else {
          const callerCand = user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : '');
          const ownsCand = existingTask.candidate_id && (
            isOwnCandidate(user, existingTask.candidate_id) ||
            (callerCand ? await candidatesEquivalent(pool, callerCand, existingTask.candidate_id) : false)
          );
          if (!ownsCand) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot delete task belonging to another candidate.',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
          if (role === 'campaign_manager') {
            if (taskEntry.source === 'scoped_tasks') {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Scoped task deletion is restricted to the owning Candidate, Candidate Admin, or Super Admin.',
                code: 'FORBIDDEN_TASK_DELETE'
              });
            }
            const cmAuth = await authorizeCampaignManagerForTask(pool, user, taskEntry);
            if (!cmAuth.authorized) {
              return res.status(cmAuth.status || 403).json({
                success: false,
                error: `Forbidden: ${cmAuth.reason}`,
                code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
              });
            }
          }
        }
      }

      if (taskEntry.source === 'scoped_tasks') {
        await pool.query('DELETE FROM scoped_tasks WHERE id = $1 RETURNING id;', [existingTask.id]);
      } else {
        await pool.query('DELETE FROM tasks WHERE id = $1;', [existingTask.id]);
      }
      return res.json({ success: true, taskSource: taskEntry.source, message: `Task ${id} deleted successfully from database.` });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ success: false, code: err.code, error: err.message });
    }
  });
}
