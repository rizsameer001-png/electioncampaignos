// scripts/test-campaign-setup-wizard.mjs
// VOTERISE — Prompt 4: Campaign Setup Wizard Verification & Regression Suite
// 1) Strict Read-Only Live Neon Verification for Azzu Bedi (Campaign ID 4, AC 1196) — ZERO mutations
// 2) Deterministic 10-Gate Evaluator Unit Tests (COMPLETE / PARTIAL / INCOMPLETE / BLOCKED)
// 3) Isolated Express + Real JWT + In-Memory Mock PostgreSQL Endpoint Integration Tests

import 'dotenv/config';
import assert from 'assert/strict';
import express from 'express';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import { registerCampaignGovernanceRoutes } from '../src/server/campaignGovernanceRoutes.js';
import { registerCampaignCommunicationsRoutes } from '../src/server/campaignCommunicationsRoutes.js';
import {
  GATE_STATUS,
  evaluateCampaignSetupGates,
  isPlaceholderPhone,
  isTestVolunteerRecord,
  isCommunicationConfigReady,
  getEciStatutoryLimit
} from '../src/utils/setupWizardEngine.js';

const { Pool } = pg;

// ============================================================================
// PART 1: STRICT READ-ONLY LIVE NEON VERIFICATION (SELECT ONLY, ZERO WRITES)
// ============================================================================
async function verifyReadOnlyLiveNeonAzzuSetup() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON READ-ONLY] Skipped (DATABASE_URL not set).');
    return;
  }

  const rawPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  // Safety guard: reject any non-SELECT query so live Neon can NEVER be mutated
  const readOnlyQuery = async (sql, params = []) => {
    const firstWord = String(sql || '').trim().split(/\s+/)[0].toUpperCase();
    if (firstWord !== 'SELECT' && firstWord !== 'WITH') {
      throw new Error(`READ-ONLY GUARD BLOCKED NON-SELECT SQL: ${firstWord}`);
    }
    return rawPool.query(sql, params);
  };

  try {
    console.log('\n[PART 1] Live Neon Read-Only Evaluation for Azzu Bedi (Campaign 4, AC 1196)...');
    const candId = 'cand_1794062171646_1704fb';
    const userCode = 'usr_cand_1794062171646_1704fb';
    const ownershipIds = [candId, userCode, '13067', 'CAND-BTH-01'];

    const [
      candRes,
      userRes,
      campRes,
      acRes,
      wardCountRes,
      boothsRes,
      votersRes,
      cmaRes,
      stmRes,
      volRes,
      foreignWardRes,
      objRes,
      stratObjRes,
      milRes,
      budgetRes,
      expRes,
      progRes,
      commCfgRes,
      commDispRes
    ] = await Promise.all([
      readOnlyQuery(`SELECT * FROM candidates WHERE id = $1 LIMIT 1;`, [candId]),
      readOnlyQuery(`SELECT id, user_code, name, email, phone, avatar_url, party_affiliation, state, constituency_name FROM users WHERE user_code = $1 OR id = 13067 LIMIT 1;`, [userCode]),
      readOnlyQuery(`SELECT * FROM campaigns WHERE id = 4 LIMIT 1;`, []),
      readOnlyQuery(
        `SELECT a.*, p.name as pc_name, p.pc_number, p.pc_code, d.name as district_name, s.name as state_name
         FROM electoral_acs a
         LEFT JOIN electoral_pcs p ON a.pc_id = p.id
         LEFT JOIN electoral_districts d ON a.district_id = d.id
         LEFT JOIN electoral_states s ON a.state_id = s.id
         WHERE a.id = 1196 LIMIT 1;`,
        []
      ),
      readOnlyQuery(`SELECT COUNT(*)::int AS total FROM electoral_wards WHERE ac_id = 1196;`, []),
      readOnlyQuery(`SELECT b.id, b.booth_code, b.booth_number, b.name, b.ward_id, b.total_voters, b.is_sensitive, b.blo_name FROM electoral_booths b WHERE b.ac_id = 1196 ORDER BY b.booth_number ASC;`, []),
      readOnlyQuery(`SELECT COUNT(*)::int AS total FROM voters WHERE constituency_id = 1196 OR LOWER(COALESCE(assembly_name,'')) = 'bathinda urban' OR campaign_id = 4;`, []),
      readOnlyQuery(
        `SELECT cma.*, cm.name as manager_name, cm.email as manager_email, cm.phone as manager_phone
         FROM campaign_manager_assignments cma
         JOIN campaign_managers cm ON cma.manager_id = cm.id
         WHERE cma.candidate_id = ANY($1::text[]);`,
        [ownershipIds]
      ),
      readOnlyQuery(
        `SELECT id, member_id, manager_id, name, email, phone, role, tier_level, ward, assigned_wards, assigned_booth_id, assigned_booths, status
         FROM scoped_team_members
         WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false);`,
        [ownershipIds]
      ),
      readOnlyQuery(
        `SELECT DISTINCT ON (id) id, name, email, phone, ward, assigned_booth as booth, status
         FROM volunteers
         WHERE candidate_id = ANY($1::text[]) AND (is_deleted IS NULL OR is_deleted = false)
         ORDER BY id, created_at DESC;`,
        [ownershipIds]
      ),
      readOnlyQuery(`SELECT LOWER(name) AS wname, LOWER(COALESCE(ward_code,'')) AS wcode FROM electoral_wards WHERE ac_id != 1196;`, []),
      readOnlyQuery(`SELECT * FROM campaign_objectives WHERE candidate_id = ANY($1::text[]) OR campaign_id = 4;`, [ownershipIds]),
      readOnlyQuery(`SELECT objective_id, title, measurable_target, target_date, responsible_name, status FROM strategic_objectives WHERE candidate_id = ANY($1::text[]);`, [ownershipIds]),
      readOnlyQuery(`SELECT COUNT(*)::int AS total FROM strategic_milestones WHERE candidate_id = ANY($1::text[]);`, [ownershipIds]),
      readOnlyQuery(`SELECT id, total_budget, status FROM campaign_budgets WHERE campaign_id = 4 OR candidate_id = ANY($1::text[]) ORDER BY id DESC LIMIT 1;`, [ownershipIds]),
      readOnlyQuery(
        `SELECT
           COALESCE(SUM(CASE WHEN COALESCE(approval_status, status, 'Approved') = 'Approved' THEN amount ELSE 0 END), 0)::numeric AS approved_total,
           COALESCE(SUM(CASE WHEN COALESCE(approval_status, status) IN ('Submitted', 'Draft', 'Pending') THEN amount ELSE 0 END), 0)::numeric AS pending_total
         FROM expenses WHERE campaign_id = 4 OR candidate_id = ANY($1::text[]);`,
        [ownershipIds]
      ),
      readOnlyQuery(
        `SELECT p.id, p.name, p.status, p.program_date,
                COALESCE(va_stats.assigned_count, 0) AS assigned_volunteers_count,
                COALESCE(pu_stats.updates_count, 0) AS progress_updates_count
         FROM campaign_programs p
         LEFT JOIN LATERAL (
           SELECT COUNT(*) FILTER (WHERE status != 'Removed')::int AS assigned_count
           FROM campaign_program_volunteer_assignments WHERE program_id = p.id
         ) va_stats ON true
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS updates_count
           FROM campaign_program_progress_updates WHERE program_id = p.id
         ) pu_stats ON true
         WHERE p.candidate_id = ANY($1::text[]) OR p.campaign_id = 4;`,
        [ownershipIds]
      ),
      readOnlyQuery(`SELECT id, provider_name, route, sender_id, dlt_entity_id, whatsapp_mode, is_active, (auth_key IS NOT NULL AND TRIM(auth_key) <> '') AS has_auth_key FROM campaign_communication_configs WHERE candidate_id = ANY($1::text[]) OR campaign_id = 4 LIMIT 1;`, [ownershipIds]),
      readOnlyQuery(`SELECT COUNT(*)::int AS total FROM communication_dispatches WHERE candidate_id = ANY($1::text[]) OR campaign_id = 4;`, [ownershipIds])
    ]);

    const candRow = candRes.rows[0];
    const candUserRow = userRes.rows[0];
    const campRow = campRes.rows[0];
    const acRow = acRes.rows[0];
    assert.ok(candRow && candUserRow && campRow && acRow, 'Azzu Bedi master records must exist in live Neon');
    assert.equal(candUserRow.phone, '+91 98776 00821');
    assert.equal(candUserRow.email, 'aazuo007@gmail.com');

    const electoralContext = {
      acId: Number(acRow.id),
      acNumber: Number(acRow.ac_number),
      acCode: acRow.ac_code,
      acName: acRow.name,
      pcId: Number(acRow.pc_id),
      pcName: acRow.pc_name,
      districtId: Number(acRow.district_id),
      districtName: acRow.district_name,
      stateId: Number(acRow.state_id),
      stateName: acRow.state_name
    };

    // Team scope check (mirrors campaignGovernanceRoutes.js)
    const cmaRows = cmaRes.rows || [];
    const stmMgrRows = (stmRes.rows || []).filter(s => ['campaign_manager', 'manager', 'cm'].includes(String(s.role || '').toLowerCase()) || s.tier_level === 1);
    const matchedStmIds = new Set();
    let nullConstituencyIdCount = 0;
    let missingAssignmentRowCount = 0;
    const crossAcManagers = new Set();
    let activeManagersCount = 0;
    let activeAssignmentsCount = 0;
    let validConstituencyScopeCount = 0;
    let pendingOrInactiveCount = 0;

    for (const cma of cmaRows) {
      const mStm = stmMgrRows.find(s => !matchedStmIds.has(s.id) && (s.member_id === cma.manager_id || s.manager_id === cma.manager_id || (s.email && cma.manager_email && s.email.toLowerCase() === cma.manager_email.toLowerCase())));
      if (mStm) matchedStmIds.add(mStm.id);
      const stLower = String(cma.status || '').toLowerCase();
      const isAct = cma.is_active !== false && !['pending', 'inactive', 'suspended', 'rejected'].includes(stLower);
      if (isAct) {
        activeManagersCount++;
        activeAssignmentsCount++;
      } else {
        pendingOrInactiveCount++;
      }
      if (!cma.constituency_id) nullConstituencyIdCount++;
      let hasForeignGeo = false;
      if (mStm) {
        const wStr = String(mStm.ward || mStm.assigned_wards || '').toLowerCase();
        const bStr = String(mStm.assigned_booth_id || mStm.assigned_booths || '').toLowerCase();
        if (wStr.includes('aminabad') || wStr.includes('hazratganj') || bStr.includes('lko')) {
          hasForeignGeo = true;
          crossAcManagers.add(mStm.id);
        }
      }
      if (isAct && !hasForeignGeo && String(cma.constituency_name || '').toLowerCase().includes('bathinda')) {
        validConstituencyScopeCount++;
      }
    }
    for (const stm of stmMgrRows) {
      if (matchedStmIds.has(stm.id)) continue;
      missingAssignmentRowCount++;
      const isAct = String(stm.status || 'active').toLowerCase() === 'active';
      if (isAct) activeManagersCount++;
      else pendingOrInactiveCount++;
      const wStr = String(stm.ward || stm.assigned_wards || '').toLowerCase();
      const bStr = String(stm.assigned_booth_id || stm.assigned_booths || '').toLowerCase();
      if (wStr.includes('aminabad') || wStr.includes('hazratganj') || bStr.includes('lko')) {
        crossAcManagers.add(stm.id);
      } else if (isAct) {
        validConstituencyScopeCount++;
      }
    }

    // Volunteer check (mirrors campaignGovernanceRoutes.js)
    const foreignWardNames = new Set((foreignWardRes.rows || []).flatMap(r => [r.wname, r.wcode]).filter(Boolean));
    const verifiedVolRows = [];
    let placeholderPhoneCount = 0;
    let testRecordsCount = 0;
    let foreignScopeCount = 0;
    let pendingVolCount = 0;

    for (const v of (volRes.rows || [])) {
      const isAct = ['active', 'approved'].includes(String(v.status || '').toLowerCase());
      const isTest = isTestVolunteerRecord(v);
      const isDummy = isPlaceholderPhone(v.phone);
      const wL = String(v.ward || '').toLowerCase();
      const bL = String(v.booth || '').toLowerCase();
      const isForeign = Boolean((wL && foreignWardNames.has(wL)) || bL.includes('lko') || wL.includes('aminabad') || wL.includes('hazratganj'));
      if (!isAct) pendingVolCount++;
      if (isTest) testRecordsCount++;
      else if (isDummy) placeholderPhoneCount++;
      if (isForeign) foreignScopeCount++;
      if (isAct && !isTest && !isDummy && !isForeign) verifiedVolRows.push(v);
    }

    // Booth operational coverage
    const verifiedPersonnel = [];
    for (const v of verifiedVolRows) {
      if (v.booth) verifiedPersonnel.push({ name: v.name, boothRef: String(v.booth).trim() });
    }
    for (const s of (stmRes.rows || [])) {
      if (!['active', 'approved'].includes(String(s.status || '').toLowerCase())) continue;
      if (isTestVolunteerRecord(s)) continue;
      const bRef = String(s.assigned_booth_id || '').trim();
      if (!bRef) continue;
      if (isPlaceholderPhone(s.phone) && verifiedVolRows.every(v => v.name !== s.name)) continue;
      const key = `${String(s.name || '').toLowerCase()}::${bRef.toLowerCase()}`;
      if (!verifiedPersonnel.some(p => `${p.name.toLowerCase()}::${p.boothRef.toLowerCase()}` === key)) {
        verifiedPersonnel.push({ name: s.name, boothRef: bRef });
      }
    }

    let wardMappedCount = 0;
    let bloMappedCount = 0;
    let boothElectorsTotal = 0;
    let activeBooths = 0;
    let weakBooths = 0;
    let inactiveBooths = 0;
    for (const b of boothsRes.rows) {
      if (b.ward_id) wardMappedCount++;
      if (b.blo_name) bloMappedCount++;
      boothElectorsTotal += Number(b.total_voters || 0);
      const assignees = verifiedPersonnel.filter(p => {
        const ref = p.boothRef.toLowerCase();
        return ref === String(b.id) || ref === String(b.booth_code || '').toLowerCase() || ref === String(b.booth_number);
      });
      if (assignees.length >= 2 && !b.is_sensitive) activeBooths++;
      else if (assignees.length >= 1) weakBooths++;
      else inactiveBooths++;
    }

    const bRow = budgetRes.rows?.[0] || null;
    let allocationsCount = 0;
    let totalAllocated = 0;
    if (bRow) {
      const aRes = await readOnlyQuery(`SELECT COUNT(*)::int AS cnt, COALESCE(SUM(allocated_amount),0)::numeric AS total_alloc FROM campaign_budget_allocations WHERE budget_id = $1;`, [bRow.id]);
      allocationsCount = Number(aRes.rows?.[0]?.cnt || 0);
      totalAllocated = Number(aRes.rows?.[0]?.total_alloc || 0);
    }

    const persistedObjectives = [
      ...(objRes.rows || []).map(o => ({ id: o.id, title: o.title, target: o.target_label, owner: o.owner_name, deadline: o.deadline, status: o.status })),
      ...(stratObjRes.rows || []).map(o => ({
        id: o.objective_id,
        title: o.title,
        target: o.measurable_target,
        owner: o.responsible_name,
        deadline: o.target_date ? new Date(o.target_date).toISOString().slice(0, 10) : '',
        status: o.status
      }))
    ];

    const todayIso = new Date().toISOString().slice(0, 10);
    const progs = progRes.rows || [];
    const programMetrics = {
      programsTotal: progs.length,
      programsCompleted: progs.filter(p => p.status === 'Completed').length,
      programsInProgress: progs.filter(p => p.status === 'In Progress').length,
      programsScheduled: progs.filter(p => p.status === 'Scheduled').length,
      programsCancelled: progs.filter(p => p.status === 'Cancelled').length,
      programsOverdue: progs.filter(p => ['Scheduled', 'In Progress'].includes(p.status) && p.program_date && new Date(p.program_date).toISOString().slice(0, 10) < todayIso).length,
      programsWithVolunteers: progs.filter(p => Number(p.assigned_volunteers_count || 0) > 0).length,
      programsWithUpdates: progs.filter(p => Number(p.progress_updates_count || 0) > 0).length
    };

    const evaluation = evaluateCampaignSetupGates({
      campaign: campRow,
      candidate: candRow,
      candidateUser: candUserRow,
      electoralContext,
      constituencyMetrics: {
        totalWards: Number(wardCountRes.rows[0].total),
        totalBooths: boothsRes.rows.length,
        boothElectorsTotal,
        ingestedVotersCount: Number(votersRes.rows[0].total)
      },
      teamSummary: {
        totalLinkedManagers: cmaRows.length + stmMgrRows.filter(s => !matchedStmIds.has(s.id)).length,
        activeManagersCount,
        activeAssignmentsCount,
        validConstituencyScopeCount,
        crossAcMismatchCount: crossAcManagers.size,
        nullConstituencyIdCount,
        missingAssignmentRowCount,
        pendingOrInactiveCount
      },
      boothMetrics: {
        totalBooths: boothsRes.rows.length,
        mappedBoothsCount: boothsRes.rows.length,
        wardMappedCount,
        bloMappedCount,
        coveredBooths: activeBooths + weakBooths,
        activeBooths,
        weakBooths,
        inactiveBooths
      },
      volunteerMetrics: {
        totalRows: (volRes.rows || []).length,
        verifiedCount: verifiedVolRows.length,
        placeholderPhoneCount,
        testRecordsCount,
        foreignScopeCount,
        pendingOrInactiveCount: pendingVolCount
      },
      objectives: persistedObjectives,
      milestonesCount: Number(milRes.rows[0].total),
      budgetMetrics: {
        budgetTotal: bRow ? Number(bRow.total_budget) : 0,
        budgetStatus: bRow?.status || null,
        hasMasterBudgetRow: Boolean(bRow),
        allocationsCount,
        totalAllocated,
        approvedSpent: Number(expRes.rows[0].approved_total),
        pendingSpent: Number(expRes.rows[0].pending_total),
        eciStatutoryLimit: getEciStatutoryLimit(campRow.election_type || candRow.election_type)
      },
      programMetrics,
      communicationConfig: commCfgRes.rows[0] || null,
      dispatchesCount: Number(commDispRes.rows[0].total)
    });

    console.log(`  Setup Progress: ${evaluation.setupProgress}% | Summary:`, JSON.stringify(evaluation.summary));
    for (const g of evaluation.setupSteps) {
      console.log(`  Gate ${String(g.id).padStart(2, '0')} [${g.name.padEnd(13)}] => ${g.gateStatus.padEnd(10)} (${String(g.completionPct).padStart(3)}%) | ${g.description}`);
      if (g.missingItems.length) console.log(`      Missing : ${g.missingItems.join(' | ')}`);
      if (g.warnings.length) console.log(`      Warnings: ${g.warnings.join(' | ')}`);
    }

    assert.ok(evaluation.setupProgress < 100, 'Live Neon Azzu Bedi setup must honestly evaluate < 100% until gaps are closed');
    assert.equal(evaluation.setupSteps.find(g => g.key === 'constituency').gateStatus, GATE_STATUS.COMPLETE);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'team').gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'booths').gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'volunteers').gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'objectives').gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'budget').gateStatus, GATE_STATUS.COMPLETE);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'programs').gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(evaluation.setupSteps.find(g => g.key === 'communication').gateStatus, GATE_STATUS.INCOMPLETE);
    console.log('  [PASS] Live Neon Read-Only Azzu Bedi 10-Gate Evaluation verified with ZERO DB writes.');
  } finally {
    await rawPool.end();
  }
}

