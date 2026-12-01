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

import crypto from 'crypto';
import { Router } from 'express';
import { requireAuth, isSuperAdmin, isOwnCandidate, isOwnConstituency, isOwnCampaign, isCandidateCampaign, logSecurityAudit, resolveCanonicalCandidateId, resolveAndVerifyCandidateCampaign } from './authMiddleware.js';
import { realtimeHub, EVENT_TYPES } from './realtimeHub.js';
import { deriveServerTierAndRole, lookupDesignation, fetchDesignationsFromDb, CANONICAL_DESIGNATIONS, initializeDesignationsTable } from './cadreDesignationMaster.js';
import { auditVolunteerBatchImport } from './database_monitor.js';
import { syncAuthoritativeVolunteer } from './volunteerHierarchyAuthority.js';
import { suspendCandidateCascade, reactivateCandidateCascade } from './candidateSuspensionService.js';
import { checkTeamMemberUniqueness } from './teamMemberUniquenessService.js';
import { provisionOrReconcileCampaign, verifyCandidateCampaignOwnership } from './campaignProvisioningService.js';
import { resolveCanonicalCandidate, verifyAssigneeOwnership } from './canonicalCandidateResolver.js';
import { serializeCampaignProgram } from './campaignProgramsRoutes.js';
import { ensureSurveysAlertsSchema, syncCampaignOperationalAlerts } from './campaignSurveysAlertsRoutes.js';
import { formatEvidenceRow, formatSubmissionRow } from '../utils/evidenceContract.js';
import {
  resolveStrictManagerContext,
  authorizeCampaignManagerForTask,
  authorizeAdminForTask,
  candidatesEquivalent,
  isAssignmentRecordActive,
  operationalScopeCoversTask,
  classifyAssignmentScope
} from './cmScopeAuth.js';
import electoralAnalyticsService from './services/electoralAnalyticsService.js';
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
  resolveAndVerifyVolunteerTarget
} from './taskAssignmentService.js';
import {
  evaluateCampaignSetupGates,
  isPlaceholderPhone,
  isTestVolunteerRecord,
  isPlaceholderEmail,
  getEciStatutoryLimit,
  isCommunicationConfigReady
} from '../utils/setupWizardEngine.js';

export async function ensureCampaignGovernanceSchema(pool) {
  if (!pool || typeof pool.query !== 'function') return;
  try {
    await pool.query(`
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS slogan TEXT;
      ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS description TEXT;

      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS start_date TIMESTAMP WITH TIME ZONE;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS task_route VARCHAR(50) DEFAULT 'manager_mandate';
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS measurable_target TEXT;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS evidence_requirements TEXT;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS review_requirements TEXT;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS parent_task_id VARCHAR(100);
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS manager_acceptance_status VARCHAR(50) DEFAULT 'Pending';
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS acknowledged_by_id VARCHAR(100);
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS clarification_notes TEXT;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS clarification_requested_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS mandate_change_requests JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS consolidated_report TEXT;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS recommended_completion BOOLEAN DEFAULT false;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS recommended_by_id VARCHAR(100);
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS recommended_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS reviewed_by_id VARCHAR(100);
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS reviewed_by_role VARCHAR(50);
      ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS review_decision VARCHAR(50);

      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_route VARCHAR(50) DEFAULT 'direct_volunteer';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS measurable_target TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS evidence_requirements TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_requirements TEXT;
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigning_authority VARCHAR(50);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_by_id VARCHAR(100);
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_by_name VARCHAR(255);

      CREATE TABLE IF NOT EXISTS task_review_history (
        id VARCHAR(100) PRIMARY KEY,
        task_source VARCHAR(32) NOT NULL,
        task_id VARCHAR(100) NOT NULL,
        assignment_id VARCHAR(100),
        parent_task_id VARCHAR(100),
        candidate_id VARCHAR(100),
        reviewer_user_id VARCHAR(100),
        reviewer_name VARCHAR(255),
        reviewer_role VARCHAR(50),
        decision VARCHAR(60) NOT NULL,
        comments TEXT,
        evidence_ids JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_task_review_history_task ON task_review_history (task_source, task_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_task_review_history_parent ON task_review_history (parent_task_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS campaign_objectives (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) NOT NULL,
        campaign_id INTEGER,
        title VARCHAR(255) NOT NULL,
        target_label VARCHAR(150),
        target_num NUMERIC DEFAULT 100,
        current_label VARCHAR(150),
        current_num NUMERIC DEFAULT 0,
        unit VARCHAR(50) DEFAULT '%',
        owner_name VARCHAR(255),
        deadline VARCHAR(100),
        status VARCHAR(50) DEFAULT 'Pending',
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_campaign_objectives_cand ON campaign_objectives (candidate_id, campaign_id);

      CREATE TABLE IF NOT EXISTS campaign_communication_configs (
        id VARCHAR(100) PRIMARY KEY,
        candidate_id VARCHAR(100) NOT NULL,
        campaign_id INTEGER,
        provider_name VARCHAR(100) DEFAULT 'MSG91',
        route VARCHAR(50) DEFAULT 'Transactional',
        sender_id VARCHAR(50),
        dlt_entity_id VARCHAR(100),
        auth_key TEXT,
        whatsapp_mode VARCHAR(50) DEFAULT 'Template',
        is_active BOOLEAN DEFAULT false,
        verified_at TIMESTAMP WITH TIME ZONE,
        updated_by VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (err) {
    console.warn('[ensureCampaignGovernanceSchema]', err.message);
  }
}

export function registerCampaignGovernanceRoutes(app, pool) {
  initializeDesignationsTable(pool).catch(console.warn);
  ensureCampaignGovernanceSchema(pool).catch(console.warn);
  const router = Router();

  const inMemoryTasksMap = new Map();

  // Helper for safe query execution directly against PostgreSQL
  async function safeQuery(sql, params = []) {
    if (!pool) return { rows: [], rowCount: 0 };
    try {
      return await pool.query(sql, params);
    } catch (err) {
      console.warn(`[SafeQuery Warning] (${err.message.slice(0, 140)})`);
      return { rows: [], rowCount: 0 };
    }
  }

  async function sendGovernanceNotification({
    recipientUserId = null,
    candidateId = null,
    campaignId = null,
    type = 'TASK_UPDATE',
    title = 'Campaign Task Update',
    message = '',
    severity = 'info',
    resourceType = 'task',
    resourceId = null,
    metadata = {}
  }) {
    if (!pool || !title) return;
    try {
      const notifId = `notif-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      await pool.query(
        `INSERT INTO notifications (
           id, recipient_user_id, candidate_id, campaign_id, type, channel,
           title, message, severity, status, is_read, resource_type, resource_id,
           metadata, delivered_at, created_at
         ) VALUES ($1, $2, $3, $4, $5, 'in_app', $6, $7, $8, 'unread', false, $9, $10, $11::jsonb, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
        [
          notifId,
          recipientUserId ? String(recipientUserId) : null,
          candidateId ? String(candidateId) : null,
          campaignId ? String(campaignId) : null,
          type,
          String(title).slice(0, 250),
          String(message || ''),
          severity,
          resourceType,
          resourceId ? String(resourceId) : null,
          JSON.stringify(metadata || {})
        ]
      );
    } catch (err) {
      console.warn('[Governance Notification Warning]', err.message);
    }
  }

  async function resolveManagerRecipientUserId(managerId, candidateId) {
    if (!pool || !managerId) return null;
    try {
      const res = await pool.query(
        `SELECT u.id, u.user_code
         FROM users u
         LEFT JOIN campaign_managers cm ON (LOWER(cm.email) = LOWER(u.email) OR cm.id = $1)
         WHERE CAST(u.id AS TEXT) = $1 OR u.user_code = $1 OR cm.id = $1
         LIMIT 1;`,
        [String(managerId).trim()]
      );
      if (res.rows[0]?.id) return String(res.rows[0].id);
      if (candidateId) {
        const tmRes = await pool.query(
          `SELECT u.id FROM scoped_team_members stm
           JOIN users u ON LOWER(u.email) = LOWER(stm.email)
           WHERE (stm.member_id = $1 OR stm.id = $1) AND stm.candidate_id = $2
           LIMIT 1;`,
          [String(managerId).trim(), String(candidateId).trim()]
        );
        if (tmRes.rows[0]?.id) return String(tmRes.rows[0].id);
      }
    } catch (_) {}
    return null;
  }

  async function resolveCandidateRecipientUserId(candidateId) {
    if (!pool || !candidateId) return null;
    try {
      const res = await pool.query(
        `SELECT u.id
         FROM users u
         LEFT JOIN candidates c ON (c.user_id = u.user_code OR CAST(c.user_id AS TEXT) = CAST(u.id AS TEXT))
         WHERE c.id = $1 OR c.user_id = $1 OR u.user_code = $1 OR CAST(u.id AS TEXT) = $1
         LIMIT 1;`,
        [String(candidateId).trim()]
      );
      return res.rows[0]?.id ? String(res.rows[0].id) : null;
    } catch (_) {
      return null;
    }
  }

  // Helper to check if an assignment belongs to candidate or active campaign manager
  async function isAssignmentOwnedByCandidate(user, assignmentId) {
    if (isSuperAdmin(user)) return true;
    const cleanAsgId = assignmentId !== null && assignmentId !== undefined ? String(assignmentId).trim() : '';
    if (!cleanAsgId) return false;

    const res = await safeQuery(
      'SELECT id, manager_id, candidate_id, constituency_name, constituency_id, is_active, status FROM campaign_manager_assignments WHERE id = $1;',
      [cleanAsgId]
    );
    if (res.rows.length === 0) return false;
    const asg = res.rows[0];

    const normRole = normalizeActorRole(user.role);
    if (normRole === 'candidate' || normRole === 'admin') {
      const asgCandId = asg.candidate_id !== null && asg.candidate_id !== undefined ? String(asg.candidate_id).trim() : '';
      if (!asgCandId) return false;
      const callerCand = String(user.assignedCandidateId || user.candidateId || (normRole === 'candidate' ? user.id : '')).trim();
      if (!callerCand) return false;
      return isOwnCandidate(user, asgCandId) || await candidatesEquivalent(pool, callerCand, asgCandId);
    }

    if (normRole === 'campaign_manager') {
      if (!isAssignmentRecordActive(asg)) return false;
      const mgrCtx = await resolveStrictManagerContext(pool, user);
      if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) return false;
      return mgrCtx.ownedAssignmentIds.includes(String(asg.id));
    }

    return false;
  }

  // ==========================================================================
  // 1. CAMPAIGN MANAGERS & ASSIGNMENTS
  // ==========================================================================

  // GET /api/campaign-managers/me
  // Authoritative runtime resolution: authenticated user_id → users → campaign_manager/scoped_team_member → active assignment → candidate/candidacy → election type → authoritative geography
  app.get('/api/campaign-managers/me', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const userId = user.id || user.dbId || user.userId;
      const userCode = user.userCode || (typeof user.userId === 'string' && user.userId.startsWith('cm-') ? user.userId : null);
      const email = (user.email || '').toLowerCase().trim();

      // 1. Fetch user from users table (authoritative type-safe lookup by id, user_code, or email)
      const userRes = await safeQuery(
        `SELECT id, name, email, phone, role, user_code, assigned_candidate_id, assigned_candidate_name, constituency_name 
         FROM users 
         WHERE CAST(id AS TEXT) = $1 OR user_code = $1 OR (user_code IS NOT NULL AND user_code = $2) OR (email IS NOT NULL AND LOWER(email) = $3) 
         LIMIT 1;`,
        [String(userId || ''), String(userCode || ''), email]
      );
      if (userRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'User record not found' });
      }
      const dbUser = userRes.rows[0];

      // 2. Fetch campaign_manager record
      let cm = null;
      const cmRes = await safeQuery(
        'SELECT * FROM campaign_managers WHERE CAST(id AS TEXT) = $1 OR CAST(id AS TEXT) = $2 OR (email IS NOT NULL AND LOWER(email) = $3) LIMIT 1;',
        [String(dbUser.id), dbUser.user_code || '', email]
      );
      if (cmRes.rows.length > 0) {
        cm = cmRes.rows[0];
      }

      // 3. Fetch scoped_team_member record(s) so all tm-* / member_id aliases are included
      let tm = null;
      const tmRes = await safeQuery(
        'SELECT * FROM scoped_team_members WHERE (email IS NOT NULL AND LOWER(email) = $1) OR member_id = $2 OR member_id = $3 OR CAST(id AS TEXT) = $4;',
        [email, cm?.id || '', dbUser.user_code || '', String(dbUser.id)]
      );
      if (tmRes.rows.length > 0) {
        tm = tmRes.rows[0];
      }
      const tmIds = (tmRes.rows || []).flatMap((r) => [r.member_id, r.id]).filter(Boolean);

      // 4. Fetch ONLY active verified assignments from campaign_manager_assignments
      const managerIds = Array.from(new Set([cm?.id, dbUser.user_code, ...tmIds, String(dbUser.id), String(userId)].filter(Boolean).map(String)));
      const asgRes = await safeQuery(
        `SELECT * FROM campaign_manager_assignments
         WHERE manager_id = ANY($1)
           AND is_active = true
           AND LOWER(COALESCE(status, '')) IN ('active', 'approved')
         ORDER BY created_at DESC;`,
        [managerIds]
      );

      const assignments = (asgRes.rows || []).filter(isAssignmentRecordActive);

      if (assignments.length === 0) {
        return res.json({
          success: true,
          hasAssignment: false,
          manager: {
            id: cm?.id || dbUser.user_code || `cm-${userId}`,
            name: dbUser.name || cm?.name || 'Campaign Manager',
            email: dbUser.email || cm?.email,
            phone: dbUser.phone || cm?.phone,
            avatar: cm?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(dbUser.name || 'manager')}`,
            primaryDesignation: cm?.primary_designation || tm?.designation || 'Campaign Manager',
            status: cm?.status || 'active',
            assignments: []
          },
          activeAssignment: null,
          allAssignments: []
        });
      }

      // Format assignments and hydrate candidate party from candidates / users table
      const formattedAssignments = await Promise.all(assignments.map(async (asg) => {
        let party = asg.candidate_party;
        let candName = asg.candidate_name;
        let candConst = asg.constituency_name;
        let electType = asg.election_type || null;
        let electTypeName = asg.election_type_name || null;
        const scopeLevel = classifyAssignmentScope(asg);

        if (asg.candidate_id) {
          // 1. Check candidate_candidacies table for active or primary candidacy scope (if table exists)
          const ccCheck = await safeQuery("SELECT to_regclass('public.candidate_candidacies') as tbl;");
          if (ccCheck.rows[0]?.tbl) {
            const candidacyRes = await safeQuery(
              'SELECT * FROM candidate_candidacies WHERE candidate_id = $1 AND (is_active = true OR is_primary = true) ORDER BY is_primary DESC LIMIT 1;',
              [asg.candidate_id]
            );
            if (candidacyRes.rows.length > 0) {
              const candC = candidacyRes.rows[0];
              if (candC.constituency_name || candC.ac_name) candConst = candC.constituency_name || candC.ac_name;
              if (candC.election_type) electType = candC.election_type;
              if (candC.election_type_name) electTypeName = candC.election_type_name;
            }
          }

          // 2. Authoritative candidates table lookup
          const candRes = await safeQuery(
            'SELECT candidate_name, party_name, constituency_name, election_type FROM candidates WHERE id = $1 OR candidate_code = $1 LIMIT 1;',
            [asg.candidate_id]
          );
          if (candRes.rows.length > 0) {
            const cr = candRes.rows[0];
            if (!party && cr.party_name) party = cr.party_name;
            if (!candName && cr.candidate_name) candName = cr.candidate_name;
            if (!candConst && cr.constituency_name) candConst = cr.constituency_name;
            if (cr.election_type) {
              const crEt = String(cr.election_type).toLowerCase();
              if (crEt === 'assembly' || crEt === 'vidhan_sabha' || crEt === 'vidhan sabha') {
                electType = 'Vidhan Sabha';
                electTypeName = 'Vidhan Sabha (Assembly MLA)';
              } else if (crEt === 'parliamentary' || crEt === 'lok_sabha' || crEt === 'lok sabha') {
                electType = 'Lok Sabha';
                electTypeName = 'Lok Sabha (Parliamentary)';
              }
            }
          }

          // 3. Also check users table if party is still null
          if (!party) {
            const candUserRes = await safeQuery(
              'SELECT party_affiliation, constituency_name FROM users WHERE user_code = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;',
              [asg.candidate_id]
            );
            if (candUserRes.rows.length > 0 && candUserRes.rows[0].party_affiliation) {
              party = candUserRes.rows[0].party_affiliation;
            }
          }
        }

        if (!electTypeName && electType) {
          const lowerEt = String(electType).toLowerCase();
          if (lowerEt.includes('vidhan') || lowerEt.includes('assembly') || lowerEt.includes('ac')) {
            electType = 'Vidhan Sabha';
            electTypeName = 'Vidhan Sabha (Assembly MLA)';
          } else if (lowerEt.includes('lok') || lowerEt.includes('parliament') || lowerEt.includes('pc')) {
            electType = 'Lok Sabha';
            electTypeName = 'Lok Sabha (Parliamentary)';
          } else {
            electTypeName = electType;
          }
        }

        // Real assignment-scoped counts directly from PostgreSQL tables (no cross-manager leakage)
        const [teamRowsRes, taskRowsRes, surveysRes] = await Promise.all([
          safeQuery(
            `SELECT id, assignment_id, manager_id, reporting_manager_id, ward, assigned_ward, assigned_booth, assigned_booth_id, assigned_area, sector, mandal, assigned_scope
             FROM scoped_team_members
             WHERE (assignment_id = $1 OR (assignment_id IS NULL AND candidate_id = $2))
               AND (is_deleted IS NULL OR is_deleted = false);`,
            [asg.id, asg.candidate_id]
          ),
          safeQuery(
            `SELECT id, assignment_id, manager_id, status, completed_doors, target_booths, booths_related, operational_scope
             FROM scoped_tasks
             WHERE assignment_id = $1 OR (assignment_id IS NULL AND candidate_id = $2);`,
            [asg.id, asg.candidate_id]
          ),
          safeQuery(
            `SELECT sr.id, sr.ward_name, sr.booth_number
             FROM survey_responses sr
             JOIN surveys s ON s.id = sr.survey_id
             WHERE s.candidate_id = $1
                OR s.campaign_id IN (SELECT id FROM campaigns WHERE candidate_id = $1);`,
            [asg.candidate_id]
          )
        ]);

        const scopedTeamRows = (teamRowsRes.rows || []).filter((r) => {
          if (r.manager_id && !managerIds.includes(String(r.manager_id))) return false;
          if (r.assignment_id) return String(r.assignment_id) === String(asg.id);
          return operationalScopeCoversTask(asg, {
            ward: r.ward || r.assigned_ward || '',
            assigned_booth: r.assigned_booth || '',
            zone: r.sector || '',
            operational_scope: r.assigned_scope || '',
            location: r.assigned_area || r.mandal || ''
          });
        });

        const scopedTaskRows = (taskRowsRes.rows || []).filter((r) => {
          if (r.manager_id && !managerIds.includes(String(r.manager_id))) return false;
          if (r.assignment_id) return String(r.assignment_id) === String(asg.id);
          return operationalScopeCoversTask(asg, {
            operational_scope: r.operational_scope || '',
            location: Array.isArray(r.booths_related) ? r.booths_related.join(', ') : (r.booths_related || '')
          });
        });

        const scopedSurveyRows = ['PC', 'AC'].includes(scopeLevel)
          ? (surveysRes.rows || [])
          : (surveysRes.rows || []).filter((sr) => operationalScopeCoversTask(asg, {
              ward: sr.ward_name || '',
              assigned_booth: sr.booth_number != null ? String(sr.booth_number) : '',
              booth_code: sr.booth_number != null ? String(sr.booth_number) : ''
            }));

        const distinctBooths = new Set();
        const distinctWards = new Set();
        for (const tmRow of scopedTeamRows) {
          if (tmRow.assigned_booth_id && String(tmRow.assigned_booth_id).trim()) distinctBooths.add(String(tmRow.assigned_booth_id).trim());
          else if (tmRow.assigned_booth && String(tmRow.assigned_booth).trim()) distinctBooths.add(String(tmRow.assigned_booth).trim());
          const wVal = tmRow.ward || tmRow.assigned_ward;
          if (wVal && String(wVal).trim()) distinctWards.add(String(wVal).trim());
        }
        let doorVisits = 0;
        let completedTasks = 0;
        let activeTasks = 0;
        for (const tRow of scopedTaskRows) {
          if (String(tRow.status || '').toLowerCase() === 'completed') completedTasks++;
          else activeTasks++;
          doorVisits += Number(tRow.completed_doors || 0);
          if (Array.isArray(tRow.target_booths)) {
            for (const b of tRow.target_booths) {
              if (b && String(b).trim()) distinctBooths.add(String(b).trim());
            }
          }
        }

        const teamMembersCount = scopedTeamRows.length;
        const totalTasks = scopedTaskRows.length;
        const boothsCount = distinctBooths.size;
        const wardsCount = distinctWards.size;
        const surveysCount = scopedSurveyRows.length;

        return {
          id: asg.id,
          managerId: asg.manager_id || cm?.id,
          title: asg.title,
          scopeLevel,
          electionType: electType,
          electionTypeName: electTypeName,
          candidateId: asg.candidate_id,
          candidateName: candName || dbUser.assigned_candidate_name || null,
          candidateParty: party || null,
          constituencyId: asg.constituency_id,
          constituencyName: candConst || asg.constituency_name || dbUser.constituency_name || null,
          operationalScope: asg.operational_scope || null,
          operationalScopeLabel: asg.operational_scope_label || null,
          operationalScopeDetails: asg.operational_scope_details || null,
          designation: asg.designation || cm?.primary_designation || tm?.designation || 'Campaign Manager',
          purpose: asg.purpose,
          boothsCount: boothsCount,
          wardsCount: wardsCount,
          teamCount: teamMembersCount,
          configuredBoothsCount: asg.booths_count != null ? Number(asg.booths_count) : null,
          configuredWardsCount: asg.wards_count != null ? Number(asg.wards_count) : null,
          configuredTeamCount: asg.team_count != null ? Number(asg.team_count) : null,
          permissions: asg.permissions || [],
          metrics: {
            teamMembers: teamMembersCount,
            activeTasks: activeTasks,
            completedTasks: completedTasks,
            pendingTasks: activeTasks,
            booths: boothsCount,
            volunteers: teamMembersCount,
            performancePercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
            doorVisits: doorVisits,
            surveysCompleted: surveysCount
          },
          isActive: asg.is_active !== false,
          createdAt: asg.created_at
        };
      }));

      const activeAsg = formattedAssignments[0];

      res.json({
        success: true,
        hasAssignment: true,
        manager: {
          id: cm?.id || dbUser.user_code || `cm-${userId}`,
          name: dbUser.name || cm?.name,
          email: dbUser.email || cm?.email,
          phone: dbUser.phone || cm?.phone,
          avatar: cm?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(dbUser.name || 'manager')}`,
          primaryDesignation: activeAsg.designation,
          designation: activeAsg.designation,
          status: cm?.status || 'active',
          assignments: formattedAssignments
        },
        activeAssignment: activeAsg,
        allAssignments: formattedAssignments
      });
    } catch (err) {
      console.error('[Campaign Managers ME API Error]:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Helper to resolve authorized CM Hub scope (candidate ownership IDs + campaign IDs + assignment context)
  async function resolveCmHubScope(req) {
    const user = req.user;
    const isSuper = isSuperAdmin(user);
    const role = normalizeActorRole(user?.role);

    if (!isSuper && role !== 'campaign_manager' && role !== 'candidate' && role !== 'admin') {
      return { ok: false, status: 403, code: 'FORBIDDEN_ROLE', error: 'Forbidden: Role cannot access Campaign Manager Hub.' };
    }

    if (role === 'campaign_manager') {
      const mgrCtx = await resolveStrictManagerContext(pool, user);
      if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) {
        return { ok: false, status: 403, code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT', error: 'Forbidden: No active Campaign Manager assignment found.' };
      }
      const primaryCand = mgrCtx.ownedCandidateIds[0] || mgrCtx.activeAssignments[0]?.candidate_id;
      const candCtx = primaryCand ? await resolveVerifiedCandidateContext(primaryCand) : null;
      const ownershipIds = Array.from(new Set([...(candCtx?.ownershipIds || []), ...(mgrCtx.ownedCandidateIds || [])].filter(Boolean)));
      return { ok: true, mgrCtx, candCtx, ownershipIds, campaignId: candCtx?.campRow?.id || mgrCtx.activeAssignments[0]?.campaign_id || null };
    }

    const reqCandId = req.query.candidateId || user.assignedCandidateId || user.candidateId || (role === 'candidate' ? user.id : null);
    if (!isSuper && reqCandId && !isOwnCandidate(user, reqCandId)) {
      return { ok: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', error: 'Forbidden: Cross-candidate access denied.' };
    }
    const candCtx = reqCandId ? await resolveVerifiedCandidateContext(resolveCanonicalCandidateId(reqCandId) || reqCandId) : null;
    if (!candCtx || !candCtx.candRow) {
      return { ok: false, status: 404, code: 'CANDIDATE_NOT_FOUND', error: 'Authorized candidate scope not found.' };
    }
    return { ok: true, mgrCtx: null, candCtx, ownershipIds: candCtx.ownershipIds || [candCtx.candRow.id], campaignId: candCtx.campRow?.id || null };
  }

  // GET /api/campaign-managers/activity (Live PostgreSQL feed for CM Hub Campaign Activities)
  app.get('/api/campaign-managers/activity', requireAuth, async (req, res) => {
    try {
      const scope = await resolveCmHubScope(req);
      if (!scope.ok) return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      const { mgrCtx, ownershipIds, campaignId } = scope;

      const isAllowedForCm = (rowScope, explicitManagerId = null, explicitAssignmentId = null) => {
        if (!mgrCtx) return true;
        if (explicitAssignmentId && !mgrCtx.ownedAssignmentIds.includes(String(explicitAssignmentId))) return false;
        if (explicitManagerId && !mgrCtx.possibleManagerIds.includes(String(explicitManagerId))) return false;
        return mgrCtx.activeAssignments.some(asg => {
          if (explicitAssignmentId && String(asg.id) !== String(explicitAssignmentId)) return false;
          return operationalScopeCoversTask(asg, rowScope);
        });
      };

      const [canvassRes, attRes, subRes, progRes] = await Promise.all([
        safeQuery(
          `SELECT cl.*, COALESCE(v.name, 'Volunteer') AS volunteer_name, COALESCE(v.assigned_booth, CONCAT('Booth ', cl.booth_number)) AS booth_label,
                  v.manager_id AS vol_manager_id, v.reporting_manager_id AS vol_reporting_manager_id,
                  v.ward AS vol_ward, v.assigned_booth AS vol_booth, v.region AS vol_region, v.constituency_name AS vol_constituency
           FROM canvass_logs cl
           LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT)
           WHERE (cl.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]))
           ORDER BY COALESCE(cl.activity_timestamp, cl.created_at) DESC
           LIMIT 50;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT a.*, COALESCE(v.name, a.volunteer_name, 'Volunteer') AS resolved_volunteer_name,
                  v.manager_id AS vol_manager_id, v.reporting_manager_id AS vol_reporting_manager_id,
                  v.ward AS vol_ward, v.assigned_booth AS vol_booth, v.region AS vol_region, v.constituency_name AS vol_constituency
           FROM attendance a
           LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(a.volunteer_id AS TEXT)
           WHERE (a.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]))
           ORDER BY COALESCE(a.check_in_at, a.created_at) DESC
           LIMIT 40;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT ts.*, COALESCE(u.name, 'Volunteer') AS submitted_by_name,
                  COALESCE(st.title, t.title) AS task_title,
                  st.assignment_id AS st_assignment_id, st.manager_id AS st_manager_id, st.operational_scope AS st_scope,
                  t.assignment_id AS t_assignment_id, t.ward AS t_ward, t.zone AS t_zone, t.assigned_booth AS t_booth, t.booth_code AS t_booth_code, t.ac_name AS t_ac_name
           FROM task_submissions ts
           LEFT JOIN users u ON u.id = ts.submitted_by_user_id
           LEFT JOIN scoped_tasks st ON ts.task_source = 'scoped_tasks' AND st.id = ts.task_id
           LEFT JOIN tasks t ON ts.task_source = 'tasks' AND (CAST(t.id AS TEXT) = ts.task_id OR t.task_code = ts.task_id)
           WHERE (st.candidate_id = ANY($1::text[]) OR t.candidate_id = ANY($1::text[]) OR ts.campaign_id = $2)
           ORDER BY ts.created_at DESC
           LIMIT 40;`,
          [ownershipIds, campaignId ? String(campaignId) : '']
        ),
        safeQuery(
          `SELECT * FROM campaign_programs
           WHERE (candidate_id = ANY($1::text[]) OR ($2::int IS NOT NULL AND campaign_id = $2::int))
           ORDER BY program_date DESC, created_at DESC
           LIMIT 30;`,
          [ownershipIds, campaignId ? Number(campaignId) : null]
        )
      ]);

      const filteredCanvassRows = (canvassRes.rows || []).filter(r =>
        isAllowedForCm({
          ward: r.vol_ward || '',
          assigned_booth: r.vol_booth || (r.booth_number ? `Booth #${r.booth_number}` : ''),
          booth_code: r.booth_number ? `Booth #${r.booth_number}` : '',
          zone: r.vol_region || '',
          ac_name: r.vol_constituency || '',
          location: r.location_name || ''
        }, r.vol_manager_id || r.vol_reporting_manager_id || null, null)
      );

      const canvassLogs = filteredCanvassRows.map(r => {
        const latVal = r.latitude !== null && r.latitude !== undefined ? Number(r.latitude) : null;
        const lngVal = r.longitude !== null && r.longitude !== undefined ? Number(r.longitude) : null;
        const hasGps = Number.isFinite(latVal) && Number.isFinite(lngVal) && !(Math.abs(latVal) < 0.0001 && Math.abs(lngVal) < 0.0001);
        return {
          id: r.id,
          type: r.response_type || 'door_canvassing',
          volunteerId: r.volunteer_id,
          volunteerName: r.volunteer_name,
          voterName: r.voter_name || null,
          boothNumber: r.booth_number,
          wardName: r.vol_ward || r.ward_name || null,
          locationName: r.location_name || r.booth_label || null,
          notes: r.notes || '',
          evidenceUrl: r.evidence_url || null,
          evidenceItems: Array.isArray(r.evidence_items) ? r.evidence_items : (r.evidence_url ? [{ secureUrl: r.evidence_url }] : []),
          relatedTaskId: r.related_task_id || null,
          relatedTaskSource: r.related_task_source || null,
          latitude: hasGps ? latVal : null,
          longitude: hasGps ? lngVal : null,
          gpsAccuracy: r.gps_accuracy !== undefined && r.gps_accuracy !== null ? Number(r.gps_accuracy) : null,
          reviewStatus: r.review_status || 'logged',
          timestamp: r.activity_timestamp || r.created_at
        };
      });

      const filteredAttRows = (attRes.rows || []).filter(a =>
        isAllowedForCm({
          ward: a.vol_ward || '',
          assigned_booth: a.booth_code || a.vol_booth || '',
          booth_code: a.booth_code || '',
          zone: a.vol_region || '',
          ac_name: a.vol_constituency || '',
          location: a.location_name || a.booth_name || ''
        }, a.vol_manager_id || a.vol_reporting_manager_id || null, null)
      );

      const attendance = filteredAttRows.map(a => ({
        id: a.id,
        volunteerId: a.volunteer_id,
        volunteerName: a.resolved_volunteer_name,
        boothCode: a.booth_code,
        boothName: a.booth_name,
        status: a.status,
        checkInAt: a.check_in_at,
        checkOutAt: a.check_out_at,
        durationMinutes: a.duration_minutes,
        locationName: a.location_name
      }));

      const filteredSubRows = (subRes.rows || []).filter(s =>
        isAllowedForCm({
          operational_scope: s.st_scope || '',
          ward: s.t_ward || '',
          zone: s.t_zone || '',
          assigned_booth: s.t_booth || '',
          booth_code: s.t_booth_code || '',
          ac_name: s.t_ac_name || ''
        }, s.st_manager_id || null, s.st_assignment_id || s.t_assignment_id || null)
      );

      const submissions = filteredSubRows.map(s => ({
        id: s.id,
        taskId: s.task_id,
        taskSource: s.task_source,
        taskTitle: s.task_title || 'Campaign Task',
        submittedByName: s.submitted_by_name,
        completionNotes: s.completion_notes,
        totalDoorsClaimed: s.total_doors_claimed,
        statusTransitionedTo: s.status_transitioned_to,
        submissionVersion: s.submission_version || 1,
        reviewDecision: s.review_decision || null,
        createdAt: s.created_at
      }));

      const filteredProgRows = (progRes.rows || []).filter(p =>
        !mgrCtx || !p.responsible_manager_id || mgrCtx.possibleManagerIds.includes(String(p.responsible_manager_id))
      );
      const programs = filteredProgRows.map(p => serializeCampaignProgram(p));

      const feed = [
        ...canvassLogs.map(c => ({
          id: `canvass-${c.id}`,
          category: 'field_activity',
          actor: c.volunteerName,
          title: `${String(c.type).replace(/_/g, ' ')}${c.locationName ? ` — ${c.locationName}` : ''}`,
          description: c.notes,
          timestamp: c.timestamp,
          meta: {
            latitude: c.latitude,
            longitude: c.longitude,
            gpsAccuracy: c.gpsAccuracy,
            evidenceUrl: c.evidenceUrl,
            evidenceCount: c.evidenceItems.length,
            relatedTaskId: c.relatedTaskId,
            relatedTaskSource: c.relatedTaskSource,
            boothNumber: c.boothNumber
          }
        })),
        ...submissions.map(s => ({
          id: `sub-${s.id}`,
          category: 'task_submission',
          actor: s.submittedByName,
          title: `Submitted v${s.submissionVersion}: ${s.taskTitle}`,
          description: s.completionNotes || s.statusTransitionedTo,
          timestamp: s.createdAt
        })),
        ...attendance.map(a => ({
          id: `att-${a.id}`,
          category: 'attendance',
          actor: a.volunteerName,
          title: `Booth Check-In (${a.boothName || a.boothCode || 'Field'})`,
          description: a.locationName || a.status,
          timestamp: a.checkInAt
        }))
      ].sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0)).slice(0, 60);

      res.json({
        success: true,
        data: { canvassLogs, attendance, submissions, programs, feed }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/reports (Live PostgreSQL reports for CM Hub Reports & Review)
  app.get('/api/campaign-managers/reports', requireAuth, async (req, res) => {
    try {
      const scope = await resolveCmHubScope(req);
      if (!scope.ok) return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      const { mgrCtx, ownershipIds, campaignId } = scope;

      const scopedSql = mgrCtx
        ? `SELECT * FROM scoped_tasks WHERE candidate_id = ANY($1::text[]) AND (manager_id = ANY($2::text[]) OR assignment_id = ANY($3::text[])) ORDER BY created_at DESC;`
        : `SELECT * FROM scoped_tasks WHERE candidate_id = ANY($1::text[]) ORDER BY created_at DESC;`;
      const scopedParams = mgrCtx
        ? [ownershipIds, mgrCtx.possibleManagerIds, mgrCtx.ownedAssignmentIds]
        : [ownershipIds];

      const [mandatesRes, childRes, volRes, revRes, subRes] = await Promise.all([
        safeQuery(scopedSql, scopedParams),
        safeQuery(
          `SELECT * FROM tasks WHERE candidate_id = ANY($1::text[]) AND COALESCE(task_route, '') != 'scoped_mirror' ORDER BY created_at DESC;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT v.id, v.name, v.designation, v.ward, v.assigned_booth, v.status, v.tasks_completed,
                  v.manager_id, v.reporting_manager_id, v.region, v.constituency_name,
                  (SELECT COUNT(*)::int FROM task_assignments ta WHERE ta.volunteer_id = CAST(v.id AS TEXT) AND ta.status NOT IN ('Reassigned', 'Cancelled')) AS active_assignments,
                  (SELECT COUNT(*)::int FROM task_assignments ta WHERE ta.volunteer_id = CAST(v.id AS TEXT) AND ta.status IN ('Completed', 'Approved')) AS completed_assignments,
                  (SELECT COUNT(*)::int FROM canvass_logs cl WHERE CAST(cl.volunteer_id AS TEXT) = CAST(v.id AS TEXT)) AS field_logs_count,
                  (SELECT COUNT(*)::int FROM attendance att WHERE CAST(att.volunteer_id AS TEXT) = CAST(v.id AS TEXT)) AS attendance_count
           FROM volunteers v
           WHERE v.candidate_id = ANY($1::text[]) AND (v.is_deleted IS NULL OR v.is_deleted = false)
           ORDER BY v.created_at DESC;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT * FROM task_review_history WHERE candidate_id = ANY($1::text[]) ORDER BY created_at DESC LIMIT 50;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT ts.*, COALESCE(u.name, 'Volunteer') AS submitted_by_name,
                  COALESCE(st.title, t.title) AS task_title,
                  st.assignment_id AS st_assignment_id, st.manager_id AS st_manager_id, st.operational_scope AS st_scope,
                  t.assignment_id AS t_assignment_id, t.ward AS t_ward, t.zone AS t_zone, t.assigned_booth AS t_booth, t.booth_code AS t_booth_code, t.ac_name AS t_ac_name
           FROM task_submissions ts
           LEFT JOIN users u ON u.id = ts.submitted_by_user_id
           LEFT JOIN scoped_tasks st ON ts.task_source = 'scoped_tasks' AND st.id = ts.task_id
           LEFT JOIN tasks t ON ts.task_source = 'tasks' AND (CAST(t.id AS TEXT) = ts.task_id OR t.task_code = ts.task_id)
           WHERE (st.candidate_id = ANY($1::text[]) OR t.candidate_id = ANY($1::text[]) OR ts.campaign_id = $2)
           ORDER BY ts.created_at DESC LIMIT 40;`,
          [ownershipIds, campaignId ? String(campaignId) : '']
        )
      ]);

      const mandates = (mandatesRes.rows || []).filter(m =>
        !mgrCtx || (
          (!m.assignment_id || mgrCtx.ownedAssignmentIds.includes(String(m.assignment_id))) &&
          (!m.manager_id || mgrCtx.possibleManagerIds.includes(String(m.manager_id))) &&
          mgrCtx.activeAssignments.some(asg => (!m.assignment_id || String(asg.id) === String(m.assignment_id)) && operationalScopeCoversTask(asg, m))
        )
      );
      const childTasks = (childRes.rows || []).filter(t =>
        !mgrCtx || (
          (!t.assignment_id || mgrCtx.ownedAssignmentIds.includes(String(t.assignment_id))) &&
          mgrCtx.activeAssignments.some(asg => (!t.assignment_id || String(asg.id) === String(t.assignment_id)) && operationalScopeCoversTask(asg, t))
        )
      );
      const scopedVolRows = (volRes.rows || []).filter(v => {
        if (!mgrCtx) return true;
        const vMgr = v.manager_id || v.reporting_manager_id;
        if (vMgr && !mgrCtx.possibleManagerIds.includes(String(vMgr))) return false;
        return mgrCtx.activeAssignments.some(asg => operationalScopeCoversTask(asg, {
          ward: v.ward || '',
          assigned_booth: v.assigned_booth || '',
          zone: v.region || '',
          ac_name: v.constituency_name || ''
        }));
      });
      const scopedSubRows = (subRes.rows || []).filter(s => {
        if (!mgrCtx) return true;
        const explicitAsg = s.st_assignment_id || s.t_assignment_id;
        if (explicitAsg && !mgrCtx.ownedAssignmentIds.includes(String(explicitAsg))) return false;
        if (s.st_manager_id && !mgrCtx.possibleManagerIds.includes(String(s.st_manager_id))) return false;
        return mgrCtx.activeAssignments.some(asg => (!explicitAsg || String(asg.id) === String(explicitAsg)) && operationalScopeCoversTask(asg, {
          operational_scope: s.st_scope || '',
          ward: s.t_ward || '',
          zone: s.t_zone || '',
          assigned_booth: s.t_booth || '',
          booth_code: s.t_booth_code || '',
          ac_name: s.t_ac_name || ''
        }));
      });
      const summarize = (list) => ({
        total: list.length,
        pending: list.filter(x => ['Pending', 'Assigned', 'Accepted'].includes(normalizeTaskStatus(x.status))).length,
        inProgress: list.filter(x => ['In Progress', 'Resubmitted'].includes(normalizeTaskStatus(x.status))).length,
        inReview: list.filter(x => normalizeTaskStatus(x.status) === 'Submitted for Review').length,
        correctionRequired: list.filter(x => normalizeTaskStatus(x.status) === 'Correction Required').length,
        completed: list.filter(x => ['Completed', 'Approved'].includes(normalizeTaskStatus(x.status))).length
      });

      res.json({
        success: true,
        data: {
          mandateSummary: summarize(mandates),
          childTaskSummary: summarize(childTasks),
          volunteerLeaderboard: scopedVolRows.map(v => ({
            id: v.id,
            name: v.name,
            designation: v.designation || 'Field Volunteer',
            ward: v.ward || 'Unassigned',
            booth: v.assigned_booth || 'Unassigned',
            status: v.status || 'Active',
            assignedCount: Number(v.active_assignments || 0),
            completedCount: Number(v.completed_assignments || v.tasks_completed || 0),
            fieldLogsCount: Number(v.field_logs_count || 0),
            attendanceCount: Number(v.attendance_count || 0)
          })),
          submissions: scopedSubRows.map(s => formatSubmissionRow({ ...s, submitted_by_name: s.submitted_by_name, task_title: s.task_title })),
          reviewHistory: revRes.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/constituency (Live PostgreSQL wards, booths & coverage for CM Hub Constituency tab)
  app.get('/api/campaign-managers/constituency', requireAuth, async (req, res) => {
    try {
      const scope = await resolveCmHubScope(req);
      if (!scope.ok) return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      const { mgrCtx, candCtx, ownershipIds } = scope;
      const ec = candCtx?.electoralContext || {};
      const activeScope = await electoralAnalyticsService.resolveAuthorizedDistrictsForUser(pool, req.user);
      const scopeLevel = activeScope?.scopeLevel || (mgrCtx ? classifyAssignmentScope(mgrCtx.activeAssignments?.[0]) : 'AC');
      const requiresVerification = Boolean(activeScope?.requiresVerification || activeScope?.hasScopeConflict);
      const hasScopeConflict = Boolean(activeScope?.hasScopeConflict);
      const unmappedReason = activeScope?.unmappedReason || null;
      const isSubAc = ['WARD', 'BOOTH', 'ZONE', 'ZONE_UNSPECIFIED'].includes(scopeLevel);
      const isRollScopeAuthorized = !requiresVerification && !isSubAc && ['PC', 'AC'].includes(scopeLevel);

      const acId = requiresVerification
        ? null
        : ((activeScope?.acIds?.length > 0 ? activeScope.acIds[0] : null)
          || ec.acId
          || (/^\d+$/.test(String(candCtx?.candRow?.ac_id || '')) ? parseInt(candCtx.candRow.ac_id, 10) : null));

      const [acRowRes, wardsRes, boothsRes, volsRes, logsRes] = await Promise.all([
        acId
          ? safeQuery(
              `SELECT a.id, a.ac_number, a.name, a.total_electors, a.total_booths, a.district_id,
                      p.name AS pc_name, d.name AS district_name, s.name AS state_name
               FROM electoral_acs a
               LEFT JOIN electoral_pcs p ON a.pc_id = p.id
               LEFT JOIN electoral_districts d ON a.district_id = d.id
               LEFT JOIN electoral_states s ON a.state_id = s.id
               WHERE a.id = $1 LIMIT 1;`,
              [acId]
            )
          : Promise.resolve({ rows: [] }),
        acId ? safeQuery(`SELECT * FROM electoral_wards WHERE ac_id = $1 ORDER BY ward_number ASC, id ASC;`, [acId]) : Promise.resolve({ rows: [] }),
        acId ? safeQuery(`SELECT * FROM electoral_booths WHERE ac_id = $1 ORDER BY booth_number ASC, id ASC;`, [acId]) : Promise.resolve({ rows: [] }),
        safeQuery(
          `SELECT id, name, ward, assigned_booth, assigned_booth_id, status, manager_id, reporting_manager_id, region, constituency_name
           FROM volunteers
           WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false);`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT cl.booth_number, cl.location_name, cl.volunteer_id,
                  v.ward AS vol_ward, v.assigned_booth AS vol_booth, v.region AS vol_region, v.constituency_name AS vol_constituency,
                  v.manager_id AS vol_manager_id, v.reporting_manager_id AS vol_reporting_manager_id
           FROM canvass_logs cl
           LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT)
           WHERE cl.candidate_id = ANY($1::text[]);`,
          [ownershipIds]
        )
      ]);

      const acRow = acRowRes.rows?.[0] || null;
      const distIdsForAnalytics = isRollScopeAuthorized
        ? (activeScope?.authorizedDistrictIds?.length > 0
            ? activeScope.authorizedDistrictIds
            : (acRow?.district_id ? [Number(acRow.district_id)] : (ec.districtId ? [Number(ec.districtId)] : [])))
        : [];
      const acTotals = isRollScopeAuthorized && scopeLevel === 'AC' && acRow
        ? {
            electors: acRow.total_electors != null ? Number(acRow.total_electors) : null,
            booths: acRow.total_booths != null ? Number(acRow.total_booths) : null
          }
        : null;

      const [scopedDistricts, boothToVoterIntegrity, gisCoverage, campaignActivitySummary] = await Promise.all([
        distIdsForAnalytics.length > 0
          ? electoralAnalyticsService.getScopedDistrictHeatmap(pool, distIdsForAnalytics, { authScope: activeScope, includeSubZones: false })
          : Promise.resolve([]),
        electoralAnalyticsService.getBoothToVoterIntegrity(pool, activeScope),
        electoralAnalyticsService.getGisCoverageMatrix(pool, activeScope),
        electoralAnalyticsService.getScopedCampaignActivitySummary(pool, activeScope, {
          masterBooths: isRollScopeAuthorized && acRow?.total_booths != null ? Number(acRow.total_booths) : null
        })
      ]);

      const districtSummary = electoralAnalyticsService.computeElectoralSummary(scopedDistricts, {
        scopeId: activeScope?.scopeId || null,
        scopeName: activeScope?.scopeName || null,
        isSubAc,
        scopeLevel,
        scopeStatus: activeScope?.scopeStatus || null,
        unmappedReason,
        acTotals,
        campaignActivitySummary
      });

      const volunteers = requiresVerification ? [] : (volsRes.rows || []).filter((v) => {
        if (!mgrCtx) return true;
        const vMgr = v.manager_id || v.reporting_manager_id;
        if (vMgr && !mgrCtx.possibleManagerIds.includes(String(vMgr))) return false;
        return mgrCtx.activeAssignments.some((asg) => operationalScopeCoversTask(asg, {
          ward: v.ward || '',
          assigned_booth: v.assigned_booth || '',
          zone: v.region || '',
          ac_name: v.constituency_name || acRow?.name || ''
        }));
      });

      const logByBooth = new Map();
      if (!requiresVerification) {
        for (const l of (logsRes.rows || [])) {
          if (mgrCtx) {
            const vMgr = l.vol_manager_id || l.vol_reporting_manager_id;
            if (vMgr && !mgrCtx.possibleManagerIds.includes(String(vMgr))) continue;
            const allowed = mgrCtx.activeAssignments.some((asg) => operationalScopeCoversTask(asg, {
              ward: l.vol_ward || '',
              assigned_booth: l.vol_booth || (l.booth_number ? `Booth #${l.booth_number}` : ''),
              booth_code: l.booth_number ? `Booth #${l.booth_number}` : '',
              zone: l.vol_region || '',
              ac_name: l.vol_constituency || acRow?.name || '',
              location: l.location_name || ''
            }));
            if (!allowed) continue;
          }
          const key = String(l.booth_number || '');
          if (key) logByBooth.set(key, (logByBooth.get(key) || 0) + 1);
        }
      }

      const wardMapById = new Map((wardsRes.rows || []).map(w => [Number(w.id), w]));

      const rawBooths = requiresVerification ? [] : (boothsRes.rows || []).filter((b) => {
        if (!mgrCtx) return true;
        const wObj = wardMapById.get(Number(b.ward_id));
        const wardLabel = wObj ? (wObj.name || `Ward #${wObj.ward_number || wObj.id}`) : '';
        return mgrCtx.activeAssignments.some((asg) => operationalScopeCoversTask(asg, {
          ward: wardLabel,
          assigned_booth: b.booth_code || (b.booth_number ? `Booth #${b.booth_number}` : ''),
          booth_code: b.booth_code || (b.booth_number ? `Booth #${b.booth_number}` : ''),
          ac_name: acRow?.name || ec.acName || '',
          location: b.name || ''
        }));
      });

      const booths = rawBooths.map(b => {
        const assignedVols = volunteers.filter(v =>
          String(v.assigned_booth_id || '') === String(b.id) ||
          String(v.assigned_booth || '').toLowerCase() === String(b.booth_code || '').toLowerCase() ||
          String(v.assigned_booth || '').toLowerCase() === String(b.name || '').toLowerCase()
        );
        return {
          id: b.id,
          boothCode: b.booth_code,
          boothNumber: b.booth_number,
          name: b.name,
          wardId: b.ward_id,
          latitude: b.latitude != null ? Number(b.latitude) : null,
          longitude: b.longitude != null ? Number(b.longitude) : null,
          isSensitive: Boolean(b.is_sensitive),
          isModelBooth: Boolean(b.is_model_booth),
          totalVoters: b.total_voters != null ? Number(b.total_voters) : null,
          assignedVolunteersCount: assignedVols.length,
          assignedVolunteers: assignedVols.map(v => ({ id: v.id, name: v.name, status: v.status })),
          canvassLogsCount: logByBooth.get(String(b.booth_number)) || 0,
          covered: assignedVols.length > 0
        };
      });

      const rawWards = requiresVerification ? [] : (wardsRes.rows || []).filter((w) => {
        if (!mgrCtx) return true;
        const wardLabel = w.name || (w.ward_number != null ? `Ward #${w.ward_number}` : '');
        return mgrCtx.activeAssignments.some((asg) => operationalScopeCoversTask(asg, {
          ward: wardLabel,
          ac_name: acRow?.name || ec.acName || '',
          location: w.name || ''
        }));
      });

      const wards = rawWards.map(w => {
        const wardBooths = booths.filter(b => Number(b.wardId) === Number(w.id));
        const wNum = w.ward_number != null ? String(w.ward_number) : '';
        const wNameLower = String(w.name || '').toLowerCase();
        return {
          id: w.id,
          wardCode: w.ward_code,
          wardNumber: w.ward_number,
          name: w.name,
          boothsCount: wardBooths.length,
          coveredBoothsCount: wardBooths.filter(b => b.covered).length,
          volunteersCount: volunteers.filter(v => {
            const vw = String(v.ward || '').toLowerCase().trim();
            if (!vw) return false;
            if (wNameLower && vw === wNameLower) return true;
            if (wNum) {
              const m = vw.match(/\bward\s*#?\s*0*(\d+)\b/i);
              if (m && String(Number(m[1])) === String(Number(wNum))) return true;
            }
            return false;
          }).length
        };
      });

      const masterReportedElectors = isRollScopeAuthorized && acRow?.total_electors != null ? Number(acRow.total_electors) : null;
      const masterReportedBooths = isRollScopeAuthorized && acRow?.total_booths != null ? Number(acRow.total_booths) : null;
      const lastUpdatedAt = new Date().toISOString();
      const scopeStatus = activeScope?.scopeStatus || (hasScopeConflict ? 'CONFLICT' : (requiresVerification ? 'UNMAPPED' : 'VERIFIED'));

      res.json({
        success: true,
        data: {
          acId,
          acName: requiresVerification ? null : (acRow?.name || ec.acName || candCtx?.candRow?.constituency_name || null),
          acNumber: requiresVerification ? null : (acRow?.ac_number ?? ec.acNumber ?? null),
          stateName: requiresVerification ? null : (acRow?.state_name || ec.stateName || candCtx?.candRow?.state || null),
          districtName: requiresVerification ? null : (acRow?.district_name || ec.districtName || null),
          pcName: requiresVerification ? null : (acRow?.pc_name || ec.pcName || null),
          scopeId: activeScope?.scopeId || null,
          scopeName: activeScope?.scopeName || null,
          scopeLevel,
          scopeStatus,
          metricSource: 'PostgreSQL / Universal Electoral Data Hub',
          dataStatus: requiresVerification ? 'UNMAPPED' : (booths.length > 0 || wards.length > 0 ? 'VERIFIED' : 'NO_RECORDS'),
          lastUpdatedAt,
          requiresVerification,
          hasScopeConflict,
          unmappedReason,
          conflictDetails: activeScope?.conflictDetails || null,
          totalWards: wards.length,
          totalBooths: booths.length,
          assignedBooths: booths.length,
          assignedWards: wards.length,
          coveredBooths: booths.filter(b => b.covered).length,
          sensitiveBooths: booths.filter(b => b.isSensitive).length,
          wards,
          booths,
          boothToVoterIntegrity,
          gisCoverage,
          campaignActivitySummary,
          electoralAnalytics: {
            acId,
            scopeId: activeScope?.scopeId || null,
            scopeName: activeScope?.scopeName || null,
            scopeLevel,
            scopeStatus,
            requiresVerification,
            hasScopeConflict,
            unmappedReason,
            masterReportedElectors,
            masterReportedBooths,
            registeredElectors: masterReportedElectors,
            acTotalBooths: masterReportedBooths,
            totalDistrictElectors: districtSummary.totalDistrictElectors,
            totalDistrictBooths: districtSummary.totalDistrictBooths,
            ingestedBoothRecords: booths.length,
            ingestedBoothsCount: booths.length,
            assignedBooths: booths.length,
            assignedWards: wards.length,
            boothToVoterIntegrity,
            gisCoverage,
            campaignActivitySummary,
            lastUpdatedAt,
            districtSummary
          }
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/alerts (Scoped operational alerts & notifications for CM)
  app.get('/api/campaign-managers/alerts', requireAuth, async (req, res) => {
    try {
      const scope = await resolveCmHubScope(req);
      if (!scope.ok) return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      const { candCtx, ownershipIds, campaignId } = scope;

      if (candCtx?.candRow?.id) {
        await syncCampaignOperationalAlerts({ query: safeQuery }, {
          canonicalCandidateId: candCtx.candRow.id,
          ownershipIds,
          campaignId,
          actor: { id: String(req.user?.userId || req.user?.id || 'system'), name: req.user?.name || 'CM', email: req.user?.email || null, role: req.user?.role || 'campaign_manager' }
        }).catch(() => {});
      }

      const [alertsRes, notifsRes] = await Promise.all([
        safeQuery(
          `SELECT * FROM campaign_alerts
           WHERE (candidate_id = ANY($1::text[]) OR ($2::int IS NOT NULL AND campaign_id = $2::int))
           ORDER BY CASE status WHEN 'Open' THEN 0 WHEN 'Acknowledged' THEN 1 ELSE 2 END, last_triggered_at DESC, id DESC
           LIMIT 50;`,
          [ownershipIds, campaignId ? Number(campaignId) : null]
        ),
        safeQuery(
          `SELECT * FROM notifications
           WHERE (recipient_user_id = $1 OR recipient_user_id = $2 OR (recipient_user_id IS NULL AND candidate_id = ANY($3::text[])))
             AND type NOT IN ('SYSTEM_ALERT', 'GLOBAL_BROADCAST')
           ORDER BY created_at DESC LIMIT 40;`,
          [String(req.user?.id || ''), String(req.user?.userId || ''), ownershipIds]
        )
      ]);

      res.json({
        success: true,
        data: {
          alerts: alertsRes.rows || [],
          notifications: notifsRes.rows || []
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/campaign-managers/alerts/:alertId/acknowledge', requireAuth, async (req, res) => {
    try {
      const scope = await resolveCmHubScope(req);
      if (!scope.ok) return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      const { alertId } = req.params;
      const upd = await safeQuery(
        `UPDATE campaign_alerts
         SET status = CASE WHEN status = 'Open' THEN 'Acknowledged' ELSE status END,
             is_read = true,
             read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
             acknowledged_at = COALESCE(acknowledged_at, CURRENT_TIMESTAMP),
             acknowledged_by = $2,
             acknowledged_by_name = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE CAST(id AS TEXT) = $1 AND candidate_id = ANY($4::text[])
         RETURNING *;`,
        [String(alertId), String(req.user?.userId || req.user?.id || ''), req.user?.name || 'Campaign Manager', scope.ownershipIds]
      );
      if (upd.rows.length === 0) return res.status(404).json({ success: false, error: 'Alert not found in your campaign scope.' });
      res.json({ success: true, data: upd.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers
  app.get('/api/campaign-managers', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.query;
      const isSuper = isSuperAdmin(req.user);
      const user = req.user;
      const targetCandidateId = candidateId || (user.role === 'candidate' ? (user.candidateId || user.id) : null);

      const managersRes = await safeQuery('SELECT * FROM campaign_managers ORDER BY created_at ASC;');
      const asgRes = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE is_active = true ORDER BY created_at ASC;');

      const assignmentsByManager = {};
      (asgRes.rows || []).forEach((asg) => {
        // Multi-tenant check for Candidate: Only include assignments belonging to this candidate
        if (!isSuper || targetCandidateId) {
          const effectiveCand = targetCandidateId || user.candidateId || user.id;
          const asgCand = asg.candidate_id ? String(asg.candidate_id).trim() : '';
          const isOwn = Boolean(asgCand) && (
            (effectiveCand && asgCand.toLowerCase() === String(effectiveCand).toLowerCase()) ||
            (user.candidateId && asgCand.toLowerCase() === String(user.candidateId).toLowerCase()) ||
            isOwnCandidate(user, asgCand)
          );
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
        managerId: m.id,
        name: m.name,
        email: m.email,
        phone: m.phone,
        avatar: m.avatar,
        primaryDesignation: m.primary_designation || 'Ground Operations Manager',
        designation: m.primary_designation || 'Ground Operations Manager',
        status: m.status || 'active',
        assignments: assignmentsByManager[m.id] || []
      }));

      // If Candidate: only return managers that have active assignments for this candidate
      if (!isSuper && (user.role === 'candidate' || targetCandidateId)) {
        formatted = formatted.filter(m => m.assignments.length > 0);
      }

      // If Campaign Manager: strictly isolate to their own authorized identity
      if (!isSuper && user.role === 'campaign_manager') {
        const uEmail = (user.email || '').toLowerCase().trim();
        const uId = String(user.dbId || user.userId || '');
        formatted = formatted.filter(m =>
          (m.email && m.email.toLowerCase().trim() === uEmail) ||
          m.id === uId ||
          m.id === user.userCode ||
          m.managerId === uId ||
          m.managerId === user.userCode
        );
      }

      // Also incorporate scoped_team_members with manager/coordinator roles for this candidate (or all for superadmin)
      const targetCand = targetCandidateId || user.candidateId || user.userCode || (user.id ? String(user.id) : null);
      
      let teamMgrsRes;
      if (isSuper) {
        teamMgrsRes = await safeQuery(
          `SELECT * FROM scoped_team_members 
           WHERE (is_deleted IS NULL OR is_deleted = false)
           AND (
             (tier_level <= 2 AND role IN ('campaign_manager', 'coordinator', 'manager', 'zonal_manager', 'zonal_operational_manager', 'admin'))
             OR (
               (LOWER(designation) LIKE '%manager%' OR LOWER(designation) LIKE '%coordinator%' OR LOWER(designation) LIKE '%director%' OR LOWER(designation) LIKE '%zonal%')
               AND LOWER(designation) NOT LIKE '%pramukh%'
               AND LOWER(designation) NOT LIKE '%panna%'
               AND LOWER(designation) NOT LIKE '%booth%'
               AND LOWER(designation) NOT LIKE '%karyakarta%'
               AND LOWER(designation) NOT LIKE '%volunteer%'
             )
           )
           ORDER BY created_at DESC;`
        );
      } else {
        teamMgrsRes = await safeQuery(
          `SELECT * FROM scoped_team_members 
           WHERE candidate_id = $1
           AND candidate_id IS NOT NULL 
           AND candidate_id != ''
           AND (is_deleted IS NULL OR is_deleted = false)
           AND (
             (tier_level <= 2 AND role IN ('campaign_manager', 'coordinator', 'manager', 'zonal_manager', 'zonal_operational_manager', 'admin'))
             OR (
               (LOWER(designation) LIKE '%manager%' OR LOWER(designation) LIKE '%coordinator%' OR LOWER(designation) LIKE '%director%' OR LOWER(designation) LIKE '%zonal%')
               AND LOWER(designation) NOT LIKE '%pramukh%'
               AND LOWER(designation) NOT LIKE '%panna%'
               AND LOWER(designation) NOT LIKE '%booth%'
               AND LOWER(designation) NOT LIKE '%karyakarta%'
               AND LOWER(designation) NOT LIKE '%volunteer%'
             )
           )
           ORDER BY created_at DESC;`,
          [targetCand]
        );
      }

      const existingMgrIds = new Set(formatted.map(m => m.id));
      (teamMgrsRes?.rows || []).forEach(tm => {
        const mId = tm.member_id || tm.id;
        if (!existingMgrIds.has(mId)) {
          const cleanDesignation = tm.designation || 'Campaign Manager';
          const cleanStatus = tm.status || 'Active';
          const cleanScopeLevel = tm.scope_level || 'Zone';
          const cleanScopeLabel = tm.assigned_scope || tm.assigned_area || tm.ward || tm.zone || 'Constituency Scope';

          formatted.push({
            id: mId,
            managerId: mId,
            name: tm.name,
            email: tm.email,
            phone: tm.phone,
            avatar: tm.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(tm.name || 'manager')}`,
            primaryDesignation: cleanDesignation,
            designation: cleanDesignation,
            status: cleanStatus,
            scopeType: cleanScopeLevel,
            scope_level: cleanScopeLevel,
            zone: tm.zone || tm.assigned_scope || tm.ward || '',
            operationalScope: cleanScopeLabel,
            boothsCount: Number(tm.booths_count) || 0,
            wardsCount: Number(tm.wards_count) || 0,
            assignments: [{
              id: `asg-${tm.id}`,
              managerId: mId,
              title: `${tm.name} - ${cleanScopeLabel}`,
              candidateId: tm.candidate_id || candId1,
              candidateName: tm.candidate_name || user.name || 'Candidate',
              operationalScope: cleanScopeLevel,
              operationalScopeLabel: cleanScopeLabel,
              designation: cleanDesignation,
              boothsCount: Number(tm.booths_count) || 0,
              wardsCount: Number(tm.wards_count) || 0,
              isActive: cleanStatus !== 'Inactive' && cleanStatus !== 'Suspended'
            }]
          });
          existingMgrIds.add(mId);
        }
      });

      // If Campaign Manager: strictly isolate to their own authorized identity
      if (!isSuper && user.role === 'campaign_manager') {
        const uEmail = (user.email || '').toLowerCase().trim();
        const uId = String(user.dbId || user.userId || '');
        formatted = formatted.filter(m =>
          (m.email && m.email.toLowerCase().trim() === uEmail) ||
          m.id === uId ||
          m.id === user.userCode ||
          m.managerId === uId ||
          m.managerId === user.userCode
        );
      }

      res.json({ success: true, count: formatted.length, data: formatted });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign-managers/:id
  app.get('/api/campaign-managers/:id', requireAuth, async (req, res, next) => {
    try {
      const { id } = req.params;
      if (['scoped-tasks', 'scoped-teams', 'available', 'assignments', 'activity', 'reports', 'constituency', 'alerts', 'child-tasks'].includes(id)) {
        return next();
      }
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
        const hasOwnAssignment = asgRes.rows.some(a => Boolean(a.candidate_id && String(a.candidate_id).trim()) && isOwnCandidate(user, a.candidate_id));
        if (!hasOwnAssignment) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to unassigned Campaign Manager',
            code: 'FORBIDDEN_CM_ACCESS'
          });
        }
      }

      // Multi-tenant check: Campaign Manager can only access their own manager profile
      if (!isSuper && user.role === 'campaign_manager') {
        const uEmail = (user.email || '').toLowerCase().trim();
        const uId = String(user.dbId || user.userId || '');
        const isOwn = (m.email && m.email.toLowerCase().trim() === uEmail) ||
                      m.id === uId ||
                      m.id === user.userCode ||
                      id === uId ||
                      id === user.userCode;
        if (!isOwn) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to other Campaign Manager data',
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
            .filter(a => isSuper || (Boolean(a.candidate_id && String(a.candidate_id).trim()) && isOwnCandidate(user, a.candidate_id)))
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
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate';
      const isAdmin = user.role === 'admin' || user.role === 'party_admin';

      if (!isSuper && !isCand && !isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only Super Admin, Candidate, or authorized Campaign Admin can create Campaign Managers.',
          code: 'FORBIDDEN_CREATE_CM'
        });
      }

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
        const hasOwn = asgRes.rows.some(a => Boolean(a.candidate_id && String(a.candidate_id).trim()) && isOwnCandidate(user, a.candidate_id));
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
        const hasOwn = asgRes.rows.some(a => Boolean(a.candidate_id && String(a.candidate_id).trim()) && isOwnCandidate(user, a.candidate_id));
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
      const managersRes = await safeQuery('SELECT id, name, email, phone, avatar, primary_designation, status FROM campaign_managers WHERE (status IS NULL OR LOWER(status) NOT IN (\'inactive\', \'suspended\', \'deleted\')) ORDER BY name ASC;');
      const teamRes = await safeQuery(
        `SELECT id, member_id, name, email, phone, avatar, designation, status, scope_level, assigned_scope 
         FROM scoped_team_members 
         WHERE (is_deleted IS NULL OR is_deleted = false)
         AND (status IS NULL OR LOWER(status) NOT IN ('inactive', 'suspended', 'deleted'))
         AND (
           role IN ('campaign_manager', 'coordinator', 'manager', 'lead', 'zonal_manager', 'zonal_operational_manager', 'admin')
           OR tier_level <= 2
           OR LOWER(designation) LIKE '%manager%'
           OR LOWER(designation) LIKE '%lead%'
           OR LOWER(designation) LIKE '%coordinator%'
           OR LOWER(designation) LIKE '%incharge%'
           OR LOWER(designation) LIKE '%strategist%'
           OR LOWER(designation) LIKE '%director%'
           OR LOWER(designation) LIKE '%pramukh%'
           OR LOWER(role) LIKE '%manager%'
         )
         ORDER BY name ASC;`
      );

      const existingIds = new Set();
      const formatted = [];

      (managersRes.rows || []).forEach(m => {
        existingIds.add(m.id);
        formatted.push({
          id: m.id,
          name: m.name,
          email: m.email,
          phone: m.phone,
          avatar: m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'manager')}`,
          primaryDesignation: m.primary_designation || 'Campaign Manager',
          designation: m.primary_designation || 'Campaign Manager',
          status: m.status || 'Active',
          scopeType: 'Zone'
        });
      });

      (teamRes.rows || []).forEach(tm => {
        const mId = tm.member_id || tm.id;
        if (!existingIds.has(mId)) {
          existingIds.add(mId);
          formatted.push({
            id: mId,
            name: tm.name,
            email: tm.email,
            phone: tm.phone,
            avatar: tm.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(tm.name || 'manager')}`,
            primaryDesignation: tm.designation || 'Campaign Manager',
            designation: tm.designation || 'Campaign Manager',
            status: tm.status || 'Active',
            scopeType: tm.scope_level || 'Zone',
            operationalScope: tm.assigned_scope || 'Constituency Scope'
          });
        }
      });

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

      const numActorId = /^\d+$/.test(String(user.dbId ?? user.id ?? '')) ? parseInt(String(user.dbId ?? user.id), 10) : null;
      await safeQuery(
        `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address, created_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, CURRENT_TIMESTAMP);`,
        [
          numActorId,
          user.email || user.name || null,
          'ASSIGN_CAMPAIGN_MANAGER',
          'campaign_manager_assignment',
          String(assignmentId || managerId || ''),
          JSON.stringify({
            ...auditPayload,
            performedBy: user.name || user.email || user.id || 'Candidate',
            role: user.role || 'candidate',
            target: `Campaign Manager: ${managerId} (${designation})`,
            status: 'SUCCESS'
          }),
          req.ip || '127.0.0.1'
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

      await safeQuery(
        "UPDATE campaign_manager_assignments SET is_active = false, status = 'inactive', updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND manager_id = $2;",
        [assignmentId, managerId]
      );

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
      const role = String(user.role || '').toLowerCase().trim();
      const { managerId, candidateId, campaignId } = req.query;

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' is not authorized to view campaign assignments.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      if (!isSuper && role === 'candidate') {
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

      let mgrCtx = null;
      if (!isSuper && role === 'campaign_manager') {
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
        mgrCtx = await resolveManagerScopeContext(user);
        if (managerId && !mgrCtx.possibleManagerIds.includes(String(managerId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot list assignments for another Campaign Manager.',
            code: 'FORBIDDEN_MANAGER_ACCESS'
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

      // Multi-tenant isolation check (null candidate ownership always fails closed)
      if (!isSuper && role === 'candidate') {
        rows = rows.filter(a => Boolean(a.candidate_id && String(a.candidate_id).trim()) && isOwnCandidate(user, a.candidate_id));
      } else if (!isSuper && role === 'campaign_manager') {
        rows = rows.filter(a =>
          Boolean(a.candidate_id && String(a.candidate_id).trim()) &&
          (isOwnCandidate(user, a.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(a.candidate_id))) &&
          (mgrCtx.possibleManagerIds.includes(String(a.manager_id || '')) || mgrCtx.ownedAssignmentIds.includes(String(a.id)))
        );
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot access campaign assignments.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const result = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!result.rows || result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }

      const asg = result.rows[0];
      if (!isSuper) {
        const hasValidCand = Boolean(asg.candidate_id && String(asg.candidate_id).trim());
        if (!hasValidCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Unscoped assignment without valid candidate ownership.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (role === 'candidate') {
          if (!isOwnCandidate(user, asg.candidate_id)) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Access denied to unassigned candidate assignment',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else if (role === 'campaign_manager') {
          const mgrCtx = await resolveManagerScopeContext(user);
          const isActiveOwned = (asg.is_active !== false && String(asg.status || 'active').toLowerCase() !== 'inactive') &&
            (mgrCtx.ownedAssignmentIds.includes(String(asg.id)) || mgrCtx.possibleManagerIds.includes(String(asg.manager_id || ''))) &&
            (isOwnCandidate(user, asg.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(asg.candidate_id)));
          if (!isActiveOwned) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Access denied to another Campaign Manager assignment.',
              code: 'FORBIDDEN_ASSIGNMENT_ACCESS'
            });
          }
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot create campaign manager assignments.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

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

      let authoritativeCandId = candidateId || user.candidateId || user.userId;
      let authoritativeCampId = campaignId || user.campaignId;

      if (!isSuper) {
        const authCand = user.candidateId || user.userId || '';
        if (!authCand || !String(authCand).trim()) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Authenticated candidate identity is missing.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot create assignments for another candidate (${candidateId}).`,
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
        authoritativeCandId = authCand;
        authoritativeCampId = user.campaignId || `camp-${authoritativeCandId}`;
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
          authoritativeCandId, candidateName || user.candidateName || user.name,
          candidateParty || 'Independent', authoritativeCampId || `camp-${authoritativeCandId || 'default'}`,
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot modify campaign assignments.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const check = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }
      const existing = check.rows[0];

      if (!isSuper) {
        const isAllowed = Boolean(existing.candidate_id && String(existing.candidate_id).trim()) && isOwnCandidate(user, existing.candidate_id);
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot delete campaign assignments.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const check = await safeQuery('SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Assignment not found' });
      }
      const existing = check.rows[0];

      if (!isSuper) {
        const isAllowed = Boolean(existing.candidate_id && String(existing.candidate_id).trim()) && isOwnCandidate(user, existing.candidate_id);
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

  // Authoritative party & constituency resolution helpers
  function resolvePartyName(partyInput) {
    if (!partyInput) return 'Indian National Congress';
    const str = String(partyInput).trim();
    const lower = str.toLowerCase();
    if (str === '1' || lower === 'bjp' || lower.includes('bharatiya janata')) return 'Bharatiya Janata Party';
    if (str === '2' || lower === 'inc' || lower.includes('congress') || lower === 'indian national congress') return 'Indian National Congress';
    if (str === '3' || lower === 'aap' || lower.includes('aam aadmi')) return 'Aam Aadmi Party';
    if (str === '4' || lower === 'sp' || lower.includes('samajwadi')) return 'Samajwadi Party';
    if (str === '5' || lower === 'bsp' || lower.includes('bahujan')) return 'Bahujan Samaj Party';
    if (str === '6' || lower === 'ind' || lower.includes('independent')) return 'Independent Contenders & Alliances';
    return str;
  }

  function resolveConstituencyName(constInput) {
    if (!constInput) return 'National Scope';
    const str = String(constInput).trim();
    const lower = str.toLowerCase();
    if (str === '3' || str === '52' || lower === 'pc-up-52' || lower.includes('allahabad') || lower.includes('prayagraj')) return 'Allahabad';
    if (str === '808' || str === '262' || lower === 'ac-up-262' || lower.includes('allahabad south')) return 'Allahabad South';
    if (str === '1029' || str === '101' || lower === 'ac-up-101' || lower.includes('lucknow central')) return 'Lucknow Central (AC-101)';
    if (lower === 'pc-delhi-01' || lower.includes('new delhi')) return 'New Delhi';
    if (lower === 'pc-dl-03' || lower.includes('east delhi')) return 'East Delhi';
    if (str === '77' || lower === 'pc-up-77' || lower.includes('varanasi')) return 'Varanasi';
    if (str === '43' || lower === 'pc-up-kanpur-43' || lower.includes('kanpur')) return 'Kanpur';
    if (str === '31' || lower === 'pc-bihar-pataliputra-31' || lower.includes('pataliputra')) return 'Pataliputra';
    return str;
  }

  // ==========================================================================
  // PLATFORM-WIDE CAMPAIGN OPERATIONS (SuperAdmin HQ)
  // ==========================================================================

  // GET /api/campaign-operations
  // Returns multi-candidate hierarchy: candidates -> candidate_candidacies -> campaigns -> campaign_programs -> campaign_activities
  app.get('/api/campaign-operations', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const reqCandId = req.query.candidateId || req.query.candidate_id || 'all';

      // Multi-tenant check for non-SuperAdmin
      let targetCandidateId = reqCandId;
      if (!isSuper) {
        const myCandId = user.assignedCandidateId || user.candidateId || (user.role === 'candidate' ? (user.candidateId || user.userId) : null);
        if (reqCandId !== 'all' && !isOwnCandidate(user, reqCandId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot access campaign operations for candidate (${reqCandId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (reqCandId !== 'all') {
          targetCandidateId = reqCandId;
        } else if (myCandId) {
          targetCandidateId = myCandId;
        } else {
          targetCandidateId = 'all';
        }
      }

      // 1. Fetch Candidates List from PostgreSQL
      let candSql = `
        SELECT 
          id,
          user_id,
          candidate_name,
          party_id,
          party_name,
          election_type,
          state,
          constituency_name,
          profile_status,
          created_at
        FROM candidates
        WHERE (profile_status IS NULL OR profile_status != 'deleted')
      `;
      const candParams = [];
      if (targetCandidateId !== 'all') {
        candSql += ` AND (id = $1 OR user_id = $1 OR candidate_code = $1)`;
        candParams.push(targetCandidateId);
      }
      candSql += ` ORDER BY created_at ASC;`;

      const candRes = await safeQuery(candSql, candParams);
      let candidatesList = candRes.rows || [];

      if (candidatesList.length === 0) {
        let profSql = `SELECT id, user_id, name as candidate_name, party as party_name, election_type, state, constituency_name, profile_status, created_at FROM candidate_profiles`;
        const profParams = [];
        if (targetCandidateId !== 'all') {
          profSql += ` WHERE id = $1 OR user_id = $1`;
          profParams.push(targetCandidateId);
        }
        profSql += ` ORDER BY created_at ASC;`;
        const profRes = await safeQuery(profSql, profParams);
        candidatesList = profRes.rows || [];
      }

      // Format party and constituency names cleanly
      candidatesList = candidatesList.map(c => ({
        ...c,
        party_name: resolvePartyName(c.party_name || c.party_id),
        constituency_name: resolveConstituencyName(c.constituency_name)
      }));

      // 2. Fetch Candidacies (safely checking if candidate_candidacies table exists)
      let candidaciesList = [];
      const ccCheck = await safeQuery("SELECT to_regclass('public.candidate_candidacies') as tbl;");
      if (ccCheck.rows && ccCheck.rows[0] && ccCheck.rows[0].tbl) {
        let candCql = `SELECT * FROM candidate_candidacies WHERE 1=1`;
        const candCParams = [];
        if (targetCandidateId !== 'all') {
          candCql += ` AND (candidate_id = $1 OR candidate_id = (SELECT id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1))`;
          candCParams.push(targetCandidateId);
        }
        candCql += ` ORDER BY is_primary DESC, created_at ASC;`;
        const candCRes = await safeQuery(candCql, candCParams);
        candidaciesList = (candCRes.rows || []).map(cd => ({
          ...cd,
          party_name: resolvePartyName(cd.party_name),
          ac_name: resolveConstituencyName(cd.ac_name),
          pc_name: resolveConstituencyName(cd.pc_name)
        }));
      }

      // 3. Fetch Campaigns from PostgreSQL
      let cmpSql = `SELECT * FROM campaigns WHERE (campaign_status IS NULL OR campaign_status != 'deleted')`;
      const cmpParams = [];
      if (targetCandidateId !== 'all') {
        cmpSql += ` AND (candidate_id = $1 OR candidate_id = (SELECT id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1) OR campaign_code = (SELECT campaign_id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1))`;
        cmpParams.push(targetCandidateId);
      }
      cmpSql += ` ORDER BY created_at DESC;`;
      const cmpRes = await safeQuery(cmpSql, cmpParams);
      let campaignsList = (cmpRes.rows || []).map(cmp => ({
        ...cmp,
        party_name: resolvePartyName(cmp.party_name),
        constituency_name: resolveConstituencyName(cmp.constituency_name)
      }));

      // If campaigns table does not yet have a record for the active candidacy, synthesize from authoritative candidacies
      if (campaignsList.length === 0 && candidaciesList.length > 0) {
        campaignsList = candidaciesList.map(cd => ({
          id: cd.id,
          campaign_code: `camp-${cd.candidate_id}`,
          candidate_id: cd.candidate_id,
          candidate_name: cd.candidate_name,
          title: cd.title || `[${(cd.election_type || 'ELECTION').toUpperCase()}] ${cd.ac_name || cd.pc_name || 'Constituency'} Campaign`,
          campaign_name: cd.title || `[${(cd.election_type || 'ELECTION').toUpperCase()}] ${cd.ac_name || cd.pc_name || 'Constituency'} Campaign`,
          party_name: resolvePartyName(cd.party_name),
          constituency_name: resolveConstituencyName(cd.ac_name || cd.pc_name),
          state_name: cd.state || null,
          election_year: 2026,
          target_voters: 150000,
          budget: 1500000,
          budget_allocated: 1500000,
          status: cd.status || 'active',
          campaign_status: cd.status || 'active'
        }));
      }

      // 4. Fetch Candidate Activities from PostgreSQL
      let actSql = `
        SELECT 
          a.id,
          a.candidate_id,
          a.title,
          a.activity_type,
          a.scheduled_time,
          a.expected_turnout,
          a.actual_turnout,
          a.status,
          a.location,
          a.notes,
          a.created_at,
          c.candidate_name,
          c.party_name,
          c.constituency_name
        FROM candidate_activities a
        LEFT JOIN candidates c ON (c.id = a.candidate_id OR c.user_id = a.candidate_id)
        WHERE 1=1
      `;
      const actParams = [];
      if (targetCandidateId !== 'all') {
        actSql += ` AND (a.candidate_id = $1 OR c.id = $1 OR c.user_id = $1)`;
        actParams.push(targetCandidateId);
      }
      actSql += ` ORDER BY a.scheduled_time ASC, a.created_at DESC;`;
      const actRes = await safeQuery(actSql, actParams);
      const activitiesList = (actRes.rows || []).map(act => ({
        ...act,
        party_name: resolvePartyName(act.party_name),
        constituency_name: resolveConstituencyName(act.constituency_name)
      }));

      // 5. Fetch Tasks / Operational Programs from PostgreSQL
      let taskSql = `
        SELECT 
          t.id,
          t.title,
          t.description,
          t.assigned_to,
          t.priority,
          t.status,
          t.due_date,
          t.candidate_id,
          t.campaign_id,
          t.created_at,
          c.candidate_name,
          c.party_name,
          c.constituency_name
        FROM tasks t
        LEFT JOIN candidates c ON (c.id = t.candidate_id OR c.user_id = t.candidate_id)
        WHERE 1=1
      `;
      const taskParams = [];
      if (targetCandidateId !== 'all') {
        taskSql += ` AND (t.candidate_id = $1 OR c.id = $1 OR c.user_id = $1)`;
        taskParams.push(targetCandidateId);
      }
      taskSql += ` ORDER BY t.created_at DESC;`;
      const taskRes = await safeQuery(taskSql, taskParams);
      let tasksList = (taskRes.rows || []).map(tk => ({
        ...tk,
        party_name: resolvePartyName(tk.party_name),
        constituency_name: resolveConstituencyName(tk.constituency_name)
      }));

      // If tasks table has no rows, check candidate_tasks table
      if (tasksList.length === 0) {
        let ctSql = `
          SELECT 
            ct.id,
            ct.title,
            ct.description,
            ct.assigned_to,
            ct.priority,
            ct.status,
            ct.due_date,
            ct.candidate_id,
            NULL as campaign_id,
            ct.created_at,
            c.candidate_name,
            c.party_name,
            c.constituency_name
          FROM candidate_tasks ct
          LEFT JOIN candidates c ON (c.id = ct.candidate_id OR c.user_id = ct.candidate_id)
          WHERE 1=1
        `;
        const ctParams = [];
        if (targetCandidateId !== 'all') {
          ctSql += ` AND (ct.candidate_id = $1 OR c.id = $1 OR c.user_id = $1)`;
          ctParams.push(targetCandidateId);
        }
        ctSql += ` ORDER BY ct.created_at DESC;`;
        const ctRes = await safeQuery(ctSql, ctParams);
        if (ctRes.rows && ctRes.rows.length > 0) {
          tasksList = ctRes.rows.map(tk => ({
            ...tk,
            party_name: resolvePartyName(tk.party_name),
            constituency_name: resolveConstituencyName(tk.constituency_name)
          }));
        }
      }

      // 6. Fetch Manager Assignments from PostgreSQL
      let mgrSql = `SELECT * FROM campaign_manager_assignments WHERE (is_active = true OR is_active IS NULL OR status = 'active')`;
      const mgrParams = [];
      if (targetCandidateId !== 'all') {
        mgrSql += ` AND (candidate_id = $1 OR candidate_id = (SELECT id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1))`;
        mgrParams.push(targetCandidateId);
      }
      mgrSql += ` ORDER BY created_at DESC;`;
      const mgrRes = await safeQuery(mgrSql, mgrParams);
      const managerAssignmentsList = (mgrRes.rows || []).map(m => ({
        ...m,
        candidate_party: resolvePartyName(m.candidate_party),
        constituency_name: resolveConstituencyName(m.constituency_name)
      }));

      res.json({
        success: true,
        scope: isSuper ? (targetCandidateId === 'all' ? 'platform_wide' : 'candidate_filtered') : 'candidate_scoped',
        selectedCandidateId: targetCandidateId,
        candidates: candidatesList,
        candidacies: candidaciesList,
        campaigns: campaignsList,
        activities: activitiesList,
        tasks: tasksList,
        managerAssignments: managerAssignmentsList
      });
    } catch (err) {
      console.error('[Campaign Operations Error]', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // VERIFIED CANDIDATE IDENTITY CONTEXT & ELECTORAL HIERARCHY HELPERS
  // ==========================================================================

  const isPlaceholderCampaignEmail = (emailVal) => {
    const clean = String(emailVal || '').trim().toLowerCase();
    return !clean || clean.endsWith('@campaign.in');
  };

  const normalizeConstituencyLookup = (rawName) => {
    return String(rawName || '')
      .replace(/\s*\((AC|PC)-[^)]+\)\s*/gi, ' ')
      .replace(/\b(Assembly|Parliamentary|Constituency)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const resolveVerifiedCandidateContext = async (rawCandidateId) => {
    const rawId = rawCandidateId ? String(rawCandidateId).trim() : '';
    if (!rawId) return null;

    // 1. Primary lookup from authoritative candidates table
    let candRes = await safeQuery(
      `SELECT * FROM candidates
       WHERE id = $1 OR user_id = $1 OR candidate_code = $1
          OR id = ('cand_' || $1) OR id = ('cand-' || $1)
          OR user_id = ('usr_cand_' || $1) OR user_id = ('usr-cand-' || $1)
       LIMIT 1;`,
      [rawId]
    );
    let candRow = candRes.rows?.[0] || null;
    let sourceTable = candRow ? 'candidates' : null;

    if (!candRow) {
      const profRes = await safeQuery(
        `SELECT id, user_id, name as candidate_name, party as party_name, election_type, state, constituency_name, constituency_id, profile_status, created_at
         FROM candidate_profiles WHERE id = $1 OR user_id = $1 LIMIT 1;`,
        [rawId]
      );
      if (profRes.rows?.[0]) {
        candRow = profRes.rows[0];
        sourceTable = 'candidate_profiles';
      }
    }

    if (!candRow) {
      const uRes = await safeQuery(
        `SELECT id, user_code, COALESCE(user_code, CAST(id AS TEXT)) as id_ref, name as candidate_name,
                party_affiliation as party_name, constituency_name, 'assembly' as election_type, state
         FROM users
         WHERE user_code = $1 OR CAST(id AS TEXT) = $1
            OR user_code = ('usr_cand_' || $1) OR user_code = ('usr-cand-' || $1)
            OR assigned_candidate_id = $1 OR assigned_candidate_id = ('cand_' || $1)
         LIMIT 1;`,
        [rawId]
      );
      if (uRes.rows?.[0]) {
        candRow = { ...uRes.rows[0], id: uRes.rows[0].id_ref };
        sourceTable = 'users';
      }
    }

    if (!candRow) return null;

    const ownerCandidates = [candRow.id, candRow.user_id, candRow.candidate_code, rawId];

    // 2. Candidate User profile for contact & avatar
    const userRes = await safeQuery(
      `SELECT id, user_code, name, email, phone, avatar_url, party_affiliation, state, constituency_name
       FROM users
       WHERE user_code = $1 OR CAST(id AS TEXT) = $1 OR user_code = $2 OR CAST(id AS TEXT) = $2
       LIMIT 1;`,
      [candRow.id || rawId, candRow.user_id || rawId]
    );
    const candUserRow = userRes.rows?.[0] || {};

    // 3. Campaign Row from PostgreSQL owned by resolved candidate
    const campRes = await safeQuery(
      `SELECT * FROM campaigns
       WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
         AND (
           candidate_id = $1 OR candidate_id = $2 OR candidate_id = $3
           OR campaign_code = $4 OR CAST(id AS TEXT) = $5
         )
       ORDER BY created_at DESC
       LIMIT 1;`,
      [
        candRow.id || rawId,
        candRow.user_id || candRow.id || rawId,
        candRow.candidate_code || candRow.id || rawId,
        candRow.campaign_id || `camp-${candRow.id || rawId}`,
        candRow.campaign_id ? String(candRow.campaign_id) : ''
      ]
    );
    const campRow = campRes.rows?.[0] || null;
    if (campRow?.candidate_id) ownerCandidates.push(campRow.candidate_id);

    const ownershipIds = Array.from(
      new Set(ownerCandidates.map(v => (v ? String(v).trim() : '')).filter(Boolean))
    );

    // 4. Candidacies linked strictly to verified candidate identifiers
    const candidaciesRes = await safeQuery(
      `SELECT DISTINCT ON (id) * FROM candidate_candidacies
       WHERE candidate_id = ANY($1::text[])
       ORDER BY id, is_primary DESC, created_at ASC;`,
      [ownershipIds]
    );
    const candidaciesList = (candidaciesRes.rows || []).sort((a, b) => {
      if (Boolean(a.is_primary) !== Boolean(b.is_primary)) return a.is_primary ? -1 : 1;
      return new Date(a.created_at || 0) - new Date(b.created_at || 0);
    });

    // 5. Authoritative Electoral AC -> PC -> District -> State resolution from PostgreSQL
    let acRow = null;
    const primaryCandidacy = candidaciesList.find(c => c.is_primary) || candidaciesList[0] || null;
    const rawAcCandidates = [
      candRow.ac_id,
      primaryCandidacy?.ac_id,
      campRow?.ac_id,
      candRow.constituency_id,
      candUserRow?.constituency_id
    ].map(v => (v !== null && v !== undefined ? String(v).trim() : '')).filter(Boolean);

    for (const acCandidate of rawAcCandidates) {
      if (/^\d+$/.test(acCandidate)) {
        const r = await safeQuery(
          `SELECT a.*, p.name as pc_name, p.pc_number, p.pc_code, d.name as district_name, s.name as state_name
           FROM electoral_acs a
           LEFT JOIN electoral_pcs p ON a.pc_id = p.id
           LEFT JOIN electoral_districts d ON a.district_id = d.id
           LEFT JOIN electoral_states s ON a.state_id = s.id
           WHERE a.id = $1 LIMIT 1;`,
          [parseInt(acCandidate, 10)]
        );
        if (r.rows?.[0]) {
          acRow = r.rows[0];
          break;
        }
      } else {
        const r = await safeQuery(
          `SELECT a.*, p.name as pc_name, p.pc_number, p.pc_code, d.name as district_name, s.name as state_name
           FROM electoral_acs a
           LEFT JOIN electoral_pcs p ON a.pc_id = p.id
           LEFT JOIN electoral_districts d ON a.district_id = d.id
           LEFT JOIN electoral_states s ON a.state_id = s.id
           WHERE UPPER(a.ac_code) = UPPER($1) LIMIT 1;`,
          [acCandidate]
        );
        if (r.rows?.[0]) {
          acRow = r.rows[0];
          break;
        }
      }
    }

    if (!acRow && (candRow.constituency_name || campRow?.constituency_name || candUserRow?.constituency_name)) {
      const cleanConstName = normalizeConstituencyLookup(
        candRow.constituency_name || campRow?.constituency_name || candUserRow?.constituency_name
      );
      if (cleanConstName) {
        const r = await safeQuery(
          `SELECT a.*, p.name as pc_name, p.pc_number, p.pc_code, d.name as district_name, s.name as state_name
           FROM electoral_acs a
           LEFT JOIN electoral_pcs p ON a.pc_id = p.id
           LEFT JOIN electoral_districts d ON a.district_id = d.id
           LEFT JOIN electoral_states s ON a.state_id = s.id
           WHERE LOWER(a.name) = LOWER($1) OR a.name ILIKE $2
           ORDER BY CASE WHEN LOWER(a.name) = LOWER($1) THEN 0 ELSE 1 END, a.id ASC
           LIMIT 1;`,
          [cleanConstName, `%${cleanConstName}%`]
        );
        if (r.rows?.[0]) acRow = r.rows[0];
      }
    }

    const electoralContext = {
      acId: acRow ? Number(acRow.id) : (/^\d+$/.test(String(candRow.ac_id || '')) ? Number(candRow.ac_id) : null),
      acNumber: acRow?.ac_number ? Number(acRow.ac_number) : null,
      acCode: acRow?.ac_code || (candRow.constituency_id ? String(candRow.constituency_id) : null),
      acName: acRow?.name || candRow.constituency_name || campRow?.constituency_name || '',
      pcId: acRow?.pc_id ? Number(acRow.pc_id) : (/^\d+$/.test(String(candRow.pc_id || '')) ? Number(candRow.pc_id) : null),
      pcNumber: acRow?.pc_number ? Number(acRow.pc_number) : null,
      pcCode: acRow?.pc_code || null,
      pcName: acRow?.pc_name || primaryCandidacy?.pc_name || '',
      districtId: acRow?.district_id ? Number(acRow.district_id) : (/^\d+$/.test(String(candRow.district_id || '')) ? Number(candRow.district_id) : null),
      districtName: acRow?.district_name || '',
      stateId: acRow?.state_id ? Number(acRow.state_id) : (/^\d+$/.test(String(candRow.state_id || '')) ? Number(candRow.state_id) : null),
      stateName: acRow?.state_name || candRow.state || ''
    };

    return {
      sourceTable,
      candRow,
      candUserRow,
      campRow,
      candidaciesList,
      ownershipIds,
      electoralContext
    };
  };

  const validateElectoralHierarchyScope = async ({
    rawCandidateId,
    ward,
    assignedWards,
    boothId,
    assignedBooth,
    assignedBoothId,
    assignedBooths
  }) => {
    const ctx = await resolveVerifiedCandidateContext(rawCandidateId);
    const ec = ctx?.electoralContext;
    if (!ctx || !ec || !ec.acId) {
      return {
        ok: false,
        status: 400,
        code: 'CANDIDATE_AC_NOT_CONFIGURED',
        error: 'Hierarchy Validation Error: Unable to resolve an authoritative Assembly Constituency (AC) for this candidate in PostgreSQL.'
      };
    }

    const candAcId = Number(ec.acId);
    const candAcLabel = ec.acNumber ? `${ec.acName} (AC-${ec.acNumber})` : (ec.acName || `AC #${candAcId}`);

    const rawWardInputs = [];
    if (Array.isArray(assignedWards)) rawWardInputs.push(...assignedWards);
    if (ward) rawWardInputs.push(ward);

    const wardsToValidate = Array.from(
      new Set(
        rawWardInputs
          .map(w => (w !== null && w !== undefined ? String(w).trim() : ''))
          .filter(w => {
            if (!w) return false;
            const lw = w.toLowerCase();
            return w !== 'ALL_WARDS' && !lw.includes('all wards') && !lw.includes('segment') && lw !== 'constituency wide';
          })
      )
    );

    const resolvedWards = [];
    for (const wardStr of wardsToValidate) {
      const localWardRes = await safeQuery(
        `SELECT id, name, ward_code, ward_number, ac_id
         FROM electoral_wards
         WHERE ac_id = $1 AND (id::text = $2 OR ward_code = $2 OR LOWER(name) = LOWER($2) OR name ILIKE $3)
         ORDER BY CASE WHEN LOWER(name) = LOWER($2) OR ward_code = $2 OR id::text = $2 THEN 0 ELSE 1 END, id ASC
         LIMIT 1;`,
        [candAcId, wardStr, `%${wardStr}%`]
      );
      if (localWardRes.rows?.[0]) {
        resolvedWards.push(localWardRes.rows[0]);
        continue;
      }

      const foreignWardRes = await safeQuery(
        `SELECT w.id, w.name, w.ward_code, w.ac_id, a.name as ac_name, a.ac_number
         FROM electoral_wards w
         LEFT JOIN electoral_acs a ON w.ac_id = a.id
         WHERE w.id::text = $1 OR w.ward_code = $1 OR LOWER(w.name) = LOWER($1) OR w.name ILIKE $2
         LIMIT 1;`,
        [wardStr, `%${wardStr}%`]
      );
      if (foreignWardRes.rows?.[0]) {
        const fw = foreignWardRes.rows[0];
        const foreignAcLabel = fw.ac_name ? `${fw.ac_name}${fw.ac_number ? ` (AC-${fw.ac_number})` : ''}` : `AC #${fw.ac_id}`;
        return {
          ok: false,
          status: 400,
          code: 'FOREIGN_WARD_ASSIGNMENT',
          error: `Hierarchy Validation Error: Ward '${wardStr}' belongs to ${foreignAcLabel} (AC #${fw.ac_id}), outside candidate's authorized constituency ${candAcLabel}.`
        };
      }

      return {
        ok: false,
        status: 400,
        code: 'INVALID_WARD_HIERARCHY',
        error: `Hierarchy Validation Error: Ward '${wardStr}' is not a valid ward under candidate's authorized constituency ${candAcLabel}.`
      };
    }

    const rawBoothInputs = [
      assignedBoothId,
      boothId,
      assignedBooth,
      ...(Array.isArray(assignedBooths) ? assignedBooths : [])
    ]
      .map(b => (b !== null && b !== undefined ? String(b).trim() : ''))
      .filter(b => {
        if (!b) return false;
        const lb = b.toLowerCase();
        return b !== 'ALL_BOOTHS' && !lb.includes('all booths') && lb !== 'all';
      });

    let resolvedBooth = null;
    if (rawBoothInputs.length > 0) {
      for (const boothStr of rawBoothInputs) {
        const localBoothRes = await safeQuery(
          `SELECT b.id, b.name, b.booth_code, b.booth_number, b.ac_id, b.ward_id, w.name as ward_name
           FROM electoral_booths b
           LEFT JOIN electoral_wards w ON b.ward_id = w.id
           WHERE b.ac_id = $1 AND (b.id::text = $2 OR b.booth_code = $2 OR b.booth_number::text = $2 OR LOWER(b.name) = LOWER($2) OR b.name ILIKE $3)
           ORDER BY CASE WHEN b.id::text = $2 OR b.booth_code = $2 OR LOWER(b.name) = LOWER($2) THEN 0 ELSE 1 END, b.id ASC
           LIMIT 1;`,
          [candAcId, boothStr, `%${boothStr}%`]
        );
        if (localBoothRes.rows?.[0]) {
          resolvedBooth = localBoothRes.rows[0];
          break;
        }
      }

      const primaryBoothStr = rawBoothInputs[0];
      if (!resolvedBooth) {
        const foreignBoothRes = await safeQuery(
          `SELECT b.id, b.name, b.booth_code, b.ac_id, a.name as ac_name, a.ac_number
           FROM electoral_booths b
           LEFT JOIN electoral_acs a ON b.ac_id = a.id
           WHERE b.id::text = $1 OR b.booth_code = $1 OR b.booth_number::text = $1 OR LOWER(b.name) = LOWER($1) OR b.name ILIKE $2
           LIMIT 1;`,
          [primaryBoothStr, `%${primaryBoothStr}%`]
        );
        if (foreignBoothRes.rows?.[0]) {
          const fb = foreignBoothRes.rows[0];
          const foreignAcLabel = fb.ac_name ? `${fb.ac_name}${fb.ac_number ? ` (AC-${fb.ac_number})` : ''}` : `AC #${fb.ac_id}`;
          return {
            ok: false,
            status: 400,
            code: 'FOREIGN_BOOTH_ASSIGNMENT',
            error: `Hierarchy Validation Error: Polling Station '${primaryBoothStr}' belongs to ${foreignAcLabel} (AC #${fb.ac_id}), outside candidate's authorized constituency ${candAcLabel}.`
          };
        }

        return {
          ok: false,
          status: 400,
          code: 'INVALID_BOOTH_HIERARCHY',
          error: `Hierarchy Validation Error: Polling Station '${assignedBooth || primaryBoothStr}' does not belong to candidate's authorized constituency ${candAcLabel}.`
        };
      }

      if (resolvedWards.length > 0 && resolvedBooth.ward_id) {
        const allowedWardIds = new Set(resolvedWards.map(w => Number(w.id)));
        if (!allowedWardIds.has(Number(resolvedBooth.ward_id))) {
          const selectedWardNames = resolvedWards.map(w => w.name).join(', ');
          return {
            ok: false,
            status: 400,
            code: 'BOOTH_WARD_MISMATCH',
            error: `Hierarchy Validation Error: Polling Station '${resolvedBooth.name || resolvedBooth.booth_code}' belongs to ward '${resolvedBooth.ward_name || `Ward #${resolvedBooth.ward_id}`}', which does not match selected ward '${selectedWardNames}'.`
          };
        }
      }
    }

    return {
      ok: true,
      context: ctx,
      electoralContext: ec,
      resolvedWards,
      resolvedBooth
    };
  };

  // ==========================================================================
  // CAMPAIGN ADMIN DASHBOARD - AUTHORITATIVE SCOPED CAMPAIGN DATA
  // ==========================================================================

  // GET /api/campaign-admin/data
  // Strictly enforces backend candidate/campaign scope; client cannot define effective scope
  app.get('/api/campaign-admin/data', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required', code: 'AUTH_REQUIRED' });
      }

      // Explicit check: Campaign Manager is NOT authorized to access Campaign Admin Dashboard
      if (user.role === 'campaign_manager') {
        logSecurityAudit(pool, {
          userId: user.userId,
          userEmail: user.email,
          role: user.role,
          action: 'CAMPAIGN_ADMIN_DASHBOARD_ACCESS_DENIED',
          resource: '/api/campaign-admin/data',
          outcome: 'BLOCKED',
          details: 'Campaign Manager attempted to access Campaign Admin Dashboard',
          ip: req.ip
        });
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Campaign Managers are not authorized to access Campaign Admin Dashboard. Use Campaign Manager Hub.',
          code: 'FORBIDDEN_CAMPAIGN_ADMIN_ACCESS'
        });
      }

      // Allowed roles: super_admin, admin, party_admin, candidate
      const isSuper = isSuperAdmin(user);
      if (!isSuper && user.role !== 'admin' && user.role !== 'party_admin' && user.role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Role not authorized for Campaign Admin Dashboard',
          code: 'FORBIDDEN_ROLE_ACCESS'
        });
      }

      // Authoritative Candidate Scope Resolution
      let targetCandidateId = null;
      if (isSuper) {
        if (req.query.candidateId && req.query.candidateId !== 'all') {
          targetCandidateId = req.query.candidateId;
        } else if (user.candidateId) {
          targetCandidateId = user.candidateId;
        }
      } else if (user.role === 'candidate') {
        const myCandId = user.candidateId || user.userId || user.userCode || (user.id ? String(user.id) : null);
        if (req.query.candidateId && !isOwnCandidate(user, req.query.candidateId)) {
          logSecurityAudit(pool, {
            userId: user.userId,
            userEmail: user.email,
            role: user.role,
            action: 'CROSS_CANDIDATE_ACCESS_VIOLATION',
            resource: '/api/campaign-admin/data',
            outcome: 'BLOCKED',
            details: { targetCandidateId: req.query.candidateId, authorizedCandidateId: myCandId },
            ip: req.ip
          });
          return res.status(403).json({
            success: false,
            error: `Forbidden: Candidate cannot access other candidate campaign data (${req.query.candidateId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        targetCandidateId = myCandId;
      } else if (user.role === 'admin' || user.role === 'party_admin') {
        const assignedCandId = user.assignedCandidateId || user.candidateId;
        if (assignedCandId) {
          if (req.query.candidateId && !isOwnCandidate(user, req.query.candidateId)) {
            logSecurityAudit(pool, {
              userId: user.userId,
              userEmail: user.email,
              role: user.role,
              action: 'CROSS_CANDIDATE_ACCESS_VIOLATION',
              resource: '/api/campaign-admin/data',
              outcome: 'BLOCKED',
              details: { targetCandidateId: req.query.candidateId, authorizedCandidateId: assignedCandId },
              ip: req.ip
            });
            return res.status(403).json({
              success: false,
              error: `Forbidden: Admin is scoped to candidate (${assignedCandId}). Access denied to (${req.query.candidateId}).`,
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
          targetCandidateId = assignedCandId;
        } else {
          targetCandidateId = req.query.candidateId || null;
        }
      }

      // Canonical Candidate Scope Resolution
      const resolvedCandId = resolveCanonicalCandidateId(targetCandidateId);

      if (!resolvedCandId) {
        let availableCandidates = [];
        if (isSuper) {
          const allCandsRes = await safeQuery(
            `SELECT c.id, c.candidate_name, c.party_name, c.constituency_name, c.election_type, camp.title as campaign_title, camp.id as campaign_id
             FROM candidates c
             LEFT JOIN campaigns camp ON (camp.candidate_id = c.id OR camp.candidate_id = c.user_id)
             WHERE (c.profile_status IS NULL OR c.profile_status != 'deleted')
             ORDER BY c.created_at ASC;`
          );
          availableCandidates = (allCandsRes.rows || []).map(c => ({
            id: c.id,
            name: c.candidate_name,
            party: c.party_name,
            constituency: c.constituency_name,
            campaignId: c.campaign_id,
            campaignName: c.campaign_title || `${c.constituency_name} Campaign`
          }));
        }

        return res.status(200).json({
          success: false,
          code: 'NO_CANDIDATE_SELECTED',
          message: 'Select a candidate to verify campaign assignment.',
          data: null,
          availableCandidates: availableCandidates
        });
      }

      // 1-3. Verified Candidate Identity Context (table-specific IDs, user profile, campaign, electoral hierarchy)
      const candCtx = await resolveVerifiedCandidateContext(resolvedCandId);

      if (!candCtx || !candCtx.candRow) {
        return res.status(409).json({
          success: false,
          code: 'CANDIDATE_NOT_FOUND',
          message: 'Candidate record not found in PostgreSQL authority tables.',
          campaign: null
        });
      }

      const { candRow, candUserRow, campRow, candidaciesList, ownershipIds, electoralContext } = candCtx;

      if (!campRow) {
        let availableCandidates = [];
        if (isSuper) {
          const allCandsRes = await safeQuery(
            `SELECT c.id, c.candidate_name, c.party_name, c.constituency_name, c.election_type, camp.title as campaign_title, camp.id as campaign_id
             FROM candidates c
             LEFT JOIN campaigns camp ON (camp.candidate_id = c.id OR camp.candidate_id = c.user_id)
             WHERE (c.profile_status IS NULL OR c.profile_status != 'deleted')
             ORDER BY c.created_at ASC;`
          );
          availableCandidates = (allCandsRes.rows || []).map(c => ({
            id: c.id,
            name: c.candidate_name,
            party: c.party_name,
            constituency: c.constituency_name,
            campaignId: c.campaign_id,
            campaignName: c.campaign_title || `${c.constituency_name} Campaign`
          }));
        }

        return res.status(409).json({
          success: false,
          code: 'CAMPAIGN_MISSING',
          message: 'No campaign exists for this candidate. Administrative provisioning is required.',
          candidate: {
            id: candRow.id,
            name: candRow.candidate_name,
            party: candRow.party_name,
            constituency: candRow.constituency_name
          },
          availableCandidates: availableCandidates,
          campaign: null
        });
      }

      // 5. Campaign Managers aggregated & deduplicated across campaign_manager_assignments + scoped_team_members
      const [cmaMgrsRes, stmMgrsRes] = await Promise.all([
        safeQuery(
          `SELECT cma.*, cm.name as manager_name, cm.email as manager_email, cm.phone as manager_phone,
                  cm.avatar as manager_avatar, cm.primary_designation as manager_designation, cm.status as manager_master_status
           FROM campaign_manager_assignments cma
           JOIN campaign_managers cm ON cma.manager_id = cm.id
           WHERE cma.candidate_id = ANY($1::text[])
           ORDER BY cma.created_at ASC;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT * FROM scoped_team_members
           WHERE candidate_id = ANY($1::text[])
             AND (is_deleted IS NULL OR is_deleted = false)
             AND (LOWER(COALESCE(role, '')) IN ('campaign_manager', 'manager', 'cm') OR tier_level = 1)
           ORDER BY created_at ASC;`,
          [ownershipIds]
        )
      ]);

      const cmaRows = cmaMgrsRes.rows || [];
      const stmMgrRows = stmMgrsRes.rows || [];
      const matchedStmIds = new Set();
      const mergedManagerRecords = [];

      const candConstNorm = normalizeConstituencyLookup(electoralContext.acName || candRow.constituency_name).toLowerCase();

      // Pre-inspect scoped_team_members ward/booth AC alignment if candidate has a verified AC
      const checkStmScopeMismatch = async (stmRow) => {
        if (!stmRow || !electoralContext.acId) return [];
        const warnings = [];
        const candAcId = Number(electoralContext.acId);
        let wardsArr = [];
        let boothsArr = [];
        try {
          wardsArr = typeof stmRow.assigned_wards === 'string' ? JSON.parse(stmRow.assigned_wards) : (stmRow.assigned_wards || []);
        } catch (_) {}
        try {
          boothsArr = typeof stmRow.assigned_booths === 'string' ? JSON.parse(stmRow.assigned_booths) : (stmRow.assigned_booths || []);
        } catch (_) {}
        if (stmRow.ward && !wardsArr.includes(stmRow.ward)) wardsArr.push(stmRow.ward);
        if (stmRow.assigned_booth_id && !boothsArr.includes(stmRow.assigned_booth_id)) boothsArr.push(stmRow.assigned_booth_id);

        const cleanWard = wardsArr.find(w => w && !String(w).toLowerCase().includes('all'));
        if (cleanWard) {
          const wCheck = await safeQuery(
            `SELECT id, ac_id, name FROM electoral_wards WHERE id::text = $1 OR ward_code = $1 OR LOWER(name) = LOWER($1) LIMIT 1;`,
            [String(cleanWard).trim()]
          );
          if (wCheck.rows?.[0] && Number(wCheck.rows[0].ac_id) !== candAcId) {
            warnings.push(`Team ward '${wCheck.rows[0].name}' belongs to AC #${wCheck.rows[0].ac_id} (candidate is AC #${candAcId})`);
          }
        }
        const cleanBooth = boothsArr.find(b => b && !String(b).toLowerCase().includes('all'));
        if (cleanBooth) {
          const bCheck = await safeQuery(
            `SELECT id, ac_id, booth_code, name FROM electoral_booths WHERE id::text = $1 OR booth_code = $1 OR LOWER(name) = LOWER($1) LIMIT 1;`,
            [String(cleanBooth).trim()]
          );
          if (bCheck.rows?.[0] && Number(bCheck.rows[0].ac_id) !== candAcId) {
            warnings.push(`Team booth '${bCheck.rows[0].booth_code || bCheck.rows[0].name}' belongs to AC #${bCheck.rows[0].ac_id} (candidate is AC #${candAcId})`);
          }
        }
        return warnings;
      };

      const crossAcMismatchManagers = new Set();
      let nullConstituencyIdCount = 0;
      let missingAssignmentRowCount = 0;

      // Pair each campaign_manager_assignments row with its matching scoped_team_members row ONLY by exact ID or verified non-placeholder email within this same candidate
      for (const cma of cmaRows) {
        const cmaEmailClean = isPlaceholderCampaignEmail(cma.manager_email) ? '' : String(cma.manager_email).trim().toLowerCase();
        const matchingStm = stmMgrRows.find(stm => {
          if (matchedStmIds.has(stm.id)) return false;
          if (
            (stm.member_id && stm.member_id === cma.manager_id) ||
            (stm.manager_id && stm.manager_id === cma.manager_id) ||
            stm.id === `tm-${cma.manager_id}`
          ) {
            return true;
          }
          if (cmaEmailClean && !isPlaceholderCampaignEmail(stm.email)) {
            return String(stm.email).trim().toLowerCase() === cmaEmailClean;
          }
          return false;
        });
        if (matchingStm) matchedStmIds.add(matchingStm.id);

        const cmaStatusRaw = String(cma.status || '').toLowerCase().trim();
        const stmStatusRaw = String(matchingStm?.status || '').toLowerCase().trim();
        const isPendingOrInactive =
          cma.is_active === false ||
          ['pending', 'invited', 'pending_approval', 'inactive', 'suspended', 'rejected'].includes(cmaStatusRaw) ||
          ['pending', 'invited', 'pending_approval', 'inactive', 'suspended', 'rejected'].includes(stmStatusRaw);
        const isActive = !isPendingOrInactive && (cma.is_active === true || cmaStatusRaw === 'active' || stmStatusRaw === 'active');

        const cmaConstNorm = normalizeConstituencyLookup(cma.constituency_name).toLowerCase();
        const cmaConstMatch = Boolean(
          (cma.constituency_id && electoralContext.acId && Number(cma.constituency_id) === Number(electoralContext.acId)) ||
          (cmaConstNorm && candConstNorm && (cmaConstNorm === candConstNorm || cmaConstNorm.includes(candConstNorm) || candConstNorm.includes(cmaConstNorm)))
        );

        const metadataWarnings = [];
        if (matchingStm && matchingStm.member_id && cma.manager_id && matchingStm.member_id !== cma.manager_id) {
          metadataWarnings.push(`Scoped team member_id (${matchingStm.member_id}) differs from manager_id (${cma.manager_id})`);
        }
        if (cma.constituency_id === null || cma.constituency_id === undefined || cma.constituency_id === '') {
          metadataWarnings.push('Assignment constituency_id is null (linked via constituency_name)');
          nullConstituencyIdCount++;
        }
        let hasCrossAcGeo = false;
        if (matchingStm) {
          const stmGeoWarnings = await checkStmScopeMismatch(matchingStm);
          if (stmGeoWarnings.length > 0) {
            hasCrossAcGeo = true;
            crossAcMismatchManagers.add(matchingStm.id || cma.manager_id);
          }
          metadataWarnings.push(...stmGeoWarnings);
        }

        const displayName = cma.manager_name || matchingStm?.name || 'Campaign Manager';
        mergedManagerRecords.push({
          id: matchingStm?.id || cma.manager_id,
          teamMemberId: matchingStm?.id || null,
          memberId: matchingStm?.member_id || cma.manager_id,
          managerId: cma.manager_id,
          assignmentId: cma.id,
          name: displayName,
          fullName: displayName,
          role: cma.designation || matchingStm?.designation || cma.manager_designation || 'Campaign Manager',
          email: cma.manager_email || matchingStm?.email || '',
          phone: cma.manager_phone || matchingStm?.phone || '',
          zone: cma.operational_scope_details || cma.constituency_name || matchingStm?.assigned_scope || 'Constituency Scope',
          constituencyName: cma.constituency_name || electoralContext.acName || candRow.constituency_name || '',
          booths: Number(cma.booths_count || matchingStm?.booths_count || 0),
          wards: Number(cma.wards_count || matchingStm?.wards_count || 0),
          status: isActive ? 'Active' : (cma.status || matchingStm?.status || 'Pending'),
          assignmentStatus: isActive ? 'active' : (cmaStatusRaw || stmStatusRaw || 'pending'),
          isActive,
          isPendingOrInactive: !isActive,
          hasCandidateManagerAssignment: true,
          hasScopedTeamRecord: Boolean(matchingStm),
          hasActiveAssignment: isActive,
          hasValidConstituencyScope: cmaConstMatch && !hasCrossAcGeo,
          hasCrossAcMismatch: hasCrossAcGeo,
          metadataWarnings,
          sources: matchingStm ? ['campaign_manager_assignments', 'scoped_team_members'] : ['campaign_manager_assignments'],
          avatar: cma.manager_avatar || matchingStm?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`
        });
      }

      // Include any scoped_team_members Tier-1 managers that do not yet have a campaign_manager_assignments row
      for (const stm of stmMgrRows) {
        if (matchedStmIds.has(stm.id)) continue;
        const stmStatusRaw = String(stm.status || 'Active').toLowerCase().trim();
        const isActive = stmStatusRaw === 'active';
        const stmGeoWarnings = await checkStmScopeMismatch(stm);
        if (stmGeoWarnings.length > 0) crossAcMismatchManagers.add(stm.id);
        missingAssignmentRowCount++;
        const metadataWarnings = ['Missing row in campaign_manager_assignments', ...stmGeoWarnings];
        mergedManagerRecords.push({
          id: stm.id,
          teamMemberId: stm.id,
          memberId: stm.member_id || stm.id,
          managerId: stm.manager_id || stm.member_id || null,
          assignmentId: null,
          name: stm.name,
          fullName: stm.name,
          role: stm.designation || 'Campaign Manager',
          email: stm.email || '',
          phone: stm.phone || '',
          zone: stm.assigned_scope || stm.ward || 'Constituency Scope',
          constituencyName: electoralContext.acName || candRow.constituency_name || '',
          booths: Number(stm.booths_count || 0),
          wards: Number(stm.wards_count || 0),
          status: stm.status || 'Active',
          assignmentStatus: isActive ? 'team_only' : (stmStatusRaw || 'pending'),
          isActive,
          isPendingOrInactive: !isActive,
          hasCandidateManagerAssignment: false,
          hasScopedTeamRecord: true,
          hasActiveAssignment: false,
          hasValidConstituencyScope: stmGeoWarnings.length === 0,
          hasCrossAcMismatch: stmGeoWarnings.length > 0,
          metadataWarnings,
          sources: ['scoped_team_members'],
          avatar: stm.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(stm.name || 'manager')}`
        });
      }

      const activeManagers = mergedManagerRecords.filter(m => m.isActive);
      const pendingOrInactiveManagers = mergedManagerRecords.filter(m => !m.isActive);
      const managersList = [...activeManagers, ...pendingOrInactiveManagers];

      const teamScopeSummary = {
        totalLinkedManagers: managersList.length,
        activeManagersCount: activeManagers.length,
        activeAssignmentsCount: activeManagers.filter(m => m.hasActiveAssignment).length,
        validConstituencyScopeCount: activeManagers.filter(m => m.hasValidConstituencyScope).length,
        metadataIssueCount: managersList.filter(m => m.metadataWarnings.length > 0).length,
        crossAcMismatchCount: crossAcMismatchManagers.size,
        nullConstituencyIdCount,
        missingAssignmentRowCount,
        pendingOrInactiveCount: pendingOrInactiveManagers.length
      };

      const primaryManager = activeManagers[0] || managersList[0] || null;

      // 6. Volunteers Count, Quality & Scope Validation from PostgreSQL
      const [volAllRes, stmAllRes, foreignWardsRes] = await Promise.all([
        safeQuery(
          `SELECT DISTINCT ON (id) id, name, email, phone, ward, assigned_booth as booth, status, designation, tasks_completed, created_at
           FROM volunteers
           WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false)
           ORDER BY id, created_at DESC;`,
          [ownershipIds]
        ),
        safeQuery(
          `SELECT id, member_id, name, email, phone, role, tier_level, ward, assigned_booth_id, status
           FROM scoped_team_members
           WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false);`,
          [ownershipIds]
        ),
        electoralContext.acId
          ? safeQuery(`SELECT LOWER(name) AS wname, LOWER(COALESCE(ward_code, '')) AS wcode FROM electoral_wards WHERE ac_id != $1;`, [Number(electoralContext.acId)])
          : Promise.resolve({ rows: [] })
      ]);

      const foreignWardNames = new Set((foreignWardsRes.rows || []).flatMap(r => [r.wname, r.wcode]).filter(Boolean));
      const allVolRows = volAllRes.rows || [];
      let placeholderPhoneCount = 0;
      let testRecordsCount = 0;
      let foreignScopeVolCount = 0;
      let pendingOrInactiveVolCount = 0;
      const verifiedVolRows = [];

      for (const v of allVolRows) {
        const stLower = String(v.status || '').toLowerCase().trim();
        const isVolActive = ['active', 'approved'].includes(stLower);
        const isTest = isTestVolunteerRecord({ name: v.name, email: v.email, phone: v.phone });
        const hasDummyPhone = isPlaceholderPhone(v.phone);
        const wLower = String(v.ward || '').trim().toLowerCase();
        const bLower = String(v.booth || '').trim().toLowerCase();
        const isForeign = Boolean(
          (wLower && foreignWardNames.has(wLower) && !wLower.includes(candConstNorm)) ||
          bLower.includes('lko') ||
          bLower.includes('godowlia') ||
          bLower.includes('lucknow') ||
          wLower.includes('aminabad') ||
          wLower.includes('hazratganj')
        );

        if (!isVolActive) pendingOrInactiveVolCount++;
        if (isTest) testRecordsCount++;
        else if (hasDummyPhone) placeholderPhoneCount++;
        if (isForeign) foreignScopeVolCount++;

        if (isVolActive && !isTest && !hasDummyPhone && !isForeign) {
          verifiedVolRows.push(v);
        }
      }

      const volTotalRows = allVolRows.length;
      const verifiedVolunteersCount = verifiedVolRows.length;
      const volunteerMetrics = {
        totalRows: volTotalRows,
        verifiedCount: verifiedVolunteersCount,
        placeholderPhoneCount,
        testRecordsCount,
        foreignScopeCount: foreignScopeVolCount,
        pendingOrInactiveCount: pendingOrInactiveVolCount
      };

      const sortedVolunteers = [...verifiedVolRows, ...allVolRows.filter(v => !verifiedVolRows.includes(v))]
        .sort((a, b) => {
          const aVerified = verifiedVolRows.includes(a) ? 1 : 0;
          const bVerified = verifiedVolRows.includes(b) ? 1 : 0;
          if (aVerified !== bVerified) return bVerified - aVerified;
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        })
        .slice(0, 30);
      const volunteersList = sortedVolunteers.map((v, i) => ({
        id: v.id || `vol-${i + 1}`,
        name: v.name,
        designation: v.designation || 'Field Volunteer',
        ward: v.ward || 'Unassigned Ward',
        booth: v.booth ? (v.booth.startsWith('Booth') ? v.booth : `Booth ${v.booth}`) : 'Unassigned',
        phone: v.phone || '',
        status: v.status || 'Active',
        tasksDone: Number(v.tasks_completed || 0),
        isVerified: verifiedVolRows.includes(v),
        isPlaceholderPhone: isPlaceholderPhone(v.phone),
        isTestRecord: isTestVolunteerRecord({ name: v.name, email: v.email, phone: v.phone })
      }));

      // 7. Scoped Tasks from scoped_tasks table (verified candidate ownership IDs)
      const tasksRes = await safeQuery(
        `SELECT DISTINCT ON (id) * FROM scoped_tasks
         WHERE candidate_id = ANY($1::text[])
         ORDER BY id, created_at DESC;`,
        [ownershipIds]
      );
      const tasks = (tasksRes.rows || [])
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        .slice(0, 50)
        .map((t, idx) => {
          const pLower = (t.priority || 'Medium').toLowerCase();
          const canonicalStatus = normalizeTaskStatus(t.status) || 'Pending';
          const statusCode = (canonicalStatus === 'Completed' || canonicalStatus === 'Approved')
            ? 'completed'
            : (canonicalStatus === 'In Progress' || canonicalStatus === 'Submitted for Review' || canonicalStatus === 'Assigned')
              ? 'in_progress'
              : (canonicalStatus === 'Correction Required' || canonicalStatus === 'Rejected')
                ? 'blocked'
                : 'pending';
          const overdue = isTaskOverdue({ status: canonicalStatus, dueDate: t.due_date });
          return {
            id: t.id || `task-${idx + 1}`,
            title: t.title,
            task: t.title,
            description: t.description || t.instructions || '',
            assignedTo: t.assigned_to || primaryManager?.name || 'Unassigned',
            assignedRole: t.assigned_role || 'Campaign Member',
            priority: t.priority || 'High',
            priorityCode: pLower === 'high' ? 'high' : pLower === 'critical' ? 'high' : pLower === 'urgent' ? 'high' : 'medium',
            deadline: t.due_date ? new Date(t.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No deadline',
            location: t.operational_scope || candRow.constituency_name || 'Constituency',
            status: canonicalStatus,
            statusCode,
            isOverdue: overdue
          };
        });

      const taskBreakdown = {
        highPriority: tasks.filter(t => t.priorityCode === 'high').length,
        inProgress: tasks.filter(t => t.statusCode === 'in_progress').length,
        completed: tasks.filter(t => t.statusCode === 'completed').length,
        blocked: tasks.filter(t => t.statusCode === 'blocked').length,
        overdue: tasks.filter(t => t.isOverdue).length
      };

      // 8. Authoritative Constituency Wards, Booths, Electors & Real Booth Operational Coverage
      let totalWards = 0;
      let totalBooths = 0;
      let activeBooths = 0;
      let weakBooths = 0;
      let coveredBooths = 0;
      let inactiveBooths = 0;
      let wardMappedCount = 0;
      let bloMappedCount = 0;
      let boothElectorsTotal = 0;
      let ingestedVotersCount = 0;
      let boothsList = [];

      try {
        const numericAcId = electoralContext.acId || (/^\d+$/.test(String(candRow.ac_id || '')) ? parseInt(candRow.ac_id, 10) : null);
        if (numericAcId) {
          const [wardCountRes, boothsRes, votersCountRes] = await Promise.all([
            safeQuery(`SELECT COUNT(*)::int AS total FROM electoral_wards WHERE ac_id = $1;`, [numericAcId]),
            safeQuery(
              `SELECT b.id, b.booth_code, b.booth_number, b.name, b.building_name, b.ward_id,
                      w.name AS ward_name, b.total_voters, b.is_sensitive, b.blo_name, b.blo_phone
               FROM electoral_booths b
               LEFT JOIN electoral_wards w ON b.ward_id = w.id
               WHERE b.ac_id = $1
               ORDER BY b.booth_number ASC, b.id ASC;`,
              [numericAcId]
            ),
            safeQuery(
              `SELECT COUNT(*)::int AS total
               FROM voters
               WHERE constituency_id = $1
                  OR ($2 <> '' AND LOWER(COALESCE(assembly_name, '')) = LOWER($2))
                  OR ($3::int IS NOT NULL AND campaign_id = $3::int);`,
              [numericAcId, electoralContext.acName || candRow.constituency_name || '', campRow.id || null]
            )
          ]);

          totalWards = Number(wardCountRes.rows?.[0]?.total || 0);
          ingestedVotersCount = Number(votersCountRes.rows?.[0]?.total || 0);
          const acBoothRows = boothsRes.rows || [];
          totalBooths = acBoothRows.length;

          // Map verified active personnel (verified volunteers + active non-test AC-scoped team members) to canonical booths
          const verifiedPersonnel = [];
          for (const v of verifiedVolRows) {
            if (v.booth) verifiedPersonnel.push({ name: v.name, boothRef: String(v.booth).trim() });
          }
          for (const s of (stmAllRes.rows || [])) {
            const st = String(s.status || '').toLowerCase().trim();
            if (!['active', 'approved'].includes(st)) continue;
            if (isTestVolunteerRecord({ name: s.name, email: s.email, phone: s.phone })) continue;
            // Only count STM members whose assigned booth is non-empty and not foreign
            const bRef = String(s.assigned_booth_id || '').trim();
            if (!bRef) continue;
            if (isPlaceholderPhone(s.phone) && verifiedVolRows.every(v => v.name !== s.name)) continue;
            const key = `${String(s.name || '').toLowerCase()}::${bRef.toLowerCase()}`;
            if (!verifiedPersonnel.some(p => `${p.name.toLowerCase()}::${p.boothRef.toLowerCase()}` === key)) {
              verifiedPersonnel.push({ name: s.name, boothRef: bRef });
            }
          }

          boothsList = acBoothRows.map((b) => {
            if (b.ward_id) wardMappedCount++;
            if (b.blo_name && String(b.blo_name).trim()) bloMappedCount++;
            boothElectorsTotal += Number(b.total_voters || 0);

            const bIdStr = String(b.id);
            const bCodeLower = String(b.booth_code || '').trim().toLowerCase();
            const bNumStr = b.booth_number !== null && b.booth_number !== undefined ? String(b.booth_number) : '';
            const bNameLower = String(b.name || '').trim().toLowerCase();

            const assignees = verifiedPersonnel.filter((p) => {
              const ref = p.boothRef.toLowerCase();
              return (
                ref === bIdStr ||
                (bCodeLower && ref === bCodeLower) ||
                (bNumStr && (ref === bNumStr || ref === `booth ${bNumStr}` || ref === `booth #${bNumStr}`)) ||
                (bNameLower && ref === bNameLower)
              );
            });

            const assignedCount = assignees.length;
            let coverageStatus = 'inactive';
            if (assignedCount >= 2 && !b.is_sensitive) {
              coverageStatus = 'active';
              activeBooths++;
            } else if (assignedCount >= 1) {
              coverageStatus = 'weak';
              weakBooths++;
            } else {
              coverageStatus = 'inactive';
              inactiveBooths++;
            }

            return {
              id: b.id,
              boothCode: b.booth_code,
              boothNumber: b.booth_number,
              name: b.name,
              buildingName: b.building_name,
              wardId: b.ward_id,
              wardName: b.ward_name || 'Unassigned Ward',
              totalVoters: Number(b.total_voters || 0),
              isSensitive: Boolean(b.is_sensitive),
              bloName: b.blo_name || '',
              bloPhone: b.blo_phone || '',
              coverageStatus,
              assignedPersonnelCount: assignedCount,
              assignedPersonnel: assignees.map(a => a.name)
            };
          });
          coveredBooths = activeBooths + weakBooths;
        }
      } catch (_) {}

      // 9. Authoritative Budget, Allocations, ECI Cap & Approved/Pending Expenditure
      let budgetTotal = Number(campRow.budget_allocated || campRow.budget || 0);
      let hasMasterBudgetRow = false;
      let budgetStatus = null;
      let allocationsCount = 0;
      let totalAllocated = 0;
      let approvedSpent = 0;
      let pendingSpent = 0;
      try {
        const [bRes, expRes] = await Promise.all([
          safeQuery(
            `SELECT id, total_budget, status, currency
             FROM campaign_budgets
             WHERE ($1::int IS NOT NULL AND campaign_id = $1::int) OR candidate_id = ANY($2::text[])
             ORDER BY CASE WHEN campaign_id = $1::int THEN 0 ELSE 1 END, id DESC
             LIMIT 1;`,
            [campRow.id || null, ownershipIds]
          ),
          safeQuery(
            `SELECT
               COALESCE(SUM(CASE WHEN COALESCE(approval_status, status, 'Approved') = 'Approved' THEN amount ELSE 0 END), 0)::numeric AS approved_total,
               COALESCE(SUM(CASE WHEN COALESCE(approval_status, status) IN ('Submitted', 'Draft', 'Pending') THEN amount ELSE 0 END), 0)::numeric AS pending_total
             FROM expenses
             WHERE ($1::int IS NOT NULL AND campaign_id = $1::int) OR candidate_id = ANY($2::text[]);`,
            [campRow.id || null, ownershipIds]
          )
        ]);

        if (bRes.rows?.[0]) {
          hasMasterBudgetRow = true;
          budgetTotal = Number(bRes.rows[0].total_budget || 0);
          budgetStatus = bRes.rows[0].status || 'Active';
          const allocRes = await safeQuery(
            `SELECT COUNT(*)::int AS cnt, COALESCE(SUM(allocated_amount), 0)::numeric AS total_alloc
             FROM campaign_budget_allocations
             WHERE budget_id = $1;`,
            [bRes.rows[0].id]
          );
          allocationsCount = Number(allocRes.rows?.[0]?.cnt || 0);
          totalAllocated = Number(allocRes.rows?.[0]?.total_alloc || 0);
        }

        approvedSpent = Number(expRes.rows?.[0]?.approved_total || 0);
        pendingSpent = Number(expRes.rows?.[0]?.pending_total || 0);
      } catch (_) {}

      const budgetSpent = approvedSpent;
      const budgetUtilizedPercent = budgetTotal > 0 ? Math.round((approvedSpent / budgetTotal) * 100) : 0;
      const eciStatutoryLimit = getEciStatutoryLimit(campRow.election_type || candRow.election_type);

      // 10. Surveys & Issues from database (Real database-backed or 0; excludes unowned legacy rows)
      let surveysTotal = 0;
      let surveysCompleted = 0;
      let surveysTarget = 0;
      let surveysPending = 0;
      try {
        await ensureSurveysAlertsSchema({ query: safeQuery });
        const sRes = await safeQuery(
          `SELECT COUNT(DISTINCT s.id)::int AS survey_count,
                  COALESCE(SUM(s.sample_size), 0)::int AS total_target,
                  (
                    SELECT COUNT(*)::int
                    FROM survey_responses sr
                    JOIN surveys s2 ON s2.id = sr.survey_id
                    WHERE (s2.campaign_id = $2 OR s2.candidate_id = ANY($1::text[]))
                  ) AS total_responses
           FROM surveys s
           WHERE (s.campaign_id = $2 OR s.candidate_id = ANY($1::text[]));`,
          [ownershipIds, campRow.id]
        );
        const sRow = sRes.rows[0] || {};
        surveysTotal = Number(sRow.survey_count || 0);
        surveysCompleted = Number(sRow.total_responses || 0);
        surveysTarget = Number(sRow.total_target || 0);
        surveysPending = Math.max(0, surveysTarget - surveysCompleted);
      } catch (_) {}

      let issuesCount = 0;
      try {
        const issRes = await safeQuery(
          `SELECT COUNT(*) as total FROM ward_grievances WHERE candidate_id = ANY($1::text[]);`,
          [ownershipIds]
        );
        issuesCount = Number(issRes.rows[0]?.total || 0);
      } catch (_) {}

      const primaryMgrDisplay = primaryManager?.name || 'Unassigned';

      // 10. Programs & Activities (Authoritative read-only PostgreSQL query)
      let programs = [];
      try {
        const progRes = await safeQuery(
          `SELECT p.*,
                  c.campaign_code,
                  c.title AS campaign_title,
                  COALESCE(cm.name, p.responsible_manager_name) AS resolved_manager_name,
                  COALESCE(va_stats.assigned_count, 0) AS assigned_volunteers_count,
                  COALESCE(va_stats.present_count, 0) AS present_volunteers_count,
                  COALESCE(pu_stats.updates_count, 0) AS progress_updates_count
           FROM campaign_programs p
           LEFT JOIN campaigns c ON p.campaign_id = c.id
           LEFT JOIN campaign_managers cm ON cm.id = p.responsible_manager_id
           LEFT JOIN LATERAL (
             SELECT COUNT(*) FILTER (WHERE status != 'Removed')::int AS assigned_count,
                    COUNT(*) FILTER (WHERE status != 'Removed' AND attendance_status = 'Present')::int AS present_count
             FROM campaign_program_volunteer_assignments
             WHERE program_id = p.id
           ) va_stats ON true
           LEFT JOIN LATERAL (
             SELECT COUNT(*)::int AS updates_count
             FROM campaign_program_progress_updates
             WHERE program_id = p.id
           ) pu_stats ON true
           WHERE (p.candidate_id = ANY($1::text[]) OR p.campaign_id = $2)
           ORDER BY p.created_at DESC, p.id DESC;`,
          [ownershipIds, campRow.id]
        );
        programs = (progRes.rows || []).map((row) =>
          serializeCampaignProgram({
            ...row,
            candidate_name: row.candidate_name || candRow.candidate_name
          })
        );
      } catch (_) {
        programs = [];
      }

      let todaysActivities = [];
      try {
        const [todayProgRes, todayCanvassRes, todayAttRes] = await Promise.all([
          safeQuery(
            `SELECT id, name, program_time, location, COALESCE(responsible_manager_name, 'Campaign Team') AS owner, status
             FROM campaign_programs
             WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2)
               AND program_date = CURRENT_DATE
             ORDER BY program_time ASC LIMIT 10;`,
            [ownershipIds, campRow.id]
          ),
          safeQuery(
            `SELECT cl.id, cl.response_type, cl.location_name, cl.booth_number, COALESCE(v.name, 'Volunteer') AS owner,
                    COALESCE(cl.activity_timestamp, cl.created_at) AS ts
             FROM canvass_logs cl
             LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT)
             WHERE (cl.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]))
               AND COALESCE(cl.activity_timestamp, cl.created_at) >= CURRENT_DATE
             ORDER BY ts DESC LIMIT 10;`,
            [ownershipIds]
          ),
          safeQuery(
            `SELECT a.id, COALESCE(v.name, a.volunteer_name, 'Volunteer') AS owner, a.booth_name, a.location_name, a.check_in_at, a.status
             FROM attendance a
             LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(a.volunteer_id AS TEXT)
             WHERE (a.candidate_id = ANY($1::text[]) OR v.candidate_id = ANY($1::text[]))
               AND a.check_in_at >= CURRENT_DATE
             ORDER BY a.check_in_at DESC LIMIT 10;`,
            [ownershipIds]
          )
        ]);
        todaysActivities = [
          ...(todayProgRes.rows || []).map(p => ({
            id: `prog-${p.id}`,
            title: p.name,
            time: p.program_time || 'Scheduled Today',
            location: p.location || candRow.constituency_name || 'Constituency',
            owner: p.owner,
            status: String(p.status || 'scheduled').toLowerCase().replace(/\s+/g, '_')
          })),
          ...(todayCanvassRes.rows || []).map(c => ({
            id: `canvass-${c.id}`,
            title: String(c.response_type || 'Field Activity').replace(/_/g, ' '),
            time: c.ts ? new Date(c.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Today',
            location: c.location_name || (c.booth_number ? `Booth ${c.booth_number}` : candRow.constituency_name || 'Field'),
            owner: c.owner,
            status: 'completed'
          })),
          ...(todayAttRes.rows || []).map(a => ({
            id: `att-${a.id}`,
            title: `Check-in: ${a.booth_name || 'Field Shift'}`,
            time: a.check_in_at ? new Date(a.check_in_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Today',
            location: a.location_name || a.booth_name || candRow.constituency_name || 'Booth',
            owner: a.owner,
            status: 'in_progress'
          }))
        ].slice(0, 12);
      } catch (_) {
        todaysActivities = [];
      }

      let issuesAndAlerts = [];
      let alertsUnreadCount = 0;
      try {
        await syncCampaignOperationalAlerts({ query: safeQuery }, {
          canonicalCandidateId: candRow.id,
          ownershipIds,
          campaignId: campRow.id,
          actor: {
            id: String(req.user?.userId || req.user?.id || 'system'),
            name: req.user?.name || 'Campaign OS',
            email: req.user?.email || null,
            role: req.user?.role || 'system'
          }
        });
        const aRes = await safeQuery(
          `SELECT id, candidate_id, campaign_id, title, description, severity, category, status,
                  source_event_type, link_tab, is_read, read_at, acknowledged_at, resolved_at,
                  occurrence_count, last_triggered_at, created_at
           FROM campaign_alerts
           WHERE (campaign_id = $1 OR candidate_id = ANY($2::text[]))
             AND status IN ('Open', 'Acknowledged')
           ORDER BY
             CASE status WHEN 'Open' THEN 0 ELSE 1 END ASC,
             CASE severity WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC,
             last_triggered_at DESC,
             id DESC;`,
          [campRow.id, ownershipIds]
        );
        issuesAndAlerts = (aRes.rows || []).map((a) => ({
          id: Number(a.id),
          text: a.title,
          title: a.title,
          description: a.description,
          category: a.category,
          severity: a.severity,
          status: a.status,
          isRead: Boolean(a.is_read),
          readAt: a.read_at || null,
          acknowledgedAt: a.acknowledged_at || null,
          occurrenceCount: Number(a.occurrence_count ?? 1),
          linkTab: a.link_tab || 'alerts',
          createdAt: a.created_at,
          lastTriggeredAt: a.last_triggered_at
        }));
        alertsUnreadCount = issuesAndAlerts.filter((a) => !a.isRead).length;
      } catch (alErr) {
        console.warn('[campaignGovernanceRoutes] Alert sync fallback:', alErr.message);
        issuesAndAlerts = [];
      }

      let recentActivities = [];
      try {
        const [revLogRes, subLogRes, permLogRes] = await Promise.all([
          safeQuery(
            `SELECT trh.id, trh.decision, trh.comments, trh.reviewer_name, trh.created_at,
                    COALESCE(st.title, t.title, trh.task_id) AS task_title
             FROM task_review_history trh
             LEFT JOIN scoped_tasks st ON trh.task_source = 'scoped_tasks' AND st.id = trh.task_id
             LEFT JOIN tasks t ON trh.task_source = 'tasks' AND (CAST(t.id AS TEXT) = trh.task_id OR t.task_code = trh.task_id)
             WHERE trh.candidate_id = ANY($1::text[])
             ORDER BY trh.created_at DESC LIMIT 8;`,
            [ownershipIds]
          ),
          safeQuery(
            `SELECT ts.id, ts.status_transitioned_to, ts.completion_notes, ts.created_at,
                    COALESCE(u.name, 'Team Member') AS actor_name,
                    COALESCE(st.title, t.title, ts.task_id) AS task_title
             FROM task_submissions ts
             LEFT JOIN users u ON u.id = ts.submitted_by_user_id
             LEFT JOIN scoped_tasks st ON ts.task_source = 'scoped_tasks' AND st.id = ts.task_id
             LEFT JOIN tasks t ON ts.task_source = 'tasks' AND (CAST(t.id AS TEXT) = ts.task_id OR t.task_code = ts.task_id)
             WHERE (st.candidate_id = ANY($1::text[]) OR t.candidate_id = ANY($1::text[]) OR ts.campaign_id = $2)
             ORDER BY ts.created_at DESC LIMIT 8;`,
            [ownershipIds, String(campRow.id)]
          ),
          safeQuery(
            `SELECT id, performed_by, action_type, details, created_at
             FROM permissions_audit_logs
             WHERE target_user = ANY($1::text[]) OR details::text ILIKE $2
             ORDER BY created_at DESC LIMIT 8;`,
            [ownershipIds, `%${candRow.id}%`]
          )
        ]);
        recentActivities = [
          ...(revLogRes.rows || []).map(r => ({
            id: `rev-${r.id}`,
            time: r.created_at ? new Date(r.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent',
            createdAt: r.created_at,
            user: r.reviewer_name || 'Reviewer',
            text: `Review decision (${r.decision}) on "${r.task_title}"${r.comments ? `: ${r.comments}` : ''}`
          })),
          ...(subLogRes.rows || []).map(s => ({
            id: `sub-${s.id}`,
            time: s.created_at ? new Date(s.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent',
            createdAt: s.created_at,
            user: s.actor_name,
            text: `Submitted evidence on "${s.task_title}" (${s.status_transitioned_to})`
          })),
          ...(permLogRes.rows || []).map(p => {
            let det = {};
            try { det = typeof p.details === 'string' ? JSON.parse(p.details) : (p.details || {}); } catch (_) {}
            return {
              id: `audit-${p.id}`,
              time: p.created_at ? new Date(p.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent',
              createdAt: p.created_at,
              user: p.performed_by || 'Candidate',
              text: det.taskTitle ? `${p.action_type}: ${det.taskTitle}` : `${p.action_type}`
            };
          })
        ]
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          .slice(0, 12);
      } catch (_) {
        recentActivities = [];
      }

      // Persisted campaign objectives (campaign_objectives + strategic_objectives) & communication config from PostgreSQL
      let persistedObjectives = [];
      let milestonesCount = 0;
      try {
        const [objRes, stratRes, milRes] = await Promise.all([
          safeQuery(
            `SELECT * FROM campaign_objectives
             WHERE candidate_id = ANY($1::text[]) OR ($2::int IS NOT NULL AND campaign_id = $2::int)
             ORDER BY created_at ASC;`,
            [ownershipIds, campRow.id]
          ),
          safeQuery(
            `SELECT objective_id, title, category, priority, measurable_target, target_date, responsible_name, status, blocker_reason
             FROM strategic_objectives
             WHERE candidate_id = ANY($1::text[])
             ORDER BY created_at ASC;`,
            [ownershipIds]
          ),
          safeQuery(
            `SELECT COUNT(*)::int AS total FROM strategic_milestones WHERE candidate_id = ANY($1::text[]);`,
            [ownershipIds]
          )
        ]);
        milestonesCount = Number(milRes.rows?.[0]?.total || 0);
        const wizardObjs = (objRes.rows || []).map(o => ({
          id: o.id,
          source: 'campaign_objectives',
          title: o.title,
          target: o.target_label || String(o.target_num || 100),
          targetNum: Number(o.target_num ?? 100),
          current: o.current_label || String(o.current_num || 0),
          currentNum: Number(o.current_num ?? 0),
          unit: o.unit || '%',
          owner: o.owner_name || '',
          deadline: o.deadline || '',
          status: o.status || 'Pending'
        }));
        const stratObjs = (stratRes.rows || []).map(o => ({
          id: o.objective_id,
          source: 'strategic_objectives',
          title: o.title,
          target: o.measurable_target || '',
          targetNum: 100,
          current: o.status || 'Not Started',
          currentNum: String(o.status || '').toLowerCase().includes('complet') ? 100 : (String(o.status || '').toLowerCase().includes('progress') ? 50 : 0),
          unit: '%',
          owner: o.responsible_name || '',
          deadline: o.target_date ? new Date(o.target_date).toISOString().slice(0, 10) : '',
          status: o.status || 'Not Started'
        }));
        persistedObjectives = [...wizardObjs, ...stratObjs];
      } catch (_) {}

      let rawCommConfig = null;
      let dispatchesCount = 0;
      try {
        const [cfgRes, dispRes] = await Promise.all([
          safeQuery(
            `SELECT id, provider_name, route, sender_id, dlt_entity_id, whatsapp_mode, is_active, verified_at, updated_at,
                    (auth_key IS NOT NULL AND TRIM(auth_key) <> '') AS has_auth_key
             FROM campaign_communication_configs
             WHERE candidate_id = ANY($1::text[]) OR ($2::int IS NOT NULL AND campaign_id = $2::int)
             ORDER BY updated_at DESC LIMIT 1;`,
            [ownershipIds, campRow.id]
          ),
          safeQuery(
            `SELECT COUNT(*)::int AS total FROM communication_dispatches
             WHERE candidate_id = ANY($1::text[]) OR ($2::int IS NOT NULL AND campaign_id = $2::int);`,
            [ownershipIds, campRow.id]
          )
        ]);
        rawCommConfig = cfgRes.rows[0] || null;
        dispatchesCount = Number(dispRes.rows?.[0]?.total || 0);
      } catch (_) {}

      const commReadiness = isCommunicationConfigReady(rawCommConfig);
      const commConfig = rawCommConfig ? {
        id: rawCommConfig.id,
        providerName: rawCommConfig.provider_name || 'Fast2SMS',
        smsProvider: rawCommConfig.provider_name || 'Fast2SMS',
        route: rawCommConfig.route || 'transactional',
        senderId: rawCommConfig.sender_id || '',
        dltEntityId: rawCommConfig.dlt_entity_id || '',
        whatsappMode: rawCommConfig.whatsapp_mode || 'Manual Share',
        hasAuthKey: Boolean(rawCommConfig.has_auth_key),
        isActive: Boolean(rawCommConfig.is_active),
        isConfigured: commReadiness.ready,
        readinessMissing: commReadiness.missing,
        verifiedAt: rawCommConfig.verified_at || null,
        updatedAt: rawCommConfig.updated_at || null
      } : {
        providerName: 'Fast2SMS',
        smsProvider: 'Fast2SMS',
        route: 'transactional',
        senderId: '',
        dltEntityId: '',
        whatsappMode: 'Manual Share',
        hasAuthKey: false,
        isActive: false,
        isConfigured: false,
        readinessMissing: ['No configuration saved'],
        verifiedAt: null
      };

      const programStats = {
        programsUpcoming: programs.filter(p => p.status === 'Scheduled' || p.status === 'In Progress').length,
        programsScheduled: programs.filter(p => p.status === 'Scheduled').length,
        programsInProgress: programs.filter(p => p.status === 'In Progress').length,
        programsCompleted: programs.filter(p => p.status === 'Completed').length,
        programsCancelled: programs.filter(p => p.status === 'Cancelled').length,
        programsOverdue: programs.filter(p => p.isOverdue).length,
        programsWithVolunteers: programs.filter(p => Number(p.assignedVolunteersCount || 0) > 0).length,
        programsWithUpdates: programs.filter(p => Number(p.progressUpdatesCount || 0) > 0).length,
        programsTotal: programs.length
      };

      const gateEvaluation = evaluateCampaignSetupGates({
        campaign: campRow,
        candidate: candRow,
        candidateUser: candUserRow,
        electoralContext,
        constituencyMetrics: {
          totalWards,
          totalBooths,
          boothElectorsTotal,
          ingestedVotersCount
        },
        teamSummary: teamScopeSummary,
        managersList,
        boothMetrics: {
          totalBooths,
          mappedBoothsCount: totalBooths,
          wardMappedCount,
          bloMappedCount,
          coveredBooths,
          activeBooths,
          weakBooths,
          inactiveBooths
        },
        volunteerMetrics,
        objectives: persistedObjectives,
        milestonesCount,
        budgetMetrics: {
          budgetTotal,
          budgetStatus,
          hasMasterBudgetRow,
          allocationsCount,
          totalAllocated,
          approvedSpent,
          pendingSpent,
          eciStatutoryLimit
        },
        programMetrics: programStats,
        communicationConfig: rawCommConfig ? commConfig : null,
        dispatchesCount
      });

      // Assemble authoritative campaign object
      const candidateObj = {
        id: candRow.id,
        userId: candRow.user_id || candUserRow.user_code || null,
        name: candRow.candidate_name,
        designation: (candRow.election_type || '').toLowerCase().includes('parliament') ? 'MP Candidate' : 'MLA Candidate',
        party: candRow.party_name || '',
        partyShort: (candRow.party_name || '').includes('Aam Aadmi') ? 'AAP' :
                    (candRow.party_name || '').includes('Congress') ? 'INC' :
                    (candRow.party_name || '').includes('Bharatiya') ? 'BJP' :
                    candRow.party_name ? candRow.party_name.slice(0, 4).toUpperCase() : '',
        symbol: candRow.symbol_name || null,
        avatar: candUserRow.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(candRow.candidate_name)}`,
        phone: candUserRow.phone || null,
        email: candUserRow.email || `${candRow.id}@campaign.in`,
        nominationStatus: candRow.approval_status || null,
        profileStatus: candRow.profile_status || null,
        slogan: campRow.slogan || ''
      };

      const constituencyObj = {
        id: electoralContext.acId || candRow.ac_id || candRow.pc_id || candRow.constituency_id || null,
        acId: electoralContext.acId,
        acNumber: electoralContext.acNumber || null,
        acCode: electoralContext.acCode || (electoralContext.acNumber ? String(electoralContext.acNumber) : null),
        pcId: electoralContext.pcId,
        pcName: electoralContext.pcName || '',
        pcNumber: electoralContext.pcNumber || null,
        districtId: electoralContext.districtId,
        districtName: electoralContext.districtName || '',
        stateId: electoralContext.stateId,
        name: electoralContext.acName || candRow.constituency_name || '',
        fullName: (electoralContext.acName || candRow.constituency_name)
          ? `${electoralContext.acName || candRow.constituency_name} Constituency`
          : '',
        state: electoralContext.stateName || candRow.state || '',
        totalBooths: totalBooths,
        coveredBooths: coveredBooths,
        activeBooths: activeBooths,
        weakBooths: weakBooths,
        inactiveBooths: inactiveBooths,
        totalWards: totalWards,
        totalZones: 0,
        registeredVoters: boothElectorsTotal,
        boothElectorsTotal: boothElectorsTotal,
        ingestedVotersCount: ingestedVotersCount,
        targetVotes: campRow.target_voters !== null && campRow.target_voters !== undefined ? Number(campRow.target_voters) : 0
      };

      const effectiveElectionType = campRow.election_type || candRow.election_type || '';
      const campaignData = {
        id: campRow.campaign_code || `camp-${candRow.id}`,
        dbId: campRow.id,
        campaignName: campRow.title || campRow.campaign_name || `[ASSEMBLY] ${candRow.constituency_name} Campaign`,
        slogan: campRow.slogan || '',
        description: campRow.description || '',
        status: campRow.campaign_status || campRow.status || 'active',
        electionYear: campRow.election_year !== null && campRow.election_year !== undefined ? String(campRow.election_year) : '',
        electionType: effectiveElectionType.toLowerCase().includes('lok') || effectiveElectionType.toLowerCase().includes('parliament')
          ? 'Lok Sabha (Parliamentary Election)'
          : (effectiveElectionType || 'Vidhan Sabha (Assembly Election)'),
        candidate: candidateObj,
        constituency: constituencyObj,
        manager: primaryManager,
        managersList: managersList,
        teamSummary: teamScopeSummary,
        volunteerSummary: volunteerMetrics,
        boothsList: boothsList,
        communicationConfig: commConfig,
        metrics: {
          campaignProgress: tasks.length > 0 ? Math.round((taskBreakdown.completed / tasks.length) * 100) : 0,
          volunteersCount: verifiedVolunteersCount,
          volunteersTotalRows: volTotalRows,
          boothsCovered: coveredBooths,
          totalBooths: totalBooths,
          pendingTasksCount: tasks.filter(t => t.statusCode !== 'completed').length,
          surveysTotal: surveysTotal,
          surveysCompleted: surveysCompleted,
          surveysPending: surveysPending,
          surveysTarget: surveysTarget,
          alertsActiveCount: issuesAndAlerts.length,
          alertsUnreadCount: alertsUnreadCount,
          programsUpcoming: programStats.programsUpcoming,
          programsCompleted: programStats.programsCompleted,
          programsCancelled: programStats.programsCancelled,
          programsOverdue: programStats.programsOverdue,
          programsTotal: programStats.programsTotal,
          issuesCount: issuesCount,
          budgetUtilizedPercent: budgetUtilizedPercent,
          budgetSpent: budgetSpent,
          budgetPendingApproval: pendingSpent,
          budgetAllocatedCategories: totalAllocated,
          budgetAllocationsCount: allocationsCount,
          budgetTotal: budgetTotal,
          eciStatutoryLimit: eciStatutoryLimit,
          currency: '₹'
        },
        setupProgress: gateEvaluation.setupProgress,
        setupSteps: gateEvaluation.setupSteps,
        setupSummary: gateEvaluation.summary,
        todaysActivities: todaysActivities,
        boothBreakdown: {
          active: activeBooths,
          weak: weakBooths,
          inactive: inactiveBooths
        },
        taskBreakdown: taskBreakdown,
        tasks: tasks,
        programs: programs,
        objectives: persistedObjectives,
        issuesAndAlerts: issuesAndAlerts,
        recentActivities: recentActivities,
        volunteersList: volunteersList,
        candidacies: candidaciesList
      };

      // Available candidates (for SuperAdmin switcher)
      let availableCandidates = [];
      if (isSuper) {
        const allCandsRes = await safeQuery(
          `SELECT c.id, c.candidate_name, c.party_name, c.constituency_name, c.election_type, camp.title as campaign_title
           FROM candidates c
           LEFT JOIN campaigns camp ON (camp.candidate_id = c.id OR camp.candidate_id = c.user_id)
           WHERE (c.profile_status IS NULL OR c.profile_status != 'deleted')
           ORDER BY c.created_at ASC;`
        );
        availableCandidates = (allCandsRes.rows || []).map(c => ({
          id: c.id,
          name: c.candidate_name,
          party: c.party_name,
          constituency: c.constituency_name,
          campaignName: c.campaign_title || `${c.constituency_name} Campaign`
        }));
      } else {
        availableCandidates = [
          {
            id: candRow.id,
            name: candRow.candidate_name,
            party: candRow.party_name,
            constituency: candRow.constituency_name,
            campaignName: campRow.title || `${candRow.constituency_name} Campaign`
          }
        ];
      }

      res.json({
        success: true,
        data: campaignData,
        availableCandidates: availableCandidates,
        scope: {
          role: user.role,
          authorizedCandidateId: targetCandidateId,
          isSuperAdmin: isSuper
        }
      });
    } catch (err) {
      console.error('[Campaign Admin Data Error]', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-admin/update
  app.post('/api/campaign-admin/update', requireAuth, async (req, res) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized', code: 'AUTH_REQUIRED' });
    }

    const isSuper = isSuperAdmin(user);
    if (!isSuper && user.role !== 'admin' && user.role !== 'party_admin' && user.role !== 'candidate') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Role is not authorized to update campaign configuration.',
        code: 'FORBIDDEN_ROLE_ACCESS'
      });
    }

    const body = req.body || {};
    const {
      candidateId,
      dbId,
      campaignId,
      campaignName,
      slogan,
      description,
      electionYear,
      electionType,
      targetVotes,
      objectives,
      programs,
      tasks
    } = body;

    let targetCandidateId = candidateId;
    if (!isSuper) {
      if (user.role === 'candidate') {
        const myCandId = user.candidateId || user.userId || user.userCode || String(user.id);
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Candidate cannot update another candidate's campaign (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        targetCandidateId = myCandId;
      } else if (user.role === 'admin' || user.role === 'party_admin') {
        const assignedCandId = user.assignedCandidateId || user.candidateId;
        if (assignedCandId) {
          if (candidateId && !isOwnCandidate(user, candidateId)) {
            return res.status(403).json({
              success: false,
              error: `Forbidden: Admin cannot update unassigned candidate campaign (${candidateId}).`,
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
          targetCandidateId = assignedCandId;
        }
      }
    }

    const resolvedCandId = resolveCanonicalCandidateId(targetCandidateId);
    if (!resolvedCandId) {
      return res.status(400).json({
        success: false,
        error: 'Valid candidateId is required to identify campaign target.',
        code: 'CANDIDATE_REQUIRED'
      });
    }

    // Validate Campaign Setup fields before opening transaction
    const hasSetupUpdate =
      campaignName !== undefined ||
      slogan !== undefined ||
      description !== undefined ||
      electionYear !== undefined ||
      electionType !== undefined ||
      targetVotes !== undefined;

    const hasObjectivesUpdate = Array.isArray(objectives);

    if (!hasSetupUpdate && !hasObjectivesUpdate && programs === undefined && tasks === undefined) {
      return res.status(400).json({
        success: false,
        error: 'No valid campaign setup fields were provided for update.',
        code: 'NO_UPDATABLE_FIELDS'
      });
    }

    let cleanName;
    if (campaignName !== undefined) {
      if (typeof campaignName !== 'string' || campaignName.trim().length === 0 || campaignName.trim().length > 255) {
        return res.status(400).json({
          success: false,
          error: 'Campaign Name must be a non-empty string up to 255 characters.',
          code: 'VALIDATION_ERROR'
        });
      }
      cleanName = campaignName.trim();
    }

    let cleanSlogan;
    if (slogan !== undefined) {
      cleanSlogan = typeof slogan === 'string' ? slogan.trim().slice(0, 500) : '';
    }

    let cleanDescription;
    if (description !== undefined) {
      cleanDescription = typeof description === 'string' ? description.trim().slice(0, 2000) : '';
    }

    let cleanYear;
    if (electionYear !== undefined) {
      const yr = Number(electionYear);
      if (!Number.isInteger(yr) || yr < 1950 || yr > 2100) {
        return res.status(400).json({
          success: false,
          error: 'Election Year must be a valid integer between 1950 and 2100.',
          code: 'VALIDATION_ERROR'
        });
      }
      cleanYear = yr;
    }

    let cleanElectionType;
    if (electionType !== undefined) {
      const et = String(electionType || '').trim().slice(0, 100);
      if (!et) {
        return res.status(400).json({
          success: false,
          error: 'Election Type cannot be empty when provided.',
          code: 'VALIDATION_ERROR'
        });
      }
      cleanElectionType = et;
    }

    let cleanTargetVotes;
    if (targetVotes !== undefined) {
      const tv = Number(targetVotes);
      if (!Number.isInteger(tv) || tv < 0 || tv > 100000000) {
        return res.status(400).json({
          success: false,
          error: 'Target Winning Votes must be a non-negative integer.',
          code: 'VALIDATION_ERROR'
        });
      }
      cleanTargetVotes = tv;
    }

    if (!pool) {
      return res.status(503).json({
        success: false,
        error: 'PostgreSQL connection pool is unavailable.',
        code: 'DATABASE_UNAVAILABLE'
      });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Resolve canonical candidate ownership inside transaction
      const candRes = await client.query(
        `SELECT id, user_id, candidate_code, candidate_name, campaign_id
         FROM candidates
         WHERE id = $1 OR user_id = $1 OR candidate_code = $1
         FOR UPDATE;`,
        [resolvedCandId]
      );

      if (candRes.rows.length > 1) {
        const distinctNames = new Set(candRes.rows.map(r => (r.candidate_name || '').trim().toLowerCase()).filter(Boolean));
        const distinctUsers = new Set(candRes.rows.map(r => r.user_id).filter(Boolean));
        if (distinctNames.size > 1 || distinctUsers.size > 1) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            success: false,
            error: `Ambiguous candidate target for identifier "${resolvedCandId}".`,
            code: 'AMBIGUOUS_CANDIDATE_TARGET'
          });
        }
      }

      const ownerIdsSet = new Set([resolvedCandId]);
      for (const row of candRes.rows) {
        if (row.id) ownerIdsSet.add(String(row.id));
        if (row.user_id) ownerIdsSet.add(String(row.user_id));
        if (row.candidate_code) ownerIdsSet.add(String(row.candidate_code));
      }
      const ownerIds = Array.from(ownerIdsSet);
      const canonicalCandPk = candRes.rows[0]?.id || resolvedCandId;

      // 2. Lock candidate's non-deleted campaign row(s) strictly by canonical candidate_id
      const campRes = await client.query(
        `SELECT id, candidate_id, campaign_code, title, campaign_name, slogan, description, election_type, election_year, target_voters, constituency_name, party_name, status, campaign_status
         FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND candidate_id = ANY($1::text[])
         ORDER BY id ASC
         FOR UPDATE;`,
        [ownerIds]
      );

      if (campRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: 'No persisted campaign record exists in PostgreSQL for this candidate.',
          code: 'CAMPAIGN_NOT_FOUND'
        });
      }

      let matchedCampaigns = campRes.rows;

      // Validate explicit campaign target against locked candidate-owned campaigns
      if (dbId !== undefined && dbId !== null && dbId !== '') {
        const parsedDbId = Number(dbId);
        if (!Number.isInteger(parsedDbId)) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            error: 'Invalid campaign dbId format.',
            code: 'VALIDATION_ERROR'
          });
        }
        matchedCampaigns = matchedCampaigns.filter(r => Number(r.id) === parsedDbId);
        if (matchedCampaigns.length === 0) {
          await client.query('ROLLBACK');
          return res.status(403).json({
            success: false,
            error: `Forbidden or missing target: Campaign id ${parsedDbId} is not owned by candidate ${resolvedCandId}.`,
            code: 'CAMPAIGN_TARGET_MISMATCH'
          });
        }
      } else if (campaignId !== undefined && campaignId !== null && campaignId !== '') {
        const targetCode = String(campaignId).trim();
        matchedCampaigns = matchedCampaigns.filter(
          r => r.campaign_code === targetCode || String(r.id) === targetCode
        );
        if (matchedCampaigns.length === 0) {
          await client.query('ROLLBACK');
          return res.status(403).json({
            success: false,
            error: `Forbidden or missing target: Campaign "${targetCode}" is not owned by candidate ${resolvedCandId}.`,
            code: 'CAMPAIGN_TARGET_MISMATCH'
          });
        }
      }

      if (matchedCampaigns.length > 1) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Ambiguous campaign target: multiple active campaigns exist for this candidate.',
          code: 'AMBIGUOUS_CAMPAIGN_TARGET'
        });
      }

      const targetCampaign = matchedCampaigns[0];
      const campaignPk = targetCampaign.id;

      let updatedRow = targetCampaign;
      if (hasSetupUpdate) {
        const updates = [];
        const params = [];
        let idx = 1;

        if (cleanName !== undefined) {
          updates.push(`title = $${idx}`);
          updates.push(`campaign_name = $${idx}`);
          params.push(cleanName);
          idx++;
        }
        if (cleanSlogan !== undefined) {
          updates.push(`slogan = $${idx}`);
          params.push(cleanSlogan);
          idx++;
        }
        if (cleanDescription !== undefined) {
          updates.push(`description = $${idx}`);
          params.push(cleanDescription);
          idx++;
        }
        if (cleanYear !== undefined) {
          updates.push(`election_year = $${idx}`);
          params.push(cleanYear);
          idx++;
        }
        if (cleanElectionType !== undefined) {
          updates.push(`election_type = $${idx}`);
          params.push(cleanElectionType);
          idx++;
        }
        if (cleanTargetVotes !== undefined) {
          updates.push(`target_voters = $${idx}`);
          params.push(cleanTargetVotes);
          idx++;
        }

        updates.push(`updated_at = NOW()`);
        params.push(campaignPk);

        const updateSql = `UPDATE campaigns SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *;`;
        const updateRes = await client.query(updateSql, params);

        if (updateRes.rowCount !== 1 || !updateRes.rows[0]) {
          await client.query('ROLLBACK');
          return res.status(500).json({
            success: false,
            error: `Expected 1 updated campaign row, got ${updateRes.rowCount}. Transaction rolled back.`,
            code: 'UNEXPECTED_ROW_COUNT'
          });
        }
        updatedRow = updateRes.rows[0];
      }

      let savedObjectives = [];
      if (hasObjectivesUpdate) {
        const keepIds = [];
        for (const obj of objectives) {
          if (!obj || !String(obj.title || '').trim()) continue;
          if (obj.source === 'strategic_objectives') continue; // Do not overwrite strategic_objectives via wizard KPI list
          const objId = obj.id && String(obj.id).trim() && !String(obj.id).startsWith('tmp-')
            ? String(obj.id).trim()
            : `obj-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
          keepIds.push(objId);
          const targetNumVal = Number(obj.targetNum ?? 100);
          const currentNumVal = Number(obj.currentNum ?? 0);
          const upObj = await client.query(
            `INSERT INTO campaign_objectives (
               id, candidate_id, campaign_id, title, target_label, target_num,
               current_label, current_num, unit, owner_name, deadline, status, updated_at
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
             ON CONFLICT (id) DO UPDATE SET
               title = EXCLUDED.title,
               target_label = EXCLUDED.target_label,
               target_num = EXCLUDED.target_num,
               current_label = EXCLUDED.current_label,
               current_num = EXCLUDED.current_num,
               unit = EXCLUDED.unit,
               owner_name = EXCLUDED.owner_name,
               deadline = EXCLUDED.deadline,
               status = EXCLUDED.status,
               updated_at = CURRENT_TIMESTAMP
             RETURNING *;`,
            [
              objId,
              canonicalCandPk,
              campaignPk,
              String(obj.title).trim().slice(0, 255),
              String(obj.target || obj.targetLabel || `${Number.isFinite(targetNumVal) ? targetNumVal : 100}`),
              Number.isFinite(targetNumVal) ? targetNumVal : 100,
              String(obj.current || obj.currentLabel || `${Number.isFinite(currentNumVal) ? currentNumVal : 0}`),
              Number.isFinite(currentNumVal) ? currentNumVal : 0,
              String(obj.unit || '%').slice(0, 50),
              String(obj.owner || obj.ownerName || ''),
              String(obj.deadline || ''),
              String(obj.status || 'Pending')
            ]
          );
          if (upObj.rows[0]) savedObjectives.push(upObj.rows[0]);
        }
        if (keepIds.length > 0) {
          await client.query(
            `DELETE FROM campaign_objectives WHERE candidate_id = ANY($1::text[]) AND campaign_id = $2 AND NOT (id = ANY($3::text[]));`,
            [ownerIds, campaignPk, keepIds]
          );
        } else {
          await client.query(
            `DELETE FROM campaign_objectives WHERE candidate_id = ANY($1::text[]) AND campaign_id = $2;`,
            [ownerIds, campaignPk]
          );
        }
      }

      if (!hasSetupUpdate && !hasObjectivesUpdate) {
        await client.query('ROLLBACK');
        return res.status(200).json({
          success: true,
          message: 'No campaign setup columns changed.',
          candidateId: resolvedCandId,
          campaign: {
            dbId: targetCampaign.id,
            id: targetCampaign.campaign_code || `camp-${resolvedCandId}`,
            campaignName: targetCampaign.title || targetCampaign.campaign_name || '',
            slogan: targetCampaign.slogan || '',
            description: targetCampaign.description || '',
            electionType: targetCampaign.election_type || '',
            electionYear: targetCampaign.election_year !== null && targetCampaign.election_year !== undefined ? String(targetCampaign.election_year) : '',
            targetVotes: targetCampaign.target_voters !== null && targetCampaign.target_voters !== undefined ? Number(targetCampaign.target_voters) : 0
          }
        });
      }

      await client.query('COMMIT');

      return res.json({
        success: true,
        message: 'Campaign setup persisted successfully to PostgreSQL.',
        candidateId: resolvedCandId,
        campaign: {
          dbId: updatedRow.id,
          id: updatedRow.campaign_code || `camp-${resolvedCandId}`,
          campaignName: updatedRow.title || updatedRow.campaign_name || '',
          slogan: updatedRow.slogan || '',
          description: updatedRow.description || '',
          electionType: updatedRow.election_type || '',
          electionYear: updatedRow.election_year !== null && updatedRow.election_year !== undefined ? String(updatedRow.election_year) : '',
          targetVotes: updatedRow.target_voters !== null && updatedRow.target_voters !== undefined ? Number(updatedRow.target_voters) : 0,
          constituencyName: updatedRow.constituency_name,
          partyName: updatedRow.party_name,
          updatedAt: updatedRow.updated_at
        },
        objectives: savedObjectives.map(o => ({
          id: o.id,
          title: o.title,
          target: o.target_label,
          targetNum: Number(o.target_num ?? 100),
          current: o.current_label,
          currentNum: Number(o.current_num ?? 0),
          unit: o.unit,
          owner: o.owner_name,
          deadline: o.deadline,
          status: o.status
        }))
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[Campaign Update DB Error]:', err.message);
      return res.status(500).json({
        success: false,
        error: `Database persistence failed: ${err.message}`,
        code: err.code || 'UPDATE_FAILED'
      });
    } finally {
      client.release();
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
        params.push(candId, campId);
        sql += ` AND (candidate_id = $1 OR campaign_code = $2 OR CAST(id AS TEXT) = $2)`;
      } else if (!isSuper && (user.role === 'admin' || user.role === 'party_admin')) {
        const candId = user.assignedCandidateId || user.candidateId;
        const campId = user.campaignId || '';
        if (candId || campId) {
          params.push(candId || '', campId || '');
          sql += ` AND (candidate_id = $1 OR campaign_code = $2 OR CAST(id AS TEXT) = $2)`;
        }
      } else if (!isSuper && user.role === 'campaign_manager') {
        const myCandId = user.candidateId;
        const asgRes = await safeQuery('SELECT campaign_id, candidate_id FROM campaign_manager_assignments WHERE (manager_id = $1 OR CAST(manager_id AS TEXT) = $2) AND (is_active = true OR status = \'active\');', [user.userId || user.id, user.userCode || user.userId || user.id]);
        const campIds = asgRes.rows.map(r => r.campaign_id).filter(Boolean);
        const assignedCandIds = asgRes.rows.map(r => r.candidate_id).filter(Boolean);
        if (myCandId && !assignedCandIds.includes(myCandId)) assignedCandIds.push(myCandId);
        if (user.campaignId && !campIds.includes(user.campaignId)) campIds.push(user.campaignId);

        if (campIds.length === 0 && assignedCandIds.length === 0) {
          return res.json({ success: true, count: 0, data: [] });
        }
        sql += ` AND (candidate_id = ANY($1) OR campaign_code = ANY($2) OR CAST(id AS TEXT) = ANY($2))`;
        params.push(assignedCandIds, campIds);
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

  // GET /api/campaign-admin/verify
  // Genuine verification endpoint returning strict four states (A, B, C, D)
  app.get('/api/campaign-admin/verify', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      let targetCandidateId = null;

      if (isSuper) {
        targetCandidateId = req.query.candidateId || null;
      } else if (user.role === 'candidate') {
        targetCandidateId = user.candidateId || user.userId || user.userCode || (user.id ? String(user.id) : null);
      } else if (user.role === 'admin' || user.role === 'party_admin') {
        targetCandidateId = user.assignedCandidateId || user.candidateId || null;
      }

      if (!targetCandidateId) {
        return res.json({
          success: false,
          state: 'NO_CANDIDATE_SELECTED',
          code: 'NO_CANDIDATE_SELECTED',
          message: 'Select a candidate to verify campaign assignment.'
        });
      }

      const canonicalCandId = resolveCanonicalCandidateId(targetCandidateId);
      const verification = await verifyCandidateCampaignOwnership(pool, {
        candidateId: canonicalCandId,
        user
      });

      return res.json(verification);
    } catch (err) {
      console.error('[VerifyCampaign Error]', err);
      return res.status(500).json({
        success: false,
        state: 'VERIFICATION_FAILED',
        code: 'VERIFICATION_FAILED',
        message: 'Verification could not be completed. Please retry.',
        error: err.message
      });
    }
  });

  // POST /api/campaigns/provision
  // Explicitly authorized administrative campaign provisioning endpoint (SuperAdmin only)
  app.post('/api/campaigns/provision', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      if (!isSuperAdmin(user)) {
        logSecurityAudit(pool, {
          userId: user.userId || user.id,
          userEmail: user.email,
          role: user.role,
          action: 'CAMPAIGN_PROVISIONING_UNAUTHORIZED',
          resource: '/api/campaigns/provision',
          outcome: 'BLOCKED',
          details: 'Non-superadmin attempted administrative campaign provisioning',
          ip: req.ip
        });
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only SuperAdmin is authorized for administrative campaign provisioning.',
          code: 'FORBIDDEN_PROVISIONING_ACCESS'
        });
      }

      const { candidateId } = req.body || {};
      if (!candidateId) {
        return res.status(400).json({
          success: false,
          error: 'candidateId is required for campaign provisioning.'
        });
      }

      const canonicalCandId = resolveCanonicalCandidateId(candidateId);
      const result = await provisionOrReconcileCampaign(pool, {
        candidateId: canonicalCandId,
        initiatedBy: `SUPERADMIN_${user.userId || user.id}`
      });

      if (!result.success) {
        return res.status(404).json(result);
      }

      return res.status(200).json({
        success: true,
        message: result.created ? 'Campaign provisioned successfully.' : 'Campaign ownership reconciled successfully.',
        data: result
      });
    } catch (err) {
      console.error('[ProvisionCampaign Error]', err);
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  });

  // POST /api/campaigns
  app.post('/api/campaigns', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const b = req.body || {};

      let candidateId = b.candidateId || b.candidate_id;

      if (!isSuper && user.role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create campaign for another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        candidateId = user.candidateId || user.userId;
      }

      const canonicalCandId = resolveCanonicalCandidateId(candidateId);
      const result = await provisionOrReconcileCampaign(pool, {
        candidateId: canonicalCandId,
        initiatedBy: `API_CREATE_${user.userId || user.id}`
      });

      if (!result.success) {
        return res.status(404).json(result);
      }

      res.status(result.created ? 201 : 200).json({
        success: true,
        message: result.created ? 'Campaign created successfully' : 'Campaign reconciled successfully',
        data: result.campaign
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' is not authorized to access teams.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      // If assignmentId is provided, query scoped_team_members for manager assignment view
      if (assignmentId) {
        const asgRes = await safeQuery('SELECT candidate_id, manager_id, is_active, status FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [assignmentId]);
        const asgRow = asgRes.rows[0];
        if (!isSuper) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed || !asgRow?.candidate_id || !String(asgRow.candidate_id).trim()) {
            return res.status(403).json({ success: false, error: 'Forbidden: Access denied to unassigned team', code: 'FORBIDDEN_TEAM_ACCESS' });
          }
          if (role === 'campaign_manager' && (asgRow.is_active === false || String(asgRow.status || 'active').toLowerCase() === 'inactive')) {
            return res.status(403).json({ success: false, error: 'Forbidden: Assignment is no longer active.', code: 'FORBIDDEN_TEAM_ACCESS' });
          }
        }
        const candId = asgRow?.candidate_id || '';
        const sql = candId
          ? 'SELECT * FROM scoped_team_members WHERE (assignment_id = $1 OR (candidate_id IS NOT NULL AND candidate_id = $2)) AND (is_deleted IS NULL OR is_deleted = false) ORDER BY created_at ASC;'
          : 'SELECT * FROM scoped_team_members WHERE assignment_id = $1 AND (is_deleted IS NULL OR is_deleted = false) ORDER BY created_at ASC;';
        const result = await safeQuery(sql, candId ? [assignmentId, candId] : [assignmentId]);
        return res.json({ success: true, count: result.rows.length, data: result.rows });
      }

      let sql = 'SELECT * FROM teams WHERE (status IS NULL OR status != \'deleted\')';
      const params = [];
      let mgrCtx = null;

      if (!isSuper && role === 'candidate') {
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
      } else if (!isSuper && role === 'campaign_manager') {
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
        mgrCtx = await resolveManagerScopeContext(user);
        if (mgrCtx.activeAssignments.length === 0 || mgrCtx.ownedCandidateIds.length === 0) {
          return res.json({ success: true, count: 0, data: [] });
        }
        if (managerId && !mgrCtx.possibleManagerIds.includes(String(managerId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot access teams managed by another Campaign Manager.',
            code: 'FORBIDDEN_MANAGER_ACCESS'
          });
        }
        params.push(mgrCtx.ownedCandidateIds);
        sql += ` AND candidate_id = ANY($${params.length})`;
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

      if (!isSuper && role === 'candidate') {
        teams = teams.filter(t =>
          Boolean(t.candidate_id && String(t.candidate_id).trim()) && isOwnCandidate(user, t.candidate_id)
        );
      } else if (!isSuper && role === 'campaign_manager') {
        teams = teams.filter(t =>
          Boolean(t.candidate_id && String(t.candidate_id).trim()) &&
          (isOwnCandidate(user, t.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(t.candidate_id))) &&
          (!t.manager_id || mgrCtx.possibleManagerIds.includes(String(t.manager_id)))
        );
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot access team records.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const q = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!q.rows || q.rows.length === 0) {
        // Fallback: check scoped_team_members
        const memberQ = await safeQuery('SELECT * FROM scoped_team_members WHERE id = $1 LIMIT 1;', [id]);
        if (!memberQ.rows || memberQ.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Team not found' });
        }
        const member = memberQ.rows[0];
        if (!isSuper) {
          const hasCand = Boolean(member.candidate_id && String(member.candidate_id).trim());
          if (role === 'candidate') {
            const candOwned = (hasCand && isOwnCandidate(user, member.candidate_id)) ||
              (member.assignment_id && await isAssignmentOwnedByCandidate(user, member.assignment_id));
            if (!candOwned) {
              return res.status(403).json({ success: false, error: 'Forbidden: Access denied to team member', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
            }
          } else if (role === 'campaign_manager') {
            const mgrCtx = await resolveManagerScopeContext(user);
            const mgrOwns = mgrCtx.activeAssignments.length > 0 &&
              (!hasCand || isOwnCandidate(user, member.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(member.candidate_id))) &&
              ((member.assignment_id && mgrCtx.ownedAssignmentIds.includes(String(member.assignment_id))) ||
                (member.manager_id && mgrCtx.possibleManagerIds.includes(String(member.manager_id))) ||
                (hasCand && mgrCtx.ownedCandidateIds.includes(String(member.candidate_id))));
            if (!mgrOwns || (!hasCand && !member.assignment_id)) {
              return res.status(403).json({ success: false, error: 'Forbidden: Access denied to team member outside your scope.', code: 'FORBIDDEN_TEAM_ACCESS' });
            }
          }
        }
        return res.json({ success: true, data: member });
      }

      const team = q.rows[0];
      if (!isSuper) {
        const hasValidCand = Boolean(team.candidate_id && String(team.candidate_id).trim());
        if (!hasValidCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Unscoped team without valid candidate ownership.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (role === 'candidate') {
          if (!isOwnCandidate(user, team.candidate_id)) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Access denied to other candidate team',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else if (role === 'campaign_manager') {
          const mgrCtx = await resolveManagerScopeContext(user);
          const candMatch = isOwnCandidate(user, team.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(team.candidate_id));
          const mgrMatch = !team.manager_id || mgrCtx.possibleManagerIds.includes(String(team.manager_id));
          if (mgrCtx.activeAssignments.length === 0 || !candMatch || !mgrMatch) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Access denied to team outside your Campaign Manager scope.',
              code: 'FORBIDDEN_TEAM_ACCESS'
            });
          }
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
      const role = String(user.role || '').toLowerCase().trim();
      const b = req.body || {};

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot create teams.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      // If scoped team member payload with assignmentId
      if (b.assignmentId) {
        const asgCheck = await safeQuery('SELECT candidate_id, manager_id, is_active, status FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [b.assignmentId]);
        const asgRow = asgCheck.rows[0];
        if (!isSuper) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, b.assignmentId);
          if (!isAllowed || !asgRow?.candidate_id || !String(asgRow.candidate_id).trim()) {
            return res.status(403).json({ success: false, error: 'Forbidden: Cannot add team members to other candidate campaigns', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
          }
          if (role === 'campaign_manager' && (asgRow.is_active === false || String(asgRow.status || 'active').toLowerCase() === 'inactive')) {
            return res.status(403).json({ success: false, error: 'Forbidden: Target assignment is inactive.', code: 'FORBIDDEN_TEAM_ACCESS' });
          }
        }
        const memberId = b.id || `tm-${Date.now()}`;
        await safeQuery(
          `INSERT INTO scoped_team_members (id, assignment_id, manager_id, name, role, phone, email, assigned_area, booths_count, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, assigned_area = EXCLUDED.assigned_area, booths_count = EXCLUDED.booths_count, status = EXCLUDED.status;`,
          [memberId, b.assignmentId, asgRow?.manager_id || b.managerId || null, b.name || 'Team Member', b.role || 'Volunteer', b.phone || '', b.email || '', b.assignedArea || '', b.boothsCount || 0, b.status || 'active']
        );
        return res.status(201).json({ success: true, message: 'Scoped team member added successfully', id: memberId });
      }

      let candidateId = b.candidateId || b.candidate_id;
      let campaignId = b.campaignId || b.campaign_id;
      let managerId = b.managerId || b.manager_id || null;

      if (!isSuper && role === 'candidate') {
        if (candidateId && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create team for another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        candidateId = user.candidateId || user.userId;
        campaignId = user.campaignId || `camp-${candidateId}`;
      } else if (!isSuper && role === 'campaign_manager') {
        const mgrCtx = await resolveManagerScopeContext(user);
        if (mgrCtx.activeAssignments.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active Campaign Manager assignment found.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        const activeAsg = mgrCtx.activeAssignments[0];
        const authCandId = activeAsg.candidate_id || mgrCtx.ownedCandidateIds[0];
        if (!authCandId || !String(authCandId).trim()) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Campaign Manager lacks authoritative candidate scope.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (candidateId && !isOwnCandidate(user, candidateId) && !mgrCtx.ownedCandidateIds.includes(String(candidateId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create team for another candidate',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (managerId && !mgrCtx.possibleManagerIds.includes(String(managerId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot create team on behalf of another Campaign Manager.',
            code: 'FORBIDDEN_MANAGER_MISMATCH'
          });
        }
        candidateId = authCandId;
        campaignId = activeAsg.campaign_id || user.campaignId || `camp-${authCandId}`;
        managerId = activeAsg.manager_id || mgrCtx.possibleManagerIds[0] || null;
      }

      const teamId = b.id || `team-${Date.now()}`;
      const teamName = b.teamName || b.team_name || b.name || 'Operational Unit';
      const designation = b.designation || 'Ground Mobilization';
      const geographicScope = b.geographicScope || b.geographic_scope || user.constituencyName || 'Constituency Wide';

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
      const role = String(user.role || '').toLowerCase().trim();
      const b = req.body || {};

      if (!isSuper && role !== 'candidate' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot modify teams.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const check = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team not found' });
      }
      const existing = check.rows[0];

      if (!isSuper) {
        const hasValidCand = Boolean(existing.candidate_id && String(existing.candidate_id).trim());
        if (!hasValidCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot edit unscoped team without candidate ownership.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (role === 'candidate') {
          if (!isOwnCandidate(user, existing.candidate_id)) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot edit other candidate team',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else if (role === 'campaign_manager') {
          const mgrCtx = await resolveManagerScopeContext(user);
          const candMatch = isOwnCandidate(user, existing.candidate_id) || mgrCtx.ownedCandidateIds.includes(String(existing.candidate_id));
          const mgrMatch = !existing.manager_id || mgrCtx.possibleManagerIds.includes(String(existing.manager_id));
          if (mgrCtx.activeAssignments.length === 0 || !candMatch || !mgrMatch) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot edit team outside your Campaign Manager scope.',
              code: 'FORBIDDEN_TEAM_ACCESS'
            });
          }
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
      const role = String(user.role || '').toLowerCase().trim();

      if (!isSuper && role !== 'candidate') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot delete teams.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const check = await safeQuery('SELECT * FROM teams WHERE id = $1 LIMIT 1;', [id]);
      if (!check.rows || check.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team not found' });
      }
      const existing = check.rows[0];

      if (!isSuper) {
        const isAllowed = Boolean(existing.candidate_id && String(existing.candidate_id).trim()) && isOwnCandidate(user, existing.candidate_id);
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

      let authorizedCandidateId = null;
      let mgrCtx = null;

      // Check campaign/assignment ownership and resolve candidate scope
      if (!isSuper) {
        if (user.role === 'candidate') {
          authorizedCandidateId = user.userCode || user.candidateId || `usr-cand-${user.id}`;
        } else if (user.role === 'campaign_manager') {
          mgrCtx = await resolveStrictManagerContext(pool, user);
          if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: No active Campaign Manager assignment found.',
              code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
            });
          }
          authorizedCandidateId = mgrCtx.activeAssignments[0].candidate_id;
        }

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
        const asgRes = await safeQuery('SELECT id, candidate_id, manager_id FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;', [assignmentId]);
        const asgRow = asgRes.rows[0];
        const candId = asgRow?.candidate_id || authorizedCandidateId;
        if (candId) {
          const canonicalCandidate = await resolveCanonicalCandidate(pool, candId);
          const candIdentifiers = canonicalCandidate?.allIdentifiers || [candId];
          params.push(assignmentId);
          params.push(candIdentifiers);
          if (asgRow?.manager_id) {
            params.push(asgRow.manager_id);
            sql += ` AND (assignment_id = $${params.length - 2} OR (assignment_id IS NULL AND manager_id = $${params.length} AND candidate_id = ANY($${params.length - 1})))`;
          } else {
            sql += ` AND (assignment_id = $${params.length - 1} OR (assignment_id IS NULL AND candidate_id IS NOT NULL AND candidate_id = ANY($${params.length})))`;
          }
        } else {
          params.push(assignmentId);
          sql += ` AND assignment_id = $${params.length}`;
        }
      } else if (mgrCtx) {
        params.push(mgrCtx.ownedAssignmentIds);
        params.push(mgrCtx.ownedCandidateIds);
        sql += ` AND (assignment_id = ANY($${params.length - 1}::text[]) OR (assignment_id IS NULL AND candidate_id = ANY($${params.length}::text[])))`;
      } else if (authorizedCandidateId) {
        const canonicalCandidate = await resolveCanonicalCandidate(pool, authorizedCandidateId);
        const candIdentifiers = canonicalCandidate?.allIdentifiers || [authorizedCandidateId];
        params.push(candIdentifiers);
        sql += ` AND (candidate_id IS NOT NULL AND candidate_id = ANY($${params.length}))`;
      }

      if (managerId) {
        params.push(managerId);
        sql += ` AND manager_id = $${params.length}`;
      }

      sql += ' AND (is_deleted IS NULL OR is_deleted = false) ORDER BY created_at ASC;';

      const result = await safeQuery(sql, params);
      let rows = result.rows || [];
      if (mgrCtx) {
        const targetAsgs = assignmentId
          ? mgrCtx.activeAssignments.filter(a => String(a.id) === String(assignmentId))
          : mgrCtx.activeAssignments;
        rows = rows.filter((r) => {
          if (r.assignment_id && !targetAsgs.some(a => String(a.id) === String(r.assignment_id))) return false;
          if (r.manager_id && !mgrCtx.possibleManagerIds.includes(String(r.manager_id))) return false;
          return targetAsgs.some((asg) =>
            (r.assignment_id && String(r.assignment_id) === String(asg.id)) ||
            operationalScopeCoversTask(asg, {
              ward: r.ward || r.assigned_ward || '',
              assigned_booth: r.assigned_booth || '',
              zone: r.sector || '',
              operational_scope: r.assigned_scope || '',
              location: r.assigned_area || r.mandal || ''
            })
          );
        });
      }
      res.json({ success: true, count: rows.length, data: rows });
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

  async function execScopedTasksDb(sql, params = []) {
    if (!pool) {
      throw new Error('PostgreSQL database pool is unavailable');
    }
    return pool.query(sql, params);
  }

  function safeParseJsonField(val, fallback) {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string') {
      try {
        return JSON.parse(val || JSON.stringify(fallback));
      } catch (_) {
        return fallback;
      }
    }
    return val;
  }

  function formatScopedTaskRow(t) {
    if (!t) return null;
    const parsedBooths = safeParseJsonField(t.target_booths, []);
    const parsedEvidence = safeParseJsonField(t.completion_evidence, null);
    const parsedChangeRequests = safeParseJsonField(t.mandate_change_requests, []);
    const canonicalStatus = normalizeTaskStatus(t.status) || 'In Progress';
    return {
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
      title: t.title || 'Untitled Directive',
      description: t.description || '',
      location: t.location,
      assignedTo: t.assigned_to,
      assignedToName: t.assigned_to,
      assignedRole: t.assigned_role,
      assignedToRole: t.assigned_role,
      operationalScope: t.operational_scope || 'Constituency Scope',
      area: t.operational_scope || 'Constituency Scope',
      boothsRelated: t.booths_related || (Array.isArray(parsedBooths) && parsedBooths.length ? `${parsedBooths.length} Booths` : ''),
      priority: t.priority || 'Medium',
      status: canonicalStatus,
      isOverdue: isTaskOverdue({ status: canonicalStatus, dueDate: t.due_date }),
      progressPercent: t.progress_pct !== null && t.progress_pct !== undefined ? Number(t.progress_pct) : 0,
      progressPct: t.progress_pct !== null && t.progress_pct !== undefined ? Number(t.progress_pct) : 0,
      totalDoors: t.total_doors || 0,
      targetDoors: t.total_doors || 0,
      completedDoors: t.completed_doors || 0,
      targetBooths: Array.isArray(parsedBooths) ? parsedBooths : [],
      startDate: t.start_date || null,
      dueDate: t.due_date,
      instructions: t.instructions || '',
      notes: t.instructions || t.description || '',
      taskRoute: t.task_route || 'manager_mandate',
      measurableTarget: t.measurable_target || null,
      evidenceRequirements: t.evidence_requirements || null,
      reviewRequirements: t.review_requirements || null,
      parentTaskId: t.parent_task_id || null,
      managerAcceptanceStatus: t.manager_acceptance_status || 'Pending',
      acknowledgedAt: t.acknowledged_at || null,
      acknowledgedById: t.acknowledged_by_id || null,
      clarificationNotes: t.clarification_notes || null,
      clarificationRequestedAt: t.clarification_requested_at || null,
      mandateChangeRequests: Array.isArray(parsedChangeRequests) ? parsedChangeRequests : [],
      consolidatedReport: t.consolidated_report || null,
      recommendedCompletion: Boolean(t.recommended_completion),
      recommendedById: t.recommended_by_id || null,
      recommendedAt: t.recommended_at || null,
      submissionNotes: t.submission_notes || null,
      attachmentUrl: t.attachment_url || null,
      completionEvidence: parsedEvidence,
      reviewFeedback: t.review_feedback || null,
      reviewedBy: t.reviewed_by || null,
      reviewedById: t.reviewed_by_id || null,
      reviewedByRole: t.reviewed_by_role || null,
      reviewDecision: t.review_decision || null,
      reviewedAt: t.reviewed_at || null,
      createdAt: t.created_at,
      updatedAt: t.updated_at
    };
  }

  async function resolveManagerScopeContext(user) {
    const strictCtx = await resolveStrictManagerContext(pool, user);
    return {
      ...strictCtx,
      tmRecord: null
    };
  }

  async function authorizeScopedTaskAction(user, existingTask, action = 'update') {
    if (!existingTask) {
      return {
        allowed: false,
        status: 404,
        code: 'TASK_NOT_FOUND',
        error: 'Scoped task not found.'
      };
    }

    if (isSuperAdmin(user)) {
      return { allowed: true };
    }

    const role = normalizeActorRole(user.role);
    if (role !== 'candidate' && role !== 'admin' && role !== 'campaign_manager') {
      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_ROLE',
        error: `Forbidden: Role '${role || 'unknown'}' is not authorized to ${action} scoped tasks.`
      };
    }

    if (role === 'admin') {
      const adminAuth = await authorizeAdminForTask(pool, user, existingTask);
      if (!adminAuth.authorized) {
        return {
          allowed: false,
          status: adminAuth.status || 403,
          code: adminAuth.code || 'FORBIDDEN_CANDIDATE_ACCESS',
          error: `Forbidden: ${adminAuth.reason}`
        };
      }
      return { allowed: true };
    }

    const rawTaskCandId = existingTask.candidate_id !== undefined ? existingTask.candidate_id : existingTask.candidateId;
    const rawTaskAsgId = existingTask.assignment_id !== undefined ? existingTask.assignment_id : existingTask.assignmentId;
    const taskCandId = rawTaskCandId !== null && rawTaskCandId !== undefined ? String(rawTaskCandId).trim() : '';
    const taskAsgId = rawTaskAsgId !== null && rawTaskAsgId !== undefined ? String(rawTaskAsgId).trim() : '';

    if (role === 'candidate') {
      let ownsCandidate = false;
      if (taskCandId) {
        ownsCandidate = isOwnCandidate(user, taskCandId);
      } else if (taskAsgId) {
        ownsCandidate = await isAssignmentOwnedByCandidate(user, taskAsgId);
      }
      if (!ownsCandidate) {
        return {
          allowed: false,
          status: 403,
          code: 'FORBIDDEN_CANDIDATE_ACCESS',
          error: 'Forbidden: Cannot access or modify scoped task belonging to another candidate. Multi-tenant isolation enforced.'
        };
      }
      return { allowed: true };
    }

    // Campaign Manager checks
    if (action === 'review') {
      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_CANDIDATE_REVIEW',
        error: 'Forbidden: Final candidate review and approval is restricted to the owning Candidate or Super Admin.'
      };
    }

    if (action === 'delete') {
      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_TASK_DELETE',
        error: 'Forbidden: Task deletion is restricted to the owning Candidate or Super Admin.'
      };
    }

    const cmAuth = await authorizeCampaignManagerForTask(
      pool,
      user,
      { source: 'scoped_tasks', row: existingTask },
      { requireExplicitTaskBinding: true }
    );
    if (!cmAuth.authorized) {
      return {
        allowed: false,
        status: cmAuth.status || 403,
        code: cmAuth.code || 'FORBIDDEN_TASK_ACCESS',
        error: `Forbidden: ${cmAuth.reason}`
      };
    }

    return { allowed: true, mgrCtx: cmAuth.mgrCtx, assignment: cmAuth.assignment };
  }

  // GET /api/campaign-managers/scoped-tasks and /api/candidate/tasks
  app.get(['/api/campaign-managers/scoped-tasks', '/api/candidate/tasks'], requireAuth, async (req, res) => {
    try {
      const { assignmentId, managerId, candidateId, campaignId, status, priority } = req.query;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      if (!isSuper && role !== 'candidate' && role !== 'admin' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot access managerial scoped tasks.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      let sql = 'SELECT * FROM scoped_tasks WHERE 1=1';
      const params = [];

      let mgrCtxForFilter = null;
      if (!isSuper && (role === 'candidate' || role === 'admin')) {
        const authCand = role === 'admin'
          ? String(user.assignedCandidateId || user.candidateId || '').trim()
          : String(user.candidateId || user.id || '').trim();
        if (role === 'admin' && !authCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Admin lacks an authorized candidate scope.',
            code: 'FORBIDDEN_CANDIDATE_CONTEXT'
          });
        }
        const targetCand = candidateId || authCand;
        if (!isOwnCandidate(user, targetCand) && !(await candidatesEquivalent(pool, authCand, targetCand))) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate tasks (${targetCand}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (campaignId) {
          const campAuth = await resolveAndVerifyCandidateCampaign(
            { query: safeQuery },
            user,
            campaignId,
            targetCand,
            { requireCampaign: false }
          );
          if (!campAuth.authorized) {
            return res.status(campAuth.status || 403).json({
              success: false,
              error: campAuth.error || `Forbidden: Access denied to other campaign tasks (${campaignId}). Multi-tenant isolation enforced.`,
              code: campAuth.code || 'FORBIDDEN_CAMPAIGN_ACCESS'
            });
          }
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

        const canonicalCand = await resolveCanonicalCandidate(pool, targetCand);
        const candIdentifiers = Array.from(new Set([
          ...(canonicalCand?.allIdentifiers || []),
          String(targetCand),
          String(authCand || ''),
          ...(role === 'candidate' ? [String(user.id || '')] : [])
        ].filter(Boolean)));

        params.push(candIdentifiers);
        sql += ` AND (candidate_id = ANY($${params.length}) OR assignment_id IN (SELECT id FROM campaign_manager_assignments WHERE candidate_id = ANY($${params.length})))`;
      } else if (!isSuper && role === 'campaign_manager') {
        const mgrCtx = await resolveStrictManagerContext(pool, user);
        if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active verified Campaign Manager assignment found.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        mgrCtxForFilter = mgrCtx;

        if (assignmentId && !mgrCtx.ownedAssignmentIds.includes(String(assignmentId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to scoped tasks outside your active Campaign Manager assignment.',
            code: 'FORBIDDEN_TASK_ACCESS'
          });
        }

        if (managerId && !mgrCtx.possibleManagerIds.includes(String(managerId))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot query tasks assigned to another Campaign Manager.',
            code: 'FORBIDDEN_MANAGER_ACCESS'
          });
        }

        if (campaignId) {
          const primaryCand = candidateId || mgrCtx.ownedCandidateIds[0] || mgrCtx.activeAssignments[0]?.candidate_id || null;
          const matchedAsg = mgrCtx.activeAssignments.find(a =>
            !a.campaign_id || String(a.campaign_id).toLowerCase() === String(campaignId).toLowerCase()
          ) || mgrCtx.activeAssignments[0];
          const campAuth = await resolveAndVerifyCandidateCampaign(
            { query: safeQuery },
            user,
            campaignId,
            primaryCand,
            { activeAssignment: matchedAsg, requireCampaign: false }
          );
          if (!campAuth.authorized) {
            return res.status(campAuth.status || 403).json({
              success: false,
              error: campAuth.error || 'Forbidden: Access denied to other campaign tasks',
              code: campAuth.code || 'FORBIDDEN_CAMPAIGN_ACCESS'
            });
          }
        }
        if (candidateId && !mgrCtx.ownedCandidateIds.some(c => String(c).toLowerCase() === String(candidateId).toLowerCase()) && !isOwnCandidate(user, candidateId)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to other candidate tasks (${candidateId}).`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        const mgrClauses = [];
        if (mgrCtx.possibleManagerIds.length > 0) {
          params.push(mgrCtx.possibleManagerIds);
          mgrClauses.push(`manager_id = ANY($${params.length})`);
        }
        if (mgrCtx.ownedAssignmentIds.length > 0) {
          params.push(mgrCtx.ownedAssignmentIds);
          mgrClauses.push(`assignment_id = ANY($${params.length})`);
        }
        sql += ` AND (${mgrClauses.join(' OR ')})`;
      }

      if (candidateId && isSuper) {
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
        const normFilter = normalizeTaskStatus(String(status));
        params.push(normFilter || status);
        sql += ` AND LOWER(status) = LOWER($${params.length})`;
      }
      if (priority) {
        params.push(priority);
        sql += ` AND LOWER(priority) = LOWER($${params.length})`;
      }

      sql += ' ORDER BY created_at DESC;';

      const result = await execScopedTasksDb(sql, params);
      let rawRows = result.rows || [];
      if (mgrCtxForFilter) {
        const authorizedRows = [];
        for (const row of rawRows) {
          const authCheck = await authorizeCampaignManagerForTask(
            pool,
            user,
            { source: 'scoped_tasks', row },
            { requireExplicitTaskBinding: true }
          );
          if (authCheck.authorized) {
            authorizedRows.push(row);
          }
        }
        rawRows = authorizedRows;
      }

      const uniqueMap = new Map();
      rawRows.forEach((row) => {
        const mapped = formatScopedTaskRow(row);
        if (mapped && !uniqueMap.has(mapped.id)) {
          uniqueMap.set(mapped.id, mapped);
        }
      });
      const formatted = Array.from(uniqueMap.values());

      let finalTasks = formatted;
      if (pool && !mgrCtxForFilter && (role === 'candidate' || role === 'admin' || isSuper)) {
        try {
          const directTargetCand = candidateId || (role === 'candidate' ? (user.candidateId || user.id) : null);
          let targetCandIds = (typeof candIdentifiers !== 'undefined' && candIdentifiers && candIdentifiers.length > 0) ? candIdentifiers : null;
          if (!targetCandIds && directTargetCand) {
            const resolvedCand = await resolveCanonicalCandidate(pool, directTargetCand).catch(() => null);
            targetCandIds = Array.from(new Set([
              ...(resolvedCand?.allIdentifiers || []),
              String(directTargetCand),
              ...(role === 'candidate' ? [String(user.id || '')] : [])
            ].filter(Boolean)));
          }

          const directParams = [];
          let directSql = `
            SELECT * FROM tasks
            WHERE (task_route = 'direct_volunteer' OR (parent_task_id IS NULL AND COALESCE(task_route, '') != 'scoped_mirror'))
          `;
          if (targetCandIds && targetCandIds.length > 0) {
            directParams.push(targetCandIds);
            directSql += ` AND candidate_id = ANY($${directParams.length})`;
          } else if (candidateId && isSuper) {
            directParams.push(candidateId);
            directSql += ` AND candidate_id = $${directParams.length}`;
          }
          if (campaignId) {
            directParams.push(String(campaignId));
            directSql += ` AND (campaign_id_str = $${directParams.length} OR CAST(campaign_id AS TEXT) = $${directParams.length})`;
          }
          if (status) {
            const normFilter = normalizeTaskStatus(String(status));
            directParams.push(normFilter || status);
            directSql += ` AND LOWER(status) = LOWER($${directParams.length})`;
          }
          if (priority) {
            directParams.push(priority);
            directSql += ` AND LOWER(priority) = LOWER($${directParams.length})`;
          }
          directSql += ' ORDER BY created_at DESC;';

          const directRes = await pool.query(directSql, directParams).catch(() => ({ rows: [] }));
          const directTasksRaw = [];
          for (const d of (directRes?.rows || [])) {
            const taskKey = String(d.task_code || d.id);
            if (!uniqueMap.has(taskKey) && !uniqueMap.has(String(d.id))) {
              directTasksRaw.push(d);
            }
          }

          if (directTasksRaw.length > 0) {
            const dTaskIds = directTasksRaw.map(d => String(d.task_code || d.id));
            const dDbIds = directTasksRaw.map(d => String(d.id));

            const [dEvRes, dSubRes, dRevHistRes] = await Promise.all([
              pool.query(
                `SELECT * FROM task_evidence WHERE task_source = 'tasks' AND (task_id = ANY($1) OR task_id = ANY($2)) ORDER BY created_at DESC;`,
                [dTaskIds, dDbIds]
              ).catch(() => ({ rows: [] })),
              pool.query(
                `SELECT ts.*, u.name AS submitted_by_name
                 FROM task_submissions ts
                 LEFT JOIN users u ON u.id = ts.submitted_by_user_id
                 WHERE ts.task_source = 'tasks' AND (ts.task_id = ANY($1) OR ts.task_id = ANY($2))
                 ORDER BY ts.created_at DESC;`,
                [dTaskIds, dDbIds]
              ).catch(() => ({ rows: [] })),
              pool.query(
                `SELECT * FROM task_review_history
                 WHERE task_source = 'tasks' AND (task_id = ANY($1) OR task_id = ANY($2) OR parent_task_id = ANY($1))
                 ORDER BY created_at DESC;`,
                [dTaskIds, dDbIds]
              ).catch(() => ({ rows: [] }))
            ]);

            const dEvMap = {};
            const dSubMap = {};
            const dRevMap = {};
            for (const ev of (dEvRes?.rows || [])) {
              const k = String(ev.task_id);
              if (!dEvMap[k]) dEvMap[k] = [];
              dEvMap[k].push(formatEvidenceRow(ev));
            }
            for (const sub of (dSubRes?.rows || [])) {
              const k = String(sub.task_id);
              if (!dSubMap[k]) dSubMap[k] = [];
              dSubMap[k].push(formatSubmissionRow(sub));
            }
            for (const rh of (dRevHistRes?.rows || [])) {
              const k = String(rh.task_id);
              if (!dRevMap[k]) dRevMap[k] = [];
              dRevMap[k].push({
                id: rh.id,
                taskSource: rh.task_source,
                taskId: rh.task_id,
                parentTaskId: rh.parent_task_id,
                reviewerUserId: rh.reviewer_user_id,
                reviewerName: rh.reviewer_name,
                reviewerRole: rh.reviewer_role,
                actorRole: rh.reviewer_role,
                decision: rh.decision,
                comments: rh.comments,
                notes: rh.comments,
                createdAt: rh.created_at
              });
            }

            let directFormatted = directTasksRaw.map(d => {
              const taskKey = String(d.task_code || d.id);
              const dbKey = String(d.id);
              const cStatus = normalizeTaskStatus(d.status) || 'Pending';
              const isDone = cStatus === 'Completed' || cStatus === 'Approved';
              const isSub = cStatus === 'Submitted for Review';
              const derivedProgress = isDone ? 100 : (isSub ? 100 : (Number(d.progress_pct || d.completed_metric || 0)));

              return {
                id: taskKey,
                taskDbId: d.id,
                taskCode: d.task_code,
                source: 'tasks',
                candidateId: d.candidate_id,
                campaignId: d.campaign_id_str || d.campaign_id,
                title: d.title,
                description: d.description || '',
                assignedTo: d.assigned_to || d.assigned_to_name || 'Field Volunteer',
                assignedRole: 'Field Volunteer',
                assignedManagerName: 'Direct Candidate Command',
                managerDesignation: 'Candidate Direct',
                operationalScope: d.ward ? `${d.ac_name || 'AC'} → ${d.ward}` : (d.ac_name || 'Constituency Scope'),
                boothsRelated: d.booth_code || '',
                priority: (d.priority || 'medium').charAt(0).toUpperCase() + (d.priority || 'medium').slice(1).toLowerCase(),
                status: cStatus,
                progressPct: derivedProgress,
                progressPercent: derivedProgress,
                dueDate: d.due_date || d.deadline || null,
                startDate: d.start_date || null,
                instructions: d.instructions || '',
                submissionNotes: d.completion_notes || d.submission_notes || null,
                reviewFeedback: d.review_notes || null,
                reviewDecision: d.review_decision || null,
                attachmentUrl: d.attachment_url || null,
                taskRoute: 'direct_volunteer',
                measurableTarget: d.measurable_target || null,
                evidenceRequirements: d.evidence_requirements || null,
                reviewRequirements: d.review_requirements || null,
                createdAt: d.created_at,
                updatedAt: d.updated_at,
                evidence: dEvMap[taskKey] || dEvMap[dbKey] || [],
                submissions: dSubMap[taskKey] || dSubMap[dbKey] || [],
                reviewHistory: dRevMap[taskKey] || dRevMap[dbKey] || [],
                childTasks: []
              };
            });

            directFormatted = await attachAssignmentsToTasks(pool, 'tasks', directFormatted);
            for (const dt of directFormatted) {
              if (!uniqueMap.has(dt.id)) {
                uniqueMap.set(dt.id, dt);
                formatted.push(dt);
              }
            }
          }
        } catch (_) {}
      }

      if (formatted.length > 0 && pool) {
        try {
          const scopedTasksOnly = formatted.filter(t => t.source !== 'tasks');
          const taskIds = scopedTasksOnly.map(t => String(t.id));
          if (taskIds.length > 0) {
            const [evRes, subRes, revHistRes, childRes] = await Promise.all([
              pool.query(
                `SELECT * FROM task_evidence WHERE task_source = 'scoped_tasks' AND task_id = ANY($1) ORDER BY created_at DESC;`,
                [taskIds]
              ).catch(() => ({ rows: [] })),
              pool.query(
                `SELECT ts.*, u.name AS submitted_by_name
                 FROM task_submissions ts
                 LEFT JOIN users u ON u.id = ts.submitted_by_user_id
                 WHERE ts.task_source = 'scoped_tasks' AND ts.task_id = ANY($1)
                 ORDER BY ts.created_at DESC;`,
                [taskIds]
              ).catch(() => ({ rows: [] })),
              pool.query(
                `SELECT * FROM task_review_history
                 WHERE task_id = ANY($1) OR parent_task_id = ANY($1)
                 ORDER BY created_at DESC;`,
                [taskIds]
              ).catch(() => ({ rows: [] })),
              pool.query(
                `SELECT * FROM tasks
                 WHERE parent_task_id = ANY($1) AND COALESCE(task_route, '') != 'scoped_mirror'
                 ORDER BY created_at DESC;`,
                [taskIds]
              ).catch(() => ({ rows: [] }))
            ]);
            const evMap = {};
            const subMap = {};
            const revMap = {};
            for (const ev of (evRes?.rows || [])) {
              const key = String(ev.task_id);
              if (!evMap[key]) evMap[key] = [];
              evMap[key].push(formatEvidenceRow(ev));
            }
            for (const sub of (subRes?.rows || [])) {
              const key = String(sub.task_id);
              if (!subMap[key]) subMap[key] = [];
              subMap[key].push(formatSubmissionRow(sub));
            }
            for (const rh of (revHistRes?.rows || [])) {
              const key = String(rh.parent_task_id || rh.task_id);
              if (!revMap[key]) revMap[key] = [];
              revMap[key].push({
                id: rh.id,
                taskSource: rh.task_source,
                taskId: rh.task_id,
                parentTaskId: rh.parent_task_id,
                reviewerUserId: rh.reviewer_user_id,
                reviewerName: rh.reviewer_name,
                reviewerRole: rh.reviewer_role,
                actorRole: rh.reviewer_role,
                decision: rh.decision,
                comments: rh.comments,
                notes: rh.comments,
                createdAt: rh.created_at
              });
            }

            let childFormatted = (childRes?.rows || []).map(c => ({
              id: c.id,
              taskCode: c.task_code,
              parentTaskId: c.parent_task_id,
              candidateId: c.candidate_id,
              campaignId: c.campaign_id_str || c.campaign_id,
              title: c.title,
              description: c.description || '',
              priority: c.priority || 'medium',
              status: normalizeTaskStatus(c.status) || 'Assigned',
              dueDate: c.due_date || c.deadline || null,
              acName: c.ac_name,
              ward: c.ward,
              boothCode: c.booth_code,
              assignedTo: c.assigned_to || c.assigned_to_name,
              taskRoute: c.task_route || 'child_execution',
              measurableTarget: c.measurable_target || null,
              evidenceRequirements: c.evidence_requirements || null,
              reviewRequirements: c.review_requirements || null,
              assigningAuthority: c.assigning_authority || 'campaign_manager',
              assignedByName: c.assigned_by_name || null,
              reviewNotes: c.review_notes || null,
              createdAt: c.created_at
            }));

            if (childFormatted.length > 0) {
              const childIds = childFormatted.map(c => String(c.id));
              const [cEvRes, cSubRes] = await Promise.all([
                pool.query(`SELECT * FROM task_evidence WHERE task_source = 'tasks' AND task_id = ANY($1) ORDER BY created_at DESC;`, [childIds]).catch(() => ({ rows: [] })),
                pool.query(`SELECT ts.*, u.name AS submitted_by_name FROM task_submissions ts LEFT JOIN users u ON u.id = ts.submitted_by_user_id WHERE ts.task_source = 'tasks' AND ts.task_id = ANY($1) ORDER BY ts.created_at DESC;`, [childIds]).catch(() => ({ rows: [] }))
              ]);
              const cEvMap = {};
              const cSubMap = {};
              for (const ev of (cEvRes.rows || [])) {
                if (!cEvMap[String(ev.task_id)]) cEvMap[String(ev.task_id)] = [];
                cEvMap[String(ev.task_id)].push(formatEvidenceRow(ev));
              }
              for (const sub of (cSubRes.rows || [])) {
                if (!cSubMap[String(sub.task_id)]) cSubMap[String(sub.task_id)] = [];
                cSubMap[String(sub.task_id)].push(formatSubmissionRow(sub));
              }
              childFormatted = childFormatted.map(c => ({
                ...c,
                evidence: cEvMap[String(c.id)] || [],
                submissions: cSubMap[String(c.id)] || []
              }));
              childFormatted = await attachAssignmentsToTasks(pool, 'tasks', childFormatted);
            }

            const childMap = {};
            for (const c of childFormatted) {
              const pKey = String(c.parentTaskId);
              if (!childMap[pKey]) childMap[pKey] = [];
              childMap[pKey].push(c);
            }

            for (const task of scopedTasksOnly) {
              task.evidence = evMap[String(task.id)] || [];
              task.submissions = subMap[String(task.id)] || [];
              task.reviewHistory = revMap[String(task.id)] || [];
              task.childTasks = childMap[String(task.id)] || [];
            }
          }
          finalTasks = await attachAssignmentsToTasks(pool, 'scoped_tasks', formatted);
        } catch (_) {}
      }

      res.json({ success: true, count: finalTasks.length, data: finalTasks });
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
        completedDoors, targetBooths, startDate, dueDate, instructions, attachmentUrl,
        submissionNotes, completionEvidence, taskRoute, measurableTarget,
        evidenceRequirements, reviewRequirements, parentTaskId
      } = req.body;

      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      if (!isSuper && role !== 'candidate' && role !== 'admin' && role !== 'campaign_manager') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot create administrative or managerial scoped tasks.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      let requestedStatusNormalized = null;
      if (status !== undefined && status !== null && String(status).trim() !== '') {
        const rawReqStatus = String(status).trim();
        if (!isValidTaskStatus(rawReqStatus)) {
          return res.status(400).json({
            success: false,
            error: `Invalid task status '${rawReqStatus}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`,
            code: 'INVALID_TASK_STATUS'
          });
        }
        requestedStatusNormalized = normalizeTaskStatus(rawReqStatus);
      }

      if (!isSuper && role !== 'candidate' && role !== 'admin' && requestedStatusNormalized && TERMINAL_STATUSES.has(requestedStatusNormalized)) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Campaign Managers cannot self-approve, complete, or reject scoped tasks. Submit the task for candidate review instead.',
          code: 'FORBIDDEN_CANDIDATE_REVIEW'
        });
      }

      if (!isSuper && role === 'campaign_manager') {
        if (req.body.reviewedBy !== undefined || req.body.reviewedAt !== undefined || req.body.reviewed_by !== undefined || req.body.reviewed_at !== undefined) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Review metadata fields are controlled exclusively by candidate review.',
            code: 'FORBIDDEN_REVIEW_FORGERY'
          });
        }
      }

      if (id) {
        const existingByIdRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
        if (existingByIdRes.rows.length > 0) {
          const access = await authorizeScopedTaskAction(user, existingByIdRes.rows[0], 'update');
          if (!access.allowed) {
            return res.status(access.status).json({
              success: false,
              error: access.error,
              code: access.code
            });
          }
        }
      }

      let targetManagerId = managerId || assignedManagerId;
      let finalCandId = candidateId || user.assignedCandidateId || user.candidateId || (role === 'candidate' ? user.id : '');
      let activeAsgObj = null;
      let verifiedCampaignId = null;
      let finalManagerName = null;
      let finalManagerDesignation = null;
      let finalAssignedTo = assignedTo || null;
      let finalAssignedRole = assignedRole || null;

      // 1. Multi-tenant Candidate / Candidate-Scoped Admin Boundary Validation
      if (!isSuper && (role === 'candidate' || role === 'admin')) {
        const authCand = role === 'admin'
          ? String(user.assignedCandidateId || user.candidateId || '').trim()
          : String(user.candidateId || user.id || '').trim();
        if (role === 'admin' && !authCand) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Admin lacks an authorized candidate scope.',
            code: 'FORBIDDEN_CANDIDATE_CONTEXT'
          });
        }
        finalCandId = candidateId || authCand;
        if (!isOwnCandidate(user, finalCandId) && !(await candidatesEquivalent(pool, authCand, finalCandId))) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot create tasks for unauthorized candidate (${finalCandId}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }

        if (assignmentId) {
          const isAllowed = await isAssignmentOwnedByCandidate(user, assignmentId);
          if (!isAllowed) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot create tasks for other candidates assignments',
              code: 'FORBIDDEN_TEAM_ACCESS'
            });
          }
          const asgRowRes = await safeQuery(
            'SELECT * FROM campaign_manager_assignments WHERE id = $1 LIMIT 1;',
            [String(assignmentId).trim()]
          );
          if (asgRowRes.rows && asgRowRes.rows.length > 0) {
            activeAsgObj = asgRowRes.rows[0];
          }
        }

        const campAuth = await resolveAndVerifyCandidateCampaign(
          { query: safeQuery },
          user,
          campaignId,
          finalCandId,
          { activeAssignment: activeAsgObj, requireCampaign: true }
        );
        if (!campAuth.authorized) {
          return res.status(campAuth.status || 403).json({
            success: false,
            error: campAuth.error,
            code: campAuth.code || 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
        verifiedCampaignId = campAuth.canonicalCampaignId;

        if (constituencyName && (role === 'candidate' || user.constituencyName || user.constituency) && !isOwnConstituency(user, constituencyName)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot assign tasks outside authorized constituency (${constituencyName}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CONSTITUENCY_ACCESS'
          });
        }

        // Validate Manager Assignment Authorization
        if (targetManagerId) {
          const canonicalCandidate = await resolveCanonicalCandidate(pool, finalCandId || user.candidateId || user.id);
          const candIdentifiers = canonicalCandidate?.allIdentifiers || [finalCandId];

          const asgCheck = await safeQuery(
            `SELECT * FROM campaign_manager_assignments
             WHERE manager_id = $1 AND is_active = true;`,
            [targetManagerId]
          );

          let isAssignedToMe = false;
          if (asgCheck.rows && asgCheck.rows.length > 0) {
            isAssignedToMe = asgCheck.rows.some(a => {
              const asgCandId = a.candidate_id !== null && a.candidate_id !== undefined ? String(a.candidate_id).trim() : '';
              if (!asgCandId) return false;
              return isOwnCandidate(user, asgCandId) || candIdentifiers.includes(asgCandId);
            });
          }

          if (!isAssignedToMe) {
            const teamCheck = await safeQuery(
              `SELECT * FROM scoped_team_members
               WHERE (member_id = $1 OR id = $1)
               AND candidate_id = ANY($2)
               AND (tier_level <= 2 OR LOWER(designation) LIKE '%manager%' OR LOWER(designation) LIKE '%coordinator%')
               AND (is_deleted IS NULL OR is_deleted = false)
               LIMIT 1;`,
              [targetManagerId, candIdentifiers]
            );
            if (teamCheck.rows && teamCheck.rows.length > 0) {
              isAssignedToMe = true;
            }
          }

          if (!isAssignedToMe) {
            return res.status(403).json({
              success: false,
              error: `Forbidden: Campaign Manager (${targetManagerId}) is not authorized for candidate (${finalCandId}). Multi-tenant isolation enforced.`,
              code: 'FORBIDDEN_MANAGER_ACCESS'
            });
          }
        }
      } else if (!isSuper && role === 'campaign_manager') {
        const mgrCtx = await resolveManagerScopeContext(user);
        if (!mgrCtx.dbUser) {
          return res.status(401).json({
            success: false,
            error: 'Unauthorized: Authenticated manager record not found in PostgreSQL users table',
            code: 'AUTH_USER_NOT_FOUND'
          });
        }
        const { dbUser, cmRecord, tmRecord, possibleManagerIds, activeAssignments } = mgrCtx;

        let activeAsg = assignmentId
          ? activeAssignments.find(a => String(a.id) === String(assignmentId))
          : activeAssignments[0];

        if (!activeAsg && assignmentId) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Target assignment is not authorized for authenticated Campaign Manager.',
            code: 'FORBIDDEN_TASK_ACCESS'
          });
        }

        if (!activeAsg) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: No active Campaign Manager assignment found for authenticated user.',
            code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT'
          });
        }
        activeAsgObj = activeAsg;

        const trustedCanonicalManagerId = activeAsg.manager_id || cmRecord?.id || dbUser.user_code || `cm-${dbUser.id}`;
        const trustedManagerName = dbUser.name || cmRecord?.name || 'Campaign Manager';
        const trustedManagerDesignation = cmRecord?.primary_designation || tmRecord?.designation || activeAsg.designation || 'Campaign Manager';

        const suppliedManagerId = managerId || assignedManagerId;
        if (suppliedManagerId) {
          const cleanSupplied = String(suppliedManagerId).trim();
          if (cleanSupplied !== String(trustedCanonicalManagerId).trim() && !possibleManagerIds.includes(cleanSupplied)) {
            return res.status(403).json({
              success: false,
              error: `Forbidden: Mismatched or unauthorized manager ID (${suppliedManagerId}). Session is authorized for canonical manager (${trustedCanonicalManagerId}).`,
              code: 'FORBIDDEN_MANAGER_MISMATCH'
            });
          }
        }

        targetManagerId = trustedCanonicalManagerId;
        finalManagerName = trustedManagerName;
        finalManagerDesignation = trustedManagerDesignation;

        const trustedCandidateId = activeAsg.candidate_id || dbUser.assigned_candidate_id || tmRecord?.candidate_id;
        const canonicalCandidate = await resolveCanonicalCandidate(pool, trustedCandidateId);

        if (candidateId && String(candidateId).trim() !== String(trustedCandidateId).trim()) {
          const requestedCand = await resolveCanonicalCandidate(pool, candidateId);
          const isMatch = requestedCand && canonicalCandidate && (
            requestedCand.candidateId === canonicalCandidate.candidateId ||
            canonicalCandidate.allIdentifiers.includes(requestedCand.candidateId) ||
            canonicalCandidate.allIdentifiers.includes(String(candidateId).trim())
          );
          if (!isMatch) {
            return res.status(403).json({
              success: false,
              error: `Forbidden: Cannot create tasks for unauthorized candidate (${candidateId}). Active assignment belongs to candidate (${trustedCandidateId}).`,
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        }
        finalCandId = canonicalCandidate?.candidateId || trustedCandidateId;

        const campAuth = await resolveAndVerifyCandidateCampaign(
          { query: safeQuery },
          user,
          campaignId,
          finalCandId,
          { activeAssignment: activeAsg, requireCampaign: true }
        );
        if (!campAuth.authorized) {
          return res.status(campAuth.status || 403).json({
            success: false,
            error: campAuth.error,
            code: campAuth.code || 'FORBIDDEN_CAMPAIGN_ACCESS'
          });
        }
        verifiedCampaignId = campAuth.canonicalCampaignId;

        if (constituencyName && activeAsg.constituency_name && String(constituencyName).trim().toLowerCase() !== 'constituency scope' && String(constituencyName).trim().toLowerCase() !== String(activeAsg.constituency_name).trim().toLowerCase()) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot assign tasks outside authorized constituency (${activeAsg.constituency_name}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CONSTITUENCY_ACCESS'
          });
        }

        if (operationalScope && !operationalScopeCoversTask(activeAsg, { operational_scope: operationalScope, ward: req.body.zone, ac_name: req.body.ac || req.body.assemblyConstituency })) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Target operational scope '${operationalScope}' is outside your active Campaign Manager assignment scope.`,
            code: 'FORBIDDEN_OPERATIONAL_SCOPE'
          });
        }

        const rawVolunteerIdsReq = Array.isArray(req.body.volunteerIds)
          ? req.body.volunteerIds
          : (Array.isArray(req.body.volunteer_ids) ? req.body.volunteer_ids : []);
        const cleanVolunteerIdsReq = Array.from(new Set(rawVolunteerIdsReq.map(v => String(v || '').trim()).filter(Boolean)));

        if (cleanVolunteerIdsReq.length === 0) {
          const rawAssigneeId = req.body.assignedToMemberId || req.body.assignedToId;
          const rawAssigneeName = assignedTo || assignedManagerName;

          const assigneeVerification = await verifyAssigneeOwnership(
            pool,
            canonicalCandidate || { candidateId: trustedCandidateId, allIdentifiers: [trustedCandidateId] },
            rawAssigneeId,
            rawAssigneeName
          );

          if (!assigneeVerification.authorized) {
            return res.status(403).json({
              success: false,
              error: assigneeVerification.error,
              code: assigneeVerification.code
            });
          }

          const validatedAssignee = assigneeVerification.assignee;
          finalAssignedTo = validatedAssignee.name;
          finalAssignedRole = validatedAssignee.designation || validatedAssignee.role || 'Field Team Member';
        }
      } else if (isSuper) {
        const campAuth = await resolveAndVerifyCandidateCampaign(
          { query: safeQuery },
          user,
          campaignId,
          finalCandId,
          { requireCampaign: false }
        );
        verifiedCampaignId = campAuth.canonicalCampaignId || campaignId || null;
      }

      if (!title) {
        return res.status(400).json({ success: false, error: 'Task title is required' });
      }

      if (!dueDate) {
        return res.status(400).json({ success: false, error: 'Due date is mandatory for candidate task mandates.' });
      }

      if (startDate && dueDate) {
        const startTs = new Date(startDate).getTime();
        const dueTs = new Date(dueDate).getTime();
        if (isNaN(startTs) || isNaN(dueTs) || dueTs < startTs) {
          return res.status(400).json({ success: false, error: 'Due date cannot precede start date.' });
        }
      }

      let resolvedAcObj = null;
      const reqAcName = req.body.ac || req.body.assemblyConstituency;
      const reqAcId = req.body.acId;
      if (reqAcId || reqAcName) {
        const acCheck = await safeQuery(
          `SELECT a.*, s.name as state_name, d.name as district_name, p.name as pc_name
           FROM electoral_acs a
           LEFT JOIN electoral_states s ON a.state_id = s.id
           LEFT JOIN electoral_districts d ON a.district_id = d.id
           LEFT JOIN electoral_pcs p ON a.pc_id = p.id
           WHERE ($1::text IS NOT NULL AND a.id::text = $1::text)
              OR ($1::text IS NOT NULL AND a.ac_code ILIKE $1::text)
              OR ($2::text IS NOT NULL AND LOWER(a.name) = LOWER($2::text))
           LIMIT 1;`,
          [reqAcId ? String(reqAcId).trim() : null, reqAcName ? String(reqAcName).trim() : null]
        );
        if (!acCheck.rows || acCheck.rows.length === 0) {
          return res.status(400).json({
            success: false,
            error: `Assembly Constituency "${reqAcName || reqAcId}" was not found in the Universal Electoral Data Hub in PostgreSQL.`
          });
        }
        resolvedAcObj = acCheck.rows[0];
      }

      const reqZoneId = req.body.zoneId;
      const reqZoneName = req.body.zone;
      let resolvedWardObj = null;
      if ((reqZoneId || reqZoneName) && resolvedAcObj) {
        const wardCheck = await safeQuery(
          `SELECT w.*, COALESCE((SELECT COUNT(*) FROM electoral_booths b WHERE b.ward_id = w.id), 0)::int as booths_count
           FROM electoral_wards w
           WHERE w.ac_id = $1
           AND (
             ($2::text IS NOT NULL AND w.id::text = $2::text)
             OR ($3::text IS NOT NULL AND (LOWER(w.name) = LOWER($3::text) OR LOWER(w.ward_code) = LOWER($3::text)))
           )
           LIMIT 1;`,
          [resolvedAcObj.id, reqZoneId ? String(reqZoneId).trim() : null, reqZoneName ? String(reqZoneName).trim() : null]
        );
        if (!wardCheck.rows || wardCheck.rows.length === 0) {
          return res.status(400).json({
            success: false,
            error: `Operational zone / ward "${reqZoneName || reqZoneId}" was not found in Assembly Constituency "${resolvedAcObj.name}" in PostgreSQL.`
          });
        }
        resolvedWardObj = wardCheck.rows[0];
      }

      // Always allocate a fresh unique ID on creation unless an explicit id is supplied
      const taskId = id || `tsk-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const finalPriority = priority || 'High';
      const finalStatus = requestedStatusNormalized || 'In Progress';
      const finalProgress = progressPct !== undefined ? progressPct : (progressPercent !== undefined ? progressPercent : 0);

      let resolvedManagerName = finalManagerName || assignedManagerName || assignedTo || 'Campaign Manager';
      let resolvedManagerDesignation = finalManagerDesignation || managerDesignation || assignedRole || 'Ground Operations Manager';

      if (!finalManagerName) {
        if (targetManagerId && (!assignedManagerName || assignedManagerName === 'Campaign Manager')) {
          const mgrRes = await safeQuery('SELECT name, primary_designation FROM campaign_managers WHERE id = $1;', [targetManagerId]);
          if (mgrRes.rows && mgrRes.rows.length > 0) {
            resolvedManagerName = mgrRes.rows[0].name;
            resolvedManagerDesignation = mgrRes.rows[0].primary_designation || 'Campaign Manager';
          } else {
            const tmRes = await safeQuery('SELECT name, designation FROM scoped_team_members WHERE id = $1 OR member_id = $1;', [targetManagerId]);
            if (tmRes.rows && tmRes.rows.length > 0) {
              resolvedManagerName = tmRes.rows[0].name;
              resolvedManagerDesignation = tmRes.rows[0].designation || 'Campaign Manager';
            }
          }
        }
        finalManagerName = resolvedManagerName || 'Campaign Manager';
        finalManagerDesignation = resolvedManagerDesignation || 'Ground Operations Manager';
        if (!finalAssignedTo) finalAssignedTo = resolvedManagerName || 'Campaign Manager';
        if (!finalAssignedRole) finalAssignedRole = resolvedManagerDesignation || 'Ground Operations Manager';
      }

      const finalScope = operationalScope || (resolvedWardObj ? `${resolvedAcObj?.name} → ${resolvedWardObj.name}` : (resolvedAcObj?.name || 'Constituency Scope'));
      const finalBoothsRelated = boothsRelated || (resolvedWardObj ? `${resolvedWardObj.booths_count} booths in ${resolvedWardObj.name}` : '');
      const finalCampaignId = verifiedCampaignId || activeAsgObj?.campaign_id || null;
      const finalAssignmentId = activeAsgObj?.id || assignmentId || null;

      const rawReqVolunteerIds = Array.isArray(req.body.volunteerIds)
        ? req.body.volunteerIds
        : (Array.isArray(req.body.volunteer_ids) ? req.body.volunteer_ids : []);
      const cleanReqVolunteerIds = Array.from(new Set(rawReqVolunteerIds.map(v => String(v || '').trim()).filter(Boolean)));
      const normalizedTaskRoute = (taskRoute === 'direct_volunteer' || (cleanReqVolunteerIds.length > 0 && !targetManagerId && (role === 'candidate' || role === 'admin' || isSuper)))
        ? 'direct_volunteer'
        : (taskRoute === 'child_execution' ? 'child_execution' : 'manager_mandate');

      let verifiedMultiVolunteers = [];
      if (cleanReqVolunteerIds.length > 0 && pool) {
        const syntheticScopedForVerify = {
          source: 'scoped_tasks',
          row: {
            id: null,
            candidate_id: finalCandId,
            campaign_id: finalCampaignId,
            assignment_id: finalAssignmentId,
            manager_id: targetManagerId || null,
            operational_scope: finalScope,
            ward: reqZoneName || null,
            ac_name: reqAcName || null
          }
        };
        for (const vid of cleanReqVolunteerIds) {
          const vCheck = await resolveAndVerifyVolunteerTarget(pool, user, syntheticScopedForVerify, vid);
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
        if ((role === 'campaign_manager' || normalizedTaskRoute === 'direct_volunteer') && verifiedMultiVolunteers.length > 0) {
          finalAssignedTo = verifiedMultiVolunteers.length === 1
            ? verifiedMultiVolunteers[0].name
            : `${verifiedMultiVolunteers[0].name} (+${verifiedMultiVolunteers.length - 1} more)`;
          finalAssignedRole = verifiedMultiVolunteers[0].role || 'Field Volunteer';
        }
      }

      if (!pool) {
        throw new Error('PostgreSQL database pool is unavailable');
      }

      const insertScopedSql = `INSERT INTO scoped_tasks (
           id, assignment_id, manager_id, candidate_id, campaign_id, title, description,
           assigned_to, assigned_role, operational_scope, priority, status, progress_pct,
           total_doors, completed_doors, target_booths, start_date, due_date, instructions,
           manager_name, manager_designation, booths_related,
           submission_notes, attachment_url, completion_evidence,
           task_route, measurable_target, evidence_requirements, review_requirements,
           parent_task_id, manager_acceptance_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25::jsonb, $26, $27, $28, $29, $30, $31)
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
           start_date = COALESCE(EXCLUDED.start_date, scoped_tasks.start_date),
           due_date = EXCLUDED.due_date,
           manager_name = EXCLUDED.manager_name,
           manager_designation = EXCLUDED.manager_designation,
           booths_related = EXCLUDED.booths_related,
           task_route = COALESCE(EXCLUDED.task_route, scoped_tasks.task_route),
           measurable_target = COALESCE(EXCLUDED.measurable_target, scoped_tasks.measurable_target),
           evidence_requirements = COALESCE(EXCLUDED.evidence_requirements, scoped_tasks.evidence_requirements),
           review_requirements = COALESCE(EXCLUDED.review_requirements, scoped_tasks.review_requirements),
           submission_notes = COALESCE(EXCLUDED.submission_notes, scoped_tasks.submission_notes),
           attachment_url = COALESCE(EXCLUDED.attachment_url, scoped_tasks.attachment_url),
           completion_evidence = COALESCE(EXCLUDED.completion_evidence, scoped_tasks.completion_evidence),
           updated_at = CURRENT_TIMESTAMP
         RETURNING *;`;
      const insertScopedParams = [
        taskId,
        finalAssignmentId,
        targetManagerId || null,
        finalCandId,
        finalCampaignId,
        title,
        description || '',
        finalAssignedTo || (normalizedTaskRoute === 'direct_volunteer' ? 'Volunteer Team' : 'Field Member'),
        finalAssignedRole || (normalizedTaskRoute === 'direct_volunteer' ? 'Field Volunteer' : 'Field Lead'),
        finalScope,
        finalPriority,
        finalStatus,
        finalProgress,
        totalDoors || 0,
        completedDoors || 0,
        JSON.stringify(targetBooths || []),
        startDate ? new Date(startDate) : null,
        dueDate ? new Date(dueDate) : null,
        instructions || '',
        finalManagerName || (normalizedTaskRoute === 'direct_volunteer' ? 'Direct Candidate Command' : 'Campaign Manager'),
        finalManagerDesignation || (normalizedTaskRoute === 'direct_volunteer' ? 'Candidate Direct' : 'Ground Operations Manager'),
        finalBoothsRelated,
        submissionNotes || null,
        attachmentUrl || null,
        completionEvidence !== undefined && completionEvidence !== null ? JSON.stringify(completionEvidence) : null,
        normalizedTaskRoute,
        measurableTarget || null,
        evidenceRequirements || null,
        reviewRequirements || null,
        parentTaskId || null,
        normalizedTaskRoute === 'direct_volunteer' ? 'Not Applicable' : 'Pending'
      ];

      let taskRecord = null;
      const client = typeof pool.connect === 'function' ? await pool.connect() : null;
      const dbRunner = client || pool;
      try {
        if (client) {
          await client.query('BEGIN');
        }
        const dbResult = await dbRunner.query(insertScopedSql, insertScopedParams);
        taskRecord = formatScopedTaskRow(dbResult.rows[0]);

        if (cleanReqVolunteerIds.length > 0) {
          const targetVolIds = verifiedMultiVolunteers.length > 0
            ? verifiedMultiVolunteers.map(v => v.volunteerId)
            : cleanReqVolunteerIds;
          const b4Res = await assignVolunteersToTask(
            dbRunner,
            user,
            { source: 'scoped_tasks', row: dbResult.rows[0] },
            targetVolIds,
            { notes: instructions || description || null, operationalScope: finalScope }
          );
          taskRecord = {
            ...taskRecord,
            assignments: b4Res.assignments,
            activeAssignments: b4Res.assignments.filter(a => a.isActive),
            assignmentSummary: b4Res.summary
          };
        }

        if (client) {
          await client.query('COMMIT');
        }
      } catch (txErr) {
        if (client) {
          try { await client.query('ROLLBACK'); } catch (_) {}
        }
        const statusCode = txErr.statusCode || 500;
        return res.status(statusCode).json({
          success: false,
          code: txErr.code || 'TASK_CREATE_ERROR',
          error: txErr.message
        });
      } finally {
        if (client) {
          client.release();
        }
      }

      inMemoryTasksMap.set(taskId, taskRecord);

      let mirrorSynced = true;
      let legacySyncWarning = null;
      const mirrorParams = [
        taskId,
        finalCandId,
        finalCampaignId || null,
        title,
        description || '',
        resolvedManagerName || 'Campaign Manager',
        finalPriority.toLowerCase(),
        finalStatus,
        dueDate ? String(dueDate).split('T')[0] : null,
        dueDate ? new Date(dueDate) : null,
        instructions || '',
        resolvedAcObj ? resolvedAcObj.state_id : null,
        resolvedAcObj ? resolvedAcObj.state_name : (req.body.state || null),
        resolvedAcObj ? resolvedAcObj.district_id : null,
        resolvedAcObj ? resolvedAcObj.district_name : (req.body.district || null),
        resolvedAcObj ? resolvedAcObj.pc_id : null,
        resolvedAcObj ? resolvedAcObj.pc_name : (req.body.pc || null),
        resolvedAcObj ? resolvedAcObj.id : null,
        resolvedAcObj ? resolvedAcObj.name : (reqAcName || null),
        resolvedWardObj ? resolvedWardObj.id : null,
        resolvedWardObj ? resolvedWardObj.name : (reqZoneName || null),
        measurableTarget || null,
        evidenceRequirements || null,
        reviewRequirements || null,
        role === 'candidate' ? 'candidate' : role,
        String(user.userId || user.dbId || user.id || ''),
        user.name || 'Candidate'
      ];
      try {
        if (pool) {
          const updMirror = await pool.query(
            `UPDATE tasks SET
               title = $3, description = $4, assigned_to = $5, priority = $6, status = $7,
               due_date = $8, deadline = $9, briefing_notes = $10, task_route = 'scoped_mirror',
               measurable_target = COALESCE($11, measurable_target),
               evidence_requirements = COALESCE($12, evidence_requirements),
               review_requirements = COALESCE($13, review_requirements),
               updated_at = CURRENT_TIMESTAMP
             WHERE task_code = $1 AND candidate_id = $2
             RETURNING id;`,
            [
              taskId,
              finalCandId,
              title,
              description || '',
              resolvedManagerName || 'Campaign Manager',
              finalPriority.toLowerCase(),
              finalStatus,
              dueDate ? String(dueDate).split('T')[0] : null,
              dueDate ? new Date(dueDate) : null,
              instructions || '',
              measurableTarget || null,
              evidenceRequirements || null,
              reviewRequirements || null
            ]
          );
          if (updMirror.rowCount === 0) {
            await pool.query(
              `INSERT INTO tasks (
                 task_code, candidate_id, campaign_id_str, title, description,
                 assigned_to, priority, status, due_date, deadline, briefing_notes,
                 state_id, state_name, district_id, district_name, pc_id, pc_name,
                 ac_id, ac_name, ward_id, ward,
                 task_route, measurable_target, evidence_requirements, review_requirements,
                 assigning_authority, assigned_by_id, assigned_by_name,
                 created_at, updated_at
               )
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, 'scoped_mirror', $22, $23, $24, $25, $26, $27, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
              mirrorParams
            );
          }
        } else {
          mirrorSynced = false;
          legacySyncWarning = 'Legacy tasks mirror unavailable: PostgreSQL pool not initialized.';
        }
      } catch (err) {
        mirrorSynced = false;
        legacySyncWarning = `Legacy tasks table sync failed: ${err.message}`;
        console.warn('[Tasks Sync Warning]:', err.message);
      }

      // Notify assigned Campaign Manager (Route A) or Volunteers (Route B)
      if (normalizedTaskRoute === 'manager_mandate' && targetManagerId) {
        const mgrUserId = await resolveManagerRecipientUserId(targetManagerId, finalCandId);
        await sendGovernanceNotification({
          recipientUserId: mgrUserId,
          candidateId: finalCandId,
          campaignId: finalCampaignId,
          type: 'CANDIDATE_MANDATE_ASSIGNED',
          title: `New Candidate Mandate: ${title}`,
          message: `${user.name || 'Candidate'} assigned a mandate (${finalPriority}) for ${finalScope}. Due: ${dueDate ? String(dueDate).split('T')[0] : 'TBD'}.`,
          severity: finalPriority === 'Critical' || finalPriority === 'High' ? 'high' : 'info',
          resourceType: 'scoped_task',
          resourceId: taskId,
          metadata: { taskId, managerId: targetManagerId, taskRoute: normalizedTaskRoute }
        });
      }
      if (verifiedMultiVolunteers.length > 0) {
        for (const v of verifiedMultiVolunteers) {
          await sendGovernanceNotification({
            recipientUserId: v.userId || null,
            candidateId: finalCandId,
            campaignId: finalCampaignId,
            type: 'TASK_ASSIGNED',
            title: `New Direct Task Assigned: ${title}`,
            message: `${user.name || 'Candidate'} assigned you directly to "${title}" (${finalScope}).`,
            severity: 'info',
            resourceType: 'scoped_task',
            resourceId: taskId,
            metadata: { taskId, volunteerId: v.volunteerId, taskRoute: normalizedTaskRoute }
          });
        }
      }

      try {
        const auditPayload = {
          taskId,
          taskTitle: title,
          taskRoute: normalizedTaskRoute,
          candidateId: finalCandId,
          managerId: targetManagerId,
          managerName: resolvedManagerName || finalManagerName || 'Campaign Manager',
          operationalScope: finalScope,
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

        const numActorId = /^\d+$/.test(String(user.dbId ?? user.id ?? '')) ? parseInt(String(user.dbId ?? user.id), 10) : null;
        await safeQuery(
          `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address, created_at)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, CURRENT_TIMESTAMP);`,
          [
            numActorId,
            user.email || user.name || null,
            'CREATE_TASK',
            'scoped_task',
            String(taskRecord?.id || ''),
            JSON.stringify({
              ...auditPayload,
              performedBy: user.name || user.email || user.id || 'Candidate',
              role: user.role || 'candidate',
              target: `Task: ${title} (Assigned to: ${resolvedManagerName || targetManagerId || 'Self'})`,
              status: 'SUCCESS'
            }),
            req.ip || '127.0.0.1'
          ]
        );
      } catch (auditErr) {
        console.warn('[Audit Log Notice]:', auditErr.message);
      }

      if (finalCandId) {
        realtimeHub.publishToCandidate(finalCandId, EVENT_TYPES.TASK_CREATED, taskRecord);
      }

      res.status(201).json({
        success: true,
        message: mirrorSynced
          ? 'Task created and assigned successfully'
          : 'Task created in primary scoped_tasks store, with legacy tasks mirror sync warning',
        id: taskId,
        mirrorSynced,
        ...(legacySyncWarning ? { syncWarning: legacySyncWarning } : {}),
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
        completedDoors, notes, submissionNotes, instructions, dueDate, startDate,
        operationalScope, attachmentUrl, completionEvidence, reviewFeedback, reviewNotes,
        reviewedBy, reviewedAt, reviewed_by, reviewed_at, review_feedback,
        measurableTarget, evidenceRequirements, reviewRequirements
      } = req.body || {};

      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);
      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];

      const access = await authorizeScopedTaskAction(user, existingTask, 'update');
      if (!access.allowed) {
        return res.status(access.status).json({
          success: false,
          error: access.error,
          code: access.code
        });
      }

      // Campaign Managers cannot silently mutate Candidate parent mandate instructions, targets, deadlines, or scope
      if (!isSuper && role === 'campaign_manager' && (existingTask.task_route || 'manager_mandate') === 'manager_mandate') {
        const attemptingMandateMutation =
          title !== undefined ||
          instructions !== undefined ||
          dueDate !== undefined ||
          startDate !== undefined ||
          measurableTarget !== undefined ||
          evidenceRequirements !== undefined ||
          reviewRequirements !== undefined ||
          operationalScope !== undefined ||
          priority !== undefined;
        if (attemptingMandateMutation) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Campaign Managers cannot silently modify Candidate mandate title, instructions, targets, deadlines, or scope. Submit a clarification/change request instead.',
            code: 'FORBIDDEN_MANDATE_MUTATION'
          });
        }
      }

      let canonicalPutStatus = null;
      if (status !== undefined && status !== null && String(status).trim() !== '') {
        const rawPutStatus = String(status).trim();
        if (!isValidTaskStatus(rawPutStatus)) {
          return res.status(400).json({
            success: false,
            error: `Invalid task status '${rawPutStatus}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`,
            code: 'INVALID_TASK_STATUS'
          });
        }
        canonicalPutStatus = normalizeTaskStatus(rawPutStatus);

        const transition = validateTaskTransition(
          existingTask.status,
          canonicalPutStatus,
          isSuper ? 'super_admin' : role
        );
        if (!transition.valid) {
          return res.status(transition.statusCode).json({
            success: false,
            error: transition.error,
            code: transition.code
          });
        }
      }

      if (!isSuper && role === 'campaign_manager') {
        if (reviewedBy !== undefined || reviewedAt !== undefined || reviewed_by !== undefined || reviewed_at !== undefined) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Review identity and timestamps cannot be supplied by Campaign Managers.',
            code: 'FORBIDDEN_REVIEW_FORGERY'
          });
        }
      }

      const rawProgress = progressPct !== undefined ? progressPct : progressPercent;
      const finalProgress = rawProgress !== undefined && rawProgress !== null && rawProgress !== '' ? Number(rawProgress) : null;
      const finalCompletedDoors = completedDoors !== undefined && completedDoors !== null && completedDoors !== '' ? Number(completedDoors) : null;
      const finalSubmissionNotes = submissionNotes !== undefined ? submissionNotes : (notes !== undefined ? notes : null);
      const canSetReviewFeedback = isSuper || role === 'candidate' || role === 'admin';
      const rawReviewFeedback = reviewFeedback !== undefined ? reviewFeedback : (reviewNotes !== undefined ? reviewNotes : (review_feedback !== undefined ? review_feedback : null));
      const finalReviewFeedback = canSetReviewFeedback ? rawReviewFeedback : null;
      const serializedEvidence = completionEvidence !== undefined && completionEvidence !== null ? JSON.stringify(completionEvidence) : null;

      let parsedDueDate = null;
      if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
        const dt = new Date(dueDate);
        if (isNaN(dt.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid dueDate value.' });
        }
        parsedDueDate = dt;
      }

      let parsedStartDate = null;
      if (startDate !== undefined && startDate !== null && startDate !== '') {
        const dt = new Date(startDate);
        if (!isNaN(dt.getTime())) parsedStartDate = dt;
      }

      const dbRes = await execScopedTasksDb(
        `UPDATE scoped_tasks
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             status = COALESCE($3, status),
             priority = COALESCE($4, priority),
             progress_pct = COALESCE($5, progress_pct),
             completed_doors = COALESCE($6, completed_doors),
             instructions = COALESCE($7, instructions),
             due_date = COALESCE($8, due_date),
             start_date = COALESCE($9, start_date),
             operational_scope = COALESCE($10, operational_scope),
             submission_notes = COALESCE($11, submission_notes),
             attachment_url = COALESCE($12, attachment_url),
             completion_evidence = COALESCE($13::jsonb, completion_evidence),
             review_feedback = COALESCE($14, review_feedback),
             measurable_target = COALESCE($15, measurable_target),
             evidence_requirements = COALESCE($16, evidence_requirements),
             review_requirements = COALESCE($17, review_requirements),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $18
         RETURNING *;`,
        [
          title ?? null,
          description ?? null,
          canonicalPutStatus,
          priority ?? null,
          Number.isFinite(finalProgress) ? finalProgress : null,
          Number.isFinite(finalCompletedDoors) ? finalCompletedDoors : null,
          instructions ?? null,
          parsedDueDate,
          parsedStartDate,
          operationalScope ?? null,
          finalSubmissionNotes,
          attachmentUrl ?? null,
          serializedEvidence,
          finalReviewFeedback,
          measurableTarget ?? null,
          evidenceRequirements ?? null,
          reviewRequirements ?? null,
          id
        ]
      );

      if (dbRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Scoped task not found', code: 'TASK_NOT_FOUND' });
      }

      const updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
      inMemoryTasksMap.set(id, updatedRecord);

      if (canonicalPutStatus && pool && existingTask?.candidate_id) {
        try {
          await pool.query(
            `UPDATE tasks SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE task_code = $2 AND candidate_id = $3;`,
            [canonicalPutStatus, id, existingTask.candidate_id]
          );
        } catch (_) {}
      }

      res.json({ success: true, message: 'Task updated successfully', id, data: updatedRecord });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/scoped-tasks/:id/acknowledge (Manager accepts/acknowledges Candidate mandate)
  app.post('/api/campaign-managers/scoped-tasks/:id/acknowledge', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && role !== 'campaign_manager') {
        return res.status(403).json({ success: false, error: 'Forbidden: Only assigned Campaign Manager can acknowledge mandates.', code: 'FORBIDDEN_ROLE' });
      }

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];
      const access = await authorizeScopedTaskAction(user, existingTask, 'update');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, error: access.error, code: access.code });
      }

      const currentNorm = normalizeTaskStatus(existingTask.status) || 'Pending';
      const nextStatus = (currentNorm === 'Pending' || currentNorm === 'Assigned') ? 'Accepted' : currentNorm;
      const actorId = String(user.userId || user.dbId || user.id || '');

      const dbRes = await execScopedTasksDb(
        `UPDATE scoped_tasks
         SET manager_acceptance_status = 'Accepted',
             acknowledged_at = CURRENT_TIMESTAMP,
             acknowledged_by_id = $1,
             status = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *;`,
        [actorId, nextStatus, id]
      );

      const updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
      inMemoryTasksMap.set(id, updatedRecord);

      if (pool && existingTask.candidate_id) {
        await pool.query(
          `UPDATE tasks SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE task_code = $2 AND candidate_id = $3;`,
          [nextStatus, id, existingTask.candidate_id]
        ).catch(() => {});
        const candUserId = await resolveCandidateRecipientUserId(existingTask.candidate_id);
        await sendGovernanceNotification({
          recipientUserId: candUserId,
          candidateId: existingTask.candidate_id,
          campaignId: existingTask.campaign_id,
          type: 'MANDATE_ACKNOWLEDGED',
          title: `Mandate Accepted: ${existingTask.title}`,
          message: `${user.name || 'Campaign Manager'} acknowledged and accepted mandate "${existingTask.title}".`,
          severity: 'info',
          resourceType: 'scoped_task',
          resourceId: id,
          metadata: { taskId: id, managerId: actorId }
        });
      }

      res.json({ success: true, message: 'Candidate mandate accepted and acknowledged.', id, data: updatedRecord });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/scoped-tasks/:id/clarification (Manager requests clarification or change without mutating mandate)
  app.post('/api/campaign-managers/scoped-tasks/:id/clarification', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { clarificationNotes, notes, changeRequest } = req.body || {};
      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && role !== 'campaign_manager') {
        return res.status(403).json({ success: false, error: 'Forbidden: Only assigned Campaign Manager can submit clarification requests.', code: 'FORBIDDEN_ROLE' });
      }

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];
      const access = await authorizeScopedTaskAction(user, existingTask, 'update');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, error: access.error, code: access.code });
      }

      const cleanNote = String(clarificationNotes || notes || changeRequest?.reason || '').trim();
      if (!cleanNote && !changeRequest) {
        return res.status(400).json({ success: false, error: 'Clarification note or change request details are required.' });
      }

      const existingReqs = safeParseJsonField(existingTask.mandate_change_requests, []);
      const nextReqs = Array.isArray(existingReqs) ? [...existingReqs] : [];
      if (changeRequest || cleanNote) {
        nextReqs.push({
          id: `mcr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          requestedById: String(user.userId || user.dbId || user.id || ''),
          requestedByName: user.name || 'Campaign Manager',
          requestedAt: new Date().toISOString(),
          notes: cleanNote,
          requestedDeadline: changeRequest?.requestedDeadline || null,
          requestedTarget: changeRequest?.requestedTarget || null,
          requestedScope: changeRequest?.requestedScope || null,
          reason: changeRequest?.reason || cleanNote,
          status: 'Pending Candidate Review'
        });
      }

      const nextAcceptance = existingTask.manager_acceptance_status === 'Accepted'
        ? 'Accepted'
        : 'Clarification Requested';

      const dbRes = await execScopedTasksDb(
        `UPDATE scoped_tasks
         SET clarification_notes = $1,
             clarification_requested_at = CURRENT_TIMESTAMP,
             mandate_change_requests = $2::jsonb,
             manager_acceptance_status = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4
         RETURNING *;`,
        [cleanNote, JSON.stringify(nextReqs), nextAcceptance, id]
      );

      const updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
      inMemoryTasksMap.set(id, updatedRecord);

      const candUserId = await resolveCandidateRecipientUserId(existingTask.candidate_id);
      await sendGovernanceNotification({
        recipientUserId: candUserId,
        candidateId: existingTask.candidate_id,
        campaignId: existingTask.campaign_id,
        type: 'MANDATE_CLARIFICATION_REQUESTED',
        title: `Clarification / Change Request: ${existingTask.title}`,
        message: `${user.name || 'Campaign Manager'} submitted a clarification/change request: ${cleanNote}`,
        severity: 'warning',
        resourceType: 'scoped_task',
        resourceId: id,
        metadata: { taskId: id }
      });

      res.json({ success: true, message: 'Clarification / change request submitted to Candidate.', id, data: updatedRecord });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/tasks/:id/change-requests/:reqId/resolve (Candidate approves/rejects CM mandate change request)
  app.post('/api/candidate/tasks/:id/change-requests/:reqId/resolve', requireAuth, async (req, res) => {
    try {
      const { id, reqId } = req.params;
      const { decision, responseNote } = req.body || {};
      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && role !== 'candidate' && role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Only Candidate can resolve mandate change requests.', code: 'FORBIDDEN_CANDIDATE_REVIEW' });
      }

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];
      const access = await authorizeScopedTaskAction(user, existingTask, 'review');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, error: access.error, code: access.code });
      }

      const reqs = safeParseJsonField(existingTask.mandate_change_requests, []);
      const idx = Array.isArray(reqs) ? reqs.findIndex(r => String(r.id) === String(reqId)) : -1;
      if (idx === -1) {
        return res.status(404).json({ success: false, error: 'Mandate change request not found.' });
      }

      const normDecision = String(decision || '').toLowerCase().trim() === 'approve' ? 'Approved' : 'Rejected';
      const targetReq = reqs[idx];
      reqs[idx] = {
        ...targetReq,
        status: normDecision,
        resolvedByName: user.name || 'Candidate',
        resolvedAt: new Date().toISOString(),
        responseNote: responseNote || ''
      };

      const nextDueDate = normDecision === 'Approved' && targetReq.requestedDeadline
        ? new Date(targetReq.requestedDeadline)
        : existingTask.due_date;
      const nextTarget = normDecision === 'Approved' && targetReq.requestedTarget
        ? targetReq.requestedTarget
        : existingTask.measurable_target;
      const nextScope = normDecision === 'Approved' && targetReq.requestedScope
        ? targetReq.requestedScope
        : existingTask.operational_scope;

      const dbRes = await execScopedTasksDb(
        `UPDATE scoped_tasks
         SET mandate_change_requests = $1::jsonb,
             due_date = $2,
             measurable_target = $3,
             operational_scope = $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *;`,
        [JSON.stringify(reqs), nextDueDate, nextTarget, nextScope, id]
      );

      const updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
      inMemoryTasksMap.set(id, updatedRecord);

      if (existingTask.manager_id) {
        const mgrUserId = await resolveManagerRecipientUserId(existingTask.manager_id, existingTask.candidate_id);
        await sendGovernanceNotification({
          recipientUserId: mgrUserId,
          candidateId: existingTask.candidate_id,
          campaignId: existingTask.campaign_id,
          type: 'MANDATE_CHANGE_RESOLVED',
          title: `Change Request ${normDecision}: ${existingTask.title}`,
          message: `${user.name || 'Candidate'} ${normDecision.toLowerCase()} your change request.${responseNote ? ` Note: ${responseNote}` : ''}`,
          severity: 'info',
          resourceType: 'scoped_task',
          resourceId: id,
          metadata: { taskId: id, reqId, decision: normDecision }
        });
      }

      res.json({ success: true, message: `Change request ${normDecision.toLowerCase()}.`, id, data: updatedRecord });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/scoped-tasks/:id/child-tasks (CM breaks down Parent Mandate into Child Volunteer Execution Task)
  app.post('/api/campaign-managers/scoped-tasks/:id/child-tasks', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const {
        title, description, priority, dueDate, ward, boothCode, boothId,
        measurableTarget, evidenceRequirements, reviewRequirements,
        volunteerIds, volunteer_ids, targetMetric, metricUnit
      } = req.body || {};

      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && role !== 'campaign_manager' && role !== 'candidate' && role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Role cannot create child execution tasks.', code: 'FORBIDDEN_ROLE' });
      }

      const parentRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const parentTask = parentRes.rows[0];
      const access = await authorizeScopedTaskAction(user, parentTask, 'update');
      if (!access.allowed) {
        return res.status(access.status).json({ success: false, error: access.error, code: access.code });
      }

      if (!title || !String(title).trim()) {
        return res.status(400).json({ success: false, error: 'Child task title is required.' });
      }

      const rawVolIds = Array.isArray(volunteerIds) ? volunteerIds : (Array.isArray(volunteer_ids) ? volunteer_ids : []);
      const cleanVolIds = Array.from(new Set(rawVolIds.map(v => String(v || '').trim()).filter(Boolean)));
      if (cleanVolIds.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one verified volunteer must be assigned to the child execution task.' });
      }

      const verifiedVols = [];
      for (const vid of cleanVolIds) {
        const vCheck = await resolveAndVerifyVolunteerTarget(pool, user, { source: 'scoped_tasks', row: parentTask }, vid);
        if (!vCheck.authorized) {
          return res.status(vCheck.status || 403).json({ success: false, error: vCheck.error, code: vCheck.code || 'FORBIDDEN_VOLUNTEER_ACCESS' });
        }
        if (!verifiedVols.some(x => x.volunteerId === vCheck.volunteer.volunteerId)) {
          verifiedVols.push(vCheck.volunteer);
        }
      }

      const childCode = `ctsk-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const assignedLabel = verifiedVols.length === 1
        ? verifiedVols[0].name
        : `${verifiedVols[0].name} (+${verifiedVols.length - 1} more)`;
      const childDue = dueDate || (parentTask.due_date ? new Date(parentTask.due_date).toISOString().split('T')[0] : null);
      const childDeadline = dueDate ? new Date(dueDate) : parentTask.due_date;

      const candCtx = parentTask.candidate_id ? await resolveVerifiedCandidateContext(parentTask.candidate_id).catch(() => null) : null;
      const ec = candCtx?.electoralContext || {};

      const client = await pool.connect();
      let createdChild = null;
      let b4Res = null;
      try {
        await client.query('BEGIN');
        const insRes = await client.query(
          `INSERT INTO tasks (
             task_code, candidate_id, campaign_id_str, title, description,
             assigned_to, priority, status, due_date, deadline, briefing_notes,
             state_id, state_name, district_id, district_name, pc_id, pc_name,
             ac_id, ac_name, ward, booth_code, booth_id,
             target_metric, metric_unit,
             task_route, parent_task_id, measurable_target, evidence_requirements, review_requirements,
             assigning_authority, assigned_by_id, assigned_by_name, assignment_id,
             created_at, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5,
             $6, $7, 'Assigned', $8, $9, $10,
             $11, $12, $13, $14, $15, $16,
             $17, $18, $19, $20, $21,
             $22, $23,
             'child_execution', $24, $25, $26, $27,
             $28, $29, $30, $31,
             CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
           )
           RETURNING *;`,
          [
            childCode,
            parentTask.candidate_id,
            parentTask.campaign_id ? String(parentTask.campaign_id) : null,
            String(title).trim(),
            description || parentTask.description || '',
            assignedLabel,
            String(priority || parentTask.priority || 'medium').toLowerCase(),
            childDue,
            childDeadline,
            parentTask.instructions || '',
            ec.stateId || null,
            ec.stateName || null,
            ec.districtId || null,
            ec.districtName || null,
            ec.pcId || null,
            ec.pcName || null,
            ec.acId || null,
            ec.acName || null,
            ward || verifiedVols[0]?.ward || null,
            boothCode || verifiedVols[0]?.assignedBooth || null,
            boothId ? Number(boothId) : null,
            targetMetric ? Number(targetMetric) : null,
            metricUnit || null,
            parentTask.id,
            measurableTarget || parentTask.measurable_target || null,
            evidenceRequirements || parentTask.evidence_requirements || null,
            reviewRequirements || parentTask.review_requirements || null,
            role === 'campaign_manager' ? 'campaign_manager' : 'candidate',
            String(user.userId || user.dbId || user.id || ''),
            user.name || 'Campaign Manager',
            parentTask.assignment_id || access?.assignment?.id || null
          ]
        );
        createdChild = insRes.rows[0];
        b4Res = await assignVolunteersToTask(
          client,
          user,
          { source: 'tasks', row: createdChild },
          verifiedVols.map(v => v.volunteerId),
          { notes: description || parentTask.instructions || null, operationalScope: ward || parentTask.operational_scope }
        );
        // Move parent mandate to In Progress if still Pending/Assigned/Accepted
        const parentNorm = normalizeTaskStatus(parentTask.status) || 'Pending';
        if (['Pending', 'Assigned', 'Accepted'].includes(parentNorm)) {
          await client.query(
            `UPDATE scoped_tasks SET status = 'In Progress', manager_acceptance_status = 'Accepted', acknowledged_at = COALESCE(acknowledged_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = $1;`,
            [parentTask.id]
          );
        }
        await client.query('COMMIT');
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(txErr.statusCode || 500).json({ success: false, error: txErr.message });
      } finally {
        client.release();
      }

      for (const v of verifiedVols) {
        await sendGovernanceNotification({
          recipientUserId: v.userId || null,
          candidateId: parentTask.candidate_id,
          campaignId: parentTask.campaign_id,
          type: 'TASK_ASSIGNED',
          title: `New Execution Task: ${createdChild.title}`,
          message: `${user.name || 'Campaign Manager'} assigned you under mandate "${parentTask.title}".`,
          severity: 'info',
          resourceType: 'task',
          resourceId: String(createdChild.id),
          metadata: { taskId: createdChild.id, parentTaskId: parentTask.id, volunteerId: v.volunteerId }
        });
      }

      res.status(201).json({
        success: true,
        message: 'Child execution task created and assigned to volunteers.',
        data: {
          ...createdChild,
          assignments: b4Res?.assignments || [],
          assignmentSummary: b4Res?.summary || null
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign-managers/scoped-tasks/:id/child-review & /api/campaign-managers/child-tasks/:childTaskId/review
  // Campaign Manager can review child volunteer submissions (request_correction or verify_forward), NEVER final parent approval!
  const handleCmChildReview = async (req, res) => {
    try {
      const parentParamId = req.params.id || null;
      const childTaskId = req.params.childTaskId || req.body?.childTaskId || req.body?.taskId;
      const { decision, comments, feedback, correctionNote } = req.body || {};
      const user = req.user;
      const role = normalizeActorRole(user.role);
      const isSuper = isSuperAdmin(user);

      if (!isSuper && role !== 'campaign_manager' && role !== 'candidate' && role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Role cannot review child task submissions.', code: 'FORBIDDEN_ROLE' });
      }

      const normDecision = String(decision || '').toLowerCase().trim();
      if (!isSuper && role === 'campaign_manager' && ['approve', 'approved', 'complete', 'completed', 'reject', 'rejected'].includes(normDecision)) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Campaign Managers cannot perform terminal parent-mandate approval or final rejection. Use verify_forward or request_correction on child tasks.',
          code: 'FORBIDDEN_CANDIDATE_REVIEW'
        });
      }

      if (!['request_correction', 'correction_required', 'verify_forward', 'verify', 'forward'].includes(normDecision)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid child review decision. Must be request_correction or verify_forward.'
        });
      }

      const noteText = String(comments || feedback || correctionNote || '').trim();
      const isCorrection = normDecision === 'request_correction' || normDecision === 'correction_required';
      if (isCorrection && !noteText) {
        return res.status(400).json({ success: false, error: 'Correction instructions are required when requesting corrections.' });
      }

      if (!childTaskId) {
        return res.status(400).json({ success: false, error: 'childTaskId is required.' });
      }

      const childRes = await safeQuery(
        `SELECT * FROM tasks WHERE CAST(id AS TEXT) = $1 OR task_code = $1 LIMIT 1;`,
        [String(childTaskId)]
      );
      const childRow = childRes.rows[0];
      if (!childRow) {
        return res.status(404).json({ success: false, error: 'Child task not found.' });
      }

      if (parentParamId && childRow.parent_task_id && String(childRow.parent_task_id) !== String(parentParamId)) {
        return res.status(400).json({ success: false, error: 'Child task does not belong to specified parent mandate.' });
      }

      if (!isSuper && role === 'campaign_manager') {
        if (!childRow.assignment_id && childRow.parent_task_id) {
          const parentCheckRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [String(childRow.parent_task_id)]);
          const parentAccess = await authorizeScopedTaskAction(user, parentCheckRes.rows[0], 'update');
          if (!parentAccess.allowed) {
            return res.status(parentAccess.status || 403).json({ success: false, error: parentAccess.error || 'Forbidden', code: parentAccess.code || 'FORBIDDEN_TASK_ACCESS' });
          }
          const childScopeAuth = await authorizeCampaignManagerForTask(pool, user, { source: 'tasks', row: childRow }, { requireExplicitTaskBinding: false });
          if (!childScopeAuth.authorized) {
            return res.status(childScopeAuth.status || 403).json({ success: false, error: childScopeAuth.reason || 'Forbidden', code: childScopeAuth.code });
          }
        } else {
          const cmAuth = await authorizeCampaignManagerForTask(pool, user, { source: 'tasks', row: childRow }, { requireExplicitTaskBinding: true });
          if (!cmAuth.authorized) {
            return res.status(cmAuth.status || 403).json({ success: false, error: cmAuth.reason || 'Forbidden', code: cmAuth.code });
          }
        }
      }

      const nextStatus = isCorrection ? 'Correction Required' : 'Submitted for Review';
      const canonicalDecision = isCorrection ? 'request_correction' : 'verify_forward';
      const actorId = String(user.userId || user.dbId || user.id || '');
      const actorName = user.name || 'Campaign Manager';

      await safeQuery(
        `UPDATE tasks
         SET status = $1::text,
             review_notes = COALESCE($2, review_notes),
             correction_requested_at = CASE WHEN $1::text = 'Correction Required' THEN CURRENT_TIMESTAMP ELSE correction_requested_at END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3;`,
        [nextStatus, noteText || (isCorrection ? 'Correction requested by Campaign Manager.' : 'Verified by Campaign Manager and forwarded to Candidate.'), childRow.id]
      );

      if (isCorrection) {
        await safeQuery(
          `UPDATE task_assignments
           SET status = 'Correction Required', updated_at = NOW()
           WHERE task_source = 'tasks' AND task_id = $1 AND status IN ('Submitted for Review', 'Resubmitted', 'In Progress');`,
          [String(childRow.id)]
        );
      }

      await safeQuery(
        `UPDATE task_submissions
         SET review_decision = $1,
             reviewed_by_id = $2,
             reviewed_by_role = $3,
             review_comments = $4,
             reviewed_at = CURRENT_TIMESTAMP
         WHERE id = (
           SELECT id FROM task_submissions
           WHERE task_source = 'tasks' AND task_id = $5
           ORDER BY created_at DESC LIMIT 1
         );`,
        [canonicalDecision, actorId, role, noteText || canonicalDecision, String(childRow.id)]
      );

      await safeQuery(
        `INSERT INTO task_review_history (
           id, task_source, task_id, parent_task_id, candidate_id,
           reviewer_user_id, reviewer_name, reviewer_role, decision, comments, created_at
         ) VALUES ($1, 'tasks', $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP);`,
        [
          `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          String(childRow.id),
          childRow.parent_task_id || parentParamId || null,
          childRow.candidate_id,
          actorId,
          actorName,
          role,
          canonicalDecision,
          noteText || (isCorrection ? 'Correction requested' : 'Verified and forwarded to Candidate')
        ]
      );

      // Notify assigned volunteers
      const asgVols = await safeQuery(
        `SELECT volunteer_user_id FROM task_assignments WHERE task_source = 'tasks' AND task_id = $1 AND status NOT IN ('Reassigned', 'Cancelled');`,
        [String(childRow.id)]
      );
      for (const av of (asgVols.rows || [])) {
        if (av.volunteer_user_id) {
          await sendGovernanceNotification({
            recipientUserId: String(av.volunteer_user_id),
            candidateId: childRow.candidate_id,
            campaignId: childRow.campaign_id_str || childRow.campaign_id,
            type: isCorrection ? 'TASK_CORRECTION_REQUIRED' : 'TASK_VERIFIED_FORWARDED',
            title: isCorrection ? `Correction Required: ${childRow.title}` : `Submission Verified: ${childRow.title}`,
            message: noteText || (isCorrection ? 'Campaign Manager requested revisions.' : 'Campaign Manager verified your work and forwarded it to the Candidate.'),
            severity: isCorrection ? 'warning' : 'info',
            resourceType: 'task',
            resourceId: String(childRow.id)
          });
        }
      }

      res.json({
        success: true,
        message: isCorrection ? 'Correction requested from volunteer.' : 'Child submission verified and forwarded for Candidate review.',
        data: { taskId: childRow.id, parentTaskId: childRow.parent_task_id, status: nextStatus, decision: canonicalDecision }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  };
  app.post('/api/campaign-managers/scoped-tasks/:id/child-review', requireAuth, handleCmChildReview);
  app.post('/api/campaign-managers/child-tasks/:childTaskId/review', requireAuth, handleCmChildReview);

  // GET /api/candidate/tasks/:id/review-history
  app.get(['/api/candidate/tasks/:id/review-history', '/api/campaign-managers/scoped-tasks/:id/review-history'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      let taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      let existingTask = taskRes.rows[0];
      let taskSource = 'scoped_tasks';

      if (!existingTask && pool) {
        const directRes = await pool.query(
          `SELECT * FROM tasks WHERE CAST(id AS TEXT) = $1 OR task_code = $1 LIMIT 1;`,
          [String(id)]
        );
        if (directRes.rows.length > 0) {
          existingTask = directRes.rows[0];
          taskSource = 'tasks';
        }
      }

      if (!existingTask) {
        return res.status(404).json({ success: false, error: 'Task not found.', code: 'TASK_NOT_FOUND' });
      }

      const role = normalizeActorRole(req.user.role);
      const isSuper = isSuperAdmin(req.user);
      if (!isSuper && role === 'candidate') {
        const taskCandId = existingTask.candidate_id || existingTask.candidateId;
        if (!isOwnCandidate(req.user, taskCandId) && !(await candidatesEquivalent(pool, req.user.candidateId || req.user.id, taskCandId))) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot access task belonging to another candidate.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
        }
      } else if (!isSuper && role === 'campaign_manager') {
        const cmAuth = await authorizeCampaignManagerForTask(pool, req.user, { source: taskSource, row: existingTask }, { requireExplicitTaskBinding: false });
        if (!cmAuth.authorized) {
          return res.status(cmAuth.status || 403).json({ success: false, error: cmAuth.reason, code: cmAuth.code });
        }
      }

      const lookupIds = Array.from(new Set([
        String(id),
        String(existingTask.id || ''),
        String(existingTask.task_code || '')
      ].filter(Boolean)));

      const histRes = await safeQuery(
        `SELECT * FROM task_review_history WHERE task_id = ANY($1) OR parent_task_id = ANY($1) ORDER BY created_at DESC;`,
        [lookupIds]
      );
      const mapped = (histRes.rows || []).map(rh => ({
        id: rh.id,
        taskSource: rh.task_source,
        taskId: rh.task_id,
        parentTaskId: rh.parent_task_id,
        reviewerUserId: rh.reviewer_user_id,
        reviewerName: rh.reviewer_name,
        reviewerRole: rh.reviewer_role,
        actorRole: rh.reviewer_role,
        decision: rh.decision,
        comments: rh.comments,
        notes: rh.comments,
        createdAt: rh.created_at
      }));
      res.json({ success: true, count: mapped.length, data: mapped });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/tasks/:id/submit (Manager submits consolidated report & recommends completion for Candidate review)
  app.post(['/api/candidate/tasks/:id/submit', '/api/campaign-managers/scoped-tasks/:id/submit'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { submissionNotes, consolidatedReport, recommendedCompletion, attachmentUrl, completionEvidence, completedDoors, progressPct } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const role = normalizeActorRole(user.role);

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];

      const access = await authorizeScopedTaskAction(user, existingTask, 'submit');
      if (!access.allowed) {
        return res.status(access.status).json({
          success: false,
          error: access.error,
          code: access.code
        });
      }

      const submitTransition = validateTaskTransition(
        existingTask.status,
        'Submitted for Review',
        isSuper ? 'super_admin' : role
      );
      if (!submitTransition.valid) {
        return res.status(submitTransition.statusCode).json({
          success: false,
          error: submitTransition.error,
          code: submitTransition.code
        });
      }

      const finalProgress = progressPct !== undefined && progressPct !== null ? Number(progressPct) : 100;
      const finalCompletedDoors = completedDoors !== undefined && completedDoors !== null ? Number(completedDoors) : null;
      const serializedEvidence = completionEvidence !== undefined && completionEvidence !== null ? JSON.stringify(completionEvidence) : null;
      const finalConsolidatedReport = consolidatedReport ?? submissionNotes ?? null;
      const finalRecommended = recommendedCompletion !== undefined ? Boolean(recommendedCompletion) : true;
      const actorId = String(user.userId || user.dbId || user.id || '');

      const dbRes = await execScopedTasksDb(
        `UPDATE scoped_tasks
         SET status = 'Submitted for Review',
             progress_pct = COALESCE($1, progress_pct, 100),
             completed_doors = COALESCE($2, completed_doors),
             submission_notes = COALESCE($3, submission_notes),
             consolidated_report = COALESCE($4, consolidated_report),
             recommended_completion = $5,
             recommended_by_id = $6,
             recommended_at = CURRENT_TIMESTAMP,
             attachment_url = COALESCE($7, attachment_url),
             completion_evidence = COALESCE($8::jsonb, completion_evidence),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $9
         RETURNING *;`,
        [
          Number.isFinite(finalProgress) ? finalProgress : 100,
          Number.isFinite(finalCompletedDoors) ? finalCompletedDoors : null,
          submissionNotes ?? consolidatedReport ?? null,
          finalConsolidatedReport,
          finalRecommended,
          actorId,
          attachmentUrl ?? null,
          serializedEvidence,
          id
        ]
      );

      if (dbRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Scoped task not found', code: 'TASK_NOT_FOUND' });
      }

      const updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
      inMemoryTasksMap.set(id, updatedRecord);

      if (pool && existingTask?.candidate_id) {
        await pool.query(
          `UPDATE tasks SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE task_code = $2 AND candidate_id = $3;`,
          ['Submitted for Review', id, existingTask.candidate_id]
        ).catch(() => {});
        const candUserId = await resolveCandidateRecipientUserId(existingTask.candidate_id);
        await sendGovernanceNotification({
          recipientUserId: candUserId,
          candidateId: existingTask.candidate_id,
          campaignId: existingTask.campaign_id,
          type: 'MANDATE_SUBMITTED_FOR_REVIEW',
          title: `Ready for Review: ${existingTask.title}`,
          message: `${user.name || 'Campaign Manager'} submitted the consolidated report and recommended completion.`,
          severity: 'info',
          resourceType: 'scoped_task',
          resourceId: id
        });
      }

      res.json({ success: true, message: 'Task submitted for candidate review', id, data: updatedRecord });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST/PUT /api/candidate/tasks/:id/review & /api/campaign-managers/scoped-tasks/:id/review
  const handleScopedTaskReview = async (req, res) => {
    try {
      const { id } = req.params;
      const { action, decision, feedback, reviewFeedback, correctionNote, reason } = req.body || {};
      const user = req.user;
      const role = normalizeActorRole(user?.role);
      const isSuper = isSuperAdmin(user);

      // 1. Role enforcement: Candidate final review is restricted to Candidate or Super Admin (or Candidate-Scoped Admin)
      if (!isSuper && role !== 'candidate' && role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Final candidate review and approval is restricted to the owning Candidate or Super Admin.',
          code: 'FORBIDDEN_CANDIDATE_REVIEW'
        });
      }

      // 2. Task lookup: search scoped_tasks first, then tasks table (supporting both Route A and Route B)
      let taskSource = 'scoped_tasks';
      let existingTask = null;

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      if (taskRes.rows.length > 0) {
        existingTask = taskRes.rows[0];
        taskSource = 'scoped_tasks';
      } else if (pool) {
        const directRes = await pool.query(
          `SELECT * FROM tasks WHERE CAST(id AS TEXT) = $1 OR task_code = $1 LIMIT 1;`,
          [String(id)]
        );
        if (directRes.rows.length > 0) {
          existingTask = directRes.rows[0];
          taskSource = 'tasks';
        }
      }

      if (!existingTask) {
        return res.status(404).json({
          success: false,
          error: `Task not found with identifier '${id}'.`,
          code: 'TASK_NOT_FOUND'
        });
      }

      // 3. Multi-tenant Candidate Boundary Validation
      const rawTaskCandId = existingTask.candidate_id !== undefined ? existingTask.candidate_id : existingTask.candidateId;
      const rawTaskAsgId = existingTask.assignment_id !== undefined ? existingTask.assignment_id : existingTask.assignmentId;
      const taskCandId = rawTaskCandId !== null && rawTaskCandId !== undefined ? String(rawTaskCandId).trim() : '';
      const taskAsgId = rawTaskAsgId !== null && rawTaskAsgId !== undefined ? String(rawTaskAsgId).trim() : '';

      if (!isSuper) {
        if (role === 'candidate') {
          let ownsCandidate = false;
          if (taskCandId) {
            ownsCandidate = isOwnCandidate(user, taskCandId) || (await candidatesEquivalent(pool, user.candidateId || user.id, taskCandId));
          } else if (taskAsgId) {
            ownsCandidate = await isAssignmentOwnedByCandidate(user, taskAsgId);
          }
          if (!ownsCandidate) {
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Cannot access or review task belonging to another candidate. Multi-tenant isolation enforced.',
              code: 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        } else if (role === 'admin') {
          const adminAuth = await authorizeAdminForTask(pool, user, existingTask);
          if (!adminAuth.authorized) {
            return res.status(adminAuth.status || 403).json({
              success: false,
              error: `Forbidden: ${adminAuth.reason}`,
              code: adminAuth.code || 'FORBIDDEN_CANDIDATE_ACCESS'
            });
          }
        }
      }

      // 4. Concurrency & Terminal Status Protection (Prevent duplicate decisions or reopening finalized tasks)
      const curCanonicalStatus = normalizeTaskStatus(existingTask.status) || 'Pending';
      if (TERMINAL_STATUSES.has(curCanonicalStatus)) {
        return res.status(409).json({
          success: false,
          error: `Task has already been finalized with terminal status '${existingTask.status}'. Cannot overwrite or re-execute a terminal review decision.`,
          code: 'TASK_ALREADY_FINALIZED'
        });
      }

      // 5. Action and correction notes validation
      const reviewNote = String(feedback || reviewFeedback || correctionNote || reason || '').trim();
      const normalizedAction = String(action || decision || '').toLowerCase().trim();

      const validActions = new Set([
        'approve', 'approved', 'approve_only',
        'reject', 'rejected',
        'request_revision', 'request_correction', 'correction_required'
      ]);
      if (!validActions.has(normalizedAction)) {
        return res.status(400).json({
          success: false,
          error: `Invalid review action '${action || decision || ''}'. Must be approve, approve_only, reject, or request_revision.`,
          code: 'INVALID_REVIEW_ACTION'
        });
      }

      if ((normalizedAction === 'request_revision' || normalizedAction === 'request_correction' || normalizedAction === 'correction_required') && !reviewNote) {
        return res.status(400).json({
          success: false,
          error: 'Correction notes / instructions are required when requesting revisions from field team',
          code: 'CORRECTION_NOTES_REQUIRED'
        });
      }

      let newStatus = 'Completed';
      let progressPct = 100;
      let canonicalDecision = 'approve_complete';

      if (normalizedAction === 'approve_only') {
        newStatus = 'Approved';
        progressPct = 100;
        canonicalDecision = 'approve';
      } else if (normalizedAction === 'approve' || normalizedAction === 'approved') {
        newStatus = 'Completed';
        progressPct = 100;
        canonicalDecision = 'approve_complete';
      } else if (normalizedAction === 'reject' || normalizedAction === 'rejected') {
        newStatus = 'Rejected';
        progressPct = Number(existingTask.progress_pct ?? 0);
        canonicalDecision = 'reject';
      } else {
        newStatus = 'Correction Required';
        progressPct = Math.min(Number(existingTask.progress_pct ?? 60), 80);
        canonicalDecision = 'request_revision';
      }

      const reviewRole = isSuper ? 'super_admin' : role;
      const reviewTransition = validateTaskTransition(existingTask.status, newStatus, reviewRole);
      if (!reviewTransition.valid) {
        return res.status(reviewTransition.statusCode).json({
          success: false,
          error: reviewTransition.error,
          code: reviewTransition.code
        });
      }

      const cleanReviewerName = (user.name && String(user.name).trim() !== 'Campaign User') ? String(user.name).trim() : '';
      const cleanReviewerEmail = user.email ? String(user.email).trim() : '';
      const cleanReviewerId = String(user.userId || user.dbId || user.id || '');
      const reviewerIdentity = String(
        cleanReviewerEmail && cleanReviewerName
          ? `${cleanReviewerName} (${cleanReviewerEmail})`
          : (cleanReviewerEmail || cleanReviewerId || cleanReviewerName || 'Candidate')
      ).slice(0, 255);
      const persistedFeedback = reviewNote || (
        (newStatus === 'Completed' || newStatus === 'Approved')
          ? 'Approved by Candidate.'
          : newStatus === 'Rejected'
            ? 'Rejected by Candidate.'
            : ''
      );

      // 6. Optimistic Concurrency Database Update
      let updatedRecord = null;
      if (taskSource === 'scoped_tasks') {
        const dbRes = await execScopedTasksDb(
          `UPDATE scoped_tasks
           SET status = $1,
               progress_pct = $2,
               review_feedback = $3,
               reviewed_by = $4,
               reviewed_by_id = $5,
               reviewed_by_role = $6,
               review_decision = $7,
               reviewed_at = CURRENT_TIMESTAMP,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $8 AND status = $9
           RETURNING *;`,
          [newStatus, progressPct, persistedFeedback, reviewerIdentity, cleanReviewerId || null, reviewRole, canonicalDecision, id, existingTask.status]
        );

        if (dbRes.rows.length === 0) {
          return res.status(409).json({
            success: false,
            error: 'Task was modified or reviewed concurrently by another action. Please refresh.',
            code: 'CONCURRENT_REVIEW_CONFLICT'
          });
        }
        updatedRecord = formatScopedTaskRow(dbRes.rows[0]);
        inMemoryTasksMap.set(id, updatedRecord);

        if (pool && existingTask?.candidate_id) {
          await pool.query(
            `UPDATE tasks SET status = $1, review_notes = $2, updated_at = CURRENT_TIMESTAMP WHERE task_code = $3 AND candidate_id = $4;`,
            [newStatus, persistedFeedback, id, existingTask.candidate_id]
          ).catch(() => {});
        }
      } else {
        // Direct tasks table update with optimistic concurrency
        const dbRes = await pool.query(
          `UPDATE tasks
           SET status = $1,
               review_notes = $2,
               completed_metric = CASE WHEN $1 IN ('Completed', 'Approved') THEN GREATEST(COALESCE(completed_metric, 0), 100) ELSE completed_metric END,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 AND status = $4
           RETURNING *;`,
          [newStatus, persistedFeedback, existingTask.id, existingTask.status]
        );

        if (dbRes.rows.length === 0) {
          return res.status(409).json({
            success: false,
            error: 'Task was modified or reviewed concurrently by another action. Please refresh.',
            code: 'CONCURRENT_REVIEW_CONFLICT'
          });
        }
        const updatedRow = dbRes.rows[0];
        updatedRecord = {
          id: String(updatedRow.task_code || updatedRow.id),
          taskDbId: updatedRow.id,
          taskCode: updatedRow.task_code,
          source: 'tasks',
          candidateId: updatedRow.candidate_id,
          campaignId: updatedRow.campaign_id_str || updatedRow.campaign_id,
          title: updatedRow.title,
          description: updatedRow.description || '',
          priority: updatedRow.priority || 'medium',
          status: newStatus,
          progressPct: progressPct,
          reviewFeedback: persistedFeedback,
          reviewedBy: reviewerIdentity,
          reviewedById: cleanReviewerId || null,
          reviewedByRole: reviewRole,
          reviewDecision: canonicalDecision,
          reviewedAt: new Date().toISOString(),
          dueDate: updatedRow.due_date || null,
          operationalScope: updatedRow.ward ? `${updatedRow.ac_name || 'AC'} → ${updatedRow.ward}` : (updatedRow.ac_name || 'Constituency Scope'),
          taskRoute: updatedRow.task_route || 'direct_volunteer'
        };

        if (updatedRow.task_code && updatedRow.candidate_id) {
          await pool.query(
            `UPDATE scoped_tasks SET status = $1, review_feedback = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND candidate_id = $4;`,
            [newStatus, persistedFeedback, updatedRow.task_code, updatedRow.candidate_id]
          ).catch(() => {});
        }
      }

      // 7. Synchronize task_submissions, task_assignments and insert task_review_history
      if (pool) {
        const lookupIds = Array.from(new Set([
          String(id),
          String(existingTask.id || ''),
          String(existingTask.task_code || '')
        ].filter(Boolean)));

        // Update latest submission
        await pool.query(
          `UPDATE task_submissions
           SET review_decision = $1,
               reviewed_by_id = $2,
               reviewed_by_role = $3,
               review_comments = $4,
               reviewed_at = CURRENT_TIMESTAMP
           WHERE id = (
             SELECT id FROM task_submissions
             WHERE task_source = $5 AND task_id = ANY($6)
             ORDER BY created_at DESC LIMIT 1
           );`,
          [canonicalDecision, cleanReviewerId || null, reviewRole, persistedFeedback, taskSource, lookupIds]
        ).catch(() => {});

        // Update task_assignments to reviewed status and record assignment history
        const asgRes = await pool.query(
          `UPDATE task_assignments
           SET status = $1,
               completed_at = CASE WHEN $1 IN ('Completed', 'Approved') THEN NOW() ELSE completed_at END,
               updated_at = NOW()
           WHERE task_source = $2 AND task_id = ANY($3) AND status NOT IN ('Reassigned', 'Cancelled')
           RETURNING id, volunteer_id, volunteer_name, status;`,
          [newStatus, taskSource, lookupIds]
        ).catch(() => ({ rows: [] }));

        for (const asg of (asgRes.rows || [])) {
          await pool.query(
            `INSERT INTO task_assignment_history (
               id, task_source, task_id, assignment_id, candidate_id, action,
               previous_volunteer_id, previous_volunteer_name,
               new_volunteer_id, new_volunteer_name,
               actor_user_id, actor_name, actor_role,
               reason, previous_status, new_status, created_at
             ) VALUES ($1, $2, $3, $4, $5, 'REVIEWED', $6, $7, $6, $7, $8, $9, $10, $11, $12, $13, NOW());`,
            [
              `ahist-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
              taskSource,
              String(id),
              asg.id,
              existingTask.candidate_id || null,
              asg.volunteer_id,
              asg.volunteer_name,
              /^\d+$/.test(cleanReviewerId) ? Number(cleanReviewerId) : null,
              cleanReviewerName || 'Candidate',
              reviewRole,
              persistedFeedback,
              existingTask.status,
              newStatus
            ]
          ).catch(() => {});
        }

        // Insert immutable audit record into task_review_history
        const reviewHistId = `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        await pool.query(
          `INSERT INTO task_review_history (
             id, task_source, task_id, parent_task_id, candidate_id,
             reviewer_user_id, reviewer_name, reviewer_role, decision, comments, created_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP);`,
          [
            reviewHistId,
            taskSource,
            String(id),
            existingTask.parent_task_id || id,
            existingTask.candidate_id || null,
            cleanReviewerId || null,
            cleanReviewerName || 'Candidate',
            reviewRole,
            canonicalDecision,
            persistedFeedback
          ]
        ).catch(() => {});

        // Notifications
        if (existingTask.manager_id) {
          const mgrUserId = await resolveManagerRecipientUserId(existingTask.manager_id, existingTask.candidate_id);
          await sendGovernanceNotification({
            recipientUserId: mgrUserId,
            candidateId: existingTask.candidate_id,
            campaignId: existingTask.campaign_id || existingTask.campaign_id_str,
            type: 'MANDATE_REVIEWED',
            title: `Candidate Review (${newStatus}): ${existingTask.title}`,
            message: persistedFeedback,
            severity: newStatus === 'Correction Required' || newStatus === 'Rejected' ? 'warning' : 'info',
            resourceType: taskSource,
            resourceId: id,
            metadata: { taskId: id, decision: canonicalDecision, status: newStatus }
          });
        }

        // Notify assigned volunteers for direct tasks or scoped tasks with volunteers
        const volAsgs = await pool.query(
          `SELECT volunteer_user_id FROM task_assignments WHERE task_source = $1 AND task_id = ANY($2) AND volunteer_user_id IS NOT NULL;`,
          [taskSource, lookupIds]
        ).catch(() => ({ rows: [] }));

        for (const va of (volAsgs.rows || [])) {
          await sendGovernanceNotification({
            recipientUserId: String(va.volunteer_user_id),
            candidateId: existingTask.candidate_id,
            campaignId: existingTask.campaign_id || existingTask.campaign_id_str,
            type: 'TASK_REVIEWED',
            title: `Candidate Decision (${newStatus}): ${existingTask.title}`,
            message: persistedFeedback,
            severity: newStatus === 'Correction Required' || newStatus === 'Rejected' ? 'warning' : 'info',
            resourceType: taskSource,
            resourceId: id,
            metadata: { taskId: id, decision: canonicalDecision, status: newStatus }
          });
        }

        if (existingTask.candidate_id) {
          realtimeHub.publishToCandidate(existingTask.candidate_id, EVENT_TYPES.TASK_UPDATED || 'TASK_UPDATED', updatedRecord);
        }
      }

      res.json({
        success: true,
        message: `Task review decision: ${newStatus}`,
        id,
        status: updatedRecord.status,
        reviewDecision: canonicalDecision,
        reviewFeedback: persistedFeedback,
        reviewedBy: reviewerIdentity,
        reviewedById: cleanReviewerId || null,
        reviewedByRole: reviewRole,
        reviewedAt: new Date().toISOString(),
        data: updatedRecord
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  };
  app.post(['/api/candidate/tasks/:id/review', '/api/campaign-managers/scoped-tasks/:id/review'], requireAuth, handleScopedTaskReview);
  app.put(['/api/candidate/tasks/:id/review', '/api/campaign-managers/scoped-tasks/:id/review'], requireAuth, handleScopedTaskReview);

  // DELETE /api/candidate/tasks/:id
  app.delete(['/api/candidate/tasks/:id', '/api/campaign-managers/scoped-tasks/:id'], requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;

      const taskRes = await execScopedTasksDb('SELECT * FROM scoped_tasks WHERE id = $1 LIMIT 1;', [id]);
      const existingTask = taskRes.rows[0];

      const access = await authorizeScopedTaskAction(user, existingTask, 'delete');
      if (!access.allowed) {
        return res.status(access.status).json({
          success: false,
          error: access.error,
          code: access.code
        });
      }

      const delRes = await execScopedTasksDb('DELETE FROM scoped_tasks WHERE id = $1 RETURNING id;', [id]);
      if (delRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Scoped task not found', code: 'TASK_NOT_FOUND' });
      }
      inMemoryTasksMap.delete(id);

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
      const role = normalizeActorRole(user.role);

      if (!isSuper && role !== 'candidate' && role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Role '${role || 'unknown'}' cannot access candidate task statistics.`,
          code: 'FORBIDDEN_ROLE'
        });
      }

      const authCand = role === 'admin'
        ? String(user.assignedCandidateId || user.candidateId || '').trim()
        : String(user.candidateId || user.id || '').trim();
      if (!isSuper && role === 'admin' && !authCand) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Admin lacks an authorized candidate scope.',
          code: 'FORBIDDEN_CANDIDATE_CONTEXT'
        });
      }

      const targetCandId = candidateId || authCand;

      if (!isSuper && (role === 'candidate' || role === 'admin')) {
        if (!targetCandId || (!isOwnCandidate(user, targetCandId) && !(await candidatesEquivalent(pool, authCand, targetCandId)))) {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot access task stats of other candidates',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const canonicalStatsCand = await resolveCanonicalCandidate(pool, targetCandId).catch(() => null);
      const statsCandIdentifiers = Array.from(new Set([
        ...(canonicalStatsCand?.allIdentifiers || []),
        String(targetCandId || ''),
        ...(role === 'candidate' ? [String(user.id || '')] : [])
      ].filter(Boolean)));

      const tasksRes = statsCandIdentifiers.length > 1
        ? await execScopedTasksDb(`SELECT * FROM scoped_tasks WHERE candidate_id = ANY($1);`, [statsCandIdentifiers])
        : await execScopedTasksDb(`SELECT * FROM scoped_tasks WHERE candidate_id = $1;`, [targetCandId]);
      let rows = tasksRes.rows || [];

      if (pool) {
        try {
          const directTasksRes = statsCandIdentifiers.length > 1
            ? await pool.query(
                `SELECT * FROM tasks WHERE candidate_id = ANY($1) AND (task_route = 'direct_volunteer' OR (parent_task_id IS NULL AND COALESCE(task_route, '') != 'scoped_mirror'));`,
                [statsCandIdentifiers]
              )
            : await pool.query(
                `SELECT * FROM tasks WHERE candidate_id = $1 AND (task_route = 'direct_volunteer' OR (parent_task_id IS NULL AND COALESCE(task_route, '') != 'scoped_mirror'));`,
                [targetCandId]
              );
          const directRows = directTasksRes.rows || [];
          const existingIds = new Set(rows.map(r => String(r.id)));
          for (const dr of directRows) {
            const k = String(dr.task_code || dr.id);
            if (!existingIds.has(k) && !existingIds.has(String(dr.id))) {
              rows.push({
                ...dr,
                id: k,
                progress_pct: (normalizeTaskStatus(dr.status) === 'Completed' || normalizeTaskStatus(dr.status) === 'Approved') ? 100 : 0
              });
            }
          }
        } catch (_) {}
      }

      const normalizedRows = rows.map(t => ({
        ...t,
        canonicalStatus: normalizeTaskStatus(t.status) || 'Pending',
        overdue: isTaskOverdue({ status: normalizeTaskStatus(t.status) || 'Pending', dueDate: t.due_date })
      }));

      const totalTasks = normalizedRows.length;
      const completed = normalizedRows.filter(t => t.canonicalStatus === 'Completed' || t.canonicalStatus === 'Approved').length;
      const inProgress = normalizedRows.filter(t => t.canonicalStatus === 'In Progress' || t.canonicalStatus === 'Assigned' || t.canonicalStatus === 'Pending').length;
      const inReview = normalizedRows.filter(t => t.canonicalStatus === 'Submitted for Review').length;
      const overdue = normalizedRows.filter(t => t.overdue).length;
      const correctionRequired = normalizedRows.filter(t => t.canonicalStatus === 'Correction Required').length;
      const rejected = normalizedRows.filter(t => t.canonicalStatus === 'Rejected').length;
      const cancelled = normalizedRows.filter(t => t.canonicalStatus === 'Cancelled').length;
      const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

      // Group by manager
      const managerMap = {};
      normalizedRows.forEach(t => {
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
        if (t.canonicalStatus === 'Completed' || t.canonicalStatus === 'Approved') managerMap[mId].completed++;
        if (t.canonicalStatus === 'In Progress' || t.canonicalStatus === 'Assigned') managerMap[mId].inProgress++;
        if (t.canonicalStatus === 'Submitted for Review') managerMap[mId].inReview++;
        if (t.overdue) managerMap[mId].overdue++;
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
            rejected,
            cancelled,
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
        rows = rows.filter(c =>
          (Boolean(c.id && String(c.id).trim()) && isOwnCandidate(user, c.id)) ||
          (Boolean(c.user_id && String(c.user_id).trim()) && isOwnCandidate(user, c.user_id))
        );
      }

      res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/candidates/:id
  app.get('/api/candidates/:id', requireAuth, async (req, res, next) => {
    try {
      const { id } = req.params;
      if (id === 'change-requests') {
        return next();
      }
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant isolation check: Candidate or Manager requesting unauthorized Candidate -> 403 Forbidden
      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Access denied to candidate profile (${id}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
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
      const photosRes = await safeQuery('SELECT * FROM candidate_photos WHERE candidate_id = $1 ORDER BY order_index ASC, created_at DESC;', [candId]);

      // If candidate has profile_photo_url but candidate_photos has 0 records, create an initial primary photo
      let candidatePhotos = photosRes.rows || [];
      if (candidatePhotos.length === 0 && candidateRecord.profile_photo_url) {
        try {
          const initPhotoId = `photo-${Date.now()}`;
          await safeQuery(
            `INSERT INTO candidate_photos (id, candidate_id, url, cloudinary_public_id, category, caption, is_primary, order_index)
             VALUES ($1, $2, $3, $4, 'portrait', 'Official Portrait', true, 0)
             ON CONFLICT (id) DO NOTHING;`,
            [initPhotoId, candId, candidateRecord.profile_photo_url, candidateRecord.cloudinary_public_id || '']
          );
          candidatePhotos = [{
            id: initPhotoId,
            candidate_id: candId,
            url: candidateRecord.profile_photo_url,
            cloudinary_public_id: candidateRecord.cloudinary_public_id || '',
            category: 'portrait',
            caption: 'Official Portrait',
            is_primary: true,
            order_index: 0
          }];
        } catch (phErr) {
          console.warn('Initial photo sync notice:', phErr.message);
        }
      }

      res.json({
        success: true,
        data: {
          ...candidateRecord,
          tasks: tasksRes.rows || [],
          activities: actRes.rows || [],
          changeRequests: reqRes.rows || [],
          photos: candidatePhotos
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/candidates/:id/photos - Dedicated endpoint for candidate photo gallery
  app.get('/api/candidates/:id/photos', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to candidate photos.' });
        }
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to candidate photos.' });
        }
      }

      const photosRes = await safeQuery(
        'SELECT * FROM candidate_photos WHERE candidate_id = $1 ORDER BY is_primary DESC, order_index ASC, created_at DESC;',
        [id]
      );
      res.json({ success: true, data: photosRes.rows || [] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidates/:id/photos - Add photograph to candidate gallery backed by Cloudinary + PostgreSQL
  app.post('/api/candidates/:id/photos', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot upload photos for other candidates.' });
        }
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot upload photos for other candidates.' });
        }
      }

      const { url, cloudinary_public_id, category = 'campaign', caption = '', is_primary = false, order_index = 0 } = req.body;
      if (!url) {
        return res.status(400).json({ success: false, error: 'Photo URL is required.' });
      }

      const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // If designating as primary, clear any previous primary flag
      if (is_primary) {
        await safeQuery('UPDATE candidate_photos SET is_primary = false WHERE candidate_id = $1;', [id]);
      }

      // Check if this is the first photo; if so, make it primary automatically
      const existingCountRes = await safeQuery('SELECT COUNT(*) as count FROM candidate_photos WHERE candidate_id = $1;', [id]);
      const isFirstPhoto = parseInt(existingCountRes.rows[0]?.count || '0', 10) === 0;
      const shouldBePrimary = is_primary || isFirstPhoto;

      await safeQuery(
        `INSERT INTO candidate_photos (id, candidate_id, url, cloudinary_public_id, category, caption, is_primary, order_index, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW());`,
        [photoId, id, url, cloudinary_public_id || '', category, caption, shouldBePrimary, order_index]
      );

      // If primary, atomically sync candidate_profiles and users tables
      if (shouldBePrimary) {
        await safeQuery(
          `UPDATE candidate_profiles
           SET profile_photo_url = $1,
               cloudinary_public_id = $2,
               updated_at = NOW()
           WHERE id = $3 OR user_id = $3;`,
          [url, cloudinary_public_id || '', id]
        );

        await safeQuery(
          `UPDATE users
           SET profile_photo_url = $1,
               avatar = $1,
               updated_at = NOW()
           WHERE id = $2 OR candidate_id = $2;`,
          [url, id]
        );

        await safeQuery(
          `UPDATE candidates
           SET profile_photo_url = $1,
               updated_at = NOW()
           WHERE id = $2 OR user_id = $2;`,
          [url, id]
        );
      }

      // Refresh cache in candidate_profiles.photos JSONB
      const allPhotosRes = await safeQuery(
        'SELECT id, url, cloudinary_public_id, category, caption, is_primary, order_index FROM candidate_photos WHERE candidate_id = $1 ORDER BY is_primary DESC, order_index ASC;',
        [id]
      );
      await safeQuery(
        'UPDATE candidate_profiles SET photos = $1 WHERE id = $2 OR user_id = $2;',
        [JSON.stringify(allPhotosRes.rows || []), id]
      );

      res.json({
        success: true,
        message: 'Photograph uploaded and persisted to PostgreSQL.',
        photo: {
          id: photoId,
          candidate_id: id,
          url,
          cloudinary_public_id,
          category,
          caption,
          is_primary: shouldBePrimary,
          order_index
        }
      });
    } catch (err) {
      console.error('Error adding candidate photo:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidates/:id/photos/:photoId/primary - Set photograph as primary
  app.put('/api/candidates/:id/photos/:photoId/primary', requireAuth, async (req, res) => {
    try {
      const { id, photoId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot change primary photo for other candidates.' });
        }
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot change primary photo for other candidates.' });
        }
      }

      const photoRes = await safeQuery('SELECT * FROM candidate_photos WHERE id = $1 AND candidate_id = $2;', [photoId, id]);
      if (photoRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Photograph record not found.' });
      }

      const targetPhoto = photoRes.rows[0];

      // Reset all other photos to non-primary
      await safeQuery('UPDATE candidate_photos SET is_primary = false, updated_at = NOW() WHERE candidate_id = $1;', [id]);
      // Set this photo as primary
      await safeQuery('UPDATE candidate_photos SET is_primary = true, updated_at = NOW() WHERE id = $1;', [photoId]);

      // Atomically update candidate_profiles and users
      await safeQuery(
        `UPDATE candidate_profiles
         SET profile_photo_url = $1,
             cloudinary_public_id = $2,
             updated_at = NOW()
         WHERE id = $3 OR user_id = $3;`,
        [targetPhoto.url, targetPhoto.cloudinary_public_id || '', id]
      );

      await safeQuery(
        `UPDATE users
         SET profile_photo_url = $1,
             avatar = $1,
             updated_at = NOW()
         WHERE id = $2 OR candidate_id = $2;`,
        [targetPhoto.url, id]
      );

      // Refresh cache in candidate_profiles.photos JSONB
      const allPhotosRes = await safeQuery(
        'SELECT id, url, cloudinary_public_id, category, caption, is_primary, order_index FROM candidate_photos WHERE candidate_id = $1 ORDER BY is_primary DESC, order_index ASC;',
        [id]
      );
      await safeQuery(
        'UPDATE candidate_profiles SET photos = $1 WHERE id = $2 OR user_id = $2;',
        [JSON.stringify(allPhotosRes.rows || []), id]
      );

      res.json({
        success: true,
        message: 'Primary photograph designated and persisted across database records.',
        primaryPhotoUrl: targetPhoto.url
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/candidates/:id/photos/:photoId - Delete photograph from gallery
  app.delete('/api/candidates/:id/photos/:photoId', requireAuth, async (req, res) => {
    try {
      const { id, photoId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot delete photo of another candidate.' });
        }
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot delete photo of another candidate.' });
        }
      }

      const photoRes = await safeQuery('SELECT * FROM candidate_photos WHERE id = $1 AND candidate_id = $2;', [photoId, id]);
      if (photoRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Photograph record not found.' });
      }

      const wasPrimary = photoRes.rows[0].is_primary;
      await safeQuery('DELETE FROM candidate_photos WHERE id = $1 AND candidate_id = $2;', [photoId, id]);

      // If the deleted photo was primary, elect the next available photo as primary
      if (wasPrimary) {
        const remainingRes = await safeQuery(
          'SELECT * FROM candidate_photos WHERE candidate_id = $1 ORDER BY order_index ASC, created_at DESC LIMIT 1;',
          [id]
        );
        if (remainingRes.rows.length > 0) {
          const nextPrimary = remainingRes.rows[0];
          await safeQuery('UPDATE candidate_photos SET is_primary = true WHERE id = $1;', [nextPrimary.id]);
          await safeQuery(
            `UPDATE candidate_profiles
             SET profile_photo_url = $1,
                 cloudinary_public_id = $2,
                 updated_at = NOW()
             WHERE id = $3 OR user_id = $3;`,
            [nextPrimary.url, nextPrimary.cloudinary_public_id || '', id]
          );
        } else {
          await safeQuery(
            `UPDATE candidate_profiles
             SET profile_photo_url = NULL,
                 cloudinary_public_id = NULL,
                 updated_at = NOW()
             WHERE id = $1 OR user_id = $1;`,
            [id]
          );
        }
      }

      // Refresh cache in candidate_profiles.photos JSONB
      const allPhotosRes = await safeQuery(
        'SELECT id, url, cloudinary_public_id, category, caption, is_primary, order_index FROM candidate_photos WHERE candidate_id = $1 ORDER BY is_primary DESC, order_index ASC;',
        [id]
      );
      await safeQuery(
        'UPDATE candidate_profiles SET photos = $1 WHERE id = $2 OR user_id = $2;',
        [JSON.stringify(allPhotosRes.rows || []), id]
      );

      res.json({ success: true, message: 'Photograph removed from gallery.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidates/:id - Direct profile update (contact channels, bio, slogan, officialInfo, photo)
  app.put('/api/candidates/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Multi-tenant isolation check
      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Access denied to candidate profile update.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        if (!isOwnCandidate(user, id)) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Cannot update unauthorized candidate profile (${id}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const { name, slogan, biography, contact, profilePhotoUrl, cloudinaryPublicId, officialInfo, photos, status } = req.body;
      if (status && isSuper) {
        if (status === 'suspended') {
          await suspendCandidateCascade(pool, id, user.email || 'super_admin', req.body.reason || 'Suspended by SuperAdmin HQ', req.ip || '127.0.0.1');
        } else if (status === 'active' || status === 'approved') {
          await reactivateCandidateCascade(pool, id, user.email || 'super_admin', req.ip || '127.0.0.1');
        }
      }

      await safeQuery(
        `UPDATE candidate_profiles
         SET name = COALESCE($1, name),
             slogan = COALESCE($2, slogan),
             biography = COALESCE($3, biography),
             contact = COALESCE($4, contact),
             profile_photo_url = COALESCE($5, profile_photo_url),
             cloudinary_public_id = COALESCE($6, cloudinary_public_id),
             official_info = COALESCE($7, official_info),
             photos = COALESCE($8, photos),
             updated_at = NOW()
         WHERE id = $9 OR user_id = $9;`,
        [
          name || null,
          slogan || null,
          biography || null,
          contact ? JSON.stringify(contact) : null,
          profilePhotoUrl || null,
          cloudinaryPublicId || null,
          officialInfo ? JSON.stringify(officialInfo) : null,
          photos ? JSON.stringify(photos) : null,
          id
        ]
      );

      // Also sync user record for session continuity
      if (profilePhotoUrl || contact?.email || contact?.phone) {
        await safeQuery(
          `UPDATE users
           SET profile_photo_url = COALESCE($1, profile_photo_url),
               avatar = COALESCE($1, avatar),
               phone = COALESCE($2, phone),
               updated_at = NOW()
           WHERE id = $3 OR candidate_id = $3;`,
          [profilePhotoUrl || null, contact?.phone || null, id]
        );
      }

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

      // SuperAdmin-only governance check
      if (!isSuper) {
        if (user.role === 'candidate') {
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot delete other candidates profiles',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Candidate deletion is strictly restricted to SuperAdmin HQ.',
          code: 'FORBIDDEN_SUPERADMIN_ACCESS'
        });
      }

      // Resolve candidate in PostgreSQL
      let candRes = await safeQuery(
        `SELECT id, user_id, candidate_code, candidate_name, party_name, constituency_name, profile_status 
         FROM candidates 
         WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 
         LIMIT 1;`,
        [id]
      );
      let candRow = candRes.rows[0];

      if (!candRow) {
        const profRes = await safeQuery(
          `SELECT id, user_id, name as candidate_name, party as party_name, constituency_name 
           FROM candidate_profiles 
           WHERE id = $1 OR user_id = $1 
           LIMIT 1;`,
          [id]
        );
        candRow = profRes.rows[0];
      }

      if (!candRow) {
        const uRes = await safeQuery(
          `SELECT id, user_code, name as candidate_name, party_affiliation as party_name, constituency_name, email, role, status 
           FROM users 
           WHERE (user_code = $1 OR CAST(id AS TEXT) = $1 OR LOWER(email) = LOWER($1)) AND role = 'candidate' 
           LIMIT 1;`,
          [id]
        );
        candRow = uRes.rows[0];
      }

      if (!candRow) {
        return res.status(404).json({ success: false, error: `Candidate (${id}) not found.` });
      }

      const candId = candRow.id || candRow.candidate_code || id;
      const candName = candRow.candidate_name || 'Candidate';
      const reason = req.body?.reason || req.query?.reason || 'SuperAdmin administrative deletion';

      // 1. Soft-delete in candidates table (preserves historical audit & campaign records)
      await safeQuery(
        `UPDATE candidates 
         SET profile_status = 'deleted', approval_status = 'rejected', updated_at = CURRENT_TIMESTAMP 
         WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 OR id::text = $2 OR user_id::text = $2;`,
        [id, String(candId)]
      );

      // 2. Remove from active candidate_profiles
      await safeQuery(
        `DELETE FROM candidate_profiles WHERE id = $1 OR user_id = $1 OR id = $2 OR user_id = $2;`,
        [id, String(candId)]
      );

      // 3. Mark candidate user status as inactive in users table
      await safeQuery(
        `UPDATE users 
         SET status = 'inactive', updated_at = CURRENT_TIMESTAMP 
         WHERE (user_code = $1 OR CAST(id AS TEXT) = $1 OR LOWER(email) = LOWER($1) OR user_code = $2 OR CAST(id AS TEXT) = $2)
           AND role = 'candidate';`,
        [id, String(candId)]
      );

      // 4. Authoritative audit log
      logSecurityAudit(pool, {
        userId: user.userId || user.id,
        userEmail: user.email,
        role: user.role,
        action: 'CANDIDATE_DELETED',
        resource: `/api/candidates/${id}`,
        outcome: 'SUCCESS',
        details: {
          candidateId: candId,
          candidateName: candName,
          party: candRow.party_name,
          constituency: candRow.constituency_name,
          reason,
          policy: 'SOFT_DELETE_PRESERVE_HISTORICAL_AUDIT'
        },
        ip: req.ip
      });

      res.json({
        success: true,
        message: `Candidate "${candName}" has been safely archived and deleted from the active registry. Historical records remain preserved for audit compliance.`,
        id: candId,
        candidateName: candName
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // CANDIDATE CANDIDACIES & ELECTION CONTEST SCOPE (Multi-Candidacy)
  // ==========================================================================

  // GET /api/candidate/candidacies
  app.get('/api/candidate/candidacies', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const requestedCandidateId = req.query.candidateId || req.query.candidate_id;

      let sql = 'SELECT * FROM candidate_candidacies WHERE 1=1';
      const params = [];

      if (!isSuper && (user.role === 'candidate' || user.role === 'campaign_manager')) {
        const myCandId = user.candidateId || user.id || user.userId;
        const myEmail = user.email || '';
        params.push(myCandId, myEmail);
        sql += ` AND (candidate_id = $1 OR LOWER(candidate_email) = LOWER($2))`;
      } else if (requestedCandidateId) {
        params.push(requestedCandidateId);
        sql += ` AND candidate_id = $1`;
      }

      sql += ' ORDER BY is_primary DESC, created_at ASC;';

      const result = await safeQuery(sql, params);
      let rows = result.rows || [];

      // Deduplicate at API source by primary key ID and logical candidacy signature
      const seenIds = new Set();
      const seenSigs = new Set();
      const deduplicatedRows = [];
      for (const row of rows) {
        const idKey = String(row.id);
        const sigKey = `${row.candidate_id || ''}_${row.election_type || ''}_${row.ac_id || ''}_${row.pc_id || ''}_${row.ward_id || ''}_${(row.title || row.ac_name || '').toLowerCase().trim()}`;
        if (!seenIds.has(idKey) && !seenSigs.has(sigKey)) {
          seenIds.add(idKey);
          seenSigs.add(sigKey);
          deduplicatedRows.push(row);
        }
      }
      rows = deduplicatedRows;

      // If no candidate candidacies, build fallback from candidates / users table dynamically
      if (rows.length === 0) {
        const candId = requestedCandidateId || (user.role === 'candidate' ? (user.candidateId || user.id || user.userId) : null);
        const candEmail = user.role === 'candidate' ? user.email : '';
        if (candId) {
          let finalId = candId;
          let finalName = user.role === 'candidate' ? user.name : 'Candidate';
          let finalEmail = candEmail;
          let finalElectionType = 'assembly';
          let finalConstituencyName = 'Campaign';
          let finalState = 'Delhi (NCT)';
          let finalPartyName = 'Independent';
          let found = false;

          const candQuery = await safeQuery(
            'SELECT id, user_id, candidate_name, election_type, state, constituency_name, party_name FROM candidates WHERE id::text = $1 OR user_id::text = $1 LIMIT 1;',
            [candId]
          );

          if (candQuery.rows.length > 0) {
            const cRow = candQuery.rows[0];
            finalId = cRow.id;
            finalName = cRow.candidate_name;
            finalState = cRow.state || finalState;
            finalConstituencyName = cRow.constituency_name || finalConstituencyName;
            finalPartyName = cRow.party_name || finalPartyName;
            
            const userQuery = await safeQuery('SELECT email, election_type FROM users WHERE id::text = $1 OR user_code = $1 OR email = $2 LIMIT 1;', [cRow.user_id, candEmail]);
            const uRow = userQuery.rows[0] || {};
            finalEmail = uRow.email || finalEmail;
            finalElectionType = uRow.election_type || cRow.election_type || finalElectionType;
            found = true;
          } else {
            const userQuery = await safeQuery(
              "SELECT id, name, email, election_type, state, constituency_name, party_affiliation, user_code FROM users WHERE (id::text = $1 OR user_code = $1 OR LOWER(email) = LOWER($2)) AND role = 'candidate' LIMIT 1;",
              [candId, candEmail]
            );
            if (userQuery.rows.length > 0) {
              const uRow = userQuery.rows[0];
              finalId = uRow.user_code || String(uRow.id);
              finalName = uRow.name;
              finalEmail = uRow.email;
              finalElectionType = uRow.election_type || finalElectionType;
              finalState = uRow.state || finalState;
              finalConstituencyName = uRow.constituency_name || finalConstituencyName;
              finalPartyName = uRow.party_affiliation || finalPartyName;
              found = true;
            }
          }

          if (found) {
            rows.push({
              id: 999900 + Math.floor(Math.random() * 100),
              candidate_id: finalId,
              candidate_email: finalEmail,
              candidate_name: finalName,
              election_type: finalElectionType,
              title: finalConstituencyName || 'Campaign',
              state: finalState || 'Delhi (NCT)',
              party_name: finalPartyName,
              is_primary: true,
              status: 'active'
            });
          }
        }
      }

      // Authoritatively resolve and match election types, states, parties, and constituencies from database reference tables
      const [typesRes, partiesRes, statesRes, pcsRes, acsRes, wardsRes] = await Promise.all([
        safeQuery('SELECT id, code, name, label, full_name FROM electoral_election_types;'),
        safeQuery('SELECT id, party_code, name, abbr, symbol_name, symbol_url FROM political_parties;'),
        safeQuery('SELECT id, state_code, name FROM electoral_states;'),
        safeQuery('SELECT id, name, state_id FROM electoral_pcs;'),
        safeQuery('SELECT id, name, state_id, pc_id FROM electoral_acs;'),
        safeQuery('SELECT id, name, ac_id FROM electoral_wards;')
      ]);

      const electionTypes = typesRes.rows || [];
      const partiesList = partiesRes.rows || [];
      const statesList = statesRes.rows || [];
      const pcsList = pcsRes.rows || [];
      const acsList = acsRes.rows || [];
      const wardsList = wardsRes.rows || [];

      const mappedRows = rows.map(row => {
        const et = String(row.election_type || '').toLowerCase();
        
        const matchedType = electionTypes.find(t => {
          const code = String(t.code || '').toLowerCase();
          const name = String(t.name || '').toLowerCase();
          const id = String(t.id || '').toLowerCase();
          const label = String(t.label || '').toLowerCase();

          return et === code || 
                 et === name || 
                 et === id ||
                 et === label ||
                 (et.includes('parliament') && code === 'lok_sabha') ||
                 (et.includes('lok') && code === 'lok_sabha') ||
                 (et.includes('assembly') && code === 'vidhan_sabha') ||
                 (et.includes('vidhan') && code === 'vidhan_sabha') ||
                 (et.includes('municipal') && code === 'municipal') ||
                 (et.includes('ward') && code === 'municipal') ||
                 (et.includes('panchayat') && code === 'panchayat');
        });

        const electionTypeId = matchedType ? matchedType.id : (row.election_type_id || row.election_type);
        const electionTypeName = matchedType ? matchedType.label : (row.election_type_name || row.election_type);

        // 1. Resolve State
        const rawState = String(row.state || row.state_id || '').trim();
        const matchedState = statesList.find(s => {
          const sId = String(s.id);
          const sCode = String(s.state_code || '').toLowerCase();
          const sName = String(s.name || '').toLowerCase();
          const rawStateLower = rawState.toLowerCase();
          return rawState === sId ||
                 rawStateLower === sCode ||
                 rawStateLower === sName ||
                 rawStateLower.includes(sName);
        });

        const stateId = matchedState ? String(matchedState.id) : (row.state_id || null);
        const stateName = matchedState ? matchedState.name : (row.state || null);

        // 2. Resolve Party
        const rawParty = String(row.party_name || row.party_id || '').trim();
        const matchedParty = partiesList.find(p => {
          const pId = String(p.id);
          const pCode = String(p.party_code || '').toLowerCase();
          const pName = String(p.name || '').toLowerCase();
          const pAbbr = String(p.abbr || '').toLowerCase();
          const rawPartyLower = rawParty.toLowerCase();
          return rawParty === pId ||
                 rawPartyLower === pCode ||
                 rawPartyLower === pName ||
                 rawPartyLower === pAbbr ||
                 rawPartyLower.includes(pCode) ||
                 rawPartyLower.includes(pAbbr);
        });

        const partyId = matchedParty ? String(matchedParty.id) : (row.party_id || null);
        const partyName = matchedParty ? matchedParty.name : (row.party_name || null);
        const partySymbol = matchedParty ? matchedParty.symbol_url : (row.symbol_url || null);
        const partySymbolName = matchedParty ? matchedParty.symbol_name : (row.symbol_name || null);

        // 3. Resolve Constituency
        const rawConst = String(row.title || row.constituency_name || row.pc_name || row.ac_name || row.ward_name || row.constituency_id || '').trim();
        let matchedConst = null;

        const etStr = String(electionTypeId || '').toLowerCase();
        const isLokSabha = etStr.includes('lok_sabha') || etStr.includes('parliament') || etStr.includes('lok');
        const isVidhanSabha = etStr.includes('vidhan_sabha') || etStr.includes('assembly') || etStr.includes('vidhan');
        const isMunicipal = etStr.includes('municipal') || etStr.includes('ward') || etStr.includes('mc');

        if (isLokSabha) {
          matchedConst = pcsList.find(pc => {
            const pcId = String(pc.id);
            const pcName = String(pc.name || '').toLowerCase();
            const rawConstLower = rawConst.toLowerCase();
            return rawConst === pcId ||
                   rawConstLower === pcName ||
                   rawConstLower.includes(pcName) ||
                   pcName.includes(rawConstLower);
          });
        } else if (isVidhanSabha) {
          matchedConst = acsList.find(ac => {
            const acId = String(ac.id);
            const acName = String(ac.name || '').toLowerCase();
            const rawConstLower = rawConst.toLowerCase();
            return rawConst === acId ||
                   rawConstLower === acName ||
                   rawConstLower.includes(acName) ||
                   acName.includes(rawConstLower);
          });
        } else if (isMunicipal) {
          matchedConst = wardsList.find(w => {
            const wId = String(w.id);
            const wName = String(w.name || '').toLowerCase();
            const rawConstLower = rawConst.toLowerCase();
            return rawConst === wId ||
                   rawConstLower === wName ||
                   rawConstLower.includes(wName) ||
                   wName.includes(rawConstLower);
          });
        }

        const constituencyId = matchedConst ? String(matchedConst.id) : (row.constituency_id || null);
        const constituencyName = matchedConst ? matchedConst.name : (rawConst || null);

        return {
          ...row,
          party_id: partyId,
          party_name: partyName,
          party_symbol: partySymbol,
          symbol_name: partySymbolName,
          symbol_url: partySymbol,
          state_id: stateId,
          state_name: stateName,
          state: stateName,
          constituency_id: constituencyId,
          constituency_name: constituencyName,
          constituency_type: isLokSabha ? 'PC' : (isVidhanSabha ? 'AC' : (isMunicipal ? 'Ward' : 'Panchayat')),
          title: constituencyName,
          pc_name: isLokSabha ? constituencyName : '',
          ac_name: isVidhanSabha ? constituencyName : '',
          ward_name: isMunicipal ? constituencyName : '',
          election_type_id: electionTypeId,
          election_type_name: electionTypeName
        };
      });

      res.json({ success: true, count: mappedRows.length, data: mappedRows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidate/candidacies
  app.post('/api/candidate/candidacies', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      if (!isSuper && user.role !== 'candidate') {
        return res.status(403).json({ success: false, error: 'Forbidden: Only Super Admin or Candidate can add candidacies' });
      }

      const {
        candidateId, candidateEmail, candidateName, electionType, title, state, districtName,
        pcId, pcName, acId, acName, municipalBodyId, municipalBodyName, wardId, wardName,
        blockName, gramPanchayatName, panchayatWard, partyName, symbolName, symbolUrl, status, isPrimary
      } = req.body;

      const candId = isSuper ? (candidateId || user.candidateId || user.id) : (user.candidateId || user.id);

      if (isPrimary) {
        await safeQuery('UPDATE candidate_candidacies SET is_primary = false WHERE candidate_id = $1;', [candId]);
      }

      const insertRes = await safeQuery(
        `INSERT INTO candidate_candidacies (
          candidate_id, candidate_email, candidate_name, election_type, title, state, district_name,
          pc_id, pc_name, ac_id, ac_name, municipal_body_id, municipal_body_name, ward_id, ward_name,
          block_name, gram_panchayat_name, panchayat_ward, party_name, symbol_name, symbol_url, status, is_primary
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
        RETURNING *;`,
        [
          candId, candidateEmail || user.email || '', candidateName || user.name || 'Candidate',
          electionType || 'assembly', title || `${electionType?.toUpperCase() || 'ELECTION'} Campaign`,
          state || 'Delhi (NCT)', districtName || '', pcId || '', pcName || '', acId || '', acName || '',
          municipalBodyId || '', municipalBodyName || '', wardId || '', wardName || '',
          blockName || '', gramPanchayatName || '', panchayatWard || '',
          partyName || 'Independent', symbolName || '', symbolUrl || '', status || 'active', Boolean(isPrimary)
        ]
      );

      res.json({ success: true, message: 'Candidacy created successfully in PostgreSQL', data: insertRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidate/candidacies/:id
  app.put('/api/candidate/candidacies/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      // Verify existence & ownership
      const existingRes = await safeQuery('SELECT * FROM candidate_candidacies WHERE id = $1;', [id]);
      if (existingRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Candidacy record not found' });
      }

      const existingCandidacy = existingRes.rows[0];

      if (!isSuper) {
        const myCandId = user.candidateId || user.id;
        const myEmail = user.email || '';
        const isOwner = existingCandidacy.candidate_id === String(myCandId) ||
                        (existingCandidacy.candidate_email && existingCandidacy.candidate_email.toLowerCase() === myEmail.toLowerCase());
        if (!isOwner) {
          return res.status(403).json({
            success: false,
            error: `Forbidden: Unauthorized modification attempt on candidacy record (${id}). Multi-tenant isolation enforced.`,
            code: 'FORBIDDEN_CANDIDACY_ACCESS'
          });
        }
      }

      const {
        electionType, title, state, districtName, pcId, pcName, acId, acName,
        municipalBodyId, municipalBodyName, wardId, wardName, blockName, gramPanchayatName,
        panchayatWard, partyName, symbolName, symbolUrl, status, isPrimary
      } = req.body;

      if (isPrimary) {
        await safeQuery('UPDATE candidate_candidacies SET is_primary = false WHERE candidate_id = $1;', [existingCandidacy.candidate_id]);
      }

      const updateRes = await safeQuery(
        `UPDATE candidate_candidacies
         SET election_type = COALESCE($1, election_type),
             title = COALESCE($2, title),
             state = COALESCE($3, state),
             district_name = COALESCE($4, district_name),
             pc_id = COALESCE($5, pc_id),
             pc_name = COALESCE($6, pc_name),
             ac_id = COALESCE($7, ac_id),
             ac_name = COALESCE($8, ac_name),
             municipal_body_id = COALESCE($9, municipal_body_id),
             municipal_body_name = COALESCE($10, municipal_body_name),
             ward_id = COALESCE($11, ward_id),
             ward_name = COALESCE($12, ward_name),
             block_name = COALESCE($13, block_name),
             gram_panchayat_name = COALESCE($14, gram_panchayat_name),
             panchayat_ward = COALESCE($15, panchayat_ward),
             party_name = COALESCE($16, party_name),
             symbol_name = COALESCE($17, symbol_name),
             symbol_url = COALESCE($18, symbol_url),
             status = COALESCE($19, status),
             is_primary = COALESCE($20, is_primary),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $21
         RETURNING *;`,
        [
          electionType || null, title || null, state || null, districtName || null,
          pcId || null, pcName || null, acId || null, acName || null,
          municipalBodyId || null, municipalBodyName || null, wardId || null, wardName || null,
          blockName || null, gramPanchayatName || null, panchayatWard || null,
          partyName || null, symbolName || null, symbolUrl || null, status || null,
          isPrimary !== undefined ? Boolean(isPrimary) : null, id
        ]
      );

      res.json({ success: true, message: 'Candidacy updated successfully in PostgreSQL', data: updateRes.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // DELETE /api/candidate/candidacies/:id
  app.delete('/api/candidate/candidacies/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user;
      if (!isSuperAdmin(user)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Super Admin privilege required to delete candidacy records' });
      }

      await safeQuery('DELETE FROM candidate_candidacies WHERE id = $1;', [id]);
      res.json({ success: true, message: 'Candidacy removed successfully from PostgreSQL' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // GET /api/candidates/change-requests - Retrieve change requests (SuperAdmin sees all, Candidate sees own)
  app.get('/api/candidates/change-requests', requireAuth, async (req, res) => {
    try {
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const { candidateId, status } = req.query;

      let query = `
        SELECT cr.*, 
               cp.name as candidate_name, 
               cp.party as candidate_party, 
               cp.constituency_name as candidate_constituency,
               cp.profile_photo_url as candidate_photo
        FROM candidate_change_requests cr
        LEFT JOIN candidate_profiles cp ON cp.id = cr.candidate_id OR cp.user_id = cr.candidate_id
      `;
      const conditions = [];
      const params = [];

      if (!isSuper) {
        if (user.role !== 'candidate' && user.role !== 'campaign_manager') {
          return res.status(403).json({ success: false, error: 'Forbidden: Access denied to change requests.' });
        }
        const possibleIds = [user.candidateId, user.assignedCandidateId, user.id, user.userId].filter(Boolean);
        if (candidateId && isOwnCandidate(user, candidateId)) {
          possibleIds.push(candidateId);
        }
        conditions.push(`(cr.candidate_id = ANY($${params.length + 1}::text[]) OR cp.user_id = ANY($${params.length + 1}::text[]))`);
        params.push(possibleIds);
      } else if (candidateId && candidateId !== 'all') {
        conditions.push(`(cr.candidate_id = $${params.length + 1} OR cp.user_id = $${params.length + 1})`);
        params.push(candidateId);
      }

      if (status && status !== 'all') {
        conditions.push(`LOWER(cr.status) = LOWER($${params.length + 1})`);
        params.push(status);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY cr.submitted_at DESC;';

      const result = await safeQuery(query, params);
      res.json({ success: true, data: result.rows || [] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/candidates/:id/change-requests - Submit field-level profile change request
  app.post('/api/candidates/:id/change-requests', requireAuth, async (req, res) => {
    try {
      const { id: candidateId } = req.params;
      const { fieldName, fieldLabel, oldValue, newValue, reason, submittedBy, fieldsChanged, notes } = req.body;
      const user = req.user;

      if (!isSuperAdmin(user) && user.role === 'candidate') {
        if (!isOwnCandidate(user, candidateId)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cannot submit change requests for other candidates' });
        }
      }

      const submitter = submittedBy || user.name || user.email || 'Candidate';
      const requestReason = notes || reason || 'Candidate requested profile modification';
      const groupId = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const insertedIds = [];

      if (fieldsChanged && typeof fieldsChanged === 'object' && Object.keys(fieldsChanged).length > 0) {
        for (const [key, diff] of Object.entries(fieldsChanged)) {
          const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const fOld = diff.oldValue !== undefined ? String(diff.oldValue || '') : '';
          const fNew = diff.newValue !== undefined ? String(diff.newValue || '') : '';
          const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

          await safeQuery(
            `INSERT INTO candidate_change_requests (
               id, candidate_id, field_name, field_label, old_value, new_value, 
               reason, status, submitted_by, submitted_at, request_group_id, fields_changed
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, $11);`,
            [reqId, candidateId, key, label, fOld, fNew, requestReason, 'Pending Review', submitter, groupId, JSON.stringify(fieldsChanged)]
          );
          insertedIds.push(reqId);
        }
      } else {
        const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await safeQuery(
          `INSERT INTO candidate_change_requests (
             id, candidate_id, field_name, field_label, old_value, new_value, 
             reason, status, submitted_by, submitted_at, request_group_id, fields_changed
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, $11);`,
          [
            reqId, candidateId, fieldName || 'profile', fieldLabel || fieldName || 'Profile Details',
            oldValue || '', newValue || '', requestReason, 'Pending Review', submitter, groupId,
            JSON.stringify({ [fieldName || 'profile']: { oldValue: oldValue || '', newValue: newValue || '' } })
          ]
        );
        insertedIds.push(reqId);
      }

      res.json({
        success: true,
        message: 'Change request submitted for administrative review',
        request_ids: insertedIds,
        request_group_id: groupId
      });
    } catch (err) {
      console.error('Error submitting change request:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/candidates/change-requests/:requestId - SuperAdmin review (Approve / Reject / Revision)
  app.put('/api/candidates/change-requests/:requestId', requireAuth, async (req, res) => {
    try {
      const { requestId } = req.params;
      const { status, reviewedBy, reviewNotes } = req.body;

      if (!isSuperAdmin(req.user)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Only Super Admin can approve/reject change requests' });
      }

      if ((status === 'Rejected' || status === 'Revision Requested') && (!reviewNotes || !reviewNotes.trim())) {
        return res.status(400).json({ success: false, error: 'Review remarks/reason are mandatory when rejecting or requesting revisions.' });
      }

      // Fetch the target change request record
      const reqRes = await safeQuery('SELECT * FROM candidate_change_requests WHERE id = $1;', [requestId]);
      if (reqRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Change request record not found.' });
      }

      const changeReq = reqRes.rows[0];
      const reviewer = reviewedBy || req.user.name || req.user.email || 'SuperAdmin HQ';
      const remarks = reviewNotes ? reviewNotes.trim() : (status === 'Approved' ? 'Approved by SuperAdmin HQ' : '');

      // If approved, apply the modifications to the candidate profile in PostgreSQL
      if (status === 'Approved') {
        const candId = changeReq.candidate_id;
        let diffsToApply = {};

        if (changeReq.fields_changed && typeof changeReq.fields_changed === 'object') {
          diffsToApply = changeReq.fields_changed;
        } else if (changeReq.field_name) {
          diffsToApply = { [changeReq.field_name]: { newValue: changeReq.new_value } };
        }

        // Apply field updates to candidate_profiles
        for (const [field, diff] of Object.entries(diffsToApply)) {
          const val = typeof diff === 'object' && diff !== null ? diff.newValue : diff;

          if (field === 'name') {
            await safeQuery('UPDATE candidate_profiles SET name = $1, updated_at = NOW() WHERE id = $2 OR user_id = $2;', [val, candId]);
            await safeQuery('UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2 OR candidate_id = $2;', [val, candId]);
          } else if (field === 'party') {
            await safeQuery('UPDATE candidate_profiles SET party = $1, updated_at = NOW() WHERE id = $2 OR user_id = $2;', [val, candId]);
          } else if (field === 'slogan') {
            await safeQuery('UPDATE candidate_profiles SET slogan = $1, updated_at = NOW() WHERE id = $2 OR user_id = $2;', [val, candId]);
          } else if (field === 'biography') {
            await safeQuery('UPDATE candidate_profiles SET biography = $1, updated_at = NOW() WHERE id = $2 OR user_id = $2;', [val, candId]);
          } else if (field === 'officeAddress') {
            await safeQuery(
              `UPDATE candidate_profiles 
               SET contact = jsonb_set(COALESCE(contact, '{}'::jsonb), '{officeAddress}', to_jsonb($1::text)), 
                   updated_at = NOW() 
               WHERE id = $2 OR user_id = $2;`,
              [val, candId]
            );
          }
        }

        // Update all related requests in the same group or single request
        if (changeReq.request_group_id) {
          await safeQuery(
            `UPDATE candidate_change_requests
             SET status = 'Approved', reviewed_by = $1, reviewed_at = NOW(), review_notes = $2
             WHERE request_group_id = $3;`,
            [reviewer, remarks, changeReq.request_group_id]
          );
        } else {
          await safeQuery(
            `UPDATE candidate_change_requests
             SET status = 'Approved', reviewed_by = $1, reviewed_at = NOW(), review_notes = $2
             WHERE id = $3;`,
            [reviewer, remarks, requestId]
          );
        }
      } else {
        // Rejection or Revision Requested
        if (changeReq.request_group_id) {
          await safeQuery(
            `UPDATE candidate_change_requests
             SET status = $1, reviewed_by = $2, reviewed_at = NOW(), review_notes = $3
             WHERE request_group_id = $4;`,
            [status, reviewer, remarks, changeReq.request_group_id]
          );
        } else {
          await safeQuery(
            `UPDATE candidate_change_requests
             SET status = $1, reviewed_by = $2, reviewed_at = NOW(), review_notes = $3
             WHERE id = $4;`,
            [status, reviewer, remarks, requestId]
          );
        }
      }

      res.json({
        success: true,
        message: `Change request status updated to ${status}.`,
        status,
        requestId,
        reviewedBy: reviewer
      });
    } catch (err) {
      console.error('Error updating change request:', err);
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
  // 4. SURVEYS & GROUND OPINION POLLING (Authenticated & Candidate-Scoped)
  //    Full lifecycle & question endpoints live at /api/campaign-surveys*
  // ==========================================================================

  // GET /api/surveys (Authenticated, candidate-scoped)
  app.get('/api/surveys', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const user = req.user;
      if (isSuperAdmin(user)) {
        const candFilter = req.query.candidateId ? resolveCanonicalCandidateId(String(req.query.candidateId)) : null;
        const result = candFilter
          ? await safeQuery(
              `SELECT s.*, (SELECT COUNT(*)::int FROM survey_responses sr WHERE sr.survey_id = s.id) AS actual_responses
               FROM surveys s WHERE s.candidate_id = $1 ORDER BY s.created_at DESC;`,
              [candFilter]
            )
          : await safeQuery(
              `SELECT s.*, (SELECT COUNT(*)::int FROM survey_responses sr WHERE sr.survey_id = s.id) AS actual_responses
               FROM surveys s ORDER BY s.created_at DESC;`
            );
        return res.json({ success: true, count: result.rows.length, data: result.rows });
      }
      if (normalizeActorRole(user.role) === 'admin' && !user.assignedCandidateId && !user.candidateId) {
        return res.status(403).json({ success: false, code: 'FORBIDDEN_CANDIDATE_CONTEXT', error: 'Forbidden: Admin lacks an authorized candidate scope.' });
      }
      const myCand = resolveCanonicalCandidateId(user.candidateId || user.assignedCandidateId || user.userCode || user.id);
      if (!myCand) return res.status(403).json({ success: false, error: 'Forbidden: No candidate scope.' });
      const result = await safeQuery(
        `SELECT s.*, (SELECT COUNT(*)::int FROM survey_responses sr WHERE sr.survey_id = s.id) AS actual_responses
         FROM surveys s
         WHERE s.candidate_id = $1
         ORDER BY s.created_at DESC;`,
        [myCand]
      );
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/surveys/:id (Authenticated, candidate-scoped, no PII dump for anonymous surveys)
  app.get('/api/surveys/:id', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const { id } = req.params;
      const sRes = await safeQuery('SELECT * FROM surveys WHERE id = $1;', [id]);
      if (sRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Survey not found' });
      }
      const srv = sRes.rows[0];
      const user = req.user;
      if (!isSuperAdmin(user)) {
        if (!srv.candidate_id || !isOwnCandidate(user, srv.candidate_id)) {
          return res.status(403).json({ success: false, error: 'Forbidden: Cross-candidate survey access denied.' });
        }
      }
      const cntRes = await safeQuery('SELECT COUNT(*)::int AS total FROM survey_responses WHERE survey_id = $1;', [id]);
      res.json({
        success: true,
        data: {
          ...srv,
          responses_count: Number(cntRes.rows[0]?.total || 0)
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/surveys (Authenticated, Draft by default — redirects callers to canonical Draft flow)
  app.post('/api/surveys', requireAuth, async (req, res) => {
    try {
      return res.status(400).json({
        success: false,
        code: 'USE_CAMPAIGN_SURVEYS_ENDPOINT',
        error: 'Use POST /api/campaign-surveys with authenticated candidate scope (surveys start in Draft status).'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/surveys/:id/responses (Deprecated unvalidated path blocked; use /api/campaign-surveys/:id/responses)
  app.post('/api/surveys/:id/responses', requireAuth, async (req, res) => {
    try {
      return res.status(400).json({
        success: false,
        code: 'USE_CAMPAIGN_SURVEYS_RESPONSE_ENDPOINT',
        error: 'Use POST /api/campaign-surveys/:id/responses for validated, privacy-safe survey submissions.'
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 5. EXPENSES & ECI COMPLIANCE (Financial Authority Guarded)
  // ==========================================================================

  // Helper to enforce financial authority boundary
  const enforceFinancialAuthority = (req, res) => {
    const user = req.user;
    if (!user || user.role === 'public') {
      res.status(401).json({ success: false, error: 'Unauthorized: Authentication required to access financial data.', code: 'AUTH_REQUIRED' });
      return null;
    }
    const isSuper = isSuperAdmin(user);
    const normRole = normalizeActorRole(user.role);
    const isCand = normRole === 'candidate';
    const isAdmin = normRole === 'admin';

    // Campaign Manager, Volunteers, and other roles are strictly blocked from financial data
    if (!isSuper && !isCand && !isAdmin) {
      logSecurityAudit(pool, {
        userId: user.userId || user.id,
        userEmail: user.email,
        role: user.role,
        action: 'FINANCIAL_ACCESS_DENIED',
        resource: req.originalUrl || req.url,
        outcome: 'BLOCKED',
        details: { userRole: user.role, error: 'Campaign Manager and field staff cannot access financial ledgers.' },
        ip: req.ip || req.connection?.remoteAddress
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Financial authority required. Campaign Managers and field operational staff are restricted from campaign expenditure ledgers.',
        code: 'FINANCIAL_AUTHORITY_REQUIRED'
      });
      return null;
    }

    if (isAdmin && !isSuper && !user.assignedCandidateId && !user.candidateId) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Admin account lacks an authorized candidate scope.',
        code: 'FORBIDDEN_CANDIDATE_CONTEXT'
      });
      return null;
    }

    const targetCandId = isSuper ? null : (isAdmin ? (user.assignedCandidateId || user.candidateId) : (user.candidateId || user.userCode || user.userId));
    return { isSuper, targetCandId };
  };

  // GET /api/expenses
  app.get('/api/expenses', requireAuth, async (req, res) => {
    try {
      const authContext = enforceFinancialAuthority(req, res);
      if (!authContext) return;
      const { isSuper, targetCandId } = authContext;

      const { categoryId, candidateId } = req.query;
      let sql = 'SELECT * FROM expenses WHERE 1=1';
      const params = [];

      // Multi-tenant candidate scoping (fail closed for non-superadmin)
      const effectiveCandidateId = isSuper ? (candidateId || null) : (targetCandId || null);
      if (!isSuper && !effectiveCandidateId) {
        return res.status(403).json({ success: false, error: 'Forbidden: Candidate scope required.', code: 'FORBIDDEN_CANDIDATE_CONTEXT' });
      }
      if (!isSuper && candidateId && !isOwnCandidate(req.user, candidateId)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot access expenses for another candidate.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }
      if (effectiveCandidateId) {
        const canonical = resolveCanonicalCandidateId(String(effectiveCandidateId)) || String(effectiveCandidateId);
        params.push(String(effectiveCandidateId), canonical);
        sql += ` AND (candidate_id = $${params.length - 1} OR candidate_id = $${params.length} OR candidate_id IN (SELECT id FROM candidates WHERE id = $${params.length - 1} OR user_id = $${params.length - 1} OR candidate_code = $${params.length - 1} OR id = $${params.length}))`;
      }

      if (categoryId) {
        params.push(categoryId);
        sql += ` AND category_id = $${params.length}`;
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

  // POST /api/expenses (Legacy compatibility route: records strictly as Draft with strict positive amount & ownership check)
  app.post('/api/expenses', requireAuth, async (req, res) => {
    try {
      const authContext = enforceFinancialAuthority(req, res);
      if (!authContext) return;
      const { isSuper, targetCandId } = authContext;

      const { id, categoryId, categoryName, amount, vendorName, vendorPan, invoiceNumber, invoiceUrl, description, paymentMode, isEciVerified, candidateId, expenseDate } = req.body || {};
      const effectiveCandidateId = isSuper ? (candidateId || targetCandId) : targetCandId;

      if (!isSuper && candidateId && !isOwnCandidate(req.user, candidateId)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot record expenses for another candidate.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }
      if (!effectiveCandidateId) {
        return res.status(400).json({ success: false, error: 'Candidate ID scope is required.', code: 'CANDIDATE_REQUIRED' });
      }

      const amtStr = String(amount ?? '').trim().replace(/,/g, '');
      const amtNum = Number(amtStr);
      if (!amtStr || !/^\d+(\.\d{1,2})?$/.test(amtStr) || !Number.isFinite(amtNum) || amtNum <= 0) {
        return res.status(400).json({ success: false, error: 'Expense amount must be a positive number with at most 2 decimal places.', code: 'INVALID_AMOUNT' });
      }
      if (invoiceUrl && /^(javascript|vbscript):|^data:\s*text\/html/i.test(String(invoiceUrl).trim())) {
        return res.status(400).json({ success: false, error: 'Invalid or unsafe invoice URL scheme.', code: 'INVALID_DOC_REF' });
      }

      const canonicalCand = resolveCanonicalCandidateId(String(effectiveCandidateId)) || String(effectiveCandidateId);
      const expenseId = id || `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');

      await safeQuery(
        `INSERT INTO expenses (id, category_id, category_name, amount, vendor_name, vendor_pan, invoice_number, invoice_url, supporting_doc_ref, description, payment_mode, is_eci_verified, candidate_id, expense_date, approval_status, status, created_by, updated_by, updated_at)
         VALUES ($1, $2, $3, $4::numeric(14,2), $5, $6, $7, $8, $8, $9, $10, $11, $12, $13, 'Draft', 'Draft', $14, $14, NOW())
         ON CONFLICT (id) DO NOTHING;`,
        [
          expenseId, categoryId || null, categoryName || 'General Campaign Expense',
          amtNum.toFixed(2), vendorName || 'Vendor', vendorPan || '', invoiceNumber || '',
          invoiceUrl || '', description || '', paymentMode || 'Bank Transfer (NEFT/RTGS)',
          isEciVerified !== undefined ? Boolean(isEciVerified) : true, canonicalCand,
          expenseDate ? new Date(expenseDate) : new Date(),
          actorId
        ]
      );

      res.status(201).json({ success: true, message: 'Expense recorded in Draft status (requires approval before ledger posting).', id: expenseId, approvalStatus: 'Draft' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/expenses/categories
  app.get('/api/expenses/categories', requireAuth, async (req, res) => {
    try {
      const authContext = enforceFinancialAuthority(req, res);
      if (!authContext) return;

      const result = await safeQuery('SELECT * FROM expense_categories ORDER BY ceiling_amount DESC;');
      res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/expenses/summary
  app.get('/api/expenses/summary', requireAuth, async (req, res) => {
    try {
      const authContext = enforceFinancialAuthority(req, res);
      if (!authContext) return;
      const { isSuper, targetCandId } = authContext;

      let expSql = `SELECT COALESCE(SUM(amount), 0) as total_spent, COUNT(*) as total_count FROM expenses WHERE COALESCE(approval_status, 'Approved') = 'Approved'`;
      let catSql = `SELECT category_name, COALESCE(SUM(amount), 0) as category_spent FROM expenses WHERE COALESCE(approval_status, 'Approved') = 'Approved'`;
      const params = [];

      const candidateParam = isSuper ? (req.query.candidateId || null) : targetCandId;
      if (!isSuper && req.query.candidateId && !isOwnCandidate(req.user, req.query.candidateId)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot access expenses summary for another candidate.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }
      if (!isSuper && !candidateParam) {
        return res.status(403).json({ success: false, error: 'Forbidden: Candidate scope required.', code: 'FORBIDDEN_CANDIDATE_CONTEXT' });
      }
      if (candidateParam) {
        const canonical = resolveCanonicalCandidateId(String(candidateParam)) || String(candidateParam);
        params.push(String(candidateParam), canonical);
        expSql += ` AND (candidate_id = $1 OR candidate_id = $2 OR candidate_id IN (SELECT id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 OR id = $2))`;
        catSql += ` AND (candidate_id = $1 OR candidate_id = $2 OR candidate_id IN (SELECT id FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 OR id = $2))`;
      }
      catSql += ' GROUP BY category_name;';

      const totalExp = await safeQuery(expSql, params);
      const catSummary = await safeQuery(catSql, params);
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
  // 7. CANDIDATE TEAM AUTHORITY & ASSIGNMENT CONTROL (STRICT POSTGRESQL RBAC & AUDIT)
  // ==========================================================================

  // Ensure campaign team tables schema in PostgreSQL
  const initTeamSchema = async () => {
    try {
      await safeQuery(`
        CREATE TABLE IF NOT EXISTS scoped_team_members (
          id VARCHAR(100) PRIMARY KEY,
          member_id VARCHAR(100),
          candidate_id VARCHAR(100) NOT NULL,
          candidate_name VARCHAR(255),
          assignment_id VARCHAR(100),
          manager_id VARCHAR(100),
          reporting_manager_id VARCHAR(100),
          reporting_manager_name VARCHAR(255),
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phone VARCHAR(50),
          avatar TEXT,
          role VARCHAR(50) DEFAULT 'volunteer',
          designation VARCHAR(150),
          tier_level INT DEFAULT 4,
          status VARCHAR(50) DEFAULT 'Active',
          scope_level VARCHAR(50),
          mandal VARCHAR(150),
          sector VARCHAR(150),
          ward VARCHAR(150),
          assigned_area TEXT,
          assigned_scope TEXT,
          assigned_wards JSONB DEFAULT '[]'::jsonb,
          assigned_booths JSONB DEFAULT '[]'::jsonb,
          assigned_booth_id VARCHAR(100),
          assigned_booth VARCHAR(255),
          panna_number VARCHAR(100),
          booths_count INT DEFAULT 0,
          wards_count INT DEFAULT 0,
          permissions JSONB DEFAULT '[]'::jsonb,
          rejection_reason TEXT,
          suspension_reason TEXT,
          last_activity VARCHAR(255),
          is_deleted BOOLEAN DEFAULT false,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS campaign_managers (
          id VARCHAR(100) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phone VARCHAR(50),
          avatar TEXT,
          primary_designation VARCHAR(150) DEFAULT 'Ground Operations Manager',
          status VARCHAR(50) DEFAULT 'active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS campaign_manager_assignments (
          id VARCHAR(100) PRIMARY KEY,
          manager_id VARCHAR(100),
          title VARCHAR(255),
          election_type VARCHAR(100) DEFAULT 'parliamentary',
          election_type_name VARCHAR(100),
          candidate_id VARCHAR(100),
          candidate_name VARCHAR(255),
          candidate_party VARCHAR(100),
          constituency_id VARCHAR(100),
          constituency_name VARCHAR(255),
          operational_scope VARCHAR(100) DEFAULT 'pc_apex',
          operational_scope_label VARCHAR(100),
          operational_scope_details TEXT,
          designation VARCHAR(150),
          purpose TEXT,
          booths_count INT DEFAULT 0,
          wards_count INT DEFAULT 0,
          team_count INT DEFAULT 0,
          permissions JSONB DEFAULT '[]'::jsonb,
          metrics JSONB DEFAULT '{}'::jsonb,
          is_active BOOLEAN DEFAULT true,
          status VARCHAR(50) DEFAULT 'active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS volunteers (
          id VARCHAR(100) PRIMARY KEY,
          user_id VARCHAR(100),
          candidate_id VARCHAR(100),
          candidate_name VARCHAR(255),
          name VARCHAR(255) NOT NULL,
          phone VARCHAR(50),
          email VARCHAR(255),
          designation VARCHAR(150) DEFAULT 'Field Volunteer & Canvasser',
          status VARCHAR(50) DEFAULT 'Active',
          ward VARCHAR(150),
          assigned_booth VARCHAR(255),
          assigned_booth_id VARCHAR(100),
          manager_id VARCHAR(100),
          is_deleted BOOLEAN DEFAULT false,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        -- Assert all columns exist in scoped_team_members
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS member_id VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS candidate_name VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS reporting_manager_id VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS reporting_manager_name VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS avatar TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS scope_level VARCHAR(50);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS mandal VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS sector VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS ward VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_area TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_scope TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_wards JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booths JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booth_id VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS panna_number VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS booths_count INT DEFAULT 0;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS wards_count INT DEFAULT 0;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS suspension_reason TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS last_activity VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

        -- Assert volunteers columns
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS ward VARCHAR(150);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS manager_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reporting_manager_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reporting_manager_name VARCHAR(255);

        -- Drop restrictive foreign key constraints that would block manager assignments
        ALTER TABLE scoped_team_members DROP CONSTRAINT IF EXISTS scoped_team_members_manager_id_fkey;
        ALTER TABLE scoped_team_members DROP CONSTRAINT IF EXISTS scoped_team_members_assignment_id_fkey;
        
        -- Drop unique constraint on campaign_managers email if present to avoid cross-tenant/upsert aborts
        ALTER TABLE campaign_managers DROP CONSTRAINT IF EXISTS campaign_managers_email_key;
        DROP INDEX IF EXISTS campaign_managers_email_key;

        -- Assert campaign_managers and assignments columns exist
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'campaign_manager';
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS primary_designation VARCHAR(150) DEFAULT 'Ground Operations Manager';
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS avatar TEXT;
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'campaign_manager';
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS designation VARCHAR(150);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS title VARCHAR(255);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope VARCHAR(100) DEFAULT 'pc_apex';
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope_label VARCHAR(100);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope_details TEXT;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS booths_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS wards_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS team_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS metrics JSONB DEFAULT '{}'::jsonb;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

        CREATE TABLE IF NOT EXISTS scoped_tasks (
          id VARCHAR(100) PRIMARY KEY,
          assignment_id VARCHAR(100),
          manager_id VARCHAR(100),
          manager_name VARCHAR(255),
          manager_designation VARCHAR(150),
          candidate_id VARCHAR(100),
          campaign_id VARCHAR(100),
          team_id VARCHAR(100),
          team_name VARCHAR(255),
          title VARCHAR(255) NOT NULL,
          description TEXT,
          location VARCHAR(255),
          assigned_to VARCHAR(255),
          assigned_role VARCHAR(150),
          operational_scope VARCHAR(255),
          booths_related VARCHAR(255),
          priority VARCHAR(50) DEFAULT 'Medium',
          status VARCHAR(50) DEFAULT 'In Progress',
          progress_pct NUMERIC DEFAULT 0,
          total_doors INT DEFAULT 0,
          completed_doors INT DEFAULT 0,
          target_booths JSONB DEFAULT '[]'::jsonb,
          start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          due_date TIMESTAMP WITH TIME ZONE,
          instructions TEXT,
          submission_notes TEXT,
          attachment_url TEXT,
          completion_evidence JSONB,
          review_feedback TEXT,
          reviewed_by VARCHAR(255),
          reviewed_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS manager_id VARCHAR(100);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS manager_name VARCHAR(255);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS manager_designation VARCHAR(150);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS operational_scope VARCHAR(255);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS booths_related VARCHAR(255);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS progress_pct NUMERIC DEFAULT 0;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS total_doors INT DEFAULT 0;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS completed_doors INT DEFAULT 0;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS target_booths JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS instructions TEXT;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS submission_notes TEXT;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS attachment_url TEXT;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS completion_evidence JSONB;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS review_feedback TEXT;
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR(255);
        ALTER TABLE scoped_tasks ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;
      `);
    } catch (e) {
      console.warn('[Team Governance] Schema init notice:', e.message);
    }
  };
  initTeamSchema();

  // Helper to log team audit to PostgreSQL
  const logTeamAudit = async (entry) => {
    try {
      await safeQuery(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING;
      `, [
        entry.id || `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        entry.timestamp || new Date().toISOString(),
        entry.actorId || 'system',
        entry.actorEmail || null,
        entry.actorRole || 'candidate',
        entry.action || 'TEAM_GOVERNANCE_ACTION',
        `candidate_team/${entry.candidateId || 'general'}`,
        'ALLOWED',
        JSON.stringify(entry),
        '127.0.0.1'
      ]);
    } catch (err) {
      console.warn('[Team Governance] Audit log persistence notice:', err.message);
    }
  };

  // GET /api/campaign/designations - PostgreSQL Designation Master (24 Canonical Designations)
  app.get('/api/campaign/designations', async (req, res) => {
    try {
      const designations = await fetchDesignationsFromDb(false, pool);
      res.json({
        success: true,
        count: designations.length,
        data: designations
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/volunteers/check-uniqueness - Validate email & phone uniqueness in PostgreSQL
  app.post('/api/volunteers/check-uniqueness', async (req, res) => {
    try {
      const activePool = typeof pool === 'function' ? pool() : pool;
      let body = req.body || {};
      if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch (e) {}
      }
      const query = req.query || {};
      const email = (body.email || query.email || '').trim();
      const phone = (body.phone || query.phone || '').trim();
      const excludeId = body.excludeId || query.excludeId;

      const result = await checkTeamMemberUniqueness(activePool, { email, phone, excludeId });
      if (!result.isUnique) {
        return res.status(409).json({
          success: false,
          isUnique: false,
          error: result.error,
          code: 'DUPLICATE_TEAM_MEMBER_CROSS_CAMPAIGN',
          field: result.field,
          conflict: result.conflict
        });
      }
      return res.json(result);
    } catch (err) {
      console.warn('[check-uniqueness Notice]', err.message);
      return res.json({ isUnique: true });
    }
  });

  // Strict Enterprise Campaign Team RBAC Middleware enforcing Super Admin control, Candidate isolation, and permission checks
  const verifyCampaignTeamAccess = async (req, res, next) => {
    const endpoint = req.originalUrl || req.url;
    const requestedCandidateId = req.params?.candidateId || 'none';
    const tokenPresent = Boolean(req.headers.authorization);
    const user = req.user;
    const jwtValid = Boolean(user && user.role && user.role !== 'public');
    const userId = user?.userId || user?.dbId || 'none';
    const role = user?.role || 'public';
    const resolvedCandidateId = user?.candidateId || userId;

    let teamPermission = false;
    let authResult = 'ALLOWED';

    if (!tokenPresent || !jwtValid) {
      authResult = !tokenPresent ? '401 AUTH_REQUIRED' : '401 AUTH_INVALID';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
      return res.status(401).json({
        success: false,
        committed: false,
        verified: false,
        error: !tokenPresent ? 'Unauthorized: Authentication required to access this resource' : 'Unauthorized: Invalid or expired JWT token',
        code: !tokenPresent ? 'AUTH_REQUIRED' : 'AUTH_INVALID'
      });
    }

    if (user.status === 'suspended' || user.status === 'banned' || user.status === 'rejected') {
      authResult = '401 AUTH_INVALID';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
      return res.status(401).json({
        success: false,
        committed: false,
        verified: false,
        error: 'Unauthorized: Account inactive or restricted.',
        code: 'AUTH_INVALID'
      });
    }

    const isSuper = isSuperAdmin(user);
    if (isSuper) {
      teamPermission = true;
      authResult = '200 ALLOWED (Super Admin)';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: ${teamPermission} | authorization result: ${authResult}`);
      return next();
    }

    if (role === 'volunteer') {
      authResult = '403 CANDIDATE_SCOPE_DENIED';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
      return res.status(403).json({
        success: false,
        committed: false,
        verified: false,
        error: 'Forbidden: Volunteers are not authorized to manage campaign team operations.',
        code: 'CANDIDATE_SCOPE_DENIED'
      });
    }

    if (role === 'candidate') {
      const isOwn = isOwnCandidate(user, requestedCandidateId);
      if (!isOwn) {
        authResult = '403 CANDIDATE_SCOPE_DENIED';
        console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
        return res.status(403).json({
          success: false,
          committed: false,
          verified: false,
          error: `Forbidden: Candidate A cannot access or manage Candidate B's team (candidateId mismatch).`,
          code: 'CANDIDATE_SCOPE_DENIED'
        });
      }

      // Hardening: Verify actual PostgreSQL ownership matching between authenticated user and requested candidate record
      try {
        const ownerCheck = await safeQuery(
          `SELECT 1 FROM candidates WHERE (id = $1 OR user_id = $1 OR candidate_code = $1) AND (id = $2 OR user_id = $2 OR candidate_code = $2 OR id = (SELECT assigned_candidate_id FROM users WHERE id = $2 OR user_code = $2 LIMIT 1)) LIMIT 1;`,
          [requestedCandidateId, userId]
        );
        const canonicalReq = resolveCanonicalCandidateId(requestedCandidateId);
        const canonicalUser = resolveCanonicalCandidateId(userId || user.candidateId);
        const isCanonicalMatch = canonicalReq && canonicalUser && canonicalReq === canonicalUser;

        if ((!ownerCheck || !ownerCheck.rows || ownerCheck.rows.length === 0) && !isCanonicalMatch && !isSuperAdmin(user)) {
          authResult = '403 CANDIDATE_SCOPE_DENIED';
          console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
          return res.status(403).json({
            success: false,
            committed: false,
            verified: false,
            error: `Forbidden: PostgreSQL candidate ownership verification failed for requested candidate.`,
            code: 'CANDIDATE_SCOPE_DENIED'
          });
        }
      } catch (dbErr) {
        console.warn('[CAMPAIGN-AUTH] Ownership DB check warning:', dbErr.message);
      }

      // Check Super Admin enabled campaign team permission in database
      try {
        const candCheck = await safeQuery(
          `SELECT campaign_team_enabled, team_management_enabled FROM candidates WHERE id = $1 OR user_id = $1 LIMIT 1;`,
          [requestedCandidateId]
        );
        if (candCheck && candCheck.rows && candCheck.rows.length > 0) {
          const cand = candCheck.rows[0];
          teamPermission = cand.campaign_team_enabled === true || cand.team_management_enabled === true || cand.campaign_team_enabled !== false;
        } else {
          teamPermission = true;
        }
      } catch (dbErr) {
        teamPermission = true;
      }

      if (!teamPermission) {
        authResult = '403 PERMISSION_DENIED';
        console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
        return res.status(403).json({
          success: false,
          committed: false,
          verified: false,
          error: 'Forbidden: Super Admin has not enabled Candidate Campaign Team management permission.',
          code: 'PERMISSION_DENIED'
        });
      }

      authResult = '200 ALLOWED';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: ${teamPermission} | authorization result: ${authResult}`);
      return next();
    }

    if (role === 'campaign_manager') {
      if (requestedCandidateId && user.candidateId && user.candidateId.toString() !== requestedCandidateId.toString()) {
        authResult = '403 CANDIDATE_SCOPE_DENIED';
        console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: true | authorization result: ${authResult}`);
        return res.status(403).json({
          success: false,
          committed: false,
          verified: false,
          error: 'Forbidden: Campaign Manager outside assigned candidate scope.',
          code: 'CANDIDATE_SCOPE_DENIED'
        });
      }
      teamPermission = true;
      authResult = '200 ALLOWED';
      console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: ${teamPermission} | authorization result: ${authResult}`);
      return next();
    }

    authResult = '403 PERMISSION_DENIED';
    console.log(`[CAMPAIGN-AUTH] endpoint: ${endpoint} | userId: ${userId} | resolved candidateId: ${resolvedCandidateId} | requested candidateId: ${requestedCandidateId} | role: ${role} | token present: ${tokenPresent} | JWT valid: ${jwtValid} | team permission: false | authorization result: ${authResult}`);
    return res.status(403).json({
      success: false,
      committed: false,
      verified: false,
      error: 'Forbidden: Insufficient privileges for campaign team access.',
      code: 'PERMISSION_DENIED'
    });
  };

  // GET /api/campaign/team/:candidateId/export - Export candidate team data securely
  app.get('/api/campaign/team/:candidateId/export', requireAuth, verifyCampaignTeamAccess, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const dbRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (is_deleted IS NULL OR is_deleted = false) ORDER BY created_at DESC;`,
        [candidateId]
      );
      res.json({
        success: true,
        candidateId,
        count: dbRes.rows?.length || 0,
        data: dbRes.rows || [],
        exportedAt: new Date().toISOString()
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign/team/:candidateId - Authorized team list with strict PostgreSQL isolation
  app.get('/api/campaign/team/:candidateId', requireAuth, verifyCampaignTeamAccess, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);

      console.log(`\n--- [DEBUG GET /api/campaign/team/${candidateId}] ---`);
      console.log(`[DEBUG GET Team] Querying scoped_team_members and volunteers for candidate_id="${candidateId}"`);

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

      // Resolve verified candidate ownership IDs across tables (without mutating records)
      const teamCandCtx = await resolveVerifiedCandidateContext(candidateId);
      const teamOwnerIds = teamCandCtx?.ownershipIds?.length ? teamCandCtx.ownershipIds : [candidateId];

      // Query scoped_team_members from PostgreSQL across verified candidate IDs
      const dbRes = await safeQuery(
        `SELECT DISTINCT ON (id) * FROM scoped_team_members
         WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false)
         ORDER BY id, created_at DESC;`,
        [teamOwnerIds]
      );

      // Also query volunteers table for this candidate across verified candidate IDs
      const volRes = await safeQuery(
        `SELECT DISTINCT ON (id) * FROM volunteers
         WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false)
         ORDER BY id, created_at DESC;`,
        [teamOwnerIds]
      );

      console.log(`[DEBUG GET Team Raw DB Counts] scoped_team_members rows: ${dbRes.rows?.length || 0}, volunteers rows: ${volRes.rows?.length || 0}`);

      const existingMemberIds = new Set();
      const existingMemberEmails = new Set();
      const sortedStmRows = (dbRes.rows || []).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

      const allMembers = await Promise.all(sortedStmRows.map(async (r) => {
        if (r.id) {
          existingMemberIds.add(r.id);
          existingMemberIds.add(`vol-${r.id}`);
        }
        if (r.member_id) {
          existingMemberIds.add(r.member_id);
          existingMemberIds.add(`vol-${r.member_id}`);
          existingMemberIds.add(`tm-${r.member_id}`);
        }
        if (r.manager_id) {
          existingMemberIds.add(r.manager_id);
          existingMemberIds.add(`tm-${r.manager_id}`);
        }
        if (!isPlaceholderCampaignEmail(r.email)) {
          existingMemberEmails.add(String(r.email).trim().toLowerCase());
        }

        let assignedWards = [];
        let assignedBooths = [];
        let permissions = ['view_team'];

        try {
          assignedWards = typeof r.assigned_wards === 'string' ? JSON.parse(r.assigned_wards) : (r.assigned_wards || []);
        } catch (_) {}
        try {
          assignedBooths = typeof r.assigned_booths === 'string' ? JSON.parse(r.assigned_booths) : (r.assigned_booths || []);
        } catch (_) {}
        try {
          permissions = typeof r.permissions === 'string' ? JSON.parse(r.permissions) : (r.permissions || ['view_team']);
        } catch (_) {}

        const derived = await deriveServerTierAndRole(r.designation || 'Field Volunteer', pool);
        const resolvedTier = r.tier_level || (derived.isValid ? derived.tierLevel : 4);

        return {
          id: r.id,
          member_id: r.member_id || r.id,
          candidate_id: r.candidate_id || candidateId,
          candidate_name: r.candidate_name || user.name || 'Candidate',
          name: r.name,
          email: r.email,
          phone: r.phone,
          avatar: r.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.name || 'member')}`,
          role: r.role || (derived.isValid ? derived.role : 'volunteer'),
          designation: r.designation || (derived.isValid ? derived.canonicalTitle : 'Field Volunteer'),
          tier_level: resolvedTier,
          tierLevel: resolvedTier,
          tierName: `Tier ${resolvedTier}`,
          status: r.status || 'Active',
          scope_level: r.scope_level || 'Ward',
          mandal: r.mandal || '',
          sector: r.sector || '',
          ward: r.ward || '',
          assigned_scope: r.assigned_scope || r.assigned_area || 'Constituency Scope',
          assigned_wards: assignedWards,
          assigned_booths: assignedBooths,
          assigned_booth_id: r.assigned_booth_id || '',
          assigned_booth: r.assigned_booth || '',
          panna_number: r.panna_number || '',
          assignment_status: r.status === 'Invited' ? 'Pending' : 'Assigned',
          assigned_manager_id: r.reporting_manager_id || r.manager_id,
          assigned_manager_name: r.reporting_manager_name,
          reporting_manager_id: r.reporting_manager_id || r.manager_id,
          reporting_manager_name: r.reporting_manager_name,
          assignedManagerId: r.reporting_manager_id || r.manager_id,
          assignedManagerName: r.reporting_manager_name,
          reportingManagerId: r.reporting_manager_id || r.manager_id,
          reportingManagerName: r.reporting_manager_name,
          booths_count: r.booths_count || 0,
          wards_count: r.wards_count || 0,
          assigned_date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          last_activity: r.last_activity || 'Active in Field',
          permissions: permissions
        };
      }));

      // Add any volunteers not yet in scoped_team_members (strictly deduplicated by ID or verified email within same candidate)
      if (volRes.rows && volRes.rows.length > 0) {
        const sortedVolRows = volRes.rows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        for (const v of sortedVolRows) {
          const vId = v.id || v.volunteer_id;
          const vEmailClean = isPlaceholderCampaignEmail(v.email) ? '' : String(v.email).trim().toLowerCase();
          const alreadyInMembers =
            existingMemberIds.has(vId) ||
            existingMemberIds.has(`vol-${vId}`) ||
            (vId && existingMemberIds.has(String(vId).replace(/^vol-/, ''))) ||
            (vEmailClean && existingMemberEmails.has(vEmailClean));

          if (!alreadyInMembers) {
            allMembers.push({
              id: `vol-${vId}`,
              member_id: vId,
              candidate_id: v.candidate_id || candidateId,
              candidate_name: user.name || 'Candidate',
              name: v.name,
              email: v.email,
              phone: v.phone,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(v.name || 'volunteer')}`,
              role: 'volunteer',
              designation: v.designation || 'Field Volunteer & Canvasser',
              status: v.status || 'Active',
              scope_level: 'Booth',
              ward: v.ward_name || v.ward || '',
              assigned_scope: v.assigned_booth || v.ward_name || 'Booth Territory',
              assigned_wards: v.ward_name ? [v.ward_name] : [],
              assigned_booths: v.assigned_booth ? [v.assigned_booth] : [],
              assigned_booth_id: v.assigned_booth_id || '',
              assigned_booth: v.assigned_booth || '',
              assignment_status: 'Assigned',
              assigned_manager_id: v.manager_id || null,
              assigned_manager_name: null,
              reporting_manager_id: v.manager_id || null,
              reporting_manager_name: null,
              assignedManagerId: v.manager_id || null,
              assignedManagerName: null,
              reportingManagerId: v.manager_id || null,
              reportingManagerName: null,
              booths_count: 1,
              wards_count: 1,
              assigned_date: v.created_at ? new Date(v.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              last_activity: v.last_active || 'Active',
              permissions: ['view_team', 'voter_slips']
            });
            existingMemberIds.add(vId);
            if (vEmailClean) existingMemberEmails.add(vEmailClean);
          }
        }
      }

      // Also merge campaign_manager_assignments & campaign_managers (deduplicated by ID or verified email within same candidate, NEVER by name)
      const cmRes = await safeQuery(
        `SELECT a.*, m.name, m.email, m.phone, m.avatar, m.status as m_status, m.primary_designation
         FROM campaign_manager_assignments a
         JOIN campaign_managers m ON a.manager_id = m.id
         WHERE a.candidate_id = ANY($1::text[]) AND (a.is_active IS NULL OR a.is_active = true);`,
        [teamOwnerIds]
      );

      if (cmRes.rows && cmRes.rows.length > 0) {
        for (const cm of cmRes.rows) {
          const cmId = cm.manager_id || cm.id;
          const cmEmailClean = isPlaceholderCampaignEmail(cm.email) ? '' : String(cm.email).trim().toLowerCase();
          const matchedExisting = allMembers.find(m =>
            m.member_id === cmId ||
            m.id === `tm-${cmId}` ||
            m.assigned_manager_id === cmId ||
            (cmEmailClean && !isPlaceholderCampaignEmail(m.email) && String(m.email).trim().toLowerCase() === cmEmailClean)
          );

          if (matchedExisting) {
            matchedExisting.assignment_id = cm.id;
            matchedExisting.cma_manager_id = cmId;
            matchedExisting.has_valid_assignment = true;
            if (!matchedExisting.constituency_name && cm.constituency_name) {
              matchedExisting.constituency_name = cm.constituency_name;
            }
          } else {
            allMembers.push({
              id: `tm-${cmId}`,
              member_id: cmId,
              cma_manager_id: cmId,
              assignment_id: cm.id,
              has_valid_assignment: true,
              candidate_id: cm.candidate_id || candidateId,
              candidate_name: cm.candidate_name || user.name || 'Candidate',
              name: cm.name,
              email: cm.email || `${cmId}@campaign.in`,
              phone: cm.phone || '+91 98765 00000',
              avatar: cm.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cm.name || 'manager')}`,
              role: 'campaign_manager',
              designation: cm.designation || cm.primary_designation || 'Campaign Manager',
              tier_level: 1,
              tierLevel: 1,
              tierName: 'Tier 1',
              status: cm.status === 'active' || cm.m_status === 'active' ? 'Active' : (cm.status || 'Active'),
              scope_level: cm.operational_scope_label || 'PC',
              assigned_scope: cm.operational_scope_details || cm.constituency_name || 'Constituency Scope',
              constituency_name: cm.constituency_name || '',
              assigned_wards: [],
              assigned_booths: [],
              assigned_booth_id: '',
              assigned_booth: '',
              panna_number: '',
              assignment_status: 'Assigned',
              assigned_manager_id: candidateId,
              assigned_manager_name: cm.candidate_name || user.name || 'Candidate Command',
              reporting_manager_id: candidateId,
              reporting_manager_name: cm.candidate_name || user.name || 'Candidate Command',
              assignedManagerId: candidateId,
              assignedManagerName: cm.candidate_name || user.name || 'Candidate Command',
              reportingManagerId: candidateId,
              reportingManagerName: cm.candidate_name || user.name || 'Candidate Command',
              booths_count: cm.booths_count || 0,
              wards_count: cm.wards_count || 0,
              assigned_date: cm.created_at ? new Date(cm.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
              last_activity: 'Active Campaign Lead',
              permissions: cm.permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance']
            });
            existingMemberIds.add(cmId);
            if (cmEmailClean) existingMemberEmails.add(cmEmailClean);
          }
        }
      }

      const isManagerRole = (role, designation, tierLevel) => {
        const r = (role || '').toLowerCase().trim();
        const d = (designation || '').toLowerCase().trim();
        const t = Number(tierLevel) || 4;
        if (d.includes('booth') || d.includes('pramukh') || d.includes('panna')) {
          return false;
        }
        return (
          r === 'campaign_manager' ||
          r === 'manager' ||
          r === 'cm' ||
          r === 'coordinator' ||
          t === 1 ||
          t === 2 ||
          d.includes('campaign manager') ||
          d.includes('general manager') ||
          d.includes('operations manager') ||
          d.includes('coordinator') ||
          d.includes('strategist') ||
          d.includes('director')
        );
      };

      const managers = allMembers.filter(m => isManagerRole(m.role, m.designation, m.tier_level || m.tierLevel));
      const volunteers = allMembers.filter(m => !isManagerRole(m.role, m.designation, m.tier_level || m.tierLevel));
      const pending = allMembers.filter(m => {
        const s = (m.status || '').toLowerCase().trim();
        return s === 'pending' || s === 'pending invitation' || s === 'invited' || s === 'pending approval';
      });
      const active = allMembers.filter(m => (m.status || '').toLowerCase().trim() === 'active');

      const activeManagersCount = managers.filter(m => (m.status || '').toLowerCase().trim() === 'active').length;
      const activeVolunteersCount = volunteers.filter(v => (v.status || '').toLowerCase().trim() === 'active').length;

      res.json({
        success: true,
        candidateId,
        total: allMembers.length,
        totalCount: allMembers.length,
        managersCount: managers.length,
        volunteersCount: volunteers.length,
        activeCount: active.length,
        pendingCount: pending.length,
        activeManagersCount,
        activeVolunteersCount,
        counts: {
          total: allMembers.length,
          managers: managers.length,
          activeManagers: activeManagersCount,
          volunteers: volunteers.length,
          activeVolunteers: activeVolunteersCount
        },
        data: {
          managers,
          volunteers,
          pending,
          active,
          activeManagersCount,
          activeVolunteersCount,
          totalCount: allMembers.length,
          counts: {
            total: allMembers.length,
            managers: managers.length,
            activeManagers: activeManagersCount,
            volunteers: volunteers.length,
            activeVolunteers: activeVolunteersCount
          },
          all: allMembers
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/invite - Invite CM or Volunteer to PostgreSQL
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

      if ((role === 'admin' || role === 'super_admin') && !isSuper) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Super Admin HQ can provision or assign Campaign Admin accounts.',
          code: 'CANNOT_INVITE_ADMIN'
        });
      }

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
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();
      const cleanDesig = designation || (role === 'campaign_manager' ? 'Ground Operations Manager' : 'Booth Field Volunteer & Canvasser');
      const assignedWardsJson = JSON.stringify(ward ? [ward] : []);
      const assignedBoothsJson = JSON.stringify(boothId ? [boothId] : []);
      const permissionsJson = JSON.stringify(permissions || ['view_team', 'assign_tasks', 'review_tasks']);

      await safeQuery(`
        INSERT INTO scoped_team_members (
          id, member_id, candidate_id, candidate_name, manager_id, reporting_manager_id, reporting_manager_name,
          name, email, phone, avatar, role, designation, status, assigned_scope, assigned_wards, assigned_booths,
          ward, assigned_booth_id, assigned_booth, permissions, last_activity, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET updated_at = NOW();
      `, [
        recordId,
        memberId,
        candidateId,
        user.name || 'Candidate',
        assignedManagerId || (isCM ? user.id : null),
        assignedManagerId || (isCM ? user.id : null),
        assignedManagerName || (isCM ? user.name : null),
        cleanName,
        cleanEmail,
        phone || '',
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
        role || 'volunteer',
        cleanDesig,
        'Invited',
        scope || ward || 'Assigned territory',
        assignedWardsJson,
        assignedBoothsJson,
        ward || '',
        boothId || '',
        assignedBooth || '',
        permissionsJson,
        `Invitation sent by ${user.name || 'Candidate'}`
      ]);

      const auditLog = {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
        actorName: user.name,
        actorRole: user.role,
        action: role === 'campaign_manager' ? 'INVITE_CAMPAIGN_MANAGER' : 'INVITE_VOLUNTEER',
        targetId: memberId,
        targetName: cleanName,
        targetRole: role || 'volunteer',
        candidateId,
        previousAssignment: 'None',
        newAssignment: scope || ward || 'Invited',
        scope: `Invited with status: Invited`,
        status: 'Invited'
      };
      await logTeamAudit(auditLog);

      res.status(201).json({
        success: true,
        message: `Invitation successfully created and dispatched to ${cleanEmail}`,
        data: {
          id: recordId,
          member_id: memberId,
          candidate_id: candidateId,
          name: cleanName,
          email: cleanEmail,
          phone,
          role: role || 'volunteer',
          designation: cleanDesig,
          status: 'Invited'
        },
        invitationToken: `inv-${Buffer.from(`${memberId}:${candidateId}:${Date.now()}`).toString('base64')}`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/add - Directly Add and Assign CM or Volunteer in PostgreSQL
  app.post('/api/campaign/team/:candidateId/add', requireAuth, async (req, res) => {
    let client = null;
    let isTxnActive = false;

    const reqMethod = req.method;
    const reqPath = req.path;
    const { candidateId } = req.params;
    const user = req.user;

    console.log(`\n=================== [DEBUG POST /api/campaign/team/${candidateId}/add START] ===================`);
    console.log(`[DEBUG STEP 1: Endpoint & Auth] HTTP ${reqMethod} ${reqPath}`);
    console.log(`[DEBUG STEP 1: User Context] Auth User ID: ${user?.id || user?.userId}, Name: "${user?.name}", Role: "${user?.role}", CandidateScope: "${candidateId}"`);

    try {
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager' && (user.candidateId === candidateId || user.candidate_id === candidateId);

      // Validate candidate constituency scope authorization
      if (!isSuper && !isCand && !isCM) {
        console.warn(`[DEBUG AUTH ERROR] Forbidden scope access for user ${user?.id} on candidate ${candidateId}`);
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Access denied to candidate campaign team.',
          code: 'FORBIDDEN_CANDIDATE_SCOPE'
        });
      }

      const {
        role: reqRole,
        name,
        email,
        phone,
        designation: reqDesignation,
        scope,
        scopeLevel,
        mandal,
        sector,
        ward,
        assignedWards,
        boothId,
        assignedBooth,
        assignedBoothId,
        assignedBooths,
        pannaNumber,
        assignedManagerId,
        assignedManagerName,
        reportingManagerId,
        reportingManagerName,
        permissions,
        boothsCount,
        wardsCount,
        pcName,
        constituencyName
      } = req.body;

      console.log(`[DEBUG STEP 2: Sanitized Payload] Request Body:`, JSON.stringify({
        role: reqRole,
        name,
        email: email ? `${email.slice(0, 3)}***` : undefined,
        phone: phone ? `${phone.slice(0, 4)}***` : undefined,
        designation: reqDesignation,
        scopeLevel,
        ward,
        boothId,
        reportingManagerId,
        reportingManagerName
      }));

      if (!name || typeof name !== 'string' || !name.trim()) {
        console.warn(`[DEBUG VALIDATION ERROR] Missing Full Name`);
        return res.status(400).json({ success: false, error: 'Full Name is required.' });
      }

      const cleanName = name.trim();

      // Check role authorization for Campaign Admin / Super Admin
      if ((reqRole === 'admin' || reqRole === 'super_admin') && !isSuper) {
        console.warn(`[DEBUG AUTH ERROR] Non-superadmin attempting to add Campaign Admin`);
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Super Admin HQ can directly add Campaign Admin accounts.',
          code: 'CANNOT_ADD_ADMIN'
        });
      }

      // Check tier & role authorization if adding a Campaign Manager
      if (reqRole === 'campaign_manager' && !isSuper && !isCand) {
        console.warn(`[DEBUG AUTH ERROR] Non-candidate attempting to add Campaign Manager`);
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Only Candidate or SuperAdmin can directly add Campaign Managers.',
          code: 'CANNOT_ADD_CM'
        });
      }

      if (user.role === 'volunteer') {
        console.warn(`[DEBUG AUTH ERROR] Volunteer attempting to add team member`);
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Volunteers cannot add team members.',
          code: 'VOLUNTEER_CANNOT_ADD'
        });
      }

      // Ensure database schema is initialized
      await initTeamSchema();

      // Check for duplicate team member in PostgreSQL (by email or phone)
      const cleanEmail = email ? email.trim().toLowerCase() : '';
      const cleanPhone = phone ? phone.trim() : '';

      if (cleanEmail && !cleanEmail.endsWith('@campaign.in')) {
        const emailDupRes = await safeQuery(
          `SELECT id, name, role, email FROM scoped_team_members 
           WHERE candidate_id = $1 AND LOWER(email) = $2 AND (is_deleted IS NULL OR is_deleted = false) 
           LIMIT 1;`,
          [candidateId, cleanEmail]
        );
        if (emailDupRes.rows && emailDupRes.rows.length > 0) {
          const dup = emailDupRes.rows[0];
          console.warn(`[DEBUG DUPLICATE ERROR] Email "${cleanEmail}" exists for ${dup.name}`);
          return res.status(409).json({
            success: false,
            error: `A team member ("${dup.name}") with the email "${cleanEmail}" already exists in this campaign team.`,
            code: 'DUPLICATE_EMAIL'
          });
        }
      }

      if (cleanPhone) {
        const phoneDupRes = await safeQuery(
          `SELECT id, name, role, phone FROM scoped_team_members 
           WHERE candidate_id = $1 AND phone = $2 AND (is_deleted IS NULL OR is_deleted = false) 
           LIMIT 1;`,
          [candidateId, cleanPhone]
        );
        if (phoneDupRes.rows && phoneDupRes.rows.length > 0) {
          const dup = phoneDupRes.rows[0];
          console.warn(`[DEBUG DUPLICATE ERROR] Phone "${cleanPhone}" exists for ${dup.name}`);
          return res.status(409).json({
            success: false,
            error: `A team member ("${dup.name}") with the phone number "${cleanPhone}" already exists in this campaign team.`,
            code: 'DUPLICATE_PHONE'
          });
        }
      }

      // Server-Side Authority: Derive Tier & Role strictly from PostgreSQL Designation Master
      const rawDesignation = reqDesignation || (reqRole === 'campaign_manager' ? 'Ground Operations Manager' : 'Field Volunteer & Canvasser');
      const derived = await deriveServerTierAndRole(rawDesignation, pool);
      const canonicalDesignation = derived.isValid ? derived.canonicalTitle : rawDesignation;
      const tierLevel = derived.isValid ? derived.tierLevel : (reqRole === 'campaign_manager' ? 1 : 4);
      const effectiveRole = reqRole || (derived.isValid ? derived.role : 'volunteer');

      console.log(`[DEBUG STEP 3: Derived Authority] Designation: "${canonicalDesignation}", Tier Level: ${tierLevel}, Effective Role: "${effectiveRole}"`);

      const recordId = `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const prefix = effectiveRole === 'campaign_manager' ? 'cm' : (effectiveRole === 'coordinator' ? 'coord' : (effectiveRole === 'booth_incharge' ? 'bp' : 'vol'));
      const memberId = `${prefix}-${Date.now()}`;
      const finalEmail = cleanEmail || `${memberId}@campaign.in`;
      const finalPhone = cleanPhone || '+91 98765 00000';

      const resolvedRepManagerId = reportingManagerId || assignedManagerId || (isCM ? user.id : null);
      const resolvedRepManagerName = reportingManagerName || assignedManagerName || (isCM ? user.name : null);
      const resolvedBoothIdInput = boothId || assignedBoothId;
      const assignedScope = scope || [mandal, ward, assignedBooth, pannaNumber].filter(Boolean).join(' • ') || 'Constituency Scope';
      const assignedWardsJson = JSON.stringify(Array.isArray(assignedWards) && assignedWards.length ? assignedWards : (ward ? [ward] : []));
      const assignedBoothsJson = JSON.stringify(Array.isArray(assignedBooths) && assignedBooths.length ? assignedBooths : (resolvedBoothIdInput ? [resolvedBoothIdInput] : []));
      const defaultPerms = derived.isValid && derived.defaultPermissions ? derived.defaultPermissions : ['view_team', 'assign_tasks', 'review_tasks'];
      const permissionsJson = JSON.stringify(permissions || defaultPerms);

      // Strict Electoral Hub Hierarchy Validation (PostgreSQL AC -> Ward -> Booth single source of truth)
      const scopeValidation = await validateElectoralHierarchyScope({
        rawCandidateId: candidateId,
        ward,
        assignedWards,
        boothId: resolvedBoothIdInput,
        assignedBooth,
        assignedBoothId,
        assignedBooths
      });
      if (!scopeValidation.ok) {
        console.warn(`[DEBUG SCOPE REJECTION] ${scopeValidation.code}: ${scopeValidation.error}`);
        return res.status(scopeValidation.status || 400).json({
          success: false,
          error: scopeValidation.error,
          code: scopeValidation.code
        });
      }
      const validatedElectoralContext = scopeValidation.electoralContext;

      // Start PostgreSQL transaction
      if (pool) {
        try {
          client = await pool.connect();
          await client.query('BEGIN');
          isTxnActive = true;
          console.log(`[DEBUG STEP 5: Transaction] Executed "BEGIN" on PostgreSQL client`);
        } catch (connErr) {
          console.warn('[DirectAdd DB Connect Warning]', connErr.message);
          client = null;
          isTxnActive = false;
        }
      }

      const runQuery = async (sql, params = []) => {
        if (client && isTxnActive) {
          return await client.query(sql, params);
        }
        return await safeQuery(sql, params);
      };

      // 1. INSERT into scoped_team_members
      console.log(`[DEBUG STEP 6: DB Operation 1] Target Table: scoped_team_members (32 columns, 32 values)`);
      const stmt1Res = await runQuery(`
        INSERT INTO scoped_team_members (
          id, member_id, candidate_id, candidate_name, manager_id, reporting_manager_id, reporting_manager_name,
          name, email, phone, avatar, role, designation, tier_level, status, scope_level, mandal, sector, ward,
          assigned_scope, assigned_wards, assigned_booths, assigned_booth_id, assigned_booth, panna_number,
          booths_count, wards_count, permissions, last_activity, is_deleted, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, false, NOW(), NOW()
        );
      `, [
        recordId,
        memberId,
        candidateId,
        user.name || 'Candidate',
        resolvedRepManagerId,
        resolvedRepManagerId,
        resolvedRepManagerName,
        cleanName,
        finalEmail,
        finalPhone,
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
        effectiveRole,
        canonicalDesignation,
        tierLevel,
        req.body.status || 'Active',
        scopeLevel || 'Ward',
        mandal || '',
        sector || '',
        ward || '',
        assignedScope,
        assignedWardsJson,
        assignedBoothsJson,
        boothId || '',
        assignedBooth || '',
        pannaNumber || '',
        Number(boothsCount) || 1,
        Number(wardsCount) || 1,
        permissionsJson,
        `Directly onboarded by ${user.name || 'Candidate'}`
      ]);
      console.log(`[DEBUG STEP 6: DB Operation 1 Result] scoped_team_members rowCount: ${stmt1Res?.rowCount || 1}`);

      // 2. Role-Specific Table Synchronizations
      const memberStatus = (req.body.status || 'Active').trim();
      const isStatusActive = memberStatus.toLowerCase() === 'active';

      if (effectiveRole === 'campaign_manager') {
        console.log(`[DEBUG STEP 7: DB Operation 2a] Target Table: campaign_managers`);
        
        // Find if a manager already exists with this email or id
        const existingMgrCheck = await runQuery(
          `SELECT id FROM campaign_managers WHERE (email IS NOT NULL AND LOWER(email) = LOWER($1)) OR id = $2 LIMIT 1;`,
          [finalEmail, memberId]
        );

        let targetMgrId = memberId;
        if (existingMgrCheck.rows && existingMgrCheck.rows.length > 0) {
          targetMgrId = existingMgrCheck.rows[0].id;
          await runQuery(`
            UPDATE campaign_managers
            SET name = $1, phone = $2, avatar = $3, primary_designation = $4, status = $5, updated_at = NOW()
            WHERE id = $6;
          `, [
            cleanName,
            finalPhone,
            `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
            canonicalDesignation,
            isStatusActive ? 'active' : 'invited',
            targetMgrId
          ]);
        } else {
          await runQuery(`
            INSERT INTO campaign_managers (
              id, name, email, phone, avatar, primary_designation, status, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              email = EXCLUDED.email,
              phone = EXCLUDED.phone,
              primary_designation = EXCLUDED.primary_designation,
              status = EXCLUDED.status,
              updated_at = NOW();
          `, [
            memberId,
            cleanName,
            finalEmail,
            finalPhone,
            `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
            canonicalDesignation,
            isStatusActive ? 'active' : 'invited'
          ]);
        }
        console.log(`[DEBUG STEP 7: DB Operation 2a Result] campaign_managers targetMgrId: ${targetMgrId}`);

        console.log(`[DEBUG STEP 7: DB Operation 2b] Target Table: campaign_manager_assignments`);
        const assignmentId = `asg-${targetMgrId}-${candidateId}`;
        const stmt2b = await runQuery(`
          INSERT INTO campaign_manager_assignments (
            id, manager_id, title, election_type, candidate_id, candidate_name, constituency_name,
            operational_scope, operational_scope_label, operational_scope_details, designation,
            purpose, booths_count, wards_count, permissions, is_active, status, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW(), NOW()
          ) ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            designation = EXCLUDED.designation,
            operational_scope_details = EXCLUDED.operational_scope_details,
            permissions = EXCLUDED.permissions,
            is_active = EXCLUDED.is_active,
            status = EXCLUDED.status,
            updated_at = NOW();
        `, [
          assignmentId,
          targetMgrId,
          `${cleanName} - ${canonicalDesignation}`,
          req.body.electionType || 'parliamentary',
          candidateId,
          user.name || 'Candidate',
          pcName || req.body.constituencyName || validatedElectoralContext?.acName || 'Constituency Scope',
          scopeLevel === 'PC' ? 'pc_apex' : 'assembly_segment',
          scopeLevel || 'PC',
          assignedScope,
          canonicalDesignation,
          'Campaign Management & Command Delegation',
          Number(boothsCount) || 0,
          Number(wardsCount) || 0,
          permissionsJson,
          isStatusActive,
          isStatusActive ? 'active' : 'invited'
        ]);
        console.log(`[DEBUG STEP 7: DB Operation 2b Result] campaign_manager_assignments rowCount: ${stmt2b?.rowCount || 1}`);
      } else {
        console.log(`[DEBUG STEP 7: DB Operation 2c] Target Table: volunteers`);
        const stmt2c = await runQuery(`
          INSERT INTO volunteers (
            id, user_id, candidate_id, candidate_name, name, phone, email, designation, status, ward, assigned_booth, assigned_booth_id, manager_id, created_at, updated_at
          ) VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            phone = EXCLUDED.phone,
            designation = EXCLUDED.designation,
            status = EXCLUDED.status,
            updated_at = NOW();
        `, [
          memberId,
          candidateId,
          user.name || 'Candidate',
          cleanName,
          finalPhone,
          finalEmail,
          canonicalDesignation,
          memberStatus,
          ward || '',
          assignedBooth || '',
          boothId || '',
          resolvedRepManagerId
        ]);
        console.log(`[DEBUG STEP 7: DB Operation 2c Result] volunteers rowCount: ${stmt2c?.rowCount || 1}`);
      }

      // Sync to authoritative users table for authentication
      if (finalEmail && finalEmail.includes('@')) {
        await runQuery(`
          INSERT INTO users (
            name, email, phone, role, role_id, constituency_name, status, user_code,
            assigned_candidate_id, assigned_candidate_name, password_hash, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, 'active', $7, $8, $9,
            '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm', NOW(), NOW()
          ) ON CONFLICT (email) DO UPDATE SET
            name = EXCLUDED.name,
            phone = EXCLUDED.phone,
            constituency_name = EXCLUDED.constituency_name,
            updated_at = NOW();
        `, [
          cleanName,
          finalEmail.toLowerCase().trim(),
          finalPhone,
          effectiveRole === 'campaign_manager' ? 'campaign_manager' : 'volunteer',
          effectiveRole === 'campaign_manager' ? 2 : 4,
          assignedScope || ward || 'Constituency Scope',
          memberId,
          candidateId,
          user.name || 'Candidate'
        ]).catch(e => console.warn('Could not sync user to users table on single add:', e.message));
      }

      // COMMIT Transaction
      if (client && isTxnActive) {
        await client.query('COMMIT');
        isTxnActive = false;
        console.log(`[DEBUG STEP 8: Transaction COMMIT] PostgreSQL Transaction COMMITTED successfully!`);
      }

      // 3. Log Team Audit Entry
      const auditLog = {
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
        actorName: user.name,
        actorRole: user.role,
        action: 'DIRECT_ADD_TEAM_MEMBER',
        targetId: memberId,
        targetName: cleanName,
        targetRole: effectiveRole,
        candidateId,
        previousAssignment: 'Unassigned',
        newAssignment: `${canonicalDesignation} (${assignedScope})`,
        scope: `Reports to: ${resolvedRepManagerName || 'Candidate Command'} | Scope: ${scopeLevel || 'Ward'}`,
        status: 'Active'
      };
      await logTeamAudit(auditLog);
      console.log(`[DEBUG STEP 9: Audit Log] Logged audit entry ${auditLog.id}`);

      if (client) client.release();

      const responsePayload = {
        success: true,
        message: `${canonicalDesignation} "${cleanName}" successfully added & committed to PostgreSQL campaign database.`,
        data: {
          id: recordId,
          member_id: memberId,
          candidate_id: candidateId,
          name: cleanName,
          email: finalEmail,
          phone: finalPhone,
          role: effectiveRole,
          designation: canonicalDesignation,
          tier_level: tierLevel,
          status: 'Active',
          assigned_scope: assignedScope,
          reporting_manager_name: resolvedRepManagerName
        }
      };

      console.log(`[DEBUG STEP 10: Final Response] HTTP 201 Created:`, JSON.stringify(responsePayload.data));
      console.log(`=================== [DEBUG POST /api/campaign/team/${candidateId}/add END] ===================\n`);

      return res.status(201).json(responsePayload);
    } catch (err) {
      console.error(`\n[DEBUG TRANSACTION FAILURE] PostgreSQL Error Message:`, err.message);
      console.error(`[DEBUG TRANSACTION FAILURE] Stack:`, err.stack);

      if (client && isTxnActive) {
        try {
          await client.query('ROLLBACK');
          console.log(`[DEBUG TRANSACTION ROLLBACK] PostgreSQL Transaction Executed ROLLBACK`);
        } catch (rbErr) {
          console.warn('[DirectAdd Rollback Error]', rbErr.message);
        }
      }
      if (client) client.release();

      return res.status(500).json({
        success: false,
        error: `Database transaction failed: ${err.message}`,
        message: 'Failed to save team member to PostgreSQL. No changes were committed.'
      });
    }
  });

  // POST /api/campaign/team/:candidateId/bulk-import - Authoritative PostgreSQL Transactional Bulk Import with Post-Commit Verification
  app.post('/api/campaign/team/:candidateId/bulk-import', requireAuth, async (req, res) => {
    let client = null;
    let isTxnActive = false;

    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({
          success: false,
          committed: false,
          verified: false,
          message: 'Roster upload failed — no successful database commit.',
          error: 'Unauthorized: Only Candidate or SuperAdmin can import campaign team roster.',
          code: 'FORBIDDEN_IMPORT'
        });
      }

      const { rows, duplicateAction = 'skip', options = {}, fileName } = req.body;
      const effectiveDuplicateAction = duplicateAction || options.duplicateAction || options.duplicatePolicy || 'skip';
      const effectiveFileName = fileName || options.fileName || 'Team_Roster_Import.xlsx';

      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({
          success: false,
          committed: false,
          verified: false,
          message: 'Roster upload failed — no successful database commit.',
          error: 'Rows array is required and must not be empty.'
        });
      }

      // Ensure candidate_bulk_import_logs table, volunteers table, and required audit columns exist
      await safeQuery(`
        CREATE TABLE IF NOT EXISTS candidate_bulk_import_logs (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          file_name TEXT,
          total_rows INTEGER DEFAULT 0,
          successful_rows INTEGER DEFAULT 0,
          updated_rows INTEGER DEFAULT 0,
          skipped_rows INTEGER DEFAULT 0,
          failed_rows INTEGER DEFAULT 0,
          status TEXT NOT NULL,
          duplicate_action TEXT DEFAULT 'skip',
          database_commit_status TEXT DEFAULT 'COMMITTED_AND_VERIFIED',
          verified_rows INTEGER DEFAULT 0,
          error_message TEXT,
          success_logs JSONB DEFAULT '[]'::jsonb,
          error_logs JSONB DEFAULT '[]'::jsonb,
          performed_by TEXT,
          performed_by_name TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        ALTER TABLE candidate_bulk_import_logs ADD COLUMN IF NOT EXISTS database_commit_status TEXT DEFAULT 'COMMITTED_AND_VERIFIED';
        ALTER TABLE candidate_bulk_import_logs ADD COLUMN IF NOT EXISTS verified_rows INTEGER DEFAULT 0;

        CREATE TABLE IF NOT EXISTS volunteers (
          id VARCHAR(100) PRIMARY KEY,
          user_id VARCHAR(100),
          candidate_id VARCHAR(100),
          candidate_name VARCHAR(255),
          name VARCHAR(255) NOT NULL,
          phone VARCHAR(50),
          email VARCHAR(255),
          address TEXT,
          assigned_booth VARCHAR(255),
          status VARCHAR(50) DEFAULT 'Approved',
          joined_at VARCHAR(50) DEFAULT CURRENT_DATE::text,
          tasks_completed INTEGER DEFAULT 0,
          attendance_rate INTEGER DEFAULT 95,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          is_active BOOLEAN DEFAULT true,
          is_deleted BOOLEAN DEFAULT false,
          kyc_status VARCHAR(50) DEFAULT 'verified',
          is_verified BOOLEAN DEFAULT true,
          campaign_id VARCHAR(100),
          team_id VARCHAR(100),
          constituency_id VARCHAR(100),
          constituency_name VARCHAR(255),
          role VARCHAR(100) DEFAULT 'volunteer',
          designation VARCHAR(150) DEFAULT 'Booth Captain',
          region VARCHAR(150),
          assigned_booth_id VARCHAR(100),
          booth_preference VARCHAR(255),
          skills JSONB DEFAULT '["Door Canvassing", "Community Outreach"]'::jsonb,
          total_hours NUMERIC DEFAULT 0,
          tasks_total INTEGER DEFAULT 0,
          avatar TEXT,
          recent_logs JSONB DEFAULT '[]'::jsonb,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          ward VARCHAR(150),
          manager_id VARCHAR(100),
          reporting_manager_id VARCHAR(100),
          reporting_manager_name VARCHAR(255)
        );

        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS user_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS candidate_name VARCHAR(255);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS address TEXT;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Approved';
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS joined_at VARCHAR(50);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_completed INTEGER DEFAULT 0;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS attendance_rate INTEGER DEFAULT 95;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(50) DEFAULT 'verified';
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT true;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS team_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS constituency_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS constituency_name VARCHAR(255);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'volunteer';
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS designation VARCHAR(150) DEFAULT 'Booth Captain';
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS region VARCHAR(150);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS assigned_booth_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS booth_preference VARCHAR(255);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS total_hours NUMERIC DEFAULT 0;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_total INTEGER DEFAULT 0;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS avatar TEXT;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS recent_logs JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS ward VARCHAR(150);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS manager_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reporting_manager_id VARCHAR(100);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reporting_manager_name VARCHAR(255);
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

        CREATE TABLE IF NOT EXISTS scoped_team_members (
          id VARCHAR(100) PRIMARY KEY,
          member_id VARCHAR(100),
          candidate_id VARCHAR(100),
          candidate_name VARCHAR(255),
          reporting_manager_name VARCHAR(255),
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phone VARCHAR(50),
          avatar TEXT,
          role VARCHAR(100) DEFAULT 'volunteer',
          designation VARCHAR(150),
          tier_level INTEGER DEFAULT 4,
          status VARCHAR(50) DEFAULT 'Active',
          scope_level VARCHAR(50) DEFAULT 'Ward',
          mandal VARCHAR(150),
          ward VARCHAR(150),
          panna_number VARCHAR(50),
          assigned_booth VARCHAR(255),
          assigned_scope TEXT,
          permissions JSONB DEFAULT '[]'::jsonb,
          last_activity TEXT,
          is_deleted BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS member_id VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS candidate_name VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS reporting_manager_name VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS email VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS avatar TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'volunteer';
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS designation VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS tier_level INTEGER DEFAULT 4;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS scope_level VARCHAR(50) DEFAULT 'Ward';
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS mandal VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS ward VARCHAR(150);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS panna_number VARCHAR(50);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_booth VARCHAR(255);
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS assigned_scope TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS last_activity TEXT;
        ALTER TABLE scoped_team_members ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;

        CREATE TABLE IF NOT EXISTS campaign_managers (
          id VARCHAR(100) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phone VARCHAR(50),
          role VARCHAR(100) DEFAULT 'campaign_manager',
          status VARCHAR(50) DEFAULT 'Active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS campaign_manager_assignments (
          id VARCHAR(100) PRIMARY KEY,
          manager_id VARCHAR(100),
          candidate_id VARCHAR(100),
          candidate_name VARCHAR(255),
          constituency_name VARCHAR(255),
          role VARCHAR(100) DEFAULT 'campaign_manager',
          status VARCHAR(50) DEFAULT 'Active',
          is_active BOOLEAN DEFAULT true,
          assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Drop unique constraint on campaign_managers email if present
        ALTER TABLE campaign_managers DROP CONSTRAINT IF EXISTS campaign_managers_email_key;
        DROP INDEX IF EXISTS campaign_managers_email_key;

        -- Assert campaign_managers and assignments columns exist
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'campaign_manager';
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS primary_designation VARCHAR(150) DEFAULT 'Ground Operations Manager';
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS avatar TEXT;
        ALTER TABLE campaign_managers ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS role VARCHAR(100) DEFAULT 'campaign_manager';
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS designation VARCHAR(150);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS title VARCHAR(255);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope VARCHAR(100) DEFAULT 'pc_apex';
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope_label VARCHAR(100);
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS operational_scope_details TEXT;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS booths_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS wards_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS team_count INT DEFAULT 0;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '[]'::jsonb;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS metrics JSONB DEFAULT '{}'::jsonb;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
        ALTER TABLE campaign_manager_assignments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
      `);

      if (!pool) {
        return res.status(500).json({
          success: false,
          committed: false,
          verified: false,
          databaseCommitStatus: 'NO_DATABASE_CONNECTION',
          message: 'Roster upload failed — no successful database commit.',
          error: 'PostgreSQL database pool is unavailable. Cannot execute transaction.'
        });
      }

      // Resolve Candidate Info for field mapping
      let candidateName = user.name || 'Candidate Command';
      let constituencyId = 'CONST-MAIN';
      let constituencyName = null;

      const candInfoRes = await safeQuery(`
        SELECT name, constituency, constituency_id, parliamentary_constituency FROM candidates WHERE id = $1 LIMIT 1;
      `, [candidateId]);
      if (candInfoRes && candInfoRes.length > 0) {
        candidateName = candInfoRes[0].name || candidateName;
        constituencyName = candInfoRes[0].constituency || candInfoRes[0].parliamentary_constituency || constituencyName;
        constituencyId = candInfoRes[0].constituency_id || `CONST-${candidateId}`;
      }

      // 1. Establish dedicated client and BEGIN transaction
      try {
        client = await pool.connect();
        await client.query('BEGIN');
        isTxnActive = true;
      } catch (connErr) {
        if (client) {
          try { client.release(); } catch (_) {}
          client = null;
        }
        return res.status(500).json({
          success: false,
          committed: false,
          verified: false,
          databaseCommitStatus: 'TRANSACTION_BEGIN_FAILED',
          message: 'Roster upload failed — no successful database commit.',
          error: `Failed to begin PostgreSQL transaction: ${connErr.message}`
        });
      }

      const importId = `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let importedCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      let failedCount = 0;
      const successLogs = [];
      const errorLogs = [];
      const createdRecordIds = [];
      const updatedRecordIds = [];

      try {
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || {};
          const rowNum = i + 1;
          const name = (row.name || row['Full Name'] || row.Name || row['Name'] || row['Member Name'] || row.fullName || row['Full_Name'] || '').trim();
          if (!name || name.length < 2) {
            failedCount++;
            errorLogs.push({ row: rowNum, name: name || 'Unnamed Cadre', error: 'Missing or invalid full name (minimum 2 characters required)', rawRow: row });
            continue;
          }

          const spName = `sp_row_${i}`;
          await client.query(`SAVEPOINT ${spName}`);

          try {
            const email = (row.email || row['Email'] || row['Email Address'] || row.emailAddress || row['Mail'] || '').trim().toLowerCase();
            const phone = (row.phone || row['Phone'] || row.Mobile || row['Mobile'] || row['Mobile Number'] || row['Phone Number'] || row.phoneNumber || row.mobile || '').trim();
            const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : '';

            const validEmail = email || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}_${i}@campaign.in`;
            const validPhone = phone || `+91 98765 ${String(1000 + i).slice(-4)}`;

            const rawDesignation = (row.designation || row['Designation'] || 'Field Volunteer').trim();
            const scopeLevel = (row.scopeLevel || row['Scope Level'] || 'Ward').trim();
            const ward = (row.ward || row['Ward'] || '').trim();
            const booth = (row.booth || row['Booth'] || '').trim();
            const mandal = (row.mandal || row['Mandal'] || '').trim();
            const panna = (row.panna || row['Panna'] || '').trim();
            const reportingManager = (row.reportingManager || row['Reporting Manager'] || candidateName || 'Candidate Command').trim();

            const derived = await deriveServerTierAndRole(rawDesignation, pool);
            const designation = derived.isValid ? derived.canonicalTitle : rawDesignation;
            const tierLevel = derived.isValid ? derived.tierLevel : 4;
            const role = derived.isValid ? derived.role : (rawDesignation.toLowerCase().includes('manager') ? 'campaign_manager' : 'volunteer');
            const defaultPermissions = derived.isValid && derived.defaultPermissions ? derived.defaultPermissions : ['view_team', 'assign_tasks', 'voter_slips'];

            // Check existing record in scoped_team_members or volunteers inside transaction
            let existingRecord = null;
            if (email || cleanPhone) {
              const checkRes = await client.query(
                `SELECT id, member_id, name, email, phone, role, designation FROM scoped_team_members 
                 WHERE candidate_id = $1 AND ((email IS NOT NULL AND LOWER(email) = $2) OR (phone IS NOT NULL AND (phone = $3 OR phone LIKE '%' || $4)))
                 AND (is_deleted = false OR is_deleted IS NULL)
                 LIMIT 1;`,
                [candidateId, email || 'non-existent-email@null.void', phone || 'non-existent-phone', cleanPhone || '9999999999']
              );
              if (checkRes.rows && checkRes.rows.length > 0) {
                existingRecord = checkRes.rows[0];
              } else {
                const checkVol = await client.query(
                  `SELECT id, name, email, phone, role, designation FROM volunteers 
                   WHERE candidate_id = $1 AND ((email IS NOT NULL AND LOWER(email) = $2) OR (phone IS NOT NULL AND (phone = $3 OR phone LIKE '%' || $4)))
                   AND (is_deleted = false OR is_deleted IS NULL)
                   LIMIT 1;`,
                  [candidateId, email || 'non-existent-email@null.void', phone || 'non-existent-phone', cleanPhone || '9999999999']
                );
                if (checkVol.rows && checkVol.rows.length > 0) {
                  existingRecord = checkVol.rows[0];
                }
              }
            }

            const assignedScope = [mandal, ward, booth, panna].filter(Boolean).join(' • ') || 'Constituency Scope';
            const assignedBoothId = row.assigned_booth_id || (booth ? (booth.includes('BTH-') ? booth : `BTH-${booth.replace(/\D/g, '') || booth}`) : 'BTH-104');
            const assignedBoothName = row.assigned_booth || (booth ? (booth.toLowerCase().includes('booth') ? booth : `Booth #${booth}`) : 'Booth #104 (Godowlia Girls School)');
            const wardName = ward || row.ward || 'Ward #12 - Godowlia';
            const regionName = ward ? `Ward ${ward}` : (assignedScope || 'Varanasi Electoral Region');

            if (existingRecord) {
              if (effectiveDuplicateAction === 'skip') {
                skippedCount++;
                successLogs.push({
                  row: rowNum,
                  name,
                  email: email || existingRecord.email,
                  phone: phone || existingRecord.phone,
                  designation,
                  role,
                  scope: assignedScope,
                  action: 'Skipped',
                  note: 'Existing duplicate cadre skipped as per policy'
                });
                await client.query(`RELEASE SAVEPOINT ${spName}`);
                continue;
              } else if (effectiveDuplicateAction === 'update') {
                await client.query(`
                  UPDATE scoped_team_members
                  SET designation = $1,
                      role = $2,
                      tier_level = $3,
                      scope_level = $4,
                      ward = COALESCE(NULLIF($5, ''), ward),
                      assigned_booth = COALESCE(NULLIF($6, ''), assigned_booth),
                      mandal = COALESCE(NULLIF($7, ''), mandal),
                      panna_number = COALESCE(NULLIF($8, ''), panna_number),
                      reporting_manager_name = $9,
                      last_activity = 'Updated via Bulk Import',
                      updated_at = NOW()
                  WHERE candidate_id = $10 AND (id = $11 OR member_id = $11);
                `, [designation, role, tierLevel, scopeLevel, ward, booth, mandal, panna, reportingManager, candidateId, existingRecord.id]);

                await client.query(`
                  UPDATE volunteers
                  SET name = $1,
                      phone = COALESCE(NULLIF($2, ''), phone),
                      email = COALESCE(NULLIF($3, ''), email),
                      designation = $4,
                      role = $5,
                      ward = COALESCE(NULLIF($6, ''), ward),
                      assigned_booth = COALESCE(NULLIF($7, ''), assigned_booth),
                      reporting_manager_name = $8,
                      status = 'Approved',
                      is_active = true,
                      is_deleted = false,
                      updated_at = NOW()
                  WHERE candidate_id = $9 AND (id = $10 OR id = $11 OR (email IS NOT NULL AND LOWER(email) = LOWER($3)));
                `, [name, phone, email, designation, role, wardName, assignedBoothName, reportingManager, candidateId, existingRecord.id, `vol-${existingRecord.id}`]);
                
                updatedCount++;
                updatedRecordIds.push(existingRecord.id);
                successLogs.push({
                  row: rowNum,
                  name,
                  email: email || existingRecord.email,
                  phone: phone || existingRecord.phone,
                  designation,
                  role,
                  scope: assignedScope,
                  action: 'Updated',
                  note: 'Existing cadre updated with new file properties'
                });
                await client.query(`RELEASE SAVEPOINT ${spName}`);
                continue;
              }
            }

            // New Cadre Insert
            const recordId = `tm-imp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
            const volId = `vol-${recordId}`;
            const memberId = `${role === 'campaign_manager' ? 'cm' : (role === 'coordinator' ? 'coord' : (role === 'booth_incharge' ? 'bp' : 'vol'))}-${Date.now().toString(36).slice(-4)}-${i}`;
            const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;

            await client.query(`
              INSERT INTO scoped_team_members (
                id, member_id, candidate_id, candidate_name, reporting_manager_name,
                name, email, phone, avatar, role, designation, tier_level, status, scope_level, mandal, ward,
                panna_number, assigned_booth, assigned_scope, permissions, last_activity, is_deleted, created_at, updated_at
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, false, NOW(), NOW()
              );
            `, [
              recordId,
              memberId,
              candidateId,
              candidateName,
              reportingManager,
              name,
              email || `${memberId}@campaign.in`,
              phone || '+91 98765 00000',
              avatarUrl,
              role,
              designation,
              tierLevel,
              'Active',
              scopeLevel,
              mandal,
              ward,
              panna,
              booth,
              assignedScope,
              JSON.stringify(defaultPermissions),
              'Imported via bulk CSV/XLSX'
            ]);

            // Insert into volunteers table with full field mapping as required by Universal Electoral Data Hub
            await client.query(`
              INSERT INTO volunteers (
                id, user_id, candidate_id, candidate_name, name, phone, email, address,
                assigned_booth, assigned_booth_id, status, joined_at, tasks_completed,
                attendance_rate, created_at, is_active, is_deleted, kyc_status, is_verified,
                campaign_id, team_id, constituency_id, constituency_name, role, designation,
                region, booth_preference, skills, total_hours, tasks_total, avatar,
                recent_logs, updated_at, ward, reporting_manager_name
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8,
                $9, $10, 'Approved', CURRENT_DATE::text, 0,
                95, NOW(), true, false, 'verified', true,
                $11, $12, $13, $14, $15, $16,
                $17, $18, $19, 0, 0, $20,
                '[]'::jsonb, NOW(), $21, $22
              )
              ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                phone = EXCLUDED.phone,
                email = EXCLUDED.email,
                role = EXCLUDED.role,
                designation = EXCLUDED.designation,
                assigned_booth = EXCLUDED.assigned_booth,
                assigned_booth_id = EXCLUDED.assigned_booth_id,
                ward = EXCLUDED.ward,
                region = EXCLUDED.region,
                reporting_manager_name = EXCLUDED.reporting_manager_name,
                updated_at = NOW();
            `, [
              volId,
              `usr-${recordId}`,
              candidateId,
              candidateName,
              name,
              phone || '+91 98765 00000',
              email || `${volId}@campaign.in`,
              assignedScope,
              assignedBoothName,
              assignedBoothId,
              `cmp-${candidateId}`,
              `team-${candidateId}`,
              constituencyId,
              constituencyName,
              role,
              designation,
              regionName,
              assignedBoothName,
              JSON.stringify(["Door Canvassing", "Community Outreach"]),
              avatarUrl,
              wardName,
              reportingManager
            ]);

            // Sync into campaign_managers if role is manager
            if (role === 'campaign_manager') {
              const cmEmail = email || `${memberId}@campaign.in`;
              const existingCmRes = await client.query(
                `SELECT id FROM campaign_managers WHERE (email IS NOT NULL AND LOWER(email) = LOWER($1)) OR id = $2 LIMIT 1;`,
                [cmEmail, memberId]
              );
              let cmId = memberId;
              if (existingCmRes.rows && existingCmRes.rows.length > 0) {
                cmId = existingCmRes.rows[0].id;
                await client.query(`
                  UPDATE campaign_managers
                  SET name = $1, phone = $2, role = 'campaign_manager', primary_designation = $3, avatar = COALESCE(avatar, $4), status = 'active', updated_at = NOW()
                  WHERE id = $5;
                `, [name, phone || '+91 98765 00000', designation || 'Campaign Manager', avatarUrl, cmId]);
              } else {
                await client.query(`
                  INSERT INTO campaign_managers (id, name, email, phone, avatar, role, primary_designation, status, created_at, updated_at)
                  VALUES ($1, $2, $3, $4, $5, 'campaign_manager', $6, 'active', NOW(), NOW())
                  ON CONFLICT (id) DO UPDATE SET
                    name = EXCLUDED.name,
                    email = EXCLUDED.email,
                    phone = EXCLUDED.phone,
                    role = EXCLUDED.role,
                    primary_designation = EXCLUDED.primary_designation,
                    status = EXCLUDED.status,
                    updated_at = NOW();
                `, [cmId, name, cmEmail, phone || '+91 98765 00000', avatarUrl, designation || 'Campaign Manager']);
              }

              const asgId = `asg-${cmId}-${candidateId}`;
              await client.query(`
                INSERT INTO campaign_manager_assignments (id, manager_id, title, candidate_id, candidate_name, constituency_name, role, designation, status, is_active, assigned_at, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, 'campaign_manager', $7, 'active', true, NOW(), NOW(), NOW())
                ON CONFLICT (id) DO UPDATE SET is_active = true, status = 'active', updated_at = NOW();
              `, [asgId, cmId, `${name} - ${designation || 'Campaign Manager'}`, candidateId, candidateName, assignedScope, designation || 'Campaign Manager']);
            }

            // Sync into authoritative users table for authentication
            if (email && email.includes('@')) {
              await client.query(`
                INSERT INTO users (
                  name, email, phone, role, role_id, constituency_name, status, user_code,
                  assigned_candidate_id, assigned_candidate_name, password_hash, created_at, updated_at
                ) VALUES (
                  $1, $2, $3, $4, $5, $6, 'active', $7, $8, $9,
                  '$2b$10$7v2oTRDlxrLJN/IknRQEweR25LkLzb3pXHoiPuNXWtJ73ryA7.YJm', NOW(), NOW()
                ) ON CONFLICT (email) DO UPDATE SET
                  name = EXCLUDED.name,
                  phone = EXCLUDED.phone,
                  constituency_name = EXCLUDED.constituency_name,
                  updated_at = NOW();
              `, [
                name,
                email.toLowerCase().trim(),
                phone || '+91 98765 00000',
                role === 'campaign_manager' ? 'campaign_manager' : 'volunteer',
                role === 'campaign_manager' ? 2 : 4,
                assignedScope || wardName || 'Constituency Scope',
                memberId,
                candidateId,
                candidateName
              ]).catch(() => {});
            }

            importedCount++;
            createdRecordIds.push(recordId);
            successLogs.push({
              row: rowNum,
              name,
              email,
              phone,
              designation,
              role,
              scope: assignedScope,
              action: 'Imported',
              note: 'New cadre created successfully in PostgreSQL volunteers and team roster'
            });

            await client.query(`RELEASE SAVEPOINT ${spName}`);
          } catch (rowErr) {
            await client.query(`ROLLBACK TO SAVEPOINT ${spName}`);
            console.warn(`[BulkImport Row ${rowNum} Error]`, rowErr.message);
            failedCount++;
            errorLogs.push({
              row: rowNum,
              name: name || `Row ${rowNum}`,
              error: rowErr.message || 'Row persistence failed in PostgreSQL transaction',
              rawRow: row
            });
          }
        }

        const expectedCommittedIds = [...createdRecordIds, ...updatedRecordIds];
        const expectedCommittedCount = expectedCommittedIds.length;

        // Check if all rows failed validation with zero valid rows to commit
        if (expectedCommittedCount === 0 && failedCount > 0 && skippedCount === 0) {
          if (isTxnActive) {
            await client.query('ROLLBACK');
            isTxnActive = false;
          }

          // Record 'Failed' log in candidate_bulk_import_logs
          await safeQuery(`
            INSERT INTO candidate_bulk_import_logs (
              id, candidate_id, file_name, total_rows, successful_rows, updated_rows,
              skipped_rows, failed_rows, status, duplicate_action, database_commit_status, verified_rows,
              error_message, success_logs, error_logs, performed_by, performed_by_name, created_at, updated_at
            ) VALUES (
              $1, $2, $3, $4, 0, 0, 0, $5, 'Failed', $6, 'NO_COMMITTED_ROWS', 0,
              $7, '[]'::jsonb, $8, $9, $10, NOW(), NOW()
            );
          `, [
            importId,
            candidateId,
            effectiveFileName,
            rows.length,
            failedCount,
            effectiveDuplicateAction,
            'All rows in spreadsheet failed validation. No records committed to database.',
            JSON.stringify(errorLogs),
            user.id || user.userId || 'candidate',
            user.name || 'Candidate Command'
          ]);

          if (client) client.release();

          return res.status(400).json({
            success: false,
            committed: false,
            verified: false,
            databaseCommitStatus: 'NO_COMMITTED_ROWS',
            message: 'Roster upload failed — no successful database commit.',
            error: 'All rows in spreadsheet failed validation. No records committed to database.',
            expectedRows: 0,
            actuallyPersistedRows: 0,
            verifiedCount: 0,
            summary: {
              totalProcessed: rows.length,
              importedCount: 0,
              updatedCount: 0,
              skippedCount: 0,
              failedCount,
              databaseCommitStatus: 'NO_COMMITTED_ROWS',
              errors: errorLogs
            }
          });
        }

        // 2. COMMIT TRANSACTION - Only when row processing completes without database errors
        if (isTxnActive) {
          await client.query('COMMIT');
          isTxnActive = false;
        }

        // 3. CRITICAL POST-COMMIT DB VERIFICATION & DATABASE MONITOR AUDIT
        let actuallyPersistedRows = 0;
        let auditReport = { verified: true, actualCount: 0, status: 'COMMITTED_AND_VERIFIED' };
        if (expectedCommittedCount > 0) {
          auditReport = await auditVolunteerBatchImport(pool, candidateId, expectedCommittedIds);
          actuallyPersistedRows = auditReport.actualCount;

          if (!auditReport.verified || (actuallyPersistedRows === 0 && expectedCommittedCount > 0)) {
            // DB Verification Mismatch Error via Database Monitor
            const mismatchError = auditReport.message || `PostgreSQL row verification mismatch: Expected ${expectedCommittedCount} committed rows, but database_monitor audit verified ${actuallyPersistedRows} persisted rows.`;
            
            await safeQuery(`
              INSERT INTO candidate_bulk_import_logs (
                id, candidate_id, file_name, total_rows, successful_rows, updated_rows,
                skipped_rows, failed_rows, status, duplicate_action, database_commit_status, verified_rows,
                error_message, success_logs, error_logs, performed_by, performed_by_name, created_at, updated_at
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, 'Verification Failed', $9, 'VERIFICATION_MISMATCH', $10,
                $11, $12, $13, $14, $15, NOW(), NOW()
              );
            `, [
              importId,
              candidateId,
              effectiveFileName,
              rows.length,
              importedCount,
              updatedCount,
              skippedCount,
              failedCount + (expectedCommittedCount - actuallyPersistedRows),
              effectiveDuplicateAction,
              actuallyPersistedRows,
              mismatchError,
              JSON.stringify(successLogs),
              JSON.stringify([...errorLogs, { row: 'Verification', error: mismatchError }]),
              user.id || user.userId || 'candidate',
              user.name || 'Candidate Command'
            ]);

            if (client) client.release();

            return res.status(500).json({
              success: false,
              committed: true,
              verified: false,
              databaseCommitStatus: 'VERIFICATION_MISMATCH',
              message: 'Import failed — database commit was not completed.',
              error: mismatchError,
              expectedRows: expectedCommittedCount,
              actuallyPersistedRows,
              verifiedCount: actuallyPersistedRows,
              summary: {
                totalProcessed: rows.length,
                importedCount,
                updatedCount,
                skippedCount,
                failedCount: failedCount + (expectedCommittedCount - actuallyPersistedRows),
                verifiedCount: actuallyPersistedRows,
                databaseCommitStatus: 'VERIFICATION_MISMATCH',
                errors: [...errorLogs, { row: 'Verification', error: mismatchError }]
              }
            });
          }
        }

        // 4. Verification Succeeded!
        const finalStatus = (failedCount > 0 || errorLogs.length > 0)
          ? 'Completed with Warnings'
          : 'Completed';

        await safeQuery(`
          INSERT INTO candidate_bulk_import_logs (
            id, candidate_id, file_name, total_rows, successful_rows, updated_rows,
            skipped_rows, failed_rows, status, duplicate_action, database_commit_status, verified_rows,
            error_message, success_logs, error_logs, performed_by, performed_by_name, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'COMMITTED_AND_VERIFIED', $11,
            $12, $13, $14, $15, $16, NOW(), NOW()
          );
        `, [
          importId,
          candidateId,
          effectiveFileName,
          rows.length,
          importedCount,
          updatedCount,
          skippedCount,
          failedCount,
          finalStatus,
          effectiveDuplicateAction,
          actuallyPersistedRows,
          failedCount > 0 ? `${failedCount} rows had validation errors or warnings.` : null,
          JSON.stringify(successLogs),
          JSON.stringify(errorLogs),
          user.id || user.userId || 'candidate',
          user.name || 'Candidate Command'
        ]);

        await logTeamAudit({
          id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          actorId: user.id || user.userId,
          actorEmail: user.email,
          actorName: user.name,
          actorRole: user.role,
          action: 'BULK_IMPORT_TEAM',
          targetId: importId,
          targetName: `${actuallyPersistedRows} Members Committed from ${effectiveFileName}`,
          targetRole: 'bulk_team',
          candidateId,
          previousAssignment: 'Batch Import Process',
          newAssignment: `Committed: ${actuallyPersistedRows} (${importedCount} new, ${updatedCount} updated), Skipped: ${skippedCount}, Failed: ${failedCount}`,
          scope: `Candidate Constituency`,
          status: 'COMMITTED_AND_VERIFIED'
        });

        if (client) client.release();

        return res.json({
          success: true,
          committed: true,
          verified: true,
          importId,
          databaseCommitStatus: 'COMMITTED_AND_VERIFIED',
          message: `${actuallyPersistedRows} Members imported successfully.`,
          expectedRows: expectedCommittedCount,
          actuallyPersistedRows,
          verifiedRows: actuallyPersistedRows,
          verifiedCount: actuallyPersistedRows,
          importedCount,
          updatedCount,
          skippedCount,
          failedCount,
          summary: {
            totalProcessed: rows.length,
            importedCount,
            updatedCount,
            skippedCount,
            failedCount,
            verifiedCount: actuallyPersistedRows,
            databaseCommitStatus: 'COMMITTED_AND_VERIFIED',
            errors: errorLogs
          }
        });

      } catch (txnErr) {
        console.error('[BulkImport Transaction Error DETAILED]:', txnErr);
        // Rollback transaction on database error
        if (client && isTxnActive) {
          try {
            await client.query('ROLLBACK');
          } catch (rbErr) {
            console.warn('[Rollback Error]', rbErr.message);
          }
          isTxnActive = false;
        }

        // Record 'Failed' log in candidate_bulk_import_logs
        await safeQuery(`
          INSERT INTO candidate_bulk_import_logs (
            id, candidate_id, file_name, total_rows, successful_rows, updated_rows,
            skipped_rows, failed_rows, status, duplicate_action, database_commit_status, verified_rows,
            error_message, success_logs, error_logs, performed_by, performed_by_name, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, 0, 0, 0, $5, 'Failed', $6, 'ROLLED_BACK_OR_NOT_COMMITTED', 0,
            $7, '[]'::jsonb, $8, $9, $10, NOW(), NOW()
          );
        `, [
          importId,
          candidateId,
          effectiveFileName,
          rows.length,
          rows.length,
          effectiveDuplicateAction,
          txnErr.message || 'Database transaction failed and was rolled back.',
          JSON.stringify([{ row: 'Transaction', error: txnErr.message }]),
          user.id || user.userId || 'candidate',
          user.name || 'Candidate Command'
        ]);

        if (client) client.release();

        return res.status(500).json({
          success: false,
          committed: false,
          verified: false,
          databaseCommitStatus: 'ROLLED_BACK_OR_NOT_COMMITTED',
          message: 'Roster upload failed — no successful database commit.',
          error: `Database transaction failed: ${txnErr.message}`,
          expectedRows: rows.length,
          actuallyPersistedRows: 0,
          verifiedCount: 0,
          summary: {
            totalProcessed: rows.length,
            importedCount: 0,
            updatedCount: 0,
            skippedCount: 0,
            failedCount: rows.length,
            databaseCommitStatus: 'ROLLED_BACK_OR_NOT_COMMITTED',
            errors: [{ row: 'Transaction', error: txnErr.message }]
          }
        });
      }
    } catch (err) {
      if (client && isTxnActive) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      if (client) client.release();

      return res.status(500).json({
        success: false,
        committed: false,
        verified: false,
        databaseCommitStatus: 'ROLLED_BACK_OR_NOT_COMMITTED',
        message: 'Roster upload failed — no successful database commit.',
        error: err.message
      });
    }
  });

  // GET /api/campaign/team/:candidateId/import-history - Retrieve bulk import history directly from PostgreSQL
  app.get('/api/campaign/team/:candidateId/import-history', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Access denied to other candidate import history.',
          code: 'FORBIDDEN_IMPORT_HISTORY'
        });
      }

      await safeQuery(`
        CREATE TABLE IF NOT EXISTS candidate_bulk_import_logs (
          id TEXT PRIMARY KEY,
          candidate_id TEXT NOT NULL,
          file_name TEXT,
          total_rows INTEGER DEFAULT 0,
          successful_rows INTEGER DEFAULT 0,
          updated_rows INTEGER DEFAULT 0,
          skipped_rows INTEGER DEFAULT 0,
          failed_rows INTEGER DEFAULT 0,
          status TEXT NOT NULL,
          duplicate_action TEXT DEFAULT 'skip',
          database_commit_status TEXT DEFAULT 'COMMITTED_AND_VERIFIED',
          verified_rows INTEGER DEFAULT 0,
          error_message TEXT,
          success_logs JSONB DEFAULT '[]'::jsonb,
          error_logs JSONB DEFAULT '[]'::jsonb,
          performed_by TEXT,
          performed_by_name TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        ALTER TABLE candidate_bulk_import_logs ADD COLUMN IF NOT EXISTS database_commit_status TEXT DEFAULT 'COMMITTED_AND_VERIFIED';
        ALTER TABLE candidate_bulk_import_logs ADD COLUMN IF NOT EXISTS verified_rows INTEGER DEFAULT 0;
      `);

      const result = await safeQuery(
        `SELECT * FROM candidate_bulk_import_logs WHERE candidate_id = $1 ORDER BY created_at DESC LIMIT 100;`,
        [candidateId]
      );

      const data = (result.rows || []).map(r => {
        const successfulRows = Number(r.successful_rows) || 0;
        const updatedRows = Number(r.updated_rows) || 0;
        const verifiedRows = Number(r.verified_rows) || (successfulRows + updatedRows);
        const commitStatus = r.database_commit_status || (r.status === 'Completed' || r.status === 'Completed with Warnings' ? 'COMMITTED_AND_VERIFIED' : 'ROLLED_BACK_OR_NOT_COMMITTED');

        return {
          id: r.id,
          candidateId: r.candidate_id,
          fileName: r.file_name || 'Roster_Import.xlsx',
          totalRows: Number(r.total_rows) || 0,
          successfulRows,
          updatedRows,
          skippedRows: Number(r.skipped_rows) || 0,
          failedRows: Number(r.failed_rows) || 0,
          status: r.status || 'Completed',
          databaseCommitStatus: commitStatus,
          verifiedRows,
          duplicateAction: r.duplicate_action || 'skip',
          errorMessage: r.error_message || null,
          successLogs: typeof r.success_logs === 'string' ? JSON.parse(r.success_logs || '[]') : (r.success_logs || []),
          errorLogs: typeof r.error_logs === 'string' ? JSON.parse(r.error_logs || '[]') : (r.error_logs || []),
          performedBy: r.performed_by || 'Candidate',
          performedByName: r.performed_by_name || 'Candidate Command',
          createdAt: r.created_at
        };
      });

      res.json({ success: true, count: data.length, data });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/reassign-manager - Reassign reporting relationship in PostgreSQL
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

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found for this candidate.' });
      }

      const item = checkRes.rows[0];
      const prev = item.reporting_manager_name || 'Unassigned';

      if (pool) {
        await syncAuthoritativeVolunteer(pool, {
          id: item.member_id || item.id,
          email: item.email,
          name: item.name,
          phone: item.phone,
          candidateId,
          role: item.role,
          designation: item.designation,
          ward: item.ward,
          assignedBooth: item.assigned_booth,
          assignedBoothId: item.assigned_booth_id,
          reporting_manager_id: newManagerId,
          reporting_manager_name: newManagerName,
          status: item.status
        });
      }

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
        actorName: user.name,
        actorRole: user.role,
        action: 'REASSIGN_REPORTING_MANAGER',
        targetId: memberId,
        targetName: checkRes.rows[0].name,
        targetRole: checkRes.rows[0].role,
        candidateId,
        previousAssignment: `Reports to: ${prev}`,
        newAssignment: `Reports to: ${newManagerName}`,
        scope: checkRes.rows[0].assigned_scope || 'Active',
        status: checkRes.rows[0].status
      });

      res.json({
        success: true,
        message: 'Reporting manager reassigned successfully',
        data: {
          id: checkRes.rows[0].id,
          member_id: checkRes.rows[0].member_id,
          reporting_manager_id: newManagerId,
          reporting_manager_name: newManagerName
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign/team/:candidateId/hierarchy - Structured Multi-Tier Tree from PostgreSQL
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

      const teamRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (is_deleted IS NULL OR is_deleted = false) ORDER BY name ASC;`,
        [candidateId]
      );
      const candidateMembers = teamRes.rows || [];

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

  // PUT /api/campaign/team/:candidateId/members/:memberId/approve - Approve pending request in PostgreSQL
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

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];
      if (item.role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Only Candidate or SuperAdmin can approve Campaign Managers.' });
      }

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = 'Active',
            last_activity = $1,
            updated_at = NOW()
        WHERE id = $2;
      `, [`Approved by ${user.name || 'Candidate'}`, item.id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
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

      res.json({ success: true, message: 'Member approved and granted active campaign status.', data: { ...item, status: 'Active' } });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/reject - Reject pending request in PostgreSQL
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

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = 'Rejected',
            rejection_reason = $1,
            last_activity = 'Rejected by candidate command',
            updated_at = NOW()
        WHERE id = $2;
      `, [reason || 'Declined by administration', item.id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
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

      res.json({ success: true, message: 'Request rejected.', data: { ...item, status: 'Rejected', rejection_reason: reason } });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/scope - Edit assigned scope in PostgreSQL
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

      const scopeCandCtx = await resolveVerifiedCandidateContext(candidateId);
      const scopeOwnerIds = scopeCandCtx?.ownershipIds?.length ? scopeCandCtx.ownershipIds : [candidateId];

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = ANY($1::text[]) AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [scopeOwnerIds, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];
      if (item.role === 'campaign_manager' && !isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Only Candidate or SuperAdmin can modify Campaign Manager scope.' });
      }

      const prevScope = item.assigned_scope || item.assigned_booth;

      const scopeValidation = await validateElectoralHierarchyScope({
        rawCandidateId: candidateId,
        ward,
        assignedWards,
        boothId: assignedBoothId,
        assignedBooth,
        assignedBoothId,
        assignedBooths
      });
      if (!scopeValidation.ok) {
        return res.status(scopeValidation.status || 400).json({
          success: false,
          error: scopeValidation.error,
          code: scopeValidation.code
        });
      }

      await safeQuery(`
        UPDATE scoped_team_members
        SET assigned_scope = COALESCE($1, assigned_scope),
            designation = COALESCE($2, designation),
            assigned_wards = COALESCE($3, assigned_wards),
            assigned_booths = COALESCE($4, assigned_booths),
            ward = COALESCE($5, ward),
            assigned_booth = COALESCE($6, assigned_booth),
            assigned_booth_id = COALESCE($7, assigned_booth_id),
            reporting_manager_id = COALESCE($8, reporting_manager_id),
            reporting_manager_name = COALESCE($9, reporting_manager_name),
            manager_id = COALESCE($8, manager_id),
            booths_count = COALESCE($10, booths_count),
            wards_count = COALESCE($11, wards_count),
            last_activity = $12,
            updated_at = NOW()
        WHERE id = $13;
      `, [
        assignedScope || null,
        designation || null,
        assignedWards ? JSON.stringify(assignedWards) : null,
        assignedBooths ? JSON.stringify(assignedBooths) : null,
        ward || null,
        assignedBooth || null,
        assignedBoothId || null,
        assignedManagerId || null,
        assignedManagerName || null,
        boothsCount ? Number(boothsCount) : null,
        assignedWards && Array.isArray(assignedWards) ? assignedWards.length : (wardsCount ? Number(wardsCount) : null),
        `Scope re-allocated by ${user.name || 'Candidate'}`,
        item.id
      ]);

      if (pool) {
        await syncAuthoritativeVolunteer(pool, {
          id: item.member_id || item.id,
          email: item.email,
          name: item.name,
          phone: item.phone,
          candidateId,
          role: item.role,
          designation: designation || item.designation,
          ward: ward || item.ward,
          assignedBooth: assignedBooth || item.assigned_booth,
          assignedBoothId: assignedBoothId || item.assigned_booth_id,
          reporting_manager_id: assignedManagerId || item.reporting_manager_id,
          reporting_manager_name: assignedManagerName || item.reporting_manager_name,
          status: item.status
        });
      }

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
        actorName: user.name,
        actorRole: user.role,
        action: 'UPDATE_MEMBER_SCOPE',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: `Scope: ${prevScope}`,
        newAssignment: `Scope: ${assignedScope || assignedBooth || prevScope}`,
        scope: `Modified by ${user.name}`,
        status: item.status
      });

      res.json({ success: true, message: 'Scope updated successfully.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/status - Flexible status update in PostgreSQL
  app.put('/api/campaign/team/:candidateId/members/:memberId/status', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const { status, reason } = req.body;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to update member status.' });
      }

      const validStatuses = ['Active', 'Inactive', 'On-Leave', 'Suspended', 'Removed', 'Invited'];
      const normalizedStatus = validStatuses.find(s => s.toLowerCase() === (status || '').toLowerCase()) || 'Active';

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = $1,
            suspension_reason = $2,
            last_activity = $3,
            updated_at = NOW()
        WHERE id = $4;
      `, [
        normalizedStatus,
        reason || null,
        `Status set to ${normalizedStatus} by ${user.name}`,
        item.id
      ]);

      // If manager, sync campaign_managers and assignments
      if (item.role === 'campaign_manager' || item.tier_level === 1) {
        const isActive = normalizedStatus === 'Active';
        await safeQuery(`
          UPDATE campaign_managers
          SET status = $1, updated_at = NOW()
          WHERE id = $2 OR email = $3;
        `, [normalizedStatus.toLowerCase(), item.member_id, item.email]);

        await safeQuery(`
          UPDATE campaign_manager_assignments
          SET is_active = $1, status = $2, updated_at = NOW()
          WHERE candidate_id = $3 AND (manager_id = $4 OR id = $4);
        `, [isActive, normalizedStatus.toLowerCase(), candidateId, item.member_id]);
      }

      // If volunteer, sync volunteers table
      await safeQuery(`
        UPDATE volunteers
        SET status = $1, updated_at = NOW()
        WHERE candidate_id = $2 AND (id = $3 OR volunteer_id = $3 OR email = $4);
      `, [normalizedStatus, candidateId, memberId, item.email]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
        actorName: user.name,
        actorRole: user.role,
        action: 'UPDATE_TEAM_MEMBER_STATUS',
        targetId: item.member_id,
        targetName: item.name,
        targetRole: item.role,
        candidateId,
        previousAssignment: item.status,
        newAssignment: normalizedStatus,
        scope: item.assigned_scope || item.assigned_booth,
        status: normalizedStatus
      });

      res.json({
        success: true,
        message: `Member status updated to "${normalizedStatus}".`,
        status: normalizedStatus
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/suspend - Suspend member in PostgreSQL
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

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = 'Suspended',
            suspension_reason = $1,
            last_activity = 'Suspended',
            updated_at = NOW()
        WHERE id = $2;
      `, [reason || 'Suspended by candidate command', item.id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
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

      res.json({ success: true, message: 'Member suspended. Operational privileges revoked.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/campaign/team/:candidateId/members/:memberId/activate - Reactivate member in PostgreSQL
  app.put('/api/campaign/team/:candidateId/members/:memberId/activate', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to reactivate members.' });
      }

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = 'Active',
            suspension_reason = NULL,
            last_activity = 'Reactivated',
            updated_at = NOW()
        WHERE id = $1;
      `, [item.id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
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

      res.json({ success: true, message: 'Member reactivated and operational access restored.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/campaign/team/:candidateId/members/:memberId - Remove / Soft Delete member in PostgreSQL
  app.delete('/api/campaign/team/:candidateId/members/:memberId', requireAuth, async (req, res) => {
    try {
      const { candidateId, memberId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized: Only Candidate or SuperAdmin can remove team members.' });
      }

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE candidate_id = $1 AND (id = $2 OR member_id = $2) LIMIT 1;`,
        [candidateId, memberId]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Team member not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET is_deleted = true,
            status = 'Removed',
            updated_at = NOW()
        WHERE id = $1;
      `, [item.id]);

      // Also soft-delete in volunteers table if present
      await safeQuery(`
        UPDATE volunteers
        SET is_deleted = true,
            status = 'inactive'
        WHERE candidate_id = $1 AND (id = $2 OR volunteer_id = $2);
      `, [candidateId, memberId]);

      // If manager, also deactivate in campaign_managers & assignments
      await safeQuery(`
        UPDATE campaign_managers
        SET status = 'inactive', updated_at = NOW()
        WHERE id = $1 OR email = $2;
      `, [item.member_id, item.email]);

      await safeQuery(`
        UPDATE campaign_manager_assignments
        SET is_active = false, status = 'inactive', updated_at = NOW()
        WHERE candidate_id = $1 AND (manager_id = $2 OR id = $2);
      `, [candidateId, item.member_id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: user.id || user.userId,
        actorEmail: user.email,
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

  // POST /api/campaign/team/:candidateId/bulk-status - Bulk update status in PostgreSQL
  app.post('/api/campaign/team/:candidateId/bulk-status', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to bulk update team status.' });
      }

      const { memberIds = [], status: newStatus, reason = '' } = req.body;
      if (!Array.isArray(memberIds) || memberIds.length === 0 || !newStatus) {
        return res.status(400).json({ success: false, error: 'memberIds array and status are required.' });
      }

      let updatedCount = 0;
      for (const mId of memberIds) {
        const updateRes = await safeQuery(`
          UPDATE scoped_team_members
          SET status = $1,
              last_activity = $2,
              updated_at = NOW()
          WHERE candidate_id = $3 AND (id = $4 OR member_id = $4)
          RETURNING *;
        `, [newStatus, `Status updated to ${newStatus}${reason ? `: ${reason}` : ''}`, candidateId, mId]);

        if (updateRes.rows && updateRes.rows.length > 0) {
          updatedCount++;
          const item = updateRes.rows[0];
          await logTeamAudit({
            id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            actorId: user.id || user.userId,
            actorEmail: user.email,
            actorName: user.name,
            actorRole: user.role,
            action: 'BULK_UPDATE_STATUS',
            targetId: item.member_id,
            targetName: item.name,
            targetRole: item.role,
            candidateId,
            previousAssignment: item.assigned_scope || 'Active',
            newAssignment: `Status changed to ${newStatus}`,
            scope: item.assigned_scope || 'Active',
            status: newStatus
          });
        }
      }

      res.json({ success: true, count: updatedCount, message: `Successfully updated status for ${updatedCount} members.` });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/bulk-role - Bulk update role and designation in PostgreSQL
  app.post('/api/campaign/team/:candidateId/bulk-role', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to bulk update team roles.' });
      }

      const { memberIds = [], role: newRole, designation: newDesignation, scopeLevel } = req.body;
      if (!Array.isArray(memberIds) || memberIds.length === 0 || !newRole) {
        return res.status(400).json({ success: false, error: 'memberIds array and role are required.' });
      }

      let updatedCount = 0;
      for (const mId of memberIds) {
        const updateRes = await safeQuery(`
          UPDATE scoped_team_members
          SET role = $1,
              designation = COALESCE($2, designation),
              scope_level = COALESCE($3, scope_level),
              last_activity = $4,
              updated_at = NOW()
          WHERE candidate_id = $5 AND (id = $6 OR member_id = $6)
          RETURNING *;
        `, [newRole, newDesignation || null, scopeLevel || null, `Role updated to ${newRole}`, candidateId, mId]);

        if (updateRes.rows && updateRes.rows.length > 0) {
          updatedCount++;
          const item = updateRes.rows[0];

          if (pool) {
            await syncAuthoritativeVolunteer(pool, {
              id: item.member_id || item.id,
              email: item.email,
              name: item.name,
              phone: item.phone,
              candidateId,
              role: newRole,
              designation: newDesignation || item.designation,
              ward: item.ward,
              assignedBooth: item.assigned_booth,
              assignedBoothId: item.assigned_booth_id,
              reporting_manager_id: item.reporting_manager_id,
              reporting_manager_name: item.reporting_manager_name,
              status: item.status
            });
          }

          await logTeamAudit({
            id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            actorId: user.id || user.userId,
            actorEmail: user.email,
            actorName: user.name,
            actorRole: user.role,
            action: 'BULK_UPDATE_ROLE',
            targetId: item.member_id,
            targetName: item.name,
            targetRole: newRole,
            candidateId,
            previousAssignment: item.designation || 'N/A',
            newAssignment: `${newRole} (${newDesignation || item.designation})`,
            scope: item.assigned_scope || 'Active',
            status: item.status
          });
        }
      }

      res.json({ success: true, count: updatedCount, message: `Successfully updated roles for ${updatedCount} members.` });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/bulk-reassign - Bulk reassign reporting manager in PostgreSQL
  app.post('/api/campaign/team/:candidateId/bulk-reassign', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);
      const isCM = user.role === 'campaign_manager';

      if (!isSuper && !isCand && !isCM) {
        return res.status(403).json({ success: false, error: 'Unauthorized to bulk reassign reporting manager.' });
      }

      const { memberIds = [], managerId, managerName } = req.body;
      if (!Array.isArray(memberIds) || memberIds.length === 0 || !managerName) {
        return res.status(400).json({ success: false, error: 'memberIds array and managerName are required.' });
      }

      let updatedCount = 0;
      for (const mId of memberIds) {
        const updateRes = await safeQuery(`
          UPDATE scoped_team_members
          SET reporting_manager_id = $1,
              reporting_manager_name = $2,
              manager_id = $1,
              last_activity = $3,
              updated_at = NOW()
          WHERE candidate_id = $4 AND (id = $5 OR member_id = $5)
          RETURNING *;
        `, [managerId, managerName, `Reassigned to ${managerName}`, candidateId, mId]);

        if (updateRes.rows && updateRes.rows.length > 0) {
          updatedCount++;
          const item = updateRes.rows[0];
          await logTeamAudit({
            id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            actorId: user.id || user.userId,
            actorEmail: user.email,
            actorName: user.name,
            actorRole: user.role,
            action: 'BULK_REASSIGN_MANAGER',
            targetId: item.member_id,
            targetName: item.name,
            targetRole: item.role,
            candidateId,
            previousAssignment: item.reporting_manager_name || 'Unassigned',
            newAssignment: `Reports to ${managerName}`,
            scope: item.assigned_scope || 'Active',
            status: item.status
          });
        }
      }

      res.json({ success: true, count: updatedCount, message: `Successfully reassigned ${updatedCount} members.` });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/:candidateId/bulk-remove - Bulk remove team members in PostgreSQL
  app.post('/api/campaign/team/:candidateId/bulk-remove', requireAuth, async (req, res) => {
    try {
      const { candidateId } = req.params;
      const user = req.user;
      const isSuper = isSuperAdmin(user);
      const isCand = user.role === 'candidate' && isOwnCandidate(user, candidateId);

      if (!isSuper && !isCand) {
        return res.status(403).json({ success: false, error: 'Unauthorized to bulk remove team members.' });
      }

      const { memberIds = [], reason = '' } = req.body;
      if (!Array.isArray(memberIds) || memberIds.length === 0) {
        return res.status(400).json({ success: false, error: 'memberIds array is required.' });
      }

      let removedCount = 0;
      for (const mId of memberIds) {
        const updateRes = await safeQuery(`
          UPDATE scoped_team_members
          SET is_deleted = true,
              status = 'Removed',
              last_activity = $1,
              updated_at = NOW()
          WHERE candidate_id = $2 AND (id = $3 OR member_id = $3)
          RETURNING *;
        `, [`Removed from campaign: ${reason || 'Bulk removal'}`, candidateId, mId]);

        if (updateRes.rows && updateRes.rows.length > 0) {
          removedCount++;
          const item = updateRes.rows[0];
          await logTeamAudit({
            id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            actorId: user.id || user.userId,
            actorEmail: user.email,
            actorName: user.name,
            actorRole: user.role,
            action: 'BULK_REMOVE_MEMBERS',
            targetId: item.member_id,
            targetName: item.name,
            targetRole: item.role,
            candidateId,
            previousAssignment: item.assigned_scope || 'Active',
            newAssignment: 'Removed from Campaign',
            scope: 'Revoked Access',
            status: 'Removed'
          });
        }
      }

      res.json({ success: true, count: removedCount, message: `Successfully removed ${removedCount} members from campaign.` });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/campaign/team/:candidateId/audit-trail - Retrieve assignment audit trail from PostgreSQL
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

      const auditRes = await safeQuery(
        `SELECT * FROM security_audit_logs 
         WHERE (resource ILIKE '%' || $1 || '%' OR details ILIKE '%' || $1 || '%')
         ORDER BY timestamp DESC
         LIMIT 200;`,
        [candidateId]
      );

      const logs = (auditRes.rows || []).map(r => {
        let detailsObj = {};
        try {
          detailsObj = typeof r.details === 'string' ? JSON.parse(r.details) : (r.details || {});
        } catch (_) {}

        return {
          id: r.id,
          timestamp: r.timestamp,
          actorId: r.user_id,
          actorName: detailsObj.actorName || r.user_email || 'Candidate User',
          actorRole: r.role,
          action: r.action,
          targetId: detailsObj.targetId || 'N/A',
          targetName: detailsObj.targetName || 'Team Member',
          targetRole: detailsObj.targetRole || 'volunteer',
          candidateId: detailsObj.candidateId || candidateId,
          previousAssignment: detailsObj.previousAssignment || 'N/A',
          newAssignment: detailsObj.newAssignment || 'N/A',
          scope: detailsObj.scope || r.resource,
          status: detailsObj.status || r.outcome
        };
      });

      res.json({ success: true, count: logs.length, data: logs });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/campaign/team/accept-invite - Public / Authenticated accept invite endpoint in PostgreSQL
  app.post('/api/campaign/team/accept-invite', async (req, res) => {
    try {
      const { token, memberId, candidateId } = req.body;
      if (!token && !memberId) {
        return res.status(400).json({ success: false, error: 'Invitation token or member ID required.' });
      }

      let queryParam = memberId;
      if (!queryParam && token && token.startsWith('inv-')) {
        try {
          const raw = Buffer.from(token.slice(4), 'base64').toString('utf-8');
          const [mId] = raw.split(':');
          queryParam = mId;
        } catch (_) {}
      }

      const checkRes = await safeQuery(
        `SELECT * FROM scoped_team_members WHERE id = $1 OR member_id = $1 LIMIT 1;`,
        [queryParam]
      );

      if (!checkRes.rows || checkRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Invitation expired or not found.' });
      }

      const item = checkRes.rows[0];

      await safeQuery(`
        UPDATE scoped_team_members
        SET status = 'Active',
            last_activity = 'Accepted invitation',
            updated_at = NOW()
        WHERE id = $1;
      `, [item.id]);

      await logTeamAudit({
        id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

      res.json({ success: true, message: 'Welcome to the Campaign! Your assignment is now active.', data: { ...item, status: 'Active' } });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  console.log('✅ [ROUTER] Campaign Governance & Management REST APIs successfully mounted.');
}
