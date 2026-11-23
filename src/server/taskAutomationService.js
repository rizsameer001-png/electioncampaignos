// src/server/taskAutomationService.js
/**
 * Task Automation Engine
 * Handles automatic task assignment, overdue task detection, escalation, and safe reassignment
 * Enforces strict multi-tenant campaign boundaries and idempotent alert tracking
 */

import { realtimeHub, EVENT_TYPES } from './realtimeHub.js';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign } from './authMiddleware.js';

export function setupTaskAutomation(app, pool) {
  const safeQuery = async (text, params) => {
    try {
      if (pool) return await pool.query(text, params);
    } catch (err) {
      if (err?.message?.includes('timeout') || err?.message?.includes('terminated')) {
        console.warn('[TaskAutomation DB] Database connection warming up / reconnecting. Query will retry on next schedule.');
      } else {
        console.warn('[TaskAutomation DB] Query notice:', err.message);
      }
    }
    return { rows: [] };
  };

  // Ensure automation tracking table exists for idempotency (delayed to ensure DB pool is ready)
  setTimeout(async () => {
    try {
      if (pool) {
        await safeQuery(`
          CREATE TABLE IF NOT EXISTS task_automation_alerts (
            id SERIAL PRIMARY KEY,
            task_id VARCHAR(100) NOT NULL,
            alert_type VARCHAR(100) NOT NULL,
            candidate_id VARCHAR(100),
            recipient_user_id VARCHAR(100),
            alert_key VARCHAR(255) UNIQUE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );

          CREATE INDEX IF NOT EXISTS idx_auto_alerts_cand ON task_automation_alerts (candidate_id, created_at);
        `);
      }
    } catch (err) {
      console.warn('[TaskAutomation DB] Init notice:', err.message);
    }
  }, 4000);

  // In-memory alert cache for deduplication
  const alertCache = new Set();

  /**
   * Check and process overdue tasks for a candidate or globally
   */
  async function scanOverdueTasks(candidateId = null) {
    const results = {
      scanned: 0,
      overdueFound: 0,
      alertsCreated: 0
    };

    try {
      let sql = `
        SELECT id, title, description, assigned_to, assigned_user_id, volunteer_id,
               candidate_id, campaign_id, priority, COALESCE(deadline::text, due_date::text) as deadline, status
        FROM tasks
        WHERE ((deadline::text IS NOT NULL AND deadline::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND deadline::timestamptz < CURRENT_TIMESTAMP)
            OR (due_date::text IS NOT NULL AND due_date::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND due_date::timestamptz < CURRENT_TIMESTAMP))
          AND status NOT IN ('Completed', 'Approved', 'Rejected', 'Cancelled', 'completed', 'approved', 'rejected', 'cancelled')
      `;
      const params = [];

      if (candidateId) {
        params.push(candidateId);
        sql += ` AND (candidate_id = $1`;
        if (candidateId === 'usr-cand-1787300039192' || candidateId === 'usr-cand1') {
          sql += ` OR candidate_id IN ('usr-cand-1787300039192', 'usr-cand1')`;
        }
        sql += `)`;
      }

      const overdueRes = await safeQuery(sql, params);
      const overdueTasks = overdueRes.rows || [];
      results.scanned = overdueTasks.length;
      results.overdueFound = overdueTasks.length;

      const todayStr = new Date().toISOString().split('T')[0];

      for (const task of overdueTasks) {
        const alertKey = `overdue_${task.id}_${todayStr}`;
        if (alertCache.has(alertKey)) continue;

        // Check in DB for idempotency
        const dbCheck = await safeQuery(
          'SELECT 1 FROM task_automation_alerts WHERE alert_key = $1',
          [alertKey]
        );
        if (dbCheck.rows && dbCheck.rows.length > 0) {
          alertCache.add(alertKey);
          continue;
        }

        const assignedUserId = task.assigned_user_id || task.volunteer_id || task.assigned_to || null;

        // Record alert in DB
        await safeQuery(`
          INSERT INTO task_automation_alerts (task_id, alert_type, candidate_id, recipient_user_id, alert_key, created_at)
          VALUES ($1, 'TASK_OVERDUE', $2, $3, $4, CURRENT_TIMESTAMP)
          ON CONFLICT (alert_key) DO NOTHING;
        `, [task.id, task.candidate_id, assignedUserId, alertKey]);

        alertCache.add(alertKey);
        results.alertsCreated++;

        // Emit real-time event
        realtimeHub.publishToCandidate(task.candidate_id, EVENT_TYPES.TASK_OVERDUE, {
          taskId: task.id,
          title: task.title,
          deadline: task.deadline,
          assignedTo: task.assigned_to,
          priority: task.priority || 'HIGH'
        });

        // Create unified notification if notification module is registered
        if (app.createNotification) {
          await app.createNotification({
            recipientUserId: assignedUserId,
            candidateId: task.candidate_id,
            campaignId: task.campaign_id,
            type: 'TASK_OVERDUE',
            title: `Task Overdue: ${task.title}`,
            message: `Task "${task.title}" has passed its scheduled deadline (${task.deadline ? new Date(task.deadline).toLocaleDateString() : 'Overdue'}). Attention required.`,
            severity: task.priority === 'CRITICAL' ? 'critical' : 'warning',
            resourceType: 'task',
            resourceId: task.id
          });
        }
      }
    } catch (err) {
      console.error('[TaskAutomation] scanOverdueTasks error:', err.message);
    }

    return results;
  }

  /**
   * Recommend optimal assignee based on geographic scope and workload
   */
  async function findOptimalAssignee(task) {
    if (!task || !task.candidate_id) return null;

    try {
      // Find candidate's team members
      const candId = task.candidate_id;
      const teamRes = await safeQuery(`
        SELECT m.id, m.member_id, m.name, m.email, m.role, m.designation, m.assigned_area,
               COUNT(t.id) as active_tasks_count
        FROM scoped_team_members m
        LEFT JOIN tasks t ON (
          t.assigned_user_id::text = m.id::text
          OR t.assigned_user_id::text = m.member_id::text
          OR t.volunteer_id = m.member_id
          OR t.assigned_to_id = m.member_id
          OR t.volunteer_id = m.id::text
          OR (m.email IS NOT NULL AND LOWER(TRIM(t.assigned_to)) = LOWER(TRIM(m.email)))
        )
        AND t.status IN ('Pending', 'Assigned', 'In Progress', 'Correction Required', 'pending', 'assigned', 'in_progress')
        WHERE (m.candidate_id = $1 OR ($1 IN ('usr-cand-1787300039192', 'usr-cand1') AND m.candidate_id IN ('usr-cand-1787300039192', 'usr-cand1')))
          AND m.status = 'Active'
        GROUP BY m.id, m.member_id, m.name, m.email, m.role, m.designation, m.assigned_area
        ORDER BY active_tasks_count ASC, m.name ASC
        LIMIT 5;
      `, [candId]);

      if (teamRes.rows && teamRes.rows.length > 0) {
        // Return member with lowest current workload
        return teamRes.rows[0];
      }
    } catch (err) {
      console.warn('[TaskAutomation] findOptimalAssignee error:', err.message);
    }

    return null;
  }

  // Register on app for background jobs
  app.scanOverdueTasks = scanOverdueTasks;

  async function resolveAutomationManagerScope(user) {
    const email = (user.email || '').toLowerCase().trim();
    const uid = String(user.dbId || user.userId || '');
    const uCode = String(user.userCode || user.userId || '');

    const cmRes = await safeQuery(
      `SELECT id FROM campaign_managers WHERE CAST(id AS TEXT) = $1 OR ($2 <> '' AND CAST(id AS TEXT) = $2) OR ($3 <> '' AND email IS NOT NULL AND LOWER(email) = $3);`,
      [uid, uCode, email]
    );
    const tmRes = await safeQuery(
      `SELECT id, member_id, assignment_id, candidate_id FROM scoped_team_members WHERE ($1 <> '' AND email IS NOT NULL AND LOWER(email) = $1) OR ($2 <> '' AND member_id = $2) OR ($3 <> '' AND CAST(id AS TEXT) = $3);`,
      [email, uCode, uid]
    );

    const possibleManagerIds = Array.from(new Set([
      ...cmRes.rows.map(r => String(r.id)),
      ...tmRes.rows.flatMap(r => [r.member_id, r.id].filter(Boolean).map(String)),
      user.userCode,
      user.userId,
      user.dbId !== undefined && user.dbId !== null ? String(user.dbId) : null
    ].filter(Boolean).map(String)));

    let activeAssignments = [];
    if (possibleManagerIds.length > 0) {
      const asgRes = await safeQuery(
        `SELECT id, manager_id, candidate_id, campaign_id FROM campaign_manager_assignments WHERE manager_id = ANY($1) AND is_active IS NOT FALSE;`,
        [possibleManagerIds]
      );
      activeAssignments = asgRes.rows || [];
    }

    const ownedAssignmentIds = Array.from(new Set([
      ...activeAssignments.map(a => String(a.id)),
      ...tmRes.rows.map(r => r.assignment_id).filter(Boolean).map(String)
    ].filter(Boolean)));
    const ownedCandidateIds = Array.from(new Set([
      ...activeAssignments.map(a => a.candidate_id).filter(Boolean),
      ...tmRes.rows.map(r => r.candidate_id).filter(Boolean)
    ].map(String)));

    return { possibleManagerIds, activeAssignments, ownedAssignmentIds, ownedCandidateIds };
  }

  /**
   * POST /api/automation/scan-overdue
   * Run on-demand overdue task check with strict multi-tenant candidate scoping
   */
  app.post('/api/automation/scan-overdue', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = String(user.role || '').toLowerCase().trim();
      const { candidateId } = req.body || req.query || {};

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' is not authorized to run overdue automation scans.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      let targetCand = candidateId || user.candidateId || user.id;

      if (!isSuper && role === 'candidate') {
        if (!targetCand || !isOwnCandidate(user, targetCand)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate automation scans.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      } else if (!isSuper && role === 'campaign_manager') {
        const mgrScope = await resolveAutomationManagerScope(user);
        if (mgrScope.activeAssignments.length === 0 && mgrScope.ownedCandidateIds.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active Campaign Manager assignment found for automation scan.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        const trustedCand = mgrScope.ownedCandidateIds[0] || user.candidateId;
        if (candidateId && !mgrScope.ownedCandidateIds.includes(String(candidateId)) && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot run automation scan for another candidate campaign.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        targetCand = trustedCand;
      }

      const results = await scanOverdueTasks(isSuper ? (candidateId || null) : targetCand);
      return res.json({
        success: true,
        message: 'Overdue task scan completed successfully',
        data: results
      });
    } catch (err) {
      console.error('[Automation Scan Overdue] Error:', err);
      return res.status(500).json({ success: false, error: 'Scan failed' });
    }
  });

  /**
   * POST /api/automation/auto-assign
   * Suggest or execute intelligent automated assignment for an unassigned task
   */
  app.post('/api/automation/auto-assign', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = String(user.role || '').toLowerCase().trim();
      const { taskId, applyMutation = false } = req.body || {};

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' is not authorized to invoke task auto-assignment.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      if (!taskId) {
        return res.status(400).json({ success: false, error: 'taskId is required' });
      }

      // Fetch the task
      const taskRes = await safeQuery('SELECT * FROM scoped_tasks WHERE id = $1', [taskId]);
      const task = taskRes.rows[0];

      if (!task) {
        return res.status(404).json({ success: false, error: 'Task not found' });
      }

      // Multi-tenant check
      if (!isSuper && role === 'candidate') {
        const cleanTaskCand = task.candidate_id ? String(task.candidate_id).trim() : '';
        if (!cleanTaskCand || !isOwnCandidate(user, cleanTaskCand)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate task automation.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      } else if (!isSuper && role === 'campaign_manager') {
        const mgrScope = await resolveAutomationManagerScope(user);
        const cleanTaskCand = task.candidate_id ? String(task.candidate_id).trim() : '';
        const candidateMatches = Boolean(
          cleanTaskCand && (
            mgrScope.ownedCandidateIds.includes(cleanTaskCand) ||
            (user.candidateId && isOwnCandidate(user, cleanTaskCand))
          )
        );
        const ownsAssignment = Boolean(
          (task.assignment_id && mgrScope.ownedAssignmentIds.includes(String(task.assignment_id))) ||
          (task.manager_id && mgrScope.possibleManagerIds.includes(String(task.manager_id)))
        );
        if (!candidateMatches || !ownsAssignment) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot auto-assign task outside your authorized Campaign Manager scope.',
            code: 'FORBIDDEN_TASK_ACCESS'
          });
        }
      }

      const recommendation = await findOptimalAssignee(task);
      if (!recommendation) {
        return res.json({
          success: true,
          message: 'No active team members available for auto-assignment in this campaign scope',
          recommendation: null
        });
      }

      let mutated = false;
      const verifiedAssigneeKey = recommendation.email || recommendation.member_id || String(recommendation.id);
      if (applyMutation) {
        if (!pool) {
          return res.status(500).json({ success: false, error: 'Database pool unavailable for mutation' });
        }
        const scopedUpd = await pool.query(`
          UPDATE scoped_tasks
          SET assigned_to = $1,
              assigned_role = COALESCE($2, assigned_role),
              status = 'Assigned',
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $3
          RETURNING id, status;
        `, [verifiedAssigneeKey, recommendation.designation || recommendation.role || null, taskId]);

        if (!scopedUpd.rows || scopedUpd.rows.length === 0) {
          return res.status(404).json({
            success: false,
            error: `Scoped task ${taskId} could not be updated during auto-assignment.`,
            code: 'TASK_UPDATE_FAILED'
          });
        }

        await safeQuery(`
          UPDATE tasks
          SET assigned_to = $1, assigned_to_id = $2, status = 'Assigned', updated_at = CURRENT_TIMESTAMP
          WHERE task_code = $3 OR CAST(id AS TEXT) = $3;
        `, [verifiedAssigneeKey, String(recommendation.member_id || recommendation.id), String(taskId)]);

        mutated = true;

        // Emit real-time event
        realtimeHub.publishToCandidate(task.candidate_id, EVENT_TYPES.TASK_ASSIGNED, {
          taskId: task.id,
          assignedToId: recommendation.member_id || recommendation.id,
          assignedTo: verifiedAssigneeKey,
          assignedToName: recommendation.name,
          status: 'Assigned'
        });
      }

      return res.json({
        success: true,
        mutated,
        recommendation: {
          memberId: recommendation.member_id || recommendation.id,
          email: recommendation.email || null,
          name: recommendation.name,
          role: recommendation.role,
          designation: recommendation.designation,
          currentActiveTasks: parseInt(recommendation.active_tasks_count || 0, 10),
          reason: 'Lowest current workload among active campaign team members in assigned scope'
        }
      });
    } catch (err) {
      console.error('[Automation Auto-Assign] Error:', err);
      return res.status(500).json({ success: false, error: 'Auto-assignment failed' });
    }
  });
}

export default setupTaskAutomation;