// ============================================================================
// PART 2: IN-MEMORY MOCK DATABASE & EXPRESS API INTEGRATION SUITE
// ============================================================================
function createSetupWizardMockState() {
  const azzuCandId = 'cand_1794062171646_1704fb';
  const azzuUserCode = 'usr_cand_1794062171646_1704fb';
  const otherCandId = 'cand_other_999';
  const otherUserCode = 'usr_cand_other_999';

  return {
    users: [
      {
        id: 13067,
        user_code: azzuUserCode,
        email: 'aazuo007@gmail.com',
        phone: '+91 98776 00821',
        role: 'candidate',
        name: 'Azzu Bedi',
        constituency_name: 'Bathinda Urban',
        party_affiliation: 'Aam Aadmi Party',
        state: 'Punjab',
        status: 'active',
        token_version: 1
      },
      {
        id: 19999,
        user_code: otherUserCode,
        email: 'other@voterise.in',
        phone: '+91 98111 22334',
        role: 'candidate',
        name: 'Other Candidate',
        constituency_name: 'Amritsar',
        status: 'active',
        token_version: 1
      },
      {
        id: 13100,
        user_code: 'cm-1789933293987',
        email: 'amank@voterise.in',
        role: 'campaign_manager',
        name: 'Aman K',
        assigned_candidate_id: azzuCandId,
        status: 'active',
        token_version: 1
      },
      {
        id: 13888,
        user_code: 'usr_cand_nocamp',
        email: 'nocamp@voterise.in',
        role: 'candidate',
        name: 'No Campaign Cand',
        status: 'active',
        token_version: 1
      }
    ],
    candidates: [
      {
        id: azzuCandId,
        user_id: azzuUserCode,
        candidate_code: 'CAND-BTH-01',
        candidate_name: 'Azzu Bedi',
        party_name: 'Aam Aadmi Party',
        symbol_name: 'Broom',
        election_type: 'assembly',
        constituency_name: 'Bathinda Urban',
        constituency_id: 'AC-PB-092',
        ac_id: 1196,
        pc_id: 106,
        district_id: 450,
        state_id: 16,
        state: 'Punjab',
        campaign_id: '4',
        approval_status: 'approved',
        profile_status: 'active'
      },
      {
        id: otherCandId,
        user_id: otherUserCode,
        candidate_code: 'CAND-AMR-01',
        candidate_name: 'Other Candidate',
        party_name: 'Independent',
        election_type: 'assembly',
        constituency_name: 'Amritsar',
        ac_id: 1101,
        campaign_id: '9',
        approval_status: 'approved',
        profile_status: 'active'
      },
      {
        id: 'cand_nocamp',
        user_id: 'usr_cand_nocamp',
        candidate_name: 'No Campaign Cand',
        constituency_name: 'Bathinda Urban',
        ac_id: 1196,
        approval_status: 'approved',
        profile_status: 'active'
      }
    ],
    campaigns: [
      {
        id: 4,
        campaign_code: 'camp-cand_1794062171646_1704fb',
        candidate_id: azzuCandId,
        title: 'Azzu Bedi for Bathinda Urban 2026',
        campaign_name: 'Azzu Bedi for Bathinda Urban 2026',
        slogan: 'Azzu Bedi for Bathinda Urban',
        description: 'Official Assembly Campaign',
        election_type: 'assembly',
        election_year: 2026,
        target_voters: 55000,
        constituency_name: 'Bathinda Urban',
        ac_id: 1196,
        status: 'active',
        campaign_status: 'active',
        budget_allocated: 500000
      },
      {
        id: 9,
        campaign_code: 'camp-other-9',
        candidate_id: otherCandId,
        title: 'Other Candidate Campaign',
        campaign_name: 'Other Candidate Campaign',
        election_type: 'assembly',
        election_year: 2026,
        target_voters: 40000,
        status: 'active',
        campaign_status: 'active'
      }
    ],
    electoral_acs: [
      {
        id: 1196,
        ac_number: 92,
        ac_code: 'AC-PB-092',
        name: 'Bathinda Urban',
        pc_id: 106,
        pc_name: 'Bathinda',
        pc_number: 11,
        pc_code: 'PC-PB-11',
        district_id: 450,
        district_name: 'Bathinda',
        state_id: 16,
        state_name: 'Punjab'
      }
    ],
    electoral_wards: [
      { id: 323, ac_id: 1196, ward_code: 'W-01', name: 'Ward #01 Bathinda Urban (Central / Civil Lines)' },
      { id: 324, ac_id: 1196, ward_code: 'W-02', name: 'Ward #02 Bathinda Urban (Model Town / Thermal)' },
      { id: 325, ac_id: 1196, ward_code: 'W-03', name: 'Ward #03 Bathinda Urban (Goniana Road / Old City)' },
      { id: 101, ac_id: 999, ward_code: 'W-LKO-02', name: 'Ward #02 Aminabad' }
    ],
    electoral_booths: [
      { id: 1099, ac_id: 1196, ward_id: 323, booth_code: 'BTH-PB-088-101', booth_number: 101, name: 'Booth 101', building_name: 'Govt High School', total_voters: 1000, is_sensitive: false, blo_name: 'BLO 1', blo_phone: '9800000001' },
      { id: 1100, ac_id: 1196, ward_id: 323, booth_code: 'BTH-PB-088-102', booth_number: 102, name: 'Booth 102', building_name: 'Community Hall', total_voters: 1000, is_sensitive: false, blo_name: 'BLO 2', blo_phone: '9800000002' },
      { id: 1101, ac_id: 1196, ward_id: 324, booth_code: 'BTH-PB-088-103', booth_number: 103, name: 'Booth 103', building_name: 'DAV School', total_voters: 1000, is_sensitive: true, blo_name: 'BLO 3', blo_phone: '9800000003' },
      { id: 1102, ac_id: 1196, ward_id: 324, booth_code: 'BTH-PB-088-104', booth_number: 104, name: 'Booth 104', building_name: 'Panchayat Bhawan', total_voters: 1000, is_sensitive: false, blo_name: 'BLO 4', blo_phone: '9800000004' },
      { id: 1103, ac_id: 1196, ward_id: 325, booth_code: 'BTH-PB-088-105', booth_number: 105, name: 'Booth 105', building_name: 'Civil Hospital', total_voters: 1000, is_sensitive: false, blo_name: 'BLO 5', blo_phone: '9800000005' },
      { id: 1104, ac_id: 1196, ward_id: 325, booth_code: 'BTH-PB-088-106', booth_number: 106, name: 'Booth 106', building_name: 'Municipal Office', total_voters: 1000, is_sensitive: false, blo_name: 'BLO 6', blo_phone: '9800000006' }
    ],
    voters: Array.from({ length: 6 }, (_, i) => ({ id: i + 1, constituency_id: 1196, assembly_name: 'Bathinda Urban', campaign_id: 4 })),
    campaign_managers: [
      { id: 'cm-1789933293987', name: 'Aman K', email: 'amank@voterise.in', phone: '+91 98111 00011', primary_designation: 'Campaign Manager', status: 'active' }
    ],
    campaign_manager_assignments: [
      { id: 'asg-1', manager_id: 'cm-1789933293987', candidate_id: azzuCandId, campaign_id: null, constituency_id: null, constituency_name: 'Bathinda Urban', status: 'active', is_active: true, created_at: '2026-10-01T00:00:00Z' }
    ],
    scoped_team_members: [
      { id: 'tm-1', member_id: 'cm-1789933293987', candidate_id: azzuCandId, name: 'aman k', email: 'amank@voterise.in', role: 'campaign_manager', tier_level: 1, ward: 'Ward #02 Aminabad', assigned_booth_id: 'BTH-LKO-101-004', status: 'Active', is_deleted: false }
    ],
    volunteers: [
      { id: 'vol-real-1', candidate_id: azzuCandId, name: 'Rakesh Booth Captain', email: 'rakesh@bth.in', phone: '99448866008', ward: 'Ward #01 Bathinda Urban', assigned_booth: 'BTH-PB-088-101', status: 'Active', tasks_completed: 2, is_deleted: false },
      { id: 'vol-dummy-1', candidate_id: azzuCandId, name: 'Dummy Vol', email: 'dummy@bth.in', phone: '+91 98765 00000', ward: 'Ward #01 Bathinda Urban', assigned_booth: 'BTH-PB-088-102', status: 'Active', tasks_completed: 0, is_deleted: false },
      { id: 'vol-test-1', candidate_id: azzuCandId, name: 'Test Reject', email: 'testreject2@example.com', phone: '9988776655', ward: 'Ward #01 Bathinda Urban', assigned_booth: 'BTH-PB-088-103', status: 'Active', tasks_completed: 0, is_deleted: false }
    ],
    campaign_objectives: [],
    strategic_objectives: [
      { objective_id: 'obj-strat-1', candidate_id: azzuCandId, title: 'Door-to-Door 100% Coverage', measurable_target: '6000 households', target_date: '2026-11-18', responsible_name: 'Aman K', status: 'Not Started', created_at: '2026-10-01T00:00:00Z' }
    ],
    strategic_milestones: [],
    campaign_budgets: [
      { id: 1, campaign_id: 4, candidate_id: azzuCandId, total_budget: 500000, status: 'Active', currency: 'INR' }
    ],
    campaign_budget_allocations: [
      { id: 1, budget_id: 1, category_name: 'Campaign Operations', allocated_amount: 100000 }
    ],
    expenses: [
      { id: 1, campaign_id: 4, candidate_id: azzuCandId, amount: 8500, approval_status: 'Submitted', status: 'Submitted' }
    ],
    campaign_programs: [
      { id: 1, candidate_id: azzuCandId, campaign_id: 4, name: 'Townhall Rally', status: 'Scheduled', program_date: '2026-11-10', assigned_volunteers_count: 0, progress_updates_count: 0 }
    ],
    campaign_communication_configs: [],
    communication_dispatches: []
  };
}

