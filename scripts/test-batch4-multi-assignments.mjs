// scripts/test-batch4-multi-assignments.mjs
// VOTERISE Batch 4: Comprehensive Multi-Volunteer Assignment, Reassignment & Isolation Test Suite
// Part 1: Read-Only Live Neon PostgreSQL Schema & Legacy Integrity Verification
// Part 2: End-to-End Express + Real JWT Auth + Batch 4 Services / Evidence / Volunteer / Candidate / CM / Admin / SuperAdmin Suite

import 'dotenv/config';
import express from 'express';
import assert from 'assert/strict';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import esbuild from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware, requireAuth } from '../src/server/authMiddleware.js';
import { registerCoreTaskRoutes } from '../src/server/coreTaskRoutes.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerTaskAssignmentRoutes } from '../src/server/taskAssignmentRoutes.js';
import { registerTaskEvidenceRoutes } from '../src/server/taskEvidenceRoutes.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';

const { Pool } = pg;

async function verifyLiveNeonSchemaAndBaseline() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON] Skipped (DATABASE_URL not set).');
    return;
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('[LIVE NEON] Verifying Batch 4 additive schema & baseline legacy row counts (read-only)...');

    const tablesRes = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('task_assignments', 'task_assignment_history', 'task_evidence', 'task_submissions', 'tasks', 'scoped_tasks', 'volunteers', 'scoped_team_members', 'campaign_manager_assignments', 'users');
    `);
    const tableSet = new Set(tablesRes.rows.map(r => r.table_name));
    assert.ok(tableSet.has('task_assignments'), 'task_assignments table must exist in live Neon DB');
    assert.ok(tableSet.has('task_assignment_history'), 'task_assignment_history table must exist in live Neon DB');
    assert.ok(tableSet.has('task_evidence'), 'task_evidence table must exist in live Neon DB');
    assert.ok(tableSet.has('task_submissions'), 'task_submissions table must exist in live Neon DB');

    const idxRes = await pool.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname = 'uq_task_assignments_active';
    `);
    assert.equal(idxRes.rows.length, 1, 'Partial unique index uq_task_assignments_active must exist');
    assert.ok(idxRes.rows[0].indexdef.includes("status") && idxRes.rows[0].indexdef.includes("Reassigned"), 'uq_task_assignments_active must exclude Reassigned and Cancelled');

    const colRes = await pool.query(`
      SELECT table_name, column_name, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND column_name = 'assignment_id'
        AND table_name IN ('task_evidence', 'task_submissions');
    `);
    assert.equal(colRes.rows.length, 2, 'assignment_id column must exist on both task_evidence and task_submissions');
    for (const c of colRes.rows) {
      assert.equal(c.is_nullable, 'YES', `${c.table_name}.assignment_id must be nullable`);
    }

    const countsRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM tasks) AS tasks_count,
        (SELECT COUNT(*)::int FROM scoped_tasks) AS scoped_tasks_count,
        (SELECT COUNT(*)::int FROM volunteers) AS volunteers_count,
        (SELECT COUNT(*)::int FROM scoped_team_members) AS scoped_team_members_count,
        (SELECT COUNT(*)::int FROM campaign_manager_assignments) AS cma_count,
        (SELECT COUNT(*)::int FROM users) AS users_count,
        (SELECT COUNT(*)::int FROM task_assignments) AS task_assignments_count,
        (SELECT COUNT(*)::int FROM task_assignment_history) AS task_assignment_history_count;
    `);
    const counts = countsRes.rows[0];
    console.log('  [LIVE NEON] Legacy & Batch 4 counts:', JSON.stringify(counts));
    assert.ok(counts.tasks_count >= 27, 'Legacy tasks preserved');
    assert.ok(counts.scoped_tasks_count >= 40, 'Legacy scoped_tasks preserved');
    assert.ok(counts.volunteers_count >= 686, 'Legacy volunteers preserved');
    assert.ok(counts.scoped_team_members_count >= 181, 'Legacy scoped_team_members preserved');
    assert.ok(counts.cma_count >= 13, 'Legacy campaign_manager_assignments preserved');
    assert.ok(counts.users_count >= 723, 'Legacy users preserved');
  } finally {
    await pool.end();
  }
}

function createBatch4MockState() {
  const candAId = 'usr-cand-101';
  const candBId = 'usr-cand-202';

  return {
    nextTaskId: 2000,
    users: [
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 1 },
      { id: 10, user_code: 'admin-cand-a', email: 'admina@voterise.in', role: 'admin', name: 'Admin A', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 11, user_code: 'party-admin-a', email: 'padmina@voterise.in', role: 'party_admin', name: 'Party Admin A', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 12, user_code: 'admin-no-cand', email: 'adminnocand@voterise.in', role: 'admin', name: 'Admin Unscoped', assigned_candidate_id: null, status: 'active', token_version: 1 },
      { id: 13, user_code: 'admin-cand-b', email: 'adminb@voterise.in', role: 'admin', name: 'Admin B', assigned_candidate_id: candBId, status: 'active', token_version: 1 },
      { id: 9563, user_code: candAId, email: 'canda@voterise.in', role: 'candidate', name: 'Candidate A', constituency_name: 'Lucknow Central (AC-101)', status: 'active', token_version: 1 },
      { id: 9540, user_code: candBId, email: 'candb@voterise.in', role: 'candidate', name: 'Candidate B', constituency_name: 'Agra North', status: 'active', token_version: 1 },
      { id: 601, user_code: 'cm-ward1', email: 'cmw1@voterise.in', role: 'campaign_manager', name: 'CM Ward 1', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 602, user_code: 'cm-inactive', email: 'cminact@voterise.in', role: 'campaign_manager', name: 'CM Inactive', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 801, user_code: 'vol-a-801', email: 'vola1@voterise.in', role: 'volunteer', name: 'Volunteer A1', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 802, user_code: 'vol-a-802', email: 'vola2@voterise.in', role: 'volunteer', name: 'Volunteer A2', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 803, user_code: 'vol-a-803', email: 'vola3@voterise.in', role: 'volunteer', name: 'Volunteer A3', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 804, user_code: 'vol-a-804', email: 'vola4@voterise.in', role: 'volunteer', name: 'Volunteer A4 (Ward 9)', assigned_candidate_id: candAId, status: 'active', token_version: 1 },
      { id: 805, user_code: 'vol-a-del', email: 'voladel@voterise.in', role: 'volunteer', name: 'Volunteer Deleted', assigned_candidate_id: candAId, status: 'deleted', token_version: 1 },
      { id: 806, user_code: 'vol-b-806', email: 'volb1@voterise.in', role: 'volunteer', name: 'Volunteer B1', assigned_candidate_id: candBId, status: 'active', token_version: 1 }
    ],
    candidates: [
      { id: candAId, user_id: '9563', candidate_code: candAId, candidate_name: 'Candidate A', constituency_name: 'Lucknow Central (AC-101)', campaign_id: 'camp-usr-cand-101', approval_status: 'approved', profile_status: 'active' },
      { id: candBId, user_id: '9540', candidate_code: candBId, candidate_name: 'Candidate B', constituency_name: 'Agra North', campaign_id: 'camp-usr-cand-202', approval_status: 'approved', profile_status: 'active' }
    ],
    campaigns: [
      { id: 'camp-usr-cand-101', candidate_id: candAId, campaign_code: 'camp-usr-cand-101' },
      { id: 'camp-usr-cand-202', candidate_id: candBId, campaign_code: 'camp-usr-cand-202' }
    ],
    campaign_managers: [
      { id: 'cm-ward1', name: 'CM Ward 1', email: 'cmw1@voterise.in', primary_designation: 'Ward Operations Lead', status: 'active', is_active: true, candidate_id: candAId, campaign_id: 'camp-usr-cand-101' },
      { id: 'cm-inactive', name: 'CM Inactive', email: 'cminact@voterise.in', primary_designation: 'Ward Operations Lead', status: 'inactive', is_active: false, candidate_id: candAId, campaign_id: 'camp-usr-cand-101' }
    ],
    campaign_manager_assignments: [
      {
        id: 'cma-w1',
        manager_id: 'cm-ward1',
        candidate_id: candAId,
        campaign_id: 'camp-usr-cand-101',
        constituency_name: 'Lucknow Central (AC-101)',
        operational_scope: 'ward',
        operational_scope_label: 'Ward 1',
        operational_scope_details: 'Booth 1, Booth 2',
        designation: 'Ward 1 Operations Lead',
        is_active: true,
        status: 'active',
        created_at: new Date('2026-01-01T00:00:00Z').toISOString()
      },
      {
        id: 'cma-inactive',
        manager_id: 'cm-inactive',
        candidate_id: candAId,
        campaign_id: 'camp-usr-cand-101',
        operational_scope: 'ward',
        operational_scope_label: 'Ward 1',
        is_active: false,
        status: 'inactive',
        created_at: new Date('2026-01-01T00:00:00Z').toISOString()
      }
    ],
    volunteers: [
      { id: 'vol-a-801', user_id: '801', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', name: 'Volunteer A1', email: 'vola1@voterise.in', role: 'Field Volunteer', designation: 'Booth Captain', ward: 'Ward 1', assigned_booth: 'Booth 1', assigned_booth_id: '1', status: 'Approved', is_active: true, is_deleted: false, manager_id: 'cm-ward1' },
      { id: 'vol-a-802', user_id: '802', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', name: 'Volunteer A2', email: 'vola2@voterise.in', role: 'Field Volunteer', designation: 'Canvasser', ward: 'Ward 1', assigned_booth: 'Booth 2', assigned_booth_id: '2', status: 'Approved', is_active: true, is_deleted: false, manager_id: 'cm-ward1' },
      { id: 'vol-a-803', user_id: '803', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', name: 'Volunteer A3', email: 'vola3@voterise.in', role: 'Field Volunteer', designation: 'Booth Agent', ward: 'Ward 1', assigned_booth: 'Booth 1', assigned_booth_id: '1', status: 'Approved', is_active: true, is_deleted: false, manager_id: 'cm-ward1' },
      { id: 'vol-a-804', user_id: '804', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', name: 'Volunteer A4 (Ward 9)', email: 'vola4@voterise.in', role: 'Field Volunteer', designation: 'Canvasser', ward: 'Ward 9', assigned_booth: 'Booth 91', assigned_booth_id: '91', status: 'Approved', is_active: true, is_deleted: false, manager_id: 'cm-other' },
      { id: 'vol-a-del', user_id: '805', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', name: 'Volunteer Deleted', email: 'voladel@voterise.in', role: 'Field Volunteer', ward: 'Ward 1', assigned_booth: 'Booth 1', status: 'Deleted', is_active: false, is_deleted: true },
      { id: 'vol-b-806', user_id: '806', candidate_id: candBId, campaign_id: 'camp-usr-cand-202', name: 'Volunteer B1', email: 'volb1@voterise.in', role: 'Field Volunteer', ward: 'Ward 1', assigned_booth: 'Booth 1', status: 'Approved', is_active: true, is_deleted: false }
    ],
    scoped_team_members: [
      { id: 'stm-801', member_id: 'vol-a-801', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', assignment_id: 'cma-w1', manager_id: 'cm-ward1', name: 'Volunteer A1', email: 'vola1@voterise.in', role: 'volunteer', designation: 'Booth Captain', ward: 'Ward 1', assigned_booth: 'Booth 1', assigned_scope: 'Ward 1 • Booth 1', status: 'Active', is_active: true, is_deleted: false },
      { id: 'stm-802', member_id: 'vol-a-802', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', assignment_id: 'cma-w1', manager_id: 'cm-ward1', name: 'Volunteer A2', email: 'vola2@voterise.in', role: 'volunteer', designation: 'Canvasser', ward: 'Ward 1', assigned_booth: 'Booth 2', assigned_scope: 'Ward 1 • Booth 2', status: 'Active', is_active: true, is_deleted: false },
      { id: 'stm-803', member_id: 'vol-a-803', candidate_id: candAId, campaign_id: 'camp-usr-cand-101', assignment_id: 'cma-w1', manager_id: 'cm-ward1', name: 'Volunteer A3', email: 'vola3@voterise.in', role: 'volunteer', designation: 'Booth Agent', ward: 'Ward 1', assigned_booth: 'Booth 1', assigned_scope: 'Ward 1 • Booth 1', status: 'Active', is_active: true, is_deleted: false }
    ],
    campaign_action_types: [
      { id: 'door_to_door', name: 'Door-to-Door Canvassing', metric_unit: 'Doors', is_active: true }
    ],
    tasks: [
      {
        id: 1001,
        task_code: 'tsk-1001',
        action_type: 'door_to_door',
        candidate_id: candAId,
        campaign_id_str: 'camp-usr-cand-101',
        volunteer_id: 'vol-a-801',
        assigned_user_id: 801,
        assigned_to_id: 'vol-a-801',
        assigned_to: 'vola1@voterise.in',
        ward: 'Ward 1',
        assigned_booth: 'Booth 1',
        title: 'Legacy Single-Assignee Task',
        description: 'Pre-Batch-4 task without task_assignments rows',
        priority: 'High',
        status: 'In Progress',
        target_metric: 50,
        completed_metric: 10,
        metric_unit: 'Doors',
        created_at: new Date('2026-02-01T00:00:00Z').toISOString()
      },
      {
        id: 999,
        task_code: '999',
        action_type: 'door_to_door',
        candidate_id: candAId,
        campaign_id_str: 'camp-usr-cand-101',
        volunteer_id: 'vol-a-801',
        assigned_user_id: 801,
        ward: 'Ward 1',
        title: 'Collision ID Standard Task',
        description: 'Task in tasks table sharing numeric ID 999',
        priority: 'Medium',
        status: 'Assigned',
        target_metric: 30,
        completed_metric: 0,
        created_at: new Date('2026-02-02T00:00:00Z').toISOString()
      }
    ],
    scoped_tasks: [
      {
        id: '999',
        assignment_id: 'cma-w1',
        manager_id: 'cm-ward1',
        candidate_id: candAId,
        campaign_id: 'camp-usr-cand-101',
        assigned_to: 'vola1@voterise.in',
        assigned_to_id: 'vol-a-801',
        operational_scope: 'Ward 1',
        title: 'Collision ID Scoped Task',
        description: 'Task in scoped_tasks table sharing ID 999',
        priority: 'High',
        status: 'Assigned',
        total_doors: 40,
        completed_doors: 0,
        progress_pct: 0,
        created_at: new Date('2026-02-02T00:00:00Z').toISOString()
      },
      {
        id: 'stask-ward9',
        assignment_id: 'cma-ward9',
        manager_id: 'cm-other',
        candidate_id: candAId,
        campaign_id: 'camp-usr-cand-101',
        assigned_to: 'vola4@voterise.in',
        operational_scope: 'Ward 9',
        title: 'Ward 9 Scoped Task (Out of CM Ward 1 Scope)',
        description: 'Belongs to Ward 9 manager',
        priority: 'Medium',
        status: 'Assigned',
        total_doors: 25,
        completed_doors: 0,
        progress_pct: 0,
        created_at: new Date('2026-02-03T00:00:00Z').toISOString()
      }
    ],
    task_assignments: [],
    task_assignment_history: [],
    task_evidence: [],
    task_submissions: [],
    system_settings: { cloudinary_config: { cloudName: 'demo_cloud', apiKey: 'test_key', apiSecret: 'test_secret' } }
  };
}

function cloneState(s) {
  return JSON.parse(JSON.stringify(s));
}

/**
 * Transactional Mock PG Pool enforcing PostgreSQL partial unique index `uq_task_assignments_active`
 * and BEGIN / COMMIT / ROLLBACK semantics cleanly.
 */
function createTransactionalMockPool(state) {
  const createRunner = () => {
    let txUndo = null;
    const recordUndo = (fn) => {
      if (txUndo) txUndo.push(fn);
    };

    const execQuery = async (text, params = []) => {
      const sql = String(text || '').trim();
      const upper = sql.toUpperCase();

      if (upper === 'BEGIN') {
        txUndo = [];
        return { rows: [], rowCount: 0 };
      }
      if (upper === 'COMMIT') {
        txUndo = null;
        return { rows: [], rowCount: 0 };
      }
      if (upper === 'ROLLBACK') {
        if (txUndo) {
          for (let i = txUndo.length - 1; i >= 0; i--) {
            try { txUndo[i](); } catch (_) {}
          }
          txUndo = null;
        }
        return { rows: [], rowCount: 0 };
      }

      if (state.asyncBarrierYield && (upper.includes('FOR UPDATE') || upper.startsWith('INSERT INTO TASK_ASSIGNMENTS') || upper.startsWith('UPDATE TASK_ASSIGNMENTS'))) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }

    // System settings
    if (upper.includes('FROM SYSTEM_SETTINGS')) {
      return { rows: [state.system_settings], rowCount: 1 };
    }

    // Action types
    if (upper.includes('FROM CAMPAIGN_ACTION_TYPES')) {
      const id = String(params[0] || '');
      const rows = state.campaign_action_types.filter(t => t.id === id && t.is_active);
      return { rows, rowCount: rows.length };
    }

    // Candidates lookup
    if (upper.includes('FROM CANDIDATES')) {
      const p0 = String(params[0] || '');
      const rows = state.candidates.filter(c => c.id === p0 || c.user_id === p0 || c.candidate_code === p0);
      return { rows, rowCount: rows.length };
    }

    // Campaigns lookup
    if (upper.includes('FROM CAMPAIGNS')) {
      const p0 = String(params[0] || '').toLowerCase();
      const p1 = String(params[1] || '').toLowerCase();
      const rows = state.campaigns.filter(c =>
        String(c.id).toLowerCase() === p0 ||
        String(c.campaign_code || '').toLowerCase() === p0 ||
        (p1 && (String(c.id).toLowerCase() === p1 || String(c.campaign_code || '').toLowerCase() === p1))
      );
      return { rows, rowCount: rows.length };
    }

    // Users lookup (supports ANY($1) and scalar variants)
    if (upper.includes('FROM USERS')) {
      if (Array.isArray(params[0])) {
        const ids = params[0].map(String);
        const email = String(params[1] || '').toLowerCase();
        const rows = state.users.filter(u =>
          ids.includes(String(u.id)) ||
          ids.includes(String(u.user_code || '')) ||
          (email && u.email && u.email.toLowerCase() === email)
        );
        return { rows, rowCount: rows.length };
      }
      if (upper.includes('WHERE ASSIGNED_CANDIDATE_ID = ANY')) {
        const cands = (params[0] || []).map(String);
        const rows = state.users.filter(u => cands.includes(String(u.assigned_candidate_id || '')));
        return { rows, rowCount: rows.length };
      }
      const vals = params.map(v => String(v ?? '').toLowerCase()).filter(Boolean);
      const rows = state.users.filter(u =>
        vals.includes(String(u.id).toLowerCase()) ||
        vals.includes(String(u.user_code || '').toLowerCase()) ||
        (u.email && vals.includes(u.email.toLowerCase()))
      );
      return { rows: rows.map(u => ({ ...u, candidate_id: u.assigned_candidate_id || (u.role === 'candidate' ? u.user_code : null) })), rowCount: rows.length };
    }

    // Campaign managers
    if (upper.includes('FROM CAMPAIGN_MANAGERS')) {
      const p0 = String(params[0] || '');
      const p1 = String(params[1] || '');
      const p2 = String(params[2] || '').toLowerCase();
      const rows = state.campaign_managers.filter(m =>
        String(m.id) === p0 ||
        (p1 && String(m.id) === p1) ||
        (p2 && m.email && m.email.toLowerCase() === p2)
      );
      return { rows, rowCount: rows.length };
    }

    // Campaign manager assignments (ignore subqueries nested inside scoped_tasks queries)
    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS') && !upper.includes('FROM SCOPED_TASKS')) {
      if (Array.isArray(params[0])) {
        const mgrIds = params[0].map(String);
        const rows = state.campaign_manager_assignments.filter(a =>
          mgrIds.includes(String(a.manager_id)) &&
          a.is_active === true &&
          ['active', 'approved'].includes(String(a.status || '').toLowerCase())
        );
        return { rows, rowCount: rows.length };
      }
      const p0 = String(params[0] || '');
      const rows = state.campaign_manager_assignments.filter(a =>
        (String(a.manager_id) === p0 || String(a.id) === p0 || String(a.candidate_id) === p0) &&
        (!upper.includes('IS_ACTIVE = TRUE') || a.is_active === true)
      );
      return { rows, rowCount: rows.length };
    }

    // Volunteers table
    if (upper.includes('FROM VOLUNTEERS')) {
      if (upper.includes('WHERE CANDIDATE_ID = ANY')) {
        const cands = (params[0] || []).map(String);
        const rows = state.volunteers.filter(v =>
          cands.includes(String(v.candidate_id)) &&
          v.is_deleted !== true &&
          v.is_active !== false
        );
        return { rows, rowCount: rows.length };
      }
      if (upper.includes('CAST(ID AS TEXT) = $1 OR USER_ID = $1')) {
        const target = String(params[0] || '');
        const rows = state.volunteers.filter(v =>
          String(v.id) === target ||
          String(v.user_id || '') === target ||
          (v.email && v.email.toLowerCase() === target.toLowerCase())
        );
        return { rows, rowCount: rows.length };
      }
      const vals = params.map(v => String(v ?? '').toLowerCase()).filter(Boolean);
      const rows = state.volunteers.filter(v =>
        vals.includes(String(v.id).toLowerCase()) ||
        vals.includes(String(v.user_id || '').toLowerCase()) ||
        (v.email && vals.includes(v.email.toLowerCase()))
      );
      return { rows, rowCount: rows.length };
    }

    // Scoped team members
    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      if (upper.includes('WHERE CANDIDATE_ID = ANY')) {
        const cands = (params[0] || []).map(String);
        if (upper.includes('IS_DELETED IS NULL OR IS_DELETED = FALSE')) {
          const rows = state.scoped_team_members.filter(m =>
            cands.includes(String(m.candidate_id)) &&
            m.is_deleted !== true &&
            m.is_active !== false
          );
          if (params.length > 1) {
            const rawId = params[1] ? String(params[1]) : null;
            const rawName = params[2] ? String(params[2]).toLowerCase() : null;
            return {
              rows: rows.filter(m => (rawId && (m.id === rawId || m.member_id === rawId)) || (rawName && m.name.toLowerCase() === rawName)),
              rowCount: 1
            };
          }
          return { rows, rowCount: rows.length };
        }
      }
      if (upper.includes('CAST(ID AS TEXT) = $1 OR MEMBER_ID = $1')) {
        const target = String(params[0] || '');
        const rows = state.scoped_team_members.filter(m =>
          String(m.id) === target ||
          String(m.member_id || '') === target ||
          (m.email && m.email.toLowerCase() === target.toLowerCase())
        );
        return { rows, rowCount: rows.length };
      }
      const vals = params.map(v => String(v ?? '').toLowerCase()).filter(Boolean);
      const rows = state.scoped_team_members.filter(m =>
        vals.includes(String(m.id).toLowerCase()) ||
        vals.includes(String(m.member_id || '').toLowerCase()) ||
        (m.email && vals.includes(m.email.toLowerCase()))
      );
      return { rows, rowCount: rows.length };
    }

    // TASK_ASSIGNMENTS operations
    if (upper.startsWith('INSERT INTO TASK_ASSIGNMENTS ')) {
      if (state.failNextAssignmentInsert) {
        state.failNextAssignmentInsert = false;
        const err = new Error('Injected assignment insert failure for atomic rollback verification');
        err.statusCode = 500;
        err.code = 'INJECTED_ASSIGNMENT_FAILURE';
        throw err;
      }
      if (state.forceNextAssignment23505) {
        state.forceNextAssignment23505 = false;
        const err = new Error('duplicate key value violates unique constraint "uq_task_assignments_active"');
        err.code = '23505';
        throw err;
      }
      const row = {
        id: params[0],
        task_source: params[1],
        task_id: String(params[2]),
        candidate_id: params[3],
        campaign_id: params[4],
        volunteer_id: String(params[5]),
        volunteer_user_id: params[6],
        scoped_member_id: params[7],
        volunteer_name: params[8],
        volunteer_email: params[9],
        volunteer_role: params[10],
        volunteer_ward: params[11],
        volunteer_booth: params[12],
        status: 'Assigned',
        operational_scope: params[13],
        notes: params[14],
        completion_notes: null,
        completed_metric: 0,
        assigned_by_user_id: params[15],
        assigned_by_name: params[16],
        assigned_by_role: params[17],
        assigned_at: new Date().toISOString(),
        started_at: null,
        submitted_at: null,
        completed_at: null,
        reassigned_at: null,
        cancelled_at: null,
        updated_at: new Date().toISOString()
      };
      // Enforce partial unique index uq_task_assignments_active
      const conflict = state.task_assignments.some(a =>
        a.task_source === row.task_source &&
        String(a.task_id) === String(row.task_id) &&
        String(a.volunteer_id) === String(row.volunteer_id) &&
        a.status !== 'Reassigned' &&
        a.status !== 'Cancelled'
      );
      if (conflict) {
        if (upper.includes('ON CONFLICT') && upper.includes('DO NOTHING')) {
          return { rows: [], rowCount: 0 };
        }
        const err = new Error('duplicate key value violates unique constraint "uq_task_assignments_active"');
        err.code = '23505';
        throw err;
      }
      state.task_assignments.push(row);
      recordUndo(() => {
        const idx = state.task_assignments.findIndex(x => x.id === row.id);
        if (idx >= 0) state.task_assignments.splice(idx, 1);
      });
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.startsWith('UPDATE TASK_ASSIGNMENTS')) {
      const id = String(params[params.length - 1]);
      const row = state.task_assignments.find(a => a.id === id);
      if (!row) return { rows: [], rowCount: 0 };
      if (upper.includes("AND STATUS NOT IN ('REASSIGNED', 'CANCELLED')") && (row.status === 'Reassigned' || row.status === 'Cancelled')) {
        return { rows: [], rowCount: 0 };
      }
      const prevRow = cloneState(row);
      recordUndo(() => { Object.assign(row, prevRow); });
      if (upper.includes("SET STATUS = 'REASSIGNED'")) {
        row.status = 'Reassigned';
        row.reassigned_at = new Date().toISOString();
        row.updated_at = new Date().toISOString();
      } else if (upper.includes("SET STATUS = 'CANCELLED'")) {
        row.status = 'Cancelled';
        row.cancelled_at = new Date().toISOString();
        row.updated_at = new Date().toISOString();
      } else {
        row.status = params[0];
        if (params[1] !== null && params[1] !== undefined) row.completion_notes = params[1];
        if (params[2] !== null && params[2] !== undefined) row.completed_metric = params[2];
        if (row.status === 'In Progress' && !row.started_at) row.started_at = new Date().toISOString();
        if (row.status === 'Submitted for Review') row.submitted_at = new Date().toISOString();
        if (row.status === 'Completed' || row.status === 'Approved') row.completed_at = new Date().toISOString();
        row.updated_at = new Date().toISOString();
      }
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.includes('FROM TASK_ASSIGNMENTS')) {
      if (upper.includes('SELECT DISTINCT TASK_SOURCE, TASK_ID FROM TASK_ASSIGNMENTS')) {
        const keys = new Map();
        for (const a of state.task_assignments) {
          keys.set(`${a.task_source}::${a.task_id}`, { task_source: a.task_source, task_id: a.task_id });
        }
        return { rows: Array.from(keys.values()), rowCount: keys.size };
      }
      if (upper.includes('WHERE ID = $1 AND TASK_SOURCE = $2 AND TASK_ID = $3')) {
        const rows = state.task_assignments.filter(a => a.id === String(params[0]) && a.task_source === params[1] && String(a.task_id) === String(params[2]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes("STATUS NOT IN ('REASSIGNED', 'CANCELLED')") && upper.includes('VOLUNTEER_ID = $3')) {
        const rows = state.task_assignments.filter(a =>
          a.task_source === params[0] &&
          String(a.task_id) === String(params[1]) &&
          String(a.volunteer_id) === String(params[2]) &&
          a.status !== 'Reassigned' &&
          a.status !== 'Cancelled'
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE TASK_SOURCE = $1 AND TASK_ID = ANY($2)')) {
        const tIds = (params[1] || []).map(String);
        const rows = state.task_assignments.filter(a => a.task_source === params[0] && tIds.includes(String(a.task_id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE TASK_SOURCE = $1 AND TASK_ID = $2')) {
        const excludeClosed = upper.includes("STATUS NOT IN ('REASSIGNED', 'CANCELLED')");
        const rows = state.task_assignments.filter(a =>
          a.task_source === params[0] &&
          String(a.task_id) === String(params[1]) &&
          (!excludeClosed || (a.status !== 'Reassigned' && a.status !== 'Cancelled'))
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      // fetchVolunteerBatch4TaskRecords query
      if (Array.isArray(params[0])) {
        const keys = new Set(params[0].map(String));
        const email = String(params[1] || '').toLowerCase();
        const uIdNum = params[2] ?? null;
        const candIds = Array.isArray(params[3]) ? params[3].map(String) : null;
        const rows = state.task_assignments.filter(a => {
          const matchKey = keys.has(String(a.volunteer_id)) || (a.scoped_member_id && keys.has(String(a.scoped_member_id)));
          const matchEmail = email && a.volunteer_email && a.volunteer_email.toLowerCase().trim() === email;
          const matchUid = uIdNum !== null && a.volunteer_user_id !== null && Number(a.volunteer_user_id) === Number(uIdNum);
          const matchCand = !candIds || !a.candidate_id || candIds.includes(String(a.candidate_id));
          return (matchKey || matchEmail || matchUid) && matchCand;
        }).sort((a, b) => new Date(b.assigned_at) - new Date(a.assigned_at));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      return { rows: [], rowCount: 0 };
    }

    // TASK_ASSIGNMENT_HISTORY operations
    if (upper.startsWith('INSERT INTO TASK_ASSIGNMENT_HISTORY')) {
      const actionMatch = sql.match(/'(ASSIGNED|REASSIGNED|CANCELLED|STATUS_CHANGED|SUBMITTED|REVIEWED)'/);
      const action = actionMatch ? actionMatch[1] : params[5];
      let row;
      if (action === 'CANCELLED') {
        row = {
          id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: params[3], candidate_id: params[4],
          action: 'CANCELLED', previous_volunteer_id: params[5], previous_volunteer_name: params[6],
          new_volunteer_id: null, new_volunteer_name: null,
          actor_user_id: params[7], actor_name: params[8], actor_role: params[9],
          reason: params[10], previous_status: params[11], new_status: 'Cancelled',
          metadata: {}, created_at: new Date().toISOString()
        };
      } else if (action === 'ASSIGNED') {
        row = {
          id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: params[3], candidate_id: params[4],
          action: 'ASSIGNED', previous_volunteer_id: null, previous_volunteer_name: null,
          new_volunteer_id: params[5], new_volunteer_name: params[6],
          actor_user_id: params[7], actor_name: params[8], actor_role: params[9],
          reason: params[10], previous_status: null, new_status: 'Assigned',
          metadata: JSON.parse(params[11] || '{}'), created_at: new Date().toISOString()
        };
      } else if (action === 'REASSIGNED') {
        row = {
          id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: params[3], candidate_id: params[4],
          action: 'REASSIGNED', previous_volunteer_id: params[5], previous_volunteer_name: params[6],
          new_volunteer_id: params[7], new_volunteer_name: params[8],
          actor_user_id: params[9], actor_name: params[10], actor_role: params[11],
          reason: params[12], previous_status: params[13], new_status: 'Assigned',
          metadata: JSON.parse(params[14] || '{}'), created_at: new Date().toISOString()
        };
      } else {
        row = {
          id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: params[3], candidate_id: params[4],
          action: params[5], previous_volunteer_id: params[6], previous_volunteer_name: params[7],
          new_volunteer_id: params[6], new_volunteer_name: params[7],
          actor_user_id: params[8], actor_name: params[9], actor_role: params[10],
          reason: params[11], previous_status: params[12], new_status: params[13],
          metadata: {}, created_at: new Date().toISOString()
        };
      }
      state.task_assignment_history.push(row);
      recordUndo(() => {
        const idx = state.task_assignment_history.findIndex(x => x.id === row.id);
        if (idx >= 0) state.task_assignment_history.splice(idx, 1);
      });
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.includes('FROM TASK_ASSIGNMENT_HISTORY')) {
      if (upper.includes('TASK_ID = ANY($2)')) {
        const tIds = (params[1] || []).map(String);
        const rows = state.task_assignment_history.filter(h => h.task_source === params[0] && tIds.includes(String(h.task_id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const rows = state.task_assignment_history
        .filter(h => h.task_source === params[0] && String(h.task_id) === String(params[1]))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // SCOPED_TASKS operations (fail immediately if task_code is referenced!)
    if (upper.includes('SCOPED_TASKS')) {
      if (upper.includes('TASK_CODE')) {
        throw new Error('FATAL: Column "task_code" does not exist in scoped_tasks');
      }
      if (upper.startsWith('INSERT INTO SCOPED_TASKS')) {
        const existingIdx = state.scoped_tasks.findIndex(t => String(t.id) === String(params[0]));
        const row = {
          id: String(params[0]),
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
          total_doors: params[13],
          completed_doors: params[14],
          target_booths: JSON.parse(params[15] || '[]'),
          due_date: params[16] ? new Date(params[16]).toISOString().split('T')[0] : null,
          instructions: params[17],
          manager_name: params[18],
          manager_designation: params[19],
          booths_related: params[20],
          submission_notes: params[21],
          attachment_url: params[22],
          completion_evidence: params[23] ? JSON.parse(params[23]) : null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        if (existingIdx >= 0) {
          const prevScoped = cloneState(state.scoped_tasks[existingIdx]);
          state.scoped_tasks[existingIdx] = { ...state.scoped_tasks[existingIdx], ...row };
          recordUndo(() => { state.scoped_tasks[existingIdx] = prevScoped; });
          return { rows: [{ ...state.scoped_tasks[existingIdx] }], rowCount: 1 };
        }
        state.scoped_tasks.push(row);
        recordUndo(() => {
          const idx = state.scoped_tasks.findIndex(x => String(x.id) === String(row.id));
          if (idx >= 0) state.scoped_tasks.splice(idx, 1);
        });
        return { rows: [{ ...row }], rowCount: 1 };
      }
      if (upper.startsWith('DELETE FROM SCOPED_TASKS')) {
        const id = String(params[0]);
        const idx = state.scoped_tasks.findIndex(x => String(x.id) === id);
        if (idx < 0) return { rows: [], rowCount: 0 };
        const [removed] = state.scoped_tasks.splice(idx, 1);
        recordUndo(() => { state.scoped_tasks.splice(idx, 0, removed); });
        return { rows: [{ id: removed.id }], rowCount: 1 };
      }
      if (upper.startsWith('UPDATE SCOPED_TASKS')) {
        const id = String(params[params.length - 1]);
        const t = state.scoped_tasks.find(x => String(x.id) === id);
        if (!t) return { rows: [], rowCount: 0 };
        const prevT = cloneState(t);
        recordUndo(() => { Object.assign(t, prevT); });
        if (upper.includes('SET STATUS = $1,\n           PROGRESS_PCT = $2')) {
          t.status = params[0];
          t.progress_pct = params[1];
        } else if (upper.includes('COMPLETED_DOORS = GREATEST')) {
          t.completed_doors = Math.max(Number(t.completed_doors || 0), Number(params[0] || 0));
        } else if (upper.includes("SET STATUS = 'SUBMITTED FOR REVIEW'")) {
          t.status = 'Submitted for Review';
          if (params[0]) t.submission_notes = params[0];
          if (params[1] !== undefined) t.completed_doors = Math.max(Number(t.completed_doors || 0), Number(params[1] || 0));
        } else if (upper.includes('SET STATUS = $1') && upper.includes('REVIEWED_BY = $4')) {
          t.status = params[0];
          t.progress_pct = params[1];
          t.review_feedback = params[2];
          t.reviewed_by = params[3];
          t.reviewed_at = new Date().toISOString();
        } else {
          // Handle dynamic SET col = $n from coreTaskRoutes PUT/PATCH/bulk-status
          const assignMatches = [...sql.matchAll(/(\w+)\s*=\s*(?:COALESCE\(\$(\d+)|\$(\d+))/gi)];
          for (const m of assignMatches) {
            const col = m[1].toLowerCase();
            const idx = Number(m[2] || m[3]) - 1;
            const val = params[idx];
            if (col === 'submission_notes' && m[2]) {
              if (val !== null && val !== undefined) t.submission_notes = val;
            } else if (idx >= 0 && idx < params.length - 1) {
              t[col] = val;
            }
          }
          t.updated_at = new Date().toISOString();
        }
        return { rows: [{ ...t }], rowCount: 1 };
      }
      if (upper.includes('WHERE CANDIDATE_ID = ANY($1)')) {
        const cands = (params[0] || []).map(String);
        const rows = state.scoped_tasks.filter(t => cands.includes(String(t.candidate_id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE CANDIDATE_ID = $1')) {
        const rows = state.scoped_tasks.filter(t => String(t.candidate_id) === String(params[0]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE ID = ANY($1)')) {
        const ids = (params[0] || []).map(String);
        const rows = state.scoped_tasks.filter(t => ids.includes(String(t.id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE ID = $1')) {
        const rows = state.scoped_tasks.filter(t => String(t.id) === String(params[0]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('LOWER(TRIM(TITLE))')) {
        const rows = state.scoped_tasks.filter(t =>
          t.candidate_id === params[0] &&
          (params[1] ? t.manager_id === params[1] : !t.manager_id) &&
          t.title.trim().toLowerCase() === String(params[2]).trim().toLowerCase()
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      // Volunteer scoped_tasks legacy query or candidate tasks list
      if (upper.includes('WHERE 1=1')) {
        let rows = [...state.scoped_tasks];
        for (const p of params) {
          if (Array.isArray(p)) {
            const set = new Set(p.map(String));
            rows = rows.filter(t => set.has(String(t.candidate_id)) || set.has(String(t.manager_id)) || set.has(String(t.assignment_id)));
          }
        }
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const emailsOrIds = params.map(v => String(v ?? '').toLowerCase()).filter(Boolean);
      const rows = state.scoped_tasks.filter(t => {
        const aTo = String(t.assigned_to || '').trim().toLowerCase();
        return aTo && emailsOrIds.includes(aTo);
      });
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // TASKS operations
    if (upper.includes('FROM TASKS') || upper.startsWith('INSERT INTO TASKS') || upper.startsWith('UPDATE TASKS') || upper.startsWith('DELETE FROM TASKS')) {
      if (upper.startsWith('DELETE FROM TASKS')) {
        const id = params[0];
        const idx = state.tasks.findIndex(x => String(x.id) === String(id) || x.task_code === String(id));
        if (idx < 0) return { rows: [], rowCount: 0 };
        const [removed] = state.tasks.splice(idx, 1);
        recordUndo(() => { state.tasks.splice(idx, 0, removed); });
        return { rows: [{ id: removed.id }], rowCount: 1 };
      }
      if (upper.startsWith('INSERT INTO TASKS')) {
        if (upper.includes('ON CONFLICT DO NOTHING')) {
          return { rows: [], rowCount: 0 };
        }
        const newId = state.nextTaskId++;
        const row = {
          id: newId,
          task_code: params[0],
          action_type: params[1],
          candidate_id: params[2],
          volunteer_id: params[3],
          assigned_type: params[4],
          assigned_to_id: params[5],
          assigned_to: params[6],
          assigned_to_name: params[7],
          assigned_to_phone: params[8],
          assigned_wing: params[9],
          ward: params[19],
          assigned_booth: params[22],
          title: params[23],
          description: params[24],
          priority: params[25],
          status: params[26],
          target_metric: params[27],
          completed_metric: params[28],
          metric_unit: params[29],
          deadline: params[30],
          due_date: params[31],
          due_time: params[32],
          supervisor: params[33],
          briefing_notes: params[34],
          history: typeof params[39] === 'string' ? JSON.parse(params[39]) : [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        state.tasks.push(row);
        recordUndo(() => {
          const idx = state.tasks.findIndex(x => x.id === row.id);
          if (idx >= 0) state.tasks.splice(idx, 1);
        });
        return { rows: [{ ...row }], rowCount: 1 };
      }
      if (upper.startsWith('UPDATE TASKS')) {
        if (upper.includes('WHERE TASK_CODE = $2 AND CANDIDATE_ID = $3')) {
          const t = state.tasks.find(x => x.task_code === String(params[1]) && String(x.candidate_id) === String(params[2]));
          if (!t) return { rows: [], rowCount: 0 };
          const prevT = cloneState(t);
          recordUndo(() => { Object.assign(t, prevT); });
          t.status = params[0];
          t.updated_at = new Date().toISOString();
          return { rows: [{ ...t }], rowCount: 1 };
        }
        const id = params[params.length - 1];
        const t = state.tasks.find(x => String(x.id) === String(id) || x.task_code === String(id));
        if (!t) return { rows: [], rowCount: 0 };
        const prevT = cloneState(t);
        recordUndo(() => { Object.assign(t, prevT); });
        if (upper.includes('COMPLETED_METRIC = GREATEST')) {
          t.completed_metric = Math.max(Number(t.completed_metric || 0), Number(params[0] || 0));
        } else if (upper.includes("SET STATUS = 'SUBMITTED FOR REVIEW'")) {
          t.status = 'Submitted for Review';
          if (params[0]) t.completion_notes = params[0];
          if (params[1] !== undefined) t.completed_metric = Math.max(Number(t.completed_metric || 0), Number(params[1] || 0));
        } else if (upper.includes("COALESCE(HISTORY, '[]'::JSONB) ||")) {
          t.status = params[0];
          const appended = typeof params[1] === 'string' ? JSON.parse(params[1]) : (params[1] || []);
          t.history = (Array.isArray(t.history) ? t.history : []).concat(appended);
          t.updated_at = new Date().toISOString();
        } else {
          const assignMatches = [...sql.matchAll(/(\w+)\s*=\s*\$(\d+)/gi)];
          for (const m of assignMatches) {
            const col = m[1].toLowerCase();
            const idx = Number(m[2]) - 1;
            if (idx >= 0 && idx < params.length - 1) {
              if (col === 'history' || col === 'proof_photos' || col === 'photos' || col === 'voter_feedback_tags') {
                t[col] = typeof params[idx] === 'string' ? JSON.parse(params[idx]) : params[idx];
              } else {
                t[col] = params[idx];
              }
            }
          }
          t.updated_at = new Date().toISOString();
        }
        return { rows: [{ ...t }], rowCount: 1 };
      }
      if (upper.includes('WHERE ID = ANY($1)')) {
        const ids = (params[0] || []).map(Number);
        const rows = state.tasks.filter(t => ids.includes(Number(t.id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE ID = $1 OR TASK_CODE = $2') || upper.includes('WHERE CAST(ID AS TEXT) = $1 OR TASK_CODE = $1')) {
        const p0 = String(params[0] ?? '');
        const p1 = String(params[1] ?? params[0] ?? '');
        const rows = state.tasks.filter(t => String(t.id) === p0 || t.task_code === p1);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE TASK_CODE = $1')) {
        const rows = state.tasks.filter(t => t.task_code === String(params[0]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE ID = $1')) {
        const rows = state.tasks.filter(t => Number(t.id) === Number(params[0]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      // Volunteer / Core tasks query
      const cands = Array.isArray(params[0]) ? params[0].map(String) : null;
      let rows = [...state.tasks];
      if (cands) rows = rows.filter(t => cands.includes(String(t.candidate_id)));
      if (upper.includes('ASSIGNED_USER_ID =')) {
        const uIdNum = params.find(p => typeof p === 'number');
        const strs = params.filter(p => typeof p === 'string' && p).map(s => s.toLowerCase());
        rows = rows.filter(t =>
          (uIdNum !== undefined && Number(t.assigned_user_id) === Number(uIdNum)) ||
          strs.includes(String(t.volunteer_id || '').toLowerCase()) ||
          strs.includes(String(t.assigned_to_id || '').toLowerCase()) ||
          strs.includes(String(t.assigned_to || '').toLowerCase())
        );
      }
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // TASK_EVIDENCE operations
    if (upper.startsWith('SELECT * FROM TASK_EVIDENCE WHERE PUBLIC_ID = $1')) {
      const rows = state.task_evidence.filter(e => e.public_id === params[0]);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }
    if (upper.startsWith('INSERT INTO TASK_EVIDENCE')) {
      const row = {
        id: params[0],
        task_source: params[1],
        task_id: String(params[2]),
        assignment_id: null,
        submission_id: null,
        public_id: params[3],
        secure_url: params[4],
        resource_type: params[5],
        format: params[6],
        bytes: params[7],
        original_filename: params[8],
        uploaded_by_user_id: params[9],
        created_at: new Date().toISOString()
      };
      state.task_evidence.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }
    if (upper.startsWith('UPDATE TASK_EVIDENCE SET ASSIGNMENT_ID = $1 WHERE ID = $2')) {
      const ev = state.task_evidence.find(e => e.id === params[1]);
      if (ev) ev.assignment_id = params[0];
      return { rows: ev ? [{ ...ev }] : [], rowCount: ev ? 1 : 0 };
    }
    if (upper.startsWith('UPDATE TASK_EVIDENCE')) {
      const subId = params[0];
      const src = params[1];
      const tId = String(params[2]);
      const evIds = params[3] || [];
      const asgId = params[4] || null;
      for (const ev of state.task_evidence) {
        if (ev.task_source === src && String(ev.task_id) === tId && evIds.includes(ev.id)) {
          ev.submission_id = subId;
          if (!ev.assignment_id && asgId) ev.assignment_id = asgId;
        }
      }
      return { rows: [], rowCount: evIds.length };
    }
    if (upper.includes('FROM TASK_EVIDENCE')) {
      if (upper.includes('ID = ANY($3)')) {
        const evIds = params[2] || [];
        const rows = state.task_evidence.filter(e => e.task_source === params[0] && String(e.task_id) === String(params[1]) && evIds.includes(e.id));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('TASK_ID = ANY($1)')) {
        const ids1 = (params[0] || []).map(String);
        const ids2 = (params[1] || []).map(String);
        const rows = state.task_evidence.filter(e =>
          (e.task_source === 'tasks' && ids1.includes(String(e.task_id))) ||
          (e.task_source === 'scoped_tasks' && (upper.includes('OR') ? ids2.includes(String(e.task_id)) : ids1.includes(String(e.task_id))))
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const rows = state.task_evidence.filter(e => e.task_source === params[0] && String(e.task_id) === String(params[1]));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    // TASK_SUBMISSIONS operations
    if (upper.startsWith('INSERT INTO TASK_SUBMISSIONS')) {
      const hasAsgCol = upper.includes('ASSIGNMENT_ID');
      const row = hasAsgCol
        ? {
            id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: params[3],
            submitted_by_user_id: params[4], completion_notes: params[5], total_doors_claimed: params[6],
            status_transitioned_to: params[7], created_at: new Date().toISOString()
          }
        : {
            id: params[0], task_source: params[1], task_id: String(params[2]), assignment_id: null,
            submitted_by_user_id: params[3], completion_notes: params[4], total_doors_claimed: params[5],
            status_transitioned_to: params[6], created_at: new Date().toISOString()
          };
      state.task_submissions.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }
    if (upper.includes('FROM TASK_SUBMISSIONS')) {
      if (upper.includes('TASK_ID = ANY($1)')) {
        const ids1 = (params[0] || []).map(String);
        const ids2 = (params[1] || []).map(String);
        const rows = state.task_submissions.filter(s =>
          (s.task_source === 'tasks' && ids1.includes(String(s.task_id))) ||
          (s.task_source === 'scoped_tasks' && (upper.includes('OR') ? ids2.includes(String(s.task_id)) : ids1.includes(String(s.task_id))))
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const rows = state.task_submissions.filter(s => s.task_source === params[0] && String(s.task_id) === String(params[1]));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

      return { rows: [], rowCount: 0 };
    };
    return execQuery;
  };

  const defaultRunner = createRunner();

  return {
    query: defaultRunner,
    connect: async () => ({
      query: createRunner(),
      release: () => {}
    })
  };
}

function createMockCloudinaryFetch() {
  return async (url) => {
    const match = url.match(/upload\/(.+)$/);
    const pubId = match ? decodeURIComponent(match[1]) : 'ev_default';
    return {
      ok: true,
      status: 200,
      json: async () => ({
        public_id: pubId,
        secure_url: `https://res.cloudinary.com/demo_cloud/image/upload/v1/${pubId}.jpg`,
        format: 'jpg',
        resource_type: 'image',
        bytes: 8192
      })
    };
  };
}

