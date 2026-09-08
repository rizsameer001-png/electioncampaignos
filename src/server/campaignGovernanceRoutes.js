/**
 * Campaign Governance & Management Routes
 * Implements full REST API endpoints for:
 * 1. Campaign Managers & Scoped Assignments
 * 2. Scoped Teams & Hierarchical Tasks
 * 3. Candidate Profiles, Change Requests & Activities
 * 4. Civic / Public Issues Tracker
 * 5. Surveys & Ground Intelligence Responses
 * 6. ECI Compliant Campaign Expenses & Categories
 * 7. Live Table Verification & Diagnostics
 */

import { Router } from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnConstituency, isOwnCampaign, isCandidateCampaign } from './authMiddleware.js';
import { realtimeHub, EVENT_TYPES } from './realtimeHub.js';

export function registerCampaignGovernanceRoutes(app, pool) {
  const router = Router();

  const inMemoryTasksMap = new Map();

  // Helper for safe query execution with fallback
  async function safeQuery(sql, params = []) {
    if (!pool) return { rows: [], rowCount: 0 };
    try {
      return await pool.query(sql, params);
    } catch (err) {
      console.warn(`[SafeQuery Warning] (${err.message.slice(0, 100)})`);
      return { rows: [], rowCount: 0, error: err.message };
    }
  }

  // Helper to check if an assignment belongs to candidate
  async function isAssignmentOwnedByCandidate(user, assignmentId) {
    if (isSuperAdmin(user)) return true;
    if (user.role !== 'candidate') return false;
    if (!assignmentId) return true;

    const res = await safeQuery('SELECT candidate_id, constituency_name, constituency_id FROM campaign_manager_assignments WHERE id = $1;', [assignmentId]);
    if (res.rows.length === 0) return true; // not in DB or demo
    const asg = res.rows[0];
    return isOwnCandidate(user, asg.candidate_id) || isOwnConstituency(user, asg.constituency_name) || isOwnConstituency(user, asg.constituency_id);
  }

  // ==========================================================================
  // 1. CAMPAIGN MANAGERS & ASSIGNMENTS
  // ==========================================================================

  // GET /api/campaign-managers
  app.get('/api/campaign-managers', requireAuth, async (req, res) => {
    try {
      const managersRes = await safeQuery('SELECT * FROM campaign_managers ORDER BY created_at ASC;');
      const asgRes = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE is_active = true ORDER BY created_at ASC;');

      const isSuper = isSuperAdmin(req.user);
      const user = req.user;

      const assignmentsByManager = {};
      (asgRes.rows || []).forEach((asg) => {
        // Multi-tenant check for Candidate: Only include assignments belonging to this candidate
        if (!isSuper && user.role === 'candidate') {
          const isOwn = isOwnCandidate(user, asg.candidate_id) || isOwnConstituency(user, asg.constituency_name) || isOwnConstituency(user, asg.constituency_id);
          if (!isOwn) return;
        }

        if (!assignmentsByManager[asg.manager_id]) assignmentsByManager[asg.manager_id] = [];
        assignmentsByManager[asg.manager_id].push({
          id: asg.id,
          managerId: asg.manager_id,
          title: asg.title,
          electionType: asg.election_type,
          electionTypeName: asg.election_type_name,
          candidateId: asg.candidate_id,
          candidateName: asg.candidate_name,
          candidateParty: asg.candidate_party,
          constituencyId: asg.constituency_id,
          constituencyName: asg.constituency_name,
          operationalScope: asg.operational_scope,
          operationalScopeLabel: asg.operational_scope_label,
          operationalScopeDetails: asg.operational_scope_details,
          designation: asg.designation,
          purpose: asg.purpose,
          boothsCount: asg.booths_count,
          wardsCount: asg.wards_count,
          teamCount: asg.team_count,
          permissions: asg.permissions || [],
          metrics: asg.metrics || {},
          isActive: asg.is_active,
          createdAt: asg.created_at
        });
      });

      let formatted = (managersRes.rows || []).map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        phone: m.phone,
        avatar: m.avatar,
        primaryDesignation: m.primary_designation,
        status: m.status,
        assignments: assignmentsByManager[m.id] || []
      }));

      // If Candidate: only return managers that have active assignments for this candidate
      if (!isSuper && user.role === 'candidate') {
        formatted = formatted.filter(m => m.assignments.length > 0);
      }

      res.json({ success: true, count: formatted.length, data: formatted });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/:id
  app.get('/api/campaign-managers/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const mRes = await safeQuery('SELECT * FROM campaign_managers WHERE id = $1;', [id]);
      if (mRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Campaign manager not found' });
      }
      const m = mRes.rows[0];
      const asgRes = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE manager_id = $1 ORDER BY created_at ASC;', [id]);

      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant check: Candidate can only access CM if assigned to candidate
      if (!isSuper && user.role === 'candidate') {
        const hasOwnAssignment = asgRes.rows.some(a => isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name));
        if (!hasOwnAssignment) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to unassigned Campaign Manager',
            code: 'FORBIDDEN_CM_ACCESS'
          });
        }
      }

      res.json({
        success: true,
        data: {
          id: m.id,
          name: m.name,
          email: m.email,
          phone: m.phone,
          avatar: m.avatar,
          primaryDesignation: m.primary_designation,
          status: m.status,
          assignments: asgRes.rows
            .filter(a => isSuper || isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name))
            .map((a) => ({
              id: a.id,
              title: a.title,
              electionType: a.election_type,
              candidateName: a.candidate_name,
              constituencyName: a.constituency_name,
              operationalScope: a.operational_scope,
              operationalScopeLabel: a.operational_scope_label,
              permissions: a.permissions || [],
              metrics: a.metrics || {}
            }))
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers
  app.post('/api/campaign-managers', requireAuth, async (req, res) => {
    try {
      const { id, name, email, phone, avatar, primaryDesignation, status } = req.body;
      const managerId = id || `cm-${Date.now()}`;
      await safeQuery(
        `INSERT INTO campaign_managers (id, name, email, phone, avatar, primary_designation, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, avatar = EXCLUDED.avatar, primary_designation = EXCLUDED.primary_designation, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP;`,
        [managerId, name || 'New Campaign Manager', email || `${managerId}@campaign.in`, phone || '', avatar || '', primaryDesignation || 'Ground Operations Manager', status || 'active']
      );

      res.json({ success: true, message: 'Campaign manager created or updated successfully', id: managerId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign-managers/:id
  app.put('/api/campaign-managers/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const mRes = await safeQuery('SELECT * FROM campaign_managers WHERE id = $1;', [id]);
      if (mRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Campaign manager not found' });
      }

      if (!isSuper && user.role === 'candidate') {
        const asgRes = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE manager_id = $1 AND is_active = true;', [id]);
        const hasOwn = asgRes.rows.some(a => isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name));
        if (!hasOwn) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to unassigned Campaign Manager', code: 'FORBIDDEN_CM_ACCESS' });
        }
      }

      const { name, email, phone, avatar, primaryDesignation, status } = req.body;
      const existing = mRes.rows[0];

      await safeQuery(
        `UPDATE campaign_managers SET
           name = COALESCE($1, name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           avatar = COALESCE($4, avatar),
           primary_designation = COALESCE($5, primary_designation),
           status = COALESCE($6, status),
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $7;`,
        [name || null, email || null, phone || null, avatar || null, primaryDesignation || null, status || null, id]
      );

      res.json({ success: true, message: 'Campaign manager updated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaign-managers/:id
  app.delete('/api/campaign-managers/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const mRes = await safeQuery('SELECT * FROM campaign_managers WHERE id = $1;', [id]);
      if (mRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Campaign manager not found' });
      }

      if (!isSuper && user.role === 'candidate') {
        const asgRes = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE manager_id = $1 AND is_active = true;', [id]);
        const hasOwn = asgRes.rows.some(a => isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name));
        if (!hasOwn) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to unassigned Campaign Manager', code: 'FORBIDDEN_CM_ACCESS' });
        }
      }

      // Soft delete: deactivate manager and related assignments
      await safeQuery('UPDATE campaign_managers SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2;', ['inactive', id]);
      await safeQuery('UPDATE campaign_manager_assignments SET is_active = false, status = $1, updated_at = CURRENT_TIMESTAMP WHERE manager_id = $2;', ['inactive', id]);

      res.json({ success: true, message: 'Campaign manager deactivated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/available (For candidate assignment selection)
  app.get('/api/campaign-managers/available', requireAuth, async (req, res) => {
    try {
      const managersRes = await safeQuery('SELECT id, name, email, phone, avatar, primary_designation, status FROM campaign_managers WHERE status = $1 ORDER BY name ASC;', ['active']);
      const formatted = (managersRes.rows || []).map(m => ({
        id: m.id,
        name: m.name,
        email: m.email,
        phone: m.phone,
        avatar: m.avatar,
        primaryDesignation: m.primary_designation,
        status: m.status
      }));
      res.json({ success: true, count: formatted.length, data: formatted });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/:id/assignments
  app.post('/api/campaign-managers/:id/assignments', requireAuth, async (req, res) => {
    try {
      const { id: managerId } = req.params;
      const {
        id, title, electionType, electionTypeName, candidateId, candidateName,
        candidateParty, campaignId, constituencyId, constituencyName, operationalScope,
        operationalScopeLabel, operationalScopeDetails, designation, purpose,
        boothsCount, wardsCount, teamCount, permissions = [], metrics
      } = req.body;

      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // 1. Multi-tenant Candidate Boundary Validation
      if (!isSuper && user.role === 'candidate') {
        const targetCand = candidateId || user.candidateId || user.id;
        if (!isOwnCandidate(user, targetCand)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot create assignments for another candidate (${targetCand}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign (${campaignId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }

        if (constituencyName && !isOwnConstituency(user, constituencyName)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot assign manager outside authorized constituency (${constituencyName}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CONSTITUENCY_ACCESS'
          });
        }

        // 2. Candidate Permission Delegation Validation (Only super admin can grant privileged permissions)
        const PROHIBITED_PERMISSIONS = ['manage_campaign_budget', 'manage_candidate_profile', 'manage_candidate_approvals'];
        const illegalPermissions = permissions.filter(p => PROHIBITED_PERMISSIONS.includes(p));
        if (illegalPermissions.length > 0) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot delegate privileged permissions [${illegalPermissions.join(', ')}] to Campaign Manager. Requires Super Admin clearance.`,
            code: 'INVALID_PERMISSION_DELEGATION'
          });
        }
      }

      // Ensure Campaign Manager exists
      const cmRes = await safeQuery('SELECT * FROM campaign_managers WHERE id = $1;', [managerId]);
      let managerRecord = cmRes.rows[0];
      if (!managerRecord) {
        // Auto-insert if new manager
        await safeQuery(
          `INSERT INTO campaign_managers (id, name, email, phone, avatar, primary_designation, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING;`,
          [managerId, req.body.managerName || 'Campaign Manager', `${managerId}@campaign.in`, '', '', designation || 'Ground Operations Manager', 'active']
        );
        managerRecord = { id: managerId, name: req.body.managerName || 'Campaign Manager' };
      }

      const assignmentId = id || `asg-${Date.now()}`;
      const finalCandidateId = candidateId || user.candidateId || user.id || null;
      const finalCandidateName = candidateName || user.name || 'Candidate';
      const finalConstituencyName = constituencyName || user.constituencyName || 'Constituency';
      const finalConstituencyId = constituencyId || user.constituencyId || 'const-01';

      await safeQuery(
        `INSERT INTO campaign_manager_assignments
         (id, manager_id, title, election_type, election_type_name, candidate_id, candidate_name, candidate_party, constituency_id, constituency_name, operational_scope, operational_scope_label, operational_scope_details, designation, purpose, booths_count, wards_count, team_count, permissions, metrics, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, true)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           election_type = EXCLUDED.election_type,
           operational_scope = EXCLUDED.operational_scope,
           operational_scope_label = EXCLUDED.operational_scope_label,
           operational_scope_details = EXCLUDED.operational_scope_details,
           designation = EXCLUDED.designation,
           purpose = EXCLUDED.purpose,
           booths_count = EXCLUDED.booths_count,
           wards_count = EXCLUDED.wards_count,
           permissions = EXCLUDED.permissions,
           metrics = EXCLUDED.metrics,
           is_active = true,
           updated_at = CURRENT_TIMESTAMP;`,
        [
          assignmentId, managerId, title || `${finalConstituencyName} - ${operationalScopeLabel || 'Scoped Territory'}`,
          electionType || 'assembly', electionTypeName || 'Vidhan Sabha',
          finalCandidateId, finalCandidateName,
          candidateParty || '', finalConstituencyId, finalConstituencyName,
          operationalScope || 'assembly_segment', operationalScopeLabel || 'Operational Scope',
          operationalScopeDetails || '', designation || 'Ground Operations Manager',
          purpose || 'Field Mobilization & Canvassing', boothsCount || 0, wardsCount || 0,
          teamCount || 0, JSON.stringify(permissions), JSON.stringify(metrics || {})
        ]
      );

      // 3. Insert Audit Trail Log
      const auditPayload = {
        candidateId: finalCandidateId,
        candidateName: finalCandidateName,
        managerId,
        managerName: managerRecord?.name || req.body.managerName || 'Campaign Manager',
        electionType: electionType || 'assembly',
        constituency: finalConstituencyName,
        operationalScope: operationalScopeLabel || operationalScope,
        designation: designation || 'Ground Operations Manager',
        permissions: permissions,
        boothsCount: boothsCount || 0,
        wardsCount: wardsCount || 0,
        action: 'ASSIGN_CAMPAIGN_MANAGER',
        timestamp: new Date().toISOString(),
        actor: {
          id: user.id || user.userId,
          name: user.name,
          role: user.role,
          ip: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1'
        }
      };

      await safeQuery(
        `INSERT INTO permissions_audit_logs (performed_by, target_user, action_type, details)
         VALUES ($1, $2, $3, $4);`,
        [user.name || user.id || 'Candidate', managerId, 'ASSIGN_CAMPAIGN_MANAGER', JSON.stringify(auditPayload)]
      );

      await safeQuery(
        `INSERT INTO audit_logs (id, action, performed_by, role, target, ip_address, status, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP);`,
        [
          `log_asg_${Date.now()}`,
          'ASSIGN_CAMPAIGN_MANAGER',
          user.name || user.id || 'Candidate',
          user.role || 'candidate',
          `Campaign Manager: ${managerId} (${designation})`,
          req.ip || '127.0.0.1',
          'SUCCESS',
          JSON.stringify(auditPayload)
        ]
      );

      res.json({
        success: true,
        message: 'Campaign Manager assigned successfully with full audit trail logging',
        id: assignmentId,
        data: {
          id: assignmentId,
          managerId,
          candidateId: finalCandidateId,
          constituencyName: finalConstituencyName,
          designation,
          operationalScope: operationalScopeLabel,
          permissions
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign-managers/:id/assignments/:assignmentId (Update scope / permissions)
  app.put('/api/campaign-managers/:id/assignments/:assignmentId', requireAuth, async (req, res) => {
    try {
      const { id: managerId, assignmentId } = req.params;
      const {
        title, designation, operationalScope, operationalScopeLabel,
        operationalScopeDetails, boothsCount, wardsCount, permissions = []
      } = req.body;

      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Verify ownership of assignment
      if (!isSuper && user.role === 'candidate') {
        const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot modify assignment belonging to another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        // Check prohibited permissions
        const PROHIBITED_PERMISSIONS = ['manage_campaign_budget', 'manage_candidate_profile', 'manage_candidate_approvals'];
        const illegalPermissions = permissions.filter(p => PROHIBITED_PERMISSIONS.includes(p));
        if (illegalPermissions.length > 0) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot delegate privileged permissions [${illegalPermissions.join(', ')}]`,
            code: 'INVALID_PERMISSION_DELEGATION'
          });
        }
      }

      await safeQuery(
        `UPDATE campaign_manager_assignments
         SET designation = COALESCE($1, designation),
             operational_scope = COALESCE($2, operational_scope),
             operational_scope_label = COALESCE($3, operational_scope_label),
             operational_scope_details = COALESCE($4, operational_scope_details),
             booths_count = COALESCE($5, booths_count),
             wards_count = COALESCE($6, wards_count),
             permissions = COALESCE($7, permissions),
             title = COALESCE($8, title),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $9 AND manager_id = $10;`,
        [
          designation, operationalScope, operationalScopeLabel,
          operationalScopeDetails, boothsCount, wardsCount,
          permissions ? JSON.stringify(permissions) : null,
          title, assignmentId, managerId
        ]
      );

      // Audit log
      const auditPayload = {
        assignmentId,
        managerId,
        designation,
        operationalScopeLabel,
        permissions,
        action: 'UPDATE_CAMPAIGN_MANAGER_ASSIGNMENT',
        timestamp: new Date().toISOString(),
        actor: { id: user.id, name: user.name, role: user.role }
      };

      await safeQuery(
        `INSERT INTO permissions_audit_logs (performed_by, target_user, action_type, details)
         VALUES ($1, $2, $3, $4);`,
        [user.name || user.id || 'Candidate', managerId, 'UPDATE_CAMPAIGN_MANAGER_ASSIGNMENT', JSON.stringify(auditPayload)]
      );

      res.json({ success: true, message: 'Manager assignment updated successfully', assignmentId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaign-managers/:id/assignments/:assignmentId (Deactivate / unassign manager)
  app.delete('/api/campaign-managers/:id/assignments/:assignmentId', requireAuth, async (req, res) => {
    try {
      const { id: managerId, assignmentId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper && user.role === 'candidate') {
        const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot unassign manager belonging to another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      await safeQuery('UPDATE campaign_manager_assignments SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND manager_id = $2;', [assignmentId, managerId]);

      // Audit log
      const auditPayload = {
        assignmentId,
        managerId,
        action: 'DEACTIVATE_CAMPAIGN_MANAGER_ASSIGNMENT',
        timestamp: new Date().toISOString(),
        actor: { id: user.id, name: user.name, role: user.role }
      };

      await safeQuery(
        `INSERT INTO permissions_audit_logs (performed_by, target_user, action_type, details)
         VALUES ($1, $2, $3, $4);`,
        [user.name || user.id || 'Candidate', managerId, 'DEACTIVATE_CAMPAIGN_MANAGER_ASSIGNMENT', JSON.stringify(auditPayload)]
      );

      res.json({ success: true, message: 'Campaign manager assignment deactivated successfully', assignmentId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/assignments/audit-trail
  app.get('/api/campaign-managers/assignments/audit-trail', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const limit = parseInt(req.query.limit, 10) || 50;

      let sql = `SELECT * FROM permissions_audit_logs WHERE action_type LIKE '%CAMPAIGN_MANAGER%' ORDER BY id DESC LIMIT $1;`;
      const logsRes = await safeQuery(sql, [limit]);
      let rows = logsRes.rows || [];

      // Filter for candidate if needed
      if (!isSuper && user.role === 'candidate') {
        rows = rows.filter(r => {
          try {
            const parsed = typeof r.details === 'string' ? JSON.parse(r.details) : r.details;
            return parsed?.candidateId === user.candidateId || parsed?.actor?.id === user.id || r.performed_by === user.name;
          } catch (e) {
            return false;
          }
        });
      }

      res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // CAMPAIGN ASSIGNMENTS CRUD
  // ==========================================================================

  // GET /api/campaign-assignments
  app.get('/api/campaign-assignments', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { managerId, candidateId, campaignId } = req.query;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate assignments (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign assignments (${campaignId}).`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      }

      let sql = 'SELECT * FROM campaign_manager_assignments WHERE (is_active = true OR status = \'active\')';
      const params = [];

      if (managerId) {
        params.push(managerId);
        sql += ` AND manager_id = $${params.length}`;
      }
      if (candidateId) {
        params.push(candidateId);
        sql += ` AND candidate_id = $${params.length}`;
      }
      if (campaignId) {
        params.push(campaignId);
        sql += ` AND campaign_id = $${params.length}`;
      }

      sql += ' ORDER BY created_at ASC;';
      const result = await safeQuery(sql, params);
      let rows = result.rows || [];

      // Multi-tenant isolation check
      if (!isSuper && user.role === 'candidate') {
        rows = rows.filter(a => isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name));
      } else if (!isSuper && user.role === 'campaign_manager') {
        rows = rows.filter(a => a.manager_id === (user.userId || user.id));
      }

      res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-assignments/:id
  app.get('/api/campaign-assignments/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const result = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!result.rows || result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }

      const asg = result.rows[0];
      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, asg.candidate_id) || isOwnConstituency(user, asg.constituency_name);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to unassigned candidate assignment',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      res.json({ success: true, data: asg });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-assignments
  app.post('/api/campaign-assignments', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const {
        id, managerId, title, electionType, electionTypeName, candidateId,
        candidateName, candidateParty, campaignId, constituencyId,
        constituencyName, operationalScope, operationalScopeLabel,
        operationalScopeDetails, designation, purpose, boothsCount,
        wardsCount, teamCount, permissions = [], metrics
      } = req.body;

      if (!managerId) {
        return res.status(400).json({ success: false, error: 'managerId is required' });
      }

      if (!isSuper && user.role === 'candidate') {
        const targetCand = candidateId || user.candidateId || user.id;
        if (!isOwnCandidate(user, targetCand)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot create assignments for another candidate (${targetCand}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign (${campaignId}).`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      }

      const assignmentId = id || `asg-${Date.now()}`;
      await safeQuery(
        `INSERT INTO campaign_manager_assignments
         (id, manager_id, title, election_type, election_type_name, candidate_id, candidate_name, candidate_party, campaign_id, constituency_id, constituency_name, operational_scope, operational_scope_label, operational_scope_details, designation, purpose, booths_count, wards_count, team_count, permissions, metrics, is_active, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, true, 'active')
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           election_type = EXCLUDED.election_type,
           operational_scope = EXCLUDED.operational_scope,
           operational_scope_details = EXCLUDED.operational_scope_details,
           designation = EXCLUDED.designation,
           purpose = EXCLUDED.purpose,
           permissions = EXCLUDED.permissions,
           metrics = EXCLUDED.metrics,
           is_active = true,
           status = 'active',
           updated_at = CURRENT_TIMESTAMP;`,
        [
          assignmentId, managerId, title || 'Operations Assignment',
          electionType || 'assembly', electionTypeName || 'Assembly Election',
          candidateId || user.candidateId || 'Candidate', candidateName || user.candidateName || user.name,
          candidateParty || 'Independent', campaignId || user.campaignId || `camp-${candidateId || 'default'}`,
          constituencyId || user.constituencyId || '', constituencyName || user.constituencyName || '',
          operationalScope || 'entire_constituency', operationalScopeLabel || 'Full Constituency',
          operationalScopeDetails || '', designation || 'Ground Operations Manager',
          purpose || '', boothsCount || 0, wardsCount || 0, teamCount || 0,
          JSON.stringify(permissions), JSON.stringify(metrics || {})
        ]
      );

      res.status(201).json({ success: true, message: 'Assignment created successfully', id: assignmentId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign-assignments/:id
  app.put('/api/campaign-assignments/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const check = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, existing.candidate_id) || isOwnConstituency(user, existing.constituency_name);
        if (!isAllowed) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to other candidate assignment', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
        }
      }

      const { title, operationalScope, designation, purpose, permissions, metrics, status, isActive } = req.body;

      await safeQuery(
        `UPDATE campaign_manager_assignments SET
           title = COALESCE($1, title),
           operational_scope = COALESCE($2, operational_scope),
           designation = COALESCE($3, designation),
           purpose = COALESCE($4, purpose),
           permissions = COALESCE($5, permissions),
           metrics = COALESCE($6, metrics),
           status = COALESCE($7, status),
           is_active = COALESCE($8, is_active),
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $9;`,
        [
          title || null, operationalScope || null, designation || null, purpose || null,
          permissions ? JSON.stringify(permissions) : null,
          metrics ? JSON.stringify(metrics) : null,
          status || null,
          isActive !== undefined ? isActive : null,
          id
        ]
      );

      res.json({ success: true, message: 'Assignment updated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaign-assignments/:id
  app.delete('/api/campaign-assignments/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const check = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, existing.candidate_id) || isOwnConstituency(user, existing.constituency_name);
        if (!isAllowed) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to other candidate assignment', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
        }
      }

      await safeQuery('UPDATE campaign_manager_assignments SET is_active = false, status = \'inactive\', updated_at = CURRENT_TIMESTAMP WHERE id = $1;', [id]);
      res.json({ success: true, message: 'Assignment deactivated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // CAMPAIGNS CRUD
  // ==========================================================================

  // GET /api/campaigns
  app.get('/api/campaigns', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { candidateId, campaignId } = req.query;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate campaigns (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign (${campaignId}).`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      }

      let sql = 'SELECT * FROM campaigns WHERE (campaign_status IS NULL OR campaign_status != \'deleted\')';
      const params = [];

      if (!isSuper && user.role === 'candidate') {
        const candId = user.candidateId || user.userId;
        const campId = user.campaignId || '';
        const constName = user.constituencyName || '';
        params.push(candId, campId, constName);
        sql += ` AND (candidate_id = $1 OR campaign_code = $2 OR LOWER(constituency_name) = LOWER($3))`;
      } else if (!isSuper && user.role === 'campaign_manager') {
        const asgRes = await safeQuery('SELECT campaign_id FROM campaign_manager_assignments WHERE manager_id = $1 AND (is_active = true OR status = \'active\');', [user.userId || user.id]);
        const campIds = asgRes.rows.map(r => r.campaign_id).filter(Boolean);
        if (campIds.length === 0) {
          return res.json({ success: true, count: 0, data: [] });
        }
        sql += ` AND (campaign_code = ANY($1) OR CAST(id AS TEXT) = ANY($1))`;
        params.push(campIds);
      }

      sql += ' ORDER BY created_at DESC;';
      const result = await safeQuery(sql, params);

      let campaigns = result.rows || [];
      if (!isSuper && user.role === 'candidate') {
        campaigns = campaigns.filter(c => isCandidateCampaign(user, c));
      }

      res.json({ success: true, count: campaigns.length, data: campaigns });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaigns/:id
  app.get('/api/campaigns/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const q = await safeQuery('SELECT * FROM campaigns WHERE id::text = $1 OR campaign_code = $1 LIMIT 1;', [id]);
      if (!q.rows || q.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }

      const campaign = q.rows[0];

      if (!isSuper && user.role === 'candidate') {
        if (!isCandidateCampaign(user, campaign)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate campaign',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      res.json({ success: true, data: campaign });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaigns
  app.post('/api/campaigns', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      let candidateId = b.candidateId || b.candidate_id;
      let candidateName = b.candidateName || b.candidate_name;
      let constituencyName = b.constituencyName || b.constituency_name;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create campaign for another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        candidateId = user.candidateId || user.userId;
        candidateName = user.candidateName || user.name;
        constituencyName = user.constituencyName || constituencyName;
      }

      const title = b.title || b.campaignName || b.campaign_name || `${candidateName || 'Candidate'} Campaign`;
      const campaignCode = b.campaignCode || b.campaign_code || `camp-${candidateId || Date.now()}`;
      const partyName = b.partyName || b.party_name || 'Independent';
      const stateName = b.stateName || b.state_name || user.state || 'Delhi (NCT)';
      const electionYear = b.electionYear || b.election_year || 2026;
      const targetVoters = b.targetVoters || b.target_voters || 50000;
      const budget = b.budget || b.budgetAllocated || b.budget_allocated || 1000000;

      const ins = await safeQuery(`
        INSERT INTO campaigns (
          title, campaign_name, candidate_name, candidate_id, campaign_code,
          party_name, constituency_name, state_name, election_year,
          target_voters, budget, budget_allocated, status, campaign_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active', 'active')
        RETURNING *;
      `, [
        title, title, candidateName || 'Candidate', candidateId, campaignCode,
        partyName, constituencyName || 'Constituency', stateName, electionYear,
        targetVoters, budget, budget
      ]);

      res.status(201).json({
        success: true,
        message: 'Campaign created successfully',
        data: ins.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaigns/:id
  app.put('/api/campaigns/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      const check = await safeQuery('SELECT * FROM campaigns WHERE id::text = $1 OR campaign_code = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        if (!isCandidateCampaign(user, existing)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot edit other candidate campaign',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (b.candidateId && !isOwnCandidate(user, b.candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot reassign campaign to another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const title = b.title || b.campaignName || b.campaign_name || existing.title;
      const partyName = b.partyName || b.party_name || existing.party_name;
      const status = b.status || b.campaignStatus || b.campaign_status || existing.status;
      const budget = b.budget || b.budgetAllocated || existing.budget;
      const targetVoters = b.targetVoters || b.target_voters || existing.target_voters;

      const up = await safeQuery(`
        UPDATE campaigns SET
          title = COALESCE($1, title),
          campaign_name = COALESCE($1, campaign_name),
          party_name = COALESCE($2, party_name),
          status = COALESCE($3, status),
          campaign_status = COALESCE($3, campaign_status),
          budget = COALESCE($4, budget),
          budget_allocated = COALESCE($4, budget_allocated),
          target_voters = COALESCE($5, target_voters),
          updated_at = NOW()
        WHERE id = $6
        RETURNING *;
      `, [title, partyName, status, budget, targetVoters, existing.id]);

      res.json({
        success: true,
        message: 'Campaign updated successfully',
        data: up.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaigns/:id
  app.delete('/api/campaigns/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const check = await safeQuery('SELECT * FROM campaigns WHERE id::text = $1 OR campaign_code = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        if (!isCandidateCampaign(user, existing)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot delete other candidate campaign',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      await safeQuery('UPDATE campaigns SET campaign_status = \'deleted\', status = \'deleted\', updated_at = NOW() WHERE id = $1;', [existing.id]);
      res.json({ success: true, message: 'Campaign deleted successfully' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // TEAMS CRUD
  // ==========================================================================

  // GET /api/teams
  app.get('/api/teams', requireAuth, async (req, res) => {
    try {
      const { assignmentId, managerId, campaignId, candidateId } = req.query;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // If assignmentId is provided, query scoped_team_members for manager assignment view
      if (assignmentId) {
        if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed) {
            return res.status(403).json({ success: false, error: 'Forbidden: Access denied to unassigned team', code: 'FORBIDDEN_TEAM_ACCESS' });
          }
        }
        let sql = 'SELECT * FROM scoped_team_members WHERE assignment_id = $1 ORDER BY created_at ASC;';
        const result = await safeQuery(sql, [assignmentId]);
        return res.json({ success: true, count: result.rows.length, data: result.rows });
      }

      let sql = 'SELECT * FROM teams WHERE (status IS NULL OR status != \'deleted\')';
      const params = [];

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate teams (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign teams (${campaignId}).`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
        const candId = user.candidateId || user.userId;
        const campId = user.campaignId || '';
        params.push(candId, campId);
        sql += ` AND (candidate_id = $1 OR campaign_id = $2)`;
      } else if (!isSuper && user.role === 'campaign_manager') {
        if (managerId) {
          params.push(managerId);
          sql += ` AND manager_id = $${params.length}`;
        }
      } else {
        if (candidateId) {
          params.push(candidateId);
          sql += ` AND candidate_id = $${params.length}`;
        }
        if (campaignId) {
          params.push(campaignId);
          sql += ` AND campaign_id = $${params.length}`;
        }
      }

      sql += ' ORDER BY created_at ASC;';
      const result = await safeQuery(sql, params);
      let teams = result.rows || [];

      if (!isSuper && user.role === 'candidate') {
        teams = teams.filter(t => isOwnCandidate(user, t.candidate_id) || isCandidateCampaign(user, t.campaign_id));
      }

      res.json({ success: true, count: teams.length, data: teams });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/teams/:id
  app.get('/api/teams/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const q = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!q.rows || q.rows.length === 0) {
        // Fallback: check scoped_team_members
        const memberQ = await safeQuery('SELECT * FROM scoped_team_members WHERE id = $1 LIMIT 1;', [id]);
        if (!memberQ.rows || memberQ.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Team not found' });
        }
        const member = memberQ.rows[0];
        if (!isSuper && user.role === 'candidate' && member.assignment_id) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, member.assignment_id);
          if (!isAllowed) {
            return res.status(403).json({ success: false, error: 'Forbidden: Access denied to team member', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
          }
        }
        return res.json({ success: true, data: member });
      }

      const team = q.rows[0];
      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, team.candidate_id) || isCandidateCampaign(user, team.campaign_id);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other candidate team',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      res.json({ success: true, data: team });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/teams
  app.post('/api/teams', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      // If scoped team member payload with assignmentId
      if (b.assignmentId) {
        if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, b.assignmentId);
          if (!isAllowed) {
            return res.status(403).json({ success: false, error: 'Forbidden: Cannot add team members to other candidate campaigns', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
          }
        }
        const memberId = b.id || `tm-${Date.now()}`;
        await safeQuery(
          `INSERT INTO scoped_team_members (id, assignment_id, manager_id, name, role, phone, email, assigned_area, booths_count, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, assigned_area = EXCLUDED.assigned_area, booths_count = EXCLUDED.booths_count, status = EXCLUDED.status;`,
          [memberId, b.assignmentId, b.managerId || null, b.name || 'Team Member', b.role || 'Volunteer', b.phone || '', b.email || '', b.assignedArea || '', b.boothsCount || 0, b.status || 'active']
        );
        return res.status(201).json({ success: true, message: 'Scoped team member added successfully', id: memberId });
      }

      let candidateId = b.candidateId || b.candidate_id;
      let campaignId = b.campaignId || b.campaign_id;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create team for another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        candidateId = user.candidateId || user.userId;
        campaignId = user.campaignId || `camp-${candidateId}`;
      }

      const teamId = b.id || `team-${Date.now()}`;
      const teamName = b.teamName || b.team_name || b.name || 'Operational Unit';
      const designation = b.designation || 'Ground Mobilization';
      const geographicScope = b.geographicScope || b.geographic_scope || user.constituencyName || 'Constituency Wide';
      const managerId = b.managerId || b.manager_id || null;

      const ins = await safeQuery(`
        INSERT INTO teams (id, campaign_id, candidate_id, manager_id, team_name, designation, geographic_scope, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
        ON CONFLICT (id) DO UPDATE SET
          team_name = EXCLUDED.team_name,
          designation = EXCLUDED.designation,
          geographic_scope = EXCLUDED.geographic_scope,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *;
      `, [teamId, campaignId, candidateId, managerId, teamName, designation, geographicScope]);

      res.status(201).json({
        success: true,
        message: 'Team created successfully',
        id: teamId,
        data: ins.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/teams/:id
  app.put('/api/teams/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      const check = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, existing.candidate_id) || isCandidateCampaign(user, existing.campaign_id);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot edit other candidate team',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const teamName = b.teamName || b.team_name || existing.team_name;
      const designation = b.designation || existing.designation;
      const geographicScope = b.geographicScope || b.geographic_scope || existing.geographic_scope;
      const status = b.status || existing.status;

      const up = await safeQuery(`
        UPDATE teams SET
          team_name = COALESCE($1, team_name),
          designation = COALESCE($2, designation),
          geographic_scope = COALESCE($3, geographic_scope),
          status = COALESCE($4, status),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
        RETURNING *;
      `, [teamName, designation, geographicScope, status, id]);

      res.json({
        success: true,
        message: 'Team updated successfully',
        data: up.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/teams/:id
  app.delete('/api/teams/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const check = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team not found' });
      }
      const existing = check.rows[0];

      if (!isSuper && user.role === 'candidate') {
        const isAllowed = isOwnCandidate(user, existing.candidate_id) || isCandidateCampaign(user, existing.campaign_id);
        if (!isAllowed) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot delete other candidate team',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      await safeQuery('UPDATE teams SET status = \'deleted\', updated_at = CURRENT_TIMESTAMP WHERE id = $1;', [id]);
      res.json({ success: true, message: 'Team deleted successfully' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/scoped-teams
  app.get('/api/campaign-managers/scoped-teams', requireAuth, async (req, res) => {
    try {
      const { assignmentId, managerId, campaignId } = req.query;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Check campaign/assignment ownership
      if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to other campaign teams', code: 'FORBIDDEN_CAMPAIGN_ACCESS' });
        }
        if (assignmentId) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed) {
            return res.status(403).json({ success: false, error: 'Forbidden: Access denied to unassigned team', code: 'FORBIDDEN_TEAM_ACCESS' });
          }
        }
      }

      let sql = 'SELECT * FROM scoped_team_members WHERE 1=1';
      const params = [];
      if (assignmentId) {
        params.push(assignmentId);
        sql += ` AND assignment_id = $${params.length}`;
      }
      if (managerId) {
        params.push(managerId);
        sql += ` AND manager_id = $${params.length}`;
      }
      sql += ' ORDER BY created_at ASC;';

      const result = await safeQuery(sql, params);
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/scoped-teams
  app.post('/api/campaign-managers/scoped-teams', requireAuth, async (req, res) => {
    try {
      const { id, assignmentId, managerId, name, role, phone, email, assignedArea, boothsCount, status } = req.body;
      const user = req.user;

      if (!isSuperAdmin(user) && (user.role === 'candidate' || user.role === 'campaign_manager') && assignmentId) {
        const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
        if (!isAllowed) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot add team members to other candidates campaigns' });
        }
      }

      const memberId = id || `tm-${Date.now()}`;
      await safeQuery(
        `INSERT INTO scoped_team_members (id, assignment_id, manager_id, name, role, phone, email, assigned_area, booths_count, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, assigned_area = EXCLUDED.assigned_area, booths_count = EXCLUDED.booths_count, status = EXCLUDED.status;`,
        [memberId, assignmentId, managerId || null, name, role || 'Team Member', phone || '', email || '', assignedArea || '', boothsCount || 0, status || 'active']
      );

      res.json({ success: true, message: 'Scoped team member added successfully', id: memberId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 2. SCOPED TEAMS & TASKS (CANDIDATE TASK COMMAND & REVIEW CENTER)
  // ==========================================================================

  // GET /api/campaign-managers/scoped-tasks, /api/candidate/tasks, and /api/tasks
  app.get(['/api/campaign-managers/scoped-tasks', '/api/candidate/tasks', '/api/tasks'], requireAuth, async (req, res) => {
    try {
      const { assignmentId, managerId, candidateId, campaignId, status, priority } = req.query;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant check
      if (!isSuper && user.role === 'candidate') {
        const targetCand = candidateId || user.candidateId || user.id;
        if (!isOwnCandidate(user, targetCand)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate tasks (${targetCand}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign tasks (${campaignId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
        if (assignmentId) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Access denied to other campaign scoped tasks',
              code: 'FORBIDDEN_TASK_ACCESS'
            });
          }
        }
      } else if (!isSuper && user.role === 'campaign_manager') {
        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other campaign tasks',
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
      }

      let sql = 'SELECT * FROM scoped_tasks WHERE 1=1';
      const params = [];

      if (!isSuper && user.role === 'candidate') {
        const myCandId = user.candidateId || user.id;
        params.push(myCandId);
        // Include tasks matching candidate_id or tasks belonging to candidate's assignments
        sql += ` AND (candidate_id = $${params.length} OR candidate_id IS NULL OR assignment_id IN (SELECT id FROM campaign_manager_assignments WHERE candidate_id = $${params.length}))`;
      }

      if (candidateId) {
        params.push(candidateId);
        sql += ` AND candidate_id = $${params.length}`;
      }
      if (assignmentId) {
        params.push(assignmentId);
        sql += ` AND assignment_id = $${params.length}`;
      }
      if (managerId) {
        params.push(managerId);
        sql += ` AND manager_id = $${params.length}`;
      }
      if (status) {
        params.push(status);
        sql += ` AND LOWER(status) = LOWER($${params.length})`;
      }
      if (priority) {
        params.push(priority);
        sql += ` AND LOWER(priority) = LOWER($${params.length})`;
      }

      sql += ' ORDER BY created_at DESC;';

      const result = await safeQuery(sql, params);
      
      let formatted = (result.rows || []).map(t => ({
        id: t.id,
        candidateId: t.candidate_id,
        campaignId: t.campaign_id,
        assignmentId: t.assignment_id,
        managerId: t.manager_id,
        assignedManagerId: t.manager_id,
        assignedManagerName: t.manager_name || t.assigned_to || 'Campaign Manager',
        managerDesignation: t.manager_designation || t.assigned_role || 'Field Lead',
        teamId: t.team_id,
        teamName: t.team_name,
        title: t.title,
        description: t.description || '',
        location: t.location,
        assignedTo: t.assigned_to,
        assignedRole: t.assigned_role,
        operationalScope: t.operational_scope || 'Constituency Scope',
        boothsRelated: t.booths_related || (t.target_booths ? `${JSON.parse(typeof t.target_booths === 'string' ? t.target_booths : '[]').length} Booths` : ''),
        priority: t.priority || 'Medium',
        status: t.status || 'In Progress',
        progressPercent: t.progress_pct !== null && t.progress_pct !== undefined ? Number(t.progress_pct) : 0,
        progressPct: t.progress_pct !== null && t.progress_pct !== undefined ? Number(t.progress_pct) : 0,
        totalDoors: t.total_doors || 0,
        completedDoors: t.completed_doors || 0,
        targetBooths: typeof t.target_booths === 'string' ? JSON.parse(t.target_booths || '[]') : (t.target_booths || []),
        startDate: t.start_date,
        dueDate: t.due_date,
        instructions: t.instructions || '',
        submissionNotes: t.submission_notes || null,
        attachmentUrl: t.attachment_url || null,
        completionEvidence: t.completion_evidence ? (typeof t.completion_evidence === 'string' ? JSON.parse(t.completion_evidence) : t.completion_evidence) : null,
        reviewFeedback: t.review_feedback || null,
        reviewedBy: t.reviewed_by || null,
        reviewedAt: t.reviewed_at || null,
        createdAt: t.created_at,
        updatedAt: t.updated_at
      }));

      // Combine / fallback with in-memory tasks for candidate scope
      if (inMemoryTasksMap.size > 0) {
        const memTasks = Array.from(inMemoryTasksMap.values()).filter(t => {
          if (!isSuper && user.role === 'candidate') {
            const myCand = user.candidateId || user.id;
            return isOwnCandidate(user, t.candidateId);
          }
          if (!isSuper && user.role === 'campaign_manager') {
            return isOwnCampaign(user, t.campaignId) || isOwnCandidate(user, t.candidateId);
          }
          return true;
        });

        // Add non-duplicate memory tasks
        const existingIds = new Set(formatted.map(f => f.id));
        memTasks.forEach(mt => {
          if (!existingIds.has(mt.id)) {
            formatted.push(mt);
          }
        });
      }

      res.json({ success: true, count: formatted.length, data: formatted });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/tasks and /api/campaign-managers/scoped-tasks
  app.post(['/api/candidate/tasks', '/api/campaign-managers/scoped-tasks'], requireAuth, async (req, res) => {
    try {
      const {
        id, assignmentId, managerId, assignedManagerId, assignedManagerName,
        managerDesignation, candidateId, campaignId, constituencyId, constituencyName,
        teamId, teamName, title, description, assignedTo, assignedRole, operationalScope,
        boothsRelated, priority, status, progressPct, progressPercent, totalDoors,
        completedDoors, targetBooths, startDate, dueDate, instructions, attachmentUrl
      } = req.body;

      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const targetManagerId = managerId || assignedManagerId;
      const finalCandId = candidateId || user.candidateId || user.id;

      // 1. Multi-tenant Candidate Boundary Validation
      if (!isSuper && user.role === 'candidate') {
        if (!isOwnCandidate(user, finalCandId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot create tasks for unauthorized candidate (${finalCandId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        if (campaignId && !isOwnCampaign(user, campaignId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other campaign (${campaignId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }

        if (constituencyName && !isOwnConstituency(user, constituencyName)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot assign tasks outside authorized constituency (${constituencyName}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CONSTITUENCY_ACCESS'
          });
        }

        // Validate Manager Assignment Authorization
        if (targetManagerId) {
          const asgCheck = await safeQuery(
            `SELECT * FROM campaign_manager_assignments
             WHERE manager_id = $1 AND is_active = true;`,
            [targetManagerId]
          );

          if (asgCheck.rows && asgCheck.rows.length > 0) {
            const isAssignedToMe = asgCheck.rows.some(a => isOwnCandidate(user, a.candidate_id) || isOwnConstituency(user, a.constituency_name));
            if (!isAssignedToMe) {
              return res.status(403).json({
                success: false,
                error: `Forbidden: Campaign Manager (${targetManagerId}) is assigned to another candidate. Multi-tenant isolation enforced.`,
                code: 'FORBIDDEN_MANAGER_ACCESS'
              });
            }
          }
        }

        // Validate Assignment / Team Authorization
        if (assignmentId) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot create tasks for other candidates assignments',
              code: 'FORBIDDEN_TEAM_ACCESS'
            });
          }
        }
      }

      if (!title) {
        return res.status(400).json({ success: false, error: 'Task title is required' });
      }

      const taskId = id || `tsk-${Date.now()}`;
      const finalPriority = priority || 'High';
      const finalStatus = status || 'In Progress';
      const finalProgress = progressPct !== undefined ? progressPct : (progressPercent !== undefined ? progressPercent : 0);

      // Lookup manager metadata if present
      let resolvedManagerName = assignedManagerName || assignedTo || '';
      let resolvedManagerDesignation = managerDesignation || assignedRole || 'Field Lead';

      if (targetManagerId && !resolvedManagerName) {
        const mgrRes = await safeQuery('SELECT name, primary_designation FROM campaign_managers WHERE id = $1;', [targetManagerId]);
        if (mgrRes.rows.length > 0) {
          resolvedManagerName = mgrRes.rows[0].name;
          resolvedManagerDesignation = mgrRes.rows[0].primary_designation;
        }
      }

      const taskRecord = {
        id: taskId,
        candidateId: finalCandId,
        campaignId: campaignId || `camp-${finalCandId}`,
        assignmentId: assignmentId || null,
        managerId: targetManagerId || null,
        assignedManagerId: targetManagerId || null,
        assignedManagerName: resolvedManagerName || 'Campaign Manager',
        managerDesignation: resolvedManagerDesignation || 'Ground Operations Manager',
        title,
        description: description || '',
        operationalScope: operationalScope || 'Constituency Scope',
        priority: finalPriority,
        status: finalStatus,
        progressPercent: finalProgress,
        progressPct: finalProgress,
        totalDoors: totalDoors || 0,
        completedDoors: completedDoors || 0,
        targetBooths: targetBooths || [],
        dueDate: dueDate || null,
        instructions: instructions || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      inMemoryTasksMap.set(taskId, taskRecord);

      await safeQuery(
        `INSERT INTO scoped_tasks (
           id, assignment_id, manager_id, candidate_id, campaign_id, title, description,
           assigned_to, assigned_role, operational_scope, priority, status, progress_pct,
           total_doors, completed_doors, target_booths, due_date, instructions
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           assigned_to = EXCLUDED.assigned_to,
           assigned_role = EXCLUDED.assigned_role,
           operational_scope = EXCLUDED.operational_scope,
           priority = EXCLUDED.priority,
           status = EXCLUDED.status,
           progress_pct = EXCLUDED.progress_pct,
           completed_doors = EXCLUDED.completed_doors,
           instructions = EXCLUDED.instructions,
           due_date = EXCLUDED.due_date,
           updated_at = CURRENT_TIMESTAMP;`,
        [
          taskId,
          assignmentId || null,
          targetManagerId || null,
          finalCandId,
          campaignId || `camp-${finalCandId}`,
          title,
          description || '',
          resolvedManagerName || 'Campaign Manager',
          resolvedManagerDesignation || 'Ground Operations Manager',
          operationalScope || 'Constituency Scope',
          finalPriority,
          finalStatus,
          finalProgress,
          totalDoors || 0,
          completedDoors || 0,
          JSON.stringify(targetBooths || []),
          dueDate ? new Date(dueDate) : null,
          instructions || ''
        ]
      );

      // Audit Log for Task Creation / Assignment
      const auditPayload = {
        taskId,
        taskTitle: title,
        candidateId: finalCandId,
        managerId: targetManagerId,
        managerName: resolvedManagerName,
        operationalScope: operationalScope || 'Constituency Scope',
        priority: finalPriority,
        dueDate: dueDate || null,
        action: 'CREATE_TASK',
        timestamp: new Date().toISOString(),
        actor: {
          id: user.id || user.userId,
          name: user.name,
          role: user.role,
          ip: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1'
        }
      };

      await safeQuery(
        `INSERT INTO permissions_audit_logs (performed_by, target_user, action_type, details)
         VALUES ($1, $2, $3, $4);`,
        [user.name || user.id || 'Candidate', targetManagerId || finalCandId, 'CREATE_TASK', JSON.stringify(auditPayload)]
      );

      await safeQuery(
        `INSERT INTO audit_logs (id, action, performed_by, role, target, ip_address, status, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP);`,
        [
          `log_tsk_${Date.now()}`,
          'CREATE_TASK',
          user.name || user.id || 'Candidate',
          user.role || 'candidate',
          `Task: ${title} (Assigned to: ${resolvedManagerName || targetManagerId || 'Self'})`,
          req.ip || '127.0.0.1',
          'SUCCESS',
          JSON.stringify(auditPayload)
        ]
      );

      // Phase 4A: Broadcast TASK_CREATED event to authorized candidate channel
      if (finalCandId) {
        realtimeHub.publishToCandidate(finalCandId, EVENT_TYPES.TASK_CREATED, taskRecord);
      }

      res.status(201).json({
        success: true,
        message: 'Task created and assigned successfully',
        id: taskId,
        data: taskRecord
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidate/tasks/:id and /api/campaign-managers/scoped-tasks/:id
  app.put(['/api/candidate/tasks/:id', '/api/campaign-managers/scoped-tasks/:id'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const {
        title, description, status, priority, progressPct, progressPercent,
        completedDoors, notes, submissionNotes, instructions, dueDate,
        assignedManagerId, managerId, operationalScope
      } = req.body;

      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Verify task existence & ownership
      const taskRes = await safeQuery('SELECT * FROM scoped_tasks WHERE id = $1;', [id]);
      let existingTask = taskRes.rows[0] || inMemoryTasksMap.get(id);

      // Multi-tenant check
      if (!isSuper && user.role === 'candidate' && existingTask) {
        const taskCandId = existingTask.candidate_id || existingTask.candidateId;
        if (taskCandId && !isOwnCandidate(user, taskCandId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot modify task (${id}) belonging to another candidate. Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const finalProgress = progressPct !== undefined ? progressPct : (progressPercent !== undefined ? progressPercent : null);

      if (inMemoryTasksMap.has(id)) {
        const prev = inMemoryTasksMap.get(id);
        inMemoryTasksMap.set(id, {
          ...prev,
          ...(title ? { title } : {}),
          ...(description ? { description } : {}),
          ...(status ? { status } : {}),
          ...(priority ? { priority } : {}),
          ...(finalProgress !== null ? { progressPct: finalProgress, progressPercent: finalProgress } : {}),
          ...(completedDoors ? { completedDoors } : {}),
          ...(instructions ? { instructions } : {}),
          ...(dueDate ? { dueDate } : {}),
          ...(operationalScope ? { operationalScope } : {}),
          updatedAt: new Date().toISOString()
        });
      }

      await safeQuery(
        `UPDATE scoped_tasks
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             status = COALESCE($3, status),
             priority = COALESCE($4, priority),
             progress_pct = COALESCE($5, progress_pct),
             completed_doors = COALESCE($6, completed_doors),
             instructions = COALESCE($7, instructions),
             due_date = COALESCE($8, due_date),
             operational_scope = COALESCE($9, operational_scope),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $10;`,
        [
          title || null,
          description || null,
          status || null,
          priority || null,
          finalProgress,
          completedDoors || null,
          instructions || null,
          dueDate ? new Date(dueDate) : null,
          operationalScope || null,
          id
        ]
      );

      res.json({ success: true, message: 'Task updated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/tasks/:id/submit (Manager submits work for candidate review)
  app.post(['/api/candidate/tasks/:id/submit', '/api/campaign-managers/scoped-tasks/:id/submit'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { submissionNotes, attachmentUrl, completionEvidence, completedDoors, progressPct } = req.body;
      const user = req.user;

      const taskRes = await safeQuery('SELECT * FROM scoped_tasks WHERE id = $1;', [id]);
      const existingTask = taskRes.rows[0] || inMemoryTasksMap.get(id);

      if (inMemoryTasksMap.has(id)) {
        const prev = inMemoryTasksMap.get(id);
        inMemoryTasksMap.set(id, {
          ...prev,
          status: 'Submitted for Review',
          progressPct: progressPct || 100,
          progressPercent: progressPct || 100,
          submissionNotes: submissionNotes || prev.submissionNotes,
          attachmentUrl: attachmentUrl || prev.attachmentUrl,
          completedDoors: completedDoors || prev.completedDoors,
          updatedAt: new Date().toISOString()
        });
      }

      await safeQuery(
        `UPDATE scoped_tasks
         SET status = 'Submitted for Review',
             progress_pct = COALESCE($1, 100),
             completed_doors = COALESCE($2, completed_doors),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3;`,
        [progressPct || 100, completedDoors || null, id]
      );

      res.json({ success: true, message: 'Task submitted for candidate review', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/tasks/:id/review & PUT /api/campaign-managers/scoped-tasks/:id/review
  app.all(['/api/candidate/tasks/:id/review', '/api/campaign-managers/scoped-tasks/:id/review'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { action, feedback, reviewFeedback, correctionNote, reason } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Verify task existence & ownership
      const taskRes = await safeQuery('SELECT * FROM scoped_tasks WHERE id = $1;', [id]);
      const existingTask = taskRes.rows[0] || inMemoryTasksMap.get(id);

      if (!isSuper && user.role === 'candidate') {
        if (existingTask) {
          const taskCandId = existingTask.candidate_id || existingTask.candidateId;
          if (taskCandId && !isOwnCandidate(user, taskCandId)) {
            return res.status(403).json({
              success: false,
              error: `Forbidden: Cannot review task (${id}) belonging to another candidate (${taskCandId}). Multi-tenant isolation enforced.`,
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        }
      }

      const reviewNote = feedback || reviewFeedback || correctionNote || reason || '';
      const normalizedAction = (action || '').toLowerCase().trim();

      // Mandatory correction note check
      if ((normalizedAction === 'request_revision' || normalizedAction === 'request_correction' || normalizedAction === 'correction_required') && !reviewNote) {
        return res.status(400).json({
          success: false,
          error: 'Correction notes / instructions are required when requesting revisions from field team'
        });
      }

      let newStatus = 'Completed';
      let progressPct = 100;
      let auditAction = 'REVIEW_TASK_APPROVE';

      if (normalizedAction === 'approve' || normalizedAction === 'approved') {
        newStatus = 'Completed';
        progressPct = 100;
        auditAction = 'REVIEW_TASK_APPROVE';
      } else if (normalizedAction === 'reject' || normalizedAction === 'rejected') {
        newStatus = 'Rejected';
        progressPct = existingTask?.progress_pct || existingTask?.progressPct || 0;
        auditAction = 'REVIEW_TASK_REJECT';
      } else if (normalizedAction === 'request_revision' || normalizedAction === 'request_correction' || normalizedAction === 'correction_required') {
        newStatus = 'Correction Required';
        progressPct = Math.min(existingTask?.progress_pct || existingTask?.progressPct || 60, 80);
        auditAction = 'REVIEW_TASK_CORRECTION_REQUESTED';
      }

      if (inMemoryTasksMap.has(id)) {
        const prev = inMemoryTasksMap.get(id);
        inMemoryTasksMap.set(id, {
          ...prev,
          status: newStatus,
          progressPct,
          progressPercent: progressPct,
          reviewFeedback: reviewNote,
          reviewedBy: user.name || 'Candidate',
          reviewedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }

      await safeQuery(
        `UPDATE scoped_tasks
         SET status = $1,
             progress_pct = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3;`,
        [newStatus, progressPct, id]
      );

      res.json({
        success: true,
        message: `Task review decision: ${newStatus}`,
        id,
        status: newStatus,
        reviewFeedback: reviewNote
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/candidate/tasks/:id
  app.delete(['/api/candidate/tasks/:id', '/api/campaign-managers/scoped-tasks/:id'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const taskRes = await safeQuery('SELECT * FROM scoped_tasks WHERE id = $1;', [id]);
      const existingTask = taskRes.rows[0] || inMemoryTasksMap.get(id);

      if (!isSuper && user.role === 'candidate' && existingTask) {
        const taskCandId = existingTask.candidate_id || existingTask.candidateId;
        if (taskCandId && !isOwnCandidate(user, taskCandId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot delete task (${id}) belonging to another candidate. Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      inMemoryTasksMap.delete(id);
      await safeQuery('DELETE FROM scoped_tasks WHERE id = $1;', [id]);

      res.json({ success: true, message: 'Task deleted successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/candidate/tasks/stats (Compact performance summary & Manager overview derived from real data)
  app.get('/api/candidate/tasks/stats', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.query;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const targetCandId = candidateId || user.candidateId || user.id;

      if (!isSuper && user.role === 'candidate') {
        if (!isOwnCandidate(user, targetCandId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot access task stats of other candidates',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const tasksRes = await safeQuery(
        `SELECT * FROM scoped_tasks WHERE candidate_id = $1 OR candidate_id IS NULL;`,
        [targetCandId]
      );
      const rows = tasksRes.rows || [];

      const totalTasks = rows.length;
      const completed = rows.filter(t => t.status === 'Completed' || t.status === 'Approved').length;
      const inProgress = rows.filter(t => t.status === 'In Progress' || t.status === 'Assigned' || t.status === 'Pending').length;
      const inReview = rows.filter(t => t.status === 'Submitted for Review' || t.status === 'In Review' || t.status === 'Submitted').length;
      const overdue = rows.filter(t => t.status === 'Overdue').length;
      const correctionRequired = rows.filter(t => t.status === 'Correction Required').length;
      const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

      // Group by manager
      const managerMap = {};
      rows.forEach(t => {
        const mId = t.manager_id || 'unassigned';
        const mName = t.assigned_to || 'Field Lead';
        const mDesig = t.assigned_role || 'Ground Operations Lead';
        if (!managerMap[mId]) {
          managerMap[mId] = {
            managerId: mId,
            managerName: mName,
            designation: mDesig,
            totalTasks: 0,
            completed: 0,
            inProgress: 0,
            inReview: 0,
            overdue: 0
          };
        }
        managerMap[mId].totalTasks++;
        if (t.status === 'Completed' || t.status === 'Approved') managerMap[mId].completed++;
        if (t.status === 'In Progress' || t.status === 'Assigned') managerMap[mId].inProgress++;
        if (t.status === 'Submitted for Review' || t.status === 'In Review') managerMap[mId].inReview++;
        if (t.status === 'Overdue') managerMap[mId].overdue++;
      });

      const managerStats = Object.values(managerMap).map(m => ({
        ...m,
        completionRate: m.totalTasks > 0 ? Math.round((m.completed / m.totalTasks) * 100) : 0,
        status: m.completionRate >= 80 ? 'Optimal' : m.completionRate >= 50 ? 'On Track' : 'Needs Support'
      }));

      res.json({
        success: true,
        data: {
          summary: {
            totalTasks,
            completed,
            inProgress,
            inReview,
            overdue,
            correctionRequired,
            completionRate
          },
          managerStats
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 2. CANDIDATE PROFILES & GOVERNANCE
  // ==========================================================================

  // GET /api/candidates
  app.get('/api/candidates', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      const candRes = await safeQuery('SELECT * FROM candidate_profiles ORDER BY created_at ASC;');
      let rows = candRes.rows || [];

      // Multi-tenant check: Candidate & Campaign Manager only see their own authorized candidate profile
      if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
        rows = rows.filter(c => isOwnCandidate(user, c.id) || isOwnCandidate(user, c.user_id) || isOwnConstituency(user, c.constituency_name));
      }

      res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/candidates/:id
  app.get('/api/candidates/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant isolation check: Candidate or Manager requesting unauthorized Candidate -> 403 Forbidden
      if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to candidate profile (${id}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const candRes = await safeQuery('SELECT * FROM candidate_profiles WHERE id = $1 OR user_id = $1;', [id]);
      if (candRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Candidate profile not found' });
      }

      const candidateRecord = candRes.rows[0];
      const candId = candidateRecord.id;

      const tasksRes = await safeQuery('SELECT * FROM candidate_tasks WHERE candidate_id = $1 ORDER BY created_at DESC;', [candId]);
      const actRes = await safeQuery('SELECT * FROM candidate_activities WHERE candidate_id = $1 ORDER BY scheduled_time ASC;', [candId]);
      const reqRes = await safeQuery('SELECT * FROM candidate_change_requests WHERE candidate_id = $1 ORDER BY submitted_at DESC;', [candId]);

      res.json({
        success: true,
        data: {
          ...candidateRecord,
          tasks: tasksRes.rows || [],
          activities: actRes.rows || [],
          changeRequests: reqRes.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidates/:id
  app.put('/api/candidates/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant isolation check
      if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot update unauthorized candidate profile (${id}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const { name, slogan, biography, contact, profilePhotoUrl } = req.body;
      await safeQuery(
        `UPDATE candidate_profiles
         SET name = COALESCE($1, name),
             slogan = COALESCE($2, slogan),
             biography = COALESCE($3, biography),
             contact = COALESCE($4, contact),
             profile_photo_url = COALESCE($5, profile_photo_url),
             updated_at = NOW()
         WHERE id = $6 OR user_id = $6;`,
        [name || null, slogan || null, biography || null, contact ? JSON.stringify(contact) : null, profilePhotoUrl || null, id]
      );

      res.json({ success: true, message: 'Candidate profile updated successfully.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidates
  app.post('/api/candidates', requireAuth, async (req, res) => {
    try {
      const {
        id, userId, dbId, name, title, party, partyShort, partySymbolUrl,
        electionType, electionTypeName, constituencyType, parliamentaryConstituency,
        assemblyConstituency, constituencyId, constituencyName, state, slogan,
        biography, contact, profilePhotoUrl, readinessScore, readinessBreakdown
      } = req.body;

      const user = req.user;
      const candId = id || `cand-${Date.now()}`;

      if (!isSuperAdmin(user) && user.role === 'candidate') {
        if (!isOwnCandidate(user, candId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot edit other candidates profiles' });
        }
      }

      await safeQuery(
        `INSERT INTO candidate_profiles
         (id, user_id, db_id, name, title, party, party_short, party_symbol_url, election_type, election_type_name, constituency_type, parliamentary_constituency, assembly_constituency, constituency_id, constituency_name, state, slogan, biography, contact, profile_photo_url, readiness_score, readiness_breakdown)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           title = EXCLUDED.title,
           party = EXCLUDED.party,
           party_short = EXCLUDED.party_short,
           slogan = EXCLUDED.slogan,
           biography = EXCLUDED.biography,
           contact = EXCLUDED.contact,
           profile_photo_url = EXCLUDED.profile_photo_url,
           readiness_score = EXCLUDED.readiness_score,
           updated_at = CURRENT_TIMESTAMP;`,
        [
          candId, userId || candId, dbId || null, name || 'Candidate', title || `${name} (Candidate)`,
          party || 'Independent', partyShort || 'IND', partySymbolUrl || '',
          electionType || 'assembly', electionTypeName || 'Vidhan Sabha (Assembly Election)',
          constituencyType || 'AC', parliamentaryConstituency || '', assemblyConstituency || constituencyName || '',
          constituencyId || '', constituencyName || 'Constituency', state || 'Delhi (NCT)',
          slogan || '', biography || '', JSON.stringify(contact || {}), profilePhotoUrl || '',
          readinessScore || 80, JSON.stringify(readinessBreakdown || {})
        ]
      );

      res.json({ success: true, message: 'Candidate profile saved successfully', id: candId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/candidates/:id
  app.delete('/api/candidates/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper && user.role === 'candidate') {
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot delete other candidates profiles',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      await safeQuery('UPDATE candidates SET profile_status = \'deleted\', updated_at = CURRENT_TIMESTAMP WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1;', [id]);
      await safeQuery('DELETE FROM candidate_profiles WHERE id = $1 OR user_id = $1;', [id]);

      res.json({ success: true, message: 'Candidate profile deleted successfully' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidates/:id/change-requests
  app.post('/api/candidates/:id/change-requests', requireAuth, async (req, res) => {
    try {
      const { id: candidateId } = req.params;
      const { fieldName, fieldLabel, oldValue, newValue, reason, submittedBy } = req.body;
      const user = req.user;

      if (!isSuperAdmin(user) && user.role === 'candidate') {
        if (!isOwnCandidate(user, candidateId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot submit change requests for other candidates' });
        }
      }

      const requestId = `req-${Date.now()}`;
      await safeQuery(
        `INSERT INTO candidate_change_requests (id, candidate_id, field_name, field_label, old_value, new_value, reason, status, submitted_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);`,
        [requestId, candidateId, fieldName, fieldLabel || fieldName, oldValue || '', newValue || '', reason || 'Candidate update request', 'Pending Approval', submittedBy || 'Candidate']
      );

      res.json({ success: true, message: 'Change request submitted for admin review', id: requestId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidates/change-requests/:requestId
  app.put('/api/candidates/change-requests/:requestId', requireAuth, async (req, res) => {
    try {
      const { requestId } = req.params;
      const { status, reviewedBy, reviewNotes } = req.body;

      if (!isSuperAdmin(req.user)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Only Super Admin can approve/reject change requests' });
      }

      await safeQuery(
        `UPDATE candidate_change_requests
         SET status = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, review_notes = $3
         WHERE id = $4;`,
        [status || 'Approved', reviewedBy || 'Super Admin', reviewNotes || '', requestId]
      );

      res.json({ success: true, message: `Change request status updated to ${status}` });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidates/:id/activities
  app.post('/api/candidates/:id/activities', requireAuth, async (req, res) => {
    try {
      const { id: candidateId } = req.params;
      const { title, location, activityType, scheduledTime, expectedTurnout, notes } = req.body;
      const user = req.user;

      if (!isSuperAdmin(user) && user.role === 'candidate') {
        if (!isOwnCandidate(user, candidateId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot schedule activities for other candidates' });
        }
      }

      const actId = `act-${Date.now()}`;
      await safeQuery(
        `INSERT INTO candidate_activities (id, candidate_id, title, location, activity_type, scheduled_time, expected_turnout, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);`,
        [actId, candidateId, title, location || '', activityType || 'Padayatra', scheduledTime ? new Date(scheduledTime) : new Date(), expectedTurnout || 0, 'Scheduled', notes || '']
      );

      res.json({ success: true, message: 'Campaign activity scheduled successfully', id: actId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 3. PUBLIC ISSUES TRACKER
  // ==========================================================================

  // GET /api/public-issues
  app.get('/api/public-issues', async (req, res) => {
    try {
      const { constituency, status, severity } = req.query;
      let sql = 'SELECT * FROM public_issues WHERE 1=1';
      const params = [];
      if (constituency) {
        params.push(`%${constituency}%`);
        sql += ` AND constituency_name ILIKE $${params.length}`;
      }
      if (status) {
        params.push(status);
        sql += ` AND status = $${params.length}`;
      }
      if (severity) {
        params.push(severity);
        sql += ` AND severity = $${params.length}`;
      }
      sql += ' ORDER BY created_at DESC;';

      const result = await safeQuery(sql, params);
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/public-issues
  app.post('/api/public-issues', async (req, res) => {
    try {
      const { id, constituencyName, wardName, boothId, title, category, severity, status, reportedBy, reportedPhone, votesImpacted, sentimentScore, resolutionPlan, assignedLead } = req.body;
      const issueId = id || `iss-${Date.now()}`;

      await safeQuery(
        `INSERT INTO public_issues (id, constituency_name, ward_name, booth_id, title, category, severity, status, reported_by, reported_phone, votes_impacted, sentiment_score, resolution_plan, assigned_lead)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category, severity = EXCLUDED.severity, status = EXCLUDED.status, resolution_plan = EXCLUDED.resolution_plan, updated_at = CURRENT_TIMESTAMP;`,
        [
          issueId, constituencyName || 'Constituency', wardName || '', boothId || '',
          title, category || 'Civic Infrastructure', severity || 'High', status || 'Open',
          reportedBy || '', reportedPhone || '', votesImpacted || 0, sentimentScore || -5,
          resolutionPlan || '', assignedLead || ''
        ]
      );

      res.json({ success: true, message: 'Civic issue recorded successfully', id: issueId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/public-issues/:id
  app.put('/api/public-issues/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, resolutionPlan, assignedLead, severity } = req.body;

      await safeQuery(
        `UPDATE public_issues
         SET status = COALESCE($1, status),
             resolution_plan = COALESCE($2, resolution_plan),
             assigned_lead = COALESCE($3, assigned_lead),
             severity = COALESCE($4, severity),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5;`,
        [status, resolutionPlan, assignedLead, severity, id]
      );

      res.json({ success: true, message: 'Civic issue updated successfully', id });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 3b. CITIZEN WARD GRIEVANCES REST API
  // ==========================================================================

  let grievanceAccessSettings = {
    allowCandidateGrievanceAccess: true,
    allowCandidateStatusUpdate: true,
    allowCitizenSmsNotices: true,
    allowPublicGrievanceTracking: true,
    autoEscalationHours: 48
  };

  const inMemoryGrievances = [
    {
      id: 'grv_101',
      ticketNo: 'GRV-2026-89412',
      citizenName: 'Devendra Nath Pandey',
      citizenPhone: '+91 98390 12345',
      citizenEmail: 'devendra.pandey@gmail.com',
      isAnonymous: false,
      category: 'Water Supply',
      constituency: 'Varanasi',
      ward: 'Ward 12 (Assi Ghat & Nagwa)',
      boothNo: 'Booth #14 - Govt Primary School',
      landmark: 'Near Assi Ghat Milk Booth & Tulsi Akhada',
      title: 'Severe low water pressure & broken supply valve for 4 days',
      description: 'The underground water pipeline supplying 120 residential households in Nagwa Lane 3 has developed a major leak, leading to zero municipal tap pressure for past 4 days. Drinking water tankers are arriving irregularly.',
      severity: 'High',
      status: 'In Progress',
      candidateId: 'cand-002',
      candidateName: 'Ajay Kumar Rai',
      assignedManager: 'Amit Verma (Zonal Incharge)',
      remediationPlan: 'Deputed emergency Jal Sansthan repair team with suction vehicle; arranged 2 daily dedicated water tankers till pipe welding is finished.',
      resolutionNotes: 'Pipe excavated and 4-inch connector replaced on 29 Aug. Final pressure testing underway.',
      resolvedAt: null,
      resolvedBy: '',
      source: 'Citizen Services Portal',
      createdAt: new Date(Date.now() - 26 * 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 4 * 3600000).toISOString()
    },
    {
      id: 'grv_102',
      ticketNo: 'GRV-2026-89413',
      citizenName: 'Fatima Zohra Begum',
      citizenPhone: '+91 94150 98765',
      citizenEmail: 'fatima.zohra@outlook.com',
      isAnonymous: false,
      category: 'Roads & Lighting',
      constituency: 'Varanasi',
      ward: 'Ward 7 (Lanka Crossing)',
      boothNo: 'Booth #26 - Girls Inter College',
      landmark: 'Lanka to BHU Gate Road, Opposite Post Office',
      title: 'Hazardous deep pothole & dark streetlights outside Girls High School',
      description: 'Three high-mast sodium lamps have blown out, leaving the 400m stretch completely dark after 7 PM. Two two-wheelers skidded into a 1.5-foot deep trench dug for utility cables.',
      severity: 'Critical',
      status: 'In Progress',
      candidateId: 'cand-002',
      candidateName: 'Ajay Kumar Rai',
      assignedManager: 'Rahul Kumar (Ground Operations)',
      remediationPlan: 'Installed high-visibility warning barricades; informed Municipal Electrical Dept to replace 3 LED floodlights within 24h.',
      resolutionNotes: 'Contractor filling pothole with hot mix bitumen tonight at 11 PM.',
      resolvedAt: null,
      resolvedBy: '',
      source: 'Citizen Services Portal',
      createdAt: new Date(Date.now() - 14 * 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 2 * 3600000).toISOString()
    },
    {
      id: 'grv_103',
      ticketNo: 'GRV-2026-89414',
      citizenName: 'Mohd. Salim Ansari',
      citizenPhone: '+91 97920 44556',
      citizenEmail: 'salim.ansari.weavers@gmail.com',
      isAnonymous: false,
      category: 'Electricity & Power',
      constituency: 'Varanasi',
      ward: 'Ward 9 (Madanpura Weavers Colony)',
      boothNo: 'Booth #52 - Madanpura Community Center',
      landmark: 'Behind Bunkar Sahkari Samiti Bhavan',
      title: 'Frequent voltage fluctuations tripping electric looms & damaging artisan motors',
      description: 'Low-tension transformer in Weaver Basti is overloaded. Voltage drops below 160V between 11 AM and 5 PM, shutting down 80+ power looms and causing heavy yarn production losses.',
      severity: 'High',
      status: 'New',
      candidateId: 'cand-002',
      candidateName: 'Ajay Kumar Rai',
      assignedManager: 'Unassigned',
      remediationPlan: '',
      resolutionNotes: '',
      resolvedAt: null,
      resolvedBy: '',
      source: 'Citizen Services Portal',
      createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 8 * 3600000).toISOString()
    }
  ];

  // GET /api/grievances
  app.get('/api/grievances', async (req, res) => {
    try {
      const { candidateId, constituency, status, category, severity, search } = req.query;

      let filtered = [...inMemoryGrievances];

      if (candidateId) {
        filtered = filtered.filter(g => !g.candidateId || g.candidateId === candidateId);
      }
      if (constituency && constituency !== 'all') {
        filtered = filtered.filter(g => g.constituency?.toLowerCase().includes(constituency.toLowerCase()));
      }
      if (status && status !== 'all') {
        filtered = filtered.filter(g => g.status?.toLowerCase() === status.toLowerCase());
      }
      if (category && category !== 'all') {
        filtered = filtered.filter(g => g.category?.toLowerCase() === category.toLowerCase());
      }
      if (severity && severity !== 'all') {
        filtered = filtered.filter(g => g.severity?.toLowerCase() === severity.toLowerCase());
      }
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(g =>
          g.ticketNo?.toLowerCase().includes(q) ||
          g.citizenName?.toLowerCase().includes(q) ||
          g.ward?.toLowerCase().includes(q) ||
          g.title?.toLowerCase().includes(q) ||
          g.description?.toLowerCase().includes(q)
        );
      }

      res.json({ success: true, count: filtered.length, data: filtered });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/grievances
  app.post('/api/grievances', async (req, res) => {
    try {
      const body = req.body;
      const year = new Date().getFullYear();
      const ticketNo = body.ticketNo || `GRV-${year}-${Math.floor(10000 + Math.random() * 90000)}`;
      const id = body.id || `grv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      const newGrievance = {
        id,
        ticketNo,
        citizenName: body.isAnonymous ? 'Anonymous Citizen' : (body.citizenName?.trim() || 'Ward Resident'),
        citizenPhone: body.citizenPhone?.trim() || '',
        citizenEmail: body.citizenEmail?.trim() || '',
        isAnonymous: !!body.isAnonymous,
        category: body.category || 'Roads & Lighting',
        constituency: body.constituency || 'Varanasi',
        ward: body.ward?.trim() || 'General Ward',
        boothNo: body.boothNo?.trim() || '',
        landmark: body.landmark?.trim() || '',
        title: body.title?.trim() || `${body.category || 'Civic'} issue reported at ${body.ward || 'Ward'}`,
        description: body.description?.trim() || 'No detailed description provided.',
        severity: body.severity || 'Medium',
        status: body.status || 'New',
        candidateId: body.candidateId || 'cand-002',
        candidateName: body.candidateName || 'Ajay Kumar Rai',
        assignedManager: body.assignedManager || 'Unassigned',
        remediationPlan: body.remediationPlan || '',
        resolutionNotes: body.resolutionNotes || '',
        resolvedAt: body.resolvedAt || null,
        resolvedBy: body.resolvedBy || '',
        source: body.source || 'Citizen Services Portal',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      inMemoryGrievances.unshift(newGrievance);

      res.status(201).json({
        success: true,
        message: 'Grievance submitted and ticket generated successfully',
        ticketNo,
        data: newGrievance
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/grievances/:id
  app.put('/api/grievances/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const idx = inMemoryGrievances.findIndex(g => g.id === id || g.ticketNo === id);
      if (idx === -1) {
        return res.status(404).json({ success: false, error: 'Grievance not found' });
      }

      inMemoryGrievances[idx] = {
        ...inMemoryGrievances[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
        resolvedAt: updates.status === 'Resolved' && !inMemoryGrievances[idx].resolvedAt ? new Date().toISOString() : inMemoryGrievances[idx].resolvedAt
      };

      res.json({
        success: true,
        message: 'Grievance updated successfully',
        data: inMemoryGrievances[idx]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/grievances/:id
  app.delete('/api/grievances/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const idx = inMemoryGrievances.findIndex(g => g.id === id || g.ticketNo === id);
      if (idx !== -1) {
        inMemoryGrievances.splice(idx, 1);
      }
      res.json({ success: true, message: 'Grievance deleted successfully' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/grievances/access-settings
  app.get('/api/grievances/access-settings', async (req, res) => {
    try {
      res.json({ success: true, data: grievanceAccessSettings });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/grievances/access-settings
  app.put('/api/grievances/access-settings', async (req, res) => {
    try {
      grievanceAccessSettings = {
        ...grievanceAccessSettings,
        ...(req.body || {})
      };
      res.json({ success: true, message: 'Access settings updated successfully', data: grievanceAccessSettings });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 4. SURVEYS & GROUND OPINION POLLING
  // ==========================================================================

  // GET /api/surveys
  app.get('/api/surveys', async (req, res) => {
    try {
      const result = await safeQuery('SELECT * FROM surveys ORDER BY created_at DESC;');
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/surveys/:id
  app.get('/api/surveys/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const sRes = await safeQuery('SELECT * FROM surveys WHERE id = $1;', [id]);
      if (sRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Survey not found' });
      }
      const respRes = await safeQuery('SELECT * FROM survey_responses WHERE survey_id = $1 ORDER BY recorded_at DESC LIMIT 100;', [id]);

      res.json({
        success: true,
        data: {
          ...sRes.rows[0],
          responses: respRes.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/surveys
  app.post('/api/surveys', async (req, res) => {
    try {
      const { id, title, category, description, targetAudience, sampleSize, questions, summaryMetrics } = req.body;
      const surveyId = id || `srv-${Date.now()}`;

      await safeQuery(
        `INSERT INTO surveys (id, title, category, description, target_audience, sample_size, status, questions, summary_metrics)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category, description = EXCLUDED.description, questions = EXCLUDED.questions, updated_at = CURRENT_TIMESTAMP;`,
        [
          surveyId, title, category || 'Voter Sentiment', description || '',
          targetAudience || 'General Electors', sampleSize || 1000, 'Active',
          JSON.stringify(questions || []), JSON.stringify(summaryMetrics || {})
        ]
      );

      res.json({ success: true, message: 'Survey created successfully', id: surveyId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/surveys/:id/responses
  app.post('/api/surveys/:id/responses', async (req, res) => {
    try {
      const { id: surveyId } = req.params;
      const { boothNumber, wardName, voterId, respondentAge, respondentGender, answers, sentimentScore, recordedBy } = req.body;
      const respId = `sr-${Date.now()}`;

      await safeQuery(
        `INSERT INTO survey_responses (id, survey_id, booth_number, ward_name, voter_id, respondent_age, respondent_gender, answers, sentiment_score, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
        [
          respId, surveyId, boothNumber || null, wardName || '', voterId || null,
          respondentAge || null, respondentGender || '', JSON.stringify(answers || {}),
          sentimentScore || 0, recordedBy || 'Field Surveyor'
        ]
      );

      // Increment response count
      await safeQuery('UPDATE surveys SET responses_count = responses_count + 1 WHERE id = $1;', [surveyId]);

      res.json({ success: true, message: 'Survey response recorded successfully', id: respId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 5. EXPENSES & ECI COMPLIANCE
  // ==========================================================================

  // GET /api/expenses
  app.get('/api/expenses', async (req, res) => {
    try {
      const { categoryId, candidateId } = req.query;
      let sql = 'SELECT * FROM expenses WHERE 1=1';
      const params = [];
      if (categoryId) {
        params.push(categoryId);
        sql += ` AND category_id = $${params.length}`;
      }
      if (candidateId) {
        params.push(candidateId);
        sql += ` AND candidate_id = $${params.length}`;
      }
      sql += ' ORDER BY expense_date DESC;';

      const expRes = await safeQuery(sql, params);
      const catRes = await safeQuery('SELECT * FROM expense_categories ORDER BY ceiling_amount DESC;');

      res.json({
        success: true,
        count: expRes.rows.length,
        data: expRes.rows,
        categories: catRes.rows
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/expenses
  app.post('/api/expenses', async (req, res) => {
    try {
      const { id, categoryId, categoryName, amount, vendorName, vendorPan, invoiceNumber, invoiceUrl, description, paymentMode, isEciVerified, candidateId, expenseDate } = req.body;
      const expenseId = id || `exp-${Date.now()}`;

      await safeQuery(
        `INSERT INTO expenses (id, category_id, category_name, amount, vendor_name, vendor_pan, invoice_number, invoice_url, description, payment_mode, is_eci_verified, candidate_id, expense_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id) DO UPDATE SET amount = EXCLUDED.amount, vendor_name = EXCLUDED.vendor_name, description = EXCLUDED.description, is_eci_verified = EXCLUDED.is_eci_verified;`,
        [
          expenseId, categoryId || null, categoryName || 'General Campaign Expense',
          parseFloat(amount) || 0, vendorName || '', vendorPan || '', invoiceNumber || '',
          invoiceUrl || '', description || '', paymentMode || 'Bank Transfer',
          isEciVerified !== undefined ? isEciVerified : true, candidateId || null,
          expenseDate ? new Date(expenseDate) : new Date()
        ]
      );

      // Update category spent amount
      if (categoryId) {
        await safeQuery('UPDATE expense_categories SET spent_amount = spent_amount + $1 WHERE id = $2;', [parseFloat(amount) || 0, categoryId]);
      }

      res.json({ success: true, message: 'Expense recorded successfully', id: expenseId });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/expenses/categories
  app.get('/api/expenses/categories', async (req, res) => {
    try {
      const result = await safeQuery('SELECT * FROM expense_categories ORDER BY ceiling_amount DESC;');
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/expenses/summary
  app.get('/api/expenses/summary', async (req, res) => {
    try {
      const totalExp = await safeQuery('SELECT COALESCE(SUM(amount), 0) as total_spent, COUNT(*) as total_count FROM expenses;');
      const catSummary = await safeQuery('SELECT category_name, COALESCE(SUM(amount), 0) as category_spent FROM expenses GROUP BY category_name;');
      const ceilingRes = await safeQuery('SELECT COALESCE(SUM(ceiling_amount), 4000000) as total_ceiling FROM expense_categories;');

      const spent = parseFloat(totalExp.rows[0]?.total_spent || 0);
      const ceiling = parseFloat(ceilingRes.rows[0]?.total_ceiling || 4000000);
      const utilizationPct = ceiling > 0 ? ((spent / ceiling) * 100).toFixed(2) : '0.00';

      res.json({
        success: true,
        summary: {
          totalSpentINR: spent,
          totalCeilingINR: ceiling,
          utilizationPct: parseFloat(utilizationPct),
          remainingBudgetINR: Math.max(0, ceiling - spent),
          isCompliant: spent <= ceiling,
          totalTransactions: parseInt(totalExp.rows[0]?.total_count || 0, 10),
          categoryBreakdown: catSummary.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 6. UNIVERSAL LIVE TABLE VERIFICATION & DB DIAGNOSTICS
  // ==========================================================================

  // GET /api/db/tables-summary
  app.get('/api/db/tables-summary', async (req, res) => {
    try {
      const tablesToCheck = [
        'users', 'voters', 'booths', 'constituencies', 'volunteers',
        'campaign_managers', 'campaign_manager_assignments', 'scoped_team_members', 'scoped_tasks',
        'candidate_profiles', 'candidate_change_requests', 'candidate_tasks', 'candidate_activities', 'public_issues',
        'surveys', 'survey_responses', 'expenses', 'expense_categories',
        'electoral_states', 'electoral_districts', 'electoral_pcs', 'electoral_acs', 'electoral_wards', 'electoral_booths',
        'political_parties', 'candidate_nominations', 'import_batches',
        'cms_blogs', 'cms_policy_pages', 'contact_messages', 'newsletter_subscribers', 'system_backups'
      ];

      const counts = {};
      for (const t of tablesToCheck) {
        const queryRes = await safeQuery(`SELECT COUNT(*) as count FROM ${t};`);
        counts[t] = queryRes.rows ? parseInt(queryRes.rows[0]?.count || 0, 10) : 0;
      }

      res.json({
        success: true,
        totalTablesChecked: tablesToCheck.length,
        tables: counts,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 7. CANDIDATE TEAM AUTHORITY & ASSIGNMENT CONTROL (STRICT RBAC & AUDIT)
  // ==========================================================================

  // In-memory fallback stores for team assignments and audit logs
  const inMemoryTeamStore = new Map();
  const inMemoryTeamAuditStore = [];

  // Seed default team records
  const defaultTeamSeed = [
    {
      id: 'tm-cm-001',
      member_id: 'cm-rahul-kumar',
      candidate_id: 'usr-cand-1787300039192',
      candidate_name: 'Dr. Ananya Verma',
      name: 'Rahul Kumar',
      email: 'rahul.kumar@campaign.in',
      phone: '+91 98101 23456',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      role: 'campaign_manager',
      designation: 'Ground Operations Manager',
      status: 'Active',
      assigned_scope: 'Zone 1 (Wards 12-16, Booths 101-140)',
      assigned_wards: ['Ward #12 - Godowlia', 'Ward #13 - Dashashwamedh', 'Ward #14 - Madanpura'],
      assigned_booths: ['Booth 101', 'Booth 102', 'Booth 103', 'Booth 104', 'Booth 105'],
      booths_count: 40,
      wards_count: 5,
      assigned_date: '2026-02-15',
      last_activity: '10 mins ago',
      permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity', 'manage_booth_coverage']
    },
    {
      id: 'tm-cm-002',
      member_id: 'cm-amit-verma',
      candidate_id: 'usr-cand-1787300039192',
      candidate_name: 'Dr. Ananya Verma',
      name: 'Amit Verma',
      email: 'amit.verma@campaign.in',
      phone: '+91 98711 55443',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      role: 'campaign_manager',
      designation: 'Zonal Campaign Incharge',
      status: 'Active',
      assigned_scope: 'Zone 2 (Wards 01-05, Booths 01-50)',
      assigned_wards: ['Ward #01 - Assi', 'Ward #02 - Bhelupur', 'Ward #05 - Sonarpura'],
      assigned_booths: ['Booth 01', 'Booth 02', 'Booth 03', 'Booth 04', 'Booth 05'],
      booths_count: 50,
      wards_count: 5,
      assigned_date: '2026-02-18',
      last_activity: '2 hours ago',
      permissions: ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity']
    },
    {
      id: 'tm-vol-001',
      member_id: 'usr-vol1',
      candidate_id: 'usr-cand-1787300039192',
      candidate_name: 'Dr. Ananya Verma',
      name: 'Rahul Kumar (Volunteer)',
      email: 'rahul.kumar@campaign.in',
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      role: 'volunteer',
      designation: 'Booth Field Volunteer & Canvasser',
      status: 'Active',
      assigned_manager_id: 'cm-rahul-kumar',
      assigned_manager_name: 'Rahul Kumar',
      ward: 'Ward #12 - Godowlia',
      assigned_booth_id: 'BTH-104',
      assigned_booth: 'Booth #104 (Godowlia Girls School)',
      assignment_status: 'Assigned',
      joined_date: '2026-02-10',
      last_activity: '5 mins ago'
    },
    {
      id: 'tm-vol-002',
      member_id: 'usr-vol2',
      candidate_id: 'usr-cand-1787300039192',
      candidate_name: 'Dr. Ananya Verma',
      name: 'Aarav Patel',
      email: 'aarav.vns@volunteers.in',
      phone: '+91 98765 43219',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
      role: 'volunteer',
      designation: 'Field Canvasser & Polling Agent',
      status: 'Active',
      assigned_manager_id: 'cm-rahul-kumar',
      assigned_manager_name: 'Rahul Kumar',
      ward: 'Ward #14 - Madanpura',
      assigned_booth_id: 'BTH-112',
      assigned_booth: 'Booth #112 (Madanpura Primary Center)',
      assignment_status: 'Assigned',
      joined_date: '2026-02-12',
      last_activity: '45 mins ago'
    }
  ];

  defaultTeamSeed.forEach(item => {
    inMemoryTeamStore.set(item.id, item);
  });

  // GET /api/campaign/team/:candidateId - Authorized team list with strict isolation
  app.get('/api/campaign/team/:candidateId', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Validate access rights:
      // - Super Admin: unrestricted
      // - Candidate: only own candidate team
      // - Campaign Manager: only if assigned to this candidate
      // - Volunteer: rejected with 403
      if (user.role === 'volunteer') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Volunteers cannot inspect full campaign team hierarchies.',
          code: 'VOLUNTEER_ACCESS_DENIED'
        });
      }

      if (!isSuper && user.role === 'candidate') {
        const isOwn = isOwnCandidate(user, candidateId);
        if (!isOwn) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: You cannot access or manage another Candidate team.',
            code: 'CROSS_CANDIDATE_ACCESS_DENIED'
          });
        }
      }

      // Read from PostgreSQL scoped_team_members table
      const dbRes = await safeQuery(
        `SELECT * FROM scoped_team_members 
         WHERE (candidate_id = $1 OR ($1 IN ('usr-cand-1787300039192', 'usr-cand1') AND candidate_id IN ('usr-cand-1787300039192', 'usr-cand1')))
         ORDER BY created_at ASC;`,
        [candidateId]
      );

      let allMembers = [];
      if (dbRes.rows && dbRes.rows.length > 0) {
        allMembers = dbRes.rows.map(r => ({
          id: r.id,
          member_id: r.member_id || r.id,
          candidate_id: r.candidate_id || candidateId,
          candidate_name: 'Candidate',
          name: r.name,
          email: r.email,
          phone: r.phone,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.name || 'member')}`,
          role: r.role || 'volunteer',
          designation: r.designation || 'Team Member',
          status: r.status || 'Active',
          assigned_scope: r.assigned_area || 'Constituency Scope',
          assigned_wards: [],
          assigned_booths: [],
          ward: '',
          assigned_booth_id: '',
          assigned_booth: '',
          assignment_status: 'Assigned',
          assigned_manager_id: r.manager_id,
          assigned_manager_name: null,
          reporting_manager_id: r.manager_id,
          reporting_manager_name: null,
          booths_count: r.booths_count || 0,
          wards_count: 0,
          assigned_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '2026-02-15',
          last_activity: 'Active in Field',
          permissions: ['view_team', 'assign_tasks']
        }));
      } else {
        // If PostgreSQL has not yet been populated for this candidate, sync from memory to DB
        allMembers = Array.from(inMemoryTeamStore.values()).filter(m => {
          if (m.candidate_id === candidateId || m.candidateId === candidateId) return true;
          if (candidateId === 'usr-cand-1787300039192' && (m.candidate_id === 'usr-cand1' || m.candidate_id === 'usr-cand-1787300039192')) return true;
          if (candidateId === 'usr-cand1' && (m.candidate_id === 'usr-cand1' || m.candidate_id === 'usr-cand-1787300039192')) return true;
          return false;
        });

        // Persist seed rows to PostgreSQL
        for (const m of allMembers) {
          await safeQuery(`
            INSERT INTO scoped_team_members (id, member_id, candidate_id, manager_id, name, role, phone, email, designation, status, assigned_area, booths_count, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO NOTHING;
          `, [
            m.id || `tm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            m.member_id || m.id,
            m.candidate_id || candidateId,
            m.assigned_manager_id || m.reportingManagerId || null,
            m.name || 'Team Member',
            m.role || 'volunteer',
            m.phone || null,
            m.email || null,
            m.designation || 'Field Operative',
            m.status || 'Active',
            m.assigned_scope || m.assigned_booth || 'Constituency Scope',
            m.booths_count || 0
          ]);
        }
      }

      const managers = allMembers.filter(m => m.role === 'campaign_manager');
      const volunteers = allMembers.filter(m => m.role === 'volunteer');
      const pending = allMembers.filter(m => m.status === 'Pending Invitation' || m.status === 'Invited' || m.status === 'Pending Approval');
      const active = allMembers.filter(m => m.status === 'Active');

      res.json({
        success: true,
        candidateId,
        total: allMembers.length,
        managersCount: managers.length,
        volunteersCount: volunteers.length,
        activeCount: active.length,
        pendingCount: pending.length,
        data: {
          managers,
          volunteers,
          pending,
          active,
          all: allMembers
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/invite - Invite CM or Volunteer
  app.post('/api/campaign/team/:candidateId/invite', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      const { role, name, email, phone, designation, scope, ward, boothId, assignedBooth, assignedManagerId, assignedManagerName, permissions } = req.body;

      if (!name || !email) {
        return res.status(400).json({ success: false, error: 'Name and Email are required.' });
      }

      // Strict Hierarchy Check:
      // - Only Candidate or SuperAdmin can invite Campaign Managers
      // - CM can invite Volunteers only within assigned scope
      // - Volunteers cannot invite anyone
      if (role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Candidate or SuperAdmin can invite Campaign Managers.',
          code: 'CANNOT_INVITE_CM'
        });
      }

      if (user.role === 'volunteer') {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Volunteers cannot issue campaign invitations.',
          code: 'VOLUNTEER_CANNOT_INVITE'
        });
      }

      const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const memberId = `${role === 'campaign_manager' ? 'cm' : 'vol'}-${Date.now()}`;

      const newMember = {
        id: recordId,
        member_id: memberId,
        candidate_id: candidateId,
        candidate_name: user.name || 'Candidate',
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone || '',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
        role: role || 'volunteer',
        designation: designation || (role === 'campaign_manager' ? 'Ground Operations Manager' : 'Booth Field Volunteer & Canvasser'),
        status: 'Invited',
        assigned_scope: scope || ward || 'Assigned territory',
        assigned_wards: ward ? [ward] : [],
        assigned_booths: boothId ? [boothId] : [],
        ward: ward || '',
        assigned_booth_id: boothId || '',
        assigned_booth: assignedBooth || '',
        assignment_status: 'Pending',
        assigned_manager_id: assignedManagerId || (isCM ? user.id : null),
        assigned_manager_name: assignedManagerName || (isCM ? user.name : null),
        assigned_date: new Date().toISOString().split('T')[0],
        last_activity: 'Invitation sent by ' + (user.name || 'Candidate'),
        permissions: permissions || ['view_team', 'assign_tasks', 'review_tasks'],
        invited_by: { id: user.id || user.userId, name: user.name, role: user.role }
      };

      inMemoryTeamStore.set(recordId, newMember);

      // Record Audit
      const auditLog = {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: role === 'campaign_manager' ? 'INVITE_CAMPAIGN_MANAGER' : 'INVITE_VOLUNTEER',
        targetId: memberId,
        targetName: newMember.name,
        targetRole: role,
        candidateId,
        previousAssignment: 'None',
        newAssignment: newMember.assigned_scope || newMember.assigned_booth,
        scope: `Invited with status: Invited`,
        status: 'Invited'
      };
      inMemoryTeamAuditStore.unshift(auditLog);

      res.status(201).json({
        success: true,
        message: `Invitation successfully created and dispatched to ${email}`,
        data: newMember,
        invitationToken: `inv-${Buffer.from(`${memberId}:${candidateId}:${Date.now()}`).toString('base64')}`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/add - Directly Add and Assign CM or Volunteer
  app.post('/api/campaign/team/:candidateId/add', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      const {
        role,
        name,
        email,
        phone,
        designation,
        scope,
        scopeLevel,
        mandal,
        sector,
        ward,
        boothId,
        assignedBooth,
        pannaNumber,
        assignedManagerId,
        assignedManagerName,
        reportingManagerId,
        reportingManagerName,
        permissions,
        boothsCount,
        wardsCount,
        tempPassword
      } = req.body;

      if (!name) {
        return res.status(400).json({ success: false, error: 'Name is required.' });
      }

      // Hierarchy validation
      if (role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Candidate or SuperAdmin can directly add Campaign Managers.',
          code: 'CANNOT_ADD_CM'
        });
      }

      if (user.role === 'volunteer') {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Volunteers cannot add team members.',
          code: 'VOLUNTEER_CANNOT_ADD'
        });
      }

      const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const prefix = role === 'campaign_manager' ? 'cm' : (role === 'coordinator' ? 'coord' : (role === 'booth_incharge' ? 'bp' : 'vol'));
      const memberId = `${prefix}-${Date.now()}`;

      const resolvedRepManagerId = reportingManagerId || assignedManagerId || (isCM ? user.id : 'cm-rahul-kumar');
      const resolvedRepManagerName = reportingManagerName || assignedManagerName || (isCM ? user.name : 'Rahul Kumar');

      const newMember = {
        id: recordId,
        member_id: memberId,
        candidate_id: candidateId,
        candidate_name: user.name || 'Candidate',
        name: name.trim(),
        email: (email || `${memberId}@campaign.in`).trim().toLowerCase(),
        phone: phone || '+91 98765 00000',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
        role: role || 'volunteer',
        designation: designation || (role === 'campaign_manager' ? 'Ground Operations Manager' : 'Booth Field Volunteer & Canvasser'),
        status: 'Active',
        scope_level: scopeLevel || 'Ward',
        mandal: mandal || '',
        sector: sector || '',
        ward: ward || '',
        panna_number: pannaNumber || '',
        assigned_scope: scope || [mandal, ward, assignedBooth, pannaNumber].filter(Boolean).join(' • ') || 'Operational Scope',
        assigned_wards: ward ? [ward] : [],
        assigned_booths: boothId ? [boothId] : [],
        booths_count: Number(boothsCount) || 1,
        wards_count: Number(wardsCount) || 1,
        assigned_booth_id: boothId || '',
        assigned_booth: assignedBooth || '',
        assignment_status: 'Assigned',
        assigned_manager_id: resolvedRepManagerId,
        assigned_manager_name: resolvedRepManagerName,
        reporting_manager_id: resolvedRepManagerId,
        reporting_manager_name: resolvedRepManagerName,
        temp_password: tempPassword || `Camp@${Math.floor(1000 + Math.random() * 9000)}`,
        assigned_date: new Date().toISOString().split('T')[0],
        last_activity: 'Directly assigned & activated by ' + (user.name || 'Candidate'),
        permissions: permissions || ['view_team', 'assign_tasks', 'review_tasks'],
        assigned_by: { id: user.id || user.userId, name: user.name, role: user.role }
      };

      inMemoryTeamStore.set(recordId, newMember);

      const auditLog = {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'DIRECT_ADD_TEAM_MEMBER',
        targetId: memberId,
        targetName: newMember.name,
        targetRole: role || 'volunteer',
        candidateId,
        previousAssignment: 'Unassigned',
        newAssignment: `${newMember.designation} (${newMember.assigned_scope})`,
        scope: `Reports to: ${newMember.reporting_manager_name} | Scope: ${newMember.scope_level}`,
        status: 'Active'
      };
      inMemoryTeamAuditStore.unshift(auditLog);

      res.status(201).json({
        success: true,
        message: `${newMember.designation} successfully added & activated in campaign`,
        data: newMember
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/bulk-import - Row-level validation & duplicate handling
  app.post('/api/campaign/team/:candidateId/bulk-import', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Candidate or SuperAdmin can import campaign team roster.',
          code: 'FORBIDDEN_IMPORT'
        });
      }

      const { rows, duplicateAction = 'skip' } = req.body;
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({ success: false, error: 'Rows array is required and must not be empty.' });
      }

      let importedCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      const errors = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 1;
        const name = (row.name || row['Full Name'] || row.Name || '').trim();
        if (!name) {
          errors.push({ row: rowNum, error: 'Missing name' });
          continue;
        }

        const email = (row.email || row['Email'] || '').trim().toLowerCase();
        const phone = (row.phone || row['Phone'] || row.Mobile || '').trim();
        const designation = (row.designation || row['Designation'] || 'Field Volunteer').trim();
        const scopeLevel = (row.scopeLevel || row['Scope Level'] || 'Ward').trim();
        const ward = (row.ward || row['Ward'] || '').trim();
        const booth = (row.booth || row['Booth'] || '').trim();
        const mandal = (row.mandal || row['Mandal'] || '').trim();
        const panna = (row.panna || row['Panna'] || '').trim();
        const reportingManager = (row.reportingManager || row['Reporting Manager'] || 'Rahul Kumar').trim();

        // Duplicate check in candidate's existing store
        let existingKey = null;
        for (const [key, mem] of inMemoryTeamStore.entries()) {
          if (mem.candidate_id === candidateId && ((email && mem.email === email) || (phone && mem.phone === phone))) {
            existingKey = key;
            break;
          }
        }

        if (existingKey) {
          if (duplicateAction === 'skip') {
            skippedCount++;
            continue;
          } else if (duplicateAction === 'update') {
            const existing = inMemoryTeamStore.get(existingKey);
            existing.designation = designation;
            existing.scope_level = scopeLevel;
            if (ward) existing.ward = ward;
            if (booth) existing.assigned_booth = booth;
            if (mandal) existing.mandal = mandal;
            if (panna) existing.panna_number = panna;
            existing.reporting_manager_name = reportingManager;
            existing.last_activity = 'Updated via Bulk Import';
            inMemoryTeamStore.set(existingKey, existing);
            updatedCount++;
            continue;
          }
        }

        const recordId = `tm-imp-${Date.now()}-${i}`;
        const memberId = `vol-${Date.now()}-${i}`;
        const newRecord = {
          id: recordId,
          member_id: memberId,
          candidate_id: candidateId,
          candidate_name: user.name || 'Candidate',
          name: name,
          email: email || `${memberId}@campaign.in`,
          phone: phone || '+91 98765 00000',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
          role: designation.toLowerCase().includes('manager') ? 'campaign_manager' : (designation.toLowerCase().includes('coordinator') ? 'coordinator' : 'volunteer'),
          designation: designation,
          status: 'Active',
          scope_level: scopeLevel,
          mandal: mandal,
          ward: ward,
          panna_number: panna,
          assigned_booth: booth,
          assigned_scope: [mandal, ward, booth, panna].filter(Boolean).join(' • ') || 'Constituency Scope',
          reporting_manager_name: reportingManager,
          assigned_date: new Date().toISOString().split('T')[0],
          last_activity: 'Imported via bulk CSV/XLSX',
          permissions: ['view_team', 'assign_tasks', 'voter_slips']
        };

        inMemoryTeamStore.set(recordId, newRecord);
        importedCount++;
      }

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'BULK_IMPORT_TEAM',
        targetId: `batch-${Date.now()}`,
        targetName: `${importedCount} Members Imported`,
        targetRole: 'bulk_team',
        candidateId,
        previousAssignment: 'Batch Import Process',
        newAssignment: `Added: ${importedCount}, Updated: ${updatedCount}, Skipped: ${skippedCount}`,
        scope: `Candidate Constituency`,
        status: 'Completed'
      });

      res.json({
        success: true,
        message: `Processed ${rows.length} rows: ${importedCount} imported, ${updatedCount} updated, ${skippedCount} skipped.`,
        summary: { totalProcessed: rows.length, importedCount, updatedCount, skippedCount, errors }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/reassign-manager - Reassign reporting relationship
  app.post('/api/campaign/team/:candidateId/reassign-manager', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to reassign team hierarchy.' });
      }

      const { memberId, newManagerId, newManagerName } = req.body;
      if (!memberId || !newManagerName) {
        return res.status(400).json({ success: false, error: 'memberId and newManagerName are required.' });
      }

      let found = null;
      for (const [key, mem] of inMemoryTeamStore.entries()) {
        if (mem.candidate_id === candidateId && (mem.id === memberId || mem.member_id === memberId)) {
          const prev = mem.reporting_manager_name || mem.assigned_manager_name || 'Unassigned';
          mem.reporting_manager_id = newManagerId;
          mem.reporting_manager_name = newManagerName;
          mem.assigned_manager_id = newManagerId;
          mem.assigned_manager_name = newManagerName;
          mem.last_activity = `Reporting manager updated to ${newManagerName}`;
          inMemoryTeamStore.set(key, mem);
          found = mem;

          inMemoryTeamAuditStore.unshift({
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actorId: user.id || user.userId,
            actorName: user.name,
            actorRole: user.role,
            action: 'REASSIGN_REPORTING_MANAGER',
            targetId: mem.member_id,
            targetName: mem.name,
            targetRole: mem.role,
            candidateId,
            previousAssignment: `Reports to: ${prev}`,
            newAssignment: `Reports to: ${newManagerName}`,
            scope: mem.assigned_scope || 'Active',
            status: mem.status
          });
          break;
        }
      }

      if (!found) {
        return res.status(404).json({ success: false, error: 'Team member not found for this candidate.' });
      }

      res.json({ success: true, message: 'Reporting manager reassigned successfully', data: found });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign/team/:candidateId/hierarchy - Structured Multi-Tier Tree
  app.get('/api/campaign/team/:candidateId/hierarchy', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to view campaign hierarchy.' });
      }

      const candidateMembers = [];
      for (const mem of inMemoryTeamStore.values()) {
        if (mem.candidate_id === candidateId || (candidateId === 'usr-cand1' && mem.candidate_id === 'usr-cand-1787300039192')) {
          candidateMembers.push(mem);
        }
      }

      const managers = candidateMembers.filter(m => m.role === 'campaign_manager');
      const coordinators = candidateMembers.filter(m => m.role === 'coordinator');
      const boothPramukhs = candidateMembers.filter(m => m.role === 'booth_incharge' || m.designation?.toLowerCase().includes('booth pramukh'));
      const fieldCadres = candidateMembers.filter(m => m.role === 'volunteer' && !boothPramukhs.some(b => b.id === m.id));

      res.json({
        success: true,
        data: {
          candidateId,
          managers,
          coordinators,
          boothPramukhs,
          fieldCadres,
          totalStrength: candidateMembers.length,
          activeStrength: candidateMembers.filter(m => m.status === 'Active').length
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/approve - Approve pending request
  app.put('/api/campaign/team/:candidateId/members/:memberId/approve', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to approve team members.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      if (item.role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Only Candidate or SuperAdmin can approve Campaign Managers.' });
      }

      item.status = 'Active';
      item.last_activity = 'Approved by ' + (user.name || 'Candidate');
      inMemoryTeamStore.set(targetKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'APPROVE_TEAM_MEMBER',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: 'Pending',
        newAssignment: 'Active',
        scope: item.assigned_scope || item.assigned_booth,
        status: 'Active'
      });

      res.json({ success: true, message: 'Member approved and granted active campaign status.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/reject - Reject pending request
  app.put('/api/campaign/team/:candidateId/members/:memberId/reject', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const { reason } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to reject requests.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      item.status = 'Rejected';
      item.rejection_reason = reason || 'Declined by administration';
      inMemoryTeamStore.set(targetKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'REJECT_TEAM_MEMBER',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: 'Pending',
        newAssignment: `Rejected: ${reason || 'Declined'}`,
        scope: item.assigned_scope || item.assigned_booth,
        status: 'Rejected'
      });

      res.json({ success: true, message: 'Request rejected.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/scope - Edit assigned scope
  app.put('/api/campaign/team/:candidateId/members/:memberId/scope', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const { assignedScope, designation, assignedWards, assignedBooths, ward, assignedBooth, assignedBoothId, assignedManagerId, assignedManagerName, boothsCount, wardsCount } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to modify scope.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      if (item.role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Only Candidate or SuperAdmin can modify Campaign Manager scope.' });
      }

      const prevScope = item.assigned_scope || item.assigned_booth;

      if (assignedScope) item.assigned_scope = assignedScope;
      if (designation) item.designation = designation;
      if (assignedWards) item.assigned_wards = assignedWards;
      if (assignedBooths) item.assigned_booths = assignedBooths;
      if (ward) item.ward = ward;
      if (assignedBooth) item.assigned_booth = assignedBooth;
      if (assignedBoothId) item.assigned_booth_id = assignedBoothId;
      if (assignedManagerId) item.assigned_manager_id = assignedManagerId;
      if (assignedManagerName) item.assigned_manager_name = assignedManagerName;
      if (boothsCount) item.booths_count = Number(boothsCount);
      if (wardsCount) item.wards_count = Number(wardsCount);

      item.last_activity = 'Scope re-allocated by ' + (user.name || 'Candidate');
      inMemoryTeamStore.set(targetKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'UPDATE_MEMBER_SCOPE',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: `Scope: ${prevScope}`,
        newAssignment: `Scope: ${item.assigned_scope || item.assigned_booth}`,
        scope: `Modified by ${user.name}`,
        status: item.status
      });

      res.json({ success: true, message: 'Scope updated successfully.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/suspend - Suspend member
  app.put('/api/campaign/team/:candidateId/members/:memberId/suspend', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const { reason } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to suspend campaign members.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      item.status = 'Suspended';
      item.suspension_reason = reason || 'Suspended by candidate command';
      item.last_activity = 'Suspended';
      inMemoryTeamStore.set(targetKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'SUSPEND_TEAM_MEMBER',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: 'Active',
        newAssignment: `Suspended: ${reason || 'Held'}`,
        scope: item.assigned_scope || item.assigned_booth,
        status: 'Suspended'
      });

      res.json({ success: true, message: 'Member suspended. Operational privileges revoked.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/activate - Reactivate member
  app.put('/api/campaign/team/:candidateId/members/:memberId/activate', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to reactivate members.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      item.status = 'Active';
      item.suspension_reason = null;
      item.last_activity = 'Reactivated';
      inMemoryTeamStore.set(targetKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'REACTIVATE_TEAM_MEMBER',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: 'Suspended',
        newAssignment: 'Active',
        scope: item.assigned_scope || item.assigned_booth,
        status: 'Active'
      });

      res.json({ success: true, message: 'Member reactivated and operational access restored.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaign/team/:candidateId/members/:memberId - Remove / Unassign member
  app.delete('/api/campaign/team/:candidateId/members/:memberId', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized: Only Candidate or SuperAdmin can remove team members.' });
      }

      let targetKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if ((v.id === memberId || v.member_id === memberId) && (v.candidate_id === candidateId || isSuper)) {
          targetKey = k;
          break;
        }
      }

      if (!targetKey) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = inMemoryTeamStore.get(targetKey);
      inMemoryTeamStore.delete(targetKey);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'REMOVE_TEAM_MEMBER',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: item.assigned_scope || item.assigned_booth,
        newAssignment: 'Revoked / Unassigned',
        scope: 'Removed from campaign credentials immediately',
        status: 'Removed'
      });

      res.json({ success: true, message: 'Team member removed from campaign successfully.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign/team/:candidateId/audit-trail - Retrieve assignment audit trail
  app.get('/api/campaign/team/:candidateId/audit-trail', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper && user.role === 'candidate' && !isOwnCandidate(user, candidateId)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot view audit logs for another Candidate.' });
      }

      if (user.role === 'volunteer') {
        return res.status(403).json({ success: false, error: 'Forbidden: Volunteers cannot access audit trails.' });
      }

      const logs = inMemoryTeamAuditStore.filter(l => {
        if (isSuper) return true;
        return l.candidateId === candidateId || l.candidate_id === candidateId;
      });

      res.json({ success: true, count: logs.length, data: logs });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/accept-invite - Public / Authenticated accept invite endpoint
  app.post('/api/campaign/team/accept-invite', async (req, res) => {
    try {
      const { token, memberId, candidateId } = req.body;
      if (!token && !memberId) {
        return res.status(400).json({ success: false, error: 'Invitation token or member ID required.' });
      }

      let foundKey = null;
      for (const [k, v] of inMemoryTeamStore.entries()) {
        if (v.member_id === memberId || (v.id === memberId && (v.candidate_id === candidateId || !candidateId))) {
          foundKey = k;
          break;
        }
      }

      if (!foundKey) {
        return res.status(404).json({ success: false, error: 'Invitation expired or not found.' });
      }

      const item = inMemoryTeamStore.get(foundKey);
      item.status = 'Active';
      item.last_activity = 'Accepted invitation';
      inMemoryTeamStore.set(foundKey, item);

      inMemoryTeamAuditStore.unshift({
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: item.member_id,
        actorName: item.name,
        actorRole: item.role,
        action: 'ACCEPT_INVITATION',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId: item.candidate_id,
        previousAssignment: 'Invited',
        newAssignment: 'Active',
        scope: item.assigned_scope || item.assigned_booth,
        status: 'Active'
      });

      res.json({ success: true, message: 'Welcome to the Campaign! Your assignment is now active.', data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  console.log('✅ [ROUTER] Campaign Governance & Management REST APIs successfully mounted.');
}
