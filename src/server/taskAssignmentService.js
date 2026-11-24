// src/server/taskAssignmentService.js
// VOTERISE Batch 4: Authoritative Multi-Volunteer Assignment, Reassignment & Derived Progress Service

import crypto from 'crypto';
import {
  isSuperAdmin,
  isOwnCandidate
} from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import {
  resolveStrictManagerContext,
  authorizeCampaignManagerForTask,
  authorizeAdminForTask,
  candidatesEquivalent,
  operationalScopeCoversTask
} from './cmScopeAuth.js';
import {
  normalizeTaskStatus,
  isValidTaskStatus,
  CANONICAL_TASK_STATUSES,
  TERMINAL_STATUSES,
  validateTaskTransition,
  normalizeActorRole
} from '../utils/canonicalTaskStatus.js';

const INELIGIBLE_VOLUNTEER_STATUSES = new Set([
  'inactive',
  'suspended',
  'rejected',
  'deleted',
  'on leave',
  'terminated',
  'disabled'
]);

const ASSIGNMENT_ONLY_STATUSES = new Set(['Reassigned', 'Cancelled']);

function cleanStr(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

function genId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

export async function ensureTaskAssignmentsSchema(pool) {
  if (!pool || typeof pool.query !== 'function') return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_assignments (
        id VARCHAR(100) PRIMARY KEY,
        task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
        task_id VARCHAR(100) NOT NULL,
        candidate_id VARCHAR(100),
        campaign_id VARCHAR(100),
        volunteer_id VARCHAR(100) NOT NULL,
        volunteer_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        scoped_member_id VARCHAR(100),
        volunteer_name VARCHAR(255),
        volunteer_email VARCHAR(255),
        volunteer_role VARCHAR(100),
        volunteer_ward VARCHAR(255),
        volunteer_booth VARCHAR(255),
        status VARCHAR(50) NOT NULL DEFAULT 'Assigned' CHECK (
          status IN (
            'Pending',
            'Assigned',
            'Accepted',
            'In Progress',
            'Submitted for Review',
            'Correction Required',
            'Resubmitted',
            'Approved',
            'Completed',
            'Rejected',
            'Reassigned',
            'Cancelled'
          )
        ),
        operational_scope TEXT,
        notes TEXT,
        completion_notes TEXT,
        completed_metric INTEGER DEFAULT 0,
        assigned_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        assigned_by_name VARCHAR(255),
        assigned_by_role VARCHAR(64),
        assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        accepted_at TIMESTAMPTZ,
        started_at TIMESTAMPTZ,
        submitted_at TIMESTAMPTZ,
        completed_at TIMESTAMPTZ,
        reassigned_at TIMESTAMPTZ,
        cancelled_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE UNIQUE INDEX IF NOT EXISTS uq_task_assignments_active
        ON task_assignments (task_source, task_id, volunteer_id)
        WHERE status NOT IN ('Reassigned', 'Cancelled');

      CREATE INDEX IF NOT EXISTS idx_task_assignments_task
        ON task_assignments (task_source, task_id, assigned_at DESC);

      CREATE INDEX IF NOT EXISTS idx_task_assignments_volunteer
        ON task_assignments (volunteer_id, status);

      CREATE INDEX IF NOT EXISTS idx_task_assignments_user
        ON task_assignments (volunteer_user_id, status);

      CREATE INDEX IF NOT EXISTS idx_task_assignments_scoped_member
        ON task_assignments (scoped_member_id, status);

      CREATE INDEX IF NOT EXISTS idx_task_assignments_candidate
        ON task_assignments (candidate_id, status);

      CREATE INDEX IF NOT EXISTS idx_task_assignments_email
        ON task_assignments (LOWER(volunteer_email), status);

      CREATE TABLE IF NOT EXISTS task_assignment_history (
        id VARCHAR(100) PRIMARY KEY,
        task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
        task_id VARCHAR(100) NOT NULL,
        assignment_id VARCHAR(100),
        candidate_id VARCHAR(100),
        action VARCHAR(50) NOT NULL CHECK (
          action IN ('ASSIGNED', 'REASSIGNED', 'CANCELLED', 'STATUS_CHANGED', 'SUBMITTED', 'REVIEWED')
        ),
        previous_volunteer_id VARCHAR(100),
        previous_volunteer_name VARCHAR(255),
        new_volunteer_id VARCHAR(100),
        new_volunteer_name VARCHAR(255),
        actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        actor_name VARCHAR(255),
        actor_role VARCHAR(64),
        reason TEXT,
        previous_status VARCHAR(50),
        new_status VARCHAR(50),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_task_assignment_history_task
        ON task_assignment_history (task_source, task_id, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_task_assignment_history_asg
        ON task_assignment_history (assignment_id, created_at DESC);

      ALTER TABLE task_evidence ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);
      CREATE INDEX IF NOT EXISTS idx_task_evidence_assignment ON task_evidence (assignment_id);
      ALTER TABLE task_submissions ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);
      CREATE INDEX IF NOT EXISTS idx_task_submissions_assignment ON task_submissions (assignment_id);
      ALTER TABLE task_assignments DROP CONSTRAINT IF EXISTS task_assignments_status_check;
      ALTER TABLE task_assignments ADD CONSTRAINT task_assignments_status_check CHECK (
        status IN (
          'Pending', 'Assigned', 'Accepted', 'In Progress', 'Submitted for Review',
          'Correction Required', 'Resubmitted', 'Approved', 'Completed', 'Rejected', 'Reassigned', 'Cancelled'
        )
      );
    `);
  } catch (err) {
    console.warn('[Batch 4] Schema initialization warning:', err.message);
  }
}

export function formatAssignmentRow(r) {
  if (!r) return null;
  const status = cleanStr(r.status) || 'Assigned';
  return {
    id: r.id,
    taskSource: r.task_source,
    taskId: String(r.task_id),
    candidateId: r.candidate_id || null,
    campaignId: r.campaign_id || null,
    volunteerId: r.volunteer_id,
    volunteerUserId: r.volunteer_user_id ?? null,
    scopedMemberId: r.scoped_member_id || null,
    volunteerName: r.volunteer_name || 'Assigned Volunteer',
    volunteerEmail: r.volunteer_email || null,
    volunteerRole: r.volunteer_role || 'Field Volunteer',
    volunteerWard: r.volunteer_ward || '',
    volunteerBooth: r.volunteer_booth || '',
    status,
    isActive: !ASSIGNMENT_ONLY_STATUSES.has(status),
    operationalScope: r.operational_scope || null,
    notes: r.notes || null,
    completionNotes: r.completion_notes || null,
    completedMetric: Number(r.completed_metric || 0),
    assignedByUserId: r.assigned_by_user_id ?? null,
    assignedByName: r.assigned_by_name || null,
    assignedByRole: r.assigned_by_role || null,
    assignedAt: r.assigned_at || null,
    acceptedAt: r.accepted_at || null,
    startedAt: r.started_at || null,
    submittedAt: r.submitted_at || null,
    completedAt: r.completed_at || null,
    reassignedAt: r.reassigned_at || null,
    cancelledAt: r.cancelled_at || null,
    updatedAt: r.updated_at || null
  };
}

export function formatAssignmentHistoryRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    taskSource: r.task_source,
    taskId: String(r.task_id),
    assignmentId: r.assignment_id || null,
    candidateId: r.candidate_id || null,
    action: r.action,
    previousVolunteerId: r.previous_volunteer_id || null,
    previousVolunteerName: r.previous_volunteer_name || null,
    newVolunteerId: r.new_volunteer_id || null,
    newVolunteerName: r.new_volunteer_name || null,
    actorUserId: r.actor_user_id ?? null,
    actorName: r.actor_name || null,
    actorRole: r.actor_role || null,
    reason: r.reason || null,
    previousStatus: r.previous_status || null,
    newStatus: r.new_status || null,
    metadata: r.metadata || {},
    createdAt: r.created_at || null
  };
}

function getAssignmentProgressWeight(status) {
  const norm = normalizeTaskStatus(status) || status;
  switch (norm) {
    case 'Completed':
    case 'Approved':
      return 100;
    case 'Submitted for Review':
    case 'Resubmitted':
      return 85;
    case 'In Progress':
      return 50;
    case 'Correction Required':
      return 40;
    case 'Accepted':
      return 10;
    case 'Assigned':
    case 'Pending':
    case 'Rejected':
    default:
      return 0;
  }
}

export function computeAssignmentSummary(assignmentRows = [], fallbackTaskStatus = null) {
  const formatted = assignmentRows.map(r => (r.taskSource ? r : formatAssignmentRow(r)));
  const active = formatted.filter(a => !ASSIGNMENT_ONLY_STATUSES.has(a.status));
  const reassignedCount = formatted.filter(a => a.status === 'Reassigned').length;
  const cancelledCount = formatted.filter(a => a.status === 'Cancelled').length;

  const totalAssigned = active.length;
  const acceptedCount = active.filter(a => a.status === 'Accepted').length;
  const inProgressCount = active.filter(a => a.status === 'In Progress').length;
  const submittedCount = active.filter(a => a.status === 'Submitted for Review').length;
  const resubmittedCount = active.filter(a => a.status === 'Resubmitted').length;
  const correctionCount = active.filter(a => a.status === 'Correction Required').length;
  const completedCount = active.filter(a => a.status === 'Completed' || a.status === 'Approved').length;
  const pendingOrAssignedCount = active.filter(a => a.status === 'Assigned' || a.status === 'Pending').length;
  const activeExecutionCount = acceptedCount + inProgressCount + submittedCount + resubmittedCount + correctionCount;
  const rejectedCount = active.filter(a => a.status === 'Rejected').length;

  const normalizedFallback = normalizeTaskStatus(fallbackTaskStatus);
  const parentIsTerminal = Boolean(normalizedFallback && TERMINAL_STATUSES.has(normalizedFallback));

  let derivedProgressPct = 0;
  let derivedTaskStatus = normalizedFallback || 'Pending';

  if (totalAssigned > 0) {
    const sumWeights = active.reduce((acc, a) => acc + getAssignmentProgressWeight(a.status), 0);
    derivedProgressPct = Math.round(sumWeights / totalAssigned);

    if (parentIsTerminal) {
      derivedTaskStatus = normalizedFallback;
      if (normalizedFallback === 'Completed' || normalizedFallback === 'Approved') {
        derivedProgressPct = 100;
      }
    } else if (totalAssigned === 1) {
      derivedTaskStatus = normalizeTaskStatus(active[0].status) || derivedTaskStatus;
    } else {
      const reviewQueueCount = submittedCount + resubmittedCount;
      if (completedCount === totalAssigned) {
        derivedTaskStatus = active.every(a => a.status === 'Approved') ? 'Approved' : 'Completed';
      } else if (rejectedCount === totalAssigned) {
        derivedTaskStatus = 'Rejected';
      } else if (reviewQueueCount > 0 && (reviewQueueCount + completedCount) === totalAssigned) {
        derivedTaskStatus = resubmittedCount > 0 && submittedCount === 0 ? 'Resubmitted' : 'Submitted for Review';
      } else if (inProgressCount > 0 || reviewQueueCount > 0 || completedCount > 0 || correctionCount > 0) {
        derivedTaskStatus = 'In Progress';
      } else if (acceptedCount > 0) {
        derivedTaskStatus = 'Accepted';
      } else if (pendingOrAssignedCount > 0) {
        derivedTaskStatus = 'Assigned';
      }
    }
  }

  return {
    totalAssigned,
    activeCount: totalAssigned,
    pendingOrAssignedCount,
    assignedUnacceptedCount: pendingOrAssignedCount,
    acceptedCount,
    inProgressCount,
    submittedCount,
    resubmittedCount,
    correctionCount,
    activeExecutionCount,
    completedCount,
    rejectedCount,
    reassignedCount,
    cancelledCount,
    derivedProgressPct,
    derivedTaskStatus
  };
}

/**
 * Collects verified volunteer identity keys for the authenticated caller.
 * Fails closed with { ambiguous: true } when multiple distinct volunteer/member records match.
 */
export async function collectVolunteerCallerKeys(db, sessionUser) {
  if (!sessionUser) {
    return { ambiguous: false, keys: new Set(), dbUserIdNum: null, userEmail: '', userIdStr: '', userCode: '', volId: '', volUserId: '', scopedId: '', scopedMemberId: '' };
  }

  const userEmail = cleanStr(sessionUser.email).toLowerCase();
  const rawDbId = sessionUser.dbId ?? sessionUser.id ?? '';
  const dbUserIdNum = /^\d+$/.test(String(rawDbId)) ? parseInt(String(rawDbId), 10) : null;
  const userIdStr = cleanStr(rawDbId || sessionUser.userId);
  const userCode = cleanStr(sessionUser.userCode || sessionUser.userId);

  let volRows = [];
  let scopedRows = [];
  let resolvedDbUserId = dbUserIdNum;
  let resolvedUserCode = userCode;

  if (db && typeof db.query === 'function') {
    try {
      const uRes = await db.query(
        `SELECT id, user_code, email FROM users WHERE ($1 <> '' AND LOWER(email) = $1) OR ($2 <> '' AND CAST(id AS TEXT) = $2) OR ($3 <> '' AND user_code = $3) LIMIT 1;`,
        [userEmail, userIdStr, userCode]
      );
      if (uRes?.rows?.[0]) {
        if (resolvedDbUserId === null && /^\d+$/.test(String(uRes.rows[0].id))) {
          resolvedDbUserId = parseInt(String(uRes.rows[0].id), 10);
        }
        if (!resolvedUserCode && uRes.rows[0].user_code) {
          resolvedUserCode = cleanStr(uRes.rows[0].user_code);
        }
      }
    } catch (_) {}

    try {
      const vRes = await db.query(
        `SELECT id, user_id, email, candidate_id, is_deleted FROM volunteers
         WHERE ($1 <> '' AND LOWER(email) = $1)
            OR ($2 <> '' AND (user_id = $2 OR CAST(id AS TEXT) = $2))
            OR ($3 <> '' AND (user_id = $3 OR CAST(id AS TEXT) = $3));`,
        [userEmail, userIdStr, resolvedUserCode]
      );
      volRows = (vRes?.rows || []).filter(r => r.is_deleted !== true);
      const distinctVolIds = Array.from(new Set(volRows.map(r => String(r.id)).filter(Boolean)));
      if (distinctVolIds.length > 1) {
        return { ambiguous: true, reason: 'Multiple distinct volunteer records match this authenticated identity.' };
      }
    } catch (_) {}

    try {
      const sRes = await db.query(
        `SELECT id, member_id, email, candidate_id, is_deleted FROM scoped_team_members
         WHERE ($1 <> '' AND email IS NOT NULL AND LOWER(email) = $1)
            OR ($2 <> '' AND (member_id = $2 OR CAST(id AS TEXT) = $2))
            OR ($3 <> '' AND (member_id = $3 OR CAST(id AS TEXT) = $3));`,
        [userEmail, userIdStr, resolvedUserCode]
      );
      scopedRows = (sRes?.rows || []).filter(r => r.is_deleted !== true);
      const distinctMemberKeys = Array.from(new Set(scopedRows.map(r => String(r.member_id || r.id)).filter(Boolean)));
      if (distinctMemberKeys.length > 1) {
        return { ambiguous: true, reason: 'Multiple distinct team member records match this authenticated identity.' };
      }
    } catch (_) {}
  }

  const volRecord = volRows[0] || {};
  const scopedMember = scopedRows[0] || {};
  const volId = cleanStr(volRecord.id);
  const volUserId = cleanStr(volRecord.user_id);
  const scopedId = cleanStr(scopedMember.id);
  const scopedMemberId = cleanStr(scopedMember.member_id);

  const keys = new Set(
    [
      volId,
      volUserId,
      scopedId,
      scopedMemberId,
      resolvedUserCode,
      userIdStr,
      resolvedDbUserId !== null ? String(resolvedDbUserId) : ''
    ].filter(Boolean)
  );

  return {
    ambiguous: false,
    dbUserIdNum: resolvedDbUserId,
    userEmail,
    userIdStr,
    userCode: resolvedUserCode,
    volId,
    volUserId,
    scopedId,
    scopedMemberId,
    volRecord,
    scopedMember,
    keys
  };
}

function assignmentMatchesCallerKeys(asgRow, callerKeys) {
  if (!asgRow || !callerKeys) return false;
  if (callerKeys.dbUserIdNum !== null && asgRow.volunteer_user_id !== null && asgRow.volunteer_user_id !== undefined) {
    if (Number(asgRow.volunteer_user_id) === Number(callerKeys.dbUserIdNum)) return true;
  }
  const email = cleanStr(asgRow.volunteer_email).toLowerCase();
  if (email && callerKeys.userEmail && email === callerKeys.userEmail) return true;
  const vid = cleanStr(asgRow.volunteer_id);
  const smid = cleanStr(asgRow.scoped_member_id);
  if (vid && callerKeys.keys.has(vid)) return true;
  if (smid && callerKeys.keys.has(smid)) return true;
  return false;
}

/**
 * Inspects task_assignments for (taskSource, taskId) against caller keys.
 * Guarantees that reassigned/cancelled volunteers CANNOT fall back to legacy task columns.
 */
export async function findAssignmentStateForCaller(db, taskSource, taskId, callerKeys) {
  if (!db || typeof db.query !== 'function' || !taskSource || !taskId) {
    return { hasAnyAssignmentsForTask: false, activeAssignment: null, revokedAssignments: [] };
  }
  try {
    const res = await db.query(
      `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 ORDER BY assigned_at DESC;`,
      [taskSource, String(taskId)]
    );
    const rows = res?.rows || [];
    if (rows.length === 0) {
      return { hasAnyAssignmentsForTask: false, activeAssignment: null, revokedAssignments: [] };
    }
    const matching = rows.filter(r => assignmentMatchesCallerKeys(r, callerKeys));
    const activeAssignment = matching.find(r => !ASSIGNMENT_ONLY_STATUSES.has(r.status)) || null;
    const revokedAssignments = matching.filter(r => ASSIGNMENT_ONLY_STATUSES.has(r.status));
    return {
      hasAnyAssignmentsForTask: true,
      activeAssignment,
      revokedAssignments,
      allTaskAssignments: rows
    };
  } catch (_) {
    return { hasAnyAssignmentsForTask: false, activeAssignment: null, revokedAssignments: [] };
  }
}

/**
 * Resolves eligible volunteers for a task, strictly bounded by:
 * - Candidate hierarchy
 * - Active & non-deleted status (excludes Suspended/Inactive/Rejected/On Leave/Deleted)
 * - Campaign Manager operational scope (if actor is CM)
 */
export async function resolveEligibleVolunteers(db, actorUser, taskEntry, options = {}) {
  if (!db || typeof db.query !== 'function') return { volunteers: [], cmContext: null };

  const task = taskEntry?.row || taskEntry;
  const taskCandRaw = cleanStr(task?.candidate_id || task?.candidateId);
  const role = normalizeActorRole(actorUser?.role);
  const isSuper = isSuperAdmin(actorUser);

  let cmCtx = null;
  let matchingCmAssignment = null;
  if (!isSuper && role === 'campaign_manager') {
    const authRes = await authorizeCampaignManagerForTask(db, actorUser, taskEntry, {
      requireExplicitTaskBinding: taskEntry?.source === 'scoped_tasks'
    });
    if (!authRes.authorized) {
      const err = new Error(authRes.reason || 'Campaign Manager is not authorized for this task');
      err.statusCode = authRes.status || 403;
      err.code = authRes.code || 'FORBIDDEN_TASK_ACCESS';
      throw err;
    }
    cmCtx = authRes.mgrCtx;
    matchingCmAssignment = authRes.assignment;
  }

  let candIdentifiers = [];
  if (taskCandRaw) {
    const resolvedCand = await resolveCanonicalCandidate(db, taskCandRaw).catch(() => null);
    candIdentifiers = Array.from(new Set([
      ...(resolvedCand?.allIdentifiers || []),
      taskCandRaw
    ].filter(Boolean)));
  }

  if (candIdentifiers.length === 0) {
    return { volunteers: [], cmContext: cmCtx, matchingCmAssignment };
  }

  const [volRes, stmRes, usersRes] = await Promise.all([
    db.query(
      `SELECT id, user_id, candidate_id, campaign_id, name, email, phone, role, designation,
              ward, region, assigned_booth, assigned_booth_id, status, is_active, is_deleted,
              manager_id, reporting_manager_id
       FROM volunteers
       WHERE candidate_id = ANY($1)
         AND (is_deleted IS NULL OR is_deleted = false)
         AND (is_active IS NULL OR is_active = true);`,
      [candIdentifiers]
    ).catch(() => ({ rows: [] })),
    db.query(
      `SELECT id, member_id, candidate_id, campaign_id, assignment_id, manager_id, reporting_manager_id,
              name, email, phone, role, designation, ward, assigned_area, assigned_booth,
              assigned_booth_id, assigned_scope, status, is_active, is_deleted
       FROM scoped_team_members
       WHERE candidate_id = ANY($1)
         AND (is_deleted IS NULL OR is_deleted = false)
         AND (is_active IS NULL OR is_active = true);`,
      [candIdentifiers]
    ).catch(() => ({ rows: [] })),
    db.query(
      `SELECT id, user_code, email, name, role, status, assigned_candidate_id
       FROM users
       WHERE assigned_candidate_id = ANY($1);`,
      [candIdentifiers]
    ).catch(() => ({ rows: [] }))
  ]);

  const usersByEmail = new Map();
  const usersByCode = new Map();
  const usersById = new Map();
  for (const u of (usersRes?.rows || [])) {
    if (u.email) usersByEmail.set(u.email.toLowerCase().trim(), u);
    if (u.user_code) usersByCode.set(String(u.user_code).trim(), u);
    if (u.id !== null && u.id !== undefined) usersById.set(String(u.id), u);
  }

  const lookupUser = (email, ...ids) => {
    const em = cleanStr(email).toLowerCase();
    if (em && usersByEmail.has(em)) return usersByEmail.get(em);
    for (const idVal of ids) {
      const k = cleanStr(idVal);
      if (!k) continue;
      if (usersByCode.has(k)) return usersByCode.get(k);
      if (usersById.has(k)) return usersById.get(k);
    }
    return null;
  };

  // Fetch currently active assignments for this task so UI displays assignment status cleanly
  let activeAssignmentsByKey = new Map();
  if (taskEntry?.source && task?.id !== undefined && task?.id !== null) {
    try {
      const asgRes = await db.query(
        `SELECT * FROM task_assignments
         WHERE task_source = $1 AND task_id = $2 AND status NOT IN ('Reassigned', 'Cancelled');`,
        [taskEntry.source, String(task.id)]
      );
      for (const a of (asgRes?.rows || [])) {
        if (a.volunteer_id) activeAssignmentsByKey.set(String(a.volunteer_id), a);
        if (a.scoped_member_id) activeAssignmentsByKey.set(String(a.scoped_member_id), a);
        if (a.volunteer_email) activeAssignmentsByKey.set(a.volunteer_email.toLowerCase().trim(), a);
      }
    } catch (_) {}
  }

  const candidatesList = [];

  for (const v of (volRes?.rows || [])) {
    const st = cleanStr(v.status || 'Approved').toLowerCase();
    if (INELIGIBLE_VOLUNTEER_STATUSES.has(st)) continue;
    const matchedUser = lookupUser(v.email, v.user_id, v.id);
    if (matchedUser && INELIGIBLE_VOLUNTEER_STATUSES.has(cleanStr(matchedUser.status).toLowerCase())) {
      continue;
    }

    candidatesList.push({
      volunteerId: String(v.id),
      volunteerUserId: matchedUser ? Number(matchedUser.id) : (/^\d+$/.test(cleanStr(v.user_id)) ? Number(v.user_id) : null),
      userCode: matchedUser?.user_code || (!/^\d+$/.test(cleanStr(v.user_id)) ? cleanStr(v.user_id) : null),
      scopedMemberId: null,
      candidateId: v.candidate_id,
      campaignId: v.campaign_id || null,
      name: v.name || matchedUser?.name || 'Volunteer',
      email: cleanStr(v.email || matchedUser?.email).toLowerCase() || null,
      phone: v.phone || null,
      role: v.designation || v.role || 'Field Volunteer',
      rawRole: cleanStr(v.role || 'volunteer').toLowerCase(),
      ward: v.ward || v.region || '',
      booth: v.assigned_booth || '',
      boothId: v.assigned_booth_id || '',
      operationalScope: [v.ward || v.region, v.assigned_booth].filter(Boolean).join(' • '),
      managerId: cleanStr(v.manager_id || v.reporting_manager_id),
      assignmentId: null,
      status: v.status || 'Approved',
      sourceRegistry: 'volunteers',
      aliases: [String(v.id), cleanStr(v.user_id), cleanStr(matchedUser?.user_code), matchedUser ? String(matchedUser.id) : ''].filter(Boolean)
    });
  }

  for (const m of (stmRes?.rows || [])) {
    const st = cleanStr(m.status || 'Active').toLowerCase();
    if (INELIGIBLE_VOLUNTEER_STATUSES.has(st)) continue;
    const mRole = cleanStr(m.role).toLowerCase();
    if (mRole === 'campaign_manager' && options.excludeCampaignManagers !== false) continue;

    const matchedUser = lookupUser(m.email, m.member_id, m.id);
    if (matchedUser && INELIGIBLE_VOLUNTEER_STATUSES.has(cleanStr(matchedUser.status).toLowerCase())) {
      continue;
    }

    const emailKey = cleanStr(m.email || matchedUser?.email).toLowerCase();
    const existing = candidatesList.find(c =>
      (emailKey && c.email && c.email === emailKey) ||
      (m.member_id && c.aliases.includes(String(m.member_id))) ||
      c.aliases.includes(String(m.id))
    );

    if (existing) {
      existing.scopedMemberId = String(m.id);
      if (m.member_id && !existing.aliases.includes(String(m.member_id))) existing.aliases.push(String(m.member_id));
      if (!existing.aliases.includes(String(m.id))) existing.aliases.push(String(m.id));
      if (!existing.ward && (m.ward || m.assigned_area)) existing.ward = m.ward || m.assigned_area;
      if (!existing.booth && m.assigned_booth) existing.booth = m.assigned_booth;
      if (!existing.operationalScope && m.assigned_scope) existing.operationalScope = m.assigned_scope;
      if (!existing.managerId) existing.managerId = cleanStr(m.reporting_manager_id || m.manager_id);
      if (!existing.assignmentId) existing.assignmentId = cleanStr(m.assignment_id);
      if (!existing.campaignId && m.campaign_id) existing.campaignId = m.campaign_id;
    } else {
      const canonicalVolId = cleanStr(m.member_id || m.id);
      candidatesList.push({
        volunteerId: canonicalVolId,
        volunteerUserId: matchedUser ? Number(matchedUser.id) : null,
        userCode: matchedUser?.user_code || cleanStr(m.member_id) || null,
        scopedMemberId: String(m.id),
        candidateId: m.candidate_id,
        campaignId: m.campaign_id || null,
        name: m.name || matchedUser?.name || 'Field Member',
        email: emailKey || null,
        phone: m.phone || null,
        role: m.designation || m.role || 'Field Volunteer',
        rawRole: mRole || 'volunteer',
        ward: m.ward || m.assigned_area || '',
        booth: m.assigned_booth || '',
        boothId: m.assigned_booth_id || '',
        operationalScope: m.assigned_scope || [m.ward || m.assigned_area, m.assigned_booth].filter(Boolean).join(' • '),
        managerId: cleanStr(m.reporting_manager_id || m.manager_id),
        assignmentId: cleanStr(m.assignment_id),
        status: m.status || 'Active',
        sourceRegistry: 'scoped_team_members',
        aliases: Array.from(new Set([canonicalVolId, String(m.id), cleanStr(m.member_id), matchedUser ? String(matchedUser.id) : '', cleanStr(matchedUser?.user_code)].filter(Boolean)))
      });
    }
  }

  // Enforce CM scope containment if caller is Campaign Manager
  const filtered = candidatesList.filter(vol => {
    if (isSuper || role !== 'campaign_manager' || !matchingCmAssignment) return true;

    // If volunteer is explicitly bound to a different CM assignment or manager (under narrowed scope), exclude
    if (vol.assignmentId && String(vol.assignmentId) !== String(matchingCmAssignment.id)) {
      return false;
    }
    if (vol.managerId && cmCtx && !cmCtx.possibleManagerIds.includes(vol.managerId)) {
      // Allow candidate-id as reporting_manager_id when CM is scoped to that candidate and volunteer location is inside CM scope
      const isCandMgr = candIdentifiers.includes(vol.managerId);
      if (!isCandMgr) return false;
    }

    const hasLocation = Boolean(vol.ward || vol.booth || vol.operationalScope);
    if (!hasLocation) {
      // Unlocated volunteer without conflicting manager is eligible only if CM is apex or explicitly manages them
      const directlyUnderCm = (vol.assignmentId && String(vol.assignmentId) === String(matchingCmAssignment.id)) ||
        (vol.managerId && cmCtx && cmCtx.possibleManagerIds.includes(vol.managerId));
      if (directlyUnderCm) return true;
    }

    return operationalScopeCoversTask(matchingCmAssignment, {
      operational_scope: vol.operationalScope || vol.ward || vol.booth,
      ward: vol.ward,
      assigned_booth: vol.booth,
      booth_code: vol.boothId
    });
  });

  const enriched = filtered.map(vol => {
    const activeAsg =
      activeAssignmentsByKey.get(vol.volunteerId) ||
      (vol.scopedMemberId && activeAssignmentsByKey.get(vol.scopedMemberId)) ||
      (vol.email && activeAssignmentsByKey.get(vol.email)) ||
      null;
    return {
      ...vol,
      currentlyAssigned: Boolean(activeAsg),
      currentAssignmentId: activeAsg?.id || null,
      currentAssignmentStatus: activeAsg?.status || null
    };
  });

  return { volunteers: enriched, cmContext: cmCtx, matchingCmAssignment };
}

/**
 * Strictly verifies a single requested volunteer target identifier against DB & scope.
 * Never resolves by display name alone; fails closed on deleted/inactive/cross-candidate/out-of-scope/ambiguous targets.
 */
export async function resolveAndVerifyVolunteerTarget(db, actorUser, taskEntry, rawTargetId) {
  const target = cleanStr(rawTargetId);
  if (!target) {
    return {
      authorized: false,
      status: 400,
      code: 'VOLUNTEER_ID_REQUIRED',
      error: 'A valid volunteer identifier is required.'
    };
  }

  const task = taskEntry?.row || taskEntry;
  const taskCandRaw = cleanStr(task?.candidate_id || task?.candidateId);
  const role = normalizeActorRole(actorUser?.role);
  const isSuper = isSuperAdmin(actorUser);

  // Check if target exists anywhere (to provide exact fail-closed 403/400 reasons instead of silent fallback)
  const [volMatches, stmMatches] = await Promise.all([
    db.query(
      `SELECT id, user_id, candidate_id, name, email, role, designation, ward, region, assigned_booth, status, is_active, is_deleted, manager_id, reporting_manager_id
       FROM volunteers
       WHERE CAST(id AS TEXT) = $1 OR user_id = $1 OR LOWER(COALESCE(email, '')) = LOWER($1);`,
      [target]
    ).catch(() => ({ rows: [] })),
    db.query(
      `SELECT id, member_id, candidate_id, assignment_id, manager_id, reporting_manager_id, name, email, role, designation, ward, assigned_area, assigned_booth, assigned_scope, status, is_active, is_deleted
       FROM scoped_team_members
       WHERE CAST(id AS TEXT) = $1 OR member_id = $1 OR LOWER(COALESCE(email, '')) = LOWER($1);`,
      [target]
    ).catch(() => ({ rows: [] }))
  ]);

  const allRawMatches = [...(volMatches?.rows || []), ...(stmMatches?.rows || [])];
  if (allRawMatches.length === 0) {
    return {
      authorized: false,
      status: 404,
      code: 'VOLUNTEER_NOT_FOUND',
      error: `Volunteer '${target}' was not found in the PostgreSQL registry.`
    };
  }

  // Detect true cross-person ambiguity
  const distinctIdentityEmails = Array.from(new Set(allRawMatches.map(r => cleanStr(r.email).toLowerCase()).filter(Boolean)));
  if (distinctIdentityEmails.length > 1) {
    return {
      authorized: false,
      status: 409,
      code: 'AMBIGUOUS_VOLUNTEER_TARGET',
      error: `Ambiguous volunteer identifier '${target}' matches multiple distinct volunteer accounts.`
    };
  }

  const firstRaw = allRawMatches[0];
  if (firstRaw.is_deleted === true || firstRaw.is_active === false) {
    return {
      authorized: false,
      status: 400,
      code: 'VOLUNTEER_INACTIVE_OR_DELETED',
      error: `Volunteer '${firstRaw.name || target}' is inactive or deleted and cannot be assigned.`
    };
  }

  const rawStatus = cleanStr(firstRaw.status || 'Active').toLowerCase();
  if (INELIGIBLE_VOLUNTEER_STATUSES.has(rawStatus)) {
    return {
      authorized: false,
      status: 400,
      code: 'VOLUNTEER_INELIGIBLE_STATUS',
      error: `Volunteer '${firstRaw.name || target}' has ineligible status '${firstRaw.status}'.`
    };
  }

  // Candidate boundary check
  if (taskCandRaw) {
    const anyCandMatches = [];
    for (const r of allRawMatches) {
      if (r.candidate_id && await candidatesEquivalent(db, r.candidate_id, taskCandRaw)) {
        anyCandMatches.push(r);
      }
    }
    if (anyCandMatches.length === 0) {
      return {
        authorized: false,
        status: 403,
        code: 'FORBIDDEN_VOLUNTEER_CROSS_CANDIDATE',
        error: `Forbidden: Volunteer '${firstRaw.name || target}' belongs to a different candidate campaign and cannot be assigned to this task.`
      };
    }
  }

  const eligibleResult = await resolveEligibleVolunteers(db, actorUser, taskEntry);
  const matchingEligible = eligibleResult.volunteers.filter(v =>
    v.volunteerId === target ||
    v.scopedMemberId === target ||
    (v.email && v.email === target.toLowerCase()) ||
    v.aliases.includes(target)
  );

  if (matchingEligible.length > 1) {
    return {
      authorized: false,
      status: 409,
      code: 'AMBIGUOUS_VOLUNTEER_TARGET',
      error: `Ambiguous volunteer identifier '${target}' matches multiple eligible volunteer records.`
    };
  }

  if (matchingEligible.length === 0) {
    if (!isSuper && role === 'campaign_manager') {
      return {
        authorized: false,
        status: 403,
        code: 'FORBIDDEN_VOLUNTEER_OUT_OF_SCOPE',
        error: `Forbidden: Volunteer '${firstRaw.name || target}' is outside your Campaign Manager operational scope.`
      };
    }
    return {
      authorized: false,
      status: 400,
      code: 'VOLUNTEER_NOT_ELIGIBLE',
      error: `Volunteer '${firstRaw.name || target}' is not eligible for assignment to this task.`
    };
  }

  return {
    authorized: true,
    volunteer: matchingEligible[0]
  };
}

/**
 * Authorizes a supervisor (SuperAdmin, Candidate, Candidate-scoped Admin, or Active Scoped CM) for managing task assignments.
 */
export async function authorizeSupervisorForTask(db, user, taskEntry) {
  if (!user || user.role === 'public') {
    return { authorized: false, status: 401, code: 'UNAUTHORIZED', reason: 'Authentication required' };
  }
  const role = normalizeActorRole(user.role);
  if (isSuperAdmin(user)) {
    return { authorized: true };
  }
  const task = taskEntry?.row || taskEntry;
  if (!task) {
    return { authorized: false, status: 404, code: 'TASK_NOT_FOUND', reason: 'Task not found' };
  }
  const taskCandId = cleanStr(task.candidate_id || task.candidateId);

  if (role === 'admin') {
    return await authorizeAdminForTask(db, user, task);
  }
  if (role === 'candidate') {
    if (!taskCandId) {
      return { authorized: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', reason: 'Task has no candidate scope attached' };
    }
    const callerCand = user.candidateId || user.assignedCandidateId || user.userCode || user.userId || user.id;
    const owns = isOwnCandidate(user, taskCandId) || await candidatesEquivalent(db, callerCand, taskCandId);
    if (!owns) {
      return { authorized: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', reason: 'Forbidden: Cannot manage assignments for another candidate\'s task.' };
    }
    return { authorized: true };
  }
  if (role === 'campaign_manager') {
    return await authorizeCampaignManagerForTask(db, user, taskEntry, {
      requireExplicitTaskBinding: taskEntry?.source === 'scoped_tasks'
    });
  }

  return {
    authorized: false,
    status: 403,
    code: 'FORBIDDEN_ROLE',
    reason: `Forbidden: Role '${role || 'unknown'}' is not authorized to assign or reassign task volunteers.`
  };
}

/**
 * Locks the parent task row (`FOR UPDATE`) and fails with 409 TASK_TERMINAL_IMMUTABLE
 * if the parent task is already in a terminal status (Completed, Approved, Rejected, Cancelled).
 */
async function lockAndAssertParentNotTerminal(db, taskSource, taskId, fallbackStatus = null) {
  let parentRow = null;
  if (taskSource === 'scoped_tasks') {
    const res = await db.query(
      `SELECT * FROM scoped_tasks WHERE id = $1 FOR UPDATE;`,
      [String(taskId)]
    );
    parentRow = res?.rows?.[0] || null;
  } else {
    const lookupId = /^\d+$/.test(String(taskId)) ? Number(taskId) : String(taskId);
    const res = await db.query(
      `SELECT * FROM tasks WHERE id = $1 FOR UPDATE;`,
      [lookupId]
    );
    parentRow = res?.rows?.[0] || null;
  }

  if (!parentRow) {
    const err = new Error(`Parent task '${taskId}' was not found in '${taskSource}'.`);
    err.statusCode = 404;
    err.code = 'TASK_NOT_FOUND';
    throw err;
  }

  const parentStatus = normalizeTaskStatus(parentRow.status || fallbackStatus) || 'Pending';
  if (TERMINAL_STATUSES.has(parentStatus)) {
    const err = new Error(`Cannot mutate volunteer assignments: parent task '${taskId}' is already in terminal status '${parentStatus}'.`);
    err.statusCode = 409;
    err.code = 'TASK_TERMINAL_IMMUTABLE';
    throw err;
  }

  return parentRow;
}

/**
 * Recomputes parent task progress/status safely from active task_assignments without overwriting individual rows.
 */
export async function recomputeParentTaskRollup(db, taskSource, taskId) {
  if (!db || typeof db.query !== 'function' || !taskSource || !taskId) return null;
  const res = await db.query(
    `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 ORDER BY assigned_at ASC;`,
    [taskSource, String(taskId)]
  );
  const rows = res?.rows || [];
  if (rows.length === 0) return null;

  const summary = computeAssignmentSummary(rows);
  if (summary.totalAssigned === 0) return summary;

  if (taskSource === 'scoped_tasks') {
    const taskRes = await db.query(`SELECT status, progress_pct FROM scoped_tasks WHERE id = $1 LIMIT 1;`, [String(taskId)]);
    const curStatus = normalizeTaskStatus(taskRes?.rows?.[0]?.status) || 'Pending';

    // Terminal parent tasks (Completed, Approved, Rejected, Cancelled) must NEVER be downgraded or overwritten by rollups
    if (TERMINAL_STATUSES.has(curStatus)) {
      return {
        ...summary,
        derivedTaskStatus: curStatus,
        derivedProgressPct: (curStatus === 'Completed' || curStatus === 'Approved') ? 100 : summary.derivedProgressPct
      };
    }

    let nextStatus = curStatus;
    const reviewQueueCount = summary.submittedCount + summary.resubmittedCount;
    if (summary.completedCount === summary.totalAssigned) {
      nextStatus = summary.derivedTaskStatus;
    } else if (reviewQueueCount > 0 && (reviewQueueCount + summary.completedCount) === summary.totalAssigned) {
      nextStatus = summary.resubmittedCount > 0 && summary.submittedCount === 0 ? 'Resubmitted' : 'Submitted for Review';
    } else if (summary.inProgressCount > 0 || reviewQueueCount > 0 || summary.completedCount > 0 || summary.correctionCount > 0) {
      nextStatus = 'In Progress';
    } else if (summary.acceptedCount > 0) {
      nextStatus = 'Accepted';
    } else if (curStatus === 'Pending' || curStatus === 'Submitted for Review') {
      nextStatus = 'Assigned';
    }

    await db.query(
      `UPDATE scoped_tasks
       SET status = $1,
           progress_pct = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3;`,
      [nextStatus, summary.derivedProgressPct, String(taskId)]
    );
  } else {
    const taskRes = await db.query(`SELECT status FROM tasks WHERE id = $1 LIMIT 1;`, [Number(taskId)]);
    const curStatus = normalizeTaskStatus(taskRes?.rows?.[0]?.status) || 'Pending';

    // Terminal parent tasks (Completed, Approved, Rejected, Cancelled) must NEVER be downgraded or overwritten by rollups
    if (TERMINAL_STATUSES.has(curStatus)) {
      return {
        ...summary,
        derivedTaskStatus: curStatus,
        derivedProgressPct: (curStatus === 'Completed' || curStatus === 'Approved') ? 100 : summary.derivedProgressPct
      };
    }

    let nextStatus = curStatus;
    const reviewQueueCount = summary.submittedCount + summary.resubmittedCount;
    if (summary.completedCount === summary.totalAssigned) {
      nextStatus = summary.derivedTaskStatus;
    } else if (reviewQueueCount > 0 && (reviewQueueCount + summary.completedCount) === summary.totalAssigned) {
      nextStatus = summary.resubmittedCount > 0 && summary.submittedCount === 0 ? 'Resubmitted' : 'Submitted for Review';
    } else if (summary.inProgressCount > 0 || reviewQueueCount > 0 || summary.completedCount > 0 || summary.correctionCount > 0) {
      nextStatus = 'In Progress';
    } else if (summary.acceptedCount > 0) {
      nextStatus = 'Accepted';
    } else if (curStatus === 'Pending' || curStatus === 'Submitted for Review') {
      nextStatus = 'Assigned';
    }

    await db.query(
      `UPDATE tasks
       SET status = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2;`,
      [nextStatus, Number(taskId)]
    );
  }

  return summary;
}

/**
 * Atomically assigns one or multiple verified volunteers to a task.
 * Should be executed inside an active DB transaction (client).
 */
export async function assignVolunteersToTask(db, actorUser, taskEntry, rawVolunteerIds, options = {}) {
  const { notes = null, operationalScope = null, replaceExisting = false } = options;
  const task = taskEntry?.row || taskEntry;
  const taskSource = taskEntry.source;
  const taskId = String(task.id);
  const candidateId = cleanStr(task.candidate_id || task.candidateId) || null;
  const campaignId = cleanStr(task.campaign_id_str || task.campaign_id || task.campaignId) || null;

  const uniqueInputIds = Array.from(new Set(
    (Array.isArray(rawVolunteerIds) ? rawVolunteerIds : [rawVolunteerIds])
      .map(v => cleanStr(v))
      .filter(Boolean)
  ));

  if (uniqueInputIds.length === 0 && !replaceExisting) {
    const err = new Error('At least one volunteerId must be provided.');
    err.statusCode = 400;
    err.code = 'VOLUNTEER_IDS_REQUIRED';
    throw err;
  }

  // Acquire parent row lock and enforce terminal status immutability BEFORE any mutations
  await lockAndAssertParentNotTerminal(db, taskSource, taskId, task.status);

  // Verify every single volunteer strictly BEFORE mutating
  const verifiedVolunteers = [];
  const seenCanonicalVolIds = new Set();
  for (const vid of uniqueInputIds) {
    const check = await resolveAndVerifyVolunteerTarget(db, actorUser, taskEntry, vid);
    if (!check.authorized) {
      const err = new Error(check.error);
      err.statusCode = check.status || 403;
      err.code = check.code || 'FORBIDDEN_VOLUNTEER_TARGET';
      throw err;
    }
    if (!seenCanonicalVolIds.has(check.volunteer.volunteerId)) {
      seenCanonicalVolIds.add(check.volunteer.volunteerId);
      verifiedVolunteers.push(check.volunteer);
    }
  }

  const actorUserId = /^\d+$/.test(String(actorUser?.dbId ?? actorUser?.id ?? ''))
    ? parseInt(String(actorUser.dbId ?? actorUser.id), 10)
    : null;
  const actorName = cleanStr(actorUser?.name || actorUser?.email || 'Supervisor');
  const actorRole = normalizeActorRole(actorUser?.role || 'supervisor') || 'supervisor';

  const existingRes = await db.query(
    `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 AND status NOT IN ('Reassigned', 'Cancelled');`,
    [taskSource, taskId]
  );
  const existingActive = existingRes?.rows || [];
  const existingByVolId = new Map(existingActive.map(r => [String(r.volunteer_id), r]));

  const createdAssignments = [];
  const skippedDuplicates = [];
  const cancelledAssignments = [];

  if (replaceExisting) {
    for (const activeRow of existingActive) {
      if (!seenCanonicalVolIds.has(String(activeRow.volunteer_id))) {
        const upd = await db.query(
          `UPDATE task_assignments
           SET status = 'Cancelled', cancelled_at = NOW(), updated_at = NOW()
           WHERE id = $1
           RETURNING *;`,
          [activeRow.id]
        );
        if (upd?.rows?.[0]) {
          cancelledAssignments.push(formatAssignmentRow(upd.rows[0]));
        }
        await db.query(
          `INSERT INTO task_assignment_history (
            id, task_source, task_id, assignment_id, candidate_id, action,
            previous_volunteer_id, previous_volunteer_name, actor_user_id, actor_name, actor_role,
            reason, previous_status, new_status
          ) VALUES ($1, $2, $3, $4, $5, 'CANCELLED', $6, $7, $8, $9, $10, $11, $12, 'Cancelled');`,
          [
            genId('ahist'),
            taskSource,
            taskId,
            activeRow.id,
            candidateId,
            activeRow.volunteer_id,
            activeRow.volunteer_name,
            actorUserId,
            actorName,
            actorRole,
            notes || 'Removed from active task roster',
            activeRow.status
          ]
        );
      }
    }
  }

  for (const vol of verifiedVolunteers) {
    if (existingByVolId.has(vol.volunteerId)) {
      skippedDuplicates.push(formatAssignmentRow(existingByVolId.get(vol.volunteerId)));
      continue;
    }

    const asgId = genId('asg');
    const effScope = operationalScope || task.operational_scope || vol.operationalScope || vol.ward || vol.booth || null;

    let insRow = null;
    try {
      const ins = await db.query(
        `INSERT INTO task_assignments (
          id, task_source, task_id, candidate_id, campaign_id,
          volunteer_id, volunteer_user_id, scoped_member_id, volunteer_name, volunteer_email,
          volunteer_role, volunteer_ward, volunteer_booth,
          status, operational_scope, notes,
          assigned_by_user_id, assigned_by_name, assigned_by_role,
          assigned_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13,
          'Assigned', $14, $15,
          $16, $17, $18,
          NOW(), NOW()
        )
        ON CONFLICT (task_source, task_id, volunteer_id) WHERE status NOT IN ('Reassigned', 'Cancelled') DO NOTHING
        RETURNING *;`,
        [
          asgId,
          taskSource,
          taskId,
          candidateId,
          campaignId,
          vol.volunteerId,
          vol.volunteerUserId || null,
          vol.scopedMemberId || null,
          vol.name,
          vol.email || null,
          vol.role || 'Field Volunteer',
          vol.ward || null,
          vol.booth || null,
          effScope,
          notes || null,
          actorUserId,
          actorName,
          actorRole
        ]
      );
      insRow = ins?.rows?.[0] || null;
    } catch (insErr) {
      if (insErr?.code === '23505') {
        const dupRes = await db.query(
          `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 AND volunteer_id = $3 AND status NOT IN ('Reassigned', 'Cancelled') LIMIT 1;`,
          [taskSource, taskId, vol.volunteerId]
        );
        if (dupRes?.rows?.[0]) {
          skippedDuplicates.push(formatAssignmentRow(dupRes.rows[0]));
          continue;
        }
        const err = new Error(`Volunteer '${vol.name}' already has an active assignment on this task.`);
        err.statusCode = 409;
        err.code = 'DUPLICATE_ACTIVE_ASSIGNMENT';
        throw err;
      }
      throw insErr;
    }

    if (!insRow) {
      const dupRes = await db.query(
        `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 AND volunteer_id = $3 AND status NOT IN ('Reassigned', 'Cancelled') LIMIT 1;`,
        [taskSource, taskId, vol.volunteerId]
      );
      if (dupRes?.rows?.[0]) {
        skippedDuplicates.push(formatAssignmentRow(dupRes.rows[0]));
      }
      continue;
    }

    const formatted = formatAssignmentRow(insRow);
    createdAssignments.push(formatted);

    await db.query(
      `INSERT INTO task_assignment_history (
        id, task_source, task_id, assignment_id, candidate_id, action,
        new_volunteer_id, new_volunteer_name, actor_user_id, actor_name, actor_role,
        reason, previous_status, new_status, metadata
      ) VALUES ($1, $2, $3, $4, $5, 'ASSIGNED', $6, $7, $8, $9, $10, $11, NULL, 'Assigned', $12::jsonb);`,
      [
        genId('ahist'),
        taskSource,
        taskId,
        asgId,
        candidateId,
        vol.volunteerId,
        vol.name,
        actorUserId,
        actorName,
        actorRole,
        notes || 'Assigned to task',
        JSON.stringify({ volunteerEmail: vol.email || null, volunteerRole: vol.role || null })
      ]
    );
  }

  const allRes = await db.query(
    `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 ORDER BY assigned_at DESC;`,
    [taskSource, taskId]
  );
  const allAssignments = (allRes?.rows || []).map(formatAssignmentRow);
  const summary = await recomputeParentTaskRollup(db, taskSource, taskId);

  return {
    createdAssignments,
    skippedDuplicates,
    cancelledAssignments,
    assignments: allAssignments,
    summary: summary || computeAssignmentSummary(allAssignments, task.status)
  };
}

/**
 * Atomically reassigns one volunteer assignment on a task to a new verified volunteer,
 * preserving append-only history and leaving all other volunteer assignments and prior evidence isolated.
 */
export async function reassignTaskVolunteer(db, actorUser, taskEntry, assignmentId, newVolunteerId, reason = '') {
  const task = taskEntry?.row || taskEntry;
  const taskSource = taskEntry.source;
  const taskId = String(task.id);
  const candidateId = cleanStr(task.candidate_id || task.candidateId) || null;
  const campaignId = cleanStr(task.campaign_id_str || task.campaign_id || task.campaignId) || null;

  const cleanReason = cleanStr(reason);
  if (!cleanReason) {
    const err = new Error('A non-empty reason is required when reassigning a volunteer assignment.');
    err.statusCode = 400;
    err.code = 'REASON_REQUIRED';
    throw err;
  }

  // Acquire parent row lock and enforce terminal status immutability
  await lockAndAssertParentNotTerminal(db, taskSource, taskId, task.status);

  const asgRes = await db.query(
    `SELECT * FROM task_assignments WHERE id = $1 AND task_source = $2 AND task_id = $3 FOR UPDATE;`,
    [String(assignmentId), taskSource, taskId]
  );
  const oldAsg = asgRes?.rows?.[0];
  if (!oldAsg) {
    const err = new Error(`Assignment '${assignmentId}' was not found on this task.`);
    err.statusCode = 404;
    err.code = 'ASSIGNMENT_NOT_FOUND';
    throw err;
  }

  if (ASSIGNMENT_ONLY_STATUSES.has(oldAsg.status)) {
    const err = new Error(`Assignment '${assignmentId}' is already '${oldAsg.status}' and cannot be reassigned again.`);
    err.statusCode = 409;
    err.code = 'ASSIGNMENT_ALREADY_CLOSED';
    throw err;
  }

  if (oldAsg.status === 'Completed' || oldAsg.status === 'Approved') {
    const err = new Error(`Completed/Approved assignment '${assignmentId}' cannot be reassigned.`);
    err.statusCode = 409;
    err.code = 'ASSIGNMENT_COMPLETED_IMMUTABLE';
    throw err;
  }

  const check = await resolveAndVerifyVolunteerTarget(db, actorUser, taskEntry, newVolunteerId);
  if (!check.authorized) {
    const err = new Error(check.error);
    err.statusCode = check.status || 403;
    err.code = check.code || 'FORBIDDEN_VOLUNTEER_TARGET';
    throw err;
  }
  const newVol = check.volunteer;

  if (String(oldAsg.volunteer_id) === String(newVol.volunteerId)) {
    const err = new Error(`Volunteer '${newVol.name}' is already the assignee on this assignment.`);
    err.statusCode = 409;
    err.code = 'SAME_VOLUNTEER_REASSIGNMENT';
    throw err;
  }

  // Check if new volunteer already holds another active assignment on the same task
  const dupCheck = await db.query(
    `SELECT id FROM task_assignments
     WHERE task_source = $1 AND task_id = $2 AND volunteer_id = $3 AND status NOT IN ('Reassigned', 'Cancelled')
     LIMIT 1;`,
    [taskSource, taskId, newVol.volunteerId]
  );
  if (dupCheck?.rows?.length > 0) {
    const err = new Error(`Volunteer '${newVol.name}' already has an active assignment on this task.`);
    err.statusCode = 409;
    err.code = 'DUPLICATE_ACTIVE_ASSIGNMENT';
    throw err;
  }

  const actorUserId = /^\d+$/.test(String(actorUser?.dbId ?? actorUser?.id ?? ''))
    ? parseInt(String(actorUser.dbId ?? actorUser.id), 10)
    : null;
  const actorName = cleanStr(actorUser?.name || actorUser?.email || 'Supervisor');
  const actorRole = normalizeActorRole(actorUser?.role || 'supervisor') || 'supervisor';

  // 1. Mark previous assignment Reassigned atomically (conditional WHERE guard prevents concurrent double-reassignment)
  const updatedOldRes = await db.query(
    `UPDATE task_assignments
     SET status = 'Reassigned',
         reassigned_at = NOW(),
         updated_at = NOW()
     WHERE id = $1 AND status NOT IN ('Reassigned', 'Cancelled')
     RETURNING *;`,
    [oldAsg.id]
  );
  if (!updatedOldRes?.rows?.[0]) {
    const err = new Error(`Assignment '${assignmentId}' was concurrently closed or reassigned.`);
    err.statusCode = 409;
    err.code = 'ASSIGNMENT_ALREADY_CLOSED';
    throw err;
  }

  // 2. Insert new active assignment row (starts clean at 'Assigned' without inheriting old volunteer's evidence)
  const newAsgId = genId('asg');
  let insNewRes;
  try {
    insNewRes = await db.query(
      `INSERT INTO task_assignments (
        id, task_source, task_id, candidate_id, campaign_id,
        volunteer_id, volunteer_user_id, scoped_member_id, volunteer_name, volunteer_email,
        volunteer_role, volunteer_ward, volunteer_booth,
        status, operational_scope, notes,
        assigned_by_user_id, assigned_by_name, assigned_by_role,
        assigned_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13,
        'Assigned', $14, $15,
        $16, $17, $18,
        NOW(), NOW()
      ) RETURNING *;`,
      [
        newAsgId,
        taskSource,
        taskId,
        candidateId,
        campaignId,
        newVol.volunteerId,
        newVol.volunteerUserId || null,
        newVol.scopedMemberId || null,
        newVol.name,
        newVol.email || null,
        newVol.role || 'Field Volunteer',
        newVol.ward || null,
        newVol.booth || null,
        oldAsg.operational_scope || task.operational_scope || newVol.operationalScope || null,
        oldAsg.notes || null,
        actorUserId,
        actorName,
        actorRole
      ]
    );
  } catch (insErr) {
    if (insErr?.code === '23505') {
      const err = new Error(`Volunteer '${newVol.name}' already holds an active assignment on this task.`);
      err.statusCode = 409;
      err.code = 'DUPLICATE_ACTIVE_ASSIGNMENT';
      throw err;
    }
    throw insErr;
  }

  // 3. Append immutable REASSIGNED event
  await db.query(
    `INSERT INTO task_assignment_history (
      id, task_source, task_id, assignment_id, candidate_id, action,
      previous_volunteer_id, previous_volunteer_name,
      new_volunteer_id, new_volunteer_name,
      actor_user_id, actor_name, actor_role,
      reason, previous_status, new_status, metadata
    ) VALUES (
      $1, $2, $3, $4, $5, 'REASSIGNED',
      $6, $7, $8, $9,
      $10, $11, $12,
      $13, $14, 'Assigned', $15::jsonb
    );`,
    [
      genId('ahist'),
      taskSource,
      taskId,
      newAsgId,
      candidateId,
      oldAsg.volunteer_id,
      oldAsg.volunteer_name,
      newVol.volunteerId,
      newVol.name,
      actorUserId,
      actorName,
      actorRole,
      cleanReason,
      oldAsg.status,
      JSON.stringify({ previousAssignmentId: oldAsg.id, newAssignmentId: newAsgId })
    ]
  );

  const summary = await recomputeParentTaskRollup(db, taskSource, taskId);

  return {
    previousAssignment: formatAssignmentRow(updatedOldRes.rows[0]),
    newAssignment: formatAssignmentRow(insNewRes.rows[0]),
    summary
  };
}

export async function cancelTaskAssignment(db, actorUser, taskEntry, assignmentId, reason = '') {
  const task = taskEntry?.row || taskEntry;
  const taskSource = taskEntry.source;
  const taskId = String(task.id);
  const candidateId = cleanStr(task.candidate_id || task.candidateId) || null;

  const cleanReason = cleanStr(reason);
  if (!cleanReason) {
    const err = new Error('A non-empty reason is required when cancelling a volunteer assignment.');
    err.statusCode = 400;
    err.code = 'REASON_REQUIRED';
    throw err;
  }

  // Acquire parent row lock and enforce terminal status immutability
  await lockAndAssertParentNotTerminal(db, taskSource, taskId, task.status);

  const asgRes = await db.query(
    `SELECT * FROM task_assignments WHERE id = $1 AND task_source = $2 AND task_id = $3 FOR UPDATE;`,
    [String(assignmentId), taskSource, taskId]
  );
  const existing = asgRes?.rows?.[0];
  if (!existing) {
    const err = new Error(`Assignment '${assignmentId}' was not found on this task.`);
    err.statusCode = 404;
    err.code = 'ASSIGNMENT_NOT_FOUND';
    throw err;
  }

  if (ASSIGNMENT_ONLY_STATUSES.has(existing.status)) {
    const err = new Error(`Assignment '${assignmentId}' is already '${existing.status}'.`);
    err.statusCode = 409;
    err.code = 'ASSIGNMENT_ALREADY_CLOSED';
    throw err;
  }

  const actorUserId = /^\d+$/.test(String(actorUser?.dbId ?? actorUser?.id ?? ''))
    ? parseInt(String(actorUser.dbId ?? actorUser.id), 10)
    : null;
  const actorName = cleanStr(actorUser?.name || actorUser?.email || 'Supervisor');
  const actorRole = normalizeActorRole(actorUser?.role || 'supervisor') || 'supervisor';

  const upd = await db.query(
    `UPDATE task_assignments
     SET status = 'Cancelled', cancelled_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND status NOT IN ('Reassigned', 'Cancelled')
     RETURNING *;`,
    [existing.id]
  );
  if (!upd?.rows?.[0]) {
    const err = new Error(`Assignment '${assignmentId}' was concurrently closed or cancelled.`);
    err.statusCode = 409;
    err.code = 'ASSIGNMENT_ALREADY_CLOSED';
    throw err;
  }

  await db.query(
    `INSERT INTO task_assignment_history (
      id, task_source, task_id, assignment_id, candidate_id, action,
      previous_volunteer_id, previous_volunteer_name,
      actor_user_id, actor_name, actor_role,
      reason, previous_status, new_status
    ) VALUES ($1, $2, $3, $4, $5, 'CANCELLED', $6, $7, $8, $9, $10, $11, $12, 'Cancelled');`,
    [
      genId('ahist'),
      taskSource,
      taskId,
      existing.id,
      candidateId,
      existing.volunteer_id,
      existing.volunteer_name,
      actorUserId,
      actorName,
      actorRole,
      cleanReason,
      existing.status
    ]
  );

  const summary = await recomputeParentTaskRollup(db, taskSource, taskId);
  return {
    cancelledAssignment: formatAssignmentRow(upd.rows[0]),
    summary
  };
}

export async function updateIndividualAssignmentStatus(db, actorUser, taskEntry, assignmentId, rawNextStatus, options = {}) {
  const { notes = null, completedMetric = null } = options;
  const task = taskEntry?.row || taskEntry;
  const taskSource = taskEntry.source;
  const taskId = String(task.id);
  const candidateId = cleanStr(task.candidate_id || task.candidateId) || null;
  const role = normalizeActorRole(actorUser?.role || 'volunteer') || 'volunteer';
  const isSuper = isSuperAdmin(actorUser);

  if (!rawNextStatus || !isValidTaskStatus(rawNextStatus)) {
    const err = new Error(`Invalid task status '${rawNextStatus || ''}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`);
    err.statusCode = 400;
    err.code = 'INVALID_TASK_STATUS';
    throw err;
  }
  const nextStatus = normalizeTaskStatus(rawNextStatus);

  const asgRes = await db.query(
    `SELECT * FROM task_assignments WHERE id = $1 AND task_source = $2 AND task_id = $3 FOR UPDATE;`,
    [String(assignmentId), taskSource, taskId]
  );
  const existing = asgRes?.rows?.[0];
  if (!existing) {
    const err = new Error(`Assignment '${assignmentId}' was not found on this task.`);
    err.statusCode = 404;
    err.code = 'ASSIGNMENT_NOT_FOUND';
    throw err;
  }

  if (ASSIGNMENT_ONLY_STATUSES.has(existing.status)) {
    const err = new Error(`Cannot update status on a '${existing.status}' assignment.`);
    err.statusCode = 403;
    err.code = 'FORBIDDEN_REVOKED_ASSIGNMENT';
    throw err;
  }

  const transition = validateTaskTransition(existing.status, nextStatus, isSuper ? 'super_admin' : role);
  if (!transition.valid) {
    const err = new Error(transition.error);
    err.statusCode = transition.statusCode || 400;
    err.code = transition.code || 'INVALID_TASK_TRANSITION';
    throw err;
  }

  const upd = await db.query(
    `UPDATE task_assignments
     SET status = $1::text,
         completion_notes = COALESCE($2, completion_notes),
         completed_metric = COALESCE($3, completed_metric),
         accepted_at = CASE WHEN $1::text IN ('Accepted', 'In Progress') AND accepted_at IS NULL THEN NOW() ELSE accepted_at END,
         started_at = CASE WHEN $1::text = 'In Progress' AND started_at IS NULL THEN NOW() ELSE started_at END,
         submitted_at = CASE WHEN $1::text IN ('Submitted for Review', 'Resubmitted') THEN NOW() ELSE submitted_at END,
         completed_at = CASE WHEN $1::text IN ('Completed', 'Approved') THEN NOW() ELSE completed_at END,
         updated_at = NOW()
     WHERE id = $4
     RETURNING *;`,
    [
      nextStatus,
      notes || null,
      completedMetric !== null && completedMetric !== undefined && Number.isFinite(Number(completedMetric))
        ? Number(completedMetric)
        : null,
      existing.id
    ]
  );

  const actorUserId = /^\d+$/.test(String(actorUser?.dbId ?? actorUser?.id ?? ''))
    ? parseInt(String(actorUser.dbId ?? actorUser.id), 10)
    : null;
  const actorName = cleanStr(actorUser?.name || actorUser?.email || 'User');
  const isReviewAction = (isSuper || role === 'candidate' || role === 'admin') &&
    (TERMINAL_STATUSES.has(nextStatus) || nextStatus === 'Correction Required');
  const histAction = (nextStatus === 'Submitted for Review' || nextStatus === 'Resubmitted')
    ? 'SUBMITTED'
    : (isReviewAction ? 'REVIEWED' : 'STATUS_CHANGED');

  await db.query(
    `INSERT INTO task_assignment_history (
      id, task_source, task_id, assignment_id, candidate_id, action,
      previous_volunteer_id, previous_volunteer_name,
      new_volunteer_id, new_volunteer_name,
      actor_user_id, actor_name, actor_role,
      reason, previous_status, new_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $7, $8, $9, $10, $11, $12, $13, $14);`,
    [
      genId('ahist'),
      taskSource,
      taskId,
      existing.id,
      candidateId,
      histAction,
      existing.volunteer_id,
      existing.volunteer_name,
      actorUserId,
      actorName,
      role || 'user',
      notes || `Status updated to ${nextStatus}`,
      existing.status,
      nextStatus
    ]
  );

  const summary = await recomputeParentTaskRollup(db, taskSource, taskId);
  return {
    assignment: formatAssignmentRow(upd.rows[0]),
    summary
  };
}

/**
 * Hydrates `assignments`, `assignmentSummary`, and `assignmentHistory` in bulk (zero N+1 queries)
 * for GET /api/tasks, GET /api/candidate/tasks, and GET /api/campaign-managers/scoped-tasks.
 */
export async function attachAssignmentsToTasks(db, taskSource, taskList, options = {}) {
  if (!db || typeof db.query !== 'function' || !Array.isArray(taskList) || taskList.length === 0) {
    return taskList || [];
  }
  const { includeHistory = true } = options;

  try {
    const taskIds = Array.from(new Set(
      taskList.map(t => String(t.dbId ?? t.id)).filter(Boolean)
    ));
    if (taskIds.length === 0) return taskList;

    const [asgRes, histRes] = await Promise.all([
      db.query(
        `SELECT * FROM task_assignments
         WHERE task_source = $1 AND task_id = ANY($2)
         ORDER BY assigned_at ASC;`,
        [taskSource, taskIds]
      ).catch(() => ({ rows: [] })),
      includeHistory
        ? db.query(
            `SELECT * FROM task_assignment_history
             WHERE task_source = $1 AND task_id = ANY($2)
             ORDER BY created_at DESC;`,
            [taskSource, taskIds]
          ).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] })
    ]);

    const asgMap = new Map();
    for (const raw of (asgRes?.rows || [])) {
      const k = String(raw.task_id);
      if (!asgMap.has(k)) asgMap.set(k, []);
      asgMap.get(k).push(formatAssignmentRow(raw));
    }

    const histMap = new Map();
    for (const raw of (histRes?.rows || [])) {
      const k = String(raw.task_id);
      if (!histMap.has(k)) histMap.set(k, []);
      histMap.get(k).push(formatAssignmentHistoryRow(raw));
    }

    return taskList.map(t => {
      const key = String(t.dbId ?? t.id);
      const rows = asgMap.get(key) || [];
      const activeRows = rows.filter(r => r.isActive);
      const summary = computeAssignmentSummary(rows, t.status);
      const historyRows = histMap.get(key) || [];
      return {
        ...t,
        assignments: rows,
        activeAssignments: activeRows,
        assignmentSummary: summary,
        assignmentHistory: historyRows
      };
    });
  } catch (err) {
    console.warn('[Batch 4] attachAssignmentsToTasks notice:', err.message);
    return taskList;
  }
}