function createSetupWizardMockPool(state) {
  const runQuery = async (sql, params = []) => {
    const upper = String(sql || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (upper === 'BEGIN' || upper === 'COMMIT' || upper === 'ROLLBACK') return { rows: [], rowCount: 0 };
    if (upper.includes('INFORMATION_SCHEMA') || upper.includes('CREATE TABLE') || upper.includes('CREATE INDEX') || upper.includes('ALTER TABLE') || upper.includes('PG_CATALOG')) {
      return { rows: [], rowCount: 0 };
    }

    if (upper.includes('FROM CANDIDATES')) {
      const ids = Array.isArray(params[0]) ? params[0].map(String) : [String(params[0] || '')];
      const rows = state.candidates.filter(c => ids.includes(String(c.id)) || ids.includes(String(c.user_id)) || ids.includes(String(c.candidate_code)));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM USERS')) {
      const p0 = String(params[0] || '');
      const p1 = String(params[1] || '');
      const rows = state.users.filter(u =>
        String(u.id) === p0 || u.user_code === p0 || (p1 && (String(u.id) === p1 || u.user_code === p1))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('UPDATE CAMPAIGNS SET')) {
      const campId = Number(params[params.length - 1]);
      const camp = state.campaigns.find(c => Number(c.id) === campId);
      if (!camp) return { rows: [], rowCount: 0 };
      const setPart = sql.split(/SET/i)[1].split(/WHERE/i)[0];
      const assignments = setPart.split(',').map(s => s.trim());
      for (const a of assignments) {
        const m = a.match(/([a-z_]+)\s*=\s*\$(\d+)/i);
        if (m) {
          camp[m[1]] = params[Number(m[2]) - 1];
        }
      }
      return { rows: [{ ...camp }], rowCount: 1 };
    }

    if (upper.includes('FROM CAMPAIGNS')) {
      if (upper.includes('CANDIDATE_ID = ANY')) {
        const ids = (Array.isArray(params[0]) ? params[0] : [params[0]]).map(String);
        const rows = state.campaigns.filter(c => ids.includes(String(c.candidate_id)));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      if (upper.includes('WHERE ID = $1')) {
        const rows = state.campaigns.filter(c => Number(c.id) === Number(params[0]));
        return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
      }
      const pSet = params.map(v => String(v || ''));
      const rows = state.campaigns.filter(c =>
        pSet.includes(String(c.candidate_id)) || pSet.includes(String(c.campaign_code)) || pSet.includes(String(c.id))
      );
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM ELECTORAL_ACS')) {
      const p0 = params[0];
      const rows = state.electoral_acs.filter(a => Number(a.id) === Number(p0) || String(a.ac_code).toUpperCase() === String(p0).toUpperCase());
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM ELECTORAL_WARDS')) {
      if (upper.includes('COUNT(*)')) {
        const rows = state.electoral_wards.filter(w => Number(w.ac_id) === Number(params[0]));
        return { rows: [{ total: rows.length }], rowCount: 1 };
      }
      if (upper.includes('WHERE AC_ID != $1')) {
        const rows = state.electoral_wards.filter(w => Number(w.ac_id) !== Number(params[0])).map(w => ({ wname: w.name.toLowerCase(), wcode: w.ward_code.toLowerCase() }));
        return { rows, rowCount: rows.length };
      }
      const q = String(params[0] || '').toLowerCase();
      const rows = state.electoral_wards.filter(w => String(w.id) === q || w.ward_code.toLowerCase() === q || w.name.toLowerCase() === q);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM ELECTORAL_BOOTHS')) {
      if (upper.includes('WHERE B.AC_ID = $1')) {
        const rows = state.electoral_booths.filter(b => Number(b.ac_id) === Number(params[0])).map(b => {
          const w = state.electoral_wards.find(x => x.id === b.ward_id);
          return { ...b, ward_name: w?.name || null };
        });
        return { rows, rowCount: rows.length };
      }
      const q = String(params[0] || '').toLowerCase();
      const rows = state.electoral_booths.filter(b => String(b.id) === q || b.booth_code.toLowerCase() === q || b.name.toLowerCase() === q);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM VOTERS')) {
      const acId = Number(params[0]);
      const rows = state.voters.filter(v => v.constituency_id === acId);
      return { rows: [{ total: rows.length }], rowCount: 1 };
    }

    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS')) {
      const ids = (Array.isArray(params[0]) ? params[0] : []).map(String);
      const rows = state.campaign_manager_assignments
        .filter(a => ids.includes(String(a.candidate_id)))
        .map(a => {
          const m = state.campaign_managers.find(x => x.id === a.manager_id) || {};
          return { ...a, manager_name: m.name, manager_email: m.email, manager_phone: m.phone, manager_designation: m.primary_designation };
        });
      return { rows, rowCount: rows.length };
    }

    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      const ids = (Array.isArray(params[0]) ? params[0] : []).map(String);
      const rows = state.scoped_team_members.filter(m => ids.includes(String(m.candidate_id)) && !m.is_deleted);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM VOLUNTEERS')) {
      const ids = (Array.isArray(params[0]) ? params[0] : []).map(String);
      const rows = state.volunteers.filter(v => ids.includes(String(v.candidate_id)) && !v.is_deleted);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('INSERT INTO CAMPAIGN_OBJECTIVES')) {
      const row = {
        id: params[0],
        candidate_id: params[1],
        campaign_id: params[2],
        title: params[3],
        target_label: params[4],
        target_num: params[5],
        current_label: params[6],
        current_num: params[7],
        unit: params[8],
        owner_name: params[9],
        deadline: params[10],
        status: params[11]
      };
      const idx = state.campaign_objectives.findIndex(o => o.id === row.id);
      if (idx >= 0) state.campaign_objectives[idx] = row;
      else state.campaign_objectives.push(row);
      return { rows: [{ ...row }], rowCount: 1 };
    }

    if (upper.includes('DELETE FROM CAMPAIGN_OBJECTIVES')) {
      const keep = Array.isArray(params[2]) ? new Set(params[2]) : new Set();
      state.campaign_objectives = state.campaign_objectives.filter(o => keep.has(o.id));
      return { rows: [], rowCount: 0 };
    }

    if (upper.includes('FROM CAMPAIGN_OBJECTIVES')) {
      const ids = (Array.isArray(params[0]) ? params[0] : []).map(String);
      const rows = state.campaign_objectives.filter(o => ids.includes(String(o.candidate_id)) || Number(o.campaign_id) === Number(params[1]));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM STRATEGIC_OBJECTIVES')) {
      const ids = (Array.isArray(params[0]) ? params[0] : []).map(String);
      const rows = state.strategic_objectives.filter(o => ids.includes(String(o.candidate_id)));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM STRATEGIC_MILESTONES')) {
      return { rows: [{ total: state.strategic_milestones.length }], rowCount: 1 };
    }

    if (upper.includes('FROM CAMPAIGN_BUDGETS')) {
      const rows = state.campaign_budgets.filter(b => Number(b.campaign_id) === Number(params[0]));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM CAMPAIGN_BUDGET_ALLOCATIONS')) {
      const rows = state.campaign_budget_allocations.filter(a => Number(a.budget_id) === Number(params[0]));
      const totalAlloc = rows.reduce((s, a) => s + Number(a.allocated_amount || 0), 0);
      return { rows: [{ cnt: rows.length, total_alloc: totalAlloc }], rowCount: 1 };
    }

    if (upper.includes('FROM EXPENSES')) {
      const rows = state.expenses.filter(e => Number(e.campaign_id) === Number(params[0]));
      const approved_total = rows.filter(e => e.approval_status === 'Approved').reduce((s, e) => s + Number(e.amount), 0);
      const pending_total = rows.filter(e => ['Submitted', 'Draft', 'Pending'].includes(e.approval_status)).reduce((s, e) => s + Number(e.amount), 0);
      return { rows: [{ approved_total, pending_total }], rowCount: 1 };
    }

    if (upper.includes('FROM CAMPAIGN_PROGRAMS')) {
      if (upper.includes('PROGRAM_DATE = CURRENT_DATE')) return { rows: [], rowCount: 0 };
      const rows = state.campaign_programs.filter(p => Number(p.campaign_id) === Number(params[1]));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('INSERT INTO CAMPAIGN_COMMUNICATION_CONFIGS')) {
      const existing = state.campaign_communication_configs.find(c => c.candidate_id === params[1]);
      const authKey = params[7] || existing?.auth_key || null;
      const isActive = Boolean(params[9]);
      const row = {
        id: params[0],
        candidate_id: params[1],
        campaign_id: params[2],
        provider_name: params[3],
        route: params[4],
        sender_id: params[5],
        dlt_entity_id: params[6],
        auth_key: authKey,
        whatsapp_mode: params[8],
        is_active: isActive,
        verified_at: isActive ? new Date().toISOString() : null,
        updated_by: params[10],
        created_at: existing?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      if (existing) Object.assign(existing, row);
      else state.campaign_communication_configs.push(row);
      const hasKey = Boolean(row.auth_key && String(row.auth_key).trim());
      return {
        rows: [{
          ...row,
          has_auth_key: hasKey,
          auth_key_masked: hasKey ? `****${String(row.auth_key).slice(-4)}` : null
        }],
        rowCount: 1
      };
    }

    if (upper.includes('FROM CAMPAIGN_COMMUNICATION_CONFIGS')) {
      const ids = Array.isArray(params[0]) ? params[0].map(String) : [String(params[0] || '')];
      const row = state.campaign_communication_configs.find(c => ids.includes(String(c.candidate_id)) || Number(c.campaign_id) === Number(params[1]));
      if (!row) return { rows: [], rowCount: 0 };
      const hasKey = Boolean(row.auth_key && String(row.auth_key).trim());
      return {
        rows: [{
          ...row,
          has_auth_key: hasKey,
          auth_key_masked: hasKey ? `****${String(row.auth_key).slice(-4)}` : null
        }],
        rowCount: 1
      };
    }

    if (upper.includes('FROM COMMUNICATION_DISPATCHES')) {
      return { rows: [{ total: state.communication_dispatches.length }], rowCount: 1 };
    }

    return { rows: [], rowCount: 0 };
  };

  return {
    query: runQuery,
    connect: async () => ({ query: runQuery, release: () => {} })
  };
}

async function runSuite() {
  console.log('=== VOTERISE Prompt 4: Campaign Setup Wizard Verification Suite ===');
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.stack || err.message}`);
      failed++;
    }
  }

  // --------------------------------------------------------------------------
  // PART 1: Live Neon Read-Only
  // --------------------------------------------------------------------------
  await test('LIVE-01. Read-Only Neon 10-gate verification for Azzu Bedi (zero writes)', verifyReadOnlyLiveNeonAzzuSetup);

  // --------------------------------------------------------------------------
  // PART 2: Deterministic Unit Tests for all 10 Gates & Status Transitions
  // --------------------------------------------------------------------------
  console.log('\n[PART 2] Unit Tests for Deterministic 10-Gate Engine...');

  await test('UNIT-01. Empty campaign state evaluates honestly as 0% INCOMPLETE across all 10 gates', () => {
    const res = evaluateCampaignSetupGates({});
    assert.equal(res.setupProgress, 0);
    assert.equal(res.setupSteps.length, 10);
    assert.equal(res.summary.incompleteCount, 10);
    assert.equal(res.summary.completeCount, 0);
  });

  await test('UNIT-02. Gate 1 & Gate 2 handle COMPLETE, PARTIAL, and BLOCKED states accurately', () => {
    const blocked = evaluateCampaignSetupGates({
      campaign: { id: 4, title: 'Cancelled', campaign_status: 'cancelled', election_type: 'assembly', election_year: 2026, target_voters: 50000 },
      candidate: { id: 'c1', candidate_name: 'Test', approval_status: 'rejected', profile_status: 'suspended' }
    });
    assert.equal(blocked.setupSteps[0].gateStatus, GATE_STATUS.BLOCKED);
    assert.equal(blocked.setupSteps[1].gateStatus, GATE_STATUS.BLOCKED);

    const partial = evaluateCampaignSetupGates({
      campaign: { id: 4, title: 'Draft', campaign_status: 'active', election_type: 'assembly', election_year: 2026, target_voters: 0 },
      candidate: { id: 'c1', user_id: 'u1', candidate_name: 'Test', party_name: 'AAP', approval_status: 'approved' },
      candidateUser: { email: 'c1@campaign.in', phone: '+91 98765 00000' }
    });
    assert.equal(partial.setupSteps[0].gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(partial.setupSteps[1].gateStatus, GATE_STATUS.PARTIAL);

    const complete = evaluateCampaignSetupGates({
      campaign: { id: 4, title: 'Valid 2026', campaign_status: 'active', election_type: 'assembly', election_year: 2026, target_voters: 55000 },
      candidate: { id: 'c1', user_id: 'u1', candidate_name: 'Azzu Bedi', party_name: 'AAP', approval_status: 'approved' },
      candidateUser: { email: 'aazuo007@gmail.com', phone: '+91 98776 00821' }
    });
    assert.equal(complete.setupSteps[0].gateStatus, GATE_STATUS.COMPLETE);
    assert.equal(complete.setupSteps[1].gateStatus, GATE_STATUS.COMPLETE);
  });

  await test('UNIT-03. Gate 6 strictly excludes +91 98765 00000 placeholders and Test Reject rows', () => {
    assert.equal(isPlaceholderPhone('+91 98765 00000'), true);
    assert.equal(isPlaceholderPhone('99448866008'), false);
    assert.equal(isTestVolunteerRecord({ name: 'Test Reject', email: 'testreject2@example.com' }), true);

    const zeroVerified = evaluateCampaignSetupGates({
      volunteerMetrics: { totalRows: 55, verifiedCount: 0, placeholderPhoneCount: 53, testRecordsCount: 2 }
    });
    assert.equal(zeroVerified.setupSteps[5].gateStatus, GATE_STATUS.INCOMPLETE);
    assert.equal(zeroVerified.setupSteps[5].completionPct, 0);

    const clean = evaluateCampaignSetupGates({
      volunteerMetrics: { totalRows: 10, verifiedCount: 10, placeholderPhoneCount: 0, testRecordsCount: 0, foreignScopeCount: 0 }
    });
    assert.equal(clean.setupSteps[5].gateStatus, GATE_STATUS.COMPLETE);
    assert.equal(clean.setupSteps[5].completionPct, 100);
  });

  await test('UNIT-04. Gate 8 enforces ECI statutory cap & allocation bounds (BLOCKED when exceeded)', () => {
    const overEci = evaluateCampaignSetupGates({
      campaign: { election_type: 'assembly' },
      budgetMetrics: { budgetTotal: 6000000, budgetStatus: 'Active', hasMasterBudgetRow: true, allocationsCount: 1, totalAllocated: 100000, eciStatutoryLimit: 4000000 }
    });
    assert.equal(overEci.setupSteps[7].gateStatus, GATE_STATUS.BLOCKED);

    const overAlloc = evaluateCampaignSetupGates({
      campaign: { election_type: 'assembly' },
      budgetMetrics: { budgetTotal: 500000, budgetStatus: 'Active', hasMasterBudgetRow: true, allocationsCount: 2, totalAllocated: 650000, eciStatutoryLimit: 4000000 }
    });
    assert.equal(overAlloc.setupSteps[7].gateStatus, GATE_STATUS.BLOCKED);
  });

  await test('UNIT-05. Gate 10 requires active flag + provider + valid sender + DLT/authKey (no false COMPLETE on empty draft)', () => {
    assert.equal(isCommunicationConfigReady({ isActive: true, providerName: 'Fast2SMS', senderId: '', dltEntityId: '', hasAuthKey: false }).ready, false);
    assert.equal(isCommunicationConfigReady({ isActive: true, providerName: 'Fast2SMS', senderId: 'VTRISE', dltEntityId: '11019999001', hasAuthKey: true }).ready, true);

    const draft = evaluateCampaignSetupGates({
      communicationConfig: { providerName: 'Fast2SMS', isActive: false, senderId: '', dltEntityId: '', hasAuthKey: false }
    });
    assert.equal(draft.setupSteps[9].gateStatus, GATE_STATUS.PARTIAL);
    assert.equal(draft.setupSteps[9].completionPct, 50);

    const ready = evaluateCampaignSetupGates({
      communicationConfig: { providerName: 'Fast2SMS', isActive: true, senderId: 'VTRISE', dltEntityId: '11019999001', hasAuthKey: true },
      dispatchesCount: 1
    });
    assert.equal(ready.setupSteps[9].gateStatus, GATE_STATUS.COMPLETE);
    assert.equal(ready.setupSteps[9].completionPct, 100);
  });

  // --------------------------------------------------------------------------
  // PART 3: Express + JWT + In-Memory Mock DB Integration Tests
  // --------------------------------------------------------------------------
  console.log('\n[PART 3] Express + Real JWT + Mock PostgreSQL API Integration Tests...');

  const state = createSetupWizardMockState();
  const mockPool = createSetupWizardMockPool(state);
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockPool));
  registerCampaignGovernanceRoutes(app, mockPool);
  registerCampaignCommunicationsRoutes(app, mockPool);

  const server = app.listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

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
      tokenVersion: 1
    }),
    amanCM: signToken({
      id: 'cm-1789933293987',
      dbId: 13100,
      userCode: 'cm-1789933293987',
      assignedCandidateId: 'cand_1794062171646_1704fb',
      role: 'campaign_manager',
      email: 'amank@voterise.in',
      name: 'Aman K',
      tokenVersion: 1
    }),
    noCamp: signToken({
      id: 'usr_cand_nocamp',
      dbId: 13888,
      userCode: 'usr_cand_nocamp',
      candidateId: 'cand_nocamp',
      role: 'candidate',
      email: 'nocamp@voterise.in',
      name: 'No Campaign Cand',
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
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }

  try {
    await test('API-01. Unauthenticated access fails closed with 401', async () => {
      const r1 = await req('/api/campaign-admin/data');
      const r2 = await req('/api/communication/config');
      assert.equal(r1.status, 401);
      assert.equal(r2.status, 401);
    });

    await test('API-02. Campaign Manager blocked from Campaign Admin Dashboard (403) and PUT /api/communication/config (403)', async () => {
      const r1 = await req('/api/campaign-admin/data', { token: tokens.amanCM });
      assert.equal(r1.status, 403);
      assert.equal(r1.json.code, 'FORBIDDEN_CAMPAIGN_ADMIN_ACCESS');

      const r2 = await req('/api/communication/config', {
        method: 'PUT',
        token: tokens.amanCM,
        body: { providerName: 'Fast2SMS', senderId: 'HACKED' }
      });
      assert.equal(r2.status, 403);
      assert.equal(r2.json.code, 'FORBIDDEN_ROLE_ACCESS');
    });

    await test('API-03. Cross-candidate query & update blocked with 403 FORBIDDEN_CANDIDATE_ACCESS', async () => {
      const rGet = await req('/api/campaign-admin/data?candidateId=cand_other_999', { token: tokens.azzu });
      assert.equal(rGet.status, 403);
      assert.equal(rGet.json.code, 'FORBIDDEN_CANDIDATE_ACCESS');

      const rPost = await req('/api/campaign-admin/update', {
        method: 'POST',
        token: tokens.azzu,
        body: { candidateId: 'cand_other_999', campaignName: 'Hijacked' }
      });
      assert.equal(rPost.status, 403);
      assert.equal(rPost.json.code, 'FORBIDDEN_CANDIDATE_ACCESS');

      const rComm = await req('/api/communication/config?candidateId=cand_other_999', {
        method: 'PUT',
        token: tokens.azzu,
        body: { senderId: 'OTHER1' }
      });
      assert.equal(rComm.status, 403);
      assert.equal(rComm.json.code, 'FORBIDDEN_CANDIDATE_ACCESS');
    });

    await test('API-04. Candidate without campaign record receives 409 CAMPAIGN_MISSING', async () => {
      const res = await req('/api/campaign-admin/data', { token: tokens.noCamp });
      assert.equal(res.status, 409);
      assert.equal(res.json.code, 'CAMPAIGN_MISSING');
    });

    await test('API-05. GET /api/campaign-admin/data returns verified contact, real AC/ward/booth/voter metrics, and honest 10-gate scores', async () => {
      const res = await req('/api/campaign-admin/data', { token: tokens.azzu });
      assert.equal(res.status, 200);
      assert.equal(res.json.success, true);
      const d = res.json.data;

      assert.equal(d.candidate.phone, '+91 98776 00821');
      assert.equal(d.candidate.email, 'aazuo007@gmail.com');
      assert.equal(d.constituency.acId, 1196);
      assert.equal(d.constituency.totalWards, 3);
      assert.equal(d.constituency.totalBooths, 6);
      assert.equal(d.constituency.boothElectorsTotal, 6000);
      assert.equal(d.constituency.ingestedVotersCount, 6);
      assert.notEqual(d.constituency.registeredVoters, 110000, 'Must never fabricate targetVotes * 2');
      assert.equal(d.metrics.volunteersCount, 1);
      assert.equal(d.metrics.volunteersTotalRows, 3);
      assert.equal(d.teamSummary.crossAcMismatchCount, 1);
      assert.equal(d.teamSummary.nullConstituencyIdCount, 1);
      assert.equal(d.setupSteps.length, 10);
      assert.ok(d.setupProgress < 100, 'Setup progress must reflect real incomplete/partial gates');
      assert.equal(d.setupSteps[9].gateStatus, GATE_STATUS.INCOMPLETE);
    });

    await test('API-06. POST /api/campaign-admin/update validates input, preserves strategic_objectives, and persists new setup/KPI objectives', async () => {
      const badName = await req('/api/campaign-admin/update', {
        method: 'POST',
        token: tokens.azzu,
        body: { candidateId: 'cand_1794062171646_1704fb', dbId: 4, campaignName: '   ' }
      });
      assert.equal(badName.status, 400);

      const wrongDb = await req('/api/campaign-admin/update', {
        method: 'POST',
        token: tokens.azzu,
        body: { candidateId: 'cand_1794062171646_1704fb', dbId: 9, campaignName: 'Wrong Campaign' }
      });
      assert.equal(wrongDb.status, 403);
      assert.equal(wrongDb.json.code, 'CAMPAIGN_TARGET_MISMATCH');

      const updateRes = await req('/api/campaign-admin/update', {
        method: 'POST',
        token: tokens.azzu,
        body: {
          candidateId: 'cand_1794062171646_1704fb',
          dbId: 4,
          campaignName: 'Azzu Bedi for Bathinda Urban 2026',
          electionType: 'Vidhan Sabha (Assembly Election)',
          targetVotes: 60000,
          objectives: [
            { id: 'obj-strat-1', source: 'strategic_objectives', title: 'Should not duplicate', status: 'Not Started' },
            { title: 'Reach 100% Booth Committee', target: '6 booths', targetNum: 6, current: '3 booths', currentNum: 3, unit: 'booths', owner: 'Azzu Bedi', deadline: '2026-12-20', status: 'In Progress' }
          ]
        }
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.json.campaign.targetVotes, 60000);
      assert.equal(state.campaign_objectives.length, 1, 'Only campaign_objectives row inserted; strategic_objectives skipped');
      assert.equal(state.strategic_objectives.length, 1, 'Strategic objective preserved');
    });

    await test('API-07. Communication config blocks fake active state on incomplete draft, masks authKey, and flips Gate 10 to COMPLETE when valid', async () => {
      const initial = await req('/api/communication/config', { token: tokens.azzu });
      assert.equal(initial.status, 200);
      assert.equal(initial.json.data.isConfigured, false);
      assert.equal(initial.json.data.isActive, false);

      // Incomplete draft requesting isActive: true MUST NOT become active/configured
      const draftRes = await req('/api/communication/config', {
        method: 'PUT',
        token: tokens.azzu,
        body: {
          providerName: 'Fast2SMS',
          senderId: '',
          dltEntityId: '',
          isActive: true
        }
      });
      assert.equal(draftRes.status, 200);
      assert.equal(draftRes.json.data.isActive, false);
      assert.equal(draftRes.json.data.isConfigured, false);

      let adminAfterDraft = await req('/api/campaign-admin/data', { token: tokens.azzu });
      assert.equal(adminAfterDraft.json.data.setupSteps[9].gateStatus, GATE_STATUS.PARTIAL);

      // Valid complete activation
      const validRes = await req('/api/communication/config', {
        method: 'PUT',
        token: tokens.azzu,
        body: {
          providerName: 'Fast2SMS',
          senderId: 'VTRISE',
          dltEntityId: '11019999001',
          authKey: 'secret-gateway-key-9876',
          whatsappMode: 'Manual Share',
          isActive: true
        }
      });
      assert.equal(validRes.status, 200);
      assert.equal(validRes.json.data.isActive, true);
      assert.equal(validRes.json.data.isConfigured, true);
      assert.equal(validRes.json.data.hasAuthKey, true);
      assert.equal(validRes.json.data.authKeyMasked, '****9876');
      assert.equal(validRes.json.data.authKey, undefined, 'Raw authKey must never be exposed in API response');

      // Partial update omitting authKey preserves existing server key & stays COMPLETE
      const partialRes = await req('/api/communication/config', {
        method: 'PUT',
        token: tokens.azzu,
        body: {
          providerName: 'Fast2SMS',
          senderId: 'VTRISE',
          dltEntityId: '11019999001',
          whatsappMode: 'WhatsApp Business API',
          isActive: true
        }
      });
      assert.equal(partialRes.status, 200);
      assert.equal(partialRes.json.data.hasAuthKey, true);
      assert.equal(partialRes.json.data.isConfigured, true);

      const adminAfterValid = await req('/api/campaign-admin/data', { token: tokens.azzu });
      assert.equal(adminAfterValid.json.data.setupSteps[9].gateStatus, GATE_STATUS.COMPLETE);
      assert.equal(adminAfterValid.json.data.setupSteps[9].completionPct, 100);
    });
  } finally {
    server.close();
  }

  console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

runSuite().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
