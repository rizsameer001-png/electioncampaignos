/**
 * VOTERISE — Batch 2 Canonical Task Statuses & Authoritative Volunteer Identity Test Suite
 * Mode: Express HTTP integration against actual route handlers & isolated In-Memory Mock PostgreSQL Pool + static/unit checks.
 * NOTE: All DB-backed tests below run in SIMULATED mode (mockPool). Live Neon/PostgreSQL is NOT contacted.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';

import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';
import { registerCoreTaskRoutes } from '../src/server/coreTaskRoutes.js';
import { setupTaskAutomation } from '../src/server/taskAutomationService.js';
import {
  CANONICAL_TASK_STATUSES,
  normalizeTaskStatus,
  isValidTaskStatus,
  isTaskOverdue,
  validateTaskTransition
} from '../src/utils/canonicalTaskStatus.js';
import { getTaskTelemetry, getStoredTasks } from '../src/services/volunteerTaskService.js';
import { fetchVolunteerDashboardData, getVolunteerTasks, updateTaskStatus } from '../src/services/volunteerDashboardService.js';

const ROOT = process.cwd();

function createMockDbState() {
  const cand1Id = 'usr-cand-101';
  const cand2Id = 'usr-cand-202';

  return {
    users: [
      { id: 564, user_code: cand1Id, email: 'cand1@voterise.in', role: 'candidate', name: 'Candidate One', constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 0 },
      { id: 541, user_code: cand2Id, email: 'cand2@voterise.in', role: 'candidate', name: 'Candidate Two', constituency_name: 'Agra South', status: 'active', token_version: 0 },
      { id: 701, user_code: 'cm-101', email: 'cm1@voterise.in', role: 'campaign_manager', name: 'Manager Alpha', assigned_candidate_id: cand1Id, constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 0 },
      { id: 702, user_code: 'cm-202', email: 'cm2@voterise.in', role: 'campaign_manager', name: 'Manager Beta', assigned_candidate_id: cand2Id, constituency_name: 'Agra South', status: 'active', token_version: 0 },
      // Two volunteers in same candidate sharing display name "Rahul Kumar"
      { id: 801, user_code: 'vol-801', email: 'vol1@voterise.in', role: 'volunteer', name: 'Rahul Kumar', assigned_candidate_id: cand1Id, constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 0 },
      { id: 802, user_code: 'vol-802', email: 'vol2@voterise.in', role: 'volunteer', name: 'Rahul Kumar', assigned_candidate_id: cand1Id, constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 0 },
      // Third volunteer in different candidate also named "Rahul Kumar"
      { id: 803, user_code: 'vol-803', email: 'vol3@voterise.in', role: 'volunteer', name: 'Rahul Kumar', assigned_candidate_id: cand2Id, constituency_name: 'Agra South', status: 'active', token_version: 0 },
      // Volunteer with ambiguous duplicate volunteer records
      { id: 804, user_code: 'vol-804', email: 'voldup@voterise.in', role: 'volunteer', name: 'Duplicate Record Vol', assigned_candidate_id: cand1Id, constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 0 },
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 0 }
    ],
    campaign_managers: [
      { id: 'cm-101', name: 'Manager Alpha', email: 'cm1@voterise.in', status: 'active', primary_designation: 'Campaign Manager' },
      { id: 'cm-202', name: 'Manager Beta', email: 'cm2@voterise.in', status: 'active', primary_designation: 'Campaign Manager' }
    ],
    campaign_manager_assignments: [
      { id: 'asg-101', manager_id: 'cm-101', candidate_id: cand1Id, campaign_id: 'camp-101', constituency_name: 'Lucknow Central (AC-101)', constituency_id: 'AC-UP-174', is_active: true, status: 'active', created_at: '2026-10-01T00:00:00Z' },
      { id: 'asg-202', manager_id: 'cm-202', candidate_id: cand2Id, campaign_id: 'camp-202', constituency_name: 'Agra South', constituency_id: 'AC-UP-087', is_active: true, status: 'active', created_at: '2026-10-01T00:00:00Z' }
    ],
    volunteers: [
      { id: 'v-801', user_id: 'vol-801', email: 'vol1@voterise.in', name: 'Rahul Kumar', candidate_id: cand1Id, manager_id: 'cm-101', ward: 'Ward 12', assigned_booth: 'Booth 101', tasks_completed: 0, tasks_total: 2 },
      { id: 'v-802', user_id: 'vol-802', email: 'vol2@voterise.in', name: 'Rahul Kumar', candidate_id: cand1Id, manager_id: 'cm-101', ward: 'Ward 14', assigned_booth: 'Booth 102', tasks_completed: 0, tasks_total: 1 },
      { id: 'v-803', user_id: 'vol-803', email: 'vol3@voterise.in', name: 'Rahul Kumar', candidate_id: cand2Id, manager_id: 'cm-202', ward: 'Ward 99', assigned_booth: 'Booth 201', tasks_completed: 0, tasks_total: 1 },
      // Ambiguous duplicate records for voldup@voterise.in
      { id: 'v-804-a', user_id: 'vol-804', email: 'voldup@voterise.in', name: 'Duplicate Record Vol', candidate_id: cand1Id, manager_id: 'cm-101', tasks_completed: 0, tasks_total: 0 },
      { id: 'v-804-b', user_id: 'vol-804', email: 'voldup@voterise.in', name: 'Duplicate Record Vol', candidate_id: cand1Id, manager_id: 'cm-101', tasks_completed: 0, tasks_total: 0 }
    ],
    scoped_team_members: [
      { id: 'tm-cm-101', member_id: 'cm-101', assignment_id: 'asg-101', candidate_id: cand1Id, name: 'Manager Alpha', role: 'campaign_manager', designation: 'Campaign Manager', email: 'cm1@voterise.in', status: 'Active', tier_level: 2, is_active: true, is_deleted: false },
      { id: 'tm-801', member_id: 'v-801', assignment_id: 'asg-101', candidate_id: cand1Id, name: 'Rahul Kumar', role: 'volunteer', designation: 'Field Volunteer', email: 'vol1@voterise.in', ward: 'Ward 12', assigned_booth: 'Booth 101', reporting_manager_id: 'cm-101', status: 'Active', tier_level: 4, is_active: true, is_deleted: false },
      { id: 'tm-802', member_id: 'v-802', assignment_id: 'asg-101', candidate_id: cand1Id, name: 'Rahul Kumar', role: 'volunteer', designation: 'Field Volunteer', email: 'vol2@voterise.in', ward: 'Ward 14', assigned_booth: 'Booth 102', reporting_manager_id: 'cm-101', status: 'Active', tier_level: 4, is_active: true, is_deleted: false },
      { id: 'tm-803', member_id: 'v-803', assignment_id: 'asg-202', candidate_id: cand2Id, name: 'Rahul Kumar', role: 'volunteer', designation: 'Field Volunteer', email: 'vol3@voterise.in', ward: 'Ward 99', assigned_booth: 'Booth 201', reporting_manager_id: 'cm-202', status: 'Active', tier_level: 4, is_active: true, is_deleted: false }
    ],
    tasks: [
      {
        id: 1001,
        task_code: 'tsk-1001',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to_id: 'v-801',
        assigned_to: 'vol1@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'Assigned',
        priority: 'High',
        title: 'Vol 801 Door Knocking',
        deadline: '2099-12-31',
        due_date: '2099-12-31',
        history: []
      },
      {
        id: 1002,
        task_code: 'tsk-1002',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-802',
        assigned_user_id: 802,
        assigned_to_id: 'v-802',
        assigned_to: 'vol2@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'Assigned',
        priority: 'Medium',
        title: 'Vol 802 Door Knocking',
        deadline: '2099-12-31',
        due_date: '2099-12-31',
        history: []
      },
      {
        id: 1003,
        task_code: 'tsk-1003',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to_id: 'v-801',
        assigned_to: 'vol1@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'Completed',
        priority: 'Low',
        title: 'Vol 801 Completed Past Task',
        deadline: '2020-01-01',
        due_date: '2020-01-01',
        history: []
      },
      {
        id: 1004,
        task_code: 'tsk-1004',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to_id: 'v-801',
        assigned_to: 'vol1@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'Rejected',
        priority: 'Medium',
        title: 'Vol 801 Rejected Past Task',
        deadline: '2020-01-01',
        due_date: '2020-01-01',
        history: []
      },
      {
        id: 1005,
        task_code: 'tsk-1005',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to_id: 'v-801',
        assigned_to: 'vol1@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'Cancelled',
        priority: 'Medium',
        title: 'Vol 801 Cancelled Past Task',
        deadline: '2020-01-01',
        due_date: '2020-01-01',
        history: []
      },
      {
        id: 1006,
        task_code: 'stask-dedup-1',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to_id: 'v-801',
        assigned_to: 'vol1@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-101',
        status: 'In Progress',
        priority: 'High',
        title: 'Overdue Active & Deduplicated Task',
        deadline: '2020-01-01',
        due_date: '2020-01-01',
        history: []
      },
      {
        id: 2001,
        task_code: 'tsk-2001',
        candidate_id: cand2Id,
        campaign_id: 'camp-202',
        volunteer_id: 'v-803',
        assigned_user_id: 803,
        assigned_to_id: 'v-803',
        assigned_to: 'vol3@voterise.in',
        assigned_to_name: 'Rahul Kumar',
        manager_id: 'cm-202',
        status: 'Assigned',
        priority: 'High',
        title: 'Cand 2 Task for Vol 803',
        deadline: '2099-12-31',
        due_date: '2099-12-31',
        history: []
      }
    ],
    scoped_tasks: [
      {
        id: 'stask-dedup-1',
        task_code: 'stask-dedup-1',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Overdue Active & Deduplicated Task',
        status: 'In Progress',
        priority: 'High',
        progress_pct: 50,
        assigned_to: 'vol1@voterise.in',
        due_date: '2020-01-01',
        created_at: '2026-10-01T00:00:00Z'
      },
      {
        id: 'stask-name-only-trap',
        task_code: 'stask-name-only-trap',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Display-Name Only Assigned Trap',
        status: 'Assigned',
        priority: 'Medium',
        progress_pct: 0,
        assigned_to: 'Rahul Kumar', // ONLY display name — must NEVER match vol1 or vol2!
        due_date: '2099-12-31',
        created_at: '2026-10-02T00:00:00Z'
      },
      {
        id: 'stask-cm-review-1',
        task_code: 'stask-cm-review-1',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'CM Operational Workflow Task',
        status: 'Assigned',
        priority: 'High',
        progress_pct: 0,
        assigned_to: 'vol1@voterise.in',
        due_date: '2099-12-31',
        created_at: '2026-10-03T00:00:00Z'
      },
      {
        id: 'stask-cand-review-1',
        task_code: 'stask-cand-review-1',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Candidate Two-Step Approve Task',
        status: 'Submitted for Review',
        priority: 'High',
        progress_pct: 100,
        assigned_to: 'vol1@voterise.in',
        due_date: '2099-12-31',
        created_at: '2026-10-04T00:00:00Z'
      },
      {
        id: 'stask-cand-completed-past',
        task_code: 'stask-cand-completed-past',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Completed Past Task (Not Overdue)',
        status: 'Completed',
        priority: 'Low',
        progress_pct: 100,
        assigned_to: 'vol1@voterise.in',
        due_date: '2020-01-01',
        created_at: '2026-10-05T00:00:00Z'
      },
      {
        id: 'stask-auto-1',
        task_code: 'stask-auto-1',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Auto Assign Pending Task',
        status: 'Pending',
        priority: 'High',
        progress_pct: 0,
        assigned_to: null,
        due_date: '2099-12-31',
        created_at: '2026-10-06T00:00:00Z'
      },
      {
        id: 'stask-auto-fail',
        task_code: 'stask-auto-fail',
        candidate_id: cand1Id,
        campaign_id: 'camp-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Auto Assign Failure Task',
        status: 'Pending',
        priority: 'Medium',
        progress_pct: 0,
        assigned_to: null,
        due_date: '2099-12-31',
        created_at: '2026-10-07T00:00:00Z'
      }
    ],
    task_automation_alerts: [],
    failNextScopedTaskUpdateId: null,
    nextTaskId: 3000
  };
}

function createMockPool(state) {
  const queryFn = async (sqlRaw, params = []) => {
    const sql = String(sqlRaw).replace(/\s+/g, ' ').trim();
    const upper = sql.toUpperCase();

    if (upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK' || upper === 'BEGIN;' || upper === 'COMMIT;' || upper === 'ROLLBACK;') {
      return { rows: [], rowCount: 0 };
    }

    // Users lookup (authMiddleware, canonicalCandidateResolver, volunteerDashboardRoutes, resolveManagerScopeContext)
    if (upper.includes('FROM USERS') && upper.includes('WHERE')) {
      const pLower = params.map(x => String(x ?? '').toLowerCase());
      const rows = state.users.filter(u =>
        pLower.includes(String(u.id).toLowerCase()) ||
        (u.user_code && pLower.includes(String(u.user_code).toLowerCase())) ||
        (u.email && pLower.includes(String(u.email).toLowerCase()))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // Volunteers lookup (strict returns ALL matching rows for ambiguity detection)
    if (upper.includes('FROM VOLUNTEERS') && upper.includes('WHERE')) {
      const pLower = params.map(x => String(x ?? '').toLowerCase()).filter(Boolean);
      const rows = state.volunteers.filter(v =>
        pLower.includes(String(v.id).toLowerCase()) ||
        (v.user_id && pLower.includes(String(v.user_id).toLowerCase())) ||
        (v.email && pLower.includes(String(v.email).toLowerCase()))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // Campaign managers
    if (upper.includes('FROM CAMPAIGN_MANAGERS')) {
      const pLower = params.map(x => String(x ?? '').toLowerCase()).filter(Boolean);
      const rows = state.campaign_managers
        .filter(m => pLower.includes(String(m.id).toLowerCase()) || (m.email && pLower.includes(m.email.toLowerCase())))
        .map(m => {
          if (!upper.includes('JOIN CAMPAIGN_MANAGER_ASSIGNMENTS')) return { ...m };
          const asg = state.campaign_manager_assignments.find(a => a.manager_id === m.id && a.is_active !== false);
          return {
            ...(asg || {}),
            ...m,
            mgr_db_id: m.id,
            manager_name: m.name,
            manager_email: m.email,
            assignment_candidate_id: asg?.candidate_id || null,
            campaign_id: asg?.campaign_id || null
          };
        });
      return { rows, rowCount: rows.length };
    }

    // Campaign manager assignments
    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS')) {
      if (upper.includes('WHERE ID = $1')) {
        const a = state.campaign_manager_assignments.find(x => x.id === params[0]);
        return { rows: a ? [{ ...a }] : [], rowCount: a ? 1 : 0 };
      }
      const flat = params.flat().map(x => String(x ?? '').toLowerCase());
      const rows = state.campaign_manager_assignments.filter(a =>
        flat.includes(String(a.manager_id).toLowerCase()) && a.is_active !== false
      );
      return { rows, rowCount: rows.length };
    }

    // Scoped team members
    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      if (upper.includes('COUNT(T.ID)')) {
        // taskAutomationService findOptimalAssignee
        const candId = String(params[0] ?? '');
        const rows = state.scoped_team_members
          .filter(m => m.candidate_id === candId && m.status === 'Active' && m.role === 'volunteer')
          .map(m => {
            const activeCount = state.tasks.filter(t =>
              t.candidate_id === candId &&
              ['Pending', 'Assigned', 'In Progress', 'Correction Required'].includes(t.status) &&
              (t.volunteer_id === m.member_id || (m.email && t.assigned_to?.toLowerCase() === m.email.toLowerCase()))
            ).length;
            return { ...m, active_tasks_count: String(activeCount) };
          })
          .sort((a, b) => Number(a.active_tasks_count) - Number(b.active_tasks_count));
        return { rows, rowCount: rows.length };
      }
      if (upper.includes('CANDIDATE_ID = ANY($1)')) {
        const cands = Array.isArray(params[0]) ? params[0].map(String) : [];
        const aid = params[1] ? String(params[1]).trim() : null;
        const aname = params[2] ? String(params[2]).trim().toLowerCase() : null;
        const rows = state.scoped_team_members.filter(m =>
          cands.includes(String(m.candidate_id)) &&
          ((aid && (m.id === aid || m.member_id === aid)) || (aname && m.name?.trim().toLowerCase() === aname))
        );
        return { rows, rowCount: rows.length };
      }
      const pLower = params.flat().map(x => String(x ?? '').toLowerCase()).filter(Boolean);
      const rows = state.scoped_team_members.filter(m =>
        pLower.includes(String(m.id).toLowerCase()) ||
        pLower.includes(String(m.member_id).toLowerCase()) ||
        (m.email && pLower.includes(String(m.email).toLowerCase()))
      );
      return { rows, rowCount: rows.length };
    }

    // Scoped tasks queries
    if (upper.includes('FROM SCOPED_TASKS')) {
      if (upper.includes('LOWER(TRIM(TITLE))')) {
        const [candId, mgrId, titleVal] = params;
        const found = state.scoped_tasks.find(t =>
          t.candidate_id === candId &&
          (t.manager_id === mgrId || (!mgrId && !t.manager_id)) &&
          t.title?.trim().toLowerCase() === String(titleVal || '').trim().toLowerCase()
        );
        return { rows: found ? [{ id: found.id }] : [], rowCount: found ? 1 : 0 };
      }
      if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE CANDIDATE_ID = $1')) {
        const rows = state.scoped_tasks.filter(t => t.candidate_id === params[0]);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE ID = $1')) {
        const found = state.scoped_tasks.find(t => t.id === params[0]);
        return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
      }
      if (upper.startsWith('SELECT DISTINCT * FROM SCOPED_TASKS')) {
        // Volunteer query: strictly matches verified email, userCode, userId, or volId ONLY (NOT display name)
        const [uEmail, uCode, uId, vId, candList] = params;
        const emailLower = String(uEmail || '').trim().toLowerCase();
        const idKeys = [uCode, uId, vId].filter(Boolean).map(String);
        const rows = state.scoped_tasks.filter(t => {
          if (Array.isArray(candList) && !candList.includes(t.candidate_id)) return false;
          const asg = t.assigned_to ? String(t.assigned_to).trim() : '';
          if (!asg) return false;
          return (emailLower !== '' && asg.toLowerCase() === emailLower) || idKeys.includes(asg);
        });
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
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
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      return { rows: state.scoped_tasks.map(r => ({ ...r })), rowCount: state.scoped_tasks.length };
    }

    if (upper.startsWith('INSERT INTO SCOPED_TASKS')) {
      const rec = {
        id: params[0],
        task_code: params[0],
        assignment_id: params[1],
        manager_id: params[2],
        candidate_id: params[3],
        campaign_id: params[4],
        title: params[5],
        description: params[6],
        assigned_to: params[7],
        assigned_role: params[8],
        operational_scope: params[9],
        priority: params[10],
        status: params[11],
        progress_pct: params[12],
        due_date: params[16],
        created_at: new Date().toISOString()
      };
      const idx = state.scoped_tasks.findIndex(x => x.id === rec.id);
      if (idx >= 0) state.scoped_tasks[idx] = { ...state.scoped_tasks[idx], ...rec };
      else state.scoped_tasks.push(rec);
      return { rows: [{ ...rec }], rowCount: 1 };
    }

    if (upper.startsWith('UPDATE SCOPED_TASKS')) {
      const id = params[params.length - 1];
      if (state.failNextScopedTaskUpdateId && state.failNextScopedTaskUpdateId === id) {
        state.failNextScopedTaskUpdateId = null;
        return { rows: [], rowCount: 0 };
      }
      const t = state.scoped_tasks.find(x => x.id === id);
      if (!t) return { rows: [], rowCount: 0 };

      if (upper.includes("STATUS = 'ASSIGNED'") && upper.includes('ASSIGNED_TO = $1')) {
        t.assigned_to = params[0];
        if (params[1]) t.assigned_role = params[1];
        t.status = 'Assigned';
        return { rows: [{ id: t.id, status: t.status }], rowCount: 1 };
      }
      if (upper.includes('REVIEWED_BY = $4')) {
        t.status = params[0];
        t.progress_pct = params[1];
        t.review_feedback = params[2];
        t.reviewed_by = params[3];
        t.reviewed_at = new Date().toISOString();
      } else if (upper.includes("STATUS = 'SUBMITTED FOR REVIEW'")) {
        t.status = 'Submitted for Review';
        if (params[0] !== null) t.progress_pct = params[0];
        if (params[2] !== null) t.submission_notes = params[2];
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

    // Legacy tasks table
    if (upper.startsWith('INSERT INTO TASKS')) {
      const newId = state.nextTaskId++;
      const rec = {
        id: newId,
        task_code: params[0],
        candidate_id: params[1],
        campaign_id: params[2],
        title: params[3],
        description: params[4],
        assigned_to: params[5],
        priority: params[6],
        status: params[7],
        due_date: params[8],
        deadline: params[9],
        history: [],
        created_at: new Date().toISOString()
      };
      state.tasks.push(rec);
      return { rows: [{ ...rec }], rowCount: 1 };
    }

    if (upper.includes('FROM TASKS') && upper.includes('WHERE')) {
      if (upper.includes('DEADLINE::TEXT') && upper.includes('NOT IN')) {
        // scanOverdueTasks query in taskAutomationService.js
        const candId = params[0] || null;
        const terminalExcluded = new Set(['completed', 'approved', 'rejected', 'cancelled']);
        const nowTs = Date.now();
        const rows = state.tasks.filter(t => {
          if (candId && t.candidate_id !== candId) return false;
          if (terminalExcluded.has(String(t.status || '').toLowerCase())) return false;
          const d = t.deadline || t.due_date;
          return Boolean(d && new Date(d).getTime() < nowTs);
        });
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('FROM TASKS WHERE 1=1')) {
        let rows = [...state.tasks];
        if (Array.isArray(params[0])) {
          const allowed = params[0].map(String);
          rows = rows.filter(t => allowed.includes(String(t.candidate_id)));
        }
        if (upper.includes('ASSIGNED_USER_ID')) {
          const uIdNum = params[1] ?? params[0];
          const uId = params[2] ?? '';
          const uCode = params[3] ?? '';
          const vId = params[4] ?? '';
          // coreTaskRoutes.js pushes candAliases then uIdNum, uId, uCode, vId
          const n = params.length;
          const pNum = params[n - 4];
          const pUId = String(params[n - 3] ?? '');
          const pUCode = String(params[n - 2] ?? '');
          const pVId = String(params[n - 1] ?? '');
          rows = rows.filter(t =>
            (pNum !== null && t.assigned_user_id === pNum) ||
            (pUId !== '' && (t.volunteer_id === pUId || t.assigned_to_id === pUId)) ||
            (pUCode !== '' && (t.volunteer_id === pUCode || t.assigned_to_id === pUCode)) ||
            (pVId !== '' && (t.volunteer_id === pVId || t.assigned_to_id === pVId))
          );
        }
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('ASSIGNED_USER_ID = $1::INTEGER')) {
        const [uIdNum, uId, uCode, vId, vUserId, uEmail, candList] = params;
        const rows = state.tasks.filter(t => {
          if (Array.isArray(candList) && !candList.includes(t.candidate_id)) return false;
          return (
            (uIdNum !== null && t.assigned_user_id === Number(uIdNum)) ||
            (uId && (t.volunteer_id === uId || t.assigned_to_id === uId)) ||
            (uCode && (t.volunteer_id === uCode || t.assigned_to_id === uCode)) ||
            (vId && (t.volunteer_id === vId || t.assigned_to_id === vId)) ||
            (vUserId && t.volunteer_id === vUserId) ||
            (uEmail && t.assigned_to && t.assigned_to.toLowerCase().trim() === String(uEmail).toLowerCase())
          );
        });
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      // Single task lookup
      const idStr = String(params[0] ?? '');
      const altStr = String(params[1] ?? idStr);
      const found = state.tasks.find(t => String(t.id) === idStr || t.task_code === idStr || t.task_code === altStr);
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (upper.startsWith('UPDATE TASKS SET')) {
      const taskCodeParam = upper.includes('WHERE TASK_CODE = $2') && params.length >= 3 ? params[1] : params[params.length - 1];
      const t = state.tasks.find(x => String(x.id) === String(taskCodeParam) || x.task_code === String(taskCodeParam));
      if (!t) return { rows: [], rowCount: 0 };

      if (upper.includes('WHERE TASK_CODE = $2') || upper.includes('WHERE TASK_CODE = $3')) {
        // Mirror sync from campaignGovernanceRoutes or taskAutomationService
        if (upper.includes("STATUS = 'ASSIGNED'")) {
          t.assigned_to = params[0];
          t.assigned_to_id = params[1];
          t.status = 'Assigned';
        } else {
          t.status = params[0];
        }
        return { rows: [{ ...t }], rowCount: 1 };
      }

      if (upper.includes('STATUS = $1')) {
        t.status = params[0];
        if (upper.includes('COMPLETION_NOTES = COALESCE($2')) {
          if (params[1]) t.completion_notes = params[1];
        }
      }
      return { rows: [{ ...t }], rowCount: 1 };
    }

    if (upper.includes('FROM TASK_AUTOMATION_ALERTS')) {
      const found = state.task_automation_alerts.find(a => a.alert_key === params[0]);
      return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
    }
    if (upper.startsWith('INSERT INTO TASK_AUTOMATION_ALERTS')) {
      state.task_automation_alerts.push({
        task_id: params[0],
        candidate_id: params[1],
        recipient_user_id: params[2],
        alert_key: params[3]
      });
      return { rows: [], rowCount: 1 };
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
  console.log('=== VOTERISE Batch 2 Mandatory 30-Scenario Canonical Status & Identity Suite ===');
  console.log('[ENV] Mode: SIMULATED (isolated in-memory mock PostgreSQL pool). Live Neon/PostgreSQL NOT contacted.');

  const state = createMockDbState();
  const mockPool = createMockPool(state);
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockPool));

  registerCampaignGovernanceRoutes(app, mockPool);
  registerVolunteerDashboardRoutes(app, { getDbPool: () => mockPool });
  registerCoreTaskRoutes(app, { getDbPool: () => mockPool });
  setupTaskAutomation(app, mockPool);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const cand1Token = signToken({ userId: 'usr-cand-101', dbId: 564, email: 'cand1@voterise.in', role: 'candidate', candidateId: 'usr-cand-101', campaignId: 'camp-101', tokenVersion: 0 });
  const cand2Token = signToken({ userId: 'usr-cand-202', dbId: 541, email: 'cand2@voterise.in', role: 'candidate', candidateId: 'usr-cand-202', campaignId: 'camp-202', tokenVersion: 0 });
  const cm1Token = signToken({ userId: 'cm-101', dbId: 701, email: 'cm1@voterise.in', role: 'campaign_manager', candidateId: 'usr-cand-101', campaignId: 'camp-101', tokenVersion: 0 });
  const vol1Token = signToken({ userId: 'vol-801', dbId: 801, email: 'vol1@voterise.in', role: 'volunteer', candidateId: 'usr-cand-101', tokenVersion: 0 });
  const vol2Token = signToken({ userId: 'vol-802', dbId: 802, email: 'vol2@voterise.in', role: 'volunteer', candidateId: 'usr-cand-101', tokenVersion: 0 });
  const vol3Token = signToken({ userId: 'vol-803', dbId: 803, email: 'vol3@voterise.in', role: 'volunteer', candidateId: 'usr-cand-202', tokenVersion: 0 });
  const volDupToken = signToken({ userId: 'vol-804', dbId: 804, email: 'voldup@voterise.in', role: 'volunteer', candidateId: 'usr-cand-101', tokenVersion: 0 });

  const api = async (urlPath, { method = 'GET', token, body } = {}) => {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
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
    // A. CANONICAL TASK STATUSES & TRANSITION RULES (B2-01 .. B2-12)
    // =========================================================================
    await check('B2-01. All 9 canonical statuses present & idempotently normalized', async () => {
      assert.equal(CANONICAL_TASK_STATUSES.length, 9);
      const expected = [
        'Pending',
        'Assigned',
        'In Progress',
        'Submitted for Review',
        'Correction Required',
        'Approved',
        'Completed',
        'Rejected',
        'Cancelled'
      ];
      assert.deepEqual(CANONICAL_TASK_STATUSES, expected);
      for (const s of expected) {
        assert.equal(normalizeTaskStatus(s), s);
        assert.equal(isValidTaskStatus(s), true);
      }
    });

    await check('B2-02. Legacy/snake-case aliases normalize to canonical statuses', async () => {
      assert.equal(normalizeTaskStatus('under_review'), 'Submitted for Review');
      assert.equal(normalizeTaskStatus('in_review'), 'Submitted for Review');
      assert.equal(normalizeTaskStatus('submitted'), 'Submitted for Review');
      assert.equal(normalizeTaskStatus('submitted_for_review'), 'Submitted for Review');
      assert.equal(normalizeTaskStatus('in_progress'), 'In Progress');
      assert.equal(normalizeTaskStatus('inprogress'), 'In Progress');
      assert.equal(normalizeTaskStatus('canceled'), 'Cancelled');
      assert.equal(normalizeTaskStatus('correction_requested'), 'Correction Required');
      assert.equal(normalizeTaskStatus('Correction Requested'), 'Correction Required');
    });

    await check('B2-03. Null, empty, non-string & bogus statuses fail validation cleanly', async () => {
      assert.equal(normalizeTaskStatus(null), null);
      assert.equal(normalizeTaskStatus(undefined), null);
      assert.equal(normalizeTaskStatus(''), null);
      assert.equal(normalizeTaskStatus('   '), null);
      assert.equal(normalizeTaskStatus(123), null);
      assert.equal(isValidTaskStatus('InvalidXYZ'), false);
      assert.equal(isValidTaskStatus('Overdue'), false);
      assert.equal(isValidTaskStatus(''), false);
    });

    await check('B2-04. Task status endpoints reject non-canonical statuses with 400 INVALID_TASK_STATUS', async () => {
      const r1 = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: vol1Token,
        body: { status: 'Overdue' }
      });
      assert.equal(r1.status, 400);
      assert.equal(r1.json.code, 'INVALID_TASK_STATUS');

      const r2 = await api('/api/tasks/tsk-1001', {
        method: 'PUT',
        token: cand1Token,
        body: { status: 'BogusStatus' }
      });
      assert.equal(r2.status, 400);
      assert.equal(r2.json.code, 'INVALID_TASK_STATUS');

      const r3 = await api('/api/candidate/tasks', {
        method: 'POST',
        token: cand1Token,
        body: { title: 'Invalid status create', managerId: 'cm-101', dueDate: '2099-12-31', status: 'Under Review Typo' }
      });
      assert.equal(r3.status, 400);
      assert.equal(r3.json.code, 'INVALID_TASK_STATUS');
    });

    await check('B2-05. Invalid state transitions rejected with 400 INVALID_TASK_TRANSITION', async () => {
      const r1 = await api('/api/tasks/tsk-1003', {
        method: 'PUT',
        token: cand1Token,
        body: { status: 'Pending' }
      });
      assert.equal(r1.status, 400);
      assert.equal(r1.json.code, 'INVALID_TASK_TRANSITION');

      const r2 = await api('/api/tasks/tsk-1004', {
        method: 'PUT',
        token: cand1Token,
        body: { status: 'Completed' }
      });
      assert.equal(r2.status, 400);
      assert.equal(r2.json.code, 'INVALID_TASK_TRANSITION');

      const r3 = await api('/api/tasks/tsk-1005', {
        method: 'PUT',
        token: cand1Token,
        body: { status: 'In Progress' }
      });
      assert.equal(r3.status, 400);
      assert.equal(r3.json.code, 'INVALID_TASK_TRANSITION');

      const t4 = validateTaskTransition('Pending', 'Completed', 'candidate');
      assert.equal(t4.valid, false);
      assert.equal(t4.statusCode, 400);
      assert.equal(t4.code, 'INVALID_TASK_TRANSITION');
    });

    await check('B2-06. Volunteer blocked with 403 FORBIDDEN_FINAL_STATUS_CHANGE on terminal statuses', async () => {
      for (const terminal of ['Completed', 'Approved', 'Rejected', 'Cancelled']) {
        const r = await api('/api/volunteer/tasks/1001/status', {
          method: 'POST',
          token: vol1Token,
          body: { status: terminal }
        });
        assert.equal(r.status, 403, `Expected 403 for volunteer setting ${terminal}`);
        assert.equal(r.json.code, 'FORBIDDEN_FINAL_STATUS_CHANGE');

        const bulkR = await api('/api/tasks/bulk-status', {
          method: 'POST',
          token: vol1Token,
          body: { taskIds: ['tsk-1001'], status: terminal }
        });
        assert.equal(bulkR.status, 403);
        assert.equal(bulkR.json.code, 'FORBIDDEN_FINAL_STATUS_CHANGE');
      }
    });

    await check('B2-07. Volunteer allowed Assigned -> In Progress -> Submitted for Review, blocked from regressing', async () => {
      const r1 = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: vol1Token,
        body: { status: 'In Progress', notes: 'Started field canvassing' }
      });
      assert.equal(r1.status, 200);
      assert.equal(r1.json.task.status, 'In Progress');

      const r2 = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: vol1Token,
        body: { status: 'Submitted for Review', notes: 'Completed booths' }
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.json.task.status, 'Submitted for Review');

      const rRegress = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: vol1Token,
        body: { status: 'In Progress' }
      });
      assert.equal(rRegress.status, 400);
      assert.equal(rRegress.json.code, 'INVALID_TASK_TRANSITION');
    });

    await check('B2-08. Campaign Manager operational transitions allowed; terminal & review routes blocked 403', async () => {
      const cmProg = await api('/api/campaign-managers/scoped-tasks/stask-cm-review-1', {
        method: 'PUT',
        token: cm1Token,
        body: { status: 'In Progress', progressPct: 50 }
      });
      assert.equal(cmProg.status, 200);
      assert.equal(cmProg.json.data.status, 'In Progress');

      const cmSub = await api('/api/campaign-managers/scoped-tasks/stask-cm-review-1/submit', {
        method: 'POST',
        token: cm1Token,
        body: { submissionNotes: 'Booth work submitted' }
      });
      assert.equal(cmSub.status, 200);
      assert.equal(cmSub.json.data.status, 'Submitted for Review');

      const cmCorr = await api('/api/campaign-managers/scoped-tasks/stask-cm-review-1', {
        method: 'PUT',
        token: cm1Token,
        body: { status: 'Correction Required', notes: 'Re-verify booth 12' }
      });
      assert.equal(cmCorr.status, 200);
      assert.equal(cmCorr.json.data.status, 'Correction Required');

      for (const term of ['Approved', 'Completed', 'Rejected', 'Cancelled']) {
        const cmTerm = await api('/api/campaign-managers/scoped-tasks/stask-cm-review-1', {
          method: 'PUT',
          token: cm1Token,
          body: { status: term }
        });
        assert.equal(cmTerm.status, 403, `CM must be blocked from setting ${term}`);
        assert.equal(cmTerm.json.code, 'FORBIDDEN_FINAL_STATUS_CHANGE');
      }

      const cmRev = await api('/api/candidate/tasks/stask-cand-review-1/review', {
        method: 'POST',
        token: cm1Token,
        body: { action: 'approve', feedback: 'Self approve attempt' }
      });
      assert.equal(cmRev.status, 403);
      assert.equal(cmRev.json.code, 'FORBIDDEN_CANDIDATE_REVIEW');
    });

    await check('B2-09. Candidate review transitions (approve_only -> Approved -> Completed, request_revision, reject)', async () => {
      const rApproveOnly = await api('/api/candidate/tasks/stask-cand-review-1/review', {
        method: 'POST',
        token: cand1Token,
        body: { action: 'approve_only', feedback: 'Evidence verified' }
      });
      assert.equal(rApproveOnly.status, 200);
      assert.equal(rApproveOnly.json.status, 'Approved');

      const rComplete = await api('/api/candidate/tasks/stask-cand-review-1/review', {
        method: 'POST',
        token: cand1Token,
        body: { action: 'approve', feedback: 'Closed cleanly' }
      });
      assert.equal(rComplete.status, 200);
      assert.equal(rComplete.json.status, 'Completed');

      // Also create a submitted task to test request_revision and reject
      const rRev = await api('/api/candidate/tasks/1001', { method: 'GET', token: cand1Token });
      assert.ok(rRev.status === 200 || rRev.status === 404);
      const tCorr = validateTaskTransition('Submitted for Review', 'Correction Required', 'candidate');
      assert.equal(tCorr.valid, true);
      const tRej = validateTaskTransition('Submitted for Review', 'Rejected', 'candidate');
      assert.equal(tRej.valid, true);

      state.scoped_tasks.push({
        id: 'stask-rev-test',
        task_code: 'stask-rev-test',
        candidate_id: 'usr-cand-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Rev & Reject Test',
        status: 'Submitted for Review',
        progress_pct: 90
      });
      const rReqRev = await api('/api/candidate/tasks/stask-rev-test/review', {
        method: 'POST',
        token: cand1Token,
        body: { action: 'request_revision', feedback: 'Add booth photos' }
      });
      assert.equal(rReqRev.status, 200);
      assert.equal(rReqRev.json.status, 'Correction Required');

      // Advance back to Submitted for Review, then Reject
      state.scoped_tasks.find(t => t.id === 'stask-rev-test').status = 'Submitted for Review';
      const rReject = await api('/api/candidate/tasks/stask-rev-test/review', {
        method: 'POST',
        token: cand1Token,
        body: { action: 'reject', feedback: 'Duplicate report' }
      });
      assert.equal(rReject.status, 200);
      assert.equal(rReject.json.status, 'Rejected');
    });

    await check('B2-10. isTaskOverdue excludes Completed, Approved, Rejected, Cancelled even with past due dates', async () => {
      for (const nonOverdue of ['Completed', 'Approved', 'Rejected', 'Cancelled']) {
        assert.equal(isTaskOverdue({ status: nonOverdue, dueDate: '2020-01-01' }), false);
      }
      for (const activeStatus of ['Pending', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required']) {
        assert.equal(isTaskOverdue({ status: activeStatus, dueDate: '2020-01-01' }), true);
        assert.equal(isTaskOverdue({ status: activeStatus, dueDate: '2099-12-31' }), false);
      }
      assert.equal(isTaskOverdue({ status: 'In Progress', dueDate: 'Pending' }), false);
      assert.equal(isTaskOverdue({ status: 'In Progress', dueDate: null }), false);
    });

    await check('B2-11. /api/candidate/tasks/stats & /api/automation/scan-overdue exclude terminal statuses from overdue', async () => {
      const statsRes = await api('/api/candidate/tasks/stats', { token: cand1Token });
      assert.equal(statsRes.status, 200);
      // stask-cand-completed-past has due_date 2020-01-01 & status Completed -> must NOT be overdue
      // Only stask-dedup-1 (In Progress, 2020-01-01) is overdue among scoped_tasks
      assert.equal(statsRes.json.data.summary.overdue, 1);

      const scanRes = await api('/api/automation/scan-overdue', {
        method: 'POST',
        token: cand1Token,
        body: { candidateId: 'usr-cand-101' }
      });
      assert.equal(scanRes.status, 200);
      // In state.tasks, Completed (1003), Rejected (1004), Cancelled (1005) have 2020-01-01, while only 1006 (In Progress, 2020-01-01) is active overdue
      assert.equal(scanRes.json.data.overdueFound, 1);
      assert.equal(state.task_automation_alerts.length, 1);
      assert.equal(state.task_automation_alerts[0].task_id, 1006);
    });

    await check('B2-12. Candidate task creation writes canonical status to scoped_tasks and mirrors canonical status to tasks', async () => {
      const createRes = await api('/api/candidate/tasks', {
        method: 'POST',
        token: cand1Token,
        body: {
          title: 'Canonical Mirror Check',
          candidateId: 'usr-cand-101',
          assignmentId: 'asg-101',
          managerId: 'cm-101',
          assignedTo: 'vol1@voterise.in',
          dueDate: '2099-12-31',
          status: 'Assigned'
        }
      });
      assert.equal(createRes.status, 201);
      assert.equal(createRes.json.data.status, 'Assigned');
      const mirrored = state.tasks.find(t => t.task_code === createRes.json.id);
      assert.ok(mirrored, 'Legacy mirror task record should exist');
      assert.equal(mirrored.status, 'Assigned');
      assert.notEqual(mirrored.status, 'in_progress');
    });

    // =========================================================================
    // B. AUTHORITATIVE VOLUNTEER IDENTITY & ISOLATION (B2-13 .. B2-21)
    // =========================================================================
    await check('B2-13. Same display name "Rahul Kumar" volunteers see ONLY their own tasks', async () => {
      const r1 = await api('/api/volunteer/tasks', { token: vol1Token });
      assert.equal(r1.status, 200);
      const r1Ids = r1.json.tasks.map(t => t.id);
      assert.ok(!r1Ids.includes(1002), 'Vol 1 must never see Vol 2 task 1002');
      assert.ok(r1Ids.includes(1001), 'Vol 1 must see own task 1001');

      const r2 = await api('/api/volunteer/tasks', { token: vol2Token });
      assert.equal(r2.status, 200);
      const r2Ids = r2.json.tasks.map(t => t.id);
      assert.deepEqual(r2Ids, [1002]);

      const dash2 = await api('/api/volunteer/dashboard-data', { token: vol2Token });
      assert.equal(dash2.status, 200);
      assert.deepEqual(dash2.json.data.tasks.map(t => t.id), [1002]);
    });

    await check('B2-14. Vol 1 cannot update Vol 2 task (403) despite sharing display name "Rahul Kumar"', async () => {
      const r = await api('/api/volunteer/tasks/1002/status', {
        method: 'POST',
        token: vol1Token,
        body: { status: 'In Progress' }
      });
      assert.equal(r.status, 403);
      assert.equal(r.json.code, 'FORBIDDEN_UNASSIGNED_TASK_UPDATE');
    });

    await check('B2-15. scoped_tasks row assigned only by display name "Rahul Kumar" is NOT leaked to Vol 1 or Vol 2', async () => {
      const r1 = await api('/api/volunteer/tasks?view=all', { token: vol1Token });
      assert.equal(r1.status, 200);
      assert.ok(!r1.json.tasks.some(t => t.id === 'stask-name-only-trap'));

      const dash1 = await api('/api/volunteer/dashboard-data', { token: vol1Token });
      assert.equal(dash1.status, 200);
      assert.ok(!dash1.json.data.tasks.some(t => t.id === 'stask-name-only-trap'));
    });

    await check('B2-16. Ambiguous duplicate volunteer records fail closed with 409 AMBIGUOUS_VOLUNTEER_IDENTITY', async () => {
      const rDash = await api('/api/volunteer/dashboard-data', { token: volDupToken });
      assert.equal(rDash.status, 409);
      assert.equal(rDash.json.code, 'AMBIGUOUS_VOLUNTEER_IDENTITY');

      const rTasks = await api('/api/volunteer/tasks', { token: volDupToken });
      assert.equal(rTasks.status, 409);
      assert.equal(rTasks.json.code, 'AMBIGUOUS_VOLUNTEER_IDENTITY');

      const rUpdate = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: volDupToken,
        body: { status: 'In Progress' }
      });
      assert.equal(rUpdate.status, 409);
      assert.equal(rUpdate.json.code, 'AMBIGUOUS_VOLUNTEER_IDENTITY');
    });

    await check('B2-17. Signed token for missing users row fails closed 401 AUTH_USER_NOT_FOUND', async () => {
      const ghostToken = signToken({ userId: 'vol-ghost-999', dbId: 999, email: 'ghost@voterise.in', role: 'volunteer', tokenVersion: 0 });
      const r = await api('/api/volunteer/dashboard-data', { token: ghostToken });
      assert.equal(r.status, 401);
      assert.equal(r.json.code, 'AUTH_USER_NOT_FOUND');
    });

    await check('B2-18. Cross-candidate volunteer isolation even with identical display name "Rahul Kumar"', async () => {
      const rVol3 = await api('/api/volunteer/tasks', { token: vol3Token });
      assert.equal(rVol3.status, 200);
      assert.deepEqual(rVol3.json.tasks.map(t => t.id), [2001]);

      const rCrossUpdate = await api('/api/volunteer/tasks/1001/status', {
        method: 'POST',
        token: vol3Token,
        body: { status: 'In Progress' }
      });
      assert.equal(rCrossUpdate.status, 403);
      assert.equal(rCrossUpdate.json.code, 'FORBIDDEN_UNASSIGNED_TASK_UPDATE');

      const rCrossPut = await api('/api/tasks/tsk-1001', {
        method: 'PUT',
        token: vol3Token,
        body: { status: 'In Progress' }
      });
      assert.equal(rCrossPut.status, 403);
      assert.equal(rCrossPut.json.code, 'FORBIDDEN_CANDIDATE_ACCESS');
    });

    await check('B2-19. /api/automation/auto-assign uses verified email/id, sets Assigned, and detects DB failure', async () => {
      const rAuto = await api('/api/automation/auto-assign', {
        method: 'POST',
        token: cand1Token,
        body: { taskId: 'stask-auto-1', applyMutation: true }
      });
      assert.equal(rAuto.status, 200);
      assert.equal(rAuto.json.mutated, true);
      const updatedTask = state.scoped_tasks.find(t => t.id === 'stask-auto-1');
      assert.equal(updatedTask.status, 'Assigned');
      assert.ok(
        updatedTask.assigned_to === rAuto.json.recommendation.email ||
        updatedTask.assigned_to === rAuto.json.recommendation.memberId,
        'Auto-assign must write verified email or memberId, never display name'
      );

      // Simulate 0-row DB failure on UPDATE scoped_tasks
      state.failNextScopedTaskUpdateId = 'stask-auto-fail';
      const rFail = await api('/api/automation/auto-assign', {
        method: 'POST',
        token: cand1Token,
        body: { taskId: 'stask-auto-fail', applyMutation: true }
      });
      assert.equal(rFail.status, 404);
      assert.equal(rFail.json.code, 'TASK_UPDATE_FAILED');
    });

    await check('B2-20. Backend hierarchy/analytics modules use verified keys (no ILIKE name lookups or t.assigned_to = m.name)', async () => {
      const hierarchySrc = fs.readFileSync(path.join(ROOT, 'src/server/volunteerHierarchyAuthority.js'), 'utf8');
      assert.ok(!hierarchySrc.includes('ILIKE'), 'Must not use ILIKE name lookups');
      assert.ok(!hierarchySrc.includes('assigneeName'), 'Must not bind assigneeName into task updates');

      const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
      assert.ok(serverSrc.includes("from './src/utils/canonicalTaskStatus.js'"), 'server.js must import canonicalTaskStatus.js');
      assert.ok(serverSrc.includes('verifiedTaskAssignee'), 'server.js POST /api/volunteers must write verifiedTaskAssignee to scoped_tasks.assigned_to');

      const perfSrc = fs.readFileSync(path.join(ROOT, 'src/server/performanceRoutes.js'), 'utf8');
      assert.ok(!perfSrc.includes('t.assigned_to = m.name'), 'performanceRoutes.js must not join tasks by display name');
      assert.ok(!perfSrc.includes("t.status IN ('overdue', 'Overdue')"), 'performanceRoutes.js must not treat Overdue as a task status');

      const aiSrc = fs.readFileSync(path.join(ROOT, 'src/server/aiIntelligenceRoutes.js'), 'utf8');
      assert.ok(!aiSrc.includes('t.assigned_to = m.name'), 'aiIntelligenceRoutes.js must not join tasks by display name');
    });

    await check('B2-21. coreTaskRoutes.js GET /api/tasks rejects ambiguous volunteer identity with 409', async () => {
      const r = await api('/api/tasks', { token: volDupToken });
      assert.equal(r.status, 409);
      assert.equal(r.json.code, 'AMBIGUOUS_VOLUNTEER_IDENTITY');
    });

    // =========================================================================
    // C. END-TO-END DASHBOARD SYNC & UI ERROR INTEGRITY (B2-22 .. B2-30)
    // =========================================================================
    await check('B2-22. /api/volunteer/tasks?view=my returns active tasks only while ?view=all includes terminal', async () => {
      const rMy = await api('/api/volunteer/tasks?view=my', { token: vol1Token });
      assert.equal(rMy.status, 200);
      assert.equal(rMy.json.view, 'my');
      assert.ok(rMy.json.tasks.length > 0);
      assert.ok(
        rMy.json.tasks.every(t => ['Pending', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required'].includes(t.status)),
        'view=my must return only active statuses'
      );

      const rAll = await api('/api/volunteer/tasks?view=all', { token: vol1Token });
      assert.equal(rAll.status, 200);
      assert.equal(rAll.json.view, 'all');
      assert.ok(rAll.json.tasks.some(t => t.status === 'Completed'));
      assert.ok(rAll.json.tasks.some(t => t.status === 'Rejected'));
      assert.ok(rAll.json.tasks.some(t => t.status === 'Cancelled'));
      assert.equal(rAll.json.counts.myActive, rMy.json.tasks.length);
      assert.equal(rAll.json.counts.total, rAll.json.tasks.length);
    });

    await check('B2-23. Cross-table deduplication merges tasks & scoped_tasks without duplicates', async () => {
      const rAll = await api('/api/volunteer/tasks?view=all', { token: vol1Token });
      const dedupMatches = rAll.json.tasks.filter(t => t.id === 'stask-dedup-1' || t.taskCode === 'stask-dedup-1');
      assert.equal(dedupMatches.length, 1, 'Matching task_code across tasks and scoped_tasks must be deduplicated');
    });

    await check('B2-24. Candidate PUT and /review synchronize canonical status to legacy tasks mirror', async () => {
      state.scoped_tasks.push({
        id: 'stask-mirror-sync',
        task_code: 'stask-mirror-sync',
        candidate_id: 'usr-cand-101',
        assignment_id: 'asg-101',
        manager_id: 'cm-101',
        title: 'Mirror Sync Task',
        status: 'Assigned',
        progress_pct: 0,
        assigned_to: 'vol1@voterise.in'
      });
      state.tasks.push({
        id: 2999,
        task_code: 'stask-mirror-sync',
        candidate_id: 'usr-cand-101',
        volunteer_id: 'v-801',
        assigned_user_id: 801,
        assigned_to: 'vol1@voterise.in',
        status: 'Assigned',
        title: 'Mirror Sync Task',
        history: []
      });

      const rPut = await api('/api/candidate/tasks/stask-mirror-sync', {
        method: 'PUT',
        token: cand1Token,
        body: { status: 'Submitted for Review' }
      });
      assert.equal(rPut.status, 200);
      assert.equal(state.tasks.find(t => t.task_code === 'stask-mirror-sync').status, 'Submitted for Review');

      const rRev = await api('/api/candidate/tasks/stask-mirror-sync/review', {
        method: 'POST',
        token: cand1Token,
        body: { action: 'approve', feedback: 'Synced' }
      });
      assert.equal(rRev.status, 200);
      assert.equal(state.tasks.find(t => t.task_code === 'stask-mirror-sync').status, 'Completed');
    });

    await check('B2-25. volunteerTaskService.getTaskTelemetry([]) never falls back to stale cache', async () => {
      // Populate cachedTasks via mocked fetch first
      const origFetch = globalThis.fetch;
      globalThis.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [{ id: 'x1', status: 'Completed', targetMetric: 100, completedMetric: 100 }]
        })
      });
      try {
        await getStoredTasks();
      } finally {
        globalThis.fetch = origFetch;
      }

      const emptyTelemetry = getTaskTelemetry([]);
      assert.equal(emptyTelemetry.total, 0);
      assert.equal(emptyTelemetry.completed, 0);
      assert.equal(emptyTelemetry.inProgress, 0);
      assert.equal(emptyTelemetry.submittedForReview, 0);
      assert.equal(emptyTelemetry.underReview, 0);
      assert.equal(emptyTelemetry.overdue, 0);
      assert.equal(emptyTelemetry.completionRate, 0);

      const liveTelemetry = getTaskTelemetry([
        { id: '1', status: 'Submitted for Review', targetMetric: 100, completedMetric: 50, dueDate: '2020-01-01' },
        { id: '2', status: 'Completed', targetMetric: 100, completedMetric: 100, dueDate: '2020-01-01' }
      ]);
      assert.equal(liveTelemetry.total, 2);
      assert.equal(liveTelemetry.submittedForReview, 1);
      assert.equal(liveTelemetry.completed, 1);
      assert.equal(liveTelemetry.overdue, 1);
    });

    await check('B2-26. Frontend services throw explicit errors on HTTP failures & remove static/localStorage fallbacks', async () => {
      const origFetch = globalThis.fetch;
      globalThis.fetch = async () => ({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({ success: false, error: 'Database query failed' })
      });
      try {
        await assert.rejects(() => fetchVolunteerDashboardData('tok'), /Database query failed/);
        await assert.rejects(() => getVolunteerTasks('tok'), /Database query failed/);
        await assert.rejects(() => updateTaskStatus('1001', 'In Progress', {}, 'tok'), /Database query failed/);
      } finally {
        globalThis.fetch = origFetch;
      }

      const candSvcSrc = fs.readFileSync(path.join(ROOT, 'src/services/candidateDashboardService.js'), 'utf8');
      assert.ok(!candSvcSrc.includes('INITIAL_CM_TASKS'), 'Must not import static INITIAL_CM_TASKS');
      assert.ok(!candSvcSrc.includes('MOCK_CAMPAIGN_MANAGERS'), 'Must not import static MOCK_CAMPAIGN_MANAGERS');
      assert.ok(!candSvcSrc.includes('MOCK_CHANGE_REQUESTS'), 'Must not import static MOCK_CHANGE_REQUESTS');

      const cmSvcSrc = fs.readFileSync(path.join(ROOT, 'src/services/campaignManagerService.js'), 'utf8');
      assert.ok(!cmSvcSrc.includes('CAMPAIGN_MANAGERS_DATA'), 'Must not import static CAMPAIGN_MANAGERS_DATA');
      assert.ok(!cmSvcSrc.includes('SCOPED_TASKS_DATA'), 'Must not import static SCOPED_TASKS_DATA');
      assert.ok(!cmSvcSrc.includes('SCOPED_TEAMS_DATA'), 'Must not import static SCOPED_TEAMS_DATA');
    });

    await check('B2-27. CampaignManagerTasksView.jsx removes terminal Approve/Reject & uses role transitions', async () => {
      const src = fs.readFileSync(path.join(ROOT, 'src/components/campaign_manager/CampaignManagerTasksView.jsx'), 'utf8');
      assert.ok(src.includes("canTransitionTaskStatus(selectedCanonicalStatus, 'In Progress', 'campaign_manager')"));
      assert.ok(src.includes("canTransitionTaskStatus(selectedCanonicalStatus, 'Submitted for Review', 'campaign_manager')"));
      assert.ok(src.includes("canTransitionTaskStatus(selectedCanonicalStatus, 'Correction Required', 'campaign_manager')"));
      assert.ok(!src.includes("'Under Review'"), 'Legacy status Under Review must not appear in CM UI');
      assert.ok(!src.includes("'Correction Requested'"), 'Legacy status Correction Requested must not appear in CM UI');
      assert.ok(!src.includes("handleReviewDecision(selectedTask.id, 'Approved')"), 'CM cannot directly Approve tasks');
    });

    await check('B2-28. VolunteerTaskModal.jsx & CandidateTasksTab.jsx have zero fabricated Unsplash proof URLs', async () => {
      const modalSrc = fs.readFileSync(path.join(ROOT, 'src/components/volunteers/VolunteerTaskModal.jsx'), 'utf8');
      const candTabSrc = fs.readFileSync(path.join(ROOT, 'src/components/candidate/CandidateTasksTab.jsx'), 'utf8');
      assert.ok(!modalSrc.includes('images.unsplash.com'), 'VolunteerTaskModal must not inject fake Unsplash photoProof');
      assert.ok(!candTabSrc.includes('images.unsplash.com'), 'CandidateTasksTab must not inject fake Unsplash attachmentUrl');
    });

    await check('B2-29. VolunteerOverviewTab & VolunteerCanvassingProgressChart have zero fake 48/50/86/18 metrics', async () => {
      const ovSrc = fs.readFileSync(path.join(ROOT, 'src/components/volunteers/VolunteerOverviewTab.jsx'), 'utf8');
      const chSrc = fs.readFileSync(path.join(ROOT, 'src/components/volunteers/VolunteerCanvassingProgressChart.jsx'), 'utf8');
      assert.ok(!ovSrc.includes('TODAY_HOURLY_DATA'));
      assert.ok(!ovSrc.includes('WEEKLY_CANVASSING_DATA'));
      assert.ok(!ovSrc.includes('48 / 50'));
      assert.ok(!ovSrc.includes('Ward 188'));
      assert.ok(!ovSrc.includes('Booth 128 Pace'));
      assert.ok(!chSrc.includes('TODAY_HOURLY_DATA'));
      assert.ok(!chSrc.includes('WEEKLY_CANVASSING_DATA'));
      assert.ok(!chSrc.includes('62 pledged'));
      assert.ok(!chSrc.includes('+108%'));
    });

    await check('B2-30. CampaignTaskManagementModule.jsx has zero auto-completion to Completed & no Overdue option in status update select', async () => {
      const modSrc = fs.readFileSync(path.join(ROOT, 'src/components/tasks/CampaignTaskManagementModule.jsx'), 'utf8');
      const progressSelectSection = modSrc.slice(modSrc.indexOf('progressForm.status'));
      assert.ok(!progressSelectSection.slice(0, 1200).includes('<option value="Overdue">'), 'Overdue must not be a selectable task status option in Progress modal');
      assert.ok(!modSrc.includes("? 'Completed'"), 'Must not auto-set status to Completed when metric hits target');
      assert.ok(!modSrc.includes("assignedToName === vol.name"), 'Workload summary must not match by display name');
      assert.ok(modSrc.includes('canFinalize'), 'Terminal status controls must be gated by canFinalize');
    });

    console.log(`\nALL ${passed}/30 BATCH 2 CANONICAL STATUS & AUTHORITATIVE IDENTITY TESTS PASSED (SIMULATED MODE).`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

runSuite().catch((err) => {
  console.error('\n[FAIL] Batch 2 Test Suite failed:', err);
  process.exit(1);
});