/**
 * Fetches all tasks assigned to the authenticated volunteer via `task_assignments`,
 * separated cleanly by `(task_source, task_id)`, along with any `revokedTaskKeys` so
 * reassigned/cancelled volunteers do not regain access through legacy columns.
 */
export async function fetchVolunteerBatch4TaskRecords(db, callerKeys, candIdentifiers = []) {
  if (!db || typeof db.query !== 'function' || !callerKeys) {
    return { tasks: [], scopedTasks: [], revokedKeys: new Set() };
  }

  try {
    const keyArr = Array.from(callerKeys.keys || []);
    const email = callerKeys.userEmail || '';
    const uIdNum = callerKeys.dbUserIdNum ?? null;

    if (keyArr.length === 0 && !email && uIdNum === null) {
      return { tasks: [], scopedTasks: [], revokedKeys: new Set() };
    }

    const params = [keyArr, email, uIdNum];
    let sql = `
      SELECT * FROM task_assignments
      WHERE (
        (CARDINALITY($1::text[]) > 0 AND (volunteer_id = ANY($1) OR scoped_member_id = ANY($1)))
        OR ($2 <> '' AND volunteer_email IS NOT NULL AND LOWER(TRIM(volunteer_email)) = $2)
        OR ($3::integer IS NOT NULL AND volunteer_user_id = $3::integer)
      )`;
    if (Array.isArray(candIdentifiers) && candIdentifiers.length > 0) {
      params.push(candIdentifiers);
      sql += ` AND (candidate_id IS NULL OR candidate_id = ANY($${params.length}))`;
    }
    sql += ` ORDER BY assigned_at DESC;`;

    const asgRes = await db.query(sql, params).catch(() => ({ rows: [] }));
    const rows = asgRes?.rows || [];
    if (rows.length === 0) {
      return { tasks: [], scopedTasks: [], revokedKeys: new Set() };
    }

    const activeByKey = new Map();
    const revokedKeys = new Set();

    for (const r of rows) {
      const compositeKey = `${r.task_source}::${r.task_id}`;
      if (ASSIGNMENT_ONLY_STATUSES.has(r.status)) {
        revokedKeys.add(compositeKey);
      } else if (!activeByKey.has(compositeKey)) {
        activeByKey.set(compositeKey, r);
      }
    }

    // Active assignment always takes precedence over earlier historical revocation on re-assignment
    for (const k of activeByKey.keys()) {
      revokedKeys.delete(k);
    }

    const stdIds = [];
    const scopedIds = [];
    for (const asg of activeByKey.values()) {
      if (asg.task_source === 'tasks' && /^\d+$/.test(String(asg.task_id))) {
        stdIds.push(parseInt(String(asg.task_id), 10));
      } else if (asg.task_source === 'scoped_tasks') {
        scopedIds.push(String(asg.task_id));
      }
    }

    const [stdTasksRes, scopedTasksRes] = await Promise.all([
      stdIds.length > 0
        ? db.query(`SELECT * FROM tasks WHERE id = ANY($1);`, [stdIds]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
      scopedIds.length > 0
        ? db.query(`SELECT * FROM scoped_tasks WHERE id = ANY($1);`, [scopedIds]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] })
    ]);

    const tasks = (stdTasksRes?.rows || []).map(t => ({
      row: t,
      assignment: activeByKey.get(`tasks::${String(t.id)}`)
    }));
    const scopedTasks = (scopedTasksRes?.rows || []).map(st => ({
      row: st,
      assignment: activeByKey.get(`scoped_tasks::${String(st.id)}`)
    }));

    return { tasks, scopedTasks, revokedKeys };
  } catch (err) {
    console.warn('[Batch 4] fetchVolunteerBatch4TaskRecords notice:', err.message);
    return { tasks: [], scopedTasks: [], revokedKeys: new Set() };
  }
}
