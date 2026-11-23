// scripts/test-p0-candidate-mandate-campaign-auth.mjs
// P0 Candidate Mandate Dispatch HTTP 403 Remediation — Regression & Isolation Suite
// Part 1: Read-Only Live Neon PostgreSQL Verification (ZERO mutations)
// Part 2: Frontend candidateDashboardService & Express + Real JWT + DB-backed Campaign Auth Suite

import 'dotenv/config';
import express from 'express';
import assert from 'assert/strict';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';
import {
  createAuthMiddleware,
  resolveAndVerifyCandidateCampaign
} from '../src/server/authMiddleware.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerTaskAssignmentRoutes } from '../src/server/taskAssignmentRoutes.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';
import {
  buildCandidateProfileFromUser,
  createCandidateTaskForCM
} from '../src/services/candidateDashboardService.js';

const { Pool } = pg;

async function verifyReadOnlyLiveNeonResolution() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON READ-ONLY] Skipped (DATABASE_URL not set).');
    return;
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('[LIVE NEON READ-ONLY] Verifying campaign resolution against live Neon (SELECT only)...');
    const azzuUser = {
      id: 'usr_cand_1794062171646_1704fb',
      userCode: 'usr_cand_1794062171646_1704fb',
      dbId: 13067,
      candidateId: 'cand_1794062171646_1704fb',
      campaignId: '4',
      role: 'candidate',
      email: 'aazuo007@gmail.com'
    };

    const resDirect = await resolveAndVerifyCandidateCampaign(pool, azzuUser, '4', 'usr_cand_1794062171646_1704fb');
    assert.equal(resDirect.authorized, true);
    assert.equal(resDirect.canonicalCampaignId, '4');

    const resAlias = await resolveAndVerifyCandidateCampaign(pool, azzuUser, 'camp-usr_cand_1794062171646_1704fb', 'usr_cand_1794062171646_1704fb');
    assert.equal(resAlias.authorized, true);
    assert.equal(resAlias.canonicalCampaignId, '4');

    const resCode = await resolveAndVerifyCandidateCampaign(pool, azzuUser, 'camp-cand_1794062171646_1704fb', 'cand_1794062171646_1704fb');
    assert.equal(resCode.authorized, true);
    assert.equal(resCode.canonicalCampaignId, '4');

    const resCross = await resolveAndVerifyCandidateCampaign(pool, azzuUser, '3', 'cand_1794062171646_1704fb');
    assert.equal(resCross.authorized, false);
    assert.equal(resCross.status, 403);
    assert.equal(resCross.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

    const unprovUser = {
      id: 'usr_cand_unprov_readonly_999',
      userCode: 'usr_cand_unprov_readonly_999',
      candidateId: 'cand_unprov_readonly_999',
      campaignId: 'camp-cand_unprov_readonly_999',
      role: 'candidate'
    };
    const resUnprovAlias = await resolveAndVerifyCandidateCampaign(pool, unprovUser, 'camp-usr_cand_unprov_readonly_999', 'cand_unprov_readonly_999');
    assert.equal(resUnprovAlias.authorized, false);
    assert.equal(resUnprovAlias.status, 403);
    assert.equal(resUnprovAlias.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

    const resUnprovOmitted = await resolveAndVerifyCandidateCampaign(pool, unprovUser, null, 'cand_unprov_readonly_999', { requireCampaign: true });
    assert.equal(resUnprovOmitted.authorized, false);
    assert.equal(resUnprovOmitted.status, 409);
    assert.equal(resUnprovOmitted.code, 'CAMPAIGN_MISSING');

    console.log('  [PASS] Live Neon read-only resolution verified (canonicalCampaignId="4" for Azzu Bedi; 403/409 fail-closed for cross/unprovisioned).');
  } finally {
    await pool.end();
  }
}

