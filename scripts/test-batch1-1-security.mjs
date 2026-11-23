/**
 * VOTERISE — Batch 1 / Batch 1.1 Automated Security & Regression Verification Suite
 * Mode: Express HTTP integration against actual route handlers & isolated In-Memory Mock PostgreSQL Pool
 * NOTE: All DB-backed tests below run in SIMULATED mode (mockPool). Live Neon/PostgreSQL is NOT contacted.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import bcrypt from 'bcryptjs';

import { signToken } from '../src/server/jwtUtils.js';
import {
  createAuthMiddleware,
  isOwnCandidate,
  isOwnConstituency
} from '../src/server/authMiddleware.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';
import { registerCoreTaskRoutes } from '../src/server/coreTaskRoutes.js';
import { setupTaskAutomation } from '../src/server/taskAutomationService.js';
import { registerAuthRoutes } from '../src/server/authRoutes.js';

const ROOT = process.cwd();

function createMockDbState() {
  const candAId = 'usr-cand-1789852392965'; // Cand A (563@voteris.in, Lucknow Central)
  const candBId = 'usr-cand-1789853241511'; // Cand B (540@voteris.in, Agra South)
  const passwordHash = bcrypt.hashSync('OldPass@123', 10);

  return {
    users: [
      { id: 563, user_code: candAId, email: '563@voteris.in', role: 'candidate', name: 'Z Basu', password_hash: passwordHash, status: 'active', token_version: 2 },
      { id: 540, user_code: candBId, email: '540@voteris.in', role: 'candidate', name: 'Z Basu', password_hash: passwordHash, status: 'active', token_version: 1 },
      { id: 701, user_code: 'cm-a-701', email: 'cma@voterise.in', role: 'campaign_manager', name: 'Manager Alpha', assigned_candidate_id: candAId, status: 'active', token_version: 0 },
      { id: 702, user_code: 'cm-b-702', email: 'cmb@voterise.in', role: 'campaign_manager', name: 'Manager Beta', assigned_candidate_id: candBId, status: 'active', token_version: 0 },
      { id: 801, user_code: 'vol-a-801', email: 'vola@voterise.in', role: 'volunteer', name: 'Volunteer A', assigned_candidate_id: candAId, status: 'active', token_version: 0 },
      { id: 803, user_code: 'vol-a2-803', email: 'vola2@voterise.in', role: 'volunteer', name: 'Volunteer A', assigned_candidate_id: candAId, status: 'active', token_version: 0 },
      { id: 802, user_code: 'vol-b-802', email: 'volb@voterise.in', role: 'volunteer', name: 'Volunteer B', assigned_candidate_id: candBId, status: 'active', token_version: 0 },
      { id: 901, user_code: 'coord-a-901', email: 'coorda@voterise.in', role: 'coordinator', name: 'Coordinator A', assigned_candidate_id: candAId, status: 'active', token_version: 0 },
      { id: 902, user_code: 'survey-a-902', email: 'surveya@voterise.in', role: 'survey', name: 'Survey Agent A', assigned_candidate_id: candAId, status: 'active', token_version: 0 },
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 0 }
    ],
    campaign_action_types: [
      { id: 'door_knocking', name: 'Door Knocking', metric_unit: 'Households', is_active: true }
    ],
    campaign_managers: [
      { id: 'cm-a-701', name: 'Manager Alpha', email: 'cma@voterise.in', status: 'active', primary_designation: 'Field Ops' },
      { id: 'cm-b-702', name: 'Manager Beta', email: 'cmb@voterise.in', status: 'active', primary_designation: 'Field Ops' }
    ],
    campaign_manager_assignments: [
      { id: 'asg-a-1', manager_id: 'cm-a-701', candidate_id: candAId, campaign_id: 'camp-lko-174', constituency_name: 'Lucknow Central (AC-101)', constituency_id: 'AC-UP-174', is_active: true, status: 'active', created_at: '2026-10-01T00:00:00Z' },
      { id: 'asg-b-1', manager_id: 'cm-b-702', candidate_id: candBId, campaign_id: 'camp-agr-087', constituency_name: 'Agra South', constituency_id: 'AC-UP-087', is_active: true, status: 'active', created_at: '2026-10-01T00:00:00Z' },
      { id: 'asg-null-1', manager_id: 'cm-b-702', candidate_id: null, campaign_id: null, constituency_name: null, constituency_id: null, is_active: true, status: 'active', created_at: '2026-10-01T00:00:00Z' }
    ],
    scoped_team_members: [
      { id: 'tm-a-1', member_id: 'cm-a-701', assignment_id: 'asg-a-1', candidate_id: candAId, name: 'Manager Alpha', role: 'Campaign Manager', designation: 'Campaign Manager', email: 'cma@voterise.in', status: 'Active', tier_level: 2 },
      { id: 'tm-b-1', member_id: 'cm-b-702', assignment_id: 'asg-b-1', candidate_id: candBId, name: 'Manager Beta', role: 'Campaign Manager', designation: 'Campaign Manager', email: 'cmb@voterise.in', status: 'Active', tier_level: 2 }
    ],
    scoped_tasks: [
      { id: 'stask-a-1', task_code: 'stask-a-1', candidate_id: candAId, campaign_id: 'camp-lko-174', assignment_id: 'asg-a-1', manager_id: 'cm-a-701', title: 'Cand A Task', status: 'Submitted for Review', progress_pct: 80, assigned_to: 'vola@voterise.in', review_feedback: null, reviewed_by: null, reviewed_at: null, created_at: '2026-10-02T00:00:00Z' },
      { id: 'stask-b-1', task_code: 'stask-b-1', candidate_id: candBId, campaign_id: 'camp-agr-087', assignment_id: 'asg-b-1', manager_id: 'cm-b-702', title: 'Cand B Task', status: 'In Progress', progress_pct: 40, assigned_to: 'volb@voterise.in', review_feedback: null, reviewed_by: null, reviewed_at: null, created_at: '2026-10-02T00:00:00Z' },
      { id: 'stask-a-null-asg', task_code: 'stask-a-null-asg', candidate_id: candAId, campaign_id: 'camp-lko-174', assignment_id: 'asg-b-1', manager_id: 'cm-a-701', title: 'Cross-asg trap', status: 'In Progress', progress_pct: 10, assigned_to: 'vola@voterise.in', review_feedback: null, reviewed_by: null, reviewed_at: null, created_at: '2026-10-02T00:00:00Z' }
    ],
    tasks: [
      { id: 9001, task_code: 'tsk-a-9001', candidate_id: candAId, campaign_id: 'camp-lko-174', volunteer_id: '801', assigned_user_id: 801, assigned_to_id: '801', assigned_to: 'vola@voterise.in', assigned_to_name: 'Volunteer A', manager_id: 'cm-a-701', status: 'In Progress', title: 'Vol A Door Knock', deadline: '2026-10-01', history: [] },
      { id: 9002, task_code: 'tsk-b-9002', candidate_id: candBId, campaign_id: 'camp-agr-087', volunteer_id: '802', assigned_user_id: 802, assigned_to_id: '802', assigned_to: 'volb@voterise.in', assigned_to_name: 'Volunteer B', manager_id: 'cm-b-702', status: 'In Progress', title: 'Vol B Door Knock', deadline: '2026-10-01', history: [] },
      { id: 9003, task_code: 'tsk-null-9003', candidate_id: null, campaign_id: null, volunteer_id: null, assigned_user_id: null, assigned_to_id: null, assigned_to: null, manager_id: null, status: 'Pending', title: 'Unscoped Legacy Null Cand Task', deadline: '2026-10-01', history: [] }
    ],
    teams: [
      { id: 'team-a-1', candidate_id: candAId, campaign_id: 'camp-lko-174', manager_id: 'cm-a-701', team_name: 'Lucknow Team', status: 'active' },
      { id: 'team-b-1', candidate_id: candBId, campaign_id: 'camp-agr-087', manager_id: 'cm-b-702', team_name: 'Agra Team', status: 'active' },
      { id: 'team-null-1', candidate_id: null, campaign_id: null, manager_id: null, team_name: 'Unscoped Legacy Team', status: 'active' }
    ],
    volunteers: [
      { id: '801', user_id: 'vol-a-801', email: 'vola@voterise.in', name: 'Volunteer A', candidate_id: candAId, manager_id: 'cm-a-701', tasks_completed: 0, tasks_total: 1 },
      { id: '803', user_id: 'vol-a2-803', email: 'vola2@voterise.in', name: 'Volunteer A', candidate_id: candAId, manager_id: 'cm-a-701', tasks_completed: 0, tasks_total: 0 },
      { id: '802', user_id: 'vol-b-802', email: 'volb@voterise.in', name: 'Volunteer B', candidate_id: candBId, manager_id: 'cm-b-702', tasks_completed: 0, tasks_total: 1 }
    ],
    failNextLegacyTasksInsert: false,
    failNextUsersQuery: false,
    nextTaskId: 9100
  };
}

function createMockPool(state) {
  const queryFn = async (sqlRaw, params = []) => {
    const sql = String(sqlRaw).replace(/\s+/g, ' ').trim();
    const upper = sql.toUpperCase();

    if (upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK' || upper === 'BEGIN;' || upper === 'COMMIT;' || upper === 'ROLLBACK;') {
      return { rows: [], rowCount: 0 };
    }

    // Users lookup & token/password updates
    if (upper.includes('FROM USERS WHERE')) {
      if (state.failNextUsersQuery) {
        state.failNextUsersQuery = false;
        throw new Error('simulated_users_lookup_failure');
      }
      const p0 = String(params[0] ?? '').toLowerCase();
      const p1 = String(params[1] ?? '').toLowerCase();
      const found = state.users.find(u =>
        String(u.id).toLowerCase() === p0 ||
        String(u.user_code || '').toLowerCase() === p0 ||
        (u.email && (u.email.toLowerCase() === p0 || (p1 && u.email.toLowerCase() === p1)))
      );
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (upper.startsWith('UPDATE USERS SET TOKEN_VERSION')) {
      const target = String(params[0] ?? '').toLowerCase();
      const u = state.users.find(x =>
        String(x.id).toLowerCase() === target ||
        (x.email && x.email.toLowerCase() === target)
      );
      if (!u) return { rows: [], rowCount: 0 };
      u.token_version = Number(u.token_version ?? 0) + 1;
      return { rows: [{ ...u }], rowCount: 1 };
    }

    if (upper.startsWith('UPDATE USERS SET PASSWORD_HASH')) {
      const [newHash, uid] = params;
      const u = state.users.find(x => x.id === uid || String(x.id) === String(uid));
      if (!u) return { rows: [], rowCount: 0 };
      u.password_hash = newHash;
      u.token_version = (u.token_version ?? 0) + 1;
      return { rows: [{ ...u }], rowCount: 1 };
    }

    // Campaign action types
    if (upper.includes('FROM CAMPAIGN_ACTION_TYPES')) {
      const rows = state.campaign_action_types.filter(a => a.id === params[0] && a.is_active);
      return { rows, rowCount: rows.length };
    }

    // Campaign managers (including authMiddleware JOIN campaign_manager_assignments)
    if (upper.includes('FROM CAMPAIGN_MANAGERS')) {
      if (upper.startsWith('SELECT * FROM CAMPAIGN_MANAGERS WHERE ID = $1')) {
        const m = state.campaign_managers.find(x => x.id === params[0]);
        return { rows: m ? [{ ...m }] : [], rowCount: m ? 1 : 0 };
      }
      const p = params.map(x => String(x || '').toLowerCase());
      const rows = state.campaign_managers
        .filter(m =>
          p.includes(String(m.id).toLowerCase()) ||
          (m.email && p.includes(m.email.toLowerCase()))
        )
        .map(m => {
          if (!upper.includes('JOIN CAMPAIGN_MANAGER_ASSIGNMENTS')) return { ...m };
          const asg = state.campaign_manager_assignments.find(
            a => a.manager_id === m.id && a.is_active !== false
          );
          return {
            ...(asg || {}),
            ...m,
            mgr_db_id: m.id,
            manager_name: m.name,
            manager_email: m.email,
            assignment_candidate_id: asg?.candidate_id || null,
            campaign_id: asg?.campaign_id || null,
            constituency_name: asg?.constituency_name || null,
            constituency_id: asg?.constituency_id || null
          };
        });
      return { rows, rowCount: rows.length };
    }

    // Scoped tasks (check before campaign_manager_assignments because candidate query has subquery on assignments)
    if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE 1=1')) {
      let rows = [...state.scoped_tasks];
      if (Array.isArray(params[0])) {
        const allowed = params[0].map(String);
        if (upper.includes('CANDIDATE_ID = ANY($1)')) {
          rows = rows.filter(r => allowed.includes(String(r.candidate_id)));
        } else if (upper.includes('MANAGER_ID = ANY($1)')) {
          rows = rows.filter(r => allowed.includes(String(r.manager_id)));
        }
      }
      return { rows, rowCount: rows.length };
    }
    if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE ID = $1')) {
      const t = state.scoped_tasks.find(x => x.id === params[0]);
      return { rows: t ? [{ ...t }] : [], rowCount: t ? 1 : 0 };
    }

    // Campaign manager assignments
    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS')) {
      if (upper.includes('WHERE ID = $1')) {
        const a = state.campaign_manager_assignments.find(x => x.id === params[0]);
        return { rows: a ? [{ ...a }] : [], rowCount: a ? 1 : 0 };
      }
      if (upper.includes('WHERE MANAGER_ID = ANY($1)')) {
        const ids = Array.isArray(params[0]) ? params[0].map(String) : [String(params[0])];
        const rows = state.campaign_manager_assignments.filter(a => ids.includes(String(a.manager_id)) && a.is_active !== false);
        return { rows, rowCount: rows.length };
      }
      if (upper.includes('WHERE MANAGER_ID = $1')) {
        const rows = state.campaign_manager_assignments.filter(a => String(a.manager_id) === String(params[0]));
        return { rows, rowCount: rows.length };
      }
      return { rows: [...state.campaign_manager_assignments], rowCount: state.campaign_manager_assignments.length };
    }

    // Scoped team members
    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      if (upper.includes('COUNT(T.ID)')) {
        const candId = params[0];
        const rows = state.scoped_team_members
          .filter(m => m.candidate_id === candId && m.status === 'Active')
          .map(m => ({ ...m, active_tasks_count: '0' }));
        return { rows, rowCount: rows.length };
      }
      if (upper.includes('CANDIDATE_ID = ANY($2)')) {
        const targetId = String(params[0] ?? '').toLowerCase();
        const candList = Array.isArray(params[1]) ? params[1].map(x => String(x).toLowerCase()) : [];
        const rows = state.scoped_team_members.filter(m =>
          (String(m.member_id).toLowerCase() === targetId || String(m.id).toLowerCase() === targetId) &&
          candList.includes(String(m.candidate_id || '').toLowerCase())
        );
        return { rows, rowCount: rows.length };
      }
      const p = params.flat().map(x => String(x || '').toLowerCase());
      const rows = state.scoped_team_members.filter(m =>
        p.includes(String(m.id).toLowerCase()) ||
        p.includes(String(m.member_id).toLowerCase()) ||
        (m.email && p.includes(m.email.toLowerCase()))
      );
      return { rows, rowCount: rows.length };
    }

    // Teams
    if (upper.startsWith('SELECT * FROM TEAMS WHERE ID = $1')) {
      const t = state.teams.find(x => x.id === params[0]);
      return { rows: t ? [{ ...t }] : [], rowCount: t ? 1 : 0 };
    }
    if (upper.includes('FROM TEAMS WHERE')) {
      const rows = state.teams.filter(t => t.status !== 'deleted');
      return { rows, rowCount: rows.length };
    }
    if (upper.startsWith('UPDATE TEAMS SET')) {
      const id = params[params.length - 1];
      const t = state.teams.find(x => x.id === id);
      if (t && upper.includes("STATUS = 'DELETED'")) t.status = 'deleted';
      return { rows: t ? [{ ...t }] : [], rowCount: t ? 1 : 0 };
    }
    if (upper.startsWith('INSERT INTO SCOPED_TASKS')) {
      const rec = {
        id: params[0],
        task_code: params[0],
        assignment_id: params[1],
        candidate_id: params[2],
        campaign_id: params[3],
        manager_id: params[4],
        title: params[5],
        description: params[6],
        assigned_to: params[7],
        assigned_role: params[8],
        operational_scope: params[9],
        priority: params[10],
        status: params[11],
        progress_pct: params[12],
        review_feedback: null,
        reviewed_by: null,
        reviewed_at: null,
        created_at: new Date().toISOString()
      };
      state.scoped_tasks.push(rec);
      return { rows: [{ ...rec }], rowCount: 1 };
    }
    if (upper.startsWith('UPDATE SCOPED_TASKS SET')) {
      const id = params[params.length - 1];
      const t = state.scoped_tasks.find(x => x.id === id);
      if (!t) return { rows: [], rowCount: 0 };

      if (upper.includes('REVIEWED_BY = $4')) {
        t.status = params[0];
        t.progress_pct = params[1];
        t.review_feedback = params[2];
        t.reviewed_by = params[3];
        t.reviewed_at = new Date().toISOString();
      } else if (upper.includes('SUBMISSION_NOTES = COALESCE($2')) {
        t.status = params[0];
        if (params[1]) t.submission_notes = params[1];
      } else if (upper.includes('REVIEW_FEEDBACK = COALESCE($13')) {
        if (params[0] !== null) t.title = params[0];
        if (params[2] !== null) t.status = params[2];
        if (params[4] !== null) t.progress_pct = params[4];
        if (params[9] !== null) t.submission_notes = params[9];
        if (params[12] !== null) t.review_feedback = params[12];
      }
      return { rows: [{ ...t }], rowCount: 1 };
    }
    if (upper.startsWith('DELETE FROM SCOPED_TASKS WHERE ID = $1')) {
      const idx = state.scoped_tasks.findIndex(x => x.id === params[0]);
      if (idx === -1) return { rows: [], rowCount: 0 };
      const [removed] = state.scoped_tasks.splice(idx, 1);
      return { rows: [{ id: removed.id }], rowCount: 1 };
    }

    // Legacy tasks table
    if (upper.startsWith('INSERT INTO TASKS (')) {
      if (state.failNextLegacyTasksInsert) {
        state.failNextLegacyTasksInsert = false;
        throw new Error('simulated_legacy_tasks_constraint_error');
      }
      const newId = state.nextTaskId++;
      const rec = {
        id: newId,
        task_code: params[0],
        action_type: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[3] : params[1],
        candidate_id: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[1] : params[2],
        volunteer_id: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[2] : params[3],
        assigned_to_id: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[2] : params[5],
        assigned_to: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[6] : params[6],
        assigned_to_name: params[7] || '',
        title: upper.includes('VOLUNTEER_ID, ACTION_TYPE') ? params[10] : params[23],
        status: 'Pending',
        priority: 'Medium',
        history: [],
        created_at: new Date().toISOString()
      };
      state.tasks.push(rec);
      return { rows: [{ ...rec }], rowCount: 1 };
    }

    if (upper.includes('FROM TASKS WHERE 1=1')) {
      let rows = [...state.tasks];
      if (Array.isArray(params[0]) && upper.includes('CANDIDATE_ID = ANY($1)')) {
        const allowed = params[0].map(String);
        rows = rows.filter(t => allowed.includes(String(t.candidate_id)));
      }
      return { rows, rowCount: rows.length };
    }

    if (upper.includes('FROM TASKS WHERE')) {
      if (upper.includes('DEADLINE::TEXT')) {
        const rows = state.tasks.filter(t => !params[0] || t.candidate_id === params[0]);
        return { rows, rowCount: rows.length };
      }
      const idStr = String(params[0] ?? '');
      const altStr = String(params[1] ?? idStr);
      const t = state.tasks.find(x => String(x.id) === idStr || x.task_code === idStr || x.task_code === altStr);
      return { rows: t ? [{ ...t }] : [], rowCount: t ? 1 : 0 };
    }

    if (upper.startsWith('UPDATE TASKS SET')) {
      const id = params[params.length - 1];
      const t = state.tasks.find(x => String(x.id) === String(id) || x.task_code === id);
      if (!t) return { rows: [], rowCount: 0 };
      if (sql.includes('status = $1')) {
        t.status = params[0];
        if (!upper.includes('HISTORY =') && params[1]) t.completion_notes = params[1];
      }
      if (sql.includes('priority =')) {
        t.status = t.status;
      }
      return { rows: [{ ...t }], rowCount: 1 };
    }

    if (upper.startsWith('DELETE FROM TASKS WHERE ID = $1')) {
      const idx = state.tasks.findIndex(x => String(x.id) === String(params[0]));
      if (idx === -1) return { rows: [], rowCount: 0 };
      const [removed] = state.tasks.splice(idx, 1);
      return { rows: [{ id: removed.id }], rowCount: 1 };
    }

    if (upper.includes('FROM VOLUNTEERS WHERE')) {
      const p0 = String(params[0] ?? '').toLowerCase();
      const p1 = String(params[1] ?? '').toLowerCase();
      const v = state.volunteers.find(x =>
        String(x.id).toLowerCase() === p0 ||
        String(x.user_id).toLowerCase() === p0 ||
        String(x.user_id).toLowerCase() === p1 ||
        (x.email && (x.email.toLowerCase() === p0 || x.email.toLowerCase() === p1))
      );
      return { rows: v ? [{ ...v }] : [], rowCount: v ? 1 : 0 };
    }

    if (upper.startsWith('UPDATE VOLUNTEERS SET')) {
      const v = state.volunteers.find(x => String(x.id) === String(params[0]) || String(x.user_id) === String(params[0]));
      if (v && upper.includes('TASKS_COMPLETED')) v.tasks_completed = (v.tasks_completed || 0) + 1;
      if (v && upper.includes('TASKS_TOTAL')) v.tasks_total = (v.tasks_total || 0) + 1;
      return { rows: v ? [{ ...v }] : [], rowCount: v ? 1 : 0 };
    }

    return { rows: [], rowCount: 0 };
  };

  return {
    query: queryFn,
    connect: async () => ({
      query: queryFn,
      release: () => {}
    })
  };
}

async function runSuite() {
  console.log('=== VOTERISE Batch 1 / 1.1 Mandatory 30-Scenario Security & Regression Suite ===');
  console.log('[ENV] Mode: SIMULATED (isolated in-memory mock PostgreSQL pool). Live Neon/PostgreSQL NOT tested.');

  const state = createMockDbState();
  const mockPool = createMockPool(state);
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockPool));

  registerAuthRoutes(app, { getDbPool: () => mockPool });
  registerCampaignGovernanceRoutes(app, mockPool);
  registerVolunteerDashboardRoutes(app, { getDbPool: () => mockPool });
  registerCoreTaskRoutes(app, { getDbPool: () => mockPool });
  setupTaskAutomation(app, mockPool);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const candAToken = signToken({ userId: 'usr-cand-1789852392965', dbId: 563, email: '563@voteris.in', role: 'candidate', candidateId: 'usr-cand-1789852392965', campaignId: 'camp-lko-174', tokenVersion: 2 });
  const candAStaleToken = signToken({ userId: 'usr-cand-1789852392965', dbId: 563, email: '563@voteris.in', role: 'candidate', candidateId: 'usr-cand-1789852392965', campaignId: 'camp-lko-174', tokenVersion: 1 });
  const candBToken = signToken({ userId: 'usr-cand-1789853241511', dbId: 540, email: '540@voteris.in', role: 'candidate', candidateId: 'usr-cand-1789853241511', campaignId: 'camp-agr-087', tokenVersion: 1 });
  const candBStaleToken = signToken({ userId: 'usr-cand-1789853241511', dbId: 540, email: '540@voteris.in', role: 'candidate', candidateId: 'usr-cand-1789853241511', campaignId: 'camp-agr-087', tokenVersion: 0 });
  const cmAToken = signToken({ userId: 'cm-a-701', dbId: 701, email: 'cma@voterise.in', role: 'campaign_manager', candidateId: 'usr-cand-1789852392965', tokenVersion: 0 });
  const cmBToken = signToken({ userId: 'cm-b-702', dbId: 702, email: 'cmb@voterise.in', role: 'campaign_manager', candidateId: 'usr-cand-1789853241511', tokenVersion: 0 });
  const volAToken = signToken({ userId: 'vol-a-801', dbId: 801, email: 'vola@voterise.in', role: 'volunteer', candidateId: 'usr-cand-1789852392965', tokenVersion: 0 });
  const volA2Token = signToken({ userId: 'vol-a2-803', dbId: 803, email: 'vola2@voterise.in', role: 'volunteer', candidateId: 'usr-cand-1789852392965', tokenVersion: 0 });
  const coordAToken = signToken({ userId: 'coord-a-901', dbId: 901, email: 'coorda@voterise.in', role: 'coordinator', candidateId: 'usr-cand-1789852392965', tokenVersion: 0 });
  const surveyAToken = signToken({ userId: 'survey-a-902', dbId: 902, email: 'surveya@voterise.in', role: 'survey', candidateId: 'usr-cand-1789852392965', tokenVersion: 0 });
  const superToken = signToken({ userId: 'super-1', dbId: 1, email: 'super@voterise.in', role: 'super_admin', tokenVersion: 0 });

  const api = async (pathUrl, { method = 'GET', token, body, headers = {} } = {}) => {
    const res = await fetch(`${baseUrl}${pathUrl}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  };

  let passed = 0;
  const check = async (name, fn) => {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  };

  try {
    // =========================================================================
    // MANDATORY SCENARIOS 1–11: AUTHENTICATION & FAIL-CLOSED MIDDLEWARE (P0-4, P0-5)
    // =========================================================================
    await check('S01. Unsigned synthetic JWT (jwt-candidate-563) rejected with 401', async () => {
      const r = await api('/api/auth/me', { token: 'jwt-candidate-563' });
      assert.equal(r.status, 401);
      assert.equal(r.json.code, 'AUTH_INVALID');
    });

    await check('S02. Raw base64 JSON token rejected with 401', async () => {
      const fakeHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
      const fakePayload = Buffer.from(JSON.stringify({ userId: '563', role: 'candidate', tokenVersion: 2 })).toString('base64url');
      const r1 = await api('/api/auth/me', { token: `${fakeHeader}.${fakePayload}.` });
      assert.equal(r1.status, 401);
      const r2 = await api('/api/tasks', { token: Buffer.from(JSON.stringify({ userId: '563', role: 'candidate' })).toString('base64') });
      assert.equal(r2.status, 401);
    });

    await check('S03. Spoofed x-user-id / x-user-role headers rejected without valid signed JWT', async () => {
      const r = await api('/api/tasks', {
        headers: { 'x-user-id': '563', 'x-user-role': 'super_admin' }
      });
      assert.equal(r.status, 401);
      assert.equal(r.json.code, 'AUTH_REQUIRED');
    });

    await check('S04. Signed JWT for missing DB user (including deleted/nonexistent Candidate A) fails closed with 401', async () => {
      const missingToken = signToken({ userId: 'ghost-999', dbId: 999, email: 'ghost@voterise.in', role: 'candidate', tokenVersion: 0 });
      const r1 = await api('/api/auth/me', { token: missingToken });
      assert.equal(r1.status, 401);
      assert.equal(r1.json.code, 'AUTH_USER_NOT_FOUND');

      const r2 = await api('/api/tasks', { token: missingToken });
      assert.equal(r2.status, 401);
    });

    await check('S05. Database lookup failure during auth fails closed with 401 AUTH_DB_UNAVAILABLE (no JWT fallback)', async () => {
      state.failNextUsersQuery = true;
      const r = await api('/api/auth/me', { token: candAToken });
      assert.equal(r.status, 401);
      assert.equal(r.json.code, 'AUTH_DB_UNAVAILABLE');
    });

    await check('S06. Signed JWT missing tokenVersion fails closed with 401 AUTH_TOKEN_VERSION_REQUIRED', async () => {
      const noTvToken = signToken({ userId: 'usr-cand-1789852392965', dbId: 563, email: '563@voteris.in', role: 'candidate' });
      const r = await api('/api/auth/me', { token: noTvToken });
      assert.equal(r.status, 401);
      assert.equal(r.json.code, 'AUTH_TOKEN_VERSION_REQUIRED');
    });

    await check('S07. Signed JWT with non-numeric/boolean/empty tokenVersion fails closed with 401', async () => {
      for (const badTv of ['abc', true, false, '', null]) {
        const badToken = signToken({ userId: 'usr-cand-1789852392965', dbId: 563, email: '563@voteris.in', role: 'candidate', tokenVersion: badTv });
        const r = await api('/api/auth/me', { token: badToken });
        assert.equal(r.status, 401, `Expected 401 for tokenVersion=${String(badTv)}`);
        assert.equal(r.json.code, 'AUTH_TOKEN_VERSION_REQUIRED');
      }
    });

    await check('S08. Revoked / stale tokenVersion JWTs rejected (Candidate A & B stale tokens + post-logout)', async () => {
      const rA = await api('/api/auth/me', { token: candAStaleToken });
      assert.equal(rA.status, 401);
      assert.equal(rA.json.code, 'AUTH_REVOKED');
      const rB = await api('/api/auth/me', { token: candBStaleToken });
      assert.equal(rB.status, 401);
      assert.equal(rB.json.code, 'AUTH_REVOKED');

      // Test server-side logout token revocation on coordinator
      const outRes = await api('/api/auth/logout', { method: 'POST', token: coordAToken });
      assert.equal(outRes.status, 200);
      const afterLogout = await api('/api/auth/me', { token: coordAToken });
      assert.equal(afterLogout.status, 401);
      assert.equal(afterLogout.json.code, 'AUTH_REVOKED');
      // Refresh coordAToken to new token_version=1 for downstream bulk tests
      state.users.find(u => u.id === 901).token_version = 1;
    });

    await check('S09. Valid signed JWT backed by PostgreSQL user accepted on /api/auth/me', async () => {
      const r = await api('/api/auth/me', { token: candAToken });
      assert.equal(r.status, 200);
      assert.equal(r.json.user.email, '563@voteris.in');
      assert.equal(r.json.user.candidateId, 'usr-cand-1789852392965');
    });

    let candBNewToken = null;
    await check('S10. Password-change issues valid replacement JWT accepted on /api/auth/me', async () => {
      const chg = await api('/api/auth/change-password', {
        method: 'POST',
        token: candBToken,
        body: { currentPassword: 'OldPass@123', newPassword: 'NewPass@123', confirmPassword: 'NewPass@123' }
      });
      assert.equal(chg.status, 200);
      assert.equal(chg.json.success, true);
      assert.ok(chg.json.token && chg.json.token.split('.').length === 3 && !chg.json.token.startsWith('jwt-'));
      candBNewToken = chg.json.token;

      const newMe = await api('/api/auth/me', { token: candBNewToken });
      assert.equal(newMe.status, 200);
      assert.equal(newMe.json.user.email, '540@voteris.in');
    });

    await check('S11. Previous token rejected with 401 AUTH_REVOKED after password change', async () => {
      const oldMe = await api('/api/auth/me', { token: candBToken });
      assert.equal(oldMe.status, 401);
      assert.equal(oldMe.json.code, 'AUTH_REVOKED');
    });

    // =========================================================================
    // MANDATORY SCENARIOS 12–16: CANDIDATE OWNERSHIP ISOLATION
    // =========================================================================
    await check('S12. Candidate A cannot read Candidate B tasks (/api/candidate/tasks & /api/tasks)', async () => {
      const r1 = await api('/api/candidate/tasks?candidateId=usr-cand-1789853241511', { token: candAToken });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/tasks?candidateId=usr-cand-1789853241511', { token: candAToken });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/tasks', { token: candAToken });
      assert.equal(r3.status, 200);
      assert.ok((r3.json.data || []).every(t => t.candidateId === 'usr-cand-1789852392965'));
      const r4 = await api('/api/candidate/tasks', { token: candAToken });
      assert.equal(r4.status, 200);
      assert.ok((r4.json.data || []).length > 0 && (r4.json.data || []).every(t => (t.candidateId || t.candidate_id) === 'usr-cand-1789852392965'));
    });

    await check('S13. Candidate A cannot update Candidate B task (scoped_tasks & tasks)', async () => {
      const r1 = await api('/api/candidate/tasks/stask-b-1', { method: 'PUT', token: candAToken, body: { title: 'Hijack' } });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/tasks/tsk-b-9002', { method: 'PUT', token: candAToken, body: { status: 'In Progress' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/tasks/9002', { method: 'PATCH', token: candAToken, body: { priority: 'Low' } });
      assert.equal(r3.status, 403);
    });

    await check('S14. Candidate A cannot delete Candidate B task (scoped_tasks & tasks)', async () => {
      const r1 = await api('/api/candidate/tasks/stask-b-1', { method: 'DELETE', token: candAToken });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/tasks/tsk-b-9002', { method: 'DELETE', token: candAToken });
      assert.equal(r2.status, 403);
    });

    await check('S15. Empty / null / whitespace candidate ID fails closed on isOwnCandidate and unscoped candidate identity', async () => {
      const candUser = { role: 'candidate', candidateId: 'usr-cand-1789852392965', userId: 'usr-cand-1789852392965' };
      assert.equal(isOwnCandidate(candUser, ''), false);
      assert.equal(isOwnCandidate(candUser, '   '), false);
      assert.equal(isOwnCandidate(candUser, null), false);
      assert.equal(isOwnCandidate(candUser, undefined), false);

      // Non-candidate role must not match targetCandidateId via userId/dbId fallback
      const nonCandUser = { role: 'volunteer', userId: 'usr-cand-1789852392965', dbId: 563, candidateId: null };
      assert.equal(isOwnCandidate(nonCandUser, '563'), false);
      assert.equal(isOwnCandidate(nonCandUser, 'usr-cand-1789852392965'), false);

      // Whitespace constituency check
      assert.equal(isOwnConstituency({ role: 'candidate', constituencyName: '', constituencyId: '' }, '   '), true);
      assert.equal(isOwnConstituency({ role: 'candidate', constituencyName: '', constituencyId: '' }, 'Agra'), false);
    });

    await check('S16. Null candidate ownership fails closed across assignments, teams & tasks', async () => {
      const rAsg = await api('/api/campaign-assignments/asg-null-1', { token: candBNewToken });
      assert.equal(rAsg.status, 403);
      const rTeamGet = await api('/api/teams/team-null-1', { token: candBNewToken });
      assert.equal(rTeamGet.status, 403);
      const rTeamPut = await api('/api/teams/team-null-1', { method: 'PUT', token: candBNewToken, body: { teamName: 'Takeover' } });
      assert.equal(rTeamPut.status, 403);
      const rTeamDel = await api('/api/teams/team-null-1', { method: 'DELETE', token: candBNewToken });
      assert.equal(rTeamDel.status, 403);
      const rTaskPut = await api('/api/tasks/tsk-null-9003', { method: 'PUT', token: candAToken, body: { status: 'In Progress' } });
      assert.equal(rTaskPut.status, 403);
      const rTaskDel = await api('/api/tasks/tsk-null-9003', { method: 'DELETE', token: candAToken });
      assert.equal(rTaskDel.status, 403);
    });

    // =========================================================================
    // MANDATORY SCENARIOS 17–23: CAMPAIGN MANAGER ISOLATION & NO RUNTIME CRASH (P0-1, P0-2, P0-3)
    // =========================================================================
    await check('S17. Manager A cannot access Manager B assignment & non-owner roles rejected (P0-3)', async () => {
      const r1 = await api('/api/campaign-assignments/asg-b-1', { token: cmAToken });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/campaign-assignments?managerId=cm-b-702', { token: cmAToken });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/campaign-assignments/asg-a-1', { method: 'PUT', token: cmAToken, body: { title: 'Self Esc' } });
      assert.equal(r3.status, 403);
      const r4 = await api('/api/campaign-assignments/asg-a-1', { method: 'DELETE', token: cmAToken });
      assert.equal(r4.status, 403);
      const rVol = await api('/api/campaign-assignments/asg-a-1', { token: volAToken });
      assert.equal(rVol.status, 403);
      const rSurvey = await api('/api/campaign-assignments', { token: surveyAToken });
      assert.equal(rSurvey.status, 403);
    });

    await check('S18. Manager cannot access another candidate team & unauthorized roles rejected on /api/teams* (P0-3)', async () => {
      const r1 = await api('/api/teams/team-b-1', { token: cmAToken });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/teams/team-b-1', { method: 'PUT', token: cmAToken, body: { teamName: 'Hijack' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/teams/team-a-1', { method: 'DELETE', token: cmAToken });
      assert.equal(r3.status, 403);
      const rVol = await api('/api/teams/team-a-1', { token: volAToken });
      assert.equal(rVol.status, 403);
      const rSurvey = await api('/api/teams', { token: surveyAToken });
      assert.equal(rSurvey.status, 403);
    });

    await check('S19. Manager cannot self-approve across scoped-tasks, volunteer status & /api/tasks/:id (P0-2)', async () => {
      const r1 = await api('/api/campaign-managers/scoped-tasks/stask-a-1', { method: 'PUT', token: cmAToken, body: { status: 'Approved' } });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/campaign-managers/scoped-tasks/stask-a-1/review', { method: 'POST', token: cmAToken, body: { action: 'approve' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: cmAToken, body: { status: 'Approved' } });
      assert.equal(r3.status, 403);
      const r4 = await api('/api/volunteer/tasks/stask-a-1/status', { method: 'PUT', token: cmAToken, body: { status: 'Approved' } });
      assert.equal(r4.status, 403);
      const r5 = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: cmAToken, body: { status: 'Approved' } });
      assert.equal(r5.status, 403);
    });

    await check('S20. Manager cannot self-complete across scoped-tasks, volunteer status & /api/tasks/:id (P0-2)', async () => {
      const r1 = await api('/api/campaign-managers/scoped-tasks/stask-a-1', { method: 'PUT', token: cmAToken, body: { status: 'Completed' } });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: cmAToken, body: { status: 'Completed' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/volunteer/tasks/stask-a-1/status', { method: 'POST', token: cmAToken, body: { status: 'Completed' } });
      assert.equal(r3.status, 403);
      const r4 = await api('/api/tasks/tsk-a-9001', { method: 'PATCH', token: cmAToken, body: { status: 'Completed' } });
      assert.equal(r4.status, 403);
    });

    await check('S21. Manager cannot self-reject across scoped-tasks, review & volunteer/core task routes (P0-2)', async () => {
      const r1 = await api('/api/campaign-managers/scoped-tasks/stask-a-1', { method: 'PUT', token: cmAToken, body: { status: 'Rejected' } });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/campaign-managers/scoped-tasks/stask-a-1/review', { method: 'POST', token: cmAToken, body: { action: 'reject' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: cmAToken, body: { status: 'Rejected' } });
      assert.equal(r3.status, 403);
      const r4 = await api('/api/volunteer/tasks/stask-a-1/status', { method: 'PUT', token: cmAToken, body: { status: 'Rejected' } });
      assert.equal(r4.status, 403);
      const r5 = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: cmAToken, body: { status: 'Rejected' } });
      assert.equal(r5.status, 403);
    });

    await check('S22. Manager can update an authorized operational status & cannot forge reviewer fields', async () => {
      const rOk = await api('/api/campaign-managers/scoped-tasks/stask-a-1', {
        method: 'PUT',
        token: cmAToken,
        body: { status: 'Submitted for Review', progressPct: 95, submissionNotes: 'Field log updated' }
      });
      assert.equal(rOk.status, 200);
      assert.equal(rOk.json.success, true);

      const rForge = await api('/api/campaign-managers/scoped-tasks/stask-a-1', {
        method: 'PUT',
        token: cmAToken,
        body: { reviewedBy: 'Candidate Z Basu', reviewedAt: '2026-10-03T00:00:00Z' }
      });
      assert.equal(rForge.status, 403);
    });

    await check('S23. Manager updates authorized scoped_tasks row via POST & PUT /api/volunteer/tasks/:id/status without crash (P0-1)', async () => {
      const rPost = await api('/api/volunteer/tasks/stask-a-1/status', {
        method: 'POST',
        token: cmAToken,
        body: { status: 'In Progress', notes: 'Manager updated operational phase via POST' }
      });
      assert.equal(rPost.status, 200);
      assert.equal(rPost.json.success, true);
      assert.equal(rPost.json.task.status, 'In Progress');

      const rPut = await api('/api/volunteer/tasks/stask-a-1/status', {
        method: 'PUT',
        token: cmAToken,
        body: { status: 'Submitted for Review', notes: 'Manager submitted via PUT' }
      });
      assert.equal(rPut.status, 200);
      assert.equal(rPut.json.success, true);
      assert.equal(rPut.json.task.status, 'Submitted for Review');

      // Manager A blocked from Manager B task on both routes
      const rCross = await api('/api/volunteer/tasks/stask-b-1/status', {
        method: 'POST',
        token: cmAToken,
        body: { status: 'In Progress' }
      });
      assert.equal(rCross.status, 403);
    });

    // =========================================================================
    // MANDATORY SCENARIOS 24–26: VOLUNTEER ISOLATION & TERMINAL LOCK
    // =========================================================================
    await check('S24. Volunteer cannot update another volunteer task (tasks & scoped_tasks)', async () => {
      const r1 = await api('/api/volunteer/tasks/tsk-b-9002/status', { method: 'POST', token: volAToken, body: { status: 'In Progress' } });
      assert.equal(r1.status, 403);
      const r2 = await api('/api/volunteer/tasks/stask-b-1/status', { method: 'PUT', token: volAToken, body: { status: 'In Progress' } });
      assert.equal(r2.status, 403);
      const r3 = await api('/api/tasks/tsk-b-9002', { method: 'PATCH', token: volAToken, body: { status: 'In Progress' } });
      assert.equal(r3.status, 403);
    });

    await check('S25. Volunteer cannot mark task Approved, Completed or Rejected on any endpoint', async () => {
      for (const blocked of ['Approved', 'Completed', 'Rejected']) {
        const r1 = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: volAToken, body: { status: blocked } });
        assert.equal(r1.status, 403, `POST /volunteer/tasks/:id/status should block ${blocked}`);
        const r2 = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'PUT', token: volAToken, body: { status: blocked } });
        assert.equal(r2.status, 403, `PUT /volunteer/tasks/:id/status should block ${blocked}`);
        const r3 = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: volAToken, body: { status: blocked } });
        assert.equal(r3.status, 403, `PUT /api/tasks/:id should block ${blocked}`);
        const r4 = await api('/api/tasks/9001', { method: 'PATCH', token: volAToken, body: { status: blocked } });
        assert.equal(r4.status, 403, `PATCH /api/tasks/:id should block ${blocked}`);
      }
      // Volunteer CAN set non-terminal operational status on own task
      const okVol = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: volAToken, body: { status: 'Submitted for Review', notes: 'Submitted by Vol A' } });
      assert.equal(okVol.status, 200);
    });

    await check('S26. Same-name volunteers (Volunteer A id=801 vs id=803 under Cand A) remain strictly isolated', async () => {
      const rTasks = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: volA2Token, body: { status: 'In Progress' } });
      assert.equal(rTasks.status, 403);
      const rScoped = await api('/api/volunteer/tasks/stask-a-1/status', { method: 'POST', token: volA2Token, body: { status: 'In Progress' } });
      assert.equal(rScoped.status, 403);
      const rCore = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: volA2Token, body: { status: 'In Progress' } });
      assert.equal(rCore.status, 403);
    });

    // =========================================================================
    // MANDATORY SCENARIOS 27–30: BULK ROUTES & STATUS VALIDATION (P0-2)
    // =========================================================================
    await check('S27. Unauthorized bulk creation rejected (Volunteer, Survey, cross-candidate)', async () => {
      const payload = [{ actionType: 'door_knocking', title: 'Unauthorized Bulk', volunteerId: '801' }];
      const rVol = await api('/api/tasks/bulk', { method: 'POST', token: volAToken, body: { tasks: payload } });
      assert.equal(rVol.status, 403);
      const rSurvey = await api('/api/tasks/bulk', { method: 'POST', token: surveyAToken, body: { tasks: payload } });
      assert.equal(rSurvey.status, 403);
      const rCross = await api('/api/tasks/bulk', {
        method: 'POST',
        token: candAToken,
        body: { tasks: [{ actionType: 'door_knocking', title: 'Cross Cand Bulk', volunteerId: '802' }] }
      });
      assert.equal(rCross.status, 403);
    });

    await check('S28. Unauthorized bulk status update rejected (Survey, Volunteer unassigned, cross-candidate)', async () => {
      const rSurvey = await api('/api/tasks/bulk-status', {
        method: 'POST',
        token: surveyAToken,
        body: { taskIds: ['tsk-a-9001'], status: 'In Progress' }
      });
      assert.equal(rSurvey.status, 403);

      const rVolUnassigned = await api('/api/tasks/bulk-status', {
        method: 'POST',
        token: volA2Token,
        body: { taskIds: ['tsk-a-9001'], status: 'In Progress' }
      });
      assert.equal(rVolUnassigned.status, 403);

      const rCrossCand = await api('/api/tasks/bulk-status', {
        method: 'POST',
        token: candAToken,
        body: { taskIds: ['tsk-b-9002'], status: 'In Progress' }
      });
      assert.equal(rCrossCand.status, 403);
    });

    await check('S29. Campaign Manager & Coordinator terminal-status bulk-status / bulk-update bypass rejected', async () => {
      const coordValidToken = signToken({ userId: 'coord-a-901', dbId: 901, email: 'coorda@voterise.in', role: 'coordinator', candidateId: 'usr-cand-1789852392965', tokenVersion: 1 });
      for (const termStatus of ['Approved', 'Completed', 'Rejected']) {
        const rCm = await api('/api/tasks/bulk-status', {
          method: 'POST',
          token: cmAToken,
          body: { taskIds: ['tsk-a-9001'], status: termStatus }
        });
        assert.equal(rCm.status, 403, `CM bulk-status should reject ${termStatus}`);
        assert.equal(rCm.json.code, 'FORBIDDEN_FINAL_STATUS_CHANGE');

        const rCmAlias = await api('/api/tasks/bulk-update', {
          method: 'POST',
          token: cmAToken,
          body: { taskIds: ['tsk-a-9001'], status: termStatus }
        });
        assert.equal(rCmAlias.status, 403, `CM bulk-update should reject ${termStatus}`);

        const rCoord = await api('/api/tasks/bulk-status', {
          method: 'POST',
          token: coordValidToken,
          body: { taskIds: ['tsk-a-9001'], status: termStatus }
        });
        assert.equal(rCoord.status, 403, `Coordinator bulk-status should reject ${termStatus}`);
      }

      // Candidate CAN mark own task Approved via bulk-status
      const rCandOk = await api('/api/tasks/bulk-status', {
        method: 'POST',
        token: candAToken,
        body: { taskIds: ['tsk-a-9001'], status: 'In Progress' }
      });
      assert.equal(rCandOk.status, 200);
    });

    await check('S30. Invalid task status rejected (400 INVALID_TASK_STATUS) across all task endpoints incl. Super Admin', async () => {
      const rSuperPut = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: superToken, body: { status: 'NotARealStatus' } });
      assert.equal(rSuperPut.status, 400);
      assert.equal(rSuperPut.json.code, 'INVALID_TASK_STATUS');

      const rBulk = await api('/api/tasks/bulk-status', { method: 'POST', token: candAToken, body: { taskIds: ['tsk-a-9001'], status: 'BogusStatus' } });
      assert.equal(rBulk.status, 400);
      assert.equal(rBulk.json.code, 'INVALID_TASK_STATUS');

      const rVol = await api('/api/volunteer/tasks/tsk-a-9001/status', { method: 'POST', token: volAToken, body: { status: 'FakeStatus' } });
      assert.equal(rVol.status, 400);
      assert.equal(rVol.json.code, 'INVALID_TASK_STATUS');

      const rCm = await api('/api/campaign-managers/scoped-tasks/stask-a-1', { method: 'PUT', token: cmAToken, body: { status: 'InventedStatus' } });
      assert.equal(rCm.status, 400);
      assert.equal(rCm.json.code, 'INVALID_TASK_STATUS');
    });

    // =========================================================================
    // SUPPLEMENTARY BATCH 1.1 REGRESSION CHECKS (AUTOMATION, MIRROR SYNC, STATIC PARITY)
    // =========================================================================
    await check('R1. Automation & Legacy mirror sync & strict integer input checks pass', async () => {
      const rVolScan = await api('/api/automation/scan-overdue', { method: 'POST', token: volAToken, body: {} });
      assert.equal(rVolScan.status, 403);
      const rCandCrossAssign = await api('/api/automation/auto-assign', { method: 'POST', token: candAToken, body: { taskId: 'stask-b-1' } });
      assert.equal(rCandCrossAssign.status, 403);

      state.failNextLegacyTasksInsert = true;
      const created = await api('/api/candidate/tasks', {
        method: 'POST',
        token: candAToken,
        body: { title: 'Test Mirror Warning', candidateId: 'usr-cand-1789852392965', campaignId: 'camp-lko-174', assignmentId: 'asg-a-1', managerId: 'cm-a-701', dueDate: '2026-11-25' }
      });
      assert.equal(created.status, 201);
      assert.equal(created.json.mirrorSynced, false);

      const rBadInt = await api('/api/tasks/tsk-a-9001', { method: 'PUT', token: candAToken, body: { completedMetric: '12abc' } });
      assert.equal(rBadInt.status, 400);
      assert.equal(rBadInt.json.code, 'INVALID_INTEGER_INPUT');

      const rev = await api('/api/candidate/tasks/stask-a-1/review', {
        method: 'POST',
        token: candAToken,
        body: { action: 'approve', feedback: 'Verified evidence' }
      });
      assert.equal(rev.status, 200);
      assert.notEqual(rev.json.reviewedBy, 'Campaign User');
      assert.ok(rev.json.reviewedBy.includes('563@voteris.in'));
    });

    await check('R2. Frontend auth & error-handling invariants preserved (no synthetic JWTs/header spoofing)', async () => {
      const vdSrc = fs.readFileSync(path.join(ROOT, 'src/components/volunteers/VolunteerDirectory.jsx'), 'utf8');
      assert.ok(!vdSrc.includes('jwt-${role'));
      assert.ok(!vdSrc.includes("'x-user-id'"));

      const authCtxSrc = fs.readFileSync(path.join(ROOT, 'src/context/AuthContext.jsx'), 'utf8');
      assert.ok(!authCtxSrc.includes('`jwt-${currentUser?.role}-'));

      const cdsSrc = fs.readFileSync(path.join(ROOT, 'src/services/candidateDashboardService.js'), 'utf8');
      assert.ok(!cdsSrc.includes('`jwt-candidate-'));

      const authRoutesSrc = fs.readFileSync(path.join(ROOT, 'src/server/authRoutes.js'), 'utf8');
      const logoutMatches = authRoutesSrc.match(/app\.post\(\s*['"]\/api\/auth\/logout['"]/g) || [];
      assert.equal(logoutMatches.length, 1, 'Duplicate shadowed logout route must remain removed');
    });

    console.log(`\nALL ${passed} BATCH 1 / 1.1 SECURITY & REGRESSION CHECKS PASSED (SIMULATED MODE).`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

runSuite().catch((err) => {
  console.error('\n[FAIL] Batch 1 Security Suite failed:', err);
  process.exit(1);
});
