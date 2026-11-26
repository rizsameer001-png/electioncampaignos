// scripts/test-candidate-review-authority.mjs
// VOTERISE — Candidate Review & Approval Authority Test Suite (Prompt 3)
// Strictly isolated in-memory test harness: ZERO mutations to Live Neon PostgreSQL.

import 'dotenv/config';
import http from 'http';
import assert from 'assert/strict';
import express from 'express';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerTaskAssignmentRoutes } from '../src/server/taskAssignmentRoutes.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';
import { registerTaskEvidenceRoutes } from '../src/server/taskEvidenceRoutes.js';

const { Pool } = pg;

// ---------------------------------------------------------------------------
// 1. Read-Only Live Neon Sanity Check (SELECT only)
// ---------------------------------------------------------------------------
async function verifyLiveNeonUnmutated() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON READ-ONLY] Skipped (DATABASE_URL not set).');
    return;
  }
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  try {
    const res = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM task_review_history) AS rev_cnt,
        (SELECT COUNT(*)::int FROM task_submissions) AS sub_cnt,
        (SELECT COUNT(*)::int FROM tasks) AS tasks_cnt,
        (SELECT COUNT(*)::int FROM scoped_tasks) AS scoped_cnt;
    `);
    const counts = res.rows[0];
    console.log('  [LIVE NEON READ-ONLY] Baseline counts:', JSON.stringify(counts));
    assert.equal(counts.rev_cnt, 2, 'Authoritative 2 pre-existing review history rows in live DB');
    assert.equal(counts.sub_cnt, 3, 'Authoritative 3 pre-existing submissions in live DB');
    assert.equal(counts.tasks_cnt, 28, 'Authoritative 28 tasks in live Neon');
    assert.equal(counts.scoped_cnt, 44, 'Authoritative 44 scoped_tasks in live Neon');
  } finally {
    await pool.end();
  }
}

// ---------------------------------------------------------------------------
// 2. In-Memory Mock Database Engine
// ---------------------------------------------------------------------------
function createIsolatedMockDatabase() {
  const users = [
    {
      id: 13067,
      user_code: 'usr_cand_1794062171646_1704fb',
      email: 'aazuo007@gmail.com',
      name: 'Azzu Bedi',
      role: 'candidate',
      status: 'active',
      token_version: 1,
      assigned_candidate_id: 'cand_1794062171646_1704fb'
    },
    {
      id: 99001,
      user_code: 'usr_cand_other',
      email: 'other_cand@voterise.com',
      name: 'Vikram Singh',
      role: 'candidate',
      status: 'active',
      token_version: 1,
      assigned_candidate_id: 'cand_other_99001'
    },
    {
      id: 14001,
      user_code: 'usr_cm_14001',
      email: 'cm_shweta@voterise.com',
      name: 'Shweta Singh',
      role: 'campaign_manager',
      status: 'active',
      token_version: 1,
      assigned_candidate_id: 'cand_1794062171646_1704fb'
    },
    {
      id: 15001,
      user_code: 'usr_vol_15001',
      email: 'vol_ramesh@voterise.com',
      name: 'Ramesh Yadav',
      role: 'volunteer',
      status: 'active',
      token_version: 1,
      assigned_candidate_id: 'cand_1794062171646_1704fb'
    }
  ];

  const candidates = [
    {
      id: 'cand_1794062171646_1704fb',
      user_id: 'usr_cand_1794062171646_1704fb',
      name: 'Azzu Bedi',
      party_name: 'Bharatiya Janata Party',
      state_id: 16,
      district_id: 450,
      ac_id: 1196
    },
    {
      id: 'cand_other_99001',
      user_id: 'usr_cand_other',
      name: 'Vikram Singh',
      party_name: 'Independent',
      state_id: 16,
      district_id: 450,
      ac_id: 1196
    }
  ];

  const campaigns = [
    {
      id: 4,
      candidate_id: 'cand_1794062171646_1704fb',
      title: 'Azzu Bedi for Bathinda Urban 2026',
      status: 'active'
    },
    {
      id: 99,
      candidate_id: 'cand_other_99001',
      title: 'Vikram Singh Campaign',
      status: 'active'
    }
  ];

  const campaignManagerAssignments = [
    {
      id: 'cma-101',
      manager_id: 'usr_cm_14001',
      candidate_id: 'cand_1794062171646_1704fb',
      campaign_id: 4,
      is_active: true
    }
  ];

  const volunteers = [
    {
      id: 'vol-101',
      user_id: 'usr_vol_15001',
      full_name: 'Ramesh Yadav',
      email: 'vol_ramesh@voterise.com',
      candidate_id: 'cand_1794062171646_1704fb',
      status: 'active'
    }
  ];

  const scopedTeamMembers = [
    {
      id: 'stm-101',
      member_id: 'usr_cm_14001',
      name: 'Shweta Singh',
      email: 'cm_shweta@voterise.com',
      candidate_id: 'cand_1794062171646_1704fb',
      tier_level: 2,
      designation: 'Campaign Manager'
    }
  ];

  // In-memory tables for task governance
  let scopedTasks = [];
  let tasks = [];
  let taskAssignments = [];
  let taskAssignmentHistory = [];
  let taskSubmissions = [];
  let taskEvidence = [];
  let taskReviewHistory = [];
  let notifications = [];

  function matchesCandidate(taskCandId, testCandId) {
    if (!taskCandId || !testCandId) return false;
    const a = String(taskCandId).toLowerCase();
    const b = String(testCandId).toLowerCase();
    if (a === b) return true;
    const cleanA = a.replace(/^(usr[-_])?cand[-_]/, '');
    const cleanB = b.replace(/^(usr[-_])?cand[-_]/, '');
    return cleanA.length > 5 && cleanA === cleanB;
  }

  const mockDb = {
    scopedTasks,
    tasks,
    taskAssignments,
    taskAssignmentHistory,
    taskSubmissions,
    taskEvidence,
    taskReviewHistory,
    notifications,

    async query(sql, params = []) {
      const q = sql.trim();

      // DDL or schema initialization
      if (/ALTER TABLE|CREATE TABLE|CREATE INDEX|CREATE UNIQUE INDEX/i.test(q)) {
        return { rows: [], rowCount: 0 };
      }

      // SELECT users
      if (/FROM users/i.test(q)) {
        if (params.length > 0) {
          const idVal = String(params[0] ?? '').trim().toLowerCase();
          const emailVal = params[1] ? String(params[1]).trim().toLowerCase() : idVal;
          const match = users.filter(u =>
            String(u.id).toLowerCase() === idVal ||
            String(u.user_code || '').toLowerCase() === idVal ||
            String(u.email || '').toLowerCase() === emailVal ||
            String(u.email || '').toLowerCase() === idVal
          );
          return { rows: match, rowCount: match.length };
        }
        return { rows: users, rowCount: users.length };
      }

      // SELECT candidates
      if (/FROM candidates/i.test(q)) {
        if (params.length > 0) {
          const val = String(params[0] ?? '').trim().toLowerCase();
          const match = candidates.filter(c =>
            String(c.id).toLowerCase() === val ||
            String(c.user_id || '').toLowerCase() === val ||
            String(c.candidate_code || '').toLowerCase() === val
          );
          return { rows: match.map(c => ({ ...c, candidate_name: c.name })), rowCount: match.length };
        }
        return { rows: candidates.map(c => ({ ...c, candidate_name: c.name })), rowCount: candidates.length };
      }

      // SELECT campaigns
      if (/FROM campaigns/i.test(q)) {
        if (/id = \$1/i.test(q) || /id = \$2/i.test(q)) {
          const id = params.find(p => typeof p === 'number' || /^\d+$/.test(String(p)));
          const match = campaigns.filter(c => String(c.id) === String(id));
          return { rows: match, rowCount: match.length };
        }
        return { rows: campaigns, rowCount: campaigns.length };
      }

      // SELECT scoped_tasks
      if (/SELECT \* FROM scoped_tasks WHERE id = \$1/i.test(q)) {
        const id = String(params[0]);
        const match = scopedTasks.filter(t => String(t.id) === id);
        return { rows: match, rowCount: match.length };
      }
      if (/SELECT \* FROM scoped_tasks/i.test(q)) {
        let match = [...scopedTasks];
        if (/candidate_id = ANY\(\$1\)/i.test(q) || /candidate_id = \$1/i.test(q)) {
          const candVal = params[0];
          const arr = Array.isArray(candVal) ? candVal.map(x => String(x).toLowerCase()) : [String(candVal).toLowerCase()];
          match = match.filter(t => arr.some(c => matchesCandidate(t.candidate_id, c)));
        }
        return { rows: match, rowCount: match.length };
      }

      // SELECT campaign_manager_assignments
      if (/FROM campaign_manager_assignments/i.test(q)) {
        if (/manager_id = \$1/i.test(q)) {
          const mId = String(params[0]);
          const match = campaignManagerAssignments.filter(a => a.manager_id === mId && a.is_active);
          return { rows: match, rowCount: match.length };
        }
        if (/id = \$1/i.test(q)) {
          const id = String(params[0]);
          const match = campaignManagerAssignments.filter(a => a.id === id);
          return { rows: match, rowCount: match.length };
        }
        return { rows: campaignManagerAssignments, rowCount: campaignManagerAssignments.length };
      }

      // SELECT scoped_team_members
      if (/FROM scoped_team_members/i.test(q)) {
        return { rows: scopedTeamMembers, rowCount: scopedTeamMembers.length };
      }

      // SELECT volunteers
      if (/FROM volunteers/i.test(q)) {
        return { rows: volunteers, rowCount: volunteers.length };
      }

      // SELECT tasks
      if (/SELECT \* FROM tasks WHERE.*(?:id = \$1|task_code = \$1)/i.test(q)) {
        const id = String(params[0]);
        const match = tasks.filter(t => String(t.id) === id || String(t.task_code) === id);
        return { rows: match, rowCount: match.length };
      }
      if (/SELECT \* FROM tasks/i.test(q)) {
        let match = [...tasks];
        if (/candidate_id = ANY\(\$1\)/i.test(q) || /candidate_id = \$1/i.test(q)) {
          const candVal = params[0];
          const arr = Array.isArray(candVal) ? candVal.map(x => String(x).toLowerCase()) : [String(candVal).toLowerCase()];
          match = match.filter(t => arr.some(c => matchesCandidate(t.candidate_id, c)));
        }
        if (/parent_task_id = ANY\(\$1\)/i.test(q)) {
          const pIds = params[0] || [];
          match = match.filter(t => pIds.includes(String(t.parent_task_id)));
        }
        return { rows: match, rowCount: match.length };
      }

      // UPDATE scoped_tasks
      if (/UPDATE scoped_tasks/i.test(q)) {
        // handle review update: SET status = $1 ... WHERE id = $8 AND status = $9
        if (/WHERE id = \$8 AND status = \$9/i.test(q)) {
          const [newStatus, progressPct, reviewFeedback, reviewedBy, reviewedById, reviewedByRole, reviewDecision, id, expectedStatus] = params;
          const idx = scopedTasks.findIndex(t => String(t.id) === String(id) && t.status === expectedStatus);
          if (idx === -1) {
            return { rows: [], rowCount: 0 };
          }
          scopedTasks[idx] = {
            ...scopedTasks[idx],
            status: newStatus,
            progress_pct: progressPct,
            review_feedback: reviewFeedback,
            reviewed_by: reviewedBy,
            reviewed_by_id: reviewedById,
            reviewed_by_role: reviewedByRole,
            review_decision: reviewDecision,
            reviewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          return { rows: [scopedTasks[idx]], rowCount: 1 };
        }
        // handle submit update: SET status = 'Submitted for Review' ... WHERE id = $9
        if (/status = 'Submitted for Review'.*WHERE id = \$9/i.test(q)) {
          const [progressPct, completedDoors, submissionNotes, consolidatedReport, recComp, recById, attUrl, compEv, id] = params;
          const idx = scopedTasks.findIndex(t => String(t.id) === String(id));
          if (idx === -1) return { rows: [], rowCount: 0 };
          scopedTasks[idx] = {
            ...scopedTasks[idx],
            status: 'Submitted for Review',
            progress_pct: progressPct,
            completed_doors: completedDoors,
            submission_notes: submissionNotes,
            consolidated_report: consolidatedReport,
            recommended_completion: recComp,
            recommended_by_id: recById,
            recommended_at: new Date().toISOString(),
            attachment_url: attUrl,
            completion_evidence: compEv,
            updated_at: new Date().toISOString()
          };
          return { rows: [scopedTasks[idx]], rowCount: 1 };
        }
      }

      // UPDATE tasks
      if (/UPDATE tasks/i.test(q)) {
        // Review update: SET status = $1, review_notes = $2 ... WHERE id = $3 AND status = $4
        if (/WHERE id = \$3 AND status = \$4/i.test(q)) {
          const [newStatus, reviewNotes, id, expectedStatus] = params;
          const idx = tasks.findIndex(t => (String(t.id) === String(id) || String(t.task_code) === String(id)) && t.status === expectedStatus);
          if (idx === -1) return { rows: [], rowCount: 0 };
          tasks[idx] = {
            ...tasks[idx],
            status: newStatus,
            review_notes: reviewNotes,
            completed_metric: (newStatus === 'Completed' || newStatus === 'Approved') ? 100 : tasks[idx].completed_metric,
            updated_at: new Date().toISOString()
          };
          return { rows: [tasks[idx]], rowCount: 1 };
        }
        // General update
        if (/WHERE id = \$3/i.test(q)) {
          const [statusVal, notesVal, idVal] = params;
          const idx = tasks.findIndex(t => String(t.id) === String(idVal) || String(t.task_code) === String(idVal));
          if (idx !== -1) {
            tasks[idx].status = statusVal;
            if (notesVal) tasks[idx].review_notes = notesVal;
            return { rows: [tasks[idx]], rowCount: 1 };
          }
        }
        return { rows: [], rowCount: 0 };
      }

      // SELECT task_review_history
      if (/FROM task_review_history/i.test(q)) {
        if (/task_id = ANY\(\$1\)/i.test(q) || /task_id = \$1/i.test(q)) {
          const targetIds = Array.isArray(params[0]) ? params[0] : [params[0]];
          const match = taskReviewHistory.filter(r => targetIds.includes(String(r.task_id)) || targetIds.includes(String(r.parent_task_id)));
          return { rows: match, rowCount: match.length };
        }
        return { rows: taskReviewHistory, rowCount: taskReviewHistory.length };
      }

      // INSERT INTO task_review_history
      if (/INSERT INTO task_review_history/i.test(q)) {
        const [id, taskSource, taskId, parentTaskId, candId, revUserId, revName, revRole, decision, comments] = params;
        const entry = {
          id,
          task_source: taskSource,
          task_id: taskId,
          parent_task_id: parentTaskId,
          candidate_id: candId,
          reviewer_user_id: revUserId,
          reviewer_name: revName,
          reviewer_role: revRole,
          decision,
          comments,
          created_at: new Date().toISOString()
        };
        taskReviewHistory.push(entry);
        return { rows: [entry], rowCount: 1 };
      }

      // SELECT task_submissions
      if (/FROM task_submissions/i.test(q)) {
        return { rows: taskSubmissions, rowCount: taskSubmissions.length };
      }

      // UPDATE task_submissions
      if (/UPDATE task_submissions/i.test(q)) {
        if (taskSubmissions.length > 0) {
          const last = taskSubmissions[taskSubmissions.length - 1];
          last.review_decision = params[0];
          last.reviewed_by_id = params[1];
          last.reviewed_by_role = params[2];
          last.review_comments = params[3];
          last.reviewed_at = new Date().toISOString();
        }
        return { rows: [], rowCount: 1 };
      }

      // SELECT task_evidence
      if (/FROM task_evidence/i.test(q)) {
        return { rows: taskEvidence, rowCount: taskEvidence.length };
      }

      // SELECT task_assignments
      if (/FROM task_assignments/i.test(q)) {
        return { rows: taskAssignments, rowCount: taskAssignments.length };
      }

      // UPDATE task_assignments
      if (/UPDATE task_assignments/i.test(q)) {
        const [statusVal, sourceVal, taskIds] = params;
        const ids = Array.isArray(taskIds) ? taskIds : [taskIds];
        const updated = [];
        for (const asg of taskAssignments) {
          if (asg.task_source === sourceVal && ids.includes(String(asg.task_id))) {
            asg.status = statusVal;
            asg.updated_at = new Date().toISOString();
            updated.push(asg);
          }
        }
        return { rows: updated, rowCount: updated.length };
      }

      // INSERT INTO task_assignment_history
      if (/INSERT INTO task_assignment_history/i.test(q)) {
        taskAssignmentHistory.push({ id: params[0], action: 'REVIEWED' });
        return { rows: [], rowCount: 1 };
      }

      // INSERT INTO notifications
      if (/INSERT INTO notifications/i.test(q)) {
        notifications.push({ id: params[0], title: params[5], recipient_user_id: params[1] });
        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    }
  };

  return mockDb;
}

// ---------------------------------------------------------------------------
// 3. Main Test Suite Execution
// ---------------------------------------------------------------------------
async function runCandidateReviewAuthoritySuite() {
  console.log('=== VOTERISE Candidate Review & Approval Authority Test Suite ===');
  await verifyLiveNeonUnmutated();

  const mockDb = createIsolatedMockDatabase();

  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockDb));

  // Mount routes with mockDb
  registerCampaignGovernanceRoutes(app, mockDb);
  registerTaskAssignmentRoutes(app, mockDb);
  registerVolunteerDashboardRoutes(app, { getDbPool: () => mockDb });
  registerTaskEvidenceRoutes(app, mockDb);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  // Generate real, authenticated JWT tokens for all roles
  const azzuToken = signToken({
    id: 13067,
    dbId: 13067,
    userId: 'usr_cand_1794062171646_1704fb',
    userCode: 'usr_cand_1794062171646_1704fb',
    email: 'aazuo007@gmail.com',
    name: 'Azzu Bedi',
    role: 'candidate',
    candidateId: 'cand_1794062171646_1704fb',
    tokenVersion: 1
  });

  const otherCandToken = signToken({
    id: 99001,
    dbId: 99001,
    userId: 'usr_cand_other',
    userCode: 'usr_cand_other',
    email: 'other_cand@voterise.com',
    name: 'Vikram Singh',
    role: 'candidate',
    candidateId: 'cand_other_99001',
    tokenVersion: 1
  });

  const cmToken = signToken({
    id: 14001,
    dbId: 14001,
    userId: 'usr_cm_14001',
    userCode: 'usr_cm_14001',
    email: 'cm_shweta@voterise.com',
    name: 'Shweta Singh',
    role: 'campaign_manager',
    candidateId: 'cand_1794062171646_1704fb',
    tokenVersion: 1
  });

  const volToken = signToken({
    id: 15001,
    dbId: 15001,
    userId: 'usr_vol_15001',
    userCode: 'usr_vol_15001',
    email: 'vol_ramesh@voterise.com',
    name: 'Ramesh Yadav',
    role: 'volunteer',
    candidateId: 'cand_1794062171646_1704fb',
    tokenVersion: 1
  });

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------------------
    // Scenario 1: Setup Route A Parent Mandate & Manager Submission
    // -------------------------------------------------------------------------
    mockDb.scopedTasks.push({
      id: 'mandate-101',
      title: 'Voter Slip Verification Drive',
      candidate_id: 'cand_1794062171646_1704fb',
      campaign_id: 4,
      manager_id: 'usr_cm_14001',
      assigned_to: 'Shweta Singh',
      assigned_role: 'Campaign Manager',
      status: 'Submitted for Review',
      task_route: 'manager_mandate',
      progress_pct: 100,
      submission_notes: 'Manager consolidated 500 verified slips across Ward 12.',
      consolidated_report: 'All 8 booths covered. Verified photo evidence attached.'
    });

    mockDb.taskSubmissions.push({
      id: 'sub-101',
      task_source: 'scoped_tasks',
      task_id: 'mandate-101',
      submitted_by_user_id: 14001,
      completion_notes: 'Verified photo evidence attached.',
      status_transitioned_to: 'Submitted for Review'
    });

    // 1. Candidate can review an owned campaign submission (Route A)
    await test('1. Candidate can review an owned campaign parent mandate (Route A approve)', async () => {
      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-101/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'approve', feedback: 'Excellent work by Shweta and team.' })
      });
      const data = await res.json();
      assert.equal(res.status, 200, `Expected 200 OK, got ${res.status}`);
      assert.equal(data.success, true);
      assert.equal(data.status, 'Completed');
      assert.equal(data.reviewDecision, 'approve_complete');
      assert.equal(data.reviewedById, 'usr_cand_1794062171646_1704fb');
      assert.equal(mockDb.scopedTasks[0].status, 'Completed');
      assert.ok(mockDb.taskReviewHistory.some(r => r.task_id === 'mandate-101' && r.decision === 'approve_complete'));
    });

    // 2. Candidate cannot review another candidate's submission (Multi-tenant boundary)
    await test("2. Candidate cannot review another candidate's submission (403 forbidden)", async () => {
      mockDb.scopedTasks.push({
        id: 'mandate-other-202',
        title: 'Vikram Street Corner Meeting',
        candidate_id: 'cand_other_99001',
        campaign_id: 99,
        manager_id: 'usr_cm_other',
        status: 'Submitted for Review',
        task_route: 'manager_mandate'
      });

      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-other-202/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'approve' })
      });
      const data = await res.json();
      assert.equal(res.status, 403, `Expected 403 Forbidden, got ${res.status}`);
      assert.equal(data.code, 'FORBIDDEN_CANDIDATE_ACCESS');
    });

    // 3. Campaign Manager cannot invoke candidate final approval API
    await test('3. Campaign Manager cannot invoke candidate final review API (403 forbidden)', async () => {
      mockDb.scopedTasks.push({
        id: 'mandate-cm-test-303',
        title: 'CM Self Approval Attempt',
        candidate_id: 'cand_1794062171646_1704fb',
        campaign_id: 4,
        manager_id: 'usr_cm_14001',
        status: 'Submitted for Review',
        task_route: 'manager_mandate'
      });

      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-cm-test-303/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${cmToken}`
        },
        body: JSON.stringify({ action: 'approve' })
      });
      const data = await res.json();
      assert.equal(res.status, 403, `Expected 403 Forbidden, got ${res.status}`);
      assert.equal(data.code, 'FORBIDDEN_CANDIDATE_REVIEW');
    });

    // 4. Volunteer cannot approve their own work
    await test('4. Volunteer cannot invoke review API or self-approve (403 forbidden)', async () => {
      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-cm-test-303/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${volToken}`
        },
        body: JSON.stringify({ action: 'approve' })
      });
      const data = await res.json();
      assert.equal(res.status, 403);
      assert.equal(data.code, 'FORBIDDEN_CANDIDATE_REVIEW');
    });

    // 5. Route B: Direct candidate-to-volunteer review works directly without a manager intermediary
    await test('5. Route B direct candidate-to-volunteer task review works directly without manager', async () => {
      mockDb.tasks.push({
        id: 7701,
        task_code: 'tsk-direct-7701',
        candidate_id: 'cand_1794062171646_1704fb',
        campaign_id_str: '4',
        title: 'Direct Canvass by Volunteer Ramesh',
        assigned_to: 'Ramesh Yadav',
        task_route: 'direct_volunteer',
        status: 'Submitted for Review',
        completed_metric: 45
      });
      mockDb.taskAssignments.push({
        id: 'asg-7701',
        task_source: 'tasks',
        task_id: 'tsk-direct-7701',
        volunteer_id: 'usr_vol_15001',
        volunteer_name: 'Ramesh Yadav',
        status: 'Submitted for Review'
      });

      const res = await fetch(`${baseUrl}/api/candidate/tasks/tsk-direct-7701/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({
          action: 'approve',
          feedback: 'Direct field review approved. Great job Ramesh.'
        })
      });
      const data = await res.json();
      assert.equal(res.status, 200, `Expected 200 OK, got ${res.status}`);
      assert.equal(data.status, 'Completed');
      assert.equal(data.reviewDecision, 'approve_complete');
      assert.equal(mockDb.tasks.find(t => t.id === 7701).status, 'Completed');
      assert.equal(mockDb.taskAssignments.find(a => a.id === 'asg-7701').status, 'Completed');
      assert.ok(mockDb.taskReviewHistory.some(r => r.task_id === 'tsk-direct-7701' && r.task_source === 'tasks'));
    });

    // 6. Correction request and resubmission preserve audit history
    await test('6. Correction request requires remarks and records audit trail', async () => {
      mockDb.scopedTasks.push({
        id: 'mandate-revise-505',
        title: 'Youth Club Outreach',
        candidate_id: 'cand_1794062171646_1704fb',
        campaign_id: 4,
        manager_id: 'usr_cm_14001',
        status: 'Submitted for Review',
        task_route: 'manager_mandate'
      });

      // Attempt revision with empty remarks (must fail with 400)
      const failRes = await fetch(`${baseUrl}/api/candidate/tasks/mandate-revise-505/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'request_revision', feedback: '' })
      });
      assert.equal(failRes.status, 400, 'Empty correction note must fail with 400');

      // Valid revision
      const okRes = await fetch(`${baseUrl}/api/candidate/tasks/mandate-revise-505/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({
          action: 'request_revision',
          feedback: 'Please verify voter IDs for attendees in Booth 4.'
        })
      });
      const data = await okRes.json();
      assert.equal(okRes.status, 200);
      assert.equal(data.status, 'Correction Required');
      assert.equal(data.reviewDecision, 'request_revision');
      assert.ok(mockDb.taskReviewHistory.some(r => r.task_id === 'mandate-revise-505' && r.decision === 'request_revision'));
    });

    // 7. Repeated review requests on finalized tasks do not duplicate or corrupt decisions
    await test('7. Repeated review on already finalized task returns 409 conflict', async () => {
      // mandate-101 was already Completed in Test 1
      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-101/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'reject' })
      });
      const data = await res.json();
      assert.equal(res.status, 409, `Expected 409 Conflict for finalized task, got ${res.status}`);
      assert.equal(data.code, 'TASK_ALREADY_FINALIZED');
    });

    // 8. GET /api/candidate/tasks returns unified Route A and Route B records with review history
    await test('8. GET /api/candidate/tasks queries both Route A and Route B with reviewHistory', async () => {
      const res = await fetch(`${baseUrl}/api/candidate/tasks`, {
        headers: { 'Authorization': `Bearer ${azzuToken}` }
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.ok(data.data.some(t => t.id === 'mandate-101' && t.status === 'Completed'), 'Includes Route A parent mandate');
      assert.ok(data.data.some(t => t.id === 'tsk-direct-7701' && t.status === 'Completed'), 'Includes Route B direct volunteer task');
      assert.ok(data.data.every(t => Array.isArray(t.reviewHistory)), 'All tasks contain reviewHistory array');
    });

    // 9. GET /api/candidate/tasks/:id/review-history returns review records for candidate
    await test('9. GET /api/candidate/tasks/:id/review-history returns audit trail', async () => {
      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-101/review-history`, {
        headers: { 'Authorization': `Bearer ${azzuToken}` }
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.ok(data.data.length > 0);
      assert.equal(data.data[0].decision, 'approve_complete');
      assert.equal(data.data[0].reviewerName, 'Azzu Bedi');
    });

    // 10. Existing approved records remain protected (terminal statuses immutable)
    await test('10. Candidate rejection produces terminal status Rejected and protects record', async () => {
      mockDb.scopedTasks.push({
        id: 'mandate-reject-808',
        title: 'Unverified Billboard Placement',
        candidate_id: 'cand_1794062171646_1704fb',
        campaign_id: 4,
        status: 'Submitted for Review',
        task_route: 'manager_mandate'
      });

      const res = await fetch(`${baseUrl}/api/candidate/tasks/mandate-reject-808/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'reject', feedback: 'Location lacks municipal permit.' })
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.status, 'Rejected');
      assert.equal(data.reviewDecision, 'reject');

      // Next review attempt must be rejected as already finalized
      const replayRes = await fetch(`${baseUrl}/api/candidate/tasks/mandate-reject-808/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${azzuToken}`
        },
        body: JSON.stringify({ action: 'approve' })
      });
      assert.equal(replayRes.status, 409);
    });

  } finally {
    server.close();
  }

  console.log(`\nCANDIDATE REVIEW AUTHORITY SUITE RESULT: ${passed} passed, ${failed} failed.`);
  assert.equal(failed, 0, 'All candidate review authority tests must pass');
}

runCandidateReviewAuthoritySuite().catch(err => {
  console.error('Candidate Review Authority Test Suite Failure:', err);
  process.exit(1);
});