async function runBatch4Suite() {
  console.log('=== VOTERISE Batch 4 Multi-Volunteer Assignment & Reassignment Acceptance Suite ===');

  await verifyLiveNeonSchemaAndBaseline();

  const state = createBatch4MockState();
  const mockPool = createTransactionalMockPool(state);
  const mockCloudFetch = createMockCloudinaryFetch();

  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockPool));

  registerCoreTaskRoutes(app, { getDbPool: () => mockPool });
  registerCampaignGovernanceRoutes(app, mockPool);
  registerTaskAssignmentRoutes(app, { getDbPool: () => mockPool, requireAuth });
  registerTaskEvidenceRoutes(app, { getDbPool: () => mockPool, requireAuth, fetchImpl: mockCloudFetch });
  registerVolunteerDashboardRoutes(app, { getDbPool: () => mockPool });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const tokens = {
    superAdmin: signToken({ userId: 'super-1', dbId: 1, role: 'super_admin', email: 'super@voterise.in', tokenVersion: 1 }),
    adminA: signToken({ userId: 'admin-cand-a', dbId: 10, role: 'admin', candidateId: 'usr-cand-101', email: 'admina@voterise.in', tokenVersion: 1 }),
    partyAdminA: signToken({ userId: 'party-admin-a', dbId: 11, role: 'party_admin', candidateId: 'usr-cand-101', email: 'padmina@voterise.in', tokenVersion: 1 }),
    adminNoCand: signToken({ userId: 'admin-no-cand', dbId: 12, role: 'admin', email: 'adminnocand@voterise.in', tokenVersion: 1 }),
    adminB: signToken({ userId: 'admin-cand-b', dbId: 13, role: 'admin', candidateId: 'usr-cand-202', email: 'adminb@voterise.in', tokenVersion: 1 }),
    candA: signToken({ userId: 'usr-cand-101', dbId: 9563, role: 'candidate', candidateId: 'usr-cand-101', email: 'canda@voterise.in', tokenVersion: 1 }),
    candB: signToken({ userId: 'usr-cand-202', dbId: 9540, role: 'candidate', candidateId: 'usr-cand-202', email: 'candb@voterise.in', tokenVersion: 1 }),
    cmWard1: signToken({ userId: 'cm-ward1', dbId: 601, role: 'campaign_manager', candidateId: 'usr-cand-101', email: 'cmw1@voterise.in', tokenVersion: 1 }),
    cmInactive: signToken({ userId: 'cm-inactive', dbId: 602, role: 'campaign_manager', candidateId: 'usr-cand-101', email: 'cminact@voterise.in', tokenVersion: 1 }),
    volA1: signToken({ userId: 'vol-a-801', dbId: 801, role: 'volunteer', candidateId: 'usr-cand-101', email: 'vola1@voterise.in', tokenVersion: 1 }),
    volA2: signToken({ userId: 'vol-a-802', dbId: 802, role: 'volunteer', candidateId: 'usr-cand-101', email: 'vola2@voterise.in', tokenVersion: 1 }),
    volA3: signToken({ userId: 'vol-a-803', dbId: 803, role: 'volunteer', candidateId: 'usr-cand-101', email: 'vola3@voterise.in', tokenVersion: 1 }),
    volB1: signToken({ userId: 'vol-b-806', dbId: 806, role: 'volunteer', candidateId: 'usr-cand-202', email: 'volb1@voterise.in', tokenVersion: 1 })
  };

  const request = async (path, opts = {}) => {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (opts.token) headers['Authorization'] = `Bearer ${opts.token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts.method || 'GET',
      headers,
      ...(opts.body ? { body: JSON.stringify(opts.body) } : {})
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  };

  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed++;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      console.error(`  [FAIL] ${name}:`, err);
      throw err;
    }
  };

  let createdMultiTaskId = null;
  let createdScopedMultiId = null;
  let volA1AsgId = null;
  let volA2AsgId = null;
  let volA3AsgId = null;
  let volA1EvId = null;

  try {
    await test('B4-01. Unauthenticated requests to all Batch 4 endpoints return 401', async () => {
      const endpoints = [
        ['GET', '/api/volunteers/eligible-for-task'],
        ['GET', '/api/tasks/1001/assignments'],
        ['POST', '/api/tasks/1001/assignments'],
        ['POST', '/api/tasks/1001/assignments/asg_1/reassign'],
        ['DELETE', '/api/tasks/1001/assignments/asg_1'],
        ['PATCH', '/api/tasks/1001/assignments/asg_1/status'],
        ['GET', '/api/tasks/1001/assignment-history']
      ];
      for (const [method, path] of endpoints) {
        const res = await request(path, { method });
        assert.equal(res.status, 401, `${method} ${path} should require auth`);
      }
    });

    await test('B4-02. Eligible volunteers endpoint enforces candidate & CM operational scope and excludes deleted accounts', async () => {
      const candRes = await request('/api/volunteers/eligible-for-task?candidateId=usr-cand-101', { token: tokens.candA });
      assert.equal(candRes.status, 200);
      const candIds = candRes.json.data.map(v => v.volunteerId);
      assert.ok(candIds.includes('vol-a-801') && candIds.includes('vol-a-802') && candIds.includes('vol-a-804'));
      assert.equal(candIds.includes('vol-a-del'), false, 'Deleted volunteer excluded');
      assert.equal(candIds.includes('vol-b-806'), false, 'Cross-candidate volunteer excluded');

      const cmRes = await request('/api/volunteers/eligible-for-task', { token: tokens.cmWard1 });
      assert.equal(cmRes.status, 200);
      const cmIds = cmRes.json.data.map(v => v.volunteerId);
      assert.ok(cmIds.includes('vol-a-801') && cmIds.includes('vol-a-802'));
      assert.equal(cmIds.includes('vol-a-804'), false, 'Out-of-scope Ward 9 volunteer excluded from Ward 1 CM');

      const crossRes = await request('/api/volunteers/eligible-for-task?candidateId=usr-cand-202', { token: tokens.candA });
      assert.equal(crossRes.status, 403);
    });

    await test('B4-03. POST /api/tasks with volunteerIds creates multi-volunteer task_assignments + ASSIGNED history atomically', async () => {
      const res = await request('/api/tasks', {
        method: 'POST',
        token: tokens.candA,
        body: {
          actionType: 'door_to_door',
          title: 'Multi-Volunteer Booth 1 & 2 Sweep',
          description: 'Coordinated booth sweep',
          ward: 'Ward 1',
          targetMetric: 120,
          volunteerIds: ['vol-a-801', 'vol-a-802']
        }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.success, true);
      createdMultiTaskId = res.json.data.dbId;
      assert.equal(res.json.data.assignments.length, 2);
      assert.equal(res.json.data.assignmentSummary.totalAssigned, 2);
      assert.equal(res.json.data.assignmentSummary.derivedProgressPct, 0);

      const asg1 = res.json.data.assignments.find(a => a.volunteerId === 'vol-a-801');
      const asg2 = res.json.data.assignments.find(a => a.volunteerId === 'vol-a-802');
      assert.ok(asg1 && asg2);
      volA1AsgId = asg1.id;
      volA2AsgId = asg2.id;

      const histRows = state.task_assignment_history.filter(h => h.task_source === 'tasks' && String(h.task_id) === String(createdMultiTaskId));
      assert.equal(histRows.length, 2);
      assert.ok(histRows.every(h => h.action === 'ASSIGNED'));
    });

    await test('B4-04. POST /api/campaign-managers/scoped-tasks with volunteerIds creates scoped_tasks assignments without touching task_code', async () => {
      const res = await request('/api/campaign-managers/scoped-tasks', {
        method: 'POST',
        token: tokens.cmWard1,
        body: {
          title: 'Scoped Ward 1 Multi Drive',
          description: 'Ward 1 mobilization',
          operationalScope: 'Ward 1',
          dueDate: '2026-12-30',
          totalDoors: 80,
          volunteerIds: ['vol-a-801', 'vol-a-802']
        }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.success, true);
      createdScopedMultiId = res.json.data.id;
      assert.equal(res.json.data.assignments.length, 2);
      const dbAsgs = state.task_assignments.filter(a => a.task_source === 'scoped_tasks' && a.task_id === createdScopedMultiId);
      assert.equal(dbAsgs.length, 2);
    });

    await test('B4-05. Adding new + duplicate active volunteer skips duplicate cleanly without partial unique constraint failure', async () => {
      const res = await request(`/api/tasks/${createdMultiTaskId}/assignments`, {
        method: 'POST',
        token: tokens.candA,
        body: {
          taskSource: 'tasks',
          volunteerIds: ['vol-a-801', 'vol-a-803']
        }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.createdAssignments.length, 1);
      assert.equal(res.json.createdAssignments[0].volunteerId, 'vol-a-803');
      assert.equal(res.json.skippedDuplicates.length, 1);
      assert.equal(res.json.summary.totalAssigned, 3);
      volA3AsgId = res.json.createdAssignments[0].id;
    });

    await test('B4-06. Atomic fail-closed validation rejects cross-candidate / deleted / out-of-scope CM targets with zero partial inserts', async () => {
      const beforeCount = state.task_assignments.length;
      // Candidate tries assigning vol-a-804 (valid) + vol-b-806 (cross-candidate)
      const crossRes = await request(`/api/tasks/${createdMultiTaskId}/assignments`, {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'tasks', volunteerIds: ['vol-a-804', 'vol-b-806'] }
      });
      assert.equal(crossRes.status, 403);
      assert.equal(state.task_assignments.length, beforeCount, 'Zero partial inserts allowed');

      // Candidate tries deleted volunteer
      const delRes = await request(`/api/tasks/${createdMultiTaskId}/assignments`, {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'tasks', volunteerIds: ['vol-a-del'] }
      });
      assert.equal(delRes.status, 400);
      assert.equal(state.task_assignments.length, beforeCount);

      // Ward 1 CM tries out-of-scope Ward 9 volunteer
      const cmOosRes = await request(`/api/tasks/${createdMultiTaskId}/assignments`, {
        method: 'POST',
        token: tokens.cmWard1,
        body: { taskSource: 'tasks', volunteerIds: ['vol-a-804'] }
      });
      assert.equal(cmOosRes.status, 403);
      assert.equal(state.task_assignments.length, beforeCount);
    });

    await test('B4-07. Authorization boundaries: Inactive CM & foreign Candidate/Admin blocked (403); own Admin & SuperAdmin allowed', async () => {
      const inactRes = await request(`/api/tasks/${createdMultiTaskId}/assignments`, { token: tokens.cmInactive });
      assert.equal(inactRes.status, 403);

      const foreignCand = await request(`/api/tasks/${createdMultiTaskId}/assignments`, { token: tokens.candB });
      assert.equal(foreignCand.status, 403);

      const oosScoped = await request('/api/tasks/stask-ward9/assignments', {
        token: tokens.cmWard1
      });
      assert.equal(oosScoped.status, 403);

      const ownAdmin = await request(`/api/tasks/${createdMultiTaskId}/assignments?taskSource=tasks`, { token: tokens.adminA });
      assert.equal(ownAdmin.status, 200);

      const superRes = await request(`/api/tasks/${createdMultiTaskId}/assignments?taskSource=tasks`, { token: tokens.superAdmin });
      assert.equal(superRes.status, 200);
    });

    await test('B4-08. Colliding ID 999 requires taskSource (409 AMBIGUOUS_TASK_SOURCE) and isolates tasks vs scoped_tasks', async () => {
      const ambRes = await request('/api/tasks/999/assignments', {
        method: 'POST',
        token: tokens.candA,
        body: { volunteerIds: ['vol-a-801'] }
      });
      assert.equal(ambRes.status, 409);
      assert.equal(ambRes.json.code, 'AMBIGUOUS_TASK_SOURCE');

      const stdRes = await request('/api/tasks/999/assignments', {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'tasks', volunteerIds: ['vol-a-801'] }
      });
      assert.equal(stdRes.status, 201);
      assert.equal(stdRes.json.taskSource, 'tasks');

      const scopedRes = await request('/api/tasks/999/assignments', {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'scoped_tasks', volunteerIds: ['vol-a-802'] }
      });
      assert.equal(scopedRes.status, 201);
      assert.equal(scopedRes.json.taskSource, 'scoped_tasks');
    });

    await test('B4-09. Volunteer dashboard & task list show ONLY active assignments with personal myAssignment & zero foreign tasks', async () => {
      const vol3Dash = await request('/api/volunteer/dashboard-data', { token: tokens.volA3 });
      assert.equal(vol3Dash.status, 200);
      const vol3TaskIds = vol3Dash.json.data.tasks.map(t => `${t.source}:${t.id}`);
      assert.ok(vol3TaskIds.includes(`tasks:${createdMultiTaskId}`), 'Vol A3 sees assigned multi-task');
      assert.equal(vol3TaskIds.includes('tasks:1001'), false, 'Vol A3 does NOT see legacy task assigned to Vol A1');
      assert.equal(vol3TaskIds.includes(`scoped_tasks:${createdScopedMultiId}`), false, 'Vol A3 does NOT see unassigned scoped task');

      const volBRes = await request('/api/volunteer/tasks', { token: tokens.volB1 });
      assert.equal(volBRes.status, 200);
      assert.equal(volBRes.json.tasks.length, 0, 'Cross-candidate Vol B1 sees 0 Candidate A tasks');
    });

    await test('B4-10. Individual progress isolation: Vol A1 moves own assignment to In Progress while Vol A2 & A3 stay Assigned', async () => {
      const res = await request(`/api/volunteer/tasks/${createdMultiTaskId}/status`, {
        method: 'POST',
        token: tokens.volA1,
        body: { taskSource: 'tasks', status: 'In Progress', notes: 'Started Ward 1 Booth 1' }
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.assignment.status, 'In Progress');
      assert.equal(res.json.summary.inProgressCount, 1);
      assert.equal(res.json.summary.pendingOrAssignedCount, 2);

      const asg2 = state.task_assignments.find(a => a.id === volA2AsgId);
      const asg3 = state.task_assignments.find(a => a.id === volA3AsgId);
      assert.equal(asg2.status, 'Assigned');
      assert.equal(asg3.status, 'Assigned');
    });

    await test('B4-11. Evidence & submission isolation: Vol A1 uploads & submits; Vol A2 cannot see Vol A1 evidence or submit it', async () => {
      const signRes = await request('/api/media/sign', {
        method: 'POST',
        token: tokens.volA1,
        body: { taskId: String(createdMultiTaskId), taskSource: 'tasks', resourceType: 'image', originalFilename: 'a1_proof.jpg' }
      });
      assert.equal(signRes.status, 200);

      const compRes = await request('/api/media/complete', {
        method: 'POST',
        token: tokens.volA1,
        body: {
          uploadToken: signRes.json.uploadToken,
          publicId: signRes.json.publicId,
          resourceType: 'image',
          originalFilename: 'a1_proof.jpg'
        }
      });
      assert.equal(compRes.status, 200);
      assert.equal(compRes.json.evidence.assignmentId, volA1AsgId);
      volA1EvId = compRes.json.evidence.id;

      // Vol A2 cannot submit Vol A1's evidence ID
      const stealRes = await request(`/api/volunteer/tasks/${createdMultiTaskId}/submit`, {
        method: 'POST',
        token: tokens.volA2,
        body: { taskSource: 'tasks', completionNotes: 'Trying to steal A1 proof', evidenceIds: [volA1EvId] }
      });
      assert.equal(stealRes.status, 403);

      // Vol A1 submits cleanly
      const subRes = await request(`/api/volunteer/tasks/${createdMultiTaskId}/submit`, {
        method: 'POST',
        token: tokens.volA1,
        body: { taskSource: 'tasks', completionNotes: 'Completed 40 doors', totalDoorsClaimed: 40, evidenceIds: [volA1EvId] }
      });
      assert.equal(subRes.status, 200);
      assert.equal(subRes.json.assignment.status, 'Submitted for Review');
      assert.equal(subRes.json.task.submissions.length, 1);

      // Vol A2 gets empty evidence & submissions for the same task
      const evA2 = await request(`/api/volunteer/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: tokens.volA2 });
      assert.equal(evA2.status, 200);
      assert.equal(evA2.json.evidence.length, 0);
      assert.equal(evA2.json.submissions.length, 0);

      // Vol A1 still sees own evidence & submission
      const evA1 = await request(`/api/volunteer/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: tokens.volA1 });
      assert.equal(evA1.status, 200);
      assert.equal(evA1.json.evidence.length, 1);
      assert.equal(evA1.json.submissions.length, 1);
    });

    await test('B4-12. Volunteer cannot modify co-assignee assignment or self-approve/complete', async () => {
      const otherAsgRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/status`, {
        method: 'PATCH',
        token: tokens.volA1,
        body: { taskSource: 'tasks', status: 'In Progress' }
      });
      assert.equal(otherAsgRes.status, 403);

      const selfApproveRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/status`, {
        method: 'PATCH',
        token: tokens.volA2,
        body: { taskSource: 'tasks', status: 'Completed' }
      });
      assert.equal(selfApproveRes.status, 403);
    });

    await test('B4-13. Campaign Manager cannot transition individual assignment to terminal Completed/Approved/Rejected (B2-27 preserved)', async () => {
      for (const terminal of ['Completed', 'Approved', 'Rejected']) {
        const res = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA1AsgId}/status`, {
          method: 'PATCH',
          token: tokens.cmWard1,
          body: { taskSource: 'tasks', status: terminal }
        });
        assert.equal(res.status, 403, `CM must be blocked from transitioning assignment to ${terminal}`);
      }
    });

    await test('B4-14. Reassignment revokes old volunteer immediately, keeps co-assignees intact, and isolates old evidence from new volunteer', async () => {
      // Remove Vol A2 -> reassign to Vol A4? No, let's first cancel Vol A3, then reassign Vol A1 to Vol A4 (as Candidate)
      const cancelRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA3AsgId}/cancel`, {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'tasks', reason: 'Shifted to Booth 3' }
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.json.cancelledAssignment.status, 'Cancelled');

      // Reassign Vol A1 (Submitted for Review) -> Vol A4 (with reason)
      const reassignRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA1AsgId}/reassign`, {
        method: 'POST',
        token: tokens.candA,
        body: {
          taskSource: 'tasks',
          newVolunteerId: 'vol-a-804',
          reason: 'Reassigning Booth 1 slot to Volunteer A4 for follow-up'
        }
      });
      assert.equal(reassignRes.status, 200);
      assert.equal(reassignRes.json.previousAssignment.status, 'Reassigned');
      assert.equal(reassignRes.json.newAssignment.volunteerId, 'vol-a-804');
      assert.equal(reassignRes.json.newAssignment.status, 'Assigned');

      // Vol A1 is immediately blocked from status, sign, evidence, submit & hidden from volunteer tasks
      const a1Tasks = await request('/api/volunteer/tasks', { token: tokens.volA1 });
      assert.equal(a1Tasks.json.tasks.some(t => t.source === 'tasks' && String(t.id) === String(createdMultiTaskId)), false);

      const a1Sign = await request('/api/media/sign', {
        method: 'POST',
        token: tokens.volA1,
        body: { taskId: String(createdMultiTaskId), taskSource: 'tasks' }
      });
      assert.equal(a1Sign.status, 403);

      const a1Ev = await request(`/api/volunteer/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: tokens.volA1 });
      assert.equal(a1Ev.status, 403);

      // Vol A2 co-assignee remains active & untouched
      const a2Row = state.task_assignments.find(a => a.id === volA2AsgId);
      assert.equal(a2Row.status, 'Assigned');

      // Vol A4 (new assignee) sees 0 evidence from Vol A1
      const volA4Token = signToken({ userId: 'vol-a-804', dbId: 804, role: 'volunteer', candidateId: 'usr-cand-101', email: 'vola4@voterise.in', tokenVersion: 1 });
      const a4Ev = await request(`/api/volunteer/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: volA4Token });
      assert.equal(a4Ev.status, 200);
      assert.equal(a4Ev.json.evidence.length, 0);
      assert.equal(a4Ev.json.submissions.length, 0);
    });

    await test('B4-15. Re-assigning previously Reassigned/Cancelled volunteer creates new active assignment while preserving historical row', async () => {
      const res = await request(`/api/tasks/${createdMultiTaskId}/assignments`, {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'tasks', volunteerIds: ['vol-a-803'] }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.createdAssignments.length, 1);
      const histA3Rows = state.task_assignments.filter(a => a.task_source === 'tasks' && String(a.task_id) === String(createdMultiTaskId) && a.volunteer_id === 'vol-a-803');
      assert.equal(histA3Rows.length, 2, 'Both Cancelled history row and new active Assigned row preserved');
      assert.ok(histA3Rows.some(r => r.status === 'Cancelled'));
      assert.ok(histA3Rows.some(r => r.status === 'Assigned'));
      volA3AsgId = res.json.createdAssignments[0].id;
    });

    await test('B4-16. Derived progress & rollup status accuracy + Candidate completion lock against reassignment', async () => {
      // Currently active on createdMultiTaskId: vol-a-802 (Assigned), vol-a-804 (Assigned), vol-a-803 (Assigned)
      // Complete vol-a-802 via In Progress -> Submitted -> Completed
      await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/status`, {
        method: 'PATCH', token: tokens.volA2, body: { taskSource: 'tasks', status: 'In Progress' }
      });
      await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/status`, {
        method: 'PATCH', token: tokens.volA2, body: { taskSource: 'tasks', status: 'Submitted for Review' }
      });
      const partialComp = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/status`, {
        method: 'PATCH', token: tokens.candA, body: { taskSource: 'tasks', status: 'Completed', notes: 'Verified Booth 2' }
      });
      assert.equal(partialComp.status, 200);
      assert.equal(partialComp.json.summary.completedCount, 1);
      assert.equal(partialComp.json.summary.derivedProgressPct, 33); // (100 + 0 + 0) / 3
      assert.equal(partialComp.json.summary.derivedTaskStatus, 'In Progress');

      // Completed assignment cannot be reassigned (409)
      const compReassign = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA2AsgId}/reassign`, {
        method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-801', reason: 'Test' }
      });
      assert.equal(compReassign.status, 409);
      assert.equal(compReassign.json.code, 'ASSIGNMENT_COMPLETED_IMMUTABLE');

      // Same-volunteer reassignment returns 409
      const sameVolReassign = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA3AsgId}/reassign`, {
        method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-803', reason: 'Same' }
      });
      assert.equal(sameVolReassign.status, 409);
      assert.equal(sameVolReassign.json.code, 'SAME_VOLUNTEER_REASSIGNMENT');
    });

    await test('B4-17. Legacy single-assignee fallback works when no Batch 4 rows exist, and stops once Batch 4 governs the task', async () => {
      // Legacy task 1001 has no task_assignments rows -> Vol A1 sees & updates it
      const legList = await request('/api/volunteer/tasks', { token: tokens.volA1 });
      assert.ok(legList.json.tasks.some(t => t.source === 'tasks' && Number(t.id) === 1001));

      // Now assign legacy task 1001 in Batch 4 to Vol A2 only (not Vol A1)
      const govRes = await request('/api/tasks/1001/assignments', {
        method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', volunteerIds: ['vol-a-802'] }
      });
      assert.equal(govRes.status, 201);

      // Vol A1 must no longer see or update legacy task 1001 because Batch 4 now governs it
      const afterList = await request('/api/volunteer/tasks', { token: tokens.volA1 });
      assert.equal(afterList.json.tasks.some(t => t.source === 'tasks' && Number(t.id) === 1001), false);

      const blockedUpd = await request('/api/volunteer/tasks/1001/status', {
        method: 'POST', token: tokens.volA1, body: { taskSource: 'tasks', status: 'Submitted for Review' }
      });
      assert.equal(blockedUpd.status, 403);
    });

    await test('B4-18. GET /api/tasks/:id/assignments hides co-assignees & history from volunteers while exposing full audit trail to supervisors', async () => {
      const volRes = await request(`/api/tasks/${createdMultiTaskId}/assignments?taskSource=tasks`, { token: tokens.volA2 });
      assert.equal(volRes.status, 200);
      assert.equal(volRes.json.assignments.length, 1);
      assert.equal(volRes.json.assignments[0].volunteerId, 'vol-a-802');
      assert.equal(volRes.json.history.length, 0);

      const supRes = await request(`/api/tasks/${createdMultiTaskId}/assignments?taskSource=tasks`, { token: tokens.candA });
      assert.equal(supRes.status, 200);
      assert.ok(supRes.json.assignments.length >= 4);
      assert.ok(supRes.json.history.some(h => h.action === 'REASSIGNED' && h.reason.includes('Booth 1 slot')));
      assert.ok(supRes.json.history.some(h => h.action === 'CANCELLED'));
      assert.ok(supRes.json.history.some(h => h.action === 'SUBMITTED'));
    });

    // =========================================================================
    // BATCH 4.2 REMEDIATION REGRESSION SUITE (B4-19 to B4-28)
    // =========================================================================

    await test('B4-19. VolunteerTasksTab renders cleanly via esbuild + react-dom/server with 0, 1, multiple, and terminal/cancelled assignments without Set.includes crash', async () => {
      const compPath = path.resolve(process.cwd(), 'src/components/volunteers/VolunteerTasksTab.jsx');
      const bundleRes = await esbuild.build({
        entryPoints: [compPath],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'node',
        jsx: 'automatic',
        plugins: [
          {
            name: 'mock-react-deps',
            setup(build) {
              build.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'shim' }));
              build.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({ path: 'react/jsx-runtime', namespace: 'shim' }));
              build.onResolve({ filter: /^lucide-react$/ }, () => ({ path: 'lucide-react', namespace: 'shim' }));
              build.onLoad({ filter: /.*/, namespace: 'shim' }, (args) => {
                if (args.path === 'react') {
                  return {
                    contents: `const R = globalThis.__B4_REACT__; export default R; export const useState = R.useState; export const useEffect = R.useEffect; export const useMemo = R.useMemo;`,
                    loader: 'js'
                  };
                }
                if (args.path === 'react/jsx-runtime') {
                  return { contents: `export const jsx = globalThis.__B4_JSX__.jsx; export const jsxs = globalThis.__B4_JSX__.jsxs; export const Fragment = globalThis.__B4_REACT__.Fragment;`, loader: 'js' };
                }
                return { contents: `const I = (p) => globalThis.__B4_REACT__.createElement('span', p); export default new Proxy({}, { get: () => I }); export const Target = I; export const Clock = I; export const MapPin = I; export const CheckCircle2 = I; export const AlertCircle = I; export const Play = I; export const X = I;`, loader: 'js' };
              });
            }
          }
        ]
      });

      const tmpModule = path.resolve(process.cwd(), 'scripts/.tmp-volunteer-tasks-tab.mjs');
      try {
        globalThis.__B4_REACT__ = React;
        const jsxRuntime = await import('react/jsx-runtime');
        globalThis.__B4_JSX__ = jsxRuntime;
        fs.writeFileSync(tmpModule, bundleRes.outputFiles[0].text, 'utf8');
        const mod = await import(`${pathToFileURL(tmpModule).href}?t=${Date.now()}`);
        const VolunteerTasksTab = mod.VolunteerTasksTab || mod.default;

        // 0 tasks
        const html0 = renderToStaticMarkup(React.createElement(VolunteerTasksTab, { tasks: [], onOpenTaskModal: () => {}, onUpdateTaskStatus: async () => {} }));
        assert.ok(html0.includes('No') || html0.length > 0);

        // 1 active task
        const html1 = renderToStaticMarkup(React.createElement(VolunteerTasksTab, {
          tasks: [{ id: '1', source: 'tasks', title: 'Single Active Task', status: 'Assigned', myAssignment: { id: 'a1', status: 'Assigned' } }],
          onOpenTaskModal: () => {}, onUpdateTaskStatus: async () => {}
        }));
        assert.ok(html1.includes('Single Active Task'));

        // Multiple including active + terminal + reassigned/cancelled under 'my' (default) and 'all' views
        const mixedTasks = [
          { id: '1', source: 'tasks', title: 'Task Assigned', status: 'Assigned', myAssignment: { id: 'a1', status: 'Assigned' } },
          { id: '2', source: 'tasks', title: 'Task InProgress', status: 'In Progress', myAssignment: { id: 'a2', status: 'In Progress' } },
          { id: '3', source: 'tasks', title: 'Task Completed', status: 'Completed', myAssignment: { id: 'a3', status: 'Completed' } },
          { id: '4', source: 'tasks', title: 'Task Approved', status: 'Approved', myAssignment: { id: 'a4', status: 'Approved' } },
          { id: '5', source: 'tasks', title: 'Task Rejected', status: 'Rejected', myAssignment: { id: 'a5', status: 'Rejected' } },
          { id: '6', source: 'tasks', title: 'Task Cancelled', status: 'Cancelled', myAssignment: { id: 'a6', status: 'Cancelled' } },
          { id: '7', source: 'tasks', title: 'Task Reassigned', status: 'Reassigned', myAssignment: { id: 'a7', status: 'Reassigned' } }
        ];
        const htmlMy = renderToStaticMarkup(React.createElement(VolunteerTasksTab, {
          tasks: mixedTasks, taskView: 'my', onOpenTaskModal: () => {}, onUpdateTaskStatus: async () => {}
        }));
        assert.ok(htmlMy.includes('Task Assigned') && htmlMy.includes('Task InProgress'));
        assert.equal(htmlMy.includes('Task Completed'), false, 'Terminal Completed excluded from My Active Tasks');
        assert.equal(htmlMy.includes('Task Cancelled'), false, 'Cancelled excluded from My Active Tasks');
        assert.equal(htmlMy.includes('Task Reassigned'), false, 'Reassigned excluded from My Active Tasks');

        const htmlAll = renderToStaticMarkup(React.createElement(VolunteerTasksTab, {
          tasks: mixedTasks, taskView: 'all', onOpenTaskModal: () => {}, onUpdateTaskStatus: async () => {}
        }));
        assert.ok(htmlAll.includes('Task Completed') && htmlAll.includes('Task Approved') && htmlAll.includes('Task Rejected'));
      } finally {
        delete globalThis.__B4_REACT__;
        delete globalThis.__B4_JSX__;
        if (fs.existsSync(tmpModule)) fs.unlinkSync(tmpModule);
      }
    });

    await test('B4-20. Legacy PUT/PATCH/DELETE /api/tasks/:id & POST /api/tasks/bulk-status enforce 409 AMBIGUOUS_TASK_SOURCE on ID 999 collision and isolate tasks vs scoped_tasks', async () => {
      // Ambiguous collision without taskSource
      const putAmb = await request('/api/tasks/999', { method: 'PUT', token: tokens.candA, body: { status: 'In Progress' } });
      assert.equal(putAmb.status, 409);
      assert.equal(putAmb.json.code, 'AMBIGUOUS_TASK_SOURCE');

      const patchAmb = await request('/api/tasks/999', { method: 'PATCH', token: tokens.candA, body: { priority: 'High' } });
      assert.equal(patchAmb.status, 409);
      assert.equal(patchAmb.json.code, 'AMBIGUOUS_TASK_SOURCE');

      const delAmb = await request('/api/tasks/999', { method: 'DELETE', token: tokens.candA });
      assert.equal(delAmb.status, 409);
      assert.equal(delAmb.json.code, 'AMBIGUOUS_TASK_SOURCE');

      const bulkAmb = await request('/api/tasks/bulk-status', { method: 'POST', token: tokens.candA, body: { taskIds: ['999'], status: 'In Progress' } });
      assert.equal(bulkAmb.status, 409);
      assert.equal(bulkAmb.json.code, 'AMBIGUOUS_TASK_SOURCE');

      // Explicit taskSource='scoped_tasks' updates ONLY scoped_tasks 999 without touching tasks 999 or tasks-only columns
      const scopedUpd = await request('/api/tasks/999', {
        method: 'PATCH',
        token: tokens.candA,
        body: { taskSource: 'scoped_tasks', status: 'In Progress', priority: 'Urgent' }
      });
      assert.equal(scopedUpd.status, 200);
      assert.equal(scopedUpd.json.taskSource, 'scoped_tasks');
      assert.equal(state.scoped_tasks.find(t => String(t.id) === '999').status, 'In Progress');
      assert.equal(state.tasks.find(t => Number(t.id) === 999).status, 'Assigned', 'tasks 999 untouched');

      // Explicit bulk-status on scoped_tasks 999 updates ONLY scoped_tasks 999
      const bulkScoped = await request('/api/tasks/bulk-status', {
        method: 'POST',
        token: tokens.candA,
        body: { taskSource: 'scoped_tasks', taskIds: ['999'], status: 'Submitted for Review', notes: 'Submitted isolated' }
      });
      assert.equal(bulkScoped.status, 200);
      assert.equal(state.scoped_tasks.find(t => String(t.id) === '999').status, 'Submitted for Review');
      assert.equal(state.tasks.find(t => Number(t.id) === 999).status, 'Assigned');

      // Explicit taskSource='tasks' updates ONLY tasks 999
      const stdUpd = await request('/api/tasks/999', {
        method: 'PUT',
        token: tokens.candA,
        body: { taskSource: 'tasks', status: 'In Progress' }
      });
      assert.equal(stdUpd.status, 200);
      assert.equal(stdUpd.json.taskSource, 'tasks');
      assert.equal(state.tasks.find(t => Number(t.id) === 999).status, 'In Progress');
      assert.equal(state.scoped_tasks.find(t => String(t.id) === '999').status, 'Submitted for Review');

      // CM cannot delete scoped_tasks via DELETE /api/tasks/:id?taskSource=scoped_tasks
      const cmDelScoped = await request('/api/tasks/999?taskSource=scoped_tasks', { method: 'DELETE', token: tokens.cmWard1 });
      assert.equal(cmDelScoped.status, 403);
      assert.equal(cmDelScoped.json.code, 'FORBIDDEN_TASK_DELETE');

      // Isolated delete on throwaway collision pair
      const throwawayStd = {
        id: 7777, task_code: '7777', candidate_id: 'usr-cand-101', title: 'Std 7777', status: 'Assigned', priority: 'Medium', history: []
      };
      const throwawayScoped = {
        id: '7777', assignment_id: 'cma-w1', manager_id: 'cm-ward1', candidate_id: 'usr-cand-101', title: 'Scoped 7777', status: 'Assigned', priority: 'Medium'
      };
      state.tasks.push(throwawayStd);
      state.scoped_tasks.push(throwawayScoped);

      const delStd = await request('/api/tasks/7777?taskSource=tasks', { method: 'DELETE', token: tokens.candA });
      assert.equal(delStd.status, 200);
      assert.equal(delStd.json.taskSource, 'tasks');
      assert.equal(state.tasks.some(t => Number(t.id) === 7777), false);
      assert.equal(state.scoped_tasks.some(t => String(t.id) === '7777'), true, 'scoped_tasks 7777 preserved on tasks delete');

      const delScoped = await request('/api/tasks/7777?taskSource=scoped_tasks', { method: 'DELETE', token: tokens.candA });
      assert.equal(delScoped.status, 200);
      assert.equal(state.scoped_tasks.some(t => String(t.id) === '7777'), false);
    });

    await test('B4-21. Reassigned/unassigned volunteer blocked on legacy PUT/PATCH /api/tasks/:id & bulk-status even when legacy columns match, while co-assignees remain independent', async () => {
      // Legacy task 1001 still has legacy volunteer_id = 'vol-a-801', but Batch 4 governs it and only vol-a-802 is assigned (since B4-17).
      // First also assign vol-a-803 so there are 2 co-assignees.
      const addA3 = await request('/api/tasks/1001/assignments', {
        method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', volunteerIds: ['vol-a-803'] }
      });
      assert.equal(addA3.status, 201);

      // Unassigned/revoked vol-a-801 blocked across PUT, PATCH, bulk-status
      for (const [m, p, b] of [
        ['PUT', '/api/tasks/1001', { taskSource: 'tasks', status: 'In Progress' }],
        ['PATCH', '/api/tasks/1001', { taskSource: 'tasks', completedMetric: 99 }],
        ['POST', '/api/tasks/bulk-status', { taskSource: 'tasks', taskIds: ['1001'], status: 'In Progress' }]
      ]) {
        const blocked = await request(p, { method: m, token: tokens.volA1, body: b });
        assert.equal(blocked.status, 403, `${m} ${p} must block unassigned/revoked vol-a-801`);
        assert.equal(blocked.json.code, 'FORBIDDEN_UNASSIGNED_TASK_UPDATE');
      }

      // Co-assignee vol-a-802 updates via PATCH /api/tasks/1001 -> updates ONLY vol-a-802 assignment
      const a2Upd = await request('/api/tasks/1001', {
        method: 'PATCH', token: tokens.volA2, body: { taskSource: 'tasks', status: 'In Progress', completedMetric: 15, volunteerNotes: 'A2 started' }
      });
      assert.equal(a2Upd.status, 200);
      assert.equal(a2Upd.json.assignment.volunteerId, 'vol-a-802');
      assert.equal(a2Upd.json.assignment.status, 'In Progress');
      const a3Row = state.task_assignments.find(a => a.task_source === 'tasks' && String(a.task_id) === '1001' && a.volunteer_id === 'vol-a-803' && a.status !== 'Cancelled' && a.status !== 'Reassigned');
      assert.equal(a3Row.status, 'Assigned', 'Co-assignee vol-a-803 remains untouched at Assigned');

      // Co-assignee vol-a-803 updates via POST /api/tasks/bulk-status -> updates ONLY vol-a-803 assignment
      const a3Bulk = await request('/api/tasks/bulk-status', {
        method: 'POST', token: tokens.volA3, body: { taskSource: 'tasks', taskIds: ['1001'], status: 'In Progress', notes: 'A3 started' }
      });
      assert.equal(a3Bulk.status, 200);
      const a2RowAfter = state.task_assignments.find(a => a.task_source === 'tasks' && String(a.task_id) === '1001' && a.volunteer_id === 'vol-a-802' && a.status !== 'Cancelled' && a.status !== 'Reassigned');
      const a3RowAfter = state.task_assignments.find(a => a.task_source === 'tasks' && String(a.task_id) === '1001' && a.volunteer_id === 'vol-a-803' && a.status !== 'Cancelled' && a.status !== 'Reassigned');
      assert.equal(a2RowAfter.status, 'In Progress');
      assert.equal(a3RowAfter.status, 'In Progress');
    });

    await test('B4-22. Parent terminal-status immutability blocks assignments, reassign, cancel, and prevents rollup status downgrade across Completed/Approved/Rejected/Cancelled', async () => {
      for (const termStatus of ['Completed', 'Approved', 'Rejected', 'Cancelled']) {
        const termTaskRes = await request('/api/tasks', {
          method: 'POST',
          token: tokens.candA,
          body: {
            actionType: 'door_to_door',
            title: `Terminal Guard ${termStatus}`,
            ward: 'Ward 1',
            targetMetric: 10,
            volunteerIds: ['vol-a-801']
          }
        });
        assert.equal(termTaskRes.status, 201);
        const tid = termTaskRes.json.data.dbId;
        const asgId = termTaskRes.json.data.assignments[0].id;
        // Move parent row to terminal status
        state.tasks.find(t => Number(t.id) === Number(tid)).status = termStatus;

        const postAsg = await request(`/api/tasks/${tid}/assignments`, {
          method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', volunteerIds: ['vol-a-802'] }
        });
        assert.equal(postAsg.status, 409, `POST assignments must reject ${termStatus} parent`);
        assert.equal(postAsg.json.code, 'TASK_TERMINAL_IMMUTABLE');

        const postReassign = await request(`/api/tasks/${tid}/assignments/${asgId}/reassign`, {
          method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-802', reason: 'Attempt mutate terminal' }
        });
        assert.equal(postReassign.status, 409, `POST reassign must reject ${termStatus} parent`);
        assert.equal(postReassign.json.code, 'TASK_TERMINAL_IMMUTABLE');

        const postCancel = await request(`/api/tasks/${tid}/assignments/${asgId}/cancel`, {
          method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', reason: 'Attempt cancel terminal' }
        });
        assert.equal(postCancel.status, 409, `POST cancel must reject ${termStatus} parent`);
        assert.equal(postCancel.json.code, 'TASK_TERMINAL_IMMUTABLE');

        const delCancel = await request(`/api/tasks/${tid}/assignments/${asgId}?taskSource=tasks&reason=Attempt%20delete%20terminal`, {
          method: 'DELETE', token: tokens.candA
        });
        assert.equal(delCancel.status, 409, `DELETE cancel must reject ${termStatus} parent`);
        assert.equal(delCancel.json.code, 'TASK_TERMINAL_IMMUTABLE');

        assert.equal(state.tasks.find(t => Number(t.id) === Number(tid)).status, termStatus, `${termStatus} parent status unchanged`);
      }

      // Specifically verify rollup protection when Candidate closes an active slot on an already Completed scoped task
      const scopedTermId = 'stask-term-rollup';
      state.scoped_tasks.push({
        id: scopedTermId, assignment_id: 'cma-w1', manager_id: 'cm-ward1', candidate_id: 'usr-cand-101',
        campaign_id: 'camp-usr-cand-101', title: 'Completed Parent Rollup Check', status: 'Completed', progress_pct: 100
      });
      state.task_assignments.push({
        id: 'asg-term-rollup-1', task_source: 'scoped_tasks', task_id: scopedTermId, candidate_id: 'usr-cand-101',
        volunteer_id: 'vol-a-801', volunteer_name: 'Volunteer A1', status: 'Assigned', assigned_at: new Date().toISOString()
      });
      const { recomputeParentTaskRollup } = await import('../src/server/taskAssignmentService.js');
      const rollupSummary = await recomputeParentTaskRollup(mockPool, 'scoped_tasks', scopedTermId, 'Completed');
      assert.equal(state.scoped_tasks.find(t => t.id === scopedTermId).status, 'Completed', 'recomputeParentTaskRollup must NEVER downgrade terminal parent');
      assert.equal(rollupSummary.derivedTaskStatus, 'Completed');
    });

    await test('B4-23. Mandatory reason validation rejects empty/whitespace reason on reassign & cancel (400 REASON_REQUIRED) and UI removes default fallback', async () => {
      for (const badReason of ['', '   ', undefined]) {
        const reRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA3AsgId}/reassign`, {
          method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-801', ...(badReason !== undefined ? { reason: badReason } : {}) }
        });
        assert.equal(reRes.status, 400);
        assert.equal(reRes.json.code, 'REASON_REQUIRED');

        const canRes = await request(`/api/tasks/${createdMultiTaskId}/assignments/${volA3AsgId}/cancel`, {
          method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', ...(badReason !== undefined ? { reason: badReason } : {}) }
        });
        assert.equal(canRes.status, 400);
        assert.equal(canRes.json.code, 'REASON_REQUIRED');
      }

      const mgrUi = fs.readFileSync(path.resolve(process.cwd(), 'src/components/tasks/TaskMultiAssignmentManager.jsx'), 'utf8');
      assert.equal(mgrUi.includes('Removed from task roster'), false, 'Fallback default removal string removed from UI');
      assert.ok(mgrUi.includes('!cancelReason.trim()'), 'UI enforces non-empty cancelReason');
    });

    await test('B4-24. Atomic POST /api/candidate/tasks rolls back orphaned scoped_tasks on assignment failure and never overwrites identical titles', async () => {
      const beforeScoped = state.scoped_tasks.length;
      state.failNextAssignmentInsert = true;
      const failCreate = await request('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.candA,
        body: {
          title: 'Rollback Atomic Check',
          description: 'Must roll back cleanly',
          dueDate: '2026-12-31',
          volunteerIds: ['vol-a-801']
        }
      });
      assert.equal(failCreate.status, 500);
      assert.equal(state.scoped_tasks.length, beforeScoped, 'No orphaned scoped_tasks row created after assignment failure');

      // Repeated creation with identical title under same candidate + manager produces two distinct rows
      const firstCreate = await request('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.cmWard1,
        body: {
          title: 'Repeated Identical Booth Directive',
          description: 'Batch 1 morning',
          operationalScope: 'Ward 1',
          dueDate: '2026-12-30',
          volunteerIds: ['vol-a-801']
        }
      });
      assert.equal(firstCreate.status, 201);

      const secondCreate = await request('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.cmWard1,
        body: {
          title: 'Repeated Identical Booth Directive',
          description: 'Batch 2 afternoon',
          operationalScope: 'Ward 1',
          dueDate: '2026-12-31',
          volunteerIds: ['vol-a-802']
        }
      });
      assert.equal(secondCreate.status, 201);
      assert.notEqual(firstCreate.json.id, secondCreate.json.id, 'Duplicate title must receive distinct task ID and never overwrite first row');
      const dupTitleRows = state.scoped_tasks.filter(t => t.title === 'Repeated Identical Booth Directive');
      assert.equal(dupTitleRows.length, 2);
    });

    await test('B4-25. Mocked concurrent assign/reassign/cancel and PostgreSQL 23505 handling produce deterministic outcomes with zero 500s or duplicate active rows', async () => {
      const raceTaskRes = await request('/api/tasks', {
        method: 'POST',
        token: tokens.candA,
        body: { actionType: 'door_to_door', title: 'Concurrency Guard Task', ward: 'Ward 1', targetMetric: 50, volunteerIds: ['vol-a-801'] }
      });
      assert.equal(raceTaskRes.status, 201);
      const raceTaskId = raceTaskRes.json.data.dbId;
      const raceAsg1 = raceTaskRes.json.data.assignments[0].id;

      // Enable async mock barrier yield to interleave concurrent Promises
      state.asyncBarrierYield = true;
      try {
        // 1. Concurrent duplicate assign of vol-a-802
        const [aRes1, aRes2] = await Promise.all([
          request(`/api/tasks/${raceTaskId}/assignments`, { method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', volunteerIds: ['vol-a-802'] } }),
          request(`/api/tasks/${raceTaskId}/assignments`, { method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', volunteerIds: ['vol-a-802'] } })
        ]);
        assert.ok(aRes1.status === 201 && aRes2.status === 201, 'Both concurrent assign calls return 201 (one creates, duplicate skips cleanly)');
        const activeA2 = state.task_assignments.filter(a => a.task_source === 'tasks' && String(a.task_id) === String(raceTaskId) && a.volunteer_id === 'vol-a-802' && a.status !== 'Reassigned' && a.status !== 'Cancelled');
        assert.equal(activeA2.length, 1, 'Zero duplicate active rows for vol-a-802');

        // 2. Concurrent double-reassign on raceAsg1
        const [rRes1, rRes2] = await Promise.all([
          request(`/api/tasks/${raceTaskId}/assignments/${raceAsg1}/reassign`, { method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-803', reason: 'Race 1' } }),
          request(`/api/tasks/${raceTaskId}/assignments/${raceAsg1}/reassign`, { method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-804', reason: 'Race 2' } })
        ]);
        const rStatuses = [rRes1.status, rRes2.status].sort((x, y) => x - y);
        assert.deepEqual(rStatuses, [200, 409], 'One concurrent reassignment succeeds (200) and second gets deterministic 409 conflict');
      } finally {
        state.asyncBarrierYield = false;
      }

      // 3. Explicit 23505 race condition simulation on reassignTaskVolunteer
      const activeA2Id = state.task_assignments.find(a => a.task_source === 'tasks' && String(a.task_id) === String(raceTaskId) && a.volunteer_id === 'vol-a-802' && a.status !== 'Reassigned' && a.status !== 'Cancelled').id;
      state.forceNextAssignment23505 = true;
      const err23505 = await request(`/api/tasks/${raceTaskId}/assignments/${activeA2Id}/reassign`, {
        method: 'POST', token: tokens.candA, body: { taskSource: 'tasks', newVolunteerId: 'vol-a-804', reason: 'Simulate 23505 race' }
      });
      assert.equal(err23505.status, 409);
      assert.equal(err23505.json.code, 'DUPLICATE_ACTIVE_ASSIGNMENT');
    });

    await test('B4-26. Harmonized admin & party_admin authorization across assignment, evidence, core tasks, and governance routes (candidate-bounded, no global bypass)', async () => {
      // Unscoped admin (missing candidateId/assignedCandidateId) MUST be blocked everywhere
      const unscopedEligible = await request('/api/volunteers/eligible-for-task', { token: tokens.adminNoCand });
      assert.equal(unscopedEligible.status, 403);
      assert.equal(unscopedEligible.json.code, 'FORBIDDEN_CANDIDATE_CONTEXT');

      const unscopedScopedGet = await request('/api/candidate/tasks', { token: tokens.adminNoCand });
      assert.equal(unscopedScopedGet.status, 403);
      assert.equal(unscopedScopedGet.json.code, 'FORBIDDEN_CANDIDATE_CONTEXT');

      const unscopedStats = await request('/api/candidate/tasks/stats', { token: tokens.adminNoCand });
      assert.equal(unscopedStats.status, 403);
      assert.equal(unscopedStats.json.code, 'FORBIDDEN_CANDIDATE_CONTEXT');

      const unscopedEv = await request(`/api/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: tokens.adminNoCand });
      assert.equal(unscopedEv.status, 403);

      // Foreign Candidate B admin blocked on Candidate A tasks across all routes
      const foreignGet = await request('/api/candidate/tasks?candidateId=usr-cand-101', { token: tokens.adminB });
      assert.equal(foreignGet.status, 403);

      const foreignPut = await request(`/api/tasks/${createdMultiTaskId}`, { method: 'PUT', token: tokens.adminB, body: { taskSource: 'tasks', priority: 'Low' } });
      assert.equal(foreignPut.status, 403);

      const foreignReview = await request(`/api/candidate/tasks/${createdScopedMultiId}/review`, {
        method: 'POST', token: tokens.adminB, body: { action: 'approve' }
      });
      assert.equal(foreignReview.status, 403);

      // Candidate A party_admin succeeds across all routes within Candidate A scope
      const pCreate = await request('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.partyAdminA,
        body: { title: 'Party Admin Scoped Task', dueDate: '2026-12-30', volunteerIds: ['vol-a-801'] }
      });
      assert.equal(pCreate.status, 201);
      const pTaskId = pCreate.json.id;

      const pList = await request('/api/candidate/tasks', { token: tokens.partyAdminA });
      assert.equal(pList.status, 200);
      assert.ok(pList.json.data.some(t => t.id === pTaskId));

      const pStats = await request('/api/candidate/tasks/stats', { token: tokens.partyAdminA });
      assert.equal(pStats.status, 200);

      // Submit then review via party_admin
      await request(`/api/candidate/tasks/${pTaskId}/submit`, {
        method: 'POST', token: tokens.partyAdminA, body: { submissionNotes: 'Ready for admin review' }
      });
      const pReview = await request(`/api/candidate/tasks/${pTaskId}/review`, {
        method: 'POST', token: tokens.partyAdminA, body: { action: 'approve', feedback: 'Approved by Party Admin A' }
      });
      assert.equal(pReview.status, 200);
      assert.equal(pReview.json.status, 'Completed');

      const pEv = await request(`/api/tasks/${createdMultiTaskId}/evidence?taskSource=tasks`, { token: tokens.partyAdminA });
      assert.equal(pEv.status, 200);

      const pCorePut = await request(`/api/tasks/${createdMultiTaskId}`, {
        method: 'PATCH', token: tokens.partyAdminA, body: { taskSource: 'tasks', priority: 'High' }
      });
      assert.equal(pCorePut.status, 200);
    });

    await test('B4-27. updateIndividualAssignmentStatus operator precedence logs STATUS_CHANGED for CM Correction Required and REVIEWED for Candidate/Admin review', async () => {
      const precTaskRes = await request('/api/tasks', {
        method: 'POST',
        token: tokens.candA,
        body: { actionType: 'door_to_door', title: 'Review Precedence Check', ward: 'Ward 1', targetMetric: 20, volunteerIds: ['vol-a-801', 'vol-a-802'] }
      });
      assert.equal(precTaskRes.status, 201);
      const tid = precTaskRes.json.data.dbId;
      const asg1 = precTaskRes.json.data.assignments.find(a => a.volunteerId === 'vol-a-801').id;
      const asg2 = precTaskRes.json.data.assignments.find(a => a.volunteerId === 'vol-a-802').id;

      // Advance both to Submitted for Review
      for (const [tok, aId] of [[tokens.volA1, asg1], [tokens.volA2, asg2]]) {
        await request(`/api/tasks/${tid}/assignments/${aId}/status`, { method: 'PATCH', token: tok, body: { taskSource: 'tasks', status: 'In Progress' } });
        await request(`/api/tasks/${tid}/assignments/${aId}/status`, { method: 'PATCH', token: tok, body: { taskSource: 'tasks', status: 'Submitted for Review' } });
      }

      // CM moves asg1 to Correction Required -> history action MUST be STATUS_CHANGED (not REVIEWED)
      const cmCorr = await request(`/api/tasks/${tid}/assignments/${asg1}/status`, {
        method: 'PATCH', token: tokens.cmWard1, body: { taskSource: 'tasks', status: 'Correction Required', notes: 'Need clearer photo' }
      });
      assert.equal(cmCorr.status, 200);
      const cmHist = state.task_assignment_history.filter(h => h.assignment_id === asg1 && h.new_status === 'Correction Required');
      assert.equal(cmHist.length, 1);
      assert.equal(cmHist[0].action, 'STATUS_CHANGED', 'CM Correction Required must log STATUS_CHANGED, not REVIEWED');

      // Candidate / Admin moves asg2 to Correction Required or Completed -> history action MUST be REVIEWED
      const adminCorr = await request(`/api/tasks/${tid}/assignments/${asg2}/status`, {
        method: 'PATCH', token: tokens.partyAdminA, body: { taskSource: 'tasks', status: 'Correction Required', notes: 'Admin review note' }
      });
      assert.equal(adminCorr.status, 200);
      const adminHist = state.task_assignment_history.filter(h => h.assignment_id === asg2 && h.new_status === 'Correction Required');
      assert.equal(adminHist.length, 1);
      assert.equal(adminHist[0].action, 'REVIEWED', 'Candidate/Admin Correction Required logs REVIEWED');
    });

  } finally {
    server.close();
  }

  console.log(`\nALL ${passed} BATCH 4 & BATCH 4.2 REGRESSION TESTS PASSED (${passed}/27).`);
}

runBatch4Suite().catch((err) => {
  console.error('\nBatch 4 Test Suite Failure:', err);
  process.exit(1);
});