function createP0MockState() {
  const azzuUserCode = 'usr_cand_1794062171646_1704fb';
  const azzuCandId = 'cand_1794062171646_1704fb';
  const vikramUserCode = 'usr-cand-vikram-001';
  const vikramCandId = 'cand-001';
  const unprovUserCode = 'usr_cand_unprovisioned_999';
  const unprovCandId = 'cand_unprovisioned_999';
  const multiCampUserCode = 'usr_cand_multicamp_888';
  const multiCampCandId = 'cand_multicamp_888';

  return {
    nextTaskId: 5000,
    users: [
      {
        id: 13067,
        user_code: azzuUserCode,
        email: 'aazuo007@gmail.com',
        role: 'candidate',
        name: 'Azzu Bedi',
        constituency_name: 'Bathinda Urban',
        status: 'active',
        token_version: 1
      },
      {
        id: 13001,
        user_code: vikramUserCode,
        email: 'vikram@voterise.in',
        role: 'candidate',
        name: 'Vikramaditya Roy',
        constituency_name: 'Varanasi',
        status: 'active',
        token_version: 1
      },
      {
        id: 13999,
        user_code: unprovUserCode,
        email: 'unprov@voterise.in',
        role: 'candidate',
        name: 'Unprovisioned Candidate',
        constituency_name: 'Bathinda Urban',
        status: 'active',
        token_version: 1
      },
      {
        id: 13888,
        user_code: multiCampUserCode,
        email: 'multicamp@voterise.in',
        role: 'candidate',
        name: 'Multi Campaign Candidate',
        constituency_name: 'Bathinda Urban',
        status: 'active',
        token_version: 1
      },
      {
        id: 13100,
        user_code: 'cm-1789933293987',
        email: 'amank@voterise.in',
        role: 'campaign_manager',
        name: 'Aman K',
        assigned_candidate_id: azzuUserCode,
        status: 'active',
        token_version: 1
      },
      {
        id: 13201,
        user_code: 'vol-bth-1',
        email: 'volbth1@voterise.in',
        role: 'volunteer',
        name: 'Booth Vol 1',
        assigned_candidate_id: azzuCandId,
        status: 'active',
        token_version: 1
      },
      {
        id: 13202,
        user_code: 'vol-bth-2',
        email: 'volbth2@voterise.in',
        role: 'volunteer',
        name: 'Booth Vol 2',
        assigned_candidate_id: azzuCandId,
        status: 'active',
        token_version: 1
      },
      {
        id: 13203,
        user_code: 'vol-bth-3',
        email: 'volbth3@voterise.in',
        role: 'volunteer',
        name: 'Booth Vol 3',
        assigned_candidate_id: azzuCandId,
        status: 'active',
        token_version: 1
      },
      {
        id: 13299,
        user_code: 'vol-vik-1',
        email: 'volvik1@voterise.in',
        role: 'volunteer',
        name: 'Other Cand Vol',
        assigned_candidate_id: vikramCandId,
        status: 'active',
        token_version: 1
      }
    ],
    candidates: [
      {
        id: azzuCandId,
        user_id: '13067',
        candidate_code: 'CAND-BTH-01',
        candidate_name: 'Azzu Bedi',
        constituency_name: 'Bathinda Urban',
        campaign_id: '4',
        approval_status: 'approved',
        profile_status: 'active'
      },
      {
        id: vikramCandId,
        user_id: '13001',
        candidate_code: 'CAND-001',
        candidate_name: 'Vikramaditya Roy',
        constituency_name: 'Varanasi',
        campaign_id: '3',
        approval_status: 'approved',
        profile_status: 'active'
      },
      {
        id: unprovCandId,
        user_id: '13999',
        candidate_code: 'CAND-UNPROV',
        candidate_name: 'Unprovisioned Candidate',
        constituency_name: 'Bathinda Urban',
        campaign_id: null,
        approval_status: 'approved',
        profile_status: 'active'
      },
      {
        id: multiCampCandId,
        user_id: '13888',
        candidate_code: 'CAND-MULTI',
        candidate_name: 'Multi Campaign Candidate',
        constituency_name: 'Bathinda Urban',
        campaign_id: null,
        approval_status: 'approved',
        profile_status: 'active'
      }
    ],
    campaigns: [
      {
        id: 3,
        campaign_code: 'camp-cand-001',
        candidate_id: vikramCandId,
        title: 'Vikramaditya Campaign',
        status: 'active',
        campaign_status: 'active'
      },
      {
        id: 4,
        campaign_code: 'camp-cand_1794062171646_1704fb',
        candidate_id: azzuCandId,
        title: 'Azzu Bedi for Bathinda Urban 2026',
        status: 'active',
        campaign_status: 'active'
      },
      {
        id: 50,
        campaign_code: 'camp-multi-a',
        candidate_id: multiCampCandId,
        title: 'Multi Campaign A',
        status: 'active',
        campaign_status: 'active'
      },
      {
        id: 51,
        campaign_code: 'camp-multi-b',
        candidate_id: multiCampCandId,
        title: 'Multi Campaign B',
        status: 'active',
        campaign_status: 'active'
      }
    ],
    campaign_managers: [
      {
        id: 'cm-1789933293987',
        name: 'Aman K',
        email: 'amank@voterise.in',
        primary_designation: 'Campaign Manager',
        status: 'active',
        is_active: true,
        candidate_id: azzuUserCode,
        campaign_id: null
      },
      {
        id: 'cm-foreign-999',
        name: 'Foreign CM',
        email: 'foreigncm@voterise.in',
        primary_designation: 'Campaign Manager',
        status: 'active',
        is_active: true,
        candidate_id: vikramCandId,
        campaign_id: '3'
      }
    ],
    campaign_manager_assignments: [
      {
        id: 'asg-azzu-1',
        manager_id: 'cm-1789933293987',
        candidate_id: azzuUserCode,
        campaign_id: null,
        constituency_name: 'Bathinda Urban',
        operational_scope: 'ward',
        operational_scope_label: 'Ward #01 Bathinda Urban',
        is_active: true,
        status: 'active'
      },
      {
        id: 'asg-foreign-1',
        manager_id: 'cm-foreign-999',
        candidate_id: vikramCandId,
        campaign_id: '3',
        constituency_name: 'Varanasi',
        operational_scope: 'ac',
        operational_scope_label: 'Varanasi',
        is_active: true,
        status: 'active'
      }
    ],
    scoped_team_members: [
      { id: 'stm-bth-1', member_id: 'vol-bth-1', candidate_id: azzuCandId, assignment_id: 'asg-azzu-1', manager_id: 'cm-1789933293987', name: 'Booth Vol 1', email: 'volbth1@voterise.in', role: 'volunteer', ward: 'Ward #01 Bathinda Urban', status: 'Active', tier_level: 4, is_deleted: false },
      { id: 'stm-bth-2', member_id: 'vol-bth-2', candidate_id: azzuCandId, assignment_id: 'asg-azzu-1', manager_id: 'cm-1789933293987', name: 'Booth Vol 2', email: 'volbth2@voterise.in', role: 'volunteer', ward: 'Ward #01 Bathinda Urban', status: 'Active', tier_level: 4, is_deleted: false },
      { id: 'stm-bth-3', member_id: 'vol-bth-3', candidate_id: azzuCandId, assignment_id: 'asg-azzu-1', manager_id: 'cm-1789933293987', name: 'Booth Vol 3', email: 'volbth3@voterise.in', role: 'volunteer', ward: 'Ward #01 Bathinda Urban', status: 'Active', tier_level: 4, is_deleted: false },
      { id: 'stm-vik-1', member_id: 'vol-vik-1', candidate_id: vikramCandId, name: 'Other Cand Vol', email: 'volvik1@voterise.in', role: 'volunteer', status: 'Active', tier_level: 4, is_deleted: false }
    ],
    volunteers: [
      { id: 'vol-bth-1', volunteer_code: 'vol-bth-1', user_id: 13201, candidate_id: azzuCandId, manager_id: 'cm-1789933293987', name: 'Booth Vol 1', email: 'volbth1@voterise.in', ward: 'Ward #01 Bathinda Urban', status: 'Active', is_deleted: false },
      { id: 'vol-bth-2', volunteer_code: 'vol-bth-2', user_id: 13202, candidate_id: azzuCandId, manager_id: 'cm-1789933293987', name: 'Booth Vol 2', email: 'volbth2@voterise.in', ward: 'Ward #01 Bathinda Urban', status: 'Active', is_deleted: false },
      { id: 'vol-bth-3', volunteer_code: 'vol-bth-3', user_id: 13203, candidate_id: azzuCandId, manager_id: 'cm-1789933293987', name: 'Booth Vol 3', email: 'volbth3@voterise.in', ward: 'Ward #01 Bathinda Urban', status: 'Active', is_deleted: false },
      { id: 'vol-vik-1', volunteer_code: 'vol-vik-1', user_id: 13299, candidate_id: vikramCandId, name: 'Other Cand Vol', email: 'volvik1@voterise.in', status: 'Active', is_deleted: false }
    ],
    electoral_acs: [
      { id: 901, ac_code: 'AC-PB-092', name: 'Bathinda Urban', state_id: 3, district_id: 40, pc_id: 12, state_name: 'Punjab', district_name: 'Bathinda', pc_name: 'Bathinda' }
    ],
    electoral_wards: [
      { id: 701, ac_id: 901, ward_code: 'W-01', name: 'Ward #01 Bathinda Urban (Central / Civil Lines)', booths_count: 2 }
    ],
    scoped_tasks: [],
    tasks: [],
    task_assignments: [],
    task_assignment_history: [],
    task_evidence: [],
    task_submissions: [],
    permissions_audit_logs: [],
    audit_logs: []
  };
}

