// src/server/performanceRoutes.js
/**
 * Campaign Performance Intelligence Engine
 * Computes deterministic, server-authoritative operational metrics from PostgreSQL
 * Enforces strict multi-tenant candidate/campaign boundaries and NaN-safe mathematical formulas
 */

import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnCampaign, resolveCandidateAliases } from './authMiddleware.js';
import { resolveStrictManagerContext, candidatesEquivalent, operationalScopeCoversTask, classifyAssignmentScope } from './cmScopeAuth.js';
import electoralAnalyticsService from './services/electoralAnalyticsService.js';

export function setupPerformanceRoutes(app, pool) {
  const safeQuery = async (text, params) => {
    try {
      if (pool) return await pool.query(text, params);
    } catch (err) {
      console.warn('[Performance DB] Query error:', err.message);
    }
    return { rows: [] };
  };

  /**
   * Helper to validate candidate / manager / admin access and extract canonical candidate aliases
   */
  async function checkCandidateAccess(req, res) {
    const user = req.user;
    const isSuper = isSuperAdmin(user);
    const roleLower = String(user?.role || '').toLowerCase().replace(/[\s-]+/g, '_');
    const { candidateId, campaignId } = req.query;

    if (!isSuper && !['admin', 'candidate', 'campaign_manager'].includes(roleLower)) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Role not authorized for campaign performance intelligence.',
        code: 'FORBIDDEN_PERFORMANCE_ROLE'
      });
      return null;
    }

    let mgrCtx = null;
    let targetCand = null;

    if (isSuper) {
      targetCand = candidateId || 'all';
    } else if (roleLower === 'candidate') {
      if (candidateId && !isOwnCandidate(user, candidateId)) {
        res.status(403).json({
          success: false,
          error: `Forbidden: Access denied to other candidate performance (${candidateId}). Multi-tenant isolation enforced.`,
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
        return null;
      }
      if (campaignId && !isOwnCampaign(user, campaignId)) {
        res.status(403).json({
          success: false,
          error: `Forbidden: Access denied to other campaign performance (${campaignId}). Multi-tenant isolation enforced.`,
          code: 'FORBIDDEN_CAMPAIGN_ACCESS'
        });
        return null;
      }
      targetCand = user.candidateId || user.userCode || user.userId || String(user.id);
    } else if (roleLower === 'admin') {
      const adminCand = user.assignedCandidateId || user.candidateId;
      if (!adminCand) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Admin lacks an assigned candidate scope.',
          code: 'FORBIDDEN_CANDIDATE_CONTEXT'
        });
        return null;
      }
      if (candidateId && !isOwnCandidate(user, candidateId)) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Cross-candidate performance access denied.',
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
        return null;
      }
      targetCand = adminCand;
    } else if (roleLower === 'campaign_manager') {
      mgrCtx = await resolveStrictManagerContext(pool, user);
      if (mgrCtx.managerAccountDisabled || mgrCtx.ownedCandidateIds.length === 0) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Active campaign manager assignment required.',
          code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
        });
        return null;
      }
      if (candidateId) {
        const ok = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, candidateId)));
        if (!ok.some(Boolean)) {
          res.status(403).json({
            success: false,
            error: 'Forbidden: Cross-candidate performance access denied.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
          return null;
        }
      }
      targetCand = mgrCtx.ownedCandidateIds[0];
    }

    if (!targetCand) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Missing authorized candidate context.',
        code: 'FORBIDDEN_CANDIDATE_CONTEXT'
      });
      return null;
    }

    const rawAliases = targetCand === 'all'
      ? []
      : resolveCandidateAliases(targetCand, user.id, user.email, user.name, user.constituencyName);
    const aliases = Array.from(new Set([...rawAliases, ...(mgrCtx?.ownedCandidateIds || [])].filter(Boolean).map(String)));

    return { candId: targetCand, aliases, mgrCtx };
  }

  function filterRowsForSubAcCm(mgrCtx, rows, getScopeFn) {
    if (!mgrCtx) return rows;
    const activeAsgs = mgrCtx.activeAssignments || [];
    const hasBroadAcOrPc = activeAsgs.some(a => ['PC', 'AC'].includes(classifyAssignmentScope(a)));
    if (hasBroadAcOrPc) return rows;
    return (rows || []).filter(r => {
      const mId = r.manager_id || r.reporting_manager_id;
      if (mId && !mgrCtx.possibleManagerIds.includes(String(mId))) return false;
      const scopeObj = getScopeFn(r);
      return activeAsgs.some(asg => operationalScopeCoversTask(asg, scopeObj));
    });
  }

  /**
   * GET /api/performance/volunteers
   * Individual volunteer field and task efficiency
   */
  app.get('/api/performance/volunteers', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;

      // Query scoped team members and their task metrics from PostgreSQL
      const query = `
        SELECT 
          m.id, 
          m.name, 
          m.role, 
          m.designation,
          m.status,
          m.assigned_area,
          m.manager_id,
          m.reporting_manager_id,
          m.ward,
          m.assigned_booth,
          m.sector,
          m.assigned_scope,
          COUNT(t.id) as total_assigned_tasks,
          COUNT(CASE WHEN t.status IN ('Completed', 'Approved', 'completed', 'approved') THEN 1 END) as completed_tasks,
          COUNT(CASE WHEN ((t.deadline::text IS NOT NULL AND t.deadline::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.deadline::timestamptz < CURRENT_TIMESTAMP) OR (t.due_date::text IS NOT NULL AND t.due_date::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.due_date::timestamptz < CURRENT_TIMESTAMP)) AND t.status NOT IN ('Completed', 'Approved', 'Rejected', 'Cancelled', 'completed', 'approved', 'rejected', 'cancelled') THEN 1 END) as overdue_tasks,
          COUNT(CASE WHEN t.status IN ('Pending', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required', 'in_progress', 'assigned', 'pending') THEN 1 END) as active_tasks,
          COALESCE(COUNT(DISTINCT a.id), 0) as attendance_sessions
        FROM scoped_team_members m
        LEFT JOIN tasks t ON (t.assigned_to = m.id OR t.assigned_to = m.member_id OR (m.email IS NOT NULL AND LOWER(TRIM(t.assigned_to)) = LOWER(TRIM(m.email))) OR t.volunteer_id = m.member_id OR t.assigned_to_id = m.member_id OR t.assigned_user_id::text = m.id::text)
        LEFT JOIN attendance a ON (a.volunteer_id = m.id OR a.volunteer_id = m.member_id)
        WHERE ($1::text[] = '{}'::text[] OR m.candidate_id = ANY($1::text[]))
        GROUP BY m.id, m.name, m.role, m.designation, m.status, m.assigned_area, m.manager_id, m.reporting_manager_id, m.ward, m.assigned_booth, m.sector, m.assigned_scope
        ORDER BY completed_tasks DESC, total_assigned_tasks DESC;
      `;

      const dbRes = await safeQuery(query, [aliases]);
      const members = filterRowsForSubAcCm(mgrCtx, dbRes.rows || [], (m) => ({
        ward: m.ward || '',
        assigned_booth: m.assigned_booth || '',
        zone: m.sector || '',
        operational_scope: m.assigned_scope || '',
        location: m.assigned_area || ''
      }));

      const performanceData = members.map(m => {
        const total = parseInt(m.total_assigned_tasks || 0, 10);
        const completed = parseInt(m.completed_tasks || 0, 10);
        const overdue = parseInt(m.overdue_tasks || 0, 10);
        const sessions = parseInt(m.attendance_sessions || 0, 10);

        // Safe mathematical calculations with NaN protection
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
        const expectedSessions = 10;
        const attendanceRate = expectedSessions > 0 ? Math.min(100, Math.round((sessions / expectedSessions) * 100)) : 0;

        return {
          id: m.id,
          name: m.name,
          role: m.role,
          designation: m.designation,
          status: m.status,
          assignedArea: m.assigned_area || 'General Scope',
          totalAssignedTasks: total,
          completedTasks: completed,
          overdueTasks: overdue,
          activeTasks: parseInt(m.active_tasks || 0, 10),
          completionRate,
          attendanceRate,
          attendanceSessions: sessions,
          efficiencyGrade: completionRate >= 80 ? 'A+' : completionRate >= 60 ? 'B' : 'Needs Support'
        };
      });

      return res.json({
        success: true,
        candidateId: candId,
        count: performanceData.length,
        data: performanceData
      });
    } catch (err) {
      console.error('[Performance Volunteers] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to compute volunteer performance' });
    }
  });

  /**
   * GET /api/performance/teams
   * Aggregated team and cluster operational health
   */
  app.get('/api/performance/teams', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;

      const query = `
        SELECT 
          COALESCE(m.assigned_area, 'Central Command') as team_scope,
          COUNT(DISTINCT m.id) as total_members,
          COUNT(DISTINCT CASE WHEN m.status = 'Active' THEN m.id END) as active_members,
          COUNT(t.id) as total_tasks,
          COUNT(CASE WHEN t.status IN ('Completed', 'Approved', 'completed', 'approved') THEN 1 END) as completed_tasks,
          COUNT(CASE WHEN ((t.deadline::text IS NOT NULL AND t.deadline::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.deadline::timestamptz < CURRENT_TIMESTAMP) OR (t.due_date::text IS NOT NULL AND t.due_date::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.due_date::timestamptz < CURRENT_TIMESTAMP)) AND t.status NOT IN ('Completed', 'Approved', 'Rejected', 'Cancelled', 'completed', 'approved', 'rejected', 'cancelled') THEN 1 END) as overdue_tasks
        FROM scoped_team_members m
        LEFT JOIN tasks t ON (t.assigned_to = m.id OR t.assigned_to = m.member_id OR (m.email IS NOT NULL AND LOWER(TRIM(t.assigned_to)) = LOWER(TRIM(m.email))) OR t.volunteer_id = m.member_id OR t.assigned_to_id = m.member_id OR t.assigned_user_id::text = m.id::text)
        WHERE ($1::text[] = '{}'::text[] OR m.candidate_id = ANY($1::text[]))
          ${mgrCtx ? `AND (m.manager_id = ANY($2::text[]) OR m.reporting_manager_id = ANY($2::text[]))` : ''}
        GROUP BY m.assigned_area
        ORDER BY total_members DESC;
      `;

      const dbRes = await safeQuery(query, mgrCtx ? [aliases, mgrCtx.possibleManagerIds] : [aliases]);
      const teams = dbRes.rows || [];

      const teamMetrics = teams.map(t => {
        const total = parseInt(t.total_tasks || 0, 10);
        const completed = parseInt(t.completed_tasks || 0, 10);
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        return {
          teamScope: t.team_scope,
          totalMembers: parseInt(t.total_members || 0, 10),
          activeMembers: parseInt(t.active_members || 0, 10),
          totalTasks: total,
          completedTasks: completed,
          overdueTasks: parseInt(t.overdue_tasks || 0, 10),
          completionRate,
          status: completionRate >= 70 ? 'Optimal' : completionRate >= 40 ? 'Moderate' : 'Underperforming'
        };
      });

      return res.json({
        success: true,
        candidateId: candId,
        count: teamMetrics.length,
        data: teamMetrics
      });
    } catch (err) {
      console.error('[Performance Teams] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to compute team performance' });
    }
  });

  /**
   * GET /api/performance/managers
   * Campaign Manager supervision efficiency
   */
  app.get('/api/performance/managers', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;

      const query = `
        SELECT 
          m.id, 
          m.name, 
          m.email, 
          m.phone, 
          m.status,
          m.designation,
          COUNT(DISTINCT sm.id) as team_size,
          COUNT(t.id) as total_managed_tasks,
          COUNT(CASE WHEN t.status IN ('Completed', 'Approved', 'completed', 'approved') THEN 1 END) as approved_tasks,
          COUNT(CASE WHEN t.status IN ('Submitted for Review', 'submitted', 'submitted_for_review', 'under_review', 'in_review') THEN 1 END) as pending_approvals,
          COUNT(CASE WHEN ((t.deadline::text IS NOT NULL AND t.deadline::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.deadline::timestamptz < CURRENT_TIMESTAMP) OR (t.due_date::text IS NOT NULL AND t.due_date::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND t.due_date::timestamptz < CURRENT_TIMESTAMP)) AND t.status NOT IN ('Completed', 'Approved', 'Rejected', 'Cancelled', 'completed', 'approved', 'rejected', 'cancelled') THEN 1 END) as overdue_tasks
        FROM campaign_managers m
        LEFT JOIN scoped_team_members sm ON (sm.manager_id = m.id)
        LEFT JOIN tasks t ON (t.manager_id = m.id OR t.assigned_to_id = m.id OR (m.email IS NOT NULL AND LOWER(TRIM(t.assigned_to)) = LOWER(TRIM(m.email))))
        WHERE ($1::text[] = '{}'::text[] OR m.candidate_id = ANY($1::text[]))
          ${mgrCtx ? `AND m.id = ANY($2::text[])` : ''}
        GROUP BY m.id, m.name, m.email, m.phone, m.status, m.designation;
      `;

      const dbRes = await safeQuery(query, mgrCtx ? [aliases, mgrCtx.possibleManagerIds] : [aliases]);
      const managers = dbRes.rows || [];

      const managerMetrics = managers.map(m => {
        const total = parseInt(m.total_managed_tasks || 0, 10);
        const approved = parseInt(m.approved_tasks || 0, 10);
        const pending = parseInt(m.pending_approvals || 0, 10);
        const overdue = parseInt(m.overdue_tasks || 0, 10);
        const assignmentEfficiency = total > 0 ? Math.round((approved / total) * 100) : 0;

        return {
          id: m.id,
          name: m.name,
          email: m.email,
          phone: m.phone,
          status: m.status,
          designation: m.designation || 'Campaign Manager',
          teamSize: parseInt(m.team_size || 0, 10),
          totalManagedTasks: total,
          approvedTasks: approved,
          pendingApprovals: pending,
          overdueTasks: overdue,
          assignmentEfficiency,
          slaCompliance: total > 0 ? `${Math.max(0, 100 - Math.round((overdue / total) * 100))}%` : '100%'
        };
      });

      return res.json({
        success: true,
        candidateId: candId,
        count: managerMetrics.length,
        data: managerMetrics
      });
    } catch (err) {
      console.error('[Performance Managers] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to compute manager performance' });
    }
  });

  const parseTimeAndZone = (req, aliases) => {
    const timeRange = req.query.timeRange || '7d';
    const zone = req.query.zone || 'all';

    let dateSql = '';
    if (timeRange === 'today') {
      dateSql = ` AND created_at >= CURRENT_DATE`;
    } else if (timeRange === '7d' || timeRange === '7') {
      dateSql = ` AND created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days'`;
    } else if (timeRange === '30d' || timeRange === '30') {
      dateSql = ` AND created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'`;
    }

    const queryParams = zone && zone !== 'all' ? [aliases, zone] : [aliases];
    const zClause = zone && zone !== 'all' ? ` AND (assigned_area = $2 OR assigned_booth = $2 OR ward = $2)` : ``;
    const vtZClause = zone && zone !== 'all' ? ` AND (vt.ward = $2 OR v.assigned_area = $2 OR v.assigned_booth = $2)` : ``;
    const actZClause = zone && zone !== 'all' ? ` AND (venue ILIKE '%' || $2 || '%' OR location ILIKE '%' || $2 || '%')` : ``;

    return { timeRange, zone, dateSql, queryParams, zClause, vtZClause, actZClause };
  };

  /**
   * GET /api/performance/campaign
   * Holistic Campaign KPI summary computed authoritatively from PostgreSQL
   */
  app.get('/api/performance/campaign', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;
      const { timeRange, zone, dateSql, queryParams, zClause, vtZClause, actZClause } = parseTimeAndZone(req, aliases);
      const isAll = candId === 'all';
      const candFilter = isAll ? '1=1' : 'candidate_id = ANY($1::text[])';
      const vtCandFilter = isAll ? '1=1' : '(vt.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]))';
      const isSubAcCm = Boolean(mgrCtx && !(mgrCtx.activeAssignments || []).some(a => ['PC', 'AC'].includes(classifyAssignmentScope(a))));

      let tasksTotal = 0, tasksCompleted = 0, tasksOverdue = 0;
      let teamTotal = 0, teamActive = 0, checkins = 0;
      let totalVolunteers = 0, newVolunteersThisWeek = 0, boothAssignedVolunteers = 0, activeVolunteers = 0, verifiedVolunteers = 0;
      let doorsKnocked = 0, votersSurveyed = 0, onlineVolunteers = 0, distanceCoveredKm = 0, supporterCount = 0, oppositionCount = 0;
      let totalScheduledEvents = 0, completedEvents = 0, upcomingEvents = 0, totalEventTurnout = 0;
      let totalManagers = 0, activeManagers = 0;

      if (isSubAcCm) {
        const [rawTasks, rawTeam, rawAtt, rawVols, rawTele, rawActs] = await Promise.all([
          safeQuery(`SELECT id, status, deadline, due_date, manager_id, ward, zone, assigned_booth, booth_code, ac_name FROM tasks WHERE candidate_id = ANY($1::text[]) AND COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror'`, [aliases]),
          safeQuery(`SELECT id, status, manager_id, reporting_manager_id, ward, assigned_booth, sector, assigned_scope, assigned_area FROM scoped_team_members WHERE candidate_id = ANY($1::text[]) ${zClause}`, queryParams),
          safeQuery(`SELECT a.id, v.manager_id, v.reporting_manager_id, v.ward, v.assigned_booth, v.region, v.constituency_name FROM attendance a LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(a.volunteer_id AS TEXT) WHERE a.candidate_id = ANY($1::text[]) ${dateSql.replace(/created_at/g, 'a.check_in_at')}`, queryParams),
          safeQuery(`SELECT id, status, is_active, is_verified, kyc_status, assigned_booth, created_at, manager_id, reporting_manager_id, ward, region, constituency_name, assigned_area FROM volunteers WHERE candidate_id = ANY($1::text[]) AND (is_deleted = false OR is_deleted IS NULL) ${zClause}`, queryParams),
          safeQuery(`SELECT vt.*, v.manager_id, v.reporting_manager_id, v.ward as v_ward, v.assigned_booth as v_booth, v.region as v_region, v.constituency_name as v_const FROM volunteer_telemetries vt LEFT JOIN volunteers v ON (vt.volunteer_id = v.id OR (vt.name IS NOT NULL AND v.name IS NOT NULL AND vt.name = v.name)) WHERE (vt.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[])) ${dateSql.replace(/created_at/g, 'vt.created_at')} ${vtZClause}`, queryParams),
          safeQuery(`SELECT * FROM candidate_activities WHERE candidate_id = ANY($1::text[]) ${dateSql} ${actZClause}`, queryParams)
        ]);

        const scopedTasks = filterRowsForSubAcCm(mgrCtx, rawTasks.rows || [], t => ({ ward: t.ward || '', zone: t.zone || '', assigned_booth: t.assigned_booth || '', booth_code: t.booth_code || '', ac_name: t.ac_name || '' }));
        const scopedTeam = filterRowsForSubAcCm(mgrCtx, rawTeam.rows || [], m => ({ ward: m.ward || '', assigned_booth: m.assigned_booth || '', zone: m.sector || '', operational_scope: m.assigned_scope || '', location: m.assigned_area || '' }));
        const scopedAtt = filterRowsForSubAcCm(mgrCtx, rawAtt.rows || [], r => ({ ward: r.ward || '', assigned_booth: r.assigned_booth || '', zone: r.region || '', ac_name: r.constituency_name || '' }));
        const scopedVols = filterRowsForSubAcCm(mgrCtx, rawVols.rows || [], v => ({ ward: v.ward || '', assigned_booth: v.assigned_booth || '', zone: v.region || '', ac_name: v.constituency_name || '', location: v.assigned_area || '' }));
        const scopedTele = filterRowsForSubAcCm(mgrCtx, rawTele.rows || [], vt => ({ ward: vt.ward || vt.v_ward || '', assigned_booth: vt.v_booth || '', zone: vt.v_region || '', ac_name: vt.v_const || '' }));
        const scopedActs = filterRowsForSubAcCm(mgrCtx, rawActs.rows || [], a => ({ location: a.venue || a.location || '' }));

        tasksTotal = scopedTasks.length;
        tasksCompleted = scopedTasks.filter(t => ['completed', 'approved'].includes(String(t.status || '').toLowerCase())).length;
        tasksOverdue = scopedTasks.filter(t => !['completed', 'approved'].includes(String(t.status || '').toLowerCase()) && ((t.deadline && new Date(t.deadline) < new Date()) || (t.due_date && new Date(t.due_date) < new Date()))).length;
        teamTotal = scopedTeam.length;
        teamActive = scopedTeam.filter(m => m.status === 'Active').length;
        checkins = scopedAtt.length;
        totalVolunteers = scopedVols.length;
        const weekAgo = Date.now() - 7 * 86400000;
        newVolunteersThisWeek = scopedVols.filter(v => v.created_at && new Date(v.created_at).getTime() >= weekAgo).length;
        boothAssignedVolunteers = scopedVols.filter(v => v.assigned_booth && String(v.assigned_booth).trim() !== '').length;
        activeVolunteers = scopedVols.filter(v => v.is_active === true || /^active/i.test(String(v.status || ''))).length;
        verifiedVolunteers = scopedVols.filter(v => v.is_verified === true || v.kyc_status === 'verified' || /^(approved|verified)/i.test(String(v.status || ''))).length;
        doorsKnocked = scopedTele.reduce((s, t) => s + Number(t.doors_knocked || 0), 0);
        votersSurveyed = scopedTele.reduce((s, t) => s + Number(t.voters_surveyed || 0), 0);
        onlineVolunteers = scopedTele.filter(t => t.is_online === true).length;
        distanceCoveredKm = scopedTele.reduce((s, t) => s + Number(t.today_distance_km || 0), 0);
        supporterCount = scopedTele.reduce((s, t) => s + Number(t.supporter_count || 0), 0);
        oppositionCount = scopedTele.reduce((s, t) => s + Number(t.opposition_count || 0), 0);
        totalScheduledEvents = scopedActs.length;
        completedEvents = scopedActs.filter(a => String(a.status || '').toLowerCase() === 'completed').length;
        upcomingEvents = scopedActs.filter(a => ['scheduled', 'upcoming'].includes(String(a.status || '').toLowerCase())).length;
        totalEventTurnout = scopedActs.reduce((s, a) => s + Number(a.actual_turnout || 0), 0);
        totalManagers = 1;
        activeManagers = 1;
      } else {
        const [
          taskRes,
          teamRes,
          attRes,
          volRes,
          teleRes,
          activityRes,
          mgrRes
        ] = await Promise.all([
          safeQuery(`
            SELECT 
              COUNT(*) as total,
              COUNT(CASE WHEN status IN ('completed', 'approved', 'Completed', 'Approved') THEN 1 END) as completed,
              COUNT(CASE WHEN ((deadline::text IS NOT NULL AND deadline::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND deadline::timestamptz < CURRENT_TIMESTAMP) OR (due_date::text IS NOT NULL AND due_date::text ~ '^\\d{4}-\\d{2}-\\d{2}' AND due_date::timestamptz < CURRENT_TIMESTAMP)) AND status NOT IN ('completed', 'approved', 'Completed', 'Approved') THEN 1 END) as overdue
            FROM tasks
            WHERE ${candFilter}
              AND COALESCE(task_route, 'direct_volunteer') != 'scoped_mirror'
          `, isAll ? [] : [aliases]),
          safeQuery(`
            SELECT 
              COUNT(*) as total,
              COUNT(CASE WHEN status = 'Active' THEN 1 END) as active
            FROM scoped_team_members
            WHERE ${candFilter} ${zClause}
          `, isAll ? [] : queryParams),
          safeQuery(`
            SELECT COUNT(*) as total_checkins
            FROM attendance
            WHERE ${candFilter} ${dateSql.replace(/created_at/g, 'check_in_at')}
          `, isAll ? [] : [aliases]),
          safeQuery(`
            SELECT 
              COUNT(*) as total_registered,
              COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as new_this_week,
              COUNT(CASE WHEN assigned_booth IS NOT NULL AND TRIM(assigned_booth) <> '' THEN 1 END) as booth_assigned_count,
              COUNT(CASE WHEN COALESCE(is_active, true) = true OR status ILIKE 'active%' THEN 1 END) as active_count,
              COUNT(CASE WHEN COALESCE(is_verified, true) = true OR kyc_status = 'verified' OR status ILIKE 'approved%' OR status ILIKE 'verified%' THEN 1 END) as verified_count
            FROM volunteers
            WHERE ${candFilter} AND (is_deleted = false OR is_deleted IS NULL) ${zClause}
          `, isAll ? [] : queryParams),
          safeQuery(`
            SELECT 
              COUNT(DISTINCT vt.id) as total_telemetries,
              COUNT(DISTINCT CASE WHEN vt.is_online = true THEN vt.id END) as online_volunteers,
              COALESCE(SUM(vt.doors_knocked), 0) as doors_knocked,
              COALESCE(SUM(vt.voters_surveyed), 0) as voters_surveyed,
              COALESCE(SUM(vt.today_distance_km), 0) as distance_km,
              COALESCE(SUM(vt.supporter_count), 0) as supporter_count,
              COALESCE(SUM(vt.undecided_count), 0) as undecided_count,
              COALESCE(SUM(vt.opposition_count), 0) as opposition_count
            FROM volunteer_telemetries vt
            LEFT JOIN volunteers v ON (vt.volunteer_id = v.id OR (vt.name IS NOT NULL AND v.name IS NOT NULL AND vt.name = v.name))
            WHERE ${vtCandFilter} ${dateSql.replace(/created_at/g, 'vt.created_at')} ${vtZClause}
          `, isAll ? [] : queryParams),
          safeQuery(`
            SELECT 
              COUNT(*) as total_events,
              COUNT(CASE WHEN status IN ('Completed', 'completed') THEN 1 END) as completed_events,
              COUNT(CASE WHEN status IN ('Scheduled', 'scheduled', 'Upcoming', 'upcoming') THEN 1 END) as upcoming_events,
              COALESCE(SUM(actual_turnout), 0) as total_turnout,
              COALESCE(SUM(expected_turnout), 0) as expected_turnout
            FROM candidate_activities
            WHERE ${candFilter} ${dateSql} ${actZClause}
          `, isAll ? [] : queryParams),
          safeQuery(`
            SELECT 
              COUNT(DISTINCT manager_id) as total_managers,
              COUNT(DISTINCT CASE WHEN COALESCE(is_active, true) = true THEN manager_id END) as active_managers
            FROM campaign_manager_assignments
            WHERE ${candFilter}
          `, isAll ? [] : [aliases])
        ]);

        tasksTotal = parseInt(taskRes.rows[0]?.total || 0, 10);
        tasksCompleted = parseInt(taskRes.rows[0]?.completed || 0, 10);
        tasksOverdue = parseInt(taskRes.rows[0]?.overdue || 0, 10);
        teamTotal = parseInt(teamRes.rows[0]?.total || 0, 10);
        teamActive = parseInt(teamRes.rows[0]?.active || 0, 10);
        checkins = parseInt(attRes.rows[0]?.total_checkins || 0, 10);
        totalVolunteers = parseInt(volRes.rows[0]?.total_registered || 0, 10);
        newVolunteersThisWeek = parseInt(volRes.rows[0]?.new_this_week || 0, 10);
        boothAssignedVolunteers = parseInt(volRes.rows[0]?.booth_assigned_count || 0, 10);
        activeVolunteers = parseInt(volRes.rows[0]?.active_count || 0, 10);
        verifiedVolunteers = parseInt(volRes.rows[0]?.verified_count || 0, 10);
        doorsKnocked = parseInt(teleRes.rows[0]?.doors_knocked || 0, 10);
        votersSurveyed = parseInt(teleRes.rows[0]?.voters_surveyed || 0, 10);
        onlineVolunteers = parseInt(teleRes.rows[0]?.online_volunteers || 0, 10);
        distanceCoveredKm = parseFloat(teleRes.rows[0]?.distance_km || 0);
        supporterCount = parseInt(teleRes.rows[0]?.supporter_count || 0, 10);
        oppositionCount = parseInt(teleRes.rows[0]?.opposition_count || 0, 10);
        totalScheduledEvents = parseInt(activityRes.rows[0]?.total_events || 0, 10);
        completedEvents = parseInt(activityRes.rows[0]?.completed_events || 0, 10);
        upcomingEvents = parseInt(activityRes.rows[0]?.upcoming_events || 0, 10);
        totalEventTurnout = parseInt(activityRes.rows[0]?.total_turnout || 0, 10);
        totalManagers = parseInt(mgrRes.rows[0]?.total_managers || 0, 10);
        activeManagers = parseInt(mgrRes.rows[0]?.active_managers || 0, 10);
      }

      // 8. Total Booths strictly from Universal Electoral Data Hub (null when unmapped or sub-AC)
      let totalBooths = null;
      if (isAll) {
        const acBoothsRes = await safeQuery(`SELECT SUM(total_booths) as total_booths FROM electoral_acs;`, []);
        totalBooths = acBoothsRes.rows[0]?.total_booths != null ? parseInt(acBoothsRes.rows[0].total_booths, 10) : null;
      } else {
        const authScope = await electoralAnalyticsService.resolveAuthorizedDistrictsForUser(pool, req.user);
        if (!authScope.requiresVerification && !authScope.hasScopeConflict && ['PC', 'AC'].includes(authScope.scopeLevel) && authScope.acIds?.length > 0) {
          const acBoothsRes = await safeQuery(
            `SELECT SUM(total_booths) as total_booths FROM electoral_acs WHERE id = ANY($1::int[]);`,
            [authScope.acIds]
          );
          if (acBoothsRes.rows[0]?.total_booths != null) {
            totalBooths = parseInt(acBoothsRes.rows[0].total_booths, 10);
          }
        }
      }

      // Metrics calculation
      const taskCompletionRate = tasksTotal > 0 ? Math.round((tasksCompleted / tasksTotal) * 100) : 0;
      const teamMobilizationRate = teamTotal > 0 ? Math.round((teamActive / teamTotal) * 100) : 0;
      const volunteerTargetGoal = totalVolunteers;
      const boothAssignedPercent = totalBooths && totalBooths > 0 ? Math.round((boothAssignedVolunteers / totalBooths) * 100) : null;

      // Telemetry & Voter Outreach calculations
      const totalSentimentResponses = supporterCount + oppositionCount;
      const favorableSentimentPercent = totalSentimentResponses > 0 
        ? Math.round((supporterCount / totalSentimentResponses) * 100) 
        : 0;
      
      const totalContacted = doorsKnocked + votersSurveyed;
      const voterOutreachTarget = totalContacted > 0 ? totalContacted : 0;
      const outreachPercentCompleted = voterOutreachTarget > 0 ? Math.min(100, Math.round((totalContacted / voterOutreachTarget) * 100)) : 0;

      // Events / Programs calculations
      const eventCompletionPercent = totalScheduledEvents > 0 ? Math.round((completedEvents / totalScheduledEvents) * 100) : 0;

      // Deterministic overall campaign operational health score
      const taskWeight = taskCompletionRate * 0.4;
      const mobilizationWeight = teamMobilizationRate * 0.3;
      const volunteerWeight = (volunteerTargetGoal > 0 ? Math.min(100, Math.round((totalVolunteers / volunteerTargetGoal) * 100)) : 0) * 0.3;
      const overallHealthScore = Math.min(100, Math.round(taskWeight + mobilizationWeight + volunteerWeight));

      return res.json({
        success: true,
        candidateId: candId,
        data: {
          overallHealthScore,
          healthStatus: overallHealthScore >= 75 ? 'EXCELLENT' : overallHealthScore >= 45 ? 'GOOD' : 'NEEDS_ATTENTION',
          metrics: {
            tasksTotal,
            tasksCompleted,
            tasksOverdue,
            taskCompletionRate,
            teamTotal,
            teamActive,
            teamMobilizationRate,
            totalFieldCheckins: checkins
          },
          volunteers: {
            totalRegistered: totalVolunteers,
            newThisWeek: newVolunteersThisWeek,
            boothAssignedCount: boothAssignedVolunteers,
            boothAssignedPercent,
            activeCount: activeVolunteers,
            verifiedCount: verifiedVolunteers,
            verifiedPercent: totalVolunteers > 0 ? Math.round((verifiedVolunteers / totalVolunteers) * 100) : 0,
            dailyAverage: Math.max(0, Math.round(newVolunteersThisWeek / 7)),
            targetSignups: volunteerTargetGoal
          },
          voterOutreach: {
            totalContacted,
            contactedThisWeek: votersSurveyed,
            totalHouseholdsVisited: doorsKnocked,
            targetGoal: voterOutreachTarget,
            percentCompleted: outreachPercentCompleted,
            favorableSentimentPercent,
            overallCoveragePercent: voterOutreachTarget > 0 ? Math.min(100, Math.round((totalContacted / voterOutreachTarget) * 100)) : 0
          },
          events: {
            totalScheduled: totalScheduledEvents,
            completedCount: completedEvents,
            upcomingCount: upcomingEvents,
            completionRatePercent: eventCompletionPercent,
            totalAttendance: totalEventTurnout,
            pledgeCardsCollected: supporterCount,
            averageAttendancePerEvent: completedEvents > 0 ? Math.round(totalEventTurnout / completedEvents) : 0
          },
          managers: {
            totalManagers,
            activeManagers
          },
          campaignVelocity: {
            daysToPolling: null,
            compositeIndex: overallHealthScore,
            boothsCovered: boothAssignedVolunteers,
            totalBooths: totalBooths,
            boothCoveragePercent: boothAssignedPercent,
            pollingDate: null
          },
          fieldActivity: {
            totalVolunteers: totalVolunteers,
            onlineVolunteers,
            doorsKnocked,
            votersSurveyed,
            distanceCoveredKm: Number(distanceCoveredKm.toFixed(2))
          }
        }
      });
    } catch (err) {
      console.error('[Performance Campaign] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to compute campaign performance' });
    }
  });

  /**
   * GET /api/performance/recent-volunteers
   * Returns real volunteer records from PostgreSQL for the candidate
   */
  app.get('/api/performance/recent-volunteers', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;
      const { timeRange, zone, dateSql, queryParams, zClause } = parseTimeAndZone(req, aliases);
      const isAll = candId === 'all';

      const query = `
        SELECT 
          id, 
          name, 
          phone, 
          assigned_booth as booth, 
          ward,
          assigned_area,
          region,
          constituency_name,
          manager_id,
          reporting_manager_id,
          channel,
          role_interest as "roleInterest", 
          status,
          TO_CHAR(COALESCE(created_at, CURRENT_TIMESTAMP), 'YYYY-MM-DD HH24:MI') as time_ago
        FROM volunteers
        WHERE ${isAll ? '1=1' : 'candidate_id = ANY($1::text[])'} AND (is_deleted = false OR is_deleted IS NULL)
        ${dateSql}
        ${zClause}
        ORDER BY created_at DESC
        LIMIT 100;
      `;
      const dbRes = await safeQuery(query, isAll ? [] : queryParams);
      const scopedData = filterRowsForSubAcCm(mgrCtx, dbRes.rows || [], (v) => ({
        ward: v.ward || '',
        assigned_booth: v.booth || '',
        zone: v.region || '',
        ac_name: v.constituency_name || '',
        location: v.assigned_area || ''
      })).slice(0, 50);
      return res.json({
        success: true,
        candidateId: candId,
        timeRange,
        zone,
        data: scopedData
      });
    } catch (err) {
      console.error('[Performance Volunteers Feed] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch volunteer feed' });
    }
  });

  /**
   * GET /api/performance/activities
   * Returns real campaign activities/events from PostgreSQL for the candidate
   */
  app.get('/api/performance/activities', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases, mgrCtx } = access;
      const { timeRange, zone, dateSql, queryParams, actZClause } = parseTimeAndZone(req, aliases);

      const isAll = candId === 'all';
      const whereClause = isAll ? 'WHERE 1=1' : 'WHERE candidate_id = ANY($1::text[])';
      const queryParamsForAct = isAll ? [] : queryParams;

      const query = `
        SELECT 
          a.id,
          a.candidate_id,
          a.title,
          a.type,
          a.status,
          COALESCE(a.date, TO_CHAR(COALESCE(a.created_at, CURRENT_TIMESTAMP), 'YYYY-MM-DD')) as date,
          a.time as time,
          a.venue as venue,
          COALESCE(a.actual_turnout, 0) as "actualTurnout",
          a.expected_turnout as "expectedTurnout",
          a.permits_approved as "permitsApproved",
          c.candidate_name,
          c.party_name,
          c.constituency_name
        FROM candidate_activities a
        LEFT JOIN candidates c ON (c.id = a.candidate_id OR c.user_id = a.candidate_id)
        ${whereClause}
        ORDER BY a.created_at DESC;
      `;
      const dbRes = await safeQuery(query, queryParamsForAct);
      const scopedActs = filterRowsForSubAcCm(mgrCtx, dbRes.rows || [], (a) => ({
        location: a.venue || ''
      }));
      return res.json({
        success: true,
        candidateId: candId,
        timeRange,
        zone,
        data: scopedActs
      });
    } catch (err) {
      console.error('[Performance Activities] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch activities' });
    }
  });

  /**
   * GET /api/performance/trends
   * Historical activity trends for chart rendering
   */
  app.get('/api/performance/trends', requireAuth, async (req, res) => {
    try {
      const access = await checkCandidateAccess(req, res);
      if (!access) return;
      const { candId, aliases } = access;

      const isAll = candId === 'all';
      const trendQuery = `
        SELECT 
          TO_CHAR(check_in_at, 'YYYY-MM-DD') as date_str,
          COUNT(*) as checkins_count
        FROM attendance
        WHERE ${isAll ? '1=1' : 'candidate_id = ANY($1::text[])'}
          AND check_in_at >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY TO_CHAR(check_in_at, 'YYYY-MM-DD')
        ORDER BY date_str ASC;
      `;

      const dbRes = await safeQuery(trendQuery, isAll ? [] : [aliases]);
      const trends = dbRes.rows || [];

      return res.json({
        success: true,
        candidateId: candId,
        data: trends
      });
    } catch (err) {
      console.error('[Performance Trends] Error:', err);
      return res.status(500).json({ success: false, error: 'Failed to compute trends' });
    }
  });
}

export default setupPerformanceRoutes;
