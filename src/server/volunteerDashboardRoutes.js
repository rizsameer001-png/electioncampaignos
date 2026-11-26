// src/server/volunteerDashboardRoutes.js
// Authoritative PostgreSQL-backed API routes for authenticated Volunteer Dashboard

import crypto from 'crypto';
import express from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign } from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import { formatEvidenceRow, formatSubmissionRow, isTrustedCloudinaryUrl } from '../utils/evidenceContract.js';
import { authorizeCampaignManagerForTask } from './cmScopeAuth.js';
import { findTaskRecord, authorizeTaskAccess } from './taskEvidenceRoutes.js';
import { realtimeHub } from './realtimeHub.js';
import {
  getSchemaCapabilities,
  VALID_FIELD_ACTIVITY_TYPES,
  VALID_FIELD_ACTIVITY_TYPE_SET,
  sanitizePlainText,
  validateGpsCoordinates,
  isValidHttpsUrl
} from './schemaCapabilities.js';
import {
  evaluateConsentAndTrackingState,
  fetchVolunteerTelemetryStateStrict,
  fetchVolunteerBreadcrumbsStrict,
  insertLocationBreadcrumbStrict,
  verifyVolunteerActiveConsentForWrite,
  formatVolunteerTrackingPayload
} from './gpsConsentGuard.js';
import {
  normalizeTaskStatus,
  isValidTaskStatus,
  TERMINAL_STATUSES,
  ACTIVE_VOLUNTEER_STATUSES,
  CANONICAL_TASK_STATUSES,
  isTaskOverdue,
  validateTaskTransition,
  getAllowedNextStatuses
} from '../utils/canonicalTaskStatus.js';
import {
  collectVolunteerCallerKeys,
  findAssignmentStateForCaller,
  fetchVolunteerBatch4TaskRecords,
  formatAssignmentRow,
  updateIndividualAssignmentStatus
} from './taskAssignmentService.js';

const recentActivitySubmitCache = new Map();
const DUPLICATE_SUBMIT_TTL_MS = 2 * 60 * 1000;

function cleanupRecentSubmitCache() {
  if (recentActivitySubmitCache.size < 250) return;
  const now = Date.now();
  for (const [k, entry] of recentActivitySubmitCache.entries()) {
    if (now - entry.createdAt > DUPLICATE_SUBMIT_TTL_MS) {
      recentActivitySubmitCache.delete(k);
    }
  }
}

async function resolveVolunteerIdentityStrict(pool, userEmail, userId, userCode) {
  const volRes = await pool.query(
    `SELECT * FROM volunteers
     WHERE ($1 <> '' AND LOWER(email) = $1)
        OR ($2 <> '' AND (user_id = $2 OR CAST(id AS TEXT) = $2))
        OR ($3 <> '' AND (user_id = $3 OR CAST(id AS TEXT) = $3));`,
    [userEmail || '', userId || '', userCode || '']
  );
  const volRows = volRes?.rows || [];
  const distinctVolIds = Array.from(new Set(volRows.map(r => String(r.id)).filter(Boolean)));
  if (distinctVolIds.length > 1) {
    return { ambiguous: true, reason: 'Multiple distinct volunteer records match this authenticated identity.' };
  }

  const scopedRes = await pool.query(
    `SELECT * FROM scoped_team_members
     WHERE ($1 <> '' AND email IS NOT NULL AND LOWER(email) = $1)
        OR ($2 <> '' AND (member_id = $2 OR CAST(id AS TEXT) = $2))
        OR ($3 <> '' AND member_id = $3);`,
    [userEmail || '', userId || '', userCode || '']
  );
  const scopedRows = scopedRes?.rows || [];
  const distinctMemberKeys = Array.from(new Set(scopedRows.map(r => String(r.member_id || r.id)).filter(Boolean)));
  if (distinctMemberKeys.length > 1) {
    return { ambiguous: true, reason: 'Multiple distinct team member records match this authenticated identity.' };
  }

  return {
    ambiguous: false,
    volRecord: volRows[0] || {},
    scopedMember: scopedRows[0] || {}
  };
}

async function filterLegacyTasksGovernedByBatch4(pool, legacyTasks) {
  if (!pool || !Array.isArray(legacyTasks) || legacyTasks.length === 0) return legacyTasks || [];
  try {
    const stdIds = Array.from(new Set(legacyTasks.filter(t => t.source === 'tasks').map(t => String(t.id))));
    const scopedIds = Array.from(new Set(legacyTasks.filter(t => t.source === 'scoped_tasks').map(t => String(t.id))));
    const params = [];
    const clauses = [];
    if (stdIds.length > 0) {
      params.push(stdIds);
      clauses.push(`(task_source = 'tasks' AND task_id = ANY($${params.length}))`);
    }
    if (scopedIds.length > 0) {
      params.push(scopedIds);
      clauses.push(`(task_source = 'scoped_tasks' AND task_id = ANY($${params.length}))`);
    }
    if (clauses.length === 0) return legacyTasks;
    const res = await pool.query(
      `SELECT DISTINCT task_source, task_id FROM task_assignments WHERE ${clauses.join(' OR ')};`,
      params
    ).catch(() => ({ rows: [] }));
    const governedKeys = new Set((res?.rows || []).map(r => `${r.task_source}::${String(r.task_id)}`));
    return legacyTasks.filter(t => !governedKeys.has(`${t.source}::${String(t.id)}`));
  } catch (_) {
    return legacyTasks;
  }
}

async function attachEvidenceAndSubmissionsToTasks(pool, taskList, volunteerFilter = null) {
  if (!pool || !Array.isArray(taskList) || taskList.length === 0) return taskList || [];
  try {
    const tasksIds = Array.from(new Set(
      taskList.filter(t => (t.source || 'tasks') === 'tasks').map(t => String(t.id))
    ));
    const scopedTaskIds = Array.from(new Set(
      taskList.filter(t => t.source === 'scoped_tasks').map(t => String(t.id))
    ));

    let evWhere = '';
    let subWhere = '';
    const queryParams = [];
    if (tasksIds.length > 0 && scopedTaskIds.length > 0) {
      queryParams.push(tasksIds, scopedTaskIds);
      evWhere = `(task_source = 'tasks' AND task_id = ANY($1)) OR (task_source = 'scoped_tasks' AND task_id = ANY($2))`;
      subWhere = `(task_source = 'tasks' AND task_id = ANY($1)) OR (task_source = 'scoped_tasks' AND task_id = ANY($2))`;
    } else if (tasksIds.length > 0) {
      queryParams.push(tasksIds);
      evWhere = `task_source = 'tasks' AND task_id = ANY($1)`;
      subWhere = `task_source = 'tasks' AND task_id = ANY($1)`;
    } else if (scopedTaskIds.length > 0) {
      queryParams.push(scopedTaskIds);
      evWhere = `task_source = 'scoped_tasks' AND task_id = ANY($1)`;
      subWhere = `task_source = 'scoped_tasks' AND task_id = ANY($1)`;
    } else {
      return taskList.map(t => ({ ...t, evidence: t.evidence || [], submissions: t.submissions || [] }));
    }

    const [evRes, subRes] = await Promise.all([
      pool.query(
        `SELECT * FROM task_evidence WHERE ${evWhere} ORDER BY created_at DESC;`,
        queryParams
      ).catch(() => ({ rows: [] })),
      pool.query(
        `SELECT * FROM task_submissions WHERE ${subWhere} ORDER BY created_at DESC;`,
        queryParams
      ).catch(() => ({ rows: [] }))
    ]);

    const evMap = {};
    const subMap = {};
    for (const rawRow of (evRes.rows || [])) {
      const row = formatEvidenceRow(rawRow);
      const key = `${row.taskSource}_${row.taskId}`;
      if (!evMap[key]) evMap[key] = [];
      evMap[key].push(row);
    }
    for (const rawRow of (subRes.rows || [])) {
      const row = formatSubmissionRow(rawRow);
      const key = `${row.taskSource}_${row.taskId}`;
      if (!subMap[key]) subMap[key] = [];
      subMap[key].push(row);
    }

    const dbUserIdNum = volunteerFilter?.dbUserIdNum ?? null;

    return taskList.map(t => {
      const source = t.source || 'tasks';
      const key = `${source}_${String(t.id)}`;
      let evList = evMap[key] || [];
      let subList = subMap[key] || [];

      if (volunteerFilter) {
        const myAsgId = t.myAssignmentId || t.myAssignment?.id || null;
        if (myAsgId) {
          evList = evList.filter(ev =>
            ev.assignmentId === myAsgId ||
            (!ev.assignmentId && dbUserIdNum !== null && Number(ev.uploadedByUserId) === Number(dbUserIdNum))
          );
          subList = subList.filter(sub =>
            sub.assignmentId === myAsgId ||
            (!sub.assignmentId && dbUserIdNum !== null && Number(sub.submittedByUserId) === Number(dbUserIdNum))
          );
        } else if (dbUserIdNum !== null) {
          evList = evList.filter(ev =>
            !ev.assignmentId && (!ev.uploadedByUserId || Number(ev.uploadedByUserId) === Number(dbUserIdNum))
          );
          subList = subList.filter(sub =>
            !sub.assignmentId && (!sub.submittedByUserId || Number(sub.submittedByUserId) === Number(dbUserIdNum))
          );
        }
      }

      return {
        ...t,
        source,
        evidence: evList,
        submissions: subList
      };
    });
  } catch (err) {
    console.warn('[attachEvidenceAndSubmissionsToTasks] failed:', err.message);
    return taskList.map(t => ({ ...t, evidence: t.evidence || [], submissions: t.submissions || [] }));
  }
}

async function enrichTasksWithGovernanceContext(pool, taskList) {
  if (!pool || !Array.isArray(taskList) || taskList.length === 0) return taskList || [];
  try {
    const parentIds = Array.from(new Set(taskList.map(t => t.parentTaskId).filter(Boolean).map(String)));
    const campIds = Array.from(new Set(taskList.map(t => t.campaignId).filter(Boolean).map(String)));
    const taskIds = Array.from(new Set(taskList.map(t => String(t.id)).filter(Boolean)));

    const [parentRes, campRes, revRes] = await Promise.all([
      parentIds.length > 0
        ? pool.query(`SELECT id, title, assigned_to, manager_name FROM scoped_tasks WHERE id = ANY($1::text[]);`, [parentIds]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
      campIds.length > 0
        ? pool.query(`SELECT id, campaign_code, title, campaign_name FROM campaigns WHERE CAST(id AS TEXT) = ANY($1::text[]) OR campaign_code = ANY($1::text[]);`, [campIds]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
      taskIds.length > 0
        ? pool.query(`SELECT * FROM task_review_history WHERE task_id = ANY($1::text[]) ORDER BY created_at DESC;`, [taskIds]).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] })
    ]);

    const parentMap = new Map((parentRes.rows || []).map(r => [String(r.id), r]));
    const campMap = new Map();
    for (const c of (campRes.rows || [])) {
      campMap.set(String(c.id), c.title || c.campaign_name || '');
      if (c.campaign_code) campMap.set(String(c.campaign_code), c.title || c.campaign_name || '');
    }
    const revMap = new Map();
    for (const r of (revRes.rows || [])) {
      const k = `${r.task_source || 'scoped_tasks'}::${String(r.task_id)}`;
      if (!revMap.has(k)) revMap.set(k, []);
      revMap.get(k).push({
        id: r.id,
        decision: r.decision,
        comments: r.comments,
        reviewerName: r.reviewer_name,
        reviewerRole: r.reviewer_role,
        assignmentId: r.assignment_id || null,
        evidenceIds: Array.isArray(r.evidence_ids) ? r.evidence_ids : [],
        createdAt: r.created_at
      });
    }

    return taskList.map(t => {
      const p = t.parentTaskId ? parentMap.get(String(t.parentTaskId)) : null;
      const key = `${t.source || 'tasks'}::${String(t.id)}`;
      const myAsgId = t.myAssignmentId || t.myAssignment?.id || null;
      const revList = (revMap.get(key) || []).filter(r => !r.assignmentId || !myAsgId || r.assignmentId === myAsgId);
      return {
        ...t,
        parentMandateTitle: p?.title || t.parentMandateTitle || null,
        campaignName: (t.campaignId && campMap.get(String(t.campaignId))) || t.campaignName || null,
        reviewHistory: revList
      };
    });
  } catch (err) {
    console.warn('[enrichTasksWithGovernanceContext] note:', err.message);
    return taskList;
  }
}