function createP0MockPool(state) {
  const runQuery = async (sql, params = []) => {
    const clean = String(sql || '').replace(/\s+/g, ' ').trim();
    const upper = clean.toUpperCase();

    if (upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK') {
      return { rows: [], rowCount: 0 };
    }
    if (upper.includes('INFORMATION_SCHEMA') || upper.includes('CREATE TABLE') || upper.includes('CREATE INDEX') || upper.includes('ALTER TABLE') || upper.includes('PG_CATALOG')) {
      return { rows: [], rowCount: 0 };
    }

    if (upper.startsWith('SELECT ID FROM CAMPAIGNS LIMIT 1')) {
      return { rows: state.campaigns.slice(0, 1).map(c => ({ id: c.id })), rowCount: state.campaigns.length > 0 ? 1 : 0 };
    }

    if (upper.includes('FROM CAMPAIGNS')) {
      if (upper.includes('WHERE CANDIDATE_ID = ANY')) {
        const ids = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x || '').toLowerCase());
        const rows = state.campaigns.filter(c => ids.includes(String(c.candidate_id || '').toLowerCase()));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE CANDIDATE_ID = $1')) {
        const p0 = String(params[0] || '').toLowerCase();
        const rows = state.campaigns.filter(c => String(c.candidate_id || '').toLowerCase() === p0);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const p0 = String(params[0] || '').toLowerCase();
      const rows = state.campaigns.filter(c =>
        String(c.id).toLowerCase() === p0 ||
        String(c.campaign_code || '').toLowerCase() === p0
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM CANDIDATES')) {
      const p0 = String(params[0] || '');
      const rows = state.candidates.filter(c =>
        String(c.id) === p0 ||
        String(c.user_id) === p0 ||
        String(c.candidate_code) === p0
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM USERS')) {
      if (upper.includes('WHERE ASSIGNED_CANDIDATE_ID = ANY')) {
        const cands = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x || '').toLowerCase());
        const rows = state.users.filter(u => cands.includes(String(u.assigned_candidate_id || '').toLowerCase()));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (Array.isArray(params[0])) {
        const ids = params[0].map(String);
        const email = String(params[1] || '').toLowerCase();
        const rows = state.users.filter(u =>
          ids.includes(String(u.id)) ||
          ids.includes(String(u.user_code || '')) ||
          (email && String(u.email || '').toLowerCase() === email)
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const p0 = String(params[0] || '');
      const p1 = String(params[1] || '');
      const rows = state.users.filter(u =>
        String(u.id) === p0 ||
        String(u.user_code || '') === p0 ||
        String(u.email || '').toLowerCase() === p0.toLowerCase() ||
        (p1 && (String(u.id) === p1 || String(u.user_code || '') === p1 || String(u.email || '').toLowerCase() === p1.toLowerCase()))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM CAMPAIGN_MANAGERS')) {
      const p0 = String(params[0] || '').toLowerCase();
      const p1 = String(params[1] || '').toLowerCase();
      const rows = state.campaign_managers.filter(m =>
        String(m.id).toLowerCase() === p0 ||
        String(m.email || '').toLowerCase() === p0 ||
        (p1 && (String(m.id).toLowerCase() === p1 || String(m.email || '').toLowerCase() === p1))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS') && !upper.includes('FROM SCOPED_TASKS')) {
      if (upper.includes('WHERE ID = $1')) {
        const a = state.campaign_manager_assignments.find(x => String(x.id) === String(params[0]));
        return { rows: a ? [{ ...a }] : [], rowCount: a ? 1 : 0 };
      }
      if (upper.includes('WHERE MANAGER_ID = ANY')) {
        const ids = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(String);
        const rows = state.campaign_manager_assignments.filter(a => ids.includes(String(a.manager_id)) && a.is_active !== false);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE MANAGER_ID = $1')) {
        const rows = state.campaign_manager_assignments.filter(a => String(a.manager_id) === String(params[0]) && a.is_active !== false);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      return { rows: state.campaign_manager_assignments.map(r => ({ ...r })), rowCount: state.campaign_manager_assignments.length };
    }

    if (upper.includes('FROM ELECTORAL_ACS')) {
      const acId = params[0] ? String(params[0]).toLowerCase() : null;
      const acName = params[1] ? String(params[1]).toLowerCase() : null;
      const rows = state.electoral_acs.filter(a =>
        (acId && (String(a.id).toLowerCase() === acId || String(a.ac_code || '').toLowerCase() === acId)) ||
        (acName && String(a.name || '').toLowerCase() === acName)
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM ELECTORAL_WARDS')) {
      const acId = params[0];
      const wId = params[1] ? String(params[1]).toLowerCase() : null;
      const wName = params[2] ? String(params[2]).toLowerCase() : null;
      const rows = state.electoral_wards.filter(w =>
        String(w.ac_id) === String(acId) && (
          (wId && String(w.id).toLowerCase() === wId) ||
          (wName && (String(w.name || '').toLowerCase() === wName || String(w.ward_code || '').toLowerCase() === wName))
        )
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM VOLUNTEERS')) {
      if (upper.includes('WHERE CANDIDATE_ID = ANY')) {
        const cands = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x || '').toLowerCase());
        const rows = state.volunteers.filter(v => cands.includes(String(v.candidate_id || '').toLowerCase()) && v.is_deleted !== true);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const ids = Array.isArray(params[0]) ? params[0].map(String) : params.map(String);
      const rows = state.volunteers.filter(v =>
        ids.includes(String(v.id)) ||
        ids.includes(String(v.volunteer_code || '')) ||
        ids.includes(String(v.user_id || '')) ||
        ids.includes(String(v.email || '').toLowerCase())
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      if (upper.includes('CANDIDATE_ID = ANY($2)')) {
        const targetId = String(params[0] || '').toLowerCase();
        const cands = (Array.isArray(params[1]) ? params[1] : []).map(x => String(x || '').toLowerCase());
        const rows = state.scoped_team_members.filter(m =>
          (String(m.id).toLowerCase() === targetId || String(m.member_id).toLowerCase() === targetId) &&
          cands.includes(String(m.candidate_id || '').toLowerCase())
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('CANDIDATE_ID = ANY($1)')) {
        const cands = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x || '').toLowerCase());
        const rows = state.scoped_team_members.filter(m =>
          cands.includes(String(m.candidate_id || '').toLowerCase()) && m.is_deleted !== true
        );
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const p = params.flat().map(x => String(x || '').toLowerCase());
      const rows = state.scoped_team_members.filter(m =>
        p.includes(String(m.id).toLowerCase()) ||
        p.includes(String(m.member_id).toLowerCase()) ||
        (m.email && p.includes(m.email.toLowerCase()))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.startsWith('INSERT INTO SCOPED_TASKS')) {
      const row = {
        id: params[0],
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
        due_date: params[16],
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
      state.scoped_tasks.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE ID = $1')) {
      const found = state.scoped_tasks.find(t => String(t.id) === String(params[0]));
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (upper.includes('FROM SCOPED_TASKS') && upper.includes('WHERE ID = ANY($1)')) {
      const ids = (params[0] || []).map(String);
      const rows = state.scoped_tasks.filter(t => ids.includes(String(t.id)));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.startsWith('SELECT * FROM SCOPED_TASKS WHERE 1=1')) {
      let rows = [...state.scoped_tasks];
      if (Array.isArray(params[0])) {
        const cands = params[0].map(String);
        rows = rows.filter(r => cands.includes(String(r.candidate_id)));
      }
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.startsWith('INSERT INTO TASKS')) {
      const row = {
        id: state.nextTaskId++,
        task_code: params[0],
        candidate_id: params[1],
        campaign_id_str: params[2],
        title: params[3],
        description: params[4],
        assigned_to: params[5],
        priority: params[6],
        status: params[7],
        due_date: params[8],
        deadline: params[9],
        briefing_notes: params[10],
        ac_id: params[17],
        ac_name: params[18],
        ward_id: params[19],
        ward: params[20],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.tasks.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.includes('FROM TASKS') && !upper.includes('FROM TASK_')) {
      if (upper.includes('WHERE ASSIGNED_TO = ANY')) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: state.tasks.map(r => ({ ...r })), rowCount: state.tasks.length };
    }

    if (upper.startsWith('SELECT * FROM TASK_ASSIGNMENTS') || upper.includes('FROM TASK_ASSIGNMENTS')) {
      if (upper.includes('WHERE TASK_SOURCE = $1 AND TASK_ID = ANY($2)')) {
        const src = params[0];
        const tids = (params[1] || []).map(String);
        const rows = state.task_assignments.filter(a => a.task_source === src && tids.includes(String(a.task_id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE TASK_SOURCE = $1 AND TASK_ID = $2')) {
        const src = params[0];
        const tid = String(params[1]);
        const rows = state.task_assignments.filter(a => a.task_source === src && String(a.task_id) === tid);
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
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
      return { rows: state.task_assignments.map(r => ({ ...r })), rowCount: state.task_assignments.length };
    }

    if (upper.startsWith('INSERT INTO TASK_ASSIGNMENTS')) {
      const row = {
        id: params[0],
        task_source: params[1],
        task_id: String(params[2]),
        candidate_id: params[3],
        campaign_id: params[4],
        assignment_id: params[5],
        manager_id: params[6],
        volunteer_id: params[7],
        volunteer_user_id: params[8],
        volunteer_name: params[9],
        volunteer_email: params[10],
        volunteer_role: params[11],
        status: params[12],
        progress_pct: params[13],
        completed_metric: params[14],
        operational_scope: params[15],
        assigned_by: params[16],
        assigned_by_role: params[17],
        notes: params[18],
        is_active: true,
        assigned_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.task_assignments.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.startsWith('INSERT INTO TASK_ASSIGNMENT_HISTORY')) {
      const row = {
        id: state.task_assignment_history.length + 1,
        task_assignment_id: params[0],
        task_source: params[1],
        task_id: String(params[2]),
        action: params[3],
        actor_id: params[4],
        actor_role: params[5],
        previous_status: params[6],
        new_status: params[7],
        created_at: new Date().toISOString()
      };
      state.task_assignment_history.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.includes('FROM TASK_EVIDENCE') || upper.includes('FROM TASK_SUBMISSIONS')) {
      return { rows: [], rowCount: 0 };
    }

    if (upper.startsWith('INSERT INTO PERMISSIONS_AUDIT_LOGS') || upper.startsWith('INSERT INTO AUDIT_LOGS')) {
      return { rows: [], rowCount: 1 };
    }

    return { rows: [], rowCount: 0 };
  };

  return {
    query: runQuery,
    connect: async () => ({
      query: runQuery,
      release: () => {}
    })
  };
}

async function runSuite() {
  console.log('=== VOTERISE P0 Candidate Mandate Campaign Authorization & Propagation Suite ===');
  await verifyReadOnlyLiveNeonResolution();

  const state = createP0MockState();
  const pool = createP0MockPool(state);

  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(pool));
  registerCampaignGovernanceRoutes(app, pool);
  registerTaskAssignmentRoutes(app, pool);
  registerVolunteerDashboardRoutes(app, { getDbPool: () => pool });

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const tokens = {
    azzu: signToken({
      id: 'usr_cand_1794062171646_1704fb',
      dbId: 13067,
      userCode: 'usr_cand_1794062171646_1704fb',
      candidateId: 'cand_1794062171646_1704fb',
      campaignId: '4',
      role: 'candidate',
      email: 'aazuo007@gmail.com',
      name: 'Azzu Bedi',
      constituencyName: 'Bathinda Urban',
      tokenVersion: 1
    }),
    vikram: signToken({
      id: 'usr-cand-vikram-001',
      dbId: 13001,
      userCode: 'usr-cand-vikram-001',
      candidateId: 'cand-001',
      campaignId: '3',
      role: 'candidate',
      email: 'vikram@voterise.in',
      name: 'Vikramaditya Roy',
      constituencyName: 'Varanasi',
      tokenVersion: 1
    }),
    unprov: signToken({
      id: 'usr_cand_unprovisioned_999',
      dbId: 13999,
      userCode: 'usr_cand_unprovisioned_999',
      candidateId: 'cand_unprovisioned_999',
      role: 'candidate',
      email: 'unprov@voterise.in',
      name: 'Unprovisioned Candidate',
      constituencyName: 'Bathinda Urban',
      tokenVersion: 1
    }),
    multiCamp: signToken({
      id: 'usr_cand_multicamp_888',
      dbId: 13888,
      userCode: 'usr_cand_multicamp_888',
      candidateId: 'cand_multicamp_888',
      role: 'candidate',
      email: 'multicamp@voterise.in',
      name: 'Multi Campaign Candidate',
      constituencyName: 'Bathinda Urban',
      tokenVersion: 1
    }),
    amanCM: signToken({
      id: 'cm-1789933293987',
      dbId: 13100,
      userCode: 'cm-1789933293987',
      assignedCandidateId: 'usr_cand_1794062171646_1704fb',
      role: 'campaign_manager',
      email: 'amank@voterise.in',
      name: 'Aman K',
      tokenVersion: 1
    }),
    vol1: signToken({
      id: 'vol-bth-1',
      dbId: 13201,
      userCode: 'vol-bth-1',
      assignedCandidateId: 'cand_1794062171646_1704fb',
      role: 'volunteer',
      email: 'volbth1@voterise.in',
      name: 'Booth Vol 1',
      tokenVersion: 1
    })
  };

  async function req(url, { method = 'GET', token, body } = {}) {
    const res = await fetch(`${baseUrl}${url}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { json = { raw: text }; }
    return { status: res.status, json };
  }

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      failed++;
    }
  }

  const baseMandateBody = {
    title: 'BATCH4 SMOKE TEST 01 – Multi-Volunteer Ward Survey & Individual Progress Verification',
    description: 'Verify multi-volunteer mandate distribution and progress isolation.',
    managerId: 'cm-1789933293987',
    assignedManagerId: 'cm-1789933293987',
    assignedManagerName: 'Aman K',
    managerDesignation: 'Campaign Manager',
    state: 'Punjab',
    district: 'Bathinda',
    pc: 'Bathinda',
    ac: 'Bathinda Urban',
    acId: 901,
    zone: 'Ward #01 Bathinda Urban (Central / Civil Lines)',
    zoneId: 701,
    operationalScope: 'Bathinda Urban → Ward #01 Bathinda Urban (Central / Civil Lines)',
    boothsRelated: '2 booths in Ward #01',
    priority: 'High',
    startDate: '2026-11-21',
    dueDate: '2026-11-29'
  };

  try {
    await test('P0-01. Frontend buildCandidateProfileFromUser & createCandidateTaskForCM preserve verified campaignId ("4") and never fabricate camp-<userCode>', async () => {
      const profile = buildCandidateProfileFromUser({
        id: 'usr_cand_1794062171646_1704fb',
        dbId: 13067,
        candidateId: 'cand_1794062171646_1704fb',
        campaignId: '4',
        name: 'Azzu Bedi',
        role: 'candidate',
        email: 'aazuo007@gmail.com',
        constituencyName: 'Bathinda Urban'
      });
      assert.equal(profile.id, 'usr_cand_1794062171646_1704fb');
      assert.equal(profile.candidateId, 'cand_1794062171646_1704fb');
      assert.equal(profile.campaignId, '4');

      // Simulate browser localStorage + fetch for createCandidateTaskForCM
      const store = new Map();
      store.set('campaign_os_token', tokens.azzu);
      store.set('campaign_os_current_user', JSON.stringify({
        id: 'usr_cand_1794062171646_1704fb',
        dbId: 13067,
        candidateId: 'cand_1794062171646_1704fb',
        campaignId: '4',
        role: 'candidate',
        name: 'Azzu Bedi',
        email: 'aazuo007@gmail.com'
      }));
      globalThis.localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k)
      };

      const origFetch = globalThis.fetch;
      let capturedPayload = null;
      globalThis.fetch = async (url, init) => {
        if (String(url).startsWith('/api/candidate/tasks')) {
          capturedPayload = JSON.parse(init.body);
          return origFetch(`${baseUrl}${url}`, init);
        }
        return origFetch(url, init);
      };

      try {
        const created = await createCandidateTaskForCM('usr_cand_1794062171646_1704fb', {
          ...baseMandateBody,
          title: 'Frontend Propagated Campaign ID Task'
        });
        assert.equal(capturedPayload.campaignId, '4', 'Frontend MUST send canonical campaignId "4" instead of camp-usr_cand_...');
        assert.notEqual(capturedPayload.campaignId, 'camp-usr_cand_1794062171646_1704fb');
        assert.equal(capturedPayload.candidateId, 'usr_cand_1794062171646_1704fb');
        assert.equal(created.campaignId, '4');

        // When session user has NO campaignId, frontend MUST omit campaignId instead of inventing camp-<candId>
        store.set('campaign_os_token', tokens.unprov);
        store.set('campaign_os_current_user', JSON.stringify({
          id: 'usr_cand_unprovisioned_999',
          candidateId: 'cand_unprovisioned_999',
          role: 'candidate',
          name: 'Unprovisioned Candidate'
        }));
        capturedPayload = null;
        await assert.rejects(
          () => createCandidateTaskForCM('usr_cand_unprovisioned_999', { ...baseMandateBody, managerId: undefined, assignedManagerId: undefined }),
          /No campaign exists/
        );
        assert.equal(capturedPayload.campaignId, undefined, 'Frontend MUST omit campaignId rather than fabricating camp-<candId>');
      } finally {
        globalThis.fetch = origFetch;
        delete globalThis.localStorage;
      }
    });

    await test('P0-02. Azzu Bedi sends campaignId "4" -> 201 and persists canonical "4" in scoped_tasks & tasks', async () => {
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          candidateId: 'usr_cand_1794062171646_1704fb',
          campaignId: '4'
        }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.data.campaignId, '4');
      const st = state.scoped_tasks.find(t => t.id === res.json.id);
      const lt = state.tasks.find(t => t.task_code === res.json.id);
      assert.equal(st.campaign_id, '4');
      assert.equal(lt.campaign_id_str, '4');

      const getRes = await req('/api/candidate/tasks?campaignId=4', { token: tokens.azzu });
      assert.equal(getRes.status, 200);
    });

    await test('P0-03. Azzu Bedi sends campaign_code "camp-cand_1794062171646_1704fb" -> 201 and persists canonical "4"', async () => {
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          candidateId: 'cand_1794062171646_1704fb',
          campaignId: 'camp-cand_1794062171646_1704fb'
        }
      });
      assert.equal(res.status, 201);
      const st = state.scoped_tasks.find(t => t.id === res.json.id);
      const lt = state.tasks.find(t => t.task_code === res.json.id);
      assert.equal(st.campaign_id, '4');
      assert.equal(lt.campaign_id_str, '4');
    });

    await test('P0-04. Azzu Bedi sends user-code alias "camp-usr_cand_1794062171646_1704fb" -> resolves verified DB campaign "4" (never stores alias)', async () => {
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          candidateId: 'usr_cand_1794062171646_1704fb',
          campaignId: 'camp-usr_cand_1794062171646_1704fb'
        }
      });
      assert.equal(res.status, 201);
      const st = state.scoped_tasks.find(t => t.id === res.json.id);
      const lt = state.tasks.find(t => t.task_code === res.json.id);
      assert.equal(st.campaign_id, '4', 'Must persist canonical DB ID "4", not synthetic alias');
      assert.equal(lt.campaign_id_str, '4');

      // Assigned CM Aman K also succeeds cleanly against DB campaign "4"
      const cmRes = await req('/api/campaign-managers/scoped-tasks', {
        method: 'POST',
        token: tokens.amanCM,
        body: {
          ...baseMandateBody,
          campaignId: 'camp-usr_cand_1794062171646_1704fb',
          volunteerIds: ['vol-bth-1']
        }
      });
      assert.equal(cmRes.status, 201);
      const cmSt = state.scoped_tasks.find(t => t.id === cmRes.json.id);
      assert.equal(cmSt.campaign_id, '4');
    });

    await test('P0-05. Unprovisioned candidate sending "camp-usr_cand_..." or "camp-cand_..." fails closed with 403 FORBIDDEN_CAMPAIGN_ACCESS', async () => {
      const beforeScoped = state.scoped_tasks.length;
      const r1 = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.unprov,
        body: {
          title: 'Unprovisioned Alias Attempt 1',
          dueDate: '2026-11-29',
          candidateId: 'usr_cand_unprovisioned_999',
          campaignId: 'camp-usr_cand_unprovisioned_999'
        }
      });
      assert.equal(r1.status, 403);
      assert.equal(r1.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

      const r2 = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.unprov,
        body: {
          title: 'Unprovisioned Alias Attempt 2',
          dueDate: '2026-11-29',
          candidateId: 'cand_unprovisioned_999',
          campaignId: 'camp-cand_unprovisioned_999'
        }
      });
      assert.equal(r2.status, 403);
      assert.equal(r2.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');
      assert.equal(state.scoped_tasks.length, beforeScoped);
    });

    await test('P0-06. Cross-candidate campaign IDs ("3", "camp-cand-001", "camp-usr-cand-vikram-001") return 403 FORBIDDEN_CAMPAIGN_ACCESS', async () => {
      for (const foreignCamp of ['3', 'camp-cand-001', 'camp-usr-cand-vikram-001']) {
        const postRes = await req('/api/candidate/tasks', {
          method: 'POST',
          token: tokens.azzu,
          body: {
            ...baseMandateBody,
            campaignId: foreignCamp
          }
        });
        assert.equal(postRes.status, 403, `POST with foreign campaign ${foreignCamp} must return 403`);
        assert.equal(postRes.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

        const getRes = await req(`/api/candidate/tasks?campaignId=${encodeURIComponent(foreignCamp)}`, {
          token: tokens.azzu
        });
        assert.equal(getRes.status, 403, `GET with foreign campaign ${foreignCamp} must return 403`);
        assert.equal(getRes.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');
      }
    });

    await test('P0-07. Nonexistent / bogus / display-name campaign references return 403 FORBIDDEN_CAMPAIGN_ACCESS', async () => {
      for (const badCamp of ['camp-does-not-exist', '99999', 'Azzu Bedi', 'Bathinda Urban']) {
        const res = await req('/api/candidate/tasks', {
          method: 'POST',
          token: tokens.azzu,
          body: {
            ...baseMandateBody,
            campaignId: badCamp
          }
        });
        assert.equal(res.status, 403, `Nonexistent campaign ${badCamp} must return 403`);
        assert.equal(res.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');
      }
    });

    await test('P0-08. Missing campaignId: unprovisioned -> 409 CAMPAIGN_MISSING; multi-campaign -> 403 ambiguous; Azzu -> resolves "4"', async () => {
      const beforeScoped = state.scoped_tasks.length;
      const rUnprov = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.unprov,
        body: {
          title: 'Missing Campaign Unprovisioned',
          dueDate: '2026-11-29'
        }
      });
      assert.equal(rUnprov.status, 409);
      assert.equal(rUnprov.json.code, 'CAMPAIGN_MISSING');
      assert.equal(state.scoped_tasks.length, beforeScoped);

      const rMulti = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.multiCamp,
        body: {
          title: 'Ambiguous Multi Campaign',
          dueDate: '2026-11-29'
        }
      });
      assert.equal(rMulti.status, 403);
      assert.equal(rMulti.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

      const rMultiAlias = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.multiCamp,
        body: {
          title: 'Ambiguous Multi Campaign Alias',
          dueDate: '2026-11-29',
          campaignId: 'camp-cand_multicamp_888'
        }
      });
      assert.equal(rMultiAlias.status, 403);
      assert.equal(rMultiAlias.json.code, 'FORBIDDEN_CAMPAIGN_ACCESS');

      const rAzzuOmit = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          title: 'Azzu Omitted Campaign Resolves Canonical 4'
        }
      });
      assert.equal(rAzzuOmit.status, 201);
      assert.equal(state.scoped_tasks.find(t => t.id === rAzzuOmit.json.id).campaign_id, '4');
    });

    await test('P0-09. Unassigned manager target fails closed with 403 FORBIDDEN_MANAGER_ACCESS', async () => {
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          campaignId: '4',
          managerId: 'cm-foreign-999',
          assignedManagerId: 'cm-foreign-999'
        }
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.code, 'FORBIDDEN_MANAGER_ACCESS');
    });

    await test('P0-10. Cross-candidate volunteer in volunteerIds fails closed with 403 and zero partial inserts', async () => {
      const beforeScoped = state.scoped_tasks.length;
      const beforeAsg = state.task_assignments.length;
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          campaignId: '4',
          volunteerIds: ['vol-bth-1', 'vol-vik-1']
        }
      });
      assert.equal(res.status, 403);
      assert.equal(state.scoped_tasks.length, beforeScoped);
      assert.equal(state.task_assignments.length, beforeAsg);
    });

    await test('P0-11. Valid Azzu Bedi mandate with 3 volunteers persists canonical campaign_id "4", 3 task_assignments, history, and volunteer visibility', async () => {
      const res = await req('/api/candidate/tasks', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          ...baseMandateBody,
          campaignId: '4',
          volunteerIds: ['vol-bth-1', 'vol-bth-2', 'vol-bth-3']
        }
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.success, true);

      const taskId = res.json.id;
      const st = state.scoped_tasks.find(t => t.id === taskId);
      const lt = state.tasks.find(t => t.task_code === taskId);
      assert.equal(st.campaign_id, '4');
      assert.equal(lt.campaign_id_str, '4');

      const asgs = state.task_assignments.filter(a => a.task_source === 'scoped_tasks' && a.task_id === taskId);
      assert.equal(asgs.length, 3);
      assert.ok(asgs.every(a => String(a.campaign_id) === '4'));

      const hist = state.task_assignment_history.filter(h => h.task_source === 'scoped_tasks' && h.task_id === taskId);
      assert.equal(hist.length, 3);

      const volTasksRes = await req('/api/volunteer/tasks', { token: tokens.vol1 });
      assert.equal(volTasksRes.status, 200);
      const found = (volTasksRes.json.tasks || []).find(t => String(t.id) === String(taskId));
      assert.ok(found, 'Volunteer 1 must see the assigned mandate');
      assert.ok(
        found.myAssignment.volunteerId === 'vol-bth-1' ||
        found.myAssignment.volunteerId === 'stm-bth-1' ||
        found.myAssignment.scopedMemberId === 'stm-bth-1',
        'myAssignment must match Volunteer 1 identity'
      );
    });
  } finally {
    server.close();
  }

  console.log(`\nP0 SUITE RESULT: ${passed}/${passed + failed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runSuite().catch(err => {
  console.error('Fatal P0 suite error:', err);
  process.exit(1);
});
