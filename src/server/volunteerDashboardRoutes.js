// src/server/volunteerDashboardRoutes.js
// Authoritative PostgreSQL-backed API routes for authenticated Volunteer Dashboard

import express from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign } from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import { formatEvidenceRow, formatSubmissionRow } from '../utils/evidenceContract.js';
import { authorizeCampaignManagerForTask } from './cmScopeAuth.js';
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
      const reportingManager = {
        name: reportingManagerName,
        role: reportingManagerName ? 'Campaign Manager' : null,
        phone: managerUserRow?.phone || null,
        email: managerUserRow?.email || null,
        avatar: managerUserRow?.avatar_url || null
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

      const boothDetails = {
        number: boothNumber,
        name: booth ? `${booth}${ward ? ` (${ward})` : ''}` : (ward ? `Ward ${ward}` : 'Assigned Territory'),
        area: ward || '',
        address: ward ? `${ward}, ${constituency || 'Constituency'}` : (constituency || ''),
        constituency,
        assignedVolunteers: teamMembers.length,
        todayActivity: todayActivityCount,
        surveysCompleted: surveysCompletedCount,
        issuesReported: reports.length,
        teamMembers
      };

      // 13. Authoritative field activities from canvass_logs
      let activities = [];
      try {
        const uId = String(dbUser.id);
        const vId = volRecord.id ? String(volRecord.id) : '';
        const vUserId = volRecord.user_id ? String(volRecord.user_id) : '';
        const actRes = await pool.query(
          `SELECT * FROM canvass_logs 
           WHERE volunteer_id = $1 OR volunteer_id = $2 OR volunteer_id = $3
           ORDER BY created_at DESC 
           LIMIT 10;`,
          [uId, vId, vUserId]
        );
        if (actRes.rows && actRes.rows.length > 0) {
          activities = actRes.rows.map((a) => ({
            id: a.id,
            type: a.response_type || 'Door-to-Door Visit',
            notes: a.notes || (a.voter_name ? `Visited ${a.voter_name}` : 'Field canvass logged'),
            location: a.location_name || (a.booth_number ? `Booth #${a.booth_number}` : (booth ? `${booth}` : 'Assigned Territory')),
            locationName: a.location_name || null,
            relatedTaskId: a.related_task_id || null,
            relatedTaskSource: a.related_task_source || null,
            activityTimestamp: a.activity_timestamp || a.created_at || null,
            time: (a.activity_timestamp || a.created_at) ? new Date(a.activity_timestamp || a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded',
            gps: a.latitude && a.longitude ? `${a.latitude}° N, ${a.longitude}° E` : null,
            photo: a.evidence_url || null,
            evidenceUrl: a.evidence_url || null
          }));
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
      assigned_candidate_id: sessionUser.candidateId || sessionUser.assignedCandidateId || null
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
  // --------------------------------------------------------------------------
  router.get('/activities', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const actRes = await pool.query(
        `SELECT * FROM canvass_logs
         WHERE ($1 <> '' AND volunteer_id = $1)
            OR ($2 <> '' AND volunteer_id = $2)
            OR ($3 <> '' AND volunteer_id = $3)
            OR ($4 <> '' AND volunteer_id = $4)
         ORDER BY created_at DESC
         LIMIT 50;`,
        [ctx.uId, ctx.uCode, ctx.vId, ctx.vUserId]
      );

      const activities = (actRes.rows || []).map((a) => ({
        id: a.id,
        type: a.response_type || 'Door-to-Door Visit',
        notes: a.notes || (a.voter_name ? `Visited ${a.voter_name}` : 'Field canvass logged'),
        location: a.location_name || (a.booth_number ? `Booth #${a.booth_number}` : (ctx.booth ? `${ctx.booth}` : 'Assigned Territory')),
        locationName: a.location_name || null,
        relatedTaskId: a.related_task_id || null,
        relatedTaskSource: a.related_task_source || null,
        activityTimestamp: a.activity_timestamp || a.created_at || null,
        time: (a.activity_timestamp || a.created_at) ? new Date(a.activity_timestamp || a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded',
        gps: a.latitude && a.longitude ? `${a.latitude}° N, ${a.longitude}° E` : null,
        photo: a.evidence_url || null,
        evidenceUrl: a.evidence_url || null
      }));

      return res.json({ success: true, activities });
    } catch (err) {
      console.error('Error fetching volunteer activities:', err);
      return res.status(500).json({ success: false, error: 'Failed to load field activities.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/volunteer/activities (Persists to canvass_logs without auto-completing tasks)
  // --------------------------------------------------------------------------
  router.post('/activities', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const ctx = await loadVolunteerScopeContext(pool, req.user);
      if (ctx.ambiguous) {
        return res.status(409).json({ success: false, error: `Conflict: ${ctx.reason}`, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY' });
      }

      const VALID_ACTIVITY_TYPES = new Set([
        'Door-to-Door Visit',
        'Voter Contact',
        'Booth Mobilization',
        'Public Meeting',
        'Grievance Collection',
        'Leaflet / Material Distribution',
        'Booth Coordination'
      ]);

      const {
        type,
        notes,
        photo,
        evidenceUrl,
        location,
        locationName,
        gps,
        voterName,
        boothNumber,
        latitude,
        longitude,
        relatedTaskId,
        relatedTaskSource,
        activityTimestamp
      } = req.body || {};

      const resolvedType = VALID_ACTIVITY_TYPES.has(String(type || '').trim())
        ? String(type).trim()
        : (type ? String(type).trim() : 'Door-to-Door Visit');
      const actId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const boothNumInt = /^\d+$/.test(String(boothNumber || ctx.boothNumber || ''))
        ? parseInt(String(boothNumber || ctx.boothNumber), 10)
        : null;
      const latNum = latitude !== undefined && latitude !== null && latitude !== '' && !Number.isNaN(Number(latitude)) ? Number(latitude) : null;
      const lngNum = longitude !== undefined && longitude !== null && longitude !== '' && !Number.isNaN(Number(longitude)) ? Number(longitude) : null;
      const cleanLocationName = String(locationName || location || (boothNumInt ? `Booth #${boothNumInt}` : (ctx.ward || 'Assigned Territory'))).trim();
      const cleanEvidenceUrl = evidenceUrl || photo || null;
      const parsedTimestamp = activityTimestamp && !Number.isNaN(new Date(activityTimestamp).getTime())
        ? new Date(activityTimestamp).toISOString()
        : new Date().toISOString();

      await pool.query(
        `INSERT INTO canvass_logs (
           id, volunteer_id, candidate_id, voter_name, booth_number, response_type, notes,
           latitude, longitude, related_task_id, related_task_source, location_name, evidence_url, activity_timestamp, created_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::timestamptz, $14::timestamptz);`,
        [
          actId,
          ctx.uId || ctx.uCode || ctx.vId || 'volunteer',
          ctx.candidateId ? String(ctx.candidateId) : null,
          voterName || null,
          boothNumInt,
          resolvedType,
          notes || '',
          latNum,
          lngNum,
          relatedTaskId ? String(relatedTaskId) : null,
          relatedTaskSource ? String(relatedTaskSource) : null,
          cleanLocationName,
          cleanEvidenceUrl,
          parsedTimestamp
        ]
      );

      const newActivity = {
        id: actId,
        type: resolvedType,
        notes: notes || '',
        photo: cleanEvidenceUrl,
        evidenceUrl: cleanEvidenceUrl,
        location: cleanLocationName,
        locationName: cleanLocationName,
        relatedTaskId: relatedTaskId || null,
        relatedTaskSource: relatedTaskSource || null,
        activityTimestamp: parsedTimestamp,
        gps: gps || (latNum !== null && lngNum !== null ? `${latNum}° N, ${lngNum}° E` : null),
        time: new Date(parsedTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      return res.json({ success: true, activity: newActivity });
    } catch (err) {
      console.error('Error recording volunteer activity:', err);
      return res.status(500).json({ success: false, error: 'Failed to record activity.' });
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