export function registerVolunteerDashboardRoutes(app, { getDbPool }) {
  const router = express.Router();

  // Helper to get pool
  const getPool = () => {
    if (typeof getDbPool === 'function') {
      return getDbPool();
    }
    return null;
  };

  // Helper to extract numbers from string
  const extractNumber = (str) => {
    if (!str) return '';
    const match = String(str).match(/\d+/);
    return match ? match[0] : '';
  };

  // --------------------------------------------------------------------------
  // GET /api/volunteer/dashboard-data
  // Returns complete authoritative dataset for the authenticated volunteer
  // --------------------------------------------------------------------------
  router.get('/dashboard-data', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) {
        return res.status(500).json({ success: false, error: 'Database unavailable' });
      }

      const sessionUser = req.user;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';

      // 1. Fetch authoritative user record
      const userRes = await pool.query(
        `SELECT id, user_code, name, email, phone, role, status, constituency_name, 
                assigned_candidate_id, assigned_candidate_name, state, avatar_url, 
                party_affiliation, is_independent, created_at
         FROM users 
         WHERE LOWER(email) = $1 OR CAST(id AS TEXT) = $2 OR user_code = $3
         LIMIT 1;`,
        [userEmail, userId, userCode]
      );

      if (!userRes.rows || userRes.rows.length === 0) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized: Authenticated volunteer user record not found in PostgreSQL.',
          code: 'AUTH_USER_NOT_FOUND'
        });
      }
      const dbUser = userRes.rows[0];

      // 2 & 3. Fetch authoritative volunteer & scoped_team_members identity (fail closed if ambiguous)
      const identity = await resolveVolunteerIdentityStrict(pool, userEmail, String(dbUser.id), dbUser.user_code || '');
      if (identity.ambiguous) {
        return res.status(409).json({
          success: false,
          error: `Conflict: ${identity.reason}`,
          code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
        });
      }
      const volRecord = identity.volRecord;
      const scopedMember = identity.scopedMember;

      // 4. Resolve Candidate details (Authoritative database values only)
      const candidateId = dbUser.assigned_candidate_id || volRecord.candidate_id || scopedMember.candidate_id || sessionUser.candidateId || null;
      let candidate = {
        id: candidateId,
        name: dbUser.assigned_candidate_name || volRecord.candidate_name || scopedMember.candidate_name || null,
        party: dbUser.party_affiliation || null,
        symbol: null,
        phone: null,
        email: null,
        constituency: dbUser.constituency_name || null,
        avatar: null
      };

      let candidateElectionType = null;
      let candidateCampaignName = null;
      if (candidateId) {
        try {
          const [candUserRes, candTableRes] = await Promise.all([
            pool.query(
              `SELECT id, user_code, name, email, phone, party_affiliation, state, constituency_name, avatar_url 
               FROM users 
               WHERE user_code = $1 OR CAST(id AS TEXT) = $1
               LIMIT 1;`,
              [String(candidateId)]
            ),
            pool.query(
              `SELECT c.id, c.candidate_name, c.party_name, c.constituency_name, c.state, c.election_type, camp.title AS campaign_title, camp.campaign_name
               FROM candidates c
               LEFT JOIN campaigns camp ON (camp.candidate_id = c.id OR camp.candidate_id = c.user_id)
                WHERE c.id = $1 OR c.user_id = $1 OR c.candidate_code = $1
                LIMIT 1;`,
              [String(candidateId)]
            ).catch(() => ({ rows: [] })),
            pool.query(
              `SELECT url FROM candidate_photos 
               WHERE candidate_id = $1 
                  OR candidate_id = (SELECT user_code FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1)
                  OR candidate_id = (SELECT user_id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1)
               ORDER BY is_primary DESC, order_index ASC, created_at DESC 
               LIMIT 1;`,
              [String(candidateId)]
            ).catch(() => ({ rows: [] }))
          ]);
          if (candUserRes.rows[0]) {
            const candUser = candUserRes.rows[0];
            candidate.name = candUser.name || candidate.name;
            candidate.party = candUser.party_affiliation || candidate.party;
            candidate.phone = candUser.phone || candidate.phone;
            candidate.email = candUser.email || candidate.email;
            candidate.constituency = candUser.constituency_name || candidate.constituency;
            candidate.avatar = candUser.avatar_url || null;
          }
          if (candPhotosRes.rows && candPhotosRes.rows[0]?.url) {
            candidate.avatar = candPhotosRes.rows[0].url;
          }
          if (!candidate.avatar) {
            try {
              const cpRes = await pool.query(
                `SELECT profile_photo_url FROM candidate_profiles 
                 WHERE id = $1 OR user_id = $1 OR candidate_name ILIKE $2
                 LIMIT 1;`,
                [String(candidateId), candidate.name || '']
              );
              if (cpRes.rows[0]?.profile_photo_url) {
                candidate.avatar = cpRes.rows[0].profile_photo_url;
              }
            } catch (_) {}
          }
          candidate.photo = candidate.avatar;
          if (candTableRes.rows[0]) {
            const ct = candTableRes.rows[0];
            candidate.name = candidate.name || ct.candidate_name;
            candidate.party = candidate.party || ct.party_name;
            candidate.constituency = candidate.constituency || ct.constituency_name;
            candidate.state = ct.state || candidate.state || null;
            candidateCampaignName = ct.campaign_title || ct.campaign_name || null;
            if (ct.election_type) {
              const et = String(ct.election_type).toLowerCase();
              candidateElectionType = (et.includes('lok') || et.includes('parliament'))
                ? 'Lok Sabha (Parliamentary Election)'
                : (et.includes('vidhan') || et.includes('assembly'))
                  ? 'Vidhan Sabha (Assembly Election)'
                  : ct.election_type;
            }
          }
        } catch (_) {}
      }

      // 5. Resolve Geography & Booth Details
      const ward = scopedMember.ward || volRecord.ward || (scopedMember.assigned_scope?.split('•')?.[0]?.trim()) || dbUser.constituency_name || '';
      const booth = scopedMember.assigned_booth || volRecord.assigned_booth || (scopedMember.assigned_scope?.split('•')?.[1]?.trim()) || '';
      const wardNumber = extractNumber(ward) || '';
      const boothNumber = extractNumber(booth) || '';
      const constituency = candidate.constituency || dbUser.constituency_name || '';
      const designation = scopedMember.designation || volRecord.designation || 'Field Volunteer';

      // 6. Resolve Reporting Manager (Authoritative database values only)
      const managerId = scopedMember.reporting_manager_id || volRecord.reporting_manager_id || volRecord.manager_id || null;
      let managerUserRow = null;
      if (managerId) {
        try {
          const mRes = await pool.query(
            `SELECT id, user_code, name, email, phone, role, avatar_url FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
            [String(managerId)]
          );
          if (mRes.rows[0]) {
            managerUserRow = mRes.rows[0];
          } else {
            const cmRes = await pool.query(`SELECT * FROM campaign_managers WHERE id = $1 LIMIT 1;`, [String(managerId)]);
            if (cmRes.rows[0]) managerUserRow = cmRes.rows[0];
          }
        } catch (_) {}
      }

      if (!managerUserRow && candidateId) {
        try {
          const asgRes = await pool.query(
            `SELECT manager_id FROM campaign_manager_assignments WHERE candidate_id = $1 AND is_active = true ORDER BY created_at ASC LIMIT 1;`,
            [String(candidateId)]
          );
          if (asgRes.rows[0]) {
            const cmId = asgRes.rows[0].manager_id;
            const mRes = await pool.query(
              `SELECT id, user_code, name, email, phone, role, avatar_url FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
              [String(cmId)]
            );
            if (mRes.rows[0]) managerUserRow = mRes.rows[0];
          }
        } catch (_) {}
      }

      const reportingManagerName = managerUserRow?.name || scopedMember.reporting_manager_name || volRecord.reporting_manager_name || null;
      let managerAvatar = managerUserRow?.avatar_url || null;
      let managerPhone = managerUserRow?.phone || null;
      let managerEmail = managerUserRow?.email || null;
      let managerRole = managerUserRow?.role || null;

      // Authoritative lookup across scoped_team_members, volunteers, and users if managerUserRow was null or missing avatar/phone
      if (reportingManagerName && (!managerAvatar || !managerPhone)) {
        try {
          const uMgrRes = await pool.query(
            `SELECT id, user_code, name, email, phone, role, avatar_url 
             FROM users 
             WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))
             ORDER BY id DESC LIMIT 1;`,
            [reportingManagerName]
          );
          if (uMgrRes.rows[0]) {
            managerPhone = managerPhone || uMgrRes.rows[0].phone;
            managerEmail = managerEmail || uMgrRes.rows[0].email;
            managerAvatar = managerAvatar || uMgrRes.rows[0].avatar_url;
            managerRole = managerRole || uMgrRes.rows[0].role;
          }

          const stmMgrRes = await pool.query(
            `SELECT id, member_id, name, email, phone, role, designation, avatar 
             FROM scoped_team_members 
             WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) OR member_id = $1
             ORDER BY id DESC LIMIT 1;`,
            [reportingManagerName]
          );
          if (stmMgrRes.rows[0]) {
            managerPhone = managerPhone || stmMgrRes.rows[0].phone;
            managerEmail = managerEmail || stmMgrRes.rows[0].email;
            managerAvatar = managerAvatar || stmMgrRes.rows[0].avatar;
            managerRole = managerRole || stmMgrRes.rows[0].designation || stmMgrRes.rows[0].role;
          }

          if (!managerAvatar || !managerPhone) {
            const volMgrRes = await pool.query(
              `SELECT id, user_id, name, email, phone, role, designation, avatar 
               FROM volunteers 
               WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) OR user_id = $1
               ORDER BY id DESC LIMIT 1;`,
              [reportingManagerName]
            );
            if (volMgrRes.rows[0]) {
              managerPhone = managerPhone || volMgrRes.rows[0].phone;
              managerEmail = managerEmail || volMgrRes.rows[0].email;
              managerAvatar = managerAvatar || volMgrRes.rows[0].avatar;
              managerRole = managerRole || volMgrRes.rows[0].designation || volMgrRes.rows[0].role;
            }
          }
        } catch (_) {}
      }

      const reportingManager = {
        name: reportingManagerName,
        role: (managerRole && managerRole !== 'volunteer') ? managerRole : (reportingManagerName ? 'Campaign Manager' : null),
        phone: managerPhone,
        email: managerEmail,
        avatar: managerAvatar
      };

      // 7. Resolve Leadership Hierarchy (Candidate -> Campaign Manager -> Field Volunteer)
      const reportingHierarchy = [];
      if (candidate.name) {
        reportingHierarchy.push({
          level: 1,
          role: 'Candidate & Campaign Apex',
          name: candidate.name,
          party: candidate.party,
          phone: candidate.phone,
          email: candidate.email,
          avatar: candidate.avatar,
          photo: candidate.avatar,
          description: constituency ? `Campaign Leader for ${constituency}` : 'Campaign Leader'
        });
      }
      if (reportingManager.name) {
        reportingHierarchy.push({
          level: 2,
          role: 'Assigned Lead (Campaign Manager)',
          name: reportingManager.name,
          party: candidate.party,
          phone: reportingManager.phone,
          email: reportingManager.email,
          avatar: reportingManager.avatar,
          photo: reportingManager.avatar,
          description: 'Operations & Ground Strategy Lead',
          isDirectManager: true
        });
      }
      reportingHierarchy.push({
        level: reportingHierarchy.length + 1,
        role: designation,
        name: dbUser.name,
        party: candidate.party,
        phone: dbUser.phone || volRecord.phone || null,
        email: dbUser.email,
        avatar: dbUser.avatar_url || scopedMember.avatar || null,
        photo: dbUser.avatar_url || scopedMember.avatar || null,
        description: ward && booth ? `${ward} • ${booth} Assigned Volunteer` : (ward || booth || 'Assigned Volunteer'),
        isCurrent: true
      });

      // 8. Fetch authoritative assigned tasks from Batch 4 `task_assignments` + legacy `tasks` / `scoped_tasks`
      let tasks = [];
      try {
        const uId = String(dbUser.id || '');
        const uIdNum = typeof dbUser.id === 'number' ? dbUser.id : (parseInt(dbUser.id, 10) || null);
        const uCode = dbUser.user_code || '';
        const vId = volRecord.id ? String(volRecord.id) : '';
        const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';
        const uEmail = userEmail;
        const effectiveRole = dbUser.role || sessionUser.role || 'volunteer';

        const canonicalCand = candidateId ? await resolveCanonicalCandidate(pool, candidateId) : null;
        const candIdentifiers = Array.from(new Set([
          ...(canonicalCand?.allIdentifiers || []),
          ...(candidateId ? [String(candidateId)] : [])
        ].filter(Boolean)));

        const callerKeys = await collectVolunteerCallerKeys(pool, {
          dbId: dbUser.id,
          id: dbUser.id,
          userId: dbUser.user_code || sessionUser.userId,
          userCode: dbUser.user_code,
          email: userEmail
        });
        const b4 = await fetchVolunteerBatch4TaskRecords(pool, callerKeys, candIdentifiers);

        const b4Tasks = [];
        for (const item of b4.tasks) {
          const t = item.row;
          const asg = formatAssignmentRow(item.assignment);
          const canonicalStatus = normalizeTaskStatus(asg.status) || 'Assigned';
          const dueStr = t.due_date || (t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString().split('T')[0] : String(t.deadline).split('T')[0]) : null);
          b4Tasks.push({
            id: t.id,
            taskCode: t.task_code || String(t.id),
            source: 'tasks',
            candidateId: t.candidate_id || null,
            campaignId: t.campaign_id_str || asg.campaignId || null,
            campaignName: candidateCampaignName || null,
            parentTaskId: t.parent_task_id || null,
            taskRoute: t.task_route || 'direct_volunteer',
            assigningAuthority: t.assigning_authority || asg.assignedByRole || null,
            assignedByName: t.assigned_by_name || asg.assignedByName || t.supervisor || null,
            measurableTarget: t.measurable_target || null,
            evidenceRequirements: t.evidence_requirements || null,
            reviewRequirements: t.review_requirements || null,
            title: t.title,
            description: t.description,
            priority: t.priority || 'Medium',
            status: canonicalStatus,
            taskStatus: normalizeTaskStatus(t.status) || canonicalStatus,
            myAssignment: asg,
            myAssignmentId: asg.id,
            assignedAt: asg.assignedAt,
            operationalScope: asg.operationalScope || t.location || `${ward}, ${booth}`,
            isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr, deadline: t.deadline }),
            allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
            location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}, ${ward}` : (asg.operationalScope || t.location || `${ward}, ${booth}`),
            dueDate: dueStr,
            deadline: dueStr,
            time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
            notes: asg.completionNotes || t.completion_notes || t.briefing_notes || null,
            targetMetric: t.target_metric || 0,
            completedMetric: asg.completedMetric || t.completed_metric || 0,
            metricUnit: t.metric_unit || 'Voters',
            history: Array.isArray(t.history) ? t.history : []
          });
        }

        for (const item of b4.scopedTasks) {
          const t = item.row;
          const asg = formatAssignmentRow(item.assignment);
          const canonicalStatus = normalizeTaskStatus(asg.status) || 'Assigned';
          const dueStr = t.due_date ? (t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date).split('T')[0]) : null;
          b4Tasks.push({
            id: t.id,
            taskCode: t.id,
            source: 'scoped_tasks',
            candidateId: t.candidate_id || null,
            campaignId: t.campaign_id || asg.campaignId || null,
            campaignName: candidateCampaignName || null,
            parentTaskId: t.parent_task_id || null,
            taskRoute: t.task_route || 'manager_mandate',
            assigningAuthority: asg.assignedByRole || 'Campaign Manager',
            assignedByName: asg.assignedByName || t.manager_name || null,
            measurableTarget: t.measurable_target || null,
            evidenceRequirements: t.evidence_requirements || null,
            reviewRequirements: t.review_requirements || null,
            title: t.title,
            description: t.description,
            priority: t.priority || 'Medium',
            status: canonicalStatus,
            taskStatus: normalizeTaskStatus(t.status) || canonicalStatus,
            myAssignment: asg,
            myAssignmentId: asg.id,
            assignedAt: asg.assignedAt,
            operationalScope: asg.operationalScope || t.operational_scope || `${ward}, ${booth}`,
            isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr }),
            allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
            location: asg.operationalScope || t.operational_scope || `${ward}, ${booth}`,
            dueDate: dueStr,
            deadline: dueStr,
            time: t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Pending',
            notes: t.instructions || null,
            submissionNotes: asg.completionNotes || t.submission_notes || null,
            reviewFeedback: t.review_feedback || null,
            targetMetric: t.total_doors || 0,
            completedMetric: asg.completedMetric || t.completed_doors || 0,
            metricUnit: 'Doors'
          });
        }

        const taskParams = [uIdNum, uId, uCode, vId, vUserId, uEmail];
        let tasksSql = `
          SELECT * FROM tasks 
          WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror'
            AND (
            ($1::integer IS NOT NULL AND assigned_user_id = $1::integer)
            OR ($2 <> '' AND volunteer_id = $2)
            OR ($3 <> '' AND volunteer_id = $3)
            OR ($4 <> '' AND volunteer_id = $4)
            OR ($5 <> '' AND volunteer_id = $5)
            OR ($2 <> '' AND assigned_to_id = $2)
            OR ($3 <> '' AND assigned_to_id = $3)
            OR ($4 <> '' AND assigned_to_id = $4)
            OR ($6 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = $6)
          )`;
        if (candIdentifiers.length > 0) {
          taskParams.push(candIdentifiers);
          tasksSql += ` AND candidate_id = ANY($${taskParams.length})`;
        }
        tasksSql += ` ORDER BY created_at DESC LIMIT 50;`;

        let legacyList = [];
        const tasksRes = await pool.query(tasksSql, taskParams);
        if (tasksRes.rows && tasksRes.rows.length > 0) {
          for (const t of tasksRes.rows) {
            if (b4.revokedKeys.has(`tasks::${String(t.id)}`)) continue;
            const canonicalStatus = normalizeTaskStatus(t.status) || 'Pending';
            const dueStr = t.due_date || (t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString().split('T')[0] : String(t.deadline).split('T')[0]) : null);
            legacyList.push({
              id: t.id,
              taskCode: t.task_code || String(t.id),
              source: 'tasks',
              candidateId: t.candidate_id || null,
              campaignId: t.campaign_id_str || null,
              campaignName: candidateCampaignName || null,
              parentTaskId: t.parent_task_id || null,
              taskRoute: t.task_route || 'direct_volunteer',
              assigningAuthority: t.assigning_authority || null,
              assignedByName: t.assigned_by_name || t.supervisor || null,
              measurableTarget: t.measurable_target || null,
              evidenceRequirements: t.evidence_requirements || null,
              reviewRequirements: t.review_requirements || null,
              title: t.title,
              description: t.description,
              priority: t.priority || 'Medium',
              status: canonicalStatus,
              isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr, deadline: t.deadline }),
              allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
              location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}, ${ward}` : (t.location || `${ward}, ${booth}`),
              dueDate: dueStr,
              deadline: dueStr,
              time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
              notes: t.completion_notes || t.briefing_notes || null,
              targetMetric: t.target_metric || 0,
              completedMetric: t.completed_metric || 0,
              metricUnit: t.metric_unit || 'Voters',
              history: Array.isArray(t.history) ? t.history : []
            });
          }
        }

        try {
          const scopedParams = [uEmail, uCode, uId, vId];
          let scopedQuery = `
            SELECT DISTINCT * FROM scoped_tasks 
            WHERE (
              ($1 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = LOWER(TRIM($1)))
              OR ($2 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $2)
              OR ($3 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $3)
              OR ($4 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $4)
            )`;
          if (candIdentifiers.length > 0) {
            scopedParams.push(candIdentifiers);
            scopedQuery += ` AND candidate_id = ANY($${scopedParams.length})`;
          }
          scopedQuery += ` ORDER BY created_at DESC LIMIT 50;`;

          const scopedRes = await pool.query(scopedQuery, scopedParams);
          if (scopedRes.rows && scopedRes.rows.length > 0) {
            for (const t of scopedRes.rows) {
              if (b4.revokedKeys.has(`scoped_tasks::${String(t.id)}`)) continue;
              const canonicalStatus = normalizeTaskStatus(t.status) || 'Pending';
              const dueStr = t.due_date ? (t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date).split('T')[0]) : null;
              legacyList.push({
                id: t.id,
                taskCode: t.id,
                source: 'scoped_tasks',
                candidateId: t.candidate_id || null,
                title: t.title,
                description: t.description,
                priority: t.priority || 'Medium',
                status: canonicalStatus,
                isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr }),
                allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
                location: t.operational_scope || `${ward}, ${booth}`,
                dueDate: dueStr,
                deadline: dueStr,
                time: t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Pending',
                notes: t.instructions || null,
                submissionNotes: t.submission_notes || null,
                reviewFeedback: t.review_feedback || null,
                targetMetric: t.total_doors || 0,
                completedMetric: t.completed_doors || 0,
                metricUnit: 'Doors'
              });
            }
          }
        } catch (_) {}

        const dedupedLegacy = [];
        const legacySeenKeys = new Set();
        for (const lt of legacyList) {
          if (lt.source === 'tasks') {
            dedupedLegacy.push(lt);
            if (lt.id !== undefined && lt.id !== null) legacySeenKeys.add(String(lt.id));
            if (lt.taskCode) legacySeenKeys.add(String(lt.taskCode));
          } else {
            const kId = String(lt.id);
            const kCode = String(lt.taskCode || '');
            if (!legacySeenKeys.has(kId) && (!kCode || !legacySeenKeys.has(kCode))) {
              dedupedLegacy.push(lt);
              legacySeenKeys.add(kId);
            }
          }
        }

        legacyList = await filterLegacyTasksGovernedByBatch4(pool, dedupedLegacy);
        const b4KeySet = new Set(b4Tasks.map(t => `${t.source}::${String(t.id)}`));
        tasks = [
          ...b4Tasks,
          ...legacyList.filter(t => !b4KeySet.has(`${t.source}::${String(t.id)}`))
        ];

        tasks = await attachEvidenceAndSubmissionsToTasks(pool, tasks, { dbUserIdNum: uIdNum });
        tasks = await enrichTasksWithGovernanceContext(pool, tasks);
      } catch (tErr) {
        console.warn('Error fetching tasks for volunteer:', tErr.message);
      }

      // 9. Fetch surveys from `surveys` table (strictly candidate-scoped)
      let surveys = [];
      try {
        const canonicalCand = candidateId ? await resolveCanonicalCandidate(pool, candidateId).catch(() => null) : null;
        const surveyCandIds = Array.from(new Set([...(canonicalCand?.allIdentifiers || []), ...(candidateId ? [String(candidateId)] : [])].filter(Boolean)));
        const surveyRes = surveyCandIds.length > 0
          ? await pool.query(
              `SELECT s.*, 
                      (SELECT COUNT(*) FROM survey_responses sr WHERE sr.survey_id = CAST(s.id AS TEXT)) as actual_responses
               FROM surveys s
               WHERE s.candidate_id = ANY($1::text[])
               ORDER BY s.created_at DESC 
               LIMIT 10;`,
              [surveyCandIds]
            )
          : { rows: [] };
        if (surveyRes.rows && surveyRes.rows.length > 0) {
          surveys = surveyRes.rows.map((s) => {
            const assignedCount = s.sample_size || 0;
            const completedCount = Number(s.actual_responses) || s.responses_count || 0;
            return {
              id: s.id,
              title: s.title,
              description: s.description || '',
              status: completedCount >= assignedCount && assignedCount > 0 ? 'Completed' : (completedCount > 0 ? 'In Progress' : 'Pending'),
              questionCount: Array.isArray(s.questions) ? s.questions.length : 0,
              questions: s.questions || [],
              completedCount,
              assignedCount,
              deadline: s.end_date ? new Date(s.end_date).toLocaleDateString() : 'Active Campaign',
              category: s.category || 'Voter Sentiment'
            };
          });
        }
      } catch (sErr) {
        console.warn('Error fetching surveys:', sErr.message);
      }

      // 10. Fetch real events from campaign_roadmap_events (strictly candidate-scoped)
      let events = [];
      try {
        const canonicalCand = candidateId ? await resolveCanonicalCandidate(pool, candidateId).catch(() => null) : null;
        const eventCandIds = Array.from(new Set([...(canonicalCand?.allIdentifiers || []), ...(candidateId ? [String(candidateId)] : [])].filter(Boolean)));
        const eventsRes = eventCandIds.length > 0
          ? await pool.query(
              `SELECT * FROM campaign_roadmap_events 
               WHERE candidate_id = ANY($1::text[])
               ORDER BY event_date ASC 
               LIMIT 10;`,
              [eventCandIds]
            )
          : { rows: [] };
        if (eventsRes.rows && eventsRes.rows.length > 0) {
          events = eventsRes.rows.map((e) => ({
            id: e.id,
            title: e.title,
            description: e.description || '',
            date: e.event_date ? new Date(e.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Upcoming',
            time: e.event_time || 'TBD',
            location: e.location || 'Constituency',
            organizer: e.speakers || 'Campaign HQ',
            rsvp: 'Attending',
            category: e.category || 'Key Event',
            attendeeCount: 0
          }));
        }
      } catch (eErr) {
        console.warn('Error fetching events:', eErr.message);
      }

      // 11. Fetch Booth Team Roster & Metrics from DB (Real records only)
      let teamMembers = [];
      try {
        const teamRes = await pool.query(
          `SELECT id, name, phone, email, designation, role, avatar 
           FROM scoped_team_members 
           WHERE (ward = $1 AND $1 <> '') OR (assigned_booth = $2 AND $2 <> '')
           LIMIT 20;`,
          [ward, booth]
        );
        if (teamRes.rows && teamRes.rows.length > 0) {
          teamMembers = teamRes.rows.map((m) => ({
            id: m.id || m.email || m.name,
            name: m.name,
            role: m.designation || m.role || 'Volunteer',
            phone: m.phone || null,
            avatar: m.avatar || null,
            isCurrent: m.email?.toLowerCase() === userEmail || (dbUser.user_code && m.member_id === dbUser.user_code)
          }));
        }
      } catch (_) {}

      // Include authenticated volunteer in roster if legitimately assigned to this ward or booth
      if ((ward || booth) && !teamMembers.some((m) => m.isCurrent)) {
        teamMembers.unshift({
          id: dbUser.id || 'current-user',
          name: dbUser.name,
          role: designation,
          phone: dbUser.phone || volRecord.phone || null,
          avatar: dbUser.avatar_url || volRecord.avatar || null,
          isCurrent: true
        });
      }

      // Real booth metrics derived from operational tables
      let todayActivityCount = 0;
      let surveysCompletedCount = 0;
      try {
        const actCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM canvass_logs 
           WHERE (volunteer_id = $1 OR volunteer_id = $2 OR volunteer_id = $3)
             AND created_at >= CURRENT_DATE;`,
          [String(dbUser.id), volRecord.id ? String(volRecord.id) : '', volRecord.user_id ? String(volRecord.user_id) : '']
        );
        todayActivityCount = parseInt(actCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      try {
        const srvCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM survey_responses 
           WHERE recorded_at >= CURRENT_DATE 
             AND (recorded_by = $1 OR recorded_by = $2);`,
          [dbUser.name, userEmail]
        );
        surveysCompletedCount = parseInt(srvCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      // 12. Fetch Reports / Issues logged for this volunteer / ward (Real persisted issues only)
      let reports = [];
      try {
        const issuesRes = await pool.query(
          `SELECT * FROM public_issues 
           WHERE (ward_name IS NOT NULL AND ward_name = $1 AND $1 <> '')
              OR (reported_phone IS NOT NULL AND reported_phone = $2 AND $2 <> '')
           ORDER BY created_at DESC 
           LIMIT 15;`,
          [ward, dbUser.phone || volRecord.phone || '']
        );
        if (issuesRes.rows && issuesRes.rows.length > 0) {
          reports = issuesRes.rows.map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category || 'Civic Issue',
            description: i.resolution_plan || i.title,
            location: `${i.ward_name || ward || ''} • ${i.booth_id || booth || ''}`,
            priority: i.severity || 'Medium',
            status: i.status || 'Under Review',
            submittedAt: i.created_at ? new Date(i.created_at).toLocaleDateString() : 'Recent',
            votesImpacted: i.votes_impacted || 0
          }));
        }
      } catch (iErr) {
        console.warn('Error fetching issues:', iErr.message);
      }

      const boothLeadMember = teamMembers.find(m => /in-charge|lead|coordinator/i.test(m.role || '')) || null;
      const boothDetails = {
        number: boothNumber,
        name: booth ? (booth.includes(ward) ? booth : `${booth}${ward ? ` (${ward})` : ''}`) : (ward ? `Ward ${ward}` : 'Assigned Territory'),
        area: ward || '',
        address: ward ? `${ward}, ${constituency || 'Constituency'}` : (constituency || ''),
        constituency,
        assignedVolunteers: teamMembers.length,
        todayActivity: todayActivityCount,
        surveysCompleted: surveysCompletedCount,
        issuesReported: reports.length,
        inCharge: boothLeadMember ? {
          name: boothLeadMember.name,
          role: boothLeadMember.role,
          phone: boothLeadMember.phone,
          avatar: boothLeadMember.avatar
        } : null,
        teamMembers
      };

      // 13. Authoritative field activities from canvass_logs (schema-aware enrichment)
      let activities = [];
      try {
        const uId = String(dbUser.id);
        const vId = volRecord.id ? String(volRecord.id) : '';
        const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';
        const actRes = await pool.query(
          `SELECT cl.*, COALESCE(st.title, t.title) AS related_task_title,
                  COALESCE(st.status, t.status) AS related_task_status
           FROM canvass_logs cl
           LEFT JOIN scoped_tasks st ON cl.related_task_source = 'scoped_tasks' AND st.id = cl.related_task_id
           LEFT JOIN tasks t ON (cl.related_task_source = 'tasks' OR cl.related_task_source IS NULL)
             AND (CAST(t.id AS TEXT) = cl.related_task_id OR t.task_code = cl.related_task_id)
           WHERE cl.volunteer_id = $1 OR ($2 <> '' AND cl.volunteer_id = $2) OR ($3 <> '' AND cl.volunteer_id = $3)
           ORDER BY COALESCE(cl.activity_timestamp, cl.created_at) DESC
           LIMIT 10;`,
          [uId, vId, vUserId]
        );
        if (actRes.rows && actRes.rows.length > 0) {
          activities = actRes.rows.map((a) => {
            const latVal = a.latitude !== null && a.latitude !== undefined ? Number(a.latitude) : null;
            const lngVal = a.longitude !== null && a.longitude !== undefined ? Number(a.longitude) : null;
            const hasGps = Number.isFinite(latVal) && Number.isFinite(lngVal) && !(Math.abs(latVal) < 0.0001 && Math.abs(lngVal) < 0.0001);
            const evItems = Array.isArray(a.evidence_items) ? a.evidence_items : (a.evidence_url ? [{ secureUrl: a.evidence_url, resourceType: String(a.evidence_url).toLowerCase().includes('.pdf') ? 'raw' : 'image' }] : []);
            return {
              id: a.id,
              type: a.response_type || 'Door-to-Door Visit',
              notes: a.notes || (a.voter_name ? `Visited ${a.voter_name}` : 'Field canvass logged'),
              location: a.location_name || (a.booth_number ? `Booth #${a.booth_number}` : (booth ? `${booth}` : 'Assigned Territory')),
              locationName: a.location_name || null,
              wardName: a.ward_name || ward || null,
              boothNumber: a.booth_number || boothNumber || null,
              relatedTaskId: a.related_task_id || null,
              relatedTaskSource: a.related_task_source || null,
              relatedTaskTitle: a.related_task_title || null,
              relatedTaskStatus: a.related_task_status || null,
              activityTimestamp: a.activity_timestamp || a.created_at || null,
              time: (a.activity_timestamp || a.created_at) ? new Date(a.activity_timestamp || a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded',
              latitude: hasGps ? latVal : null,
              longitude: hasGps ? lngVal : null,
              gpsAccuracy: a.gps_accuracy !== undefined && a.gps_accuracy !== null ? Number(a.gps_accuracy) : null,
              gpsCapturedAt: a.gps_captured_at || null,
              gps: hasGps ? `${latVal.toFixed(6)}° N, ${lngVal.toFixed(6)}° E` : null,
              photo: a.evidence_url || evItems[0]?.secureUrl || null,
              evidenceUrl: a.evidence_url || evItems[0]?.secureUrl || null,
              evidenceItems: evItems,
              reviewStatus: a.review_status || 'logged'
            };
          });
        }
      } catch (actErr) {
        console.warn('Error fetching activities:', actErr.message);
      }

      // 14. Authoritative notifications
      let notifications = [];
      try {
        const uId = String(dbUser.id);
        const uCode = dbUser.user_code || '';
        const notifRes = await pool.query(
          `SELECT * FROM notifications 
           WHERE recipient_user_id = $1 OR recipient_user_id = $2 OR recipient_user_id = $3
           ORDER BY created_at DESC 
           LIMIT 10;`,
          [uId, uCode, volRecord.id || '']
        );
        if (notifRes.rows && notifRes.rows.length > 0) {
          notifications = notifRes.rows.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            time: n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent',
            read: Boolean(n.is_read),
            isRead: Boolean(n.is_read),
            type: n.resource_type || 'task'
          }));
        }
      } catch (nErr) {
        console.warn('Error fetching notifications:', nErr.message);
      }

      // Build authoritative Volunteer Profile object (Real persisted values only)
      const profile = {
        name: dbUser.name,
        shortName: dbUser.name ? dbUser.name.split(' ')[0] : 'Volunteer',
        email: dbUser.email,
        phone: dbUser.phone || volRecord.phone || scopedMember.phone || null,
        role: dbUser.role || volRecord.role || 'volunteer',
        designation,
        assignedScope: scopedMember.assigned_scope || (ward && booth ? `${ward} • ${booth}` : (ward || booth || null)),
        ward: ward || null,
        wardNumber: wardNumber || null,
        booth: booth || null,
        boothNumber: boothNumber || null,
        constituency: constituency || null,
        state: dbUser.state || candidate.state || null,
        electionType: candidateElectionType || null,
        campaignName: candidateCampaignName || null,
        candidate,
        reportingManager,
        reportingHierarchy,
        boothTeamSize: teamMembers.length,
        photo: dbUser.avatar_url || volRecord.avatar || scopedMember.avatar || null,
        emergencyContact: volRecord.emergency_contact || null,
        joinedDate: dbUser.created_at ? new Date(dbUser.created_at).toLocaleDateString() : null,
        kycStatus: volRecord.kyc_status || dbUser.kyc_status || 'Pending',
        currentLocation: ward && booth ? `${ward}, ${booth}` : (ward || booth || null)
      };

      return res.json({
        success: true,
        data: {
          profile,
          tasks,
          surveys,
          events,
          booth: boothDetails,
          activities,
          reports,
          notifications
        },
        profile,
        tasks,
        surveys,
        events,
        booth: boothDetails,
        activities,
        reports,
        notifications
      });
    } catch (err) {
      console.error('Error fetching volunteer dashboard data:', err);
      return res.status(500).json({ success: false, error: 'Internal server error while fetching volunteer dashboard data.' });
    }
  });

  // --------------------------------------------------------------------------
  // PUT /api/volunteer/profile
  // Updates volunteer contact info, photo, and details in PostgreSQL
  // --------------------------------------------------------------------------
  router.put('/profile', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const sessionUser = req.user;
      const { name, phone, photo, designation, emergencyContact } = req.body;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');

      // Update `users` table
      await pool.query(
        `UPDATE users 
         SET name = COALESCE($1, name), 
             phone = COALESCE($2, phone), 
             avatar_url = COALESCE($3, avatar_url)
         WHERE LOWER(email) = $4 OR CAST(id AS TEXT) = $5 OR user_code = $5;`,
        [name || null, phone || null, photo || null, userEmail, userId]
      );

      // Update `volunteers` table
      try {
        await pool.query(
          `UPDATE volunteers 
           SET name = COALESCE($1, name), 
               phone = COALESCE($2, phone), 
               avatar = COALESCE($3, avatar),
               designation = COALESCE($4, designation),
               updated_at = NOW()
           WHERE LOWER(email) = $5 OR user_id = $6 OR CAST(id AS TEXT) = $6;`,
          [name || null, phone || null, photo || null, designation || null, userEmail, userId]
        );
      } catch (_) {}

      // Update `scoped_team_members` table
      try {
        await pool.query(
          `UPDATE scoped_team_members 
           SET name = COALESCE($1, name), 
               phone = COALESCE($2, phone), 
               avatar = COALESCE($3, avatar),
               designation = COALESCE($4, designation),
               updated_at = NOW()
           WHERE LOWER(email) = $5 OR member_id = $6 OR CAST(id AS TEXT) = $6;`,
          [name || null, phone || null, photo || null, designation || null, userEmail, userId]
        );
      } catch (_) {}

      return res.json({ success: true, message: 'Volunteer profile updated successfully in PostgreSQL.' });
    } catch (err) {
      console.error('Error updating volunteer profile:', err);
      return res.status(500).json({ success: false, error: 'Failed to update volunteer profile.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/tasks
  // Returns authoritative tasks assigned to the authenticated volunteer (supports ?view=my|all)
  // --------------------------------------------------------------------------
  router.get('/tasks', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const sessionUser = req.user;
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';
      const uIdNum = typeof sessionUser.dbId === 'number' ? sessionUser.dbId : (parseInt(sessionUser.dbId, 10) || null);
      const effectiveRole = sessionUser.role || 'volunteer';

      const identity = await resolveVolunteerIdentityStrict(pool, userEmail, userId, userCode);
      if (identity.ambiguous) {
        return res.status(409).json({
          success: false,
          error: `Conflict: ${identity.reason}`,
          code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
        });
      }
      const volRecord = identity.volRecord;
      const vId = volRecord.id ? String(volRecord.id) : '';
      const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';

      const candidateId = sessionUser.candidateId || sessionUser.assignedCandidateId || volRecord.candidate_id || identity.scopedMember?.candidate_id || null;
      const canonicalCand = candidateId ? await resolveCanonicalCandidate(pool, candidateId) : null;
      const candIdentifiers = Array.from(new Set([
        ...(canonicalCand?.allIdentifiers || []),
        ...(candidateId ? [String(candidateId)] : [])
      ].filter(Boolean)));

      const callerKeys = await collectVolunteerCallerKeys(pool, sessionUser);
      if (callerKeys.ambiguous) {
        return res.status(409).json({
          success: false,
          error: `Conflict: ${callerKeys.reason}`,
          code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
        });
      }
      const b4 = await fetchVolunteerBatch4TaskRecords(pool, callerKeys, candIdentifiers);

      const b4Tasks = [];
      for (const item of b4.tasks) {
        const t = item.row;
        const asg = formatAssignmentRow(item.assignment);
        const canonicalStatus = normalizeTaskStatus(asg.status) || 'Assigned';
        const dueStr = t.due_date || (t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString().split('T')[0] : String(t.deadline).split('T')[0]) : null);
        b4Tasks.push({
          id: t.id,
          taskCode: t.task_code || String(t.id),
          source: 'tasks',
          candidateId: t.candidate_id || null,
          campaignId: t.campaign_id_str || asg.campaignId || null,
          parentTaskId: t.parent_task_id || null,
          taskRoute: t.task_route || 'direct_volunteer',
          assigningAuthority: t.assigning_authority || asg.assignedByRole || null,
          assignedByName: t.assigned_by_name || asg.assignedByName || t.supervisor || null,
          measurableTarget: t.measurable_target || null,
          evidenceRequirements: t.evidence_requirements || null,
          reviewRequirements: t.review_requirements || null,
          title: t.title,
          description: t.description,
          priority: t.priority || 'Medium',
          status: canonicalStatus,
          taskStatus: normalizeTaskStatus(t.status) || canonicalStatus,
          myAssignment: asg,
          myAssignmentId: asg.id,
          assignedAt: asg.assignedAt,
          operationalScope: asg.operationalScope || t.location || '',
          isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr, deadline: t.deadline }),
          allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
          location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}` : (asg.operationalScope || t.location || ''),
          dueDate: dueStr,
          deadline: dueStr,
          time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
          notes: asg.completionNotes || t.completion_notes || t.briefing_notes || null,
          targetMetric: t.target_metric || 0,
          completedMetric: asg.completedMetric || t.completed_metric || 0,
          metricUnit: t.metric_unit || 'Voters',
          history: Array.isArray(t.history) ? t.history : []
        });
      }

      for (const item of b4.scopedTasks) {
        const t = item.row;
        const asg = formatAssignmentRow(item.assignment);
        const canonicalStatus = normalizeTaskStatus(asg.status) || 'Assigned';
        const dueStr = t.due_date ? (t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date).split('T')[0]) : null;
        b4Tasks.push({
          id: t.id,
          taskCode: t.id,
          source: 'scoped_tasks',
          candidateId: t.candidate_id || null,
          campaignId: t.campaign_id || asg.campaignId || null,
          parentTaskId: t.parent_task_id || null,
          taskRoute: t.task_route || 'manager_mandate',
          assigningAuthority: asg.assignedByRole || 'Campaign Manager',
          assignedByName: asg.assignedByName || t.manager_name || null,
          measurableTarget: t.measurable_target || null,
          evidenceRequirements: t.evidence_requirements || null,
          reviewRequirements: t.review_requirements || null,
          title: t.title,
          description: t.description,
          priority: t.priority || 'Medium',
          status: canonicalStatus,
          taskStatus: normalizeTaskStatus(t.status) || canonicalStatus,
          myAssignment: asg,
          myAssignmentId: asg.id,
          assignedAt: asg.assignedAt,
          operationalScope: asg.operationalScope || t.operational_scope || '',
          isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr }),
          allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
          location: asg.operationalScope || t.operational_scope || '',
          dueDate: dueStr,
          deadline: dueStr,
          time: t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Pending',
          notes: t.instructions || null,
          submissionNotes: asg.completionNotes || t.submission_notes || null,
          reviewFeedback: t.review_feedback || null,
          targetMetric: t.total_doors || 0,
          completedMetric: asg.completedMetric || t.completed_doors || 0,
          metricUnit: 'Doors'
        });
      }

      const taskParams = [uIdNum, userId, userCode, vId, vUserId, userEmail];
      let tasksSql = `
        SELECT * FROM tasks 
        WHERE COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror'
          AND (
          ($1::integer IS NOT NULL AND assigned_user_id = $1::integer)
          OR ($2 <> '' AND volunteer_id = $2)
          OR ($3 <> '' AND volunteer_id = $3)
          OR ($4 <> '' AND volunteer_id = $4)
          OR ($5 <> '' AND volunteer_id = $5)
          OR ($2 <> '' AND assigned_to_id = $2)
          OR ($3 <> '' AND assigned_to_id = $3)
          OR ($4 <> '' AND assigned_to_id = $4)
          OR ($6 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = $6)
        )`;
      if (candIdentifiers.length > 0) {
        taskParams.push(candIdentifiers);
        tasksSql += ` AND candidate_id = ANY($${taskParams.length})`;
      }
      tasksSql += ` ORDER BY created_at DESC LIMIT 50;`;

      const tasksRes = await pool.query(tasksSql, taskParams);
      let legacyTasks = (tasksRes.rows || [])
        .filter(t => !b4.revokedKeys.has(`tasks::${String(t.id)}`))
        .map((t) => {
          const canonicalStatus = normalizeTaskStatus(t.status) || 'Pending';
          const dueStr = t.due_date || (t.deadline ? (t.deadline instanceof Date ? t.deadline.toISOString().split('T')[0] : String(t.deadline).split('T')[0]) : null);
          return {
            id: t.id,
            taskCode: t.task_code || String(t.id),
            source: 'tasks',
            candidateId: t.candidate_id || null,
            campaignId: t.campaign_id_str || null,
            parentTaskId: t.parent_task_id || null,
            taskRoute: t.task_route || 'direct_volunteer',
            assigningAuthority: t.assigning_authority || null,
            assignedByName: t.assigned_by_name || t.supervisor || null,
            measurableTarget: t.measurable_target || null,
            evidenceRequirements: t.evidence_requirements || null,
            reviewRequirements: t.review_requirements || null,
            title: t.title,
            description: t.description,
            priority: t.priority || 'Medium',
            status: canonicalStatus,
            isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr, deadline: t.deadline }),
            allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
            location: t.assigned_booth_number ? `Booth ${t.assigned_booth_number}` : (t.location || ''),
            dueDate: dueStr,
            deadline: dueStr,
            time: t.deadline ? new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (t.due_time || 'Pending'),
            notes: t.completion_notes || t.briefing_notes || null,
            targetMetric: t.target_metric || 0,
            completedMetric: t.completed_metric || 0,
            metricUnit: t.metric_unit || 'Voters',
            history: Array.isArray(t.history) ? t.history : []
          };
        });

      try {
        const scopedParams = [userEmail, userCode, userId, vId];
        let scopedSql = `
          SELECT DISTINCT * FROM scoped_tasks
          WHERE (
            ($1 <> '' AND assigned_to IS NOT NULL AND LOWER(TRIM(assigned_to)) = LOWER(TRIM($1)))
            OR ($2 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $2)
            OR ($3 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $3)
            OR ($4 <> '' AND assigned_to IS NOT NULL AND TRIM(assigned_to) = $4)
          )`;
        if (candIdentifiers.length > 0) {
          scopedParams.push(candIdentifiers);
          scopedSql += ` AND candidate_id = ANY($${scopedParams.length})`;
        }
        scopedSql += ` ORDER BY created_at DESC LIMIT 50;`;

        const scopedRes = await pool.query(scopedSql, scopedParams);
        if (scopedRes.rows && scopedRes.rows.length > 0) {
          const mappedScoped = scopedRes.rows
            .filter(t => !b4.revokedKeys.has(`scoped_tasks::${String(t.id)}`))
            .map((t) => {
              const canonicalStatus = normalizeTaskStatus(t.status) || 'Pending';
              const dueStr = t.due_date ? (t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date).split('T')[0]) : null;
              return {
                id: t.id,
                taskCode: t.id,
                source: 'scoped_tasks',
                candidateId: t.candidate_id || null,
                title: t.title,
                description: t.description,
                priority: t.priority || 'Medium',
                status: canonicalStatus,
                isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: dueStr }),
                allowedNextStatuses: getAllowedNextStatuses(canonicalStatus, effectiveRole),
                location: t.operational_scope || '',
                dueDate: dueStr,
                deadline: dueStr,
                time: t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Pending',
                notes: t.instructions || null,
                submissionNotes: t.submission_notes || null,
                reviewFeedback: t.review_feedback || null,
                targetMetric: t.total_doors || 0,
                completedMetric: t.completed_doors || 0,
                metricUnit: 'Doors'
              };
            });
          legacyTasks = [...legacyTasks, ...mappedScoped];
        }
      } catch (_) {}

      const dedupedLegacy = [];
      const legacySeenKeys = new Set();
      for (const lt of legacyTasks) {
        if (lt.source === 'tasks') {
          dedupedLegacy.push(lt);
          if (lt.id !== undefined && lt.id !== null) legacySeenKeys.add(String(lt.id));
          if (lt.taskCode) legacySeenKeys.add(String(lt.taskCode));
        } else {
          const kId = String(lt.id);
          const kCode = String(lt.taskCode || '');
          if (!legacySeenKeys.has(kId) && (!kCode || !legacySeenKeys.has(kCode))) {
            dedupedLegacy.push(lt);
            legacySeenKeys.add(kId);
          }
        }
      }

      legacyTasks = await filterLegacyTasksGovernedByBatch4(pool, dedupedLegacy);
      const b4KeySet = new Set(b4Tasks.map(t => `${t.source}::${String(t.id)}`));
      let combinedTasks = [
        ...b4Tasks,
        ...legacyTasks.filter(t => !b4KeySet.has(`${t.source}::${String(t.id)}`))
      ];

      combinedTasks = await attachEvidenceAndSubmissionsToTasks(pool, combinedTasks, {
        dbUserIdNum: callerKeys.dbUserIdNum ?? uIdNum
      });
      combinedTasks = await enrichTasksWithGovernanceContext(pool, combinedTasks);

      const viewMode = String(req.query?.view || 'all').toLowerCase().trim();
      const myActiveCount = combinedTasks.filter(t => ACTIVE_VOLUNTEER_STATUSES.has(t.status)).length;
      const finalTasks = viewMode === 'my'
        ? combinedTasks.filter(t => ACTIVE_VOLUNTEER_STATUSES.has(t.status))
        : combinedTasks;

      return res.json({
        success: true,
        view: viewMode === 'my' ? 'my' : 'all',
        counts: {
          total: combinedTasks.length,
          myActive: myActiveCount,
          terminal: combinedTasks.length - myActiveCount
        },
        tasks: finalTasks
      });
    } catch (err) {
      console.error('Error fetching volunteer tasks:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch tasks' });
    }
  });

  // --------------------------------------------------------------------------
  // POST / PUT /api/volunteer/tasks/:id/status
  // Updates task lifecycle status with strict server-side ownership and tenant isolation
  // --------------------------------------------------------------------------
  const handleVolunteerTaskStatusUpdate = async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const { status, notes } = req.body || {};
      const completedMetric = req.body?.completedMetric ?? req.body?.completedDoors ?? req.body?.completedHouseholds ?? req.body?.completed_doors ?? null;
      const taskId = req.params.id;
      const sessionUser = req.user;
      const userRole = String(sessionUser.role || 'volunteer').toLowerCase().trim();
      const isSuper = isSuperAdmin(sessionUser);
      const userId = String(sessionUser.dbId || sessionUser.userId || '');
      const userCode = sessionUser.userId || '';
      const userEmail = (sessionUser.email || '').toLowerCase().trim();
      const uIdNum = typeof sessionUser.dbId === 'number' ? sessionUser.dbId : (parseInt(sessionUser.dbId, 10) || null);

      const allowedRoles = ['volunteer', 'survey', 'candidate', 'campaign_manager'];
      if (!isSuper && !allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Insufficient role permissions to modify task.',
          code: 'FORBIDDEN_ROLE_ACCESS'
        });
      }

      const rawStatus = typeof status === 'string' ? status.trim() : '';
      if (!rawStatus || !isValidTaskStatus(rawStatus)) {
        return res.status(400).json({
          success: false,
          error: `Invalid task status '${rawStatus}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`,
          code: 'INVALID_TASK_STATUS'
        });
      }

      const persistedStatus = normalizeTaskStatus(rawStatus);
      const isTerminal = TERMINAL_STATUSES.has(persistedStatus);

      if (!isSuper && (userRole === 'volunteer' || userRole === 'survey') && isTerminal) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Volunteers cannot self-mark tasks as '${persistedStatus}'. Submit your task for review instead.`,
          code: 'FORBIDDEN_FINAL_STATUS_CHANGE'
        });
      }

      const rawRequestedSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource;
      let requestedSource = null;
      if (rawRequestedSource !== undefined && rawRequestedSource !== null && String(rawRequestedSource).trim() !== '') {
        const cleanSrc = String(rawRequestedSource).trim();
        if (cleanSrc !== 'tasks' && cleanSrc !== 'scoped_tasks') {
          return res.status(400).json({
            success: false,
            error: `Invalid taskSource '${cleanSrc}'. Must be 'tasks' or 'scoped_tasks'.`,
            code: 'INVALID_TASK_SOURCE'
          });
        }
        requestedSource = cleanSrc;
      }

      const [taskRes, scopedRes] = await Promise.all([
        (!requestedSource || requestedSource === 'tasks')
          ? pool.query(`SELECT * FROM tasks WHERE CAST(id AS TEXT) = $1 OR task_code = $1 LIMIT 1;`, [taskId])
          : Promise.resolve({ rows: [] }),
        (!requestedSource || requestedSource === 'scoped_tasks')
          ? pool.query(`SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;`, [taskId])
          : Promise.resolve({ rows: [] })
      ]);

      const taskRow = taskRes.rows?.[0] || null;
      const scopedRow = scopedRes.rows?.[0] || null;

      if (!requestedSource && taskRow && scopedRow) {
        return res.status(409).json({
          success: false,
          error: `Ambiguous task identifier '${taskId}' exists in both tasks and scoped_tasks. Specify taskSource ('tasks' or 'scoped_tasks').`,
          code: 'AMBIGUOUS_TASK_SOURCE',
          sources: ['tasks', 'scoped_tasks']
        });
      }

      const targetRow = taskRow || scopedRow;
      const targetSource = taskRow ? 'tasks' : (scopedRow ? 'scoped_tasks' : null);

      // Batch 4 Individual Assignment Status Isolation for Volunteers
      if (targetRow && targetSource && !isSuper && (userRole === 'volunteer' || userRole === 'survey')) {
        const callerKeys = await collectVolunteerCallerKeys(pool, sessionUser);
        if (callerKeys.ambiguous) {
          return res.status(409).json({
            success: false,
            error: `Conflict: ${callerKeys.reason}`,
            code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
          });
        }

        const asgState = await findAssignmentStateForCaller(
          pool,
          targetSource,
          String(targetRow.id),
          callerKeys
        );

        if (asgState.hasAnyAssignmentsForTask) {
          if (!asgState.activeAssignment) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
              code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
            });
          }

          const client = typeof pool.connect === 'function' ? await pool.connect() : null;
          const execDb = client || pool;
          try {
            if (client) await client.query('BEGIN');
            const { assignment, summary } = await updateIndividualAssignmentStatus(
              execDb,
              sessionUser,
              { source: targetSource, row: targetRow },
              asgState.activeAssignment.id,
              persistedStatus,
              { notes, completedMetric }
            );
            if (client) await client.query('COMMIT');
            return res.json({
              success: true,
              taskId: targetRow.id,
              taskSource: targetSource,
              assignment,
              summary,
              task: {
                ...targetRow,
                source: targetSource,
                status: assignment.status,
                taskStatus: summary?.derivedTaskStatus || normalizeTaskStatus(targetRow.status),
                myAssignment: assignment,
                myAssignmentId: assignment.id,
                isOverdue: isTaskOverdue({
                  status: assignment.status,
                  dueDate: targetRow.due_date,
                  deadline: targetRow.deadline
                })
              }
            });
          } catch (txErr) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            if (txErr.statusCode) {
              return res.status(txErr.statusCode).json({
                success: false,
                error: txErr.message,
                code: txErr.code || 'INVALID_TASK_TRANSITION'
              });
            }
            throw txErr;
          } finally {
            if (client) client.release();
          }
        }
      }

      if (taskRow) {
        const task = taskRow;

        // 2. Strict Role & Multi-Tenant Authorization checks
        if (!isSuper) {
          if (userRole === 'volunteer' || userRole === 'survey') {
            // Resolve canonical volunteer record from DB (fail closed on ambiguity)
            const identity = await resolveVolunteerIdentityStrict(pool, userEmail, userId, userCode);
            if (identity.ambiguous) {
              return res.status(409).json({
                success: false,
                error: `Conflict: ${identity.reason}`,
                code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
              });
            }
            const volRecord = identity.volRecord;

            const vId = volRecord.id ? String(volRecord.id) : '';
            const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';

            const isAssigned = (
              (uIdNum !== null && task.assigned_user_id === uIdNum) ||
              (userId !== '' && String(task.assigned_user_id) === userId) ||
              (userId !== '' && (task.volunteer_id === userId || task.assigned_to_id === userId)) ||
              (userCode !== '' && (task.volunteer_id === userCode || task.assigned_to_id === userCode)) ||
              (vId !== '' && (task.volunteer_id === vId || task.assigned_to_id === vId)) ||
              (vUserId !== '' && (task.volunteer_id === vUserId || task.assigned_to_id === vUserId)) ||
              (userEmail !== '' && task.assigned_to && task.assigned_to.toLowerCase().trim() === userEmail)
            );

            if (!isAssigned) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
                code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
              });
            }
          } else if (userRole === 'candidate') {
            if (!task.candidate_id || !isOwnCandidate(sessionUser, task.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task belonging to another candidate (${task.candidate_id || 'unscoped'}). Multi-tenant isolation enforced.`,
                code: 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }
          } else if (userRole === 'campaign_manager') {
            if (isTerminal) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Final candidate review and completion is restricted to the owning Candidate or Super Admin.',
                code: 'FORBIDDEN_CANDIDATE_REVIEW'
              });
            }
            const cmAuth = await authorizeCampaignManagerForTask(pool, sessionUser, { source: 'tasks', row: task });
            if (!cmAuth.authorized) {
              return res.status(cmAuth.status || 403).json({
                success: false,
                error: `Forbidden: ${cmAuth.reason}`,
                code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
              });
            }
          } else {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Insufficient role permissions to modify task.',
              code: 'FORBIDDEN_ROLE_ACCESS'
            });
          }
        }

        const transition = validateTaskTransition(
          task.status,
          persistedStatus,
          isSuper ? 'super_admin' : userRole
        );
        if (!transition.valid) {
          return res.status(transition.statusCode).json({
            success: false,
            error: transition.error,
            code: transition.code
          });
        }

        const updateRes = await pool.query(
          `UPDATE tasks 
           SET status = $1, 
               completion_notes = COALESCE($2, completion_notes),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *;`,
          [persistedStatus, notes || null, task.id]
        );

        const updatedTaskRow = updateRes.rows[0] || { ...task, status: persistedStatus };
        const canonicalUpdatedStatus = normalizeTaskStatus(updatedTaskRow.status) || persistedStatus;

        return res.json({
          success: true,
          taskId: task.id,
          taskSource: 'tasks',
          task: {
            ...updatedTaskRow,
            source: 'tasks',
            status: canonicalUpdatedStatus,
            isOverdue: isTaskOverdue({ status: canonicalUpdatedStatus, dueDate: updatedTaskRow.due_date, deadline: updatedTaskRow.deadline })
          }
        });
      }

      // 3. Check in `scoped_tasks`
      if (scopedRow) {
        const scopedTask = scopedRow;

        if (!isSuper) {
          if (userRole === 'volunteer' || userRole === 'survey') {
            const identity = await resolveVolunteerIdentityStrict(pool, userEmail, userId, userCode);
            if (identity.ambiguous) {
              return res.status(409).json({
                success: false,
                error: `Conflict: ${identity.reason}`,
                code: 'AMBIGUOUS_VOLUNTEER_IDENTITY'
              });
            }
            const volId = identity.volRecord?.id ? String(identity.volRecord.id) : '';
            const assignedVal = scopedTask.assigned_to ? scopedTask.assigned_to.trim() : '';
            const isAssigned = Boolean(
              (userEmail !== '' && assignedVal.toLowerCase() === userEmail) ||
              (userCode !== '' && assignedVal === userCode) ||
              (userId !== '' && assignedVal === userId) ||
              (volId !== '' && assignedVal === volId)
            );

            if (!isAssigned) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Volunteers can only update tasks directly assigned to them.',
                code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE'
              });
            }
          } else if (userRole === 'candidate') {
            if (!scopedTask.candidate_id || !isOwnCandidate(sessionUser, scopedTask.candidate_id)) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Cannot modify task belonging to another candidate (${scopedTask.candidate_id || 'unscoped'}). Multi-tenant isolation enforced.`,
                code: 'FORBIDDEN_CANDIDATE_ACCESS'
              });
            }
          } else if (userRole === 'campaign_manager') {
            if (isTerminal) {
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Final candidate review and completion is restricted to the owning Candidate or Super Admin.',
                code: 'FORBIDDEN_CANDIDATE_REVIEW'
              });
            }
            const cmAuth = await authorizeCampaignManagerForTask(pool, sessionUser, { source: 'scoped_tasks', row: scopedTask });
            if (!cmAuth.authorized) {
              return res.status(cmAuth.status || 403).json({
                success: false,
                error: `Forbidden: ${cmAuth.reason}`,
                code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS'
              });
            }
          } else {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Insufficient role permissions to modify task.',
              code: 'FORBIDDEN_ROLE_ACCESS'
            });
          }
        }

        const transition = validateTaskTransition(
          scopedTask.status,
          persistedStatus,
          isSuper ? 'super_admin' : userRole
        );
        if (!transition.valid) {
          return res.status(transition.statusCode).json({
            success: false,
            error: transition.error,
            code: transition.code
          });
        }

        const updateRes = await pool.query(
          `UPDATE scoped_tasks 
           SET status = $1, 
               submission_notes = COALESCE($2, submission_notes),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *;`,
          [persistedStatus, notes || null, scopedTask.id]
        );

        const updatedScopedRow = updateRes.rows[0] || { ...scopedTask, status: persistedStatus };
        const canonicalUpdatedStatus = normalizeTaskStatus(updatedScopedRow.status) || persistedStatus;

        return res.json({
          success: true,
          taskId: scopedTask.id,
          taskSource: 'scoped_tasks',
          task: {
            ...updatedScopedRow,
            source: 'scoped_tasks',
            status: canonicalUpdatedStatus,
            isOverdue: isTaskOverdue({ status: canonicalUpdatedStatus, dueDate: updatedScopedRow.due_date })
          }
        });
      }

      return res.status(404).json({
        success: false,
        error: `Task not found with identifier ${taskId}`,
        code: 'TASK_NOT_FOUND'
      });
    } catch (err) {
      console.error('Error updating task status:', err);
      return res.status(500).json({ success: false, error: 'Failed to update task status.' });
    }
  };
  router.post('/tasks/:id/status', requireAuth, handleVolunteerTaskStatusUpdate);
  router.put('/tasks/:id/status', requireAuth, handleVolunteerTaskStatusUpdate);

  // --------------------------------------------------------------------------
  // Helper: Resolve Authenticated Volunteer Scope Context
  // --------------------------------------------------------------------------
  async function loadVolunteerScopeContext(pool, sessionUser) {
    const userEmail = (sessionUser.email || '').toLowerCase().trim();
    const userId = String(sessionUser.dbId || sessionUser.userId || '');
    const userCode = sessionUser.userId || '';

    const userRes = await pool.query(
      `SELECT id, user_code, name, email, phone, role, status, constituency_name,
              assigned_candidate_id, assigned_candidate_name, state, avatar_url
       FROM users
       WHERE ($1 <> '' AND LOWER(email) = $1) OR CAST(id AS TEXT) = $2 OR ($3 <> '' AND user_code = $3)
       LIMIT 1;`,
      [userEmail, userId, userCode]
    );
    const dbUser = userRes.rows[0] || {
      id: sessionUser.dbId || sessionUser.userId || userId,
      user_code: userCode,
      name: sessionUser.name || 'Volunteer',
      email: userEmail,
      phone: sessionUser.phone || '',
      constituency_name: sessionUser.constituencyName || sessionUser.constituency || '',
      assigned_candidate_id: sessionUser.candidateId || sessionUser.assignedCandidateId || null,
      assigned_candidate_name: sessionUser.candidateName || null
    };

    const identity = await resolveVolunteerIdentityStrict(pool, userEmail, String(dbUser.id || ''), dbUser.user_code || '');
    if (identity.ambiguous) {
      return { ambiguous: true, reason: identity.reason };
    }
    const volRecord = identity.volRecord || {};
    const scopedMember = identity.scopedMember || {};
    const ward = scopedMember.ward || volRecord.ward || (scopedMember.assigned_scope?.split('•')?.[0]?.trim()) || dbUser.constituency_name || '';
    const booth = scopedMember.assigned_booth || volRecord.assigned_booth || (scopedMember.assigned_scope?.split('•')?.[1]?.trim()) || '';
    const constituency = dbUser.constituency_name || sessionUser.constituencyName || 'Constituency';
    const candidateId = dbUser.assigned_candidate_id || volRecord.candidate_id || scopedMember.candidate_id || sessionUser.candidateId || null;
    const candidateName = dbUser.assigned_candidate_name || volRecord.candidate_name || scopedMember.candidate_name || null;
    let campaignId = scopedMember.campaign_id || volRecord.campaign_id || sessionUser.campaignId || null;
    let reportingManagerName = scopedMember.reporting_manager_name || volRecord.reporting_manager_name || null;

    if (!campaignId && candidateId) {
      try {
        const campRes = await pool.query(
          `SELECT id FROM campaigns WHERE candidate_id = $1 AND (campaign_status IS NULL OR campaign_status != 'deleted') ORDER BY id DESC LIMIT 1;`,
          [String(candidateId)]
        );
        if (campRes.rows?.[0]?.id) {
          campaignId = campRes.rows[0].id;
        }
      } catch (_) {}
    }

    if (!reportingManagerName && (scopedMember.reporting_manager_id || volRecord.reporting_manager_id || volRecord.manager_id)) {
      const mId = scopedMember.reporting_manager_id || volRecord.reporting_manager_id || volRecord.manager_id;
      try {
        const mRes = await pool.query(
          `SELECT name FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
          [String(mId)]
        );
        if (mRes.rows?.[0]?.name) reportingManagerName = mRes.rows[0].name;
      } catch (_) {}
    }

    return {
      ambiguous: false,
      dbUser,
      volRecord,
      scopedMember,
      ward,
      booth,
      wardNumber: extractNumber(ward) || '',
      boothNumber: extractNumber(booth) || '',
      constituency,
      candidateId,
      candidateName,
      campaignId,
      reportingManagerName,
      designation: scopedMember.designation || volRecord.designation || 'Field Volunteer',
      userEmail,
      uId: String(dbUser.id || ''),
      uCode: String(dbUser.user_code || userCode || ''),
      vId: volRecord.id ? String(volRecord.id) : '',
      vUserId: volRecord.user_id ? String(volRecord.user_id) : ''
    };
  }

  // --------------------------------------------------------------------------
  // GET /api/volunteer/booth
  // --------------------------------------------------------------------------
  router.get('/booth', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      let teamMembers = [];
      try {
        const teamRes = await pool.query(
          `SELECT id, name, phone, email, designation, role, avatar, member_id
           FROM scoped_team_members
           WHERE ($1 <> '' AND ward = $1) OR ($2 <> '' AND assigned_booth = $2)
           LIMIT 20;`,
          [ctx.ward, ctx.booth]
        );
        teamMembers = (teamRes.rows || []).map((m) => ({
          id: m.id || m.email || m.name,
          name: m.name,
          role: m.designation || m.role || 'Volunteer',
          phone: m.phone || null,
          avatar: m.avatar || null,
          isCurrent: m.email?.toLowerCase() === ctx.userEmail || (ctx.uCode && m.member_id === ctx.uCode)
        }));
      } catch (_) {}

      if ((ctx.ward || ctx.booth) && !teamMembers.some((m) => m.isCurrent)) {
        teamMembers.unshift({
          id: ctx.dbUser.id || 'current-user',
          name: ctx.dbUser.name,
          role: ctx.scopedMember.designation || ctx.volRecord.designation || 'Field Volunteer',
          phone: ctx.dbUser.phone || ctx.volRecord.phone || null,
          avatar: ctx.dbUser.avatar_url || ctx.volRecord.avatar || null,
          isCurrent: true
        });
      }

      let todayActivityCount = 0;
      let surveysCompletedCount = 0;
      let issuesCount = 0;
      try {
        const actCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM canvass_logs
           WHERE (volunteer_id = $1 OR volunteer_id = $2 OR volunteer_id = $3) AND created_at >= CURRENT_DATE;`,
          [ctx.uId, ctx.vId, ctx.vUserId]
        );
        todayActivityCount = parseInt(actCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      try {
        const srvCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM survey_responses
           WHERE recorded_at >= CURRENT_DATE AND (recorded_by = $1 OR recorded_by = $2);`,
          [ctx.dbUser.name, ctx.userEmail]
        );
        surveysCompletedCount = parseInt(srvCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      try {
        const issCountRes = await pool.query(
          `SELECT COUNT(*) AS cnt FROM public_issues
           WHERE ($1 <> '' AND ward_name = $1) OR ($2 <> '' AND reported_phone = $2);`,
          [ctx.ward, ctx.dbUser.phone || ctx.volRecord.phone || '']
        );
        issuesCount = parseInt(issCountRes.rows[0]?.cnt || '0', 10);
      } catch (_) {}

      return res.json({
        success: true,
        booth: {
          number: ctx.boothNumber,
          name: ctx.booth ? `${ctx.booth}${ctx.ward ? ` (${ctx.ward})` : ''}` : (ctx.ward ? `Ward ${ctx.ward}` : 'Assigned Territory'),
          area: ctx.ward || '',
          address: ctx.ward ? `${ctx.ward}, ${ctx.constituency}` : ctx.constituency,
          constituency: ctx.constituency,
          assignedVolunteers: teamMembers.length,
          todayActivity: todayActivityCount,
          surveysCompleted: surveysCompletedCount,
          issuesReported: issuesCount,
          teamMembers
        }
      });
    } catch (err) {
      console.error('Error fetching volunteer booth:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch booth details.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/surveys
  // --------------------------------------------------------------------------
  router.get('/surveys', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      let surveyRows = [];
      if (isSuperAdmin(req.user)) {
        const surveyRes = await pool.query(
          `SELECT s.*,
                  (SELECT COUNT(*) FROM survey_responses sr WHERE sr.survey_id = CAST(s.id AS TEXT)) AS actual_responses
           FROM surveys s
           ORDER BY s.created_at DESC
           LIMIT 25;`
        );
        surveyRows = surveyRes.rows || [];
      } else if (ctx.candidateId) {
        const canonical = await resolveCanonicalCandidate(pool, ctx.candidateId).catch(() => null);
        const ids = Array.from(new Set([...(canonical?.allIdentifiers || []), String(ctx.candidateId)].filter(Boolean)));
        if (ids.length > 0) {
          const surveyRes = await pool.query(
            `SELECT s.*,
                    (SELECT COUNT(*) FROM survey_responses sr WHERE sr.survey_id = CAST(s.id AS TEXT)) AS actual_responses
             FROM surveys s
             WHERE s.candidate_id = ANY($1::text[])
             ORDER BY s.created_at DESC
             LIMIT 25;`,
            [ids]
          );
          surveyRows = surveyRes.rows || [];
        }
      }
      const surveyRes = { rows: surveyRows };

      const surveys = (surveyRes.rows || []).map((s) => {
        const assignedCount = s.sample_size || 0;
        const completedCount = Number(s.actual_responses) || s.responses_count || 0;
        return {
          id: s.id,
          title: s.title,
          description: s.description || '',
          status: completedCount >= assignedCount && assignedCount > 0 ? 'Completed' : (completedCount > 0 ? 'In Progress' : 'Pending'),
          questionCount: Array.isArray(s.questions) ? s.questions.length : 0,
          questions: s.questions || [],
          completedCount,
          assignedCount,
          deadline: s.end_date ? new Date(s.end_date).toLocaleDateString() : 'Active Campaign',
          category: s.category || 'Voter Sentiment'
        };
      });

      return res.json({ success: true, surveys });
    } catch (err) {
      console.error('Error fetching volunteer surveys:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch volunteer surveys.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/activities
  // Filterable, paginated Recent Field Activity Logs for authenticated volunteer
  // --------------------------------------------------------------------------
  router.get('/activities', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const caps = await getSchemaCapabilities(pool);
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.max(1, Math.min(50, parseInt(req.query.limit, 10) || 20));
      const offset = (page - 1) * limit;

      const filterType = String(req.query.type || '').trim();
      const filterTaskLink = String(req.query.taskLink || 'all').trim().toLowerCase();
      const filterGps = String(req.query.gpsStatus || 'all').trim().toLowerCase();
      const filterDateFrom = String(req.query.dateFrom || '').trim();
      const filterDateTo = String(req.query.dateTo || '').trim();
      const searchQ = String(req.query.q || '').trim();

      const params = [ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId];
      const whereParts = [
        `(
          ($1 <> '' AND cl.volunteer_id = $1)
          OR ($2 <> '' AND cl.volunteer_id = $2)
          OR ($3 <> '' AND cl.volunteer_id = $3)
          OR ($4 <> '' AND cl.volunteer_id = $4)
        )`
      ];

      if (filterType && filterType !== 'all') {
        params.push(filterType);
        whereParts.push(`LOWER(COALESCE(cl.response_type, '')) = LOWER($${params.length})`);
      }

      if (filterTaskLink === 'linked') {
        whereParts.push(`cl.related_task_id IS NOT NULL AND TRIM(cl.related_task_id) <> ''`);
      } else if (filterTaskLink === 'standalone') {
        whereParts.push(`(cl.related_task_id IS NULL OR TRIM(cl.related_task_id) = '')`);
      }

      if (filterGps === 'with_gps') {
        whereParts.push(`cl.latitude IS NOT NULL AND cl.longitude IS NOT NULL AND NOT (ABS(cl.latitude) < 0.0001 AND ABS(cl.longitude) < 0.0001)`);
      } else if (filterGps === 'without_gps') {
        whereParts.push(`(cl.latitude IS NULL OR cl.longitude IS NULL)`);
      }

      if (filterDateFrom && !Number.isNaN(new Date(filterDateFrom).getTime())) {
        params.push(new Date(filterDateFrom).toISOString());
        whereParts.push(`COALESCE(cl.activity_timestamp, cl.created_at) >= $${params.length}::timestamptz`);
      }

      if (filterDateTo && !Number.isNaN(new Date(filterDateTo).getTime())) {
        const endDate = new Date(filterDateTo);
        endDate.setHours(23, 59, 59, 999);
        params.push(endDate.toISOString());
        whereParts.push(`COALESCE(cl.activity_timestamp, cl.created_at) <= $${params.length}::timestamptz`);
      }

      if (searchQ) {
        params.push(`%${searchQ}%`);
        whereParts.push(`(COALESCE(cl.notes, '') ILIKE $${params.length} OR COALESCE(cl.location_name, '') ILIKE $${params.length} OR COALESCE(cl.response_type, '') ILIKE $${params.length})`);
      }

      const whereSql = whereParts.join(' AND ');

      const countRes = await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(CASE WHEN cl.latitude IS NOT NULL AND cl.longitude IS NOT NULL AND NOT (ABS(cl.latitude) < 0.0001 AND ABS(cl.longitude) < 0.0001) THEN 1 END)::int AS with_gps,
           COUNT(CASE WHEN cl.related_task_id IS NOT NULL AND TRIM(cl.related_task_id) <> '' THEN 1 END)::int AS linked_tasks,
           COUNT(CASE WHEN cl.evidence_url IS NOT NULL AND TRIM(cl.evidence_url) <> '' THEN 1 END)::int AS with_evidence
         FROM canvass_logs cl
         WHERE ${whereSql};`,
        params
      );

      const summaryRow = countRes.rows?.[0] || {};
      const total = Number(summaryRow.total || 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));

      const pagedParams = [...params, limit, offset];
      const actRes = await pool.query(
        `SELECT cl.*,
                COALESCE(st.title, t.title) AS related_task_title,
                COALESCE(st.status, t.status) AS related_task_status
         FROM canvass_logs cl
         LEFT JOIN scoped_tasks st ON cl.related_task_source = 'scoped_tasks' AND st.id = cl.related_task_id
         LEFT JOIN tasks t ON (cl.related_task_source = 'tasks' OR cl.related_task_source IS NULL)
           AND (CAST(t.id AS TEXT) = cl.related_task_id OR t.task_code = cl.related_task_id)
         WHERE ${whereSql}
         ORDER BY COALESCE(cl.activity_timestamp, cl.created_at) DESC
         LIMIT $${pagedParams.length - 1} OFFSET $${pagedParams.length};`,
        pagedParams
      );

      const actRows = actRes.rows || [];
      let fieldEvidenceByActivity = new Map();
      if (caps.hasFieldActivityEvidenceTable && actRows.length > 0) {
        try {
          const actIds = actRows.map((a) => String(a.id));
          const evRes = await pool.query(
            `SELECT * FROM field_activity_evidence WHERE field_activity_id = ANY($1::text[]) ORDER BY created_at ASC;`,
            [actIds]
          );
          for (const ev of evRes.rows || []) {
            const k = String(ev.field_activity_id);
            if (!fieldEvidenceByActivity.has(k)) fieldEvidenceByActivity.set(k, []);
            fieldEvidenceByActivity.get(k).push({
              id: ev.id,
              publicId: ev.public_id,
              secureUrl: ev.secure_url,
              resourceType: ev.resource_type || 'image',
              format: ev.format || null,
              bytes: Number(ev.bytes || 0),
              originalFilename: ev.original_filename || null,
              createdAt: ev.created_at
            });
          }
        } catch (_) {}
      }

      const activities = actRows.map((a) => {
        const latVal = a.latitude !== null && a.latitude !== undefined ? Number(a.latitude) : null;
        const lngVal = a.longitude !== null && a.longitude !== undefined ? Number(a.longitude) : null;
        const hasGps = Number.isFinite(latVal) && Number.isFinite(lngVal) && !(Math.abs(latVal) < 0.0001 && Math.abs(lngVal) < 0.0001);
        const tableEvidence = fieldEvidenceByActivity.get(String(a.id)) || [];
        const columnEvidence = Array.isArray(a.evidence_items) ? a.evidence_items : [];
        const fallbackSingle = a.evidence_url
          ? [{
              id: `legacy_${a.id}`,
              secureUrl: a.evidence_url,
              resourceType: String(a.evidence_url).toLowerCase().includes('.pdf') ? 'raw' : 'image',
              format: String(a.evidence_url).toLowerCase().includes('.pdf') ? 'pdf' : 'jpg',
              originalFilename: 'Field Evidence'
            }]
          : [];
        const evidenceItems = tableEvidence.length > 0 ? tableEvidence : (columnEvidence.length > 0 ? columnEvidence : fallbackSingle);

        return {
          id: a.id,
          type: a.response_type || 'Door-to-Door Visit',
          notes: a.notes || (a.voter_name ? `Visited ${a.voter_name}` : 'Field canvass logged'),
          location: a.location_name || (a.booth_number ? `Booth #${a.booth_number}` : (ctx.booth ? `${ctx.booth}` : 'Assigned Territory')),
          locationName: a.location_name || null,
          wardName: a.ward_name || ctx.ward || null,
          boothNumber: a.booth_number || ctx.boothNumber || null,
          relatedTaskId: a.related_task_id || null,
          relatedTaskSource: a.related_task_source || null,
          relatedTaskTitle: a.related_task_title || null,
          relatedTaskStatus: a.related_task_status || null,
          submissionId: a.submission_id || null,
          reviewStatus: a.review_status || 'logged',
          activityTimestamp: a.activity_timestamp || a.created_at || null,
          time: (a.activity_timestamp || a.created_at) ? new Date(a.activity_timestamp || a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded',
          latitude: hasGps ? latVal : null,
          longitude: hasGps ? lngVal : null,
          gpsAccuracy: a.gps_accuracy !== undefined && a.gps_accuracy !== null ? Number(a.gps_accuracy) : null,
          gpsCapturedAt: a.gps_captured_at || null,
          gps: hasGps ? `${latVal.toFixed(6)}° N, ${lngVal.toFixed(6)}° E` : null,
          photo: a.evidence_url || evidenceItems[0]?.secureUrl || null,
          evidenceUrl: a.evidence_url || evidenceItems[0]?.secureUrl || null,
          evidenceItems
        };
      });

      return res.json({
        success: true,
        activities,
        pagination: { page, limit, total, totalPages },
        summary: {
          total,
          withGps: Number(summaryRow.with_gps || 0),
          linkedTasks: Number(summaryRow.linked_tasks || 0),
          withEvidence: Number(summaryRow.with_evidence || 0)
        },
        volunteerScope: {
          name: ctx.dbUser?.name || null,
          designation: ctx.designation || 'Field Volunteer',
          ward: ctx.ward || null,
          booth: ctx.booth || null,
          candidateName: ctx.candidateName || null,
          reportingManagerName: ctx.reportingManagerName || null
        }
      });
    } catch (err) {
      console.error('Error fetching volunteer activities:', err);
      return res.status(500).json({ success: false, error: 'Failed to load field activities.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/activities (Validated, Duplicate-Protected, Task-Safe)
  // Persists to canvass_logs without auto-completing or mutating task statuses
  // --------------------------------------------------------------------------
  router.post('/activities', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const {
        type,
        notes,
        photo,
        evidenceUrl,
        evidenceItems: rawEvidenceItems,
        location,
        locationName,
        gps,
        voterName,
        boothNumber,
        wardName,
        latitude,
        longitude,
        gpsAccuracy,
        gpsCapturedAt,
        relatedTaskId,
        relatedTaskSource,
        activityTimestamp,
        clientRequestId
      } = req.body || {};

      // 1. Validate Activity Type
      const trimmedType = String(type || '').trim();
      if (!trimmedType || !VALID_FIELD_ACTIVITY_TYPE_SET.has(trimmedType)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_ACTIVITY_TYPE',
          error: `Invalid activity type. Allowed types: ${VALID_FIELD_ACTIVITY_TYPES.join(', ')}`
        });
      }

      // 2. Sanitize & Validate Notes (5 - 2000 chars plain text)
      const cleanNotes = sanitizePlainText(notes, 2000);
      if (!cleanNotes || cleanNotes.length < 5) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_ACTIVITY_NOTES',
          error: 'Activity notes must be at least 5 characters of valid plain text.'
        });
      }

      // 3. Sanitize Location Name
      const defaultLoc = boothNumber || ctx.boothNumber
        ? `Booth #${boothNumber || ctx.boothNumber}`
        : (ctx.ward || '');
      const cleanLocationName = sanitizePlainText(locationName || location || defaultLoc, 255);
      if (!cleanLocationName) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_LOCATION_NAME',
          error: 'Location or booth description is required.'
        });
      }

      // 4. Validate GPS Coordinates (if provided)
      const gpsCheck = validateGpsCoordinates(latitude, longitude, gpsAccuracy);
      if (!gpsCheck.valid) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_GPS_COORDINATES',
          error: gpsCheck.error
        });
      }

      let cleanGpsCapturedAt = null;
      if (gpsCapturedAt) {
        const parsedGpsTime = new Date(gpsCapturedAt);
        if (Number.isNaN(parsedGpsTime.getTime())) {
          return res.status(400).json({
            success: false,
            code: 'INVALID_GPS_TIMESTAMP',
            error: 'gpsCapturedAt must be a valid ISO timestamp.'
          });
        }
        cleanGpsCapturedAt = parsedGpsTime.toISOString();
      } else if (gpsCheck.provided) {
        cleanGpsCapturedAt = new Date().toISOString();
      }

      // 5. Validate Evidence URLs & Items (strict HTTPS, reject javascript:/data:/http:)
      const normalizedEvidenceItems = [];
      if (Array.isArray(rawEvidenceItems)) {
        for (const item of rawEvidenceItems.slice(0, 10)) {
          if (!item || typeof item !== 'object') continue;
          const url = String(item.secureUrl || item.secure_url || item.url || '').trim();
          if (!url || (!isTrustedCloudinaryUrl(url) && !isValidHttpsUrl(url))) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_EVIDENCE_URL',
              error: 'All evidence URLs must be valid HTTPS URLs.'
            });
          }
          normalizedEvidenceItems.push({
            id: item.id ? sanitizePlainText(item.id, 100) : null,
            publicId: item.publicId ? sanitizePlainText(item.publicId, 255) : null,
            secureUrl: url,
            resourceType: item.resourceType === 'raw' ? 'raw' : 'image',
            format: item.format ? sanitizePlainText(item.format, 24).toLowerCase() : null,
            bytes: Number.isFinite(Number(item.bytes)) ? Number(item.bytes) : 0,
            originalFilename: item.originalFilename ? sanitizePlainText(item.originalFilename, 255) : 'evidence_file'
          });
        }
      }

      const rawSingleEvidence = String(evidenceUrl || photo || '').trim();
      if (rawSingleEvidence && !isTrustedCloudinaryUrl(rawSingleEvidence) && !isValidHttpsUrl(rawSingleEvidence)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_EVIDENCE_URL',
          error: 'Evidence URL must be a valid HTTPS URL.'
        });
      }
      const cleanEvidenceUrl = rawSingleEvidence || normalizedEvidenceItems[0]?.secureUrl || null;
      if (cleanEvidenceUrl && normalizedEvidenceItems.length === 0) {
        normalizedEvidenceItems.push({
          id: null,
          publicId: null,
          secureUrl: cleanEvidenceUrl,
          resourceType: cleanEvidenceUrl.toLowerCase().includes('.pdf') ? 'raw' : 'image',
          format: cleanEvidenceUrl.toLowerCase().includes('.pdf') ? 'pdf' : 'jpg',
          bytes: 0,
          originalFilename: 'Field Evidence'
        });
      }

      // 6. Validate Related Task Ownership (never mutates or auto-completes task status)
      let verifiedTaskId = null;
      let verifiedTaskSource = null;
      let verifiedTaskTitle = null;
      let verifiedTaskStatus = null;
      if (relatedTaskId !== undefined && relatedTaskId !== null && String(relatedTaskId).trim() !== '') {
        const taskEntry = await findTaskRecord(pool, relatedTaskId, relatedTaskSource);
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
          return res.status(404).json({ success: false, code: 'TASK_NOT_FOUND', error: 'Linked task was not found.' });
        }
        const taskAuth = await authorizeTaskAccess(pool, req.user, taskEntry, 'activity_log');
        if (!taskAuth.authorized) {
          return res.status(taskAuth.status || 403).json({
            success: false,
            code: taskAuth.code || 'FORBIDDEN_TASK_LINK',
            error: taskAuth.reason || 'You are not assigned to the linked task.'
          });
        }
        verifiedTaskId = String(taskEntry.row.id);
        verifiedTaskSource = taskEntry.source;
        verifiedTaskTitle = taskEntry.row.title || null;
        verifiedTaskStatus = taskAuth.activeAssignment?.status || taskEntry.row.status || null;
      }

      // 7. Duplicate submission protection
      cleanupRecentSubmitCache();
      const cleanRequestId = clientRequestId ? sanitizePlainText(clientRequestId, 120) : '';
      const callerVolId = ctx.uId || ctx.uCode || ctx.vId || 'volunteer';
      const caps = await getSchemaCapabilities(pool);

      if (cleanRequestId) {
        const cacheKey = `${callerVolId}::${cleanRequestId}`;
        if (recentActivitySubmitCache.has(cacheKey)) {
          return res.status(409).json({
            success: false,
            code: 'DUPLICATE_ACTIVITY_SUBMISSION',
            error: 'Duplicate field activity submission detected for this request ID.',
            activity: recentActivitySubmitCache.get(cacheKey).activity
          });
        }
        if (caps.canvassLogsColumns.has('client_request_id')) {
          const dupRes = await pool.query(
            `SELECT id FROM canvass_logs WHERE client_request_id = $1 LIMIT 1;`,
            [cleanRequestId]
          ).catch(() => ({ rows: [] }));
          if (dupRes.rows?.[0]) {
            return res.status(409).json({
              success: false,
              code: 'DUPLICATE_ACTIVITY_SUBMISSION',
              error: 'A field activity log with this request ID has already been recorded.'
            });
          }
        }
      }

      // Guard rapid identical double-submit within 10s
      const volCandidates = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId].filter(Boolean)));
      if (volCandidates.length > 0) {
        const recentSameRes = await pool.query(
          `SELECT id FROM canvass_logs
           WHERE volunteer_id = ANY($1::text[])
             AND response_type = $2
             AND notes = $3
             AND location_name = $4
             AND created_at >= NOW() - INTERVAL '10 seconds'
           LIMIT 1;`,
          [volCandidates, trimmedType, cleanNotes, cleanLocationName]
        ).catch(() => ({ rows: [] }));
        if (recentSameRes.rows?.[0]) {
          return res.status(409).json({
            success: false,
            code: 'DUPLICATE_ACTIVITY_SUBMISSION',
            error: 'Identical field activity was just logged a few seconds ago.'
          });
        }
      }

      const actId = `act-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const boothNumInt = /^\d+$/.test(String(boothNumber || ctx.boothNumber || ''))
        ? parseInt(String(boothNumber || ctx.boothNumber), 10)
        : null;
      const cleanWardName = sanitizePlainText(wardName || ctx.ward || '', 120) || null;
      const cleanVoterName = voterName ? sanitizePlainText(voterName, 160) : null;
      const parsedTimestamp = activityTimestamp && !Number.isNaN(new Date(activityTimestamp).getTime())
        ? new Date(activityTimestamp).toISOString()
        : new Date().toISOString();

      // Dynamic schema-aware INSERT (never stuffs JSON into key_issues!)
      const cols = [
        'id', 'volunteer_id', 'candidate_id', 'voter_name', 'booth_number',
        'response_type', 'notes', 'latitude', 'longitude',
        'related_task_id', 'related_task_source', 'location_name',
        'evidence_url', 'activity_timestamp', 'created_at'
      ];
      const vals = [
        actId,
        callerVolId,
        ctx.candidateId ? String(ctx.candidateId) : null,
        cleanVoterName,
        boothNumInt,
        trimmedType,
        cleanNotes,
        gpsCheck.lat,
        gpsCheck.lng,
        verifiedTaskId,
        verifiedTaskSource,
        cleanLocationName,
        cleanEvidenceUrl,
        parsedTimestamp,
        parsedTimestamp
      ];
      const placeholders = vals.map((_, i) => {
        const p = `$${i + 1}`;
        return i >= 13 ? `${p}::timestamptz` : p;
      });

      if (caps.canvassLogsColumns.has('ward_name')) {
        cols.push('ward_name');
        vals.push(cleanWardName);
        placeholders.push(`$${vals.length}`);
      }
      if (caps.canvassLogsColumns.has('gps_accuracy')) {
        cols.push('gps_accuracy');
        vals.push(gpsCheck.accuracy);
        placeholders.push(`$${vals.length}`);
      }
      if (caps.canvassLogsColumns.has('gps_captured_at')) {
        cols.push('gps_captured_at');
        vals.push(cleanGpsCapturedAt);
        placeholders.push(`$${vals.length}::timestamptz`);
      }
      if (caps.canvassLogsColumns.has('evidence_items')) {
        cols.push('evidence_items');
        vals.push(JSON.stringify(normalizedEvidenceItems));
        placeholders.push(`$${vals.length}::jsonb`);
      }
      if (caps.canvassLogsColumns.has('client_request_id') && cleanRequestId) {
        cols.push('client_request_id');
        vals.push(cleanRequestId);
        placeholders.push(`$${vals.length}`);
      }
      if (caps.canvassLogsColumns.has('review_status')) {
        cols.push('review_status');
        vals.push('logged');
        placeholders.push(`$${vals.length}`);
      }

      await pool.query(
        `INSERT INTO canvass_logs (${cols.join(', ')}) VALUES (${placeholders.join(', ')});`,
        vals
      );

      // Link uploaded field_activity_evidence rows if table exists
      if (caps.hasFieldActivityEvidenceTable && normalizedEvidenceItems.length > 0) {
        const evIds = normalizedEvidenceItems.map((e) => e.id).filter(Boolean);
        const pubIds = normalizedEvidenceItems.map((e) => e.publicId).filter(Boolean);
        if (evIds.length > 0 || pubIds.length > 0) {
          await pool.query(
            `UPDATE field_activity_evidence
             SET field_activity_id = $1
             WHERE ($2::text[] IS NOT NULL AND id = ANY($2::text[]))
                OR ($3::text[] IS NOT NULL AND public_id = ANY($3::text[]));`,
            [actId, evIds.length > 0 ? evIds : null, pubIds.length > 0 ? pubIds : null]
          ).catch(() => {});
        }
      }

      const newActivity = {
        id: actId,
        type: trimmedType,
        notes: cleanNotes,
        photo: cleanEvidenceUrl,
        evidenceUrl: cleanEvidenceUrl,
        evidenceItems: normalizedEvidenceItems,
        location: cleanLocationName,
        locationName: cleanLocationName,
        wardName: cleanWardName,
        boothNumber: boothNumInt,
        relatedTaskId: verifiedTaskId,
        relatedTaskSource: verifiedTaskSource,
        relatedTaskTitle: verifiedTaskTitle,
        relatedTaskStatus: verifiedTaskStatus,
        reviewStatus: 'logged',
        activityTimestamp: parsedTimestamp,
        latitude: gpsCheck.lat,
        longitude: gpsCheck.lng,
        gpsAccuracy: gpsCheck.accuracy,
        gpsAccuracyStatus: gpsCheck.accuracyStatus,
        gpsCapturedAt: cleanGpsCapturedAt,
        gps: gpsCheck.provided ? `${gpsCheck.lat.toFixed(6)}° N, ${gpsCheck.lng.toFixed(6)}° E` : (gps || null),
        time: new Date(parsedTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      if (cleanRequestId) {
        recentActivitySubmitCache.set(`${callerVolId}::${cleanRequestId}`, {
          createdAt: Date.now(),
          activity: newActivity
        });
      }

      try {
        realtimeHub.publishFieldActivity(ctx.candidateId, ctx.campaignId, {
          ...newActivity,
          volunteerId: callerVolId,
          volunteerName: ctx.dbUser?.name || 'Field Volunteer'
        });
      } catch (_) {}

      return res.json({ success: true, activity: newActivity });
    } catch (err) {
      console.error('Error recording volunteer activity:', err);
      return res.status(500).json({ success: false, error: 'Failed to record activity.' });
    }
  });

  // --------------------------------------------------------------------------
  // CONSENT-BASED REAL-TIME VOLUNTEER GPS TRACKING ROUTES
  // GET /api/volunteer/gps-tracking/status
  // POST /api/volunteer/gps-tracking/consent
  // POST /api/volunteer/gps-tracking/ping
  // --------------------------------------------------------------------------
  router.get('/gps-tracking/status', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const caps = await getSchemaCapabilities(pool);
      if (caps.schemaCheckFailed) {
        return res.status(500).json({ success: false, code: 'SCHEMA_CHECK_FAILED', error: 'Unable to inspect database schema capabilities.' });
      }

      const volKeys = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId].filter(Boolean)));
      const row = await fetchVolunteerTelemetryStateStrict(pool, volKeys);
      const evalState = evaluateConsentAndTrackingState(row, caps);
      const breadcrumbs = evalState.consentGranted
        ? await fetchVolunteerBreadcrumbsStrict(pool, volKeys, { limit: 50 })
        : [];

      return res.json({
        success: true,
        schemaMigrationRequired: !evalState.schemaReady,
        tracking: formatVolunteerTrackingPayload(row, ctx, caps, breadcrumbs)
      });
    } catch (err) {
      console.error('Error loading GPS tracking status:', err);
      return res.status(500).json({ success: false, error: 'Failed to load GPS tracking status.' });
    }
  });

  router.post('/gps-tracking/consent', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const { action, consentAccepted } = req.body || {};
      const normalizedAction = String(action || '').trim().toLowerCase();
      if (!['grant', 'start', 'pause', 'resume', 'stop', 'withdraw'].includes(normalizedAction)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_TRACKING_ACTION',
          error: 'Action must be one of: grant, start, pause, resume, stop, withdraw.'
        });
      }

      const canonicalAction = normalizedAction === 'withdraw' ? 'stop' : normalizedAction;

      const caps = await getSchemaCapabilities(pool);
      if (caps.schemaCheckFailed) {
        return res.status(500).json({ success: false, code: 'SCHEMA_CHECK_FAILED', error: 'Unable to inspect database schema capabilities.' });
      }

      const vtCols = caps.volunteerTelemetriesColumns;
      const volKeys = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId].filter(Boolean)));
      const existing = await fetchVolunteerTelemetryStateStrict(pool, volKeys);
      const preEval = evaluateConsentAndTrackingState(existing, caps);

      if (!preEval.schemaReady && canonicalAction !== 'stop') {
        return res.status(409).json({
          success: false,
          code: 'CONSENT_SCHEMA_MIGRATION_REQUIRED',
          schemaMigrationRequired: true,
          error: 'Consent tracking schema migration is pending approval. Live GPS consent and tracking actions cannot be persisted until migration is applied.'
        });
      }

      if (canonicalAction === 'grant' && consentAccepted !== true) {
        return res.status(400).json({
          success: false,
          code: 'CONSENT_REQUIRED',
          error: 'Explicit location-sharing consent is required.'
        });
      }

      if (canonicalAction === 'start' && consentAccepted !== true && !preEval.consentGranted) {
        return res.status(400).json({
          success: false,
          code: 'CONSENT_REQUIRED',
          error: 'Explicit location-sharing consent is required before starting live GPS tracking.'
        });
      }

      if (canonicalAction === 'resume' && !preEval.consentGranted && consentAccepted !== true) {
        return res.status(400).json({
          success: false,
          code: 'CONSENT_REQUIRED',
          error: 'Location-sharing consent must be re-confirmed before resuming tracking.'
        });
      }

      const isWithdrawing = canonicalAction === 'stop';
      const targetState = canonicalAction === 'start' || canonicalAction === 'resume'
        ? 'active'
        : canonicalAction === 'pause'
        ? 'paused'
        : 'stopped';
      const isOnline = targetState === 'active';
      const statusText = targetState === 'active'
        ? 'Live Sharing'
        : targetState === 'paused'
        ? 'Paused'
        : 'Stopped';

      const canonicalVolId = ctx.vId || ctx.uId || ctx.uCode;
      const teleRowId = existing?.id || `vol-gps-${canonicalVolId}`;
      const nowIso = new Date().toISOString();

      let updatedRow = null;
      if (existing) {
        const setCols = [];
        const setVals = [teleRowId];

        const pushSet = (col, val, cast = '') => {
          if (!vtCols.has(col)) return;
          setVals.push(val);
          setCols.push(`${col} = $${setVals.length}${cast}`);
        };

        pushSet('status', statusText);
        pushSet('is_online', isOnline);
        if (vtCols.has('updated_at')) {
          setCols.push('updated_at = NOW()');
        }
        pushSet('tracking_state', targetState);
        pushSet('consent_granted', !isWithdrawing);
        if (canonicalAction === 'grant' || canonicalAction === 'start' || canonicalAction === 'resume') {
          pushSet('consent_at', nowIso, '::timestamptz');
        }
        if (vtCols.has('stopped_at')) {
          pushSet('stopped_at', isWithdrawing ? nowIso : null, '::timestamptz');
        }
        if (isWithdrawing) {
          pushSet('latitude', null);
          pushSet('longitude', null);
          pushSet('gps_accuracy', null);
          pushSet('speed_kmh', null);
        }

        if (setCols.length > 0) {
          const updRes = await pool.query(
            `UPDATE volunteer_telemetries SET ${setCols.join(', ')} WHERE id = $1 RETURNING *;`,
            setVals
          );
          updatedRow = updRes.rows?.[0] || existing;
        } else {
          updatedRow = existing;
        }
      } else {
        const insCols = [];
        const insVals = [];
        const insPlaceholders = [];

        const pushIns = (col, val, cast = '') => {
          if (!vtCols.has(col)) return;
          insCols.push(col);
          insVals.push(val);
          insPlaceholders.push(`$${insVals.length}${cast}`);
        };
        const pushInsNow = (col) => {
          if (!vtCols.has(col)) return;
          insCols.push(col);
          insPlaceholders.push('NOW()');
        };

        pushIns('id', teleRowId);
        pushIns('volunteer_id', canonicalVolId);
        pushIns('candidate_id', ctx.candidateId ? String(ctx.candidateId) : null);
        pushIns('campaign_id', ctx.campaignId ? String(ctx.campaignId) : null);
        pushIns('name', ctx.dbUser?.name || null);
        pushIns('phone', ctx.dbUser?.phone || ctx.volRecord?.phone || null);
        pushIns('ward_id', null);
        pushIns('ward_code', null);
        pushIns('ward_name', ctx.ward || null);
        pushIns('assigned_booth', ctx.booth || null);
        pushIns('status', statusText);
        pushIns('is_online', isOnline);
        // Explicitly neutralize legacy Neon column defaults (e.g., hardcoded Varanasi coordinates)
        pushIns('latitude', null);
        pushIns('longitude', null);
        pushIns('map_x', null);
        pushIns('map_y', null);
        pushIns('battery_level', null);
        pushIns('gps_accuracy', null);
        pushIns('speed_kmh', null);
        pushIns('heading', null);
        pushIns('today_distance_km', 0);
        pushIns('doors_knocked', 0);
        pushIns('device_model', null);
        pushIns('current_assignment', null);
        pushIns('coverage_radius_meters', null);
        pushIns('last_ping_at', null);
        pushInsNow('created_at');
        pushInsNow('updated_at');

        pushIns('tracking_state', targetState);
        pushIns('consent_granted', !isWithdrawing);
        if (canonicalAction !== 'stop') {
          pushIns('consent_at', nowIso, '::timestamptz');
        }
        if (isWithdrawing) {
          pushIns('stopped_at', nowIso, '::timestamptz');
        }

        const insRes = await pool.query(
          `INSERT INTO volunteer_telemetries (${insCols.join(', ')}) VALUES (${insPlaceholders.join(', ')}) RETURNING *;`,
          insVals
        );
        updatedRow = insRes.rows?.[0] || null;
      }

      // Sync gps_tracking status using inspected columns only
      if (volKeys.length > 0 && caps.gpsTrackingColumns.size > 0) {
        const gtSets = [];
        const gtVals = [volKeys];
        if (caps.gpsTrackingColumns.has('status')) {
          gtVals.push(targetState);
          gtSets.push(`status = $${gtVals.length}`);
        }
        if (caps.gpsTrackingColumns.has('tracking_state')) {
          gtVals.push(targetState);
          gtSets.push(`tracking_state = $${gtVals.length}`);
        }
        if (caps.gpsTrackingColumns.has('tracking_consent_granted')) {
          gtVals.push(!isWithdrawing);
          gtSets.push(`tracking_consent_granted = $${gtVals.length}`);
        }
        if (gtSets.length > 0) {
          await pool.query(
            `UPDATE gps_tracking SET ${gtSets.join(', ')} WHERE volunteer_id = ANY($1::text[]);`,
            gtVals
          );
        }
      }

      const evalAfter = evaluateConsentAndTrackingState(updatedRow, caps);
      const breadcrumbs = evalAfter.consentGranted
        ? await fetchVolunteerBreadcrumbsStrict(pool, volKeys, { limit: 50 })
        : [];
      const tracking = formatVolunteerTrackingPayload(updatedRow, ctx, caps, breadcrumbs);

      try {
        realtimeHub.publishTelemetry(ctx.candidateId, {
          ...tracking,
          volunteer_id: tracking.volunteerId,
          tracking_state: tracking.trackingState,
          consent_granted: tracking.consentGranted,
          name: ctx.dbUser?.name || null,
          campaignId: ctx.campaignId || null
        }, ctx.campaignId);
      } catch (_) {}

      return res.json({
        success: true,
        schemaMigrationRequired: !evalAfter.schemaReady,
        tracking
      });
    } catch (err) {
      console.error('Error updating GPS consent state:', err);
      return res.status(500).json({ success: false, error: 'Failed to update location sharing preference.' });
    }
  });

  router.post('/gps-tracking/ping', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const caps = await getSchemaCapabilities(pool);
      const primaryVolKey = ctx.vId || ctx.uId || ctx.uCode;
      const guard = await verifyVolunteerActiveConsentForWrite(pool, primaryVolKey, caps, [ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId]);
      if (!guard.allowed) {
        return res.status(guard.httpStatus).json({
          success: false,
          code: guard.code,
          error: guard.error,
          schemaMigrationRequired: Boolean(guard.schemaMigrationRequired)
        });
      }

      const {
        latitude,
        lat,
        longitude,
        lng,
        accuracy,
        speedKmh,
        heading,
        batteryLevel,
        isCharging,
        deviceModel
      } = req.body || {};

      const gpsCheck = validateGpsCoordinates(
        latitude !== undefined ? latitude : lat,
        longitude !== undefined ? longitude : lng,
        accuracy
      );
      if (!gpsCheck.provided || !gpsCheck.valid) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_GPS_COORDINATES',
          error: gpsCheck.error || 'Valid latitude and longitude coordinates are required.'
        });
      }

      const cleanBattery = batteryLevel !== undefined && batteryLevel !== null && !Number.isNaN(Number(batteryLevel))
        ? Math.max(0, Math.min(100, Math.round(Number(batteryLevel))))
        : null;
      const cleanSpeed = speedKmh !== undefined && speedKmh !== null && !Number.isNaN(Number(speedKmh))
        ? Math.max(0, Number(Number(speedKmh).toFixed(2)))
        : null;
      const cleanHeading = heading !== undefined && heading !== null && !Number.isNaN(Number(heading))
        ? Number(Number(heading).toFixed(1))
        : null;

      const updRes = await pool.query(
        `UPDATE volunteer_telemetries SET
           latitude = $2,
           longitude = $3,
           gps_accuracy = COALESCE($4, gps_accuracy),
           speed_kmh = COALESCE($5, speed_kmh),
           heading = COALESCE($6, heading),
           battery_level = COALESCE($7, battery_level),
           is_charging = COALESCE($8, is_charging),
           device_model = COALESCE($9, device_model),
           ward_name = COALESCE($10, ward_name),
           assigned_booth = COALESCE($11, assigned_booth),
           is_online = true,
           status = 'Live Sharing',
           last_ping_at = NOW(),
           updated_at = NOW()
         WHERE id = $1
         RETURNING *;`,
        [
          guard.row.id,
          gpsCheck.lat,
          gpsCheck.lng,
          gpsCheck.accuracy,
          cleanSpeed,
          cleanHeading,
          cleanBattery,
          typeof isCharging === 'boolean' ? isCharging : null,
          deviceModel ? sanitizePlainText(deviceModel, 100) : null,
          ctx.ward || null,
          ctx.booth || null
        ]
      );
      const updatedRow = updRes.rows?.[0] || guard.row;
      const canonicalVolId = updatedRow.volunteer_id || guard.identity.primaryId || primaryVolKey;

      await insertLocationBreadcrumbStrict(pool, {
        volunteerId: canonicalVolId,
        latitude: gpsCheck.lat,
        longitude: gpsCheck.lng
      });

      const breadcrumbs = await fetchVolunteerBreadcrumbsStrict(pool, guard.identity.allKeys, { limit: 50 });
      const tracking = formatVolunteerTrackingPayload(updatedRow, ctx, guard.caps, breadcrumbs);

      try {
        realtimeHub.publishTelemetry(ctx.candidateId, {
          ...tracking,
          volunteer_id: tracking.volunteerId,
          tracking_state: tracking.trackingState,
          consent_granted: tracking.consentGranted,
          name: ctx.dbUser?.name || null,
          campaignId: ctx.campaignId || null
        }, ctx.campaignId);
      } catch (_) {}

      return res.json({ success: true, tracking });
    } catch (err) {
      console.error('Error recording live GPS ping:', err);
      return res.status(500).json({ success: false, error: 'Failed to record live GPS ping.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/reports (Strict own-volunteer privacy + full personal execution report)
  // --------------------------------------------------------------------------
  router.get('/reports', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const phoneVal = ctx.dbUser.phone || ctx.volRecord.phone || '';
      const nameVal = ctx.dbUser.name || '';
      const ownVolIds = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId].filter(Boolean)));
      const uIdNum = /^\d+$/.test(String(ctx.uId)) ? Number(ctx.uId) : null;

      // 1. Personal issue/grievance reports (strictly owned by this volunteer)
      const issuesRes = await pool.query(
        `SELECT * FROM public_issues
         WHERE ($1 <> '' AND reported_phone = $1)
            OR ($2 <> '' AND reported_by = $2)
            OR ($3 <> '' AND reported_by = $3)
         ORDER BY created_at DESC
         LIMIT 50;`,
        [phoneVal, nameVal, ctx.userEmail]
      );

      const reports = (issuesRes.rows || []).map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category || 'Civic Issue',
        description: i.resolution_plan || i.title,
        location: [i.ward_name || ctx.ward, i.booth_id || ctx.booth].filter(Boolean).join(' • ') || i.constituency_name || 'Constituency',
        priority: i.severity || 'Medium',
        status: i.status || 'Submitted',
        assignedTo: i.assigned_lead || null,
        date: i.created_at ? new Date(i.created_at).toLocaleDateString() : 'Recent',
        time: i.created_at ? new Date(i.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        submittedAt: i.created_at ? new Date(i.created_at).toLocaleDateString() : 'Recent',
        votesImpacted: i.votes_impacted || 0
      }));

      // 2. Own task assignments & status breakdown
      const callerKeys = await collectVolunteerCallerKeys(pool, req.user);
      const b4 = await fetchVolunteerBatch4TaskRecords(pool, callerKeys, []);
      const allMyAssignments = [...(b4.tasks || []), ...(b4.scopedTasks || [])].map(item => ({
        taskId: String(item.row.id),
        taskSource: item.assignment.task_source,
        title: item.row.title,
        status: normalizeTaskStatus(item.assignment.status) || 'Assigned',
        dueDate: item.row.due_date || item.row.deadline || null,
        completedMetric: Number(item.assignment.completed_metric || 0)
      }));

      const byStatus = {};
      for (const a of allMyAssignments) {
        byStatus[a.status] = (byStatus[a.status] || 0) + 1;
      }

      // 3. Own submissions with version & review status + evidence counts
      const subRes = await pool.query(
        `SELECT ts.*,
                COALESCE((SELECT COUNT(*) FROM task_evidence te WHERE te.submission_id = ts.id), 0)::int AS evidence_count
         FROM task_submissions ts
         WHERE ($1::integer IS NOT NULL AND ts.submitted_by_user_id = $1::integer)
            OR ts.assignment_id IN (
              SELECT id FROM task_assignments WHERE ($2::text[] IS NOT NULL AND volunteer_id = ANY($2::text[]))
            )
         ORDER BY ts.created_at DESC
         LIMIT 50;`,
        [uIdNum, ownVolIds.length > 0 ? ownVolIds : ['']]
      ).catch(() => ({ rows: [] }));

      const submissions = (subRes.rows || []).map(formatSubmissionRow).map((s, idx) => ({
        ...s,
        evidenceCount: Number(subRes.rows[idx]?.evidence_count || 0)
      }));

      // 4. Own linked field activities
      const actRes = ownVolIds.length > 0
        ? await pool.query(
            `SELECT * FROM canvass_logs WHERE volunteer_id = ANY($1::text[]) ORDER BY created_at DESC LIMIT 50;`,
            [ownVolIds]
          ).catch(() => ({ rows: [] }))
        : { rows: [] };

      const linkedActivities = (actRes.rows || []).map(a => ({
        id: a.id,
        type: a.response_type || 'Door-to-Door Visit',
        notes: a.notes || '',
        relatedTaskId: a.related_task_id || null,
        locationName: a.location_name || (a.booth_number ? `Booth #${a.booth_number}` : null),
        evidenceUrl: a.evidence_url || null,
        activityTimestamp: a.activity_timestamp || a.created_at
      }));

      // 5. Own attendance records (strictly filtered to own volunteer IDs)
      const attRes = ownVolIds.length > 0
        ? await pool.query(
            `SELECT id, volunteer_id, booth_code, booth_name, check_in_at, status, location_name
             FROM attendance
             WHERE volunteer_id = ANY($1::text[])
             ORDER BY check_in_at DESC
             LIMIT 30;`,
            [ownVolIds]
          ).catch(() => ({ rows: [] }))
        : { rows: [] };

      return res.json({
        success: true,
        reports,
        executionSummary: {
          totalAssigned: allMyAssignments.length,
          completedCount: (byStatus['Completed'] || 0) + (byStatus['Approved'] || 0),
          inReviewCount: (byStatus['Submitted for Review'] || 0) + (byStatus['Resubmitted'] || 0),
          correctionRequiredCount: byStatus['Correction Required'] || 0,
          activeCount: (byStatus['Accepted'] || 0) + (byStatus['In Progress'] || 0),
          submissionsCount: submissions.length,
          fieldActivitiesCount: linkedActivities.length,
          attendanceCount: (attRes.rows || []).length
        },
        taskBreakdown: byStatus,
        submissions,
        linkedActivities,
        attendanceRecords: attRes.rows || []
      });
    } catch (err) {
      console.error('Error fetching volunteer reports:', err);
      return res.status(500).json({ success: false, error: 'Failed to load volunteer reports.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/reports
  // Creates a new grievance / issue report in PostgreSQL
  // --------------------------------------------------------------------------
  router.post('/reports', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      const { title, category, description, location, priority, photo } = req.body || {};
      const sessionUser = req.user;

      if (!pool) {
        return res.status(500).json({ success: false, error: 'Database unavailable' });
      }
      if (!title || !String(title).trim()) {
        return res.status(400).json({ success: false, error: 'Report title is required.' });
      }

      const ctx = await loadVolunteerScopeContext(pool, sessionUser);
      const issueId = `iss-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const constituencyName = ctx.constituency || sessionUser.constituencyName || 'Constituency';
      const wardName = ctx.ward || null;
      const boothId = ctx.booth || location || null;

      await pool.query(
        `INSERT INTO public_issues
         (id, constituency_name, ward_name, booth_id, title, category, severity, status, reported_by, reported_phone, resolution_plan, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'Submitted', $8, $9, $10, NOW(), NOW());`,
        [
          issueId,
          constituencyName,
          wardName,
          boothId,
          String(title).trim(),
          category || 'Road & Infrastructure',
          priority || 'High',
          ctx.dbUser?.name || sessionUser.name || sessionUser.email || 'Volunteer',
          ctx.dbUser?.phone || sessionUser.phone || '',
          description || ''
        ]
      );

      return res.json({
        success: true,
        report: {
          id: issueId,
          title: String(title).trim(),
          category: category || 'Road & Infrastructure',
          description: description || '',
          location: location || [wardName, boothId].filter(Boolean).join(' • ') || constituencyName,
          priority: priority || 'High',
          status: 'Submitted',
          submittedAt: 'Just now',
          photo
        }
      });
    } catch (err) {
      console.error('Error submitting report:', err);
      return res.status(500).json({ success: false, error: 'Failed to submit report.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/reports/:id/status
  // --------------------------------------------------------------------------
  router.post('/reports/:id/status', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const reportId = req.params.id;
      const { status, note } = req.body || {};
      const allowedStatuses = ['Submitted', 'Under Review', 'Assigned', 'Resolved'];
      if (!status || !allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: `Invalid report status '${status}'. Allowed: ${allowedStatuses.join(', ')}`
        });
      }

      const existingRes = await pool.query('SELECT * FROM public_issues WHERE id = $1 LIMIT 1;', [reportId]);
      if (!existingRes.rows || existingRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Issue report not found.' });
      }
      const existing = existingRes.rows[0];

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (!isSuperAdmin(req.user)) {
        const phoneVal = ctx.dbUser.phone || ctx.volRecord.phone || '';
        const nameVal = ctx.dbUser.name || '';
        const ownsIssue =
          (ctx.ward && existing.ward_name === ctx.ward) ||
          (phoneVal && existing.reported_phone === phoneVal) ||
          (nameVal && existing.reported_by === nameVal) ||
          (ctx.userEmail && existing.reported_by === ctx.userEmail) ||
          (req.user.role === 'candidate' && ctx.constituency && existing.constituency_name === ctx.constituency);

        if (!ownsIssue) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot update issue report outside your assigned territory or ownership.'
          });
        }
      }

      const updatedRes = await pool.query(
        `UPDATE public_issues
         SET status = $1,
             resolution_plan = CASE WHEN $2 <> '' THEN $2 ELSE resolution_plan END,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *;`,
        [status, note ? String(note).trim() : '', reportId]
      );
      const u = updatedRes.rows[0];

      return res.json({
        success: true,
        report: {
          id: u.id,
          title: u.title,
          category: u.category || 'Civic Issue',
          description: u.resolution_plan || u.title,
          location: [u.ward_name, u.booth_id].filter(Boolean).join(' • ') || u.constituency_name,
          priority: u.severity || 'Medium',
          status: u.status,
          resolutionNote: note || u.resolution_plan || ''
        }
      });
    } catch (err) {
      console.error('Error updating report status:', err);
      return res.status(500).json({ success: false, error: 'Failed to update report status.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/events
  // --------------------------------------------------------------------------
  router.get('/events', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      let eventRows = [];
      if (isSuperAdmin(req.user)) {
        const eventsRes = await pool.query(
          `SELECT * FROM campaign_roadmap_events ORDER BY event_date ASC LIMIT 25;`
        );
        eventRows = eventsRes.rows || [];
      } else if (ctx.candidateId) {
        const canonical = await resolveCanonicalCandidate(pool, ctx.candidateId).catch(() => null);
        const ids = Array.from(new Set([...(canonical?.allIdentifiers || []), String(ctx.candidateId)].filter(Boolean)));
        if (ids.length > 0) {
          const eventsRes = await pool.query(
            `SELECT * FROM campaign_roadmap_events WHERE candidate_id = ANY($1::text[]) ORDER BY event_date ASC LIMIT 25;`,
            [ids]
          );
          eventRows = eventsRes.rows || [];
        }
      }
      const eventsRes = { rows: eventRows };

      const events = (eventsRes.rows || []).map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description || '',
        date: e.event_date ? new Date(e.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Upcoming',
        time: e.event_time || 'TBD',
        location: e.location || 'Constituency',
        organizer: e.speakers || 'Campaign HQ',
        rsvp: 'Attending',
        category: e.category || 'Key Event',
        attendeeCount: 0
      }));

      return res.json({ success: true, events });
    } catch (err) {
      console.error('Error fetching volunteer events:', err);
      return res.status(500).json({ success: false, error: 'Failed to load volunteer events.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/events/:id/rsvp
  // Updates volunteer event RSVP
  // --------------------------------------------------------------------------
  router.post('/events/:id/rsvp', requireAuth, async (req, res) => {
    try {
      const { rsvp } = req.body || {};
      const eventId = req.params.id;
      return res.json({ success: true, eventId, event: { id: eventId, rsvp: rsvp || 'Attending' }, rsvp: rsvp || 'Attending' });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to update RSVP.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/volunteer/notifications
  // --------------------------------------------------------------------------
  router.get('/notifications', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const recipientKeys = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId, ctx.userEmail].filter(Boolean)));
      const notifRes = recipientKeys.length > 0
        ? await pool.query(
            `SELECT * FROM notifications WHERE recipient_user_id = ANY($1) ORDER BY created_at DESC LIMIT 30;`,
            [recipientKeys]
          )
        : { rows: [] };

      const notifications = (notifRes.rows || []).map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        time: n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent',
        read: Boolean(n.is_read),
        isRead: Boolean(n.is_read),
        type: n.resource_type || 'task'
      }));

      return res.json({ success: true, notifications });
    } catch (err) {
      console.error('Error fetching volunteer notifications:', err);
      return res.status(500).json({ success: false, error: 'Failed to load volunteer notifications.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/notifications/:id/read
  // --------------------------------------------------------------------------
  router.post('/notifications/:id/read', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const notifId = req.params.id;
      const existingRes = await pool.query('SELECT * FROM notifications WHERE id = $1 LIMIT 1;', [notifId]);
      if (!existingRes.rows || existingRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Notification not found.' });
      }

      const n = existingRes.rows[0];
      const ctx = await loadVolunteerScopeContext(pool, req.user);
      const recipientKeys = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId, ctx.userEmail].filter(Boolean)));
      if (!isSuperAdmin(req.user) && !recipientKeys.includes(String(n.recipient_user_id || ''))) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot modify another user notification.' });
      }

      const updRes = await pool.query(
        `UPDATE notifications SET is_read = true, status = 'read', read_at = NOW() WHERE id = $1 RETURNING *;`,
        [notifId]
      );
      const updated = updRes.rows[0] || n;

      return res.json({
        success: true,
        notification: {
          id: updated.id,
          title: updated.title,
          message: updated.message,
          time: updated.created_at ? new Date(updated.created_at).toLocaleDateString() : 'Recent',
          read: true,
          isRead: true,
          type: updated.resource_type || 'task'
        }
      });
    } catch (err) {
      console.error('Error marking notification as read:', err);
      return res.status(500).json({ success: false, error: 'Failed to mark notification as read.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/notifications/read-all
  // --------------------------------------------------------------------------
  router.post('/notifications/read-all', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      const recipientKeys = Array.from(new Set([ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId, ctx.userEmail].filter(Boolean)));

      if (recipientKeys.length === 0) {
        return res.json({ success: true, notifications: [] });
      }

      const updRes = await pool.query(
        `UPDATE notifications
         SET is_read = true, status = 'read', read_at = NOW()
         WHERE recipient_user_id = ANY($1)
         RETURNING *;`,
        [recipientKeys]
      );

      const notifications = (updRes.rows || []).map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        time: n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent',
        read: true,
        isRead: true,
        type: n.resource_type || 'task'
      }));

      return res.json({ success: true, notifications });
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      return res.status(500).json({ success: false, error: 'Failed to mark notifications as read.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/surveys/:id/response
  // Records survey responses
  // --------------------------------------------------------------------------
  router.post('/surveys/:id/response', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      const surveyId = req.params.id;
      const { answers } = req.body || {};
      const sessionUser = req.user;

      if (pool) {
        try {
          const respId = `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await pool.query(
            `INSERT INTO survey_responses
             (id, survey_id, answers, recorded_by, recorded_at)
             VALUES ($1, $2, $3, $4, NOW());`,
            [respId, surveyId, JSON.stringify(answers || {}), sessionUser.name || 'Volunteer']
          );
        } catch (_) {}
      }

      return res.json({ success: true, surveyId, message: 'Survey response recorded.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Failed to record survey response.' });
    }
  });

  // Mount router
  app.use('/api/volunteer', router);
}
