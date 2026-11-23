// scripts/test-batch6-surveys-alerts.mjs
// VOTERISE Batch 6: Surveys, Polling Analytics, Real-Time Critical Alerts & SSE Ticket Suite
// Part 1: Read-Only Live Neon PostgreSQL Schema, Legacy Integrity & Alert SQL Validation
// Part 2: Isolated HTTP + Express + Real JWT Auth + RealtimeHub + PostgreSQL Mock Suite

import 'dotenv/config';
import express from 'express';
import http from 'http';
import assert from 'assert/strict';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware, requireAuth } from '../src/server/authMiddleware.js';
import { registerCampaignSurveysAlertsRoutes } from '../src/server/campaignSurveysAlertsRoutes.js';
import { realtimeHub, EVENT_TYPES } from '../src/server/realtimeHub.js';

const { Pool } = pg;

let passed = 0;
let total = 0;
function pass(name) {
  passed += 1;
  total += 1;
  console.log(`✓ PASS [B6-${String(total).padStart(2, '0')}]: ${name}`);
}

async function verifyLiveNeonBatch6ReadOnly() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON] Skipped (DATABASE_URL not set).');
    return;
  }
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  try {
    const tablesRes = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN (
          'surveys', 'survey_questions', 'survey_responses',
          'survey_question_answers', 'survey_history',
          'campaign_alerts', 'campaign_alert_history'
        );
    `);
    const tSet = new Set(tablesRes.rows.map((r) => r.table_name));
    for (const t of ['surveys', 'survey_questions', 'survey_responses', 'survey_question_answers', 'survey_history', 'campaign_alerts', 'campaign_alert_history']) {
      assert.ok(tSet.has(t), `Live Neon must contain table ${t}`);
    }

    const idxRes = await pool.query(`
      SELECT indexname FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN ('uq_survey_resp_dedup', 'uq_campaign_alerts_active_key');
    `);
    assert.equal(idxRes.rows.length, 2, 'Live Neon must contain Batch 6 partial unique indexes');

    const baseRes = await pool.query(`
      SELECT
        (SELECT candidate_id FROM surveys WHERE id = 'srv-2026-01') AS legacy_srv_cand,
        (SELECT COUNT(*)::int FROM survey_responses) AS sr_count,
        (SELECT COUNT(*)::int FROM campaign_alerts) AS ca_count,
        (SELECT COUNT(*)::int FROM campaign_alert_history) AS cah_count;
    `);
    const b = baseRes.rows[0];
    assert.equal(b.legacy_srv_cand, null, 'Legacy srv-2026-01 remains unowned (NULL)');
    assert.ok(b.sr_count >= 5, 'Legacy survey_responses intact');
    assert.ok(b.ca_count >= 10, 'Existing campaign_alerts intact');

    // Execute all 5 corrected alert-source SELECT queries read-only against live Neon
    const candA = 'usr-cand-1789852392965';
    const campId = 4;
    await pool.query(`SELECT id, name, program_date, program_time, location, status, updated_at FROM campaign_programs WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2) AND status IN ('Scheduled', 'In Progress');`, [[candA], campId]);
    await pool.query(`SELECT id, description, category_name AS category, amount, expense_date, updated_at FROM expenses WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2) AND approval_status = 'Submitted' ORDER BY created_at DESC;`, [[candA], campId]);
    await pool.query(`SELECT b.id, b.title, b.total_budget, COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE (e.campaign_id = b.campaign_id OR e.candidate_id = b.candidate_id) AND e.approval_status = 'Approved'), 0) AS approved_spent FROM campaign_budgets b WHERE b.campaign_id = $1 AND b.total_budget > 0 LIMIT 1;`, [campId]);
    await pool.query(`SELECT id, title, priority, status, deadline, due_date, updated_at FROM tasks WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2) AND LOWER(COALESCE(status, 'pending')) NOT IN ('completed', 'approved', 'done', 'cancelled') AND (is_overdue = true OR (deadline IS NOT NULL AND deadline < CURRENT_TIMESTAMP));`, [[candA], campId]);
    await pool.query(`SELECT id, title, category, severity, status, ward AS ward_name, updated_at FROM ward_grievances WHERE candidate_id = ANY($1::text[]) AND LOWER(COALESCE(status, 'open')) NOT IN ('resolved', 'closed') AND LOWER(COALESCE(severity, '')) IN ('critical', 'high');`, [[candA]]);

    console.log('  [LIVE NEON] Batch 6 read-only schema, baseline & 5 alert-source queries verified:', JSON.stringify(b));
    pass('Live Neon Batch 6 schema, indexes, legacy rows & all 5 alert-source SQL queries validated (read-only)');
  } finally {
    await pool.end();
  }
}

function createBatch6MockState() {
  const candA = 'usr-cand-1789852392965';
  const candB = 'usr-cand-1789853241511';
  return {
    nextAnswerId: 100,
    nextSurveyHistId: 200,
    nextAlertId: 300,
    nextAlertHistId: 400,
    nextAuditId: 500,
    users: [
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 1 },
      { id: 10, user_code: 'admin-a', email: 'admina@voterise.in', role: 'admin', name: 'Admin A', assigned_candidate_id: candA, status: 'active', token_version: 1 },
      { id: 11, user_code: 'admin-0', email: 'admin0@voterise.in', role: 'admin', name: 'Admin Unscoped', assigned_candidate_id: null, status: 'active', token_version: 1 },
      { id: 563, user_code: candA, email: '563@voterise.in', role: 'candidate', name: 'Candidate A', status: 'active', token_version: 1 },
      { id: 540, user_code: candB, email: '540@voterise.in', role: 'candidate', name: 'Candidate B', status: 'active', token_version: 1 },
      { id: 601, user_code: 'cm-a', email: 'cma@voterise.in', role: 'campaign_manager', name: 'CM A', assigned_candidate_id: candA, status: 'active', token_version: 1 },
      { id: 801, user_code: 'vol-a', email: 'vola@voterise.in', role: 'volunteer', name: 'Vol A', assigned_candidate_id: candA, status: 'active', token_version: 1 },
      { id: 802, user_code: 'vol-a2', email: 'vola2@voterise.in', role: 'volunteer', name: 'Vol A2', assigned_candidate_id: candA, status: 'active', token_version: 1 }
    ],
    candidates: [
      { id: candA, user_id: '563', candidate_code: 'CAND-LKO-101', candidate_name: 'Candidate A', campaign_id: '4' },
      { id: candB, user_id: '540', candidate_code: 'CAND-AGR-087', candidate_name: 'Candidate B', campaign_id: '5' }
    ],
    campaigns: [
      { id: 4, campaign_code: 'camp-lko-174', candidate_id: candA, title: 'Lucknow Central Campaign', campaign_status: 'active' },
      { id: 5, campaign_code: 'camp-agr-087', candidate_id: candB, title: 'Agra South Campaign', campaign_status: 'active' }
    ],
    campaign_manager_assignments: [
      { manager_id: 'cm-a', candidate_id: candA, status: 'active' }
    ],
    campaign_managers: [
      { id: 'cm-a', email: 'cma@voterise.in' }
    ],
    scoped_team_members: [],
    surveys: [
      { id: 'srv-2026-01', candidate_id: null, campaign_id: null, title: 'Legacy Unowned Survey', status: 'Published', is_anonymous: true, allow_multiple_submissions: false, version: 1, responses_count: 5, questions: [] }
    ],
    survey_questions: [],
    survey_responses: [],
    survey_question_answers: [],
    survey_history: [],
    campaign_alerts: [],
    campaign_alert_history: [],
    // Operational entity sources for alert generator tests
    campaign_programs: [
      { id: 701, candidate_id: candA, campaign_id: 4, name: 'Past Rally Program', program_date: '2026-10-01', program_time: '10:00', location: 'Ward 2', status: 'Scheduled', updated_at: '2026-10-01T10:00:00Z' }
    ],
    expenses: [
      { id: 'exp-sub-1', candidate_id: candA, campaign_id: 4, category_name: 'Field Operations', description: 'Pending tent invoice', amount: '65000.00', approval_status: 'Submitted', expense_date: '2026-11-18', updated_at: '2026-11-18T10:00:00Z' },
      { id: 'exp-app-1', candidate_id: candA, campaign_id: 4, category_name: 'Field Operations', description: 'Approved outreach', amount: '90000.00', approval_status: 'Approved', expense_date: '2026-11-15', updated_at: '2026-11-15T10:00:00Z' }
    ],
    campaign_budgets: [
      { id: 1, candidate_id: candA, campaign_id: 4, title: 'Cap Test Budget', total_budget: '100000.00' }
    ],
    tasks: [
      { id: 901, candidate_id: candA, campaign_id: 4, title: 'Verify Booth 14 Kits', priority: 'Critical', status: 'Pending', is_overdue: true, deadline: '2026-11-01T10:00:00Z', updated_at: '2026-11-01T10:00:00Z' }
    ],
    ward_grievances: [
      { id: 801, candidate_id: candA, title: 'Ward 5 Water Disruption', category: 'Infrastructure', severity: 'Critical', status: 'Open', ward: 'Ward 5', updated_at: '2026-11-19T10:00:00Z' }
    ],
    audit_logs: []
  };
}

function createBatch6MockPool(state) {
  function cloneState(s) {
    return JSON.parse(JSON.stringify(s));
  }

  async function execQuery(sql, params = []) {
    const s = sql.replace(/\s+/g, ' ').trim();
    const low = s.toLowerCase();

    if (/^(begin|commit|rollback)$/i.test(low)) return { rows: [], rowCount: 0 };
    if (low.includes('create table') || low.includes('alter table') || low.includes('create index') || low.includes('create unique index')) {
      return { rows: [], rowCount: 0 };
    }

    if (low.includes('from users where')) {
      const targetId = String(params[0] || '');
      const email = String(params[1] || '').toLowerCase();
      const hit = state.users.find((u) => String(u.id) === targetId || u.user_code === targetId || (email && u.email.toLowerCase() === email));
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from users where lower(email)')) {
      const hit = state.users.find((u) => u.email.toLowerCase() === String(params[0] || '').toLowerCase());
      return { rows: hit ? [{ id: hit.id }] : [] };
    }
    if (low.includes('from candidates where')) {
      const rawArr = Array.isArray(params[0]) ? params[0] : params.filter((v) => v != null && !Array.isArray(v));
      const arr = rawArr.map(String);
      const hit = state.candidates.find((c) => arr.includes(String(c.id)) || arr.includes(String(c.user_id)) || arr.includes(String(c.candidate_code)));
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from campaigns where')) {
      if (low.includes('candidate_id = any($1')) {
        const arr = (params[0] || []).map(String);
        return { rows: state.campaigns.filter((c) => arr.includes(String(c.candidate_id))).map((c) => ({ ...c })) };
      }
      const p0 = String(params[0] || '');
      const hit = state.campaigns.find((c) => String(c.id) === p0 || c.campaign_code === p0);
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from campaign_manager_assignments cma')) {
      const cands = (params[0] || []).map(String);
      const mgrIds = (params[1] || []).map(String);
      const email = String(params[2] || '').toLowerCase();
      const ok = state.campaign_manager_assignments.some(
        (cma) => cands.includes(String(cma.candidate_id)) && (mgrIds.includes(cma.manager_id) || state.campaign_managers.some((cm) => cm.id === cma.manager_id && cm.email.toLowerCase() === email))
      );
      return { rows: ok ? [{ ok: 1 }] : [] };
    }
    if (low.includes('from scoped_team_members')) return { rows: [] };

    // Operational alert source queries
    if (low.includes('from campaign_programs')) {
      const ownerList = (params[0] || []).map(String);
      const campId = Number(params[1]);
      return {
        rows: state.campaign_programs
          .filter((p) => (ownerList.includes(String(p.candidate_id)) || Number(p.campaign_id) === campId) && ['Scheduled', 'In Progress'].includes(p.status))
          .map((p) => ({ ...p }))
      };
    }
    if (low.includes('from expenses') && low.includes("approval_status = 'submitted'")) {
      const ownerList = (params[0] || []).map(String);
      const campId = Number(params[1]);
      return {
        rows: state.expenses
          .filter((e) => (ownerList.includes(String(e.candidate_id)) || Number(e.campaign_id) === campId) && e.approval_status === 'Submitted')
          .map((e) => ({ id: e.id, description: e.description, category: e.category_name, amount: e.amount, expense_date: e.expense_date, updated_at: e.updated_at }))
      };
    }
    if (low.includes('from campaign_budgets b')) {
      const campId = Number(params[0]);
      const b = state.campaign_budgets.find((x) => Number(x.campaign_id) === campId && Number(x.total_budget) > 0);
      if (!b) return { rows: [] };
      const spent = state.expenses
        .filter((e) => (Number(e.campaign_id) === Number(b.campaign_id) || e.candidate_id === b.candidate_id) && e.approval_status === 'Approved')
        .reduce((acc, e) => acc + Number(e.amount), 0);
      return { rows: [{ ...b, approved_spent: spent.toFixed(2) }] };
    }
    if (low.includes('from tasks where')) {
      const ownerList = (params[0] || []).map(String);
      const campId = Number(params[1]);
      return {
        rows: state.tasks
          .filter((t) => (ownerList.includes(String(t.candidate_id)) || Number(t.campaign_id) === campId) && t.is_overdue)
          .map((t) => ({ ...t }))
      };
    }
    if (low.includes('from ward_grievances')) {
      const ownerList = (params[0] || []).map(String);
      return {
        rows: state.ward_grievances
          .filter((g) => ownerList.includes(String(g.candidate_id)) && !['resolved', 'closed'].includes(g.status.toLowerCase()) && ['critical', 'high'].includes(g.severity.toLowerCase()))
          .map((g) => ({ id: g.id, title: g.title, category: g.category, severity: g.severity, status: g.status, ward_name: g.ward, updated_at: g.updated_at }))
      };
    }

    // Surveys
    if (low.startsWith('insert into surveys')) {
      const [id, candId, campId, title, category, surveyType, desc, purpose, targetAud, sampleSize, startDate, endDate, isAnon, allowMulti, actorId, actorName] = params;
      const isNewVer = low.includes('parent_survey_id');
      const row = {
        id,
        candidate_id: candId,
        campaign_id: Number(campId),
        title,
        category,
        survey_type: surveyType,
        description: desc,
        purpose,
        target_audience: targetAud,
        sample_size: Number(sampleSize),
        responses_count: 0,
        status: 'Draft',
        start_date: startDate,
        end_date: endDate,
        is_anonymous: Boolean(isAnon),
        allow_multiple_submissions: Boolean(allowMulti),
        version: isNewVer ? Number(params[14]) : 1,
        parent_survey_id: isNewVer ? params[15] : null,
        questions: [],
        created_by: isNewVer ? params[16] : actorId,
        created_by_name: isNewVer ? params[17] : actorName,
        updated_by: isNewVer ? params[16] : actorId,
        updated_by_name: isNewVer ? params[17] : actorName,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.surveys.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('select id from surveys where id = $1')) {
      const hit = state.surveys.find((x) => x.id === String(params[0]));
      return { rows: hit ? [{ id: hit.id }] : [] };
    }
    if (low.includes('from surveys s where s.id = $1')) {
      const hit = state.surveys.find((x) => x.id === String(params[0]));
      if (!hit) return { rows: [] };
      const cnt = state.survey_responses.filter((r) => r.survey_id === hit.id).length;
      return { rows: [{ ...hit, actual_response_count: cnt }] };
    }
    if (low.includes('from surveys s where')) {
      const campId = Number(params[0]);
      const owners = (params[1] || []).map(String);
      let list = state.surveys.filter(
        (x) => (x.campaign_id && Number(x.campaign_id) === campId) || (x.candidate_id && owners.includes(String(x.candidate_id)))
      );
      if (low.includes("s.status = 'published'")) list = list.filter((x) => x.status === 'Published');
      return {
        rows: list.map((x) => ({
          ...x,
          actual_response_count: state.survey_responses.filter((r) => r.survey_id === x.id).length,
          question_count: state.survey_questions.filter((q) => q.survey_id === x.id).length
        }))
      };
    }
    if (low.startsWith('update surveys set questions = $1')) {
      const hit = state.surveys.find((x) => x.id === String(params[1]));
      if (hit) hit.questions = JSON.parse(params[0]);
      return { rows: [] };
    }
    if (low.startsWith('update surveys set status = \'published\'')) {
      const hit = state.surveys.find((x) => x.id === String(params[2]));
      if (hit) {
        hit.status = 'Published';
        hit.published_at = hit.published_at || new Date().toISOString();
        hit.published_by = hit.published_by || params[0];
        hit.updated_by = params[0];
        hit.updated_by_name = params[1];
      }
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.startsWith('update surveys set status = \'paused\'')) {
      const hit = state.surveys.find((x) => x.id === String(params[2]));
      if (hit) {
        hit.status = 'Paused';
        hit.paused_at = new Date().toISOString();
        hit.paused_by = params[0];
      }
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.startsWith('update surveys set status = \'closed\'')) {
      const hit = state.surveys.find((x) => x.id === String(params[2]));
      if (hit) {
        hit.status = 'Closed';
        hit.closed_at = new Date().toISOString();
        hit.closed_by = params[0];
      }
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.startsWith('update surveys set responses_count =')) {
      const hit = state.surveys.find((x) => x.id === String(params[0]));
      const c = state.survey_responses.filter((r) => r.survey_id === String(params[0])).length;
      if (hit) hit.responses_count = c;
      return { rows: [{ responses_count: c }] };
    }
    if (low.startsWith('update surveys set title = $1')) {
      const hit = state.surveys.find((x) => x.id === String(params[13]));
      if (hit) {
        hit.title = params[0];
        hit.description = params[1];
        hit.purpose = params[2];
        hit.survey_type = params[3];
        hit.category = params[4];
        hit.target_audience = params[5];
        hit.sample_size = params[6];
        hit.start_date = params[7];
        hit.end_date = params[8];
        hit.is_anonymous = params[9];
        hit.allow_multiple_submissions = params[10];
      }
      return { rows: hit ? [{ ...hit }] : [] };
    }

    // Survey questions
    if (low.startsWith('select count(*)::int as c from survey_questions')) {
      return { rows: [{ c: state.survey_questions.filter((q) => q.survey_id === String(params[0])).length }] };
    }
    if (low.startsWith('select coalesce(max(sort_order), 0)::int as m from survey_questions')) {
      const maxS = state.survey_questions.filter((q) => q.survey_id === String(params[0])).reduce((m, q) => Math.max(m, q.sort_order), 0);
      return { rows: [{ m: maxS }] };
    }
    if (low.startsWith('insert into survey_questions')) {
      const row = {
        id: params[0],
        survey_id: params[1],
        candidate_id: params[2],
        campaign_id: Number(params[3]),
        question_text: params[4],
        question_type: params[5],
        options: typeof params[6] === 'string' ? JSON.parse(params[6]) : params[6],
        rating_min: Number(params[7]),
        rating_max: Number(params[8]),
        is_required: Boolean(params[9]),
        sort_order: Number(params[10]),
        survey_version: Number(params[11]),
        created_by: params[12],
        updated_by: params[12],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.survey_questions.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.includes('from survey_questions sq where sq.id = $1 and sq.survey_id = $2')) {
      const hit = state.survey_questions.find((q) => q.id === String(params[0]) && q.survey_id === String(params[1]));
      if (!hit) return { rows: [] };
      const cnt = state.survey_question_answers.filter((a) => a.question_id === hit.id).length;
      return { rows: [{ ...hit, answer_count: cnt }] };
    }
    if (low.includes('from survey_questions sq where sq.survey_id = $1')) {
      const rows = state.survey_questions
        .filter((q) => q.survey_id === String(params[0]))
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((q) => ({ ...q, answer_count: state.survey_question_answers.filter((a) => a.question_id === q.id).length }));
      return { rows };
    }
    if (low.startsWith('select * from survey_questions where survey_id = $1')) {
      return { rows: state.survey_questions.filter((q) => q.survey_id === String(params[0])).sort((a, b) => a.sort_order - b.sort_order).map((q) => ({ ...q })) };
    }
    if (low.startsWith('select id, question_text, question_type')) {
      return { rows: state.survey_questions.filter((q) => q.survey_id === String(params[0])).sort((a, b) => a.sort_order - b.sort_order).map((q) => ({ ...q })) };
    }

    // Survey responses & answers
    if (low.includes('from survey_responses where survey_id = $1 and submission_token_hash = $2')) {
      const hit = state.survey_responses.find((r) => r.survey_id === String(params[0]) && r.submission_token_hash === String(params[1]));
      return { rows: hit ? [{ id: hit.id }] : [] };
    }
    if (low.startsWith('insert into survey_responses')) {
      const [id, surveyId, candId, campId, ver, booth, ward, answersJson, recordedBy, isAnon, tokenHash, subUserId, subRole] = params;
      if (tokenHash && state.survey_responses.some((r) => r.survey_id === surveyId && r.submission_token_hash === tokenHash)) {
        const err = new Error('duplicate key value violates unique constraint "uq_survey_resp_dedup"');
        err.code = '23505';
        throw err;
      }
      const row = {
        id,
        survey_id: surveyId,
        candidate_id: candId,
        campaign_id: Number(campId),
        survey_version: Number(ver),
        booth_number: booth,
        ward_name: ward,
        answers: typeof answersJson === 'string' ? JSON.parse(answersJson) : answersJson,
        recorded_by: recordedBy,
        is_anonymous: Boolean(isAnon),
        submission_token_hash: tokenHash,
        submitted_by_user_id: subUserId,
        submitted_by_role: subRole,
        recorded_at: new Date().toISOString()
      };
      state.survey_responses.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('insert into survey_question_answers')) {
      const row = {
        id: state.nextAnswerId++,
        response_id: params[0],
        survey_id: params[1],
        question_id: params[2],
        candidate_id: params[3],
        campaign_id: Number(params[4]),
        answer_value: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
        created_at: new Date().toISOString()
      };
      state.survey_question_answers.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('select question_id, answer_value, created_at from survey_question_answers')) {
      return { rows: state.survey_question_answers.filter((a) => a.survey_id === String(params[0])).map((a) => ({ ...a })) };
    }
    if (low.includes('count(*)::int as total_responses')) {
      const rows = state.survey_responses.filter((r) => r.survey_id === String(params[0]));
      return {
        rows: [{
          total_responses: rows.length,
          first_response_at: rows[0]?.recorded_at || null,
          last_response_at: rows[rows.length - 1]?.recorded_at || null
        }]
      };
    }
    if (low.startsWith('select id, survey_id, answers, ward_name, is_anonymous, recorded_by, recorded_at from survey_responses')) {
      return { rows: state.survey_responses.filter((r) => r.survey_id === String(params[0])).map((r) => ({ ...r })) };
    }

    // Survey history
    if (low.startsWith('select new_values->>\'questionid\'')) {
      const hit = [...state.survey_history].reverse().find(
        (h) => h.survey_id === String(params[0]) && h.action === 'QUESTION_ADDED' && h.new_values?.idempotencyKey === String(params[1])
      );
      return { rows: hit ? [{ question_id: hit.new_values.questionId }] : [] };
    }
    if (low.startsWith('insert into survey_history')) {
      const actionMatch = s.match(/'([A-Z_]+)'/);
      const action = actionMatch ? actionMatch[1] : 'ACTION';
      const jsonStr = params.find((p) => typeof p === 'string' && p.trim().startsWith('{'));
      const newValsParam = low.includes('new_values') && jsonStr ? JSON.parse(jsonStr) : null;
      const row = {
        id: state.nextSurveyHistId++,
        survey_id: params[0],
        candidate_id: params[1],
        campaign_id: Number(params[2]),
        action,
        new_values: newValsParam,
        created_at: new Date().toISOString()
      };
      state.survey_history.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('select * from survey_history where survey_id = $1')) {
      return { rows: state.survey_history.filter((h) => h.survey_id === String(params[0])).map((h) => ({ ...h })) };
    }

    // Campaign alerts
    if (low.includes('from campaign_alerts where campaign_id = $1 and source_event_key = $2 and status in')) {
      const hit = state.campaign_alerts.find(
        (a) => Number(a.campaign_id) === Number(params[0]) && a.source_event_key === String(params[1]) && ['Open', 'Acknowledged'].includes(a.status)
      );
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from campaign_alerts where campaign_id = $1 and source_event_key = $2 and status = \'resolved\'')) {
      const hit = state.campaign_alerts.find(
        (a) => Number(a.campaign_id) === Number(params[0]) && a.source_event_key === String(params[1]) && a.status === 'Resolved' && a.source_state_hash === String(params[2])
      );
      return { rows: hit ? [{ id: hit.id }] : [] };
    }
    if (low.startsWith('update campaign_alerts set occurrence_count =')) {
      const idx = state.campaign_alerts.findIndex((a) => Number(a.id) === Number(params[5]));
      if (idx === -1) return { rows: [] };
      const cur = state.campaign_alerts[idx];
      cur.occurrence_count += 1;
      cur.title = params[0];
      cur.description = params[1];
      cur.severity = params[2];
      cur.source_state_hash = params[3];
      cur.metadata = JSON.parse(params[4]);
      cur.last_triggered_at = new Date().toISOString();
      cur.updated_at = new Date().toISOString();
      return { rows: [{ ...cur }] };
    }
    if (low.startsWith('insert into campaign_alerts')) {
      const existingActive = state.campaign_alerts.find(
        (a) => Number(a.campaign_id) === Number(params[1]) && a.source_event_key === String(params[9]) && ['Open', 'Acknowledged'].includes(a.status)
      );
      if (existingActive) {
        existingActive.occurrence_count += 1;
        return { rows: [{ ...existingActive, was_inserted: false }] };
      }
      const row = {
        id: state.nextAlertId++,
        candidate_id: String(params[0]),
        campaign_id: Number(params[1]),
        title: params[2],
        description: params[3],
        severity: params[4],
        category: params[5],
        status: 'Open',
        source_event_type: params[6],
        source_entity_type: params[7],
        source_entity_id: params[8],
        source_event_key: params[9],
        source_state_hash: params[10],
        link_tab: params[11],
        metadata: JSON.parse(params[12]),
        is_read: false,
        read_at: null,
        acknowledged_at: null,
        resolved_at: null,
        resolution_note: null,
        can_resolve: true,
        occurrence_count: 1,
        created_by: params[13],
        last_triggered_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.campaign_alerts.push(row);
      return { rows: [{ ...row, was_inserted: true }] };
    }
    if (low.startsWith('select * from campaign_alerts where id = $1')) {
      const hit = state.campaign_alerts.find((a) => Number(a.id) === Number(params[0]));
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from campaign_alerts where')) {
      const campId = Number(params[0]);
      const owners = (params[1] || []).map(String);
      let rows = state.campaign_alerts.filter(
        (a) => Number(a.campaign_id) === campId || owners.includes(String(a.candidate_id))
      );
      if (low.includes("category not in ('budget', 'expense')")) {
        rows = rows.filter((a) => a.category !== 'Budget' && a.category !== 'Expense');
      }
      if (low.includes('count(*) filter')) {
        return {
          rows: [{
            total: rows.length,
            open_count: rows.filter((a) => a.status === 'Open').length,
            acknowledged_count: rows.filter((a) => a.status === 'Acknowledged').length,
            resolved_count: rows.filter((a) => a.status === 'Resolved').length,
            unread_count: rows.filter((a) => !a.is_read && a.status !== 'Resolved').length,
            active_count: rows.filter((a) => ['Open', 'Acknowledged'].includes(a.status)).length,
            critical_count: rows.filter((a) => a.severity === 'Critical' && ['Open', 'Acknowledged'].includes(a.status)).length,
            critical_active_count: rows.filter((a) => a.severity === 'Critical' && ['Open', 'Acknowledged'].includes(a.status)).length
          }]
        };
      }
      return { rows: rows.map((a) => ({ ...a })) };
    }
    if (low.startsWith('update campaign_alerts set is_read = true')) {
      const idx = state.campaign_alerts.findIndex((a) => Number(a.id) === Number(params[2]));
      if (idx === -1) return { rows: [] };
      const cur = state.campaign_alerts[idx];
      cur.is_read = true;
      cur.read_at = cur.read_at || new Date().toISOString();
      cur.read_by = cur.read_by || params[0];
      cur.read_by_name = cur.read_by_name || params[1];
      return { rows: [{ ...cur }] };
    }
    if (low.startsWith("update campaign_alerts set status = 'acknowledged'")) {
      const idx = state.campaign_alerts.findIndex((a) => Number(a.id) === Number(params[2]));
      if (idx === -1) return { rows: [] };
      const cur = state.campaign_alerts[idx];
      cur.status = 'Acknowledged';
      cur.is_read = true;
      cur.acknowledged_at = cur.acknowledged_at || new Date().toISOString();
      cur.acknowledged_by = cur.acknowledged_by || params[0];
      cur.acknowledged_by_name = cur.acknowledged_by_name || params[1];
      return { rows: [{ ...cur }] };
    }
    if (low.startsWith("update campaign_alerts set status = 'resolved'")) {
      const idx = state.campaign_alerts.findIndex((a) => Number(a.id) === Number(params[3]));
      if (idx === -1) return { rows: [] };
      const cur = state.campaign_alerts[idx];
      cur.status = 'Resolved';
      cur.is_read = true;
      cur.resolved_at = new Date().toISOString();
      cur.resolved_by = params[0];
      cur.resolved_by_name = params[1];
      cur.resolution_note = params[2];
      return { rows: [{ ...cur }] };
    }

    // Alert history & audit
    if (low.startsWith('insert into campaign_alert_history')) {
      const actionMatch = s.match(/'(CREATED|READ|ACKNOWLEDGED|RESOLVED)'/);
      const row = {
        id: state.nextAlertHistId++,
        alert_id: Number(params[0]),
        candidate_id: String(params[1]),
        campaign_id: Number(params[2]),
        action: actionMatch ? actionMatch[1] : 'EVENT',
        actor_id: params[4],
        created_at: new Date().toISOString()
      };
      state.campaign_alert_history.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('select * from campaign_alert_history where alert_id = $1')) {
      return { rows: state.campaign_alert_history.filter((h) => Number(h.alert_id) === Number(params[0])).map((h) => ({ ...h })) };
    }
    if (low.startsWith('insert into audit_logs')) {
      const row = {
        id: state.nextAuditId++,
        user_id: params[0],
        user_email: params[1],
        action: params[2],
        entity_type: params[3],
        entity_id: params[4],
        details: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
        ip_address: params[6]
      };
      state.audit_logs.push(row);
      return { rows: [{ ...row }] };
    }

    return { rows: [], rowCount: 0 };
  }

  let lockChain = Promise.resolve();
  return {
    query: (sql, params) => execQuery(sql, params),
    connect: async () => {
      let releaseLock;
      const myTurn = new Promise((res) => { releaseLock = res; });
      const prev = lockChain;
      lockChain = prev.then(() => myTurn);
      await prev;

      let snap = null;
      let released = false;
      return {
        query: async (sql, params) => {
          const s = sql.replace(/\s+/g, ' ').trim().toLowerCase();
          if (s === 'begin') { snap = cloneState(state); return { rows: [] }; }
          if (s === 'commit') { snap = null; return { rows: [] }; }
          if (s === 'rollback') { if (snap) { Object.assign(state, snap); snap = null; } return { rows: [] }; }
          return execQuery(sql, params);
        },
        release: () => { if (!released) { released = true; releaseLock(); } }
      };
    }
  };
}

function makeJwt(user) {
  return signToken({
    id: user.id,
    userId: user.id,
    userCode: user.user_code,
    email: user.email,
    role: user.role,
    tokenVersion: user.token_version
  });
}

async function reqJson(baseUrl, method, path, token, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function openSseClient(port, pathWithQuery) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathWithQuery, method: 'GET' }, (res) => {
      if (res.statusCode !== 200) {
        let errBody = '';
        res.on('data', (c) => { errBody += c.toString(); });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: errBody, close: () => {} }));
        return;
      }
      const events = [];
      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk.toString();
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const p of parts) {
          if (p.trim() && !p.startsWith(':')) events.push(p);
        }
      });
      setTimeout(() => {
        resolve({
          statusCode: res.statusCode,
          events,
          close: () => { try { req.destroy(); } catch (_) {} }
        });
      }, 60);
    });
    req.on('error', reject);
    req.end();
  });
}

async function runHttpAndRealtimeTests() {
  process.env.SURVEY_DEDUP_SECRET = 'batch6_test_hmac_secret_2026';
  const state = createBatch6MockState();
  const pool = createBatch6MockPool(state);
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(pool));
  registerCampaignSurveysAlertsRoutes(app, { getDbPool: () => pool });
  app.post('/api/realtime/ticket', requireAuth, (req, res) => {
    const ticket = realtimeHub.issueTicket(req.user);
    if (!ticket) return res.status(500).json({ success: false });
    res.json({ success: true, ticket });
  });
  app.get('/api/events/stream', (req, res) => realtimeHub.handleSSEConnection(req, res));

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const tokens = {
      super: makeJwt(state.users[0]),
      adminA: makeJwt(state.users[1]),
      adminUnscoped: makeJwt(state.users[2]),
      candA: makeJwt(state.users[3]),
      candB: makeJwt(state.users[4]),
      cmA: makeJwt(state.users[5]),
      volA: makeJwt(state.users[6]),
      volA2: makeJwt(state.users[7])
    };
    const candA = state.candidates[0].id;
    const candB = state.candidates[1].id;

    // 1. Auth & Unscoped Admin & Cross-candidate & Legacy unowned srv-2026-01 protection
    let r = await reqJson(baseUrl, 'GET', '/api/campaign-surveys');
    assert.equal(r.status, 401);
    r = await reqJson(baseUrl, 'GET', '/api/campaign-surveys', tokens.adminUnscoped);
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_CANDIDATE_CONTEXT');
    r = await reqJson(baseUrl, 'GET', `/api/campaign-surveys?candidateId=${candB}`, tokens.candA);
    assert.equal(r.status, 403);
    r = await reqJson(baseUrl, 'GET', '/api/campaign-surveys/srv-2026-01', tokens.candA);
    assert.equal(r.status, 403, 'Unowned legacy survey srv-2026-01 must not leak to candidate scope');
    r = await reqJson(baseUrl, 'GET', '/api/campaign-alerts', tokens.volA);
    assert.equal(r.status, 403, 'Volunteers must not access command alerts');
    pass('Auth, fail-closed unscoped admin, cross-candidate IDOR, unowned srv-2026-01 & volunteer restrictions');

    // 2. Auto-publish prevention, Draft creation & all 6 question types
    r = await reqJson(baseUrl, 'POST', '/api/campaign-surveys', tokens.candA, {
      title: 'Auto Publish Attempt',
      status: 'Published'
    });
    assert.equal(r.status, 400);
    assert.equal(r.data.code, 'AUTO_PUBLISH_FORBIDDEN');

    r = await reqJson(baseUrl, 'POST', '/api/campaign-surveys', tokens.candA, {
      title: 'Lucknow Constituency Civic Pulse 2026',
      surveyType: 'Issue Priority Poll',
      sampleSize: 100,
      isAnonymous: true,
      allowMultipleSubmissions: false,
      questions: [
        { questionText: 'Top local priority?', questionType: 'single_choice', options: ['Water', 'Roads', 'Power'], isRequired: true },
        { questionText: 'Which amenities need repair?', questionType: 'multiple_choice', options: ['Streetlights', 'Drainage', 'Parks'], isRequired: true },
        { questionText: 'Have volunteers visited your booth?', questionType: 'yes_no', isRequired: true },
        { questionText: 'Rate municipal response (1-5)', questionType: 'rating_scale', ratingMin: 1, ratingMax: 5, isRequired: true },
        { questionText: 'Nearest landmark?', questionType: 'short_text', isRequired: false }
      ]
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.survey.status, 'Draft');
    const surveyId = r.data.survey.id;

    // Add 6th question type (long_text) with idempotency key
    const q6a = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/questions`, tokens.cmA, {
      questionText: 'Detailed citizen feedback',
      questionType: 'long_text',
      isRequired: false,
      idempotencyKey: 'idem-q6'
    });
    assert.equal(q6a.status, 201);
    const q6dup = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/questions`, tokens.cmA, {
      questionText: 'Detailed citizen feedback',
      questionType: 'long_text',
      isRequired: false,
      idempotencyKey: 'idem-q6'
    });
    assert.equal(q6dup.status, 200);
    assert.equal(q6dup.data.deduplicated, true);

    // Volunteer cannot see Draft survey
    r = await reqJson(baseUrl, 'GET', `/api/campaign-surveys/${surveyId}`, tokens.volA);
    assert.equal(r.status, 403);
    pass('Survey Draft creation, auto-publish block, all 6 question types & idempotent question addition');

    // 3. Publish -> Response validation -> Anonymous PII redaction -> Concurrent HMAC dedup
    r = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/publish`, tokens.candA, {});
    assert.equal(r.status, 200);
    assert.equal(r.data.survey.status, 'Published');

    const qList = (await reqJson(baseUrl, 'GET', `/api/campaign-surveys/${surveyId}/questions`, tokens.volA)).data.questions;
    assert.equal(qList.length, 6);

    // Invalid option & invalid rating rejected
    const badAns = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/responses`, tokens.volA, {
      answers: {
        [qList[0].id]: 'NonExistentOption',
        [qList[1].id]: ['Streetlights'],
        [qList[2].id]: 'Yes',
        [qList[3].id]: 4
      }
    });
    assert.equal(badAns.status, 400);

    const badRate = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/responses`, tokens.volA, {
      answers: {
        [qList[0].id]: 'Water',
        [qList[1].id]: ['Streetlights'],
        [qList[2].id]: 'Yes',
        [qList[3].id]: 99
      }
    });
    assert.equal(badRate.status, 400);

    // Concurrent duplicate submission race by Vol A -> only 1 succeeds, other gets 409
    const validPayload = {
      wardName: 'Ward 1',
      answers: {
        [qList[0].id]: 'Water',
        [qList[1].id]: ['Streetlights', 'Drainage'],
        [qList[2].id]: 'Yes',
        [qList[3].id]: 5,
        [qList[4].id]: 'Clock Tower',
        [qList[5].id]: 'Need morning water supply.'
      }
    };
    const [sub1, sub2] = await Promise.all([
      reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/responses`, tokens.volA, validPayload),
      reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/responses`, tokens.volA, validPayload)
    ]);
    assert.deepEqual([sub1.status, sub2.status].sort((a, b) => a - b), [201, 409]);

    // Second volunteer submits rating 3
    const subV2 = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/responses`, tokens.volA2, {
      wardName: 'Ward 2',
      answers: {
        [qList[0].id]: 'Roads',
        [qList[1].id]: ['Drainage'],
        [qList[2].id]: 'No',
        [qList[3].id]: 3
      }
    });
    assert.equal(subV2.status, 201);

    // Verify anonymous PII protection in DB + audit log + /responses endpoint
    for (const sr of state.survey_responses) {
      assert.equal(sr.submitted_by_user_id, null, 'Anonymous survey must NOT store submitted_by_user_id');
      assert.equal(sr.recorded_by, 'Anonymous');
      assert.ok(sr.submission_token_hash && sr.submission_token_hash.length === 64);
    }
    const respAudit = state.audit_logs.filter((a) => a.action === 'SURVEY_RESPONSE_RECORDED');
    assert.equal(respAudit.length, 2);
    assert.equal(respAudit[0].user_id, null, 'Anonymous response audit must redact user_id');
    assert.equal(respAudit[0].user_email, null, 'Anonymous response audit must redact user_email');

    // CM blocked from individual responses, Candidate allowed with Anonymous redaction
    assert.equal((await reqJson(baseUrl, 'GET', `/api/campaign-surveys/${surveyId}/responses`, tokens.cmA)).status, 403);
    const candResp = await reqJson(baseUrl, 'GET', `/api/campaign-surveys/${surveyId}/responses`, tokens.candA);
    assert.equal(candResp.status, 200);
    assert.equal(candResp.data.responses.every((x) => x.recordedBy === 'Anonymous'), true);
    pass('Response validation, anonymous PII redaction (DB + audit), concurrent HMAC dedup (201 + 409)');

    // 4. SQL analytics & question immutability & Pause/Close/New-Version
    const ana = await reqJson(baseUrl, 'GET', `/api/campaign-surveys/${surveyId}/analytics`, tokens.candA);
    assert.equal(ana.status, 200);
    assert.equal(ana.data.analytics.totalResponses, 2);
    const ratingQ = ana.data.analytics.questions.find((q) => q.questionType === 'rating_scale');
    assert.equal(ratingQ.averageRating, 4, 'Average of 5 and 3 must be 4');
    assert.ok(ana.data.analytics.caveats.some((c) => c.includes('Small collected sample')));

    // Locked question modification after responses
    const lockQ = await reqJson(baseUrl, 'PATCH', `/api/campaign-surveys/${surveyId}/questions/${qList[0].id}`, tokens.candA, { questionText: 'Mutate?' });
    assert.equal(lockQ.status, 409);

    // Pause -> Close -> Immutable -> New Version
    assert.equal((await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/pause`, tokens.candA, {})).data.survey.status, 'Paused');
    assert.equal((await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/close`, tokens.candA, {})).data.survey.status, 'Closed');
    assert.equal((await reqJson(baseUrl, 'PATCH', `/api/campaign-surveys/${surveyId}`, tokens.candA, { title: 'Edit closed' })).status, 409);

    const nv = await reqJson(baseUrl, 'POST', `/api/campaign-surveys/${surveyId}/new-version`, tokens.candA, {});
    assert.equal(nv.status, 201);
    assert.equal(nv.data.survey.version, 2);
    assert.equal(nv.data.survey.status, 'Draft');
    assert.equal(nv.data.survey.questions.length, 6);
    pass('SQL polling analytics, question lock after responses, Pause/Close immutability & v2 Draft cloning');

    // 5. All 5 Operational Alert Generators + Deduplication + Financial Isolation for CM
    const eval1 = await reqJson(baseUrl, 'POST', '/api/campaign-alerts/evaluate', tokens.candA, {});
    assert.equal(eval1.status, 200);
    assert.equal(eval1.data.createdCount, 5, 'All 5 alert sources (Program, Expense, Budget, Task, Grievance) must fire');

    // Re-evaluate immediately -> deduplicated (occurrence_count increments, 0 new alerts)
    const eval2 = await reqJson(baseUrl, 'POST', '/api/campaign-alerts/evaluate', tokens.candA, {});
    assert.equal(eval2.status, 200);
    assert.equal(eval2.data.createdCount, 0);
    assert.equal(eval2.data.deduplicatedCount, 5);
    assert.equal(state.campaign_alerts.length, 5);
    assert.ok(state.campaign_alerts.every((a) => a.occurrence_count === 2));

    // Candidate sees all 5 alerts; Campaign Manager MUST NOT see Budget/Expense alerts!
    const candAlerts = await reqJson(baseUrl, 'GET', '/api/campaign-alerts?sync=false', tokens.candA);
    assert.equal(candAlerts.status, 200);
    assert.equal(candAlerts.data.alerts.length, 5);

    const cmAlerts = await reqJson(baseUrl, 'GET', '/api/campaign-alerts?sync=false', tokens.cmA);
    assert.equal(cmAlerts.status, 200);
    assert.equal(cmAlerts.data.alerts.length, 3, 'CM must only see Program, Task, Grievance alerts (Budget/Expense hidden)');
    assert.equal(cmAlerts.data.summary.total, 3);

    const cmUnread = await reqJson(baseUrl, 'GET', '/api/campaign-alerts/unread-count', tokens.cmA);
    assert.equal(cmUnread.data.unreadCount, 3);

    const budgetAlert = candAlerts.data.alerts.find((a) => a.category === 'Budget');
    assert.equal((await reqJson(baseUrl, 'GET', `/api/campaign-alerts/${budgetAlert.id}`, tokens.cmA)).status, 403);
    assert.equal((await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${budgetAlert.id}/read`, tokens.cmA, {})).status, 403);
    assert.equal((await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${budgetAlert.id}/acknowledge`, tokens.cmA, {})).status, 403);
    assert.equal((await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${budgetAlert.id}/resolve`, tokens.cmA, { resolutionNote: 'Attempt' })).status, 403);
    assert.equal((await reqJson(baseUrl, 'POST', '/api/campaign-alerts', tokens.cmA, { title: 'Budget probe', description: 'Unauthorized budget alert', category: 'Expense' })).status, 403);
    pass('All 5 alert generators, occurrence deduplication, and strict CM financial alert isolation');

    // 6. Alert Read / Acknowledge / Resolve workflow & audit trail
    const taskAlert = cmAlerts.data.alerts.find((a) => a.category === 'Task');
    const rd = await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${taskAlert.id}/read`, tokens.cmA, {});
    assert.equal(rd.status, 200);
    assert.equal(rd.data.alert.isRead, true);
    assert.equal(rd.data.alert.status, 'Open', 'Mark read must NOT resolve or acknowledge');

    const ack = await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${taskAlert.id}/acknowledge`, tokens.cmA, { note: 'Coordinating ward team' });
    assert.equal(ack.status, 200);
    assert.equal(ack.data.alert.status, 'Acknowledged');

    const badRes = await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${taskAlert.id}/resolve`, tokens.candA, { resolutionNote: 'ok' });
    assert.equal(badRes.status, 400);
    const resOk = await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${taskAlert.id}/resolve`, tokens.candA, { resolutionNote: 'Booth kits dispatched and verified' });
    assert.equal(resOk.status, 200);
    assert.equal(resOk.data.alert.status, 'Resolved');
    assert.equal((await reqJson(baseUrl, 'PATCH', `/api/campaign-alerts/${taskAlert.id}/acknowledge`, tokens.candA, {})).status, 409);
    const ah = await reqJson(baseUrl, 'GET', `/api/campaign-alerts/${taskAlert.id}/history`, tokens.candA);
    assert.equal(ah.data.history.length, 4); // CREATED, READ, ACKNOWLEDGED, RESOLVED
    pass('Alert Read -> Acknowledge -> Resolve lifecycle, immutability & 4-step history trail');

    // 7. Real-Time Hub: Single-use SSE tickets, SuperAdmin channel auth, user ID coercion & role filtering
    const tCand = await reqJson(baseUrl, 'POST', '/api/realtime/ticket', tokens.candA, {});
    const tCm = await reqJson(baseUrl, 'POST', '/api/realtime/ticket', tokens.cmA, {});
    const tSuper = await reqJson(baseUrl, 'POST', '/api/realtime/ticket', tokens.super, {});
    assert.equal(tCand.status, 200);
    assert.ok(tCand.data.ticket);

    // Invalid ticket with valid token MUST fail closed (no ?token= fallback)
    const failClosed = await openSseClient(port, `/api/events/stream?ticket=invalid_ticket&token=${encodeURIComponent(tokens.candA)}`);
    assert.equal(failClosed.statusCode, 401);

    // Single-use ticket connects and replay fails 401
    const sseCand = await openSseClient(port, `/api/events/stream?ticket=${encodeURIComponent(tCand.data.ticket)}`);
    assert.equal(sseCand.statusCode, 200);
    const replayCand = await openSseClient(port, `/api/events/stream?ticket=${encodeURIComponent(tCand.data.ticket)}`);
    assert.equal(replayCand.statusCode, 401);

    const sseCm = await openSseClient(port, `/api/events/stream?ticket=${encodeURIComponent(tCm.data.ticket)}`);
    assert.equal(sseCm.statusCode, 200);

    // SuperAdmin recognized & can subscribe to candidate channel
    const sseSuper = await openSseClient(port, `/api/events/stream?ticket=${encodeURIComponent(tSuper.data.ticket)}&channel=${encodeURIComponent(`candidate:${candA}`)}`);
    assert.equal(sseSuper.statusCode, 200);
    assert.ok(realtimeHub.canSubscribeToChannel(state.users[0], 'system:superadmin'));
    assert.ok(realtimeHub.canSubscribeToChannel(state.users[3], `user:${state.users[3].id}`));
    assert.equal(realtimeHub.canSubscribeToChannel(state.users[6], `candidate:${candA}`), false);

    // Broadcast Budget alert and Task alert: CM must ONLY receive Task alert
    realtimeHub.publishToCandidate(candA, EVENT_TYPES.CAMPAIGN_ALERT, { action: 'CREATED', alert: { id: 991, category: 'Budget', title: 'Secret Budget' } });
    realtimeHub.publishToCandidate(candA, EVENT_TYPES.CAMPAIGN_ALERT, { action: 'CREATED', alert: { id: 992, category: 'Task', title: 'Task Due' } });
    await new Promise((res) => setTimeout(res, 40));

    const candPayload = sseCand.events.join('\n');
    const cmPayload = sseCm.events.join('\n');
    assert.ok(candPayload.includes('Secret Budget') && candPayload.includes('Task Due'));
    assert.ok(!cmPayload.includes('Secret Budget') && cmPayload.includes('Task Due'));

    sseCand.close();
    sseCm.close();
    sseSuper.close();
    pass('RealtimeHub single-use SSE tickets, fail-closed replay/fallback guard, SuperAdmin auth & CM Budget SSE filter');
  } finally {
    await new Promise((res) => server.close(res));
  }
}

async function main() {
  console.log('--- RUNNING VOTERISE BATCH 6 SURVEYS, POLLING & ALERTS SUITE ---');
  await verifyLiveNeonBatch6ReadOnly();
  await runHttpAndRealtimeTests();
  console.log(`--- BATCH 6 VERIFICATION PASSED (${passed}/${total}) ---`);
}

main().catch((err) => {
  console.error('Batch 6 test failure:', err);
  process.exit(1);
});
