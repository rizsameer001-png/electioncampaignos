// src/server/taskAssignmentRoutes.js
// VOTERISE Batch 4: Multi-Volunteer Task Assignment & Reassignment REST API

import { requireAuth as defaultRequireAuth, isSuperAdmin, isOwnCandidate } from './authMiddleware.js';
import { findTaskRecord } from './taskEvidenceRoutes.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import { resolveStrictManagerContext, candidatesEquivalent, operationalScopeCoversTask } from './cmScopeAuth.js';
import {
  formatAssignmentRow,
  formatAssignmentHistoryRow,
  computeAssignmentSummary,
  collectVolunteerCallerKeys,
  findAssignmentStateForCaller,
  resolveEligibleVolunteers,
  authorizeSupervisorForTask,
  assignVolunteersToTask,
  reassignTaskVolunteer,
  cancelTaskAssignment,
  updateIndividualAssignmentStatus
} from './taskAssignmentService.js';
import { normalizeActorRole } from '../utils/canonicalTaskStatus.js';

function cleanStr(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

async function resolveTaskEntryOrRespond(pool, res, rawTaskId, rawTaskSource) {
  const taskEntry = await findTaskRecord(pool, rawTaskId, rawTaskSource);
  if (taskEntry?.invalidSource) {
    res.status(400).json({ success: false, code: 'INVALID_TASK_SOURCE', error: taskEntry.error });
    return null;
  }
  if (taskEntry?.ambiguous) {
    res.status(409).json({
      success: false,
      code: 'AMBIGUOUS_TASK_SOURCE',
      error: taskEntry.error,
      sources: taskEntry.sources
    });
    return null;
  }
  if (!taskEntry) {
    res.status(404).json({ success: false, code: 'TASK_NOT_FOUND', error: `Task '${rawTaskId}' not found.` });
    return null;
  }
  return taskEntry;
}

export function registerTaskAssignmentRoutes(app, { getDbPool, requireAuth = defaultRequireAuth } = {}) {
  const getPool = () => (typeof getDbPool === 'function' ? getDbPool() : getDbPool);

  // ---------------------------------------------------------------------------
  // GET /api/volunteers/eligible-for-task
  // Pre-creation eligible volunteer roster strictly scoped to actor's authority
  // ---------------------------------------------------------------------------
  app.get('/api/volunteers/eligible-for-task', requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && !['candidate', 'campaign_manager', 'admin'].includes(role)) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE',
          error: `Forbidden: Role '${role || 'unknown'}' cannot query assignable volunteer rosters.`
        });
      }

      const reqCand = cleanStr(req.query.candidateId || req.query.candidate_id);
      const reqCamp = cleanStr(req.query.campaignId || req.query.campaign_id);
      const reqScope = cleanStr(req.query.operationalScope || req.query.ward || req.query.zone);

      let effectiveCand = reqCand || cleanStr(user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : ''));

      if (!isSuper) {
        if (role === 'candidate' || role === 'admin') {
          const authCand = cleanStr(user.candidateId || user.assignedCandidateId || (role === 'candidate' ? user.userId : ''));
          if (!authCand) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_CANDIDATE_CONTEXT',
              error: 'Forbidden: Authenticated account lacks an authorized candidate scope.'
            });
          }
          if (reqCand && !isOwnCandidate(user, reqCand) && !(await candidatesEquivalent(pool, authCand, reqCand))) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_CANDIDATE_ACCESS',
              error: `Forbidden: Cannot list volunteers for unauthorized candidate (${reqCand}).`
            });
          }
          effectiveCand = reqCand || authCand;
        } else if (role === 'campaign_manager') {
          const cmCtx = await resolveStrictManagerContext(pool, user);
          if (cmCtx.managerAccountDisabled || cmCtx.activeAssignments.length === 0) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT',
              error: 'Forbidden: No active Campaign Manager assignment found.'
            });
          }
          const targetAsg = (req.query.assignmentId
            ? cmCtx.activeAssignments.find(a => String(a.id) === String(req.query.assignmentId))
            : cmCtx.activeAssignments[0]);
          if (!targetAsg) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_TASK_ACCESS',
              error: 'Forbidden: Requested assignment is not authorized for Campaign Manager.'
            });
          }
          if (reqCand && !(await candidatesEquivalent(pool, targetAsg.candidate_id, reqCand))) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_CANDIDATE_ACCESS',
              error: `Forbidden: Cannot list volunteers for unauthorized candidate (${reqCand}).`
            });
          }
          effectiveCand = targetAsg.candidate_id;

          const syntheticTask = {
            source: 'scoped_tasks',
            row: {
              id: null,
              candidate_id: effectiveCand,
              campaign_id: reqCamp || targetAsg.campaign_id || null,
              assignment_id: targetAsg.id,
              manager_id: targetAsg.manager_id,
              operational_scope: reqScope || targetAsg.operational_scope_label || targetAsg.operational_scope || ''
            }
          };

          if (reqScope && !operationalScopeCoversTask(targetAsg, syntheticTask.row)) {
            return res.status(403).json({
              success: false,
              code: 'FORBIDDEN_OPERATIONAL_SCOPE',
              error: `Forbidden: Operational scope '${reqScope}' is outside your active assignment.`
            });
          }

          const resolved = await resolveEligibleVolunteers(pool, user, syntheticTask);
          return res.json({
            success: true,
            count: resolved.volunteers.length,
            candidateId: effectiveCand,
            data: resolved.volunteers
          });
        }
      }

      if (!effectiveCand) {
        return res.json({ success: true, count: 0, data: [] });
      }

      const resolvedCand = await resolveCanonicalCandidate(pool, effectiveCand).catch(() => null);
      const syntheticTask = {
        source: 'tasks',
        row: {
          id: null,
          candidate_id: resolvedCand?.candidateId || effectiveCand,
          campaign_id: reqCamp || resolvedCand?.campaignId || null,
          operational_scope: reqScope || null
        }
      };
      const resolved = await resolveEligibleVolunteers(pool, user, syntheticTask);
      return res.json({
        success: true,
        count: resolved.volunteers.length,
        candidateId: resolvedCand?.candidateId || effectiveCand,
        data: resolved.volunteers
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'ELIGIBLE_VOLUNTEERS_ERROR',
        error: err.message
      });
    }
  });

  // ---------------------------------------------------------------------------
  // GET /api/tasks/:id/eligible-volunteers
  // ---------------------------------------------------------------------------
  app.get(['/api/tasks/:id/eligible-volunteers', '/api/candidate/tasks/:id/eligible-volunteers'], requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const rawSource = req.query.taskSource ?? req.query.task_source ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(pool, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const supAuth = await authorizeSupervisorForTask(pool, req.user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const resolved = await resolveEligibleVolunteers(pool, req.user, taskEntry);
      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        count: resolved.volunteers.length,
        data: resolved.volunteers
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'ELIGIBLE_VOLUNTEERS_ERROR',
        error: err.message
      });
    }
  });

  // ---------------------------------------------------------------------------
  // GET /api/tasks/:id/assignments
  // Returns all assignment rows + summary + history (volunteers only see their own row!)
  // ---------------------------------------------------------------------------
  app.get(['/api/tasks/:id/assignments', '/api/candidate/tasks/:id/assignments'], requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const rawSource = req.query.taskSource ?? req.query.task_source ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(pool, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && (role === 'volunteer' || role === 'survey' || role === 'coordinator')) {
        const callerKeys = await collectVolunteerCallerKeys(pool, user);
        if (callerKeys.ambiguous) {
          return res.status(409).json({ success: false, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY', error: callerKeys.reason });
        }
        const state = await findAssignmentStateForCaller(pool, taskEntry.source, String(taskEntry.row.id), callerKeys);
        if (!state.activeAssignment) {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_TASK_ACCESS',
            error: 'Forbidden: Volunteer is not actively assigned to this task.'
          });
        }
        const myAsg = formatAssignmentRow(state.activeAssignment);
        return res.json({
          success: true,
          taskSource: taskEntry.source,
          taskId: String(taskEntry.row.id),
          assignments: [myAsg],
          myAssignment: myAsg,
          summary: computeAssignmentSummary([myAsg], taskEntry.row.status),
          history: []
        });
      }

      const supAuth = await authorizeSupervisorForTask(pool, user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const [asgRes, histRes] = await Promise.all([
        pool.query(
          `SELECT * FROM task_assignments WHERE task_source = $1 AND task_id = $2 ORDER BY assigned_at DESC;`,
          [taskEntry.source, String(taskEntry.row.id)]
        ),
        pool.query(
          `SELECT * FROM task_assignment_history WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
          [taskEntry.source, String(taskEntry.row.id)]
        )
      ]);

      const assignments = (asgRes?.rows || []).map(formatAssignmentRow);
      const history = (histRes?.rows || []).map(formatAssignmentHistoryRow);
      const summary = computeAssignmentSummary(assignments, taskEntry.row.status);

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        assignments,
        activeAssignments: assignments.filter(a => a.isActive),
        summary,
        history
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ success: false, error: err.message });
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/tasks/:id/assignments
  // Atomically assign one or more verified volunteers to a task
  // ---------------------------------------------------------------------------
  app.post(['/api/tasks/:id/assignments', '/api/candidate/tasks/:id/assignments'], requireAuth, async (req, res) => {
    const dbPool = getPool();
    if (!dbPool) return res.status(500).json({ success: false, error: 'Database unavailable' });

    const client = await dbPool.connect();
    try {
      const rawSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(client, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const supAuth = await authorizeSupervisorForTask(client, req.user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const rawVolunteerIds = req.body?.volunteerIds ?? req.body?.volunteer_ids ?? (req.body?.volunteerId ? [req.body.volunteerId] : []);
      const notes = req.body?.notes || req.body?.reason || null;
      const operationalScope = req.body?.operationalScope || req.body?.operational_scope || null;
      const replaceExisting = req.body?.replaceExisting === true;

      await client.query('BEGIN');
      const result = await assignVolunteersToTask(client, req.user, taskEntry, rawVolunteerIds, {
        notes,
        operationalScope,
        replaceExisting
      });
      await client.query('COMMIT');

      return res.status(201).json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        createdAssignments: result.createdAssignments,
        skippedDuplicates: result.skippedDuplicates,
        cancelledAssignments: result.cancelledAssignments,
        assignments: result.assignments,
        summary: result.summary
      });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'ASSIGNMENT_ERROR',
        error: err.message
      });
    } finally {
      client.release();
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/tasks/:id/assignments/:assignmentId/reassign
  // Atomically reassign one volunteer slot to another verified volunteer
  // ---------------------------------------------------------------------------
  app.post(['/api/tasks/:id/assignments/:assignmentId/reassign', '/api/candidate/tasks/:id/assignments/:assignmentId/reassign'], requireAuth, async (req, res) => {
    const dbPool = getPool();
    if (!dbPool) return res.status(500).json({ success: false, error: 'Database unavailable' });

    const client = await dbPool.connect();
    try {
      const rawSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(client, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const supAuth = await authorizeSupervisorForTask(client, req.user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const newVolunteerId = req.body?.newVolunteerId ?? req.body?.new_volunteer_id ?? req.body?.volunteerId;
      const reason = req.body?.reason ?? req.body?.notes ?? '';

      await client.query('BEGIN');
      const result = await reassignTaskVolunteer(
        client,
        req.user,
        taskEntry,
        req.params.assignmentId,
        newVolunteerId,
        reason
      );
      await client.query('COMMIT');

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        previousAssignment: result.previousAssignment,
        newAssignment: result.newAssignment,
        summary: result.summary
      });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'REASSIGNMENT_ERROR',
        error: err.message
      });
    } finally {
      client.release();
    }
  });

  // ---------------------------------------------------------------------------
  // POST /api/tasks/:id/assignments/:assignmentId/cancel & DELETE
  // ---------------------------------------------------------------------------
  const handleCancelAssignment = async (req, res) => {
    const dbPool = getPool();
    if (!dbPool) return res.status(500).json({ success: false, error: 'Database unavailable' });

    const client = await dbPool.connect();
    try {
      const rawSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(client, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const supAuth = await authorizeSupervisorForTask(client, req.user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const reason = req.body?.reason ?? req.query?.reason ?? '';

      await client.query('BEGIN');
      const result = await cancelTaskAssignment(client, req.user, taskEntry, req.params.assignmentId, reason);
      await client.query('COMMIT');

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        cancelledAssignment: result.cancelledAssignment,
        summary: result.summary
      });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'CANCEL_ASSIGNMENT_ERROR',
        error: err.message
      });
    } finally {
      client.release();
    }
  };

  app.post(['/api/tasks/:id/assignments/:assignmentId/cancel', '/api/candidate/tasks/:id/assignments/:assignmentId/cancel'], requireAuth, handleCancelAssignment);
  app.delete(['/api/tasks/:id/assignments/:assignmentId', '/api/candidate/tasks/:id/assignments/:assignmentId'], requireAuth, handleCancelAssignment);

  // ---------------------------------------------------------------------------
  // PATCH / POST /api/tasks/:id/assignments/:assignmentId/status
  // Allows volunteer (own active assignment only) or authorized supervisor to update status
  // ---------------------------------------------------------------------------
  const handleUpdateAssignmentStatus = async (req, res) => {
    const dbPool = getPool();
    if (!dbPool) return res.status(500).json({ success: false, error: 'Database unavailable' });

    const client = await dbPool.connect();
    try {
      const rawSource = req.body?.taskSource ?? req.body?.task_source ?? req.query?.taskSource ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(client, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && (role === 'volunteer' || role === 'survey' || role === 'coordinator')) {
        const callerKeys = await collectVolunteerCallerKeys(client, user);
        if (callerKeys.ambiguous) {
          return res.status(409).json({ success: false, code: 'AMBIGUOUS_VOLUNTEER_IDENTITY', error: callerKeys.reason });
        }
        const state = await findAssignmentStateForCaller(client, taskEntry.source, String(taskEntry.row.id), callerKeys);
        if (!state.activeAssignment || String(state.activeAssignment.id) !== String(req.params.assignmentId)) {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_UNASSIGNED_TASK_UPDATE',
            error: 'Forbidden: Volunteers can only transition their own active task assignment.'
          });
        }
      } else {
        const supAuth = await authorizeSupervisorForTask(client, user, taskEntry);
        if (!supAuth.authorized) {
          return res.status(supAuth.status || 403).json({
            success: false,
            code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
            error: supAuth.reason
          });
        }
      }

      const nextStatus = req.body?.status;
      const notes = req.body?.notes ?? req.body?.completionNotes ?? null;
      const completedMetric = req.body?.completedMetric ?? req.body?.completed_metric ?? null;

      await client.query('BEGIN');
      const result = await updateIndividualAssignmentStatus(
        client,
        user,
        taskEntry,
        req.params.assignmentId,
        nextStatus,
        { notes, completedMetric }
      );
      await client.query('COMMIT');

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        assignment: result.assignment,
        summary: result.summary
      });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.code || 'ASSIGNMENT_STATUS_ERROR',
        error: err.message
      });
    } finally {
      client.release();
    }
  };

  app.patch(['/api/tasks/:id/assignments/:assignmentId/status', '/api/candidate/tasks/:id/assignments/:assignmentId/status'], requireAuth, handleUpdateAssignmentStatus);
  app.post(['/api/tasks/:id/assignments/:assignmentId/status', '/api/candidate/tasks/:id/assignments/:assignmentId/status'], requireAuth, handleUpdateAssignmentStatus);

  // ---------------------------------------------------------------------------
  // GET /api/tasks/:id/assignment-history
  // ---------------------------------------------------------------------------
  app.get(['/api/tasks/:id/assignment-history', '/api/candidate/tasks/:id/assignment-history'], requireAuth, async (req, res) => {
    try {
      const pool = getPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database unavailable' });

      const rawSource = req.query.taskSource ?? req.query.task_source ?? (req.path.includes('/candidate/tasks/') ? 'scoped_tasks' : null);
      const taskEntry = await resolveTaskEntryOrRespond(pool, res, req.params.id, rawSource);
      if (!taskEntry) return;

      const supAuth = await authorizeSupervisorForTask(pool, req.user, taskEntry);
      if (!supAuth.authorized) {
        return res.status(supAuth.status || 403).json({
          success: false,
          code: supAuth.code || 'FORBIDDEN_TASK_ACCESS',
          error: supAuth.reason
        });
      }

      const histRes = await pool.query(
        `SELECT * FROM task_assignment_history WHERE task_source = $1 AND task_id = $2 ORDER BY created_at DESC;`,
        [taskEntry.source, String(taskEntry.row.id)]
      );

      return res.json({
        success: true,
        taskSource: taskEntry.source,
        taskId: String(taskEntry.row.id),
        history: (histRes?.rows || []).map(formatAssignmentHistoryRow)
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ success: false, error: err.message });
    }
  });
}
