/**
 * VOTERISE — P1-C.3 Generic Election Countdown Engine Regression & Verification Suite
 *
 * Part 1: 22-Scenario Express HTTP + Signed JWT + Simulated PostgreSQL Pool Suite
 *         (Clearly labeled as simulated DB mode; zero production writes)
 * Part 2: Live Neon PostgreSQL Read-Only Verification (`SELECT` only; zero mutations)
 */

import 'dotenv/config';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import pg from 'pg';

import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import { registerElectoralRoutes } from '../src/server/electoralRoutes.js';
import {
  resolveUserActiveElectionCountdown,
  classifyElectionLifecycle,
  computeIstEpochMs,
  formatDateInIST,
  CANONICAL_TIMEZONE
} from '../src/server/electionCountdownService.js';

const ROOT = process.cwd();

function createGenericTestState() {
  return {
    users: [
      // 1. State Vidhan Sabha Candidate (State 10, AC 1002 - Phase 2)
      { id: 101, user_code: 'usr-cand-st10', email: 'cand.st10@test.in', name: 'Riya Sharma', role: 'candidate', assigned_candidate_id: 'cand-st10', campaign_id: 501, status: 'active', token_version: 1 },
      // 2. Candidate whose campaign is suspended
      { id: 102, user_code: 'usr-cand-susp', email: 'cand.susp@test.in', name: 'Suspended Cand', role: 'candidate', assigned_candidate_id: 'cand-susp', campaign_id: 502, status: 'active', token_version: 1 },
      // 3. Lok Sabha Candidate (PC 201, National)
      { id: 103, user_code: 'usr-cand-ls', email: 'cand.ls@test.in', name: 'Arjun Verma', role: 'candidate', assigned_candidate_id: 'cand-ls', campaign_id: 503, status: 'active', token_version: 1 },
      // 4. Municipal Election Candidate (State 20)
      { id: 104, user_code: 'usr-cand-mun', email: 'cand.mun@test.in', name: 'Meera Nair', role: 'candidate', assigned_candidate_id: 'cand-mun', campaign_id: 504, status: 'active', token_version: 1 },
      // 5. Candidate in State 30 where election is ONLY PROPOSED (unpublished)
      { id: 105, user_code: 'usr-cand-prop', email: 'cand.prop@test.in', name: 'Proposed State Cand', role: 'candidate', assigned_candidate_id: 'cand-prop', campaign_id: 505, status: 'active', token_version: 1 },
      // 6. Candidate in State 40 where BOTH PROPOSED & GAZETTED_ECI exist (must pick GAZETTED_ECI)
      { id: 106, user_code: 'usr-cand-pub', email: 'cand.pub@test.in', name: 'Official State Cand', role: 'candidate', assigned_candidate_id: 'cand-pub', campaign_id: 506, status: 'active', token_version: 1 },
      // 7. Candidate in State 50 where Phase 1 already polled (past) while Phase 2 (other AC) is future -> post-poll counting
      { id: 107, user_code: 'usr-cand-pastph', email: 'cand.pastph@test.in', name: 'Post Poll Cand', role: 'candidate', assigned_candidate_id: 'cand-pastph', campaign_id: 507, status: 'active', token_version: 1 },
      // 8. Candidate in State 60 with no phases (election milestones only)
      { id: 108, user_code: 'usr-cand-noph', email: 'cand.noph@test.in', name: 'No Phase Cand', role: 'candidate', assigned_candidate_id: 'cand-noph', campaign_id: 508, status: 'active', token_version: 1 },
      // 9. Candidate in State 70 with zero elections configured (isolated)
      { id: 109, user_code: 'usr-cand-none', email: 'cand.none@test.in', name: 'Isolated Cand', role: 'candidate', assigned_candidate_id: 'cand-none', campaign_id: 509, status: 'active', token_version: 1 },
      // 10. Campaign Manager with TWO active assignments (st10 & ls) AND stale users.state='WrongState'
      { id: 201, user_code: 'cm-multi-201', email: 'cm.multi@test.in', name: 'Multi CM', role: 'campaign_manager', assigned_candidate_id: 'cand-st10', state: 'WrongState', status: 'active', token_version: 1 },
      // 11. Campaign Manager with ONLY revoked assignment (even though users.assigned_candidate_id is set!)
      { id: 202, user_code: 'cm-revoked-202', email: 'cm.revoked@test.in', name: 'Revoked CM', role: 'campaign_manager', assigned_candidate_id: 'cand-st10', status: 'active', token_version: 1 },
      // 12. Volunteer active for st10, with stale users.state='WrongState'
      { id: 301, user_code: 'vol-active-301', email: 'vol.active@test.in', name: 'Active Vol', role: 'volunteer', assigned_candidate_id: 'usr-cand-st10', state: 'WrongState', status: 'active', token_version: 1 },
      // 13. Deactivated volunteer (even though users.assigned_candidate_id is set!)
      { id: 302, user_code: 'vol-deact-302', email: 'vol.deact@test.in', name: 'Deactivated Vol', role: 'volunteer', assigned_candidate_id: 'usr-cand-st10', status: 'active', token_version: 1 },
      // 14. Unassigned volunteer with same display name as Active Vol (display-name guard)
      { id: 303, user_code: 'vol-imposter-303', email: 'vol.imposter@test.in', name: 'Active Vol', role: 'volunteer', status: 'active', token_version: 1 },
      // 15. Admin scoped to cand-st10
      { id: 401, user_code: 'admin-scoped-401', email: 'admin.scoped@test.in', name: 'Scoped Admin', role: 'admin', assigned_candidate_id: 'cand-st10', status: 'active', token_version: 1 },
      // 16. Super Admin
      { id: 402, user_code: 'super-402', email: 'super@test.in', name: 'Super Admin', role: 'super_admin', status: 'active', token_version: 1 },
      // 17. State 80 Candidate with phase covered ONLY via polling_phase_acs junction table
      { id: 110, user_code: 'usr-cand-junc', email: 'cand.junc@test.in', name: 'Junction Cand', role: 'candidate', assigned_candidate_id: 'cand-junc', campaign_id: 510, status: 'active', token_version: 1 }
    ],
    candidates: [
      { id: 'cand-st10', candidate_code: 'cand-st10', user_id: 'usr-cand-st10', candidate_name: 'Riya Sharma', state_id: '10', state: 'TestStateTen', district_id: '100', pc_id: '101', ac_id: '1002', campaign_id: '501', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-susp', candidate_code: 'cand-susp', user_id: 'usr-cand-susp', candidate_name: 'Suspended Cand', state_id: '10', state: 'TestStateTen', ac_id: '1001', campaign_id: '502', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-ls', candidate_code: 'cand-ls', user_id: 'usr-cand-ls', candidate_name: 'Arjun Verma', state_id: '10', state: 'TestStateTen', pc_id: '201', ac_id: null, campaign_id: '503', election_type: 'Lok Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-mun', candidate_code: 'cand-mun', user_id: 'usr-cand-mun', candidate_name: 'Meera Nair', state_id: '20', state: 'TestStateTwenty', district_id: '200', pc_id: null, ac_id: null, campaign_id: '504', election_type: 'Municipal / Ward', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-prop', candidate_code: 'cand-prop', user_id: 'usr-cand-prop', candidate_name: 'Proposed State Cand', state_id: '30', state: 'TestStateThirty', ac_id: '3001', campaign_id: '505', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-pub', candidate_code: 'cand-pub', user_id: 'usr-cand-pub', candidate_name: 'Official State Cand', state_id: '40', state: 'TestStateForty', ac_id: '4001', campaign_id: '506', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-pastph', candidate_code: 'cand-pastph', user_id: 'usr-cand-pastph', candidate_name: 'Post Poll Cand', state_id: '50', state: 'TestStateFifty', ac_id: '5001', campaign_id: '507', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-noph', candidate_code: 'cand-noph', user_id: 'usr-cand-noph', candidate_name: 'No Phase Cand', state_id: '60', state: 'TestStateSixty', ac_id: '6001', campaign_id: '508', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-none', candidate_code: 'cand-none', user_id: 'usr-cand-none', candidate_name: 'Isolated Cand', state_id: '70', state: 'TestStateSeventy', ac_id: '7001', campaign_id: '509', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-junc', candidate_code: 'cand-junc', user_id: 'usr-cand-junc', candidate_name: 'Junction Cand', state_id: '80', state: 'TestStateEighty', ac_id: '8002', campaign_id: '510', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' }
    ],
    campaigns: [
      { id: 501, campaign_code: 'camp-501', candidate_id: 'cand-st10', state_id: '10', pc_id: '101', ac_id: '1002', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 502, campaign_code: 'camp-502', candidate_id: 'cand-susp', state_id: '10', ac_id: '1001', election_type: 'Vidhan Sabha', status: 'suspended', campaign_status: 'suspended' },
      { id: 503, campaign_code: 'camp-503', candidate_id: 'cand-ls', state_id: '10', pc_id: '201', election_type: 'Lok Sabha', status: 'active', campaign_status: 'active' },
      { id: 504, campaign_code: 'camp-504', candidate_id: 'cand-mun', state_id: '20', election_type: 'Municipal', status: 'active', campaign_status: 'active' },
      { id: 505, campaign_code: 'camp-505', candidate_id: 'cand-prop', state_id: '30', ac_id: '3001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 506, campaign_code: 'camp-506', candidate_id: 'cand-pub', state_id: '40', ac_id: '4001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 507, campaign_code: 'camp-507', candidate_id: 'cand-pastph', state_id: '50', ac_id: '5001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 508, campaign_code: 'camp-508', candidate_id: 'cand-noph', state_id: '60', ac_id: '6001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 509, campaign_code: 'camp-509', candidate_id: 'cand-none', state_id: '70', ac_id: '7001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 510, campaign_code: 'camp-510', candidate_id: 'cand-junc', state_id: '80', ac_id: '8002', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' }
    ],
    campaign_managers: [
      { id: 'cm-multi-201', name: 'Multi CM', email: 'cm.multi@test.in', status: 'active', is_active: true },
      { id: 'cm-revoked-202', name: 'Revoked CM', email: 'cm.revoked@test.in', status: 'active', is_active: true }
    ],
    campaign_manager_assignments: [
      { id: 'asg-st10', manager_id: 'cm-multi-201', candidate_id: 'usr-cand-st10', campaign_id: '501', constituency_name: 'AC Alpha Two', status: 'active', is_active: true, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-02T00:00:00Z' },
      { id: 'asg-ls', manager_id: 'cm-multi-201', candidate_id: 'usr-cand-ls', campaign_id: '503', constituency_name: 'PC Metro', status: 'active', is_active: true, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' },
      { id: 'asg-revoked', manager_id: 'cm-revoked-202', candidate_id: 'usr-cand-st10', campaign_id: '501', constituency_name: 'AC Alpha Two', status: 'revoked', is_active: false, created_at: '2026-10-01T00:00:00Z' }
    ],
    volunteers: [
      { id: 'v-301', user_id: 'vol-active-301', email: 'vol.active@test.in', name: 'Active Vol', candidate_id: 'usr-cand-st10', campaign_id: '501', status: 'Approved', is_active: true, is_deleted: false },
      { id: 'v-302', user_id: 'vol-deact-302', email: 'vol.deact@test.in', name: 'Deactivated Vol', candidate_id: 'usr-cand-st10', campaign_id: '501', status: 'Inactive', is_active: false, is_deleted: false }
    ],
    scoped_team_members: [],
    electoral_states: [
      { id: 10, name: 'TestStateTen', state_code: 'T10' },
      { id: 20, name: 'TestStateTwenty', state_code: 'T20' },
      { id: 30, name: 'TestStateThirty', state_code: 'T30' },
      { id: 40, name: 'TestStateForty', state_code: 'T40' },
      { id: 50, name: 'TestStateFifty', state_code: 'T50' },
      { id: 60, name: 'TestStateSixty', state_code: 'T60' },
      { id: 70, name: 'TestStateSeventy', state_code: 'T70' },
      { id: 80, name: 'TestStateEighty', state_code: 'T80' }
    ],
    electoral_pcs: [
      { id: 101, pc_number: 1, pc_code: 'PC-101', name: 'PC State10 One', state_id: 10 },
      { id: 201, pc_number: 2, pc_code: 'PC-201', name: 'PC Metro', state_id: 10 }
    ],
    electoral_acs: [
      { id: 1001, ac_number: 1, ac_code: 'AC-1001', name: 'AC Alpha One', state_id: 10, district_id: 100, pc_id: 101 },
      { id: 1002, ac_number: 2, ac_code: 'AC-1002', name: 'AC Alpha Two', state_id: 10, district_id: 100, pc_id: 101 },
      { id: 3001, ac_number: 1, ac_code: 'AC-3001', name: 'AC Prop Seat', state_id: 30, district_id: 300, pc_id: 301 },
      { id: 4001, ac_number: 1, ac_code: 'AC-4001', name: 'AC Pub Seat', state_id: 40, district_id: 400, pc_id: 401 },
      { id: 5001, ac_number: 1, ac_code: 'AC-5001', name: 'AC Past Seat', state_id: 50, district_id: 500, pc_id: 501 },
      { id: 5002, ac_number: 2, ac_code: 'AC-5002', name: 'AC Future Seat', state_id: 50, district_id: 500, pc_id: 501 },
      { id: 6001, ac_number: 1, ac_code: 'AC-6001', name: 'AC NoPhase Seat', state_id: 60, district_id: 600, pc_id: 601 },
      { id: 7001, ac_number: 1, ac_code: 'AC-7001', name: 'AC Isolated Seat', state_id: 70, district_id: 700, pc_id: 701 },
      { id: 8002, ac_number: 2, ac_code: 'AC-8002', name: 'AC Junction Two', state_id: 80, district_id: 800, pc_id: 801 }
    ],
    electoral_election_types: [
      { id: 'Lok Sabha (Parliament)', code: 'LOK_SABHA', name: 'Lok Sabha', label: 'Lok Sabha (Parliament)', tier: 'Parliamentary', scope: 'National' },
      { id: 'Vidhan Sabha (Assembly)', code: 'VIDHAN_SABHA', name: 'Vidhan Sabha', label: 'Vidhan Sabha (Assembly)', tier: 'State Assembly', scope: 'State' },
      { id: 'Municipal / Ward', code: 'MUNICIPAL', name: 'Municipal', label: 'Municipal / Ward', tier: 'Urban Local Body', scope: 'Municipal' },
      { id: 'Panchayat / Zilla Parishad', code: 'PANCHAYAT', name: 'Panchayat', label: 'Panchayat / Zilla Parishad', tier: 'Rural Local Body', scope: 'Panchayat' }
    ],
    elections: [
      // Concluded election (must be excluded)
      { id: 'EL-CONC', title: 'Old Concluded Election', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2024, state_id: 10, status: 'CONCLUDED', polling_start_date: '2024-05-01', counting_date: '2024-06-04' },
      // State 10 Official ECI multi-phase election
      { id: 'EL-ST10-VS', title: 'TestStateTen Assembly Election 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 10, status: 'GAZETTED_ECI', polling_start_date: '2027-03-01', counting_date: '2027-03-25' },
      // National Lok Sabha election (UNDER_PREPARATION - internal planning)
      { id: 'EL-NAT-LS', title: 'General Lok Sabha Election 2029', election_type_id: 'Lok Sabha (Parliament)', election_year: 2029, state_id: null, status: 'UNDER_PREPARATION', polling_start_date: '2029-04-10', counting_date: '2029-05-20' },
      // State 20 Municipal election (state-wide single phase without AC list, WITH explicit polling times)
      { id: 'EL-ST20-MUN', title: 'TestStateTwenty Municipal Polls 2027', election_type_id: 'Municipal / Ward', election_year: 2027, state_id: 20, status: 'ACTIVE', polling_start_date: '2027-06-15', counting_date: '2027-06-20' },
      // State 30 ONLY PROPOSED election (must NOT become available official countdown)
      { id: 'EL-ST30-PROP', title: 'TestStateThirty Proposed Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 30, status: 'PROPOSED', polling_start_date: '2027-08-01', counting_date: '2027-08-25' },
      // State 40 has BOTH PROPOSED and GAZETTED_ECI (must pick GAZETTED_ECI)
      { id: 'EL-ST40-PROP', title: 'TestStateForty Draft', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 40, status: 'PROPOSED', polling_start_date: '2027-01-05', counting_date: '2027-01-20' },
      { id: 'EL-ST40-PUB', title: 'TestStateForty Official Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 40, status: 'GAZETTED_ECI', polling_start_date: '2027-07-10', counting_date: '2027-07-30' },
      // State 50 multi-phase where AC 5001 (Phase 1) is in the past relative to 2026-11-23, while AC 5002 (Phase 2) is future
      { id: 'EL-ST50-PAST', title: 'TestStateFifty Assembly 2026', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2026, state_id: 50, status: 'GAZETTED_ECI', polling_start_date: '2026-11-01', counting_date: '2099-12-20', result_declaration_date: '2099-12-22' },
      // State 60 election with NO polling phases (milestones fallback)
      { id: 'EL-ST60-NOPH', title: 'TestStateSixty Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 60, status: 'GAZETTED_ECI', nomination_start_date: '2099-01-10', nomination_end_date: '2099-01-17', polling_start_date: '2099-02-15', counting_date: '2099-03-01' },
      // State 80 election with phase covered only via polling_phase_acs junction table
      { id: 'EL-ST80-JUNC', title: 'TestStateEighty Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 80, status: 'GAZETTED_ECI', polling_start_date: '2027-09-01', counting_date: '2027-09-20' }
    ],
    polling_phases: [
      { id: 'PH-ST10-P1', election_id: 'EL-ST10-VS', phase_number: 1, phase_name: 'Phase 1 North', state_id: 10, poll_date: '2027-03-01', counting_date: '2027-03-25', status: 'Scheduled', assigned_acs: [1001], assigned_pcs: [101] },
      { id: 'PH-ST10-P2', election_id: 'EL-ST10-VS', phase_number: 2, phase_name: 'Phase 2 South', state_id: 10, poll_date: '2027-03-08', counting_date: '2027-03-25', status: 'Scheduled', assigned_acs: [1002], assigned_pcs: [101] },
      { id: 'PH-LS-P1', election_id: 'EL-NAT-LS', phase_number: 1, phase_name: 'Phase 1 National', state_id: null, poll_date: '2029-04-10', counting_date: '2029-05-20', status: 'Scheduled', assigned_acs: [], assigned_pcs: [201] },
      { id: 'PH-MUN-P1', election_id: 'EL-ST20-MUN', phase_number: 1, phase_name: 'Single Phase Civic', state_id: 20, poll_date: '2027-06-15', start_time: '07:00 AM', end_time: '06:00 PM', counting_date: '2027-06-20', status: 'Scheduled', assigned_acs: [], assigned_pcs: [] },
      { id: 'PH-ST30-P1', election_id: 'EL-ST30-PROP', phase_number: 1, phase_name: 'Proposed Phase 1', state_id: 30, poll_date: '2027-08-01', counting_date: '2027-08-25', status: 'Scheduled', assigned_acs: [3001], assigned_pcs: [301] },
      { id: 'PH-ST40-P1', election_id: 'EL-ST40-PUB', phase_number: 1, phase_name: 'Official Phase 1', state_id: 40, poll_date: '2027-07-10', counting_date: '2027-07-30', status: 'Active', assigned_acs: [4001], assigned_pcs: [401] },
      { id: 'PH-ST50-P1', election_id: 'EL-ST50-PAST', phase_number: 1, phase_name: 'Past Phase 1', state_id: 50, poll_date: '2020-01-15', counting_date: '2099-12-20', status: 'Active', assigned_acs: [5001], assigned_pcs: [501] },
      { id: 'PH-ST50-P2', election_id: 'EL-ST50-PAST', phase_number: 2, phase_name: 'Future Phase 2', state_id: 50, poll_date: '2099-05-15', counting_date: '2099-12-20', status: 'Scheduled', assigned_acs: [5002], assigned_pcs: [501] },
      { id: 'PH-ST80-P1', election_id: 'EL-ST80-JUNC', phase_number: 1, phase_name: 'Junction Phase 1', state_id: 80, poll_date: '2027-09-01', counting_date: '2027-09-20', status: 'Scheduled', assigned_acs: [], assigned_pcs: [] }
    ],
    polling_phase_acs: [
      { phase_id: 'PH-ST80-P1', ac_id: 8002 }
    ],
    polling_phase_pcs: []
  };
}

function createMockPool(state) {
  const query = async (sqlRaw, params = []) => {
    const sql = String(sqlRaw).replace(/\s+/g, ' ').trim();
    const upper = sql.toUpperCase();

    if (upper.includes('FROM USERS WHERE')) {
      const p0 = params[0];
      const p1 = params[1];
      if (Array.isArray(p0)) {
        const set = new Set(p0.map(x => String(x).toLowerCase()));
        const found = state.users.filter(u => set.has(String(u.id).toLowerCase()) || set.has(String(u.user_code || '').toLowerCase()));
        return { rows: found.map(u => ({ ...u })), rowCount: found.length };
      }
      const s0 = String(p0 ?? '').toLowerCase();
      const s1 = String(p1 ?? '').toLowerCase();
      const found = state.users.filter(u =>
        String(u.id).toLowerCase() === s0 ||
        String(u.user_code || '').toLowerCase() === s0 ||
        (u.email && (u.email.toLowerCase() === s0 || (s1 && u.email.toLowerCase() === s1)))
      );
      return { rows: found.map(u => ({ ...u })), rowCount: found.length };
    }

    if (upper.includes('FROM CANDIDATES')) {
      const p0 = params[0];
      const keys = Array.isArray(p0) ? p0.map(x => String(x).toLowerCase()) : [String(p0 ?? '').toLowerCase()];
      const keySet = new Set(keys);
      const found = state.candidates.filter(c =>
        keySet.has(String(c.id).toLowerCase()) ||
        keySet.has(String(c.user_id || '').toLowerCase()) ||
        keySet.has(String(c.candidate_code || '').toLowerCase())
      );
      return { rows: found.map(c => ({ ...c })), rowCount: found.length };
    }

    if (upper.includes('FROM CAMPAIGNS')) {
      if (Array.isArray(params[0])) {
        const candKeys = new Set(params[0].map(x => String(x).toLowerCase()));
        const campKeys = new Set((params[1] || []).map(x => String(x).toLowerCase()));
        const found = state.campaigns.filter(c =>
          candKeys.has(String(c.candidate_id || '').toLowerCase()) ||
          campKeys.has(String(c.id).toLowerCase()) ||
          campKeys.has(String(c.campaign_code || '').toLowerCase())
        );
        return { rows: found.map(c => ({ ...c })), rowCount: found.length };
      }
      const target = String(params[0] ?? '').toLowerCase();
      const found = state.campaigns.filter(c => String(c.id).toLowerCase() === target || String(c.campaign_code || '').toLowerCase() === target);
      return { rows: found.map(c => ({ ...c })), rowCount: found.length };
    }

    if (upper.includes('FROM CAMPAIGN_MANAGERS')) {
      const ids = new Set((Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x).toLowerCase()));
      const email = String(params[1] ?? '').toLowerCase();
      const found = state.campaign_managers.filter(cm => ids.has(String(cm.id).toLowerCase()) || (email && String(cm.email || '').toLowerCase() === email));
      return { rows: found.map(cm => ({ ...cm })), rowCount: found.length };
    }

    if (upper.includes('FROM CAMPAIGN_MANAGER_ASSIGNMENTS')) {
      const ids = new Set((Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x).toLowerCase()));
      const found = state.campaign_manager_assignments.filter(a => ids.has(String(a.manager_id || '').toLowerCase()));
      return { rows: found.map(a => ({ ...a })), rowCount: found.length };
    }

    if (upper.includes('FROM VOLUNTEERS')) {
      const ids = new Set((Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x).toLowerCase()));
      const email = String(params[1] ?? '').toLowerCase();
      const found = state.volunteers.filter(v =>
        ids.has(String(v.user_id || '').toLowerCase()) ||
        ids.has(String(v.id).toLowerCase()) ||
        (email && String(v.email || '').toLowerCase() === email)
      );
      return { rows: found.map(v => ({ ...v })), rowCount: found.length };
    }

    if (upper.includes('FROM SCOPED_TEAM_MEMBERS')) {
      const ids = new Set((Array.isArray(params[0]) ? params[0] : [params[0]]).map(x => String(x).toLowerCase()));
      const email = String(params[1] ?? '').toLowerCase();
      const found = state.scoped_team_members.filter(tm =>
        ids.has(String(tm.member_id || '').toLowerCase()) ||
        ids.has(String(tm.id).toLowerCase()) ||
        (email && String(tm.email || '').toLowerCase() === email)
      );
      return { rows: found.map(tm => ({ ...tm })), rowCount: found.length };
    }

    if (upper.includes('FROM ELECTORAL_STATES')) {
      const p0 = params[0];
      const p1 = params[1];
      if (p1 !== undefined) {
        const numId = p0 !== null && p0 !== undefined ? Number(p0) : null;
        const txt = String(p1 || '').toLowerCase().trim();
        const found = state.electoral_states.filter(s =>
          (numId !== null && s.id === numId) ||
          s.name.toLowerCase() === txt ||
          s.state_code.toLowerCase() === txt
        );
        return { rows: found.map(s => ({ ...s })), rowCount: found.length };
      }
      const found = state.electoral_states.filter(s => Number(s.id) === Number(p0));
      return { rows: found.map(s => ({ ...s })), rowCount: found.length };
    }

    if (upper.includes('FROM ELECTORAL_ACS')) {
      const key = String(params[0] ?? '').toLowerCase();
      const stFilter = params.length >= 2 && params[1] !== null && params[1] !== undefined ? Number(params[1]) : null;
      const found = state.electoral_acs.filter(a => {
        if (stFilter !== null && a.state_id !== stFilter) return false;
        return String(a.id) === key || String(a.ac_code || '').toLowerCase() === key || String(a.ac_number) === key || a.name.toLowerCase() === String(params[1] || '').toLowerCase();
      });
      return { rows: found.map(a => ({ ...a })), rowCount: found.length };
    }

    if (upper.includes('FROM ELECTORAL_PCS')) {
      const key = String(params[0] ?? '').toLowerCase();
      const stFilter = params[1] !== null && params[1] !== undefined ? Number(params[1]) : null;
      const found = state.electoral_pcs.filter(p => {
        if (stFilter !== null && p.state_id !== stFilter) return false;
        return String(p.id) === key || String(p.pc_code || '').toLowerCase() === key || String(p.pc_number) === key;
      });
      return { rows: found.map(p => ({ ...p })), rowCount: found.length };
    }

    if (upper.includes('FROM ELECTIONS E')) {
      const rows = state.elections.map(e => {
        const et = state.electoral_election_types.find(t =>
          t.id === e.election_type_id || t.code === e.election_type_id || t.label === e.election_type_id || t.name === e.election_type_id
        );
        const st = state.electoral_states.find(s => s.id === e.state_id);
        return {
          ...e,
          et_code: et?.code || null,
          et_name: et?.name || null,
          et_label: et?.label || null,
          et_tier: et?.tier || null,
          et_scope: et?.scope || null,
          state_name: st?.name || null,
          state_code: st?.state_code || null
        };
      });
      return { rows, rowCount: rows.length };
    }

    if (upper.includes('FROM POLLING_PHASES')) {
      const elId = String(params[0] ?? '');
      const rows = state.polling_phases.filter(ph => ph.election_id === elId).sort((a, b) => a.phase_number - b.phase_number);
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM POLLING_PHASE_ACS')) {
      const ids = new Set(params[0] || []);
      const rows = state.polling_phase_acs.filter(r => ids.has(r.phase_id));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    if (upper.includes('FROM POLLING_PHASE_PCS')) {
      const ids = new Set(params[0] || []);
      const rows = state.polling_phase_pcs.filter(r => ids.has(r.phase_id));
      return { rows: rows.map(r => ({ ...r })), rowCount: rows.length };
    }

    return { rows: [], rowCount: 0 };
  };

  return { query };
}

function makeJwt(user) {
  return signToken({
    userId: user.id,
    id: user.id,
    userCode: user.user_code,
    email: user.email,
    role: user.role,
    tokenVersion: user.token_version ?? 1
  });
}

async function runSimulatedHttpSuite() {
  console.log('=== PART 1: SIMULATED DB + EXPRESS HTTP + REAL JWT 22-SCENARIO SUITE ===');
  const state = createGenericTestState();
  const mockPool = createMockPool(state);

  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(mockPool));
  registerElectoralRoutes(app, mockPool);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const callApi = async (token, qs = '') => {
    const res = await fetch(`${baseUrl}/api/elections/my-active${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    const body = await res.json();
    return { status: res.status, body };
  };

  try {
    // 1. Unauthenticated access rejected
    const s1 = await callApi(null);
    assert.equal(s1.status, 401);
    console.log('  [PASS 01] Unauthenticated request returns 401.');

    // 2. Candidate Vidhan Sabha multi-phase AC matching (must pick Phase 2 for AC 1002, not Phase 1!)
    const s2 = await callApi(makeJwt(state.users[0]));
    assert.equal(s2.status, 200);
    assert.equal(s2.body.data.available, true);
    assert.equal(s2.body.data.electionId, 'EL-ST10-VS');
    assert.equal(s2.body.data.phaseId, 'PH-ST10-P2');
    assert.equal(s2.body.data.phaseNumber, 2);
    assert.equal(s2.body.data.milestoneDate, '2027-03-08');
    assert.equal(s2.body.data.jurisdiction.acId, 1002);
    assert.equal(s2.body.data.isOfficialEci, true);
    assert.equal(s2.body.data.publicationStatus, 'PUBLISHED');
    assert.equal(s2.body.data.timesAvailable, false);
    assert.equal(s2.body.data.startTime, null);
    assert.equal(s2.body.data.timezone, 'Asia/Kolkata');
    console.log('  [PASS 02] Candidate multi-phase AC targeting picks Phase 2 (AC 1002), exact date, null missing times.');

    // 3. Candidate with suspended campaign fails closed
    const s3 = await callApi(makeJwt(state.users[1]));
    assert.equal(s3.status, 200);
    assert.equal(s3.body.data.available, false);
    assert.equal(s3.body.data.unavailableCode, 'CAMPAIGN_INACTIVE');
    console.log('  [PASS 03] Candidate with suspended campaign fails closed (available=false, CAMPAIGN_INACTIVE).');

    // 4. Cross-candidate spoofing blocked with 403
    const s4 = await callApi(makeJwt(state.users[0]), '?candidateId=cand-pub');
    assert.equal(s4.status, 403);
    assert.equal(s4.body.code, 'FORBIDDEN_CANDIDATE_ACCESS');
    console.log('  [PASS 04] Cross-candidate query parameter spoofing blocked with 403.');

    // 5. Lok Sabha candidate matches National/Parliamentary election & PC coverage (Internal Planning)
    const s5 = await callApi(makeJwt(state.users[2]));
    assert.equal(s5.status, 200);
    assert.equal(s5.body.data.available, true);
    assert.equal(s5.body.data.electionId, 'EL-NAT-LS');
    assert.equal(s5.body.data.phaseId, 'PH-LS-P1');
    assert.equal(s5.body.data.isOfficialEci, false);
    assert.equal(s5.body.data.publicationStatus, 'INTERNAL_PLANNING');
    console.log('  [PASS 05] Lok Sabha Parliamentary candidate resolves National election & PC phase with INTERNAL_PLANNING flag.');

    // 6. Local body (Municipal) election + state-wide phase (empty AC/PC) + explicit polling times preserved
    const s6 = await callApi(makeJwt(state.users[3]));
    assert.equal(s6.status, 200);
    assert.equal(s6.body.data.available, true);
    assert.equal(s6.body.data.electionId, 'EL-ST20-MUN');
    assert.equal(s6.body.data.phaseId, 'PH-MUN-P1');
    assert.equal(s6.body.data.timesAvailable, true);
    assert.equal(s6.body.data.startTime, '07:00 AM');
    assert.equal(s6.body.data.endTime, '06:00 PM');
    assert.equal(s6.body.data.timezone, 'Asia/Kolkata');
    console.log('  [PASS 06] Municipal local election + state-wide phase + explicit polling times (07:00 AM–06:00 PM) verified.');

    // 7. PROPOSED unpublished election MUST NOT be marked official ECI or active countdown
    const s7 = await callApi(makeJwt(state.users[4]));
    assert.equal(s7.status, 200);
    assert.equal(s7.body.data.available, false);
    assert.equal(s7.body.data.unavailableCode, 'ELECTION_PROPOSED_UNPUBLISHED');
    assert.equal(s7.body.data.lifecycleStatus, 'PROPOSED');
    assert.equal(s7.body.data.publicationStatus, 'UNPUBLISHED_PROPOSED');
    assert.equal(s7.body.data.isOfficialEci, false);
    assert.equal(s7.body.data.electionId, 'EL-ST30-PROP');
    assert.equal(s7.body.data.remainingSeconds, null);
    console.log('  [PASS 07] PROPOSED unpublished election returns safe pending/unavailable state (never ECI Mandatory).');

    // 8. When BOTH PROPOSED and GAZETTED_ECI exist in same state, GAZETTED_ECI wins cleanly
    const s8 = await callApi(makeJwt(state.users[5]));
    assert.equal(s8.status, 200);
    assert.equal(s8.body.data.available, true);
    assert.equal(s8.body.data.electionId, 'EL-ST40-PUB');
    assert.equal(s8.body.data.isOfficialEci, true);
    assert.equal(s8.body.data.publicationStatus, 'PUBLISHED');
    console.log('  [PASS 08] Official GAZETTED_ECI election takes priority over PROPOSED in same jurisdiction.');

    // 9. Multi-phase past phase for AC 5001 does NOT leak AC 5002's future Phase 2; moves to post-poll counting milestone
    const s9 = await callApi(makeJwt(state.users[6]));
    assert.equal(s9.status, 200);
    assert.equal(s9.body.data.available, true);
    assert.equal(s9.body.data.phaseId, 'PH-ST50-P1');
    assert.equal(s9.body.data.milestoneType, 'Vote Counting');
    assert.equal(s9.body.data.milestoneDate, '2099-12-20');
    console.log('  [PASS 09] Past constituency phase transitions to Vote Counting instead of leaking another constituency Phase 2.');

    // 10. Election without phases falls back to statutory milestones chronologically
    const s10 = await callApi(makeJwt(state.users[7]));
    assert.equal(s10.status, 200);
    assert.equal(s10.body.data.available, true);
    assert.equal(s10.body.data.electionId, 'EL-ST60-NOPH');
    assert.equal(s10.body.data.phaseId, null);
    assert.equal(s10.body.data.milestoneType, 'Nomination Opening');
    assert.equal(s10.body.data.milestoneDate, '2099-01-10');
    console.log('  [PASS 10] Phase-less election falls back cleanly to earliest upcoming statutory milestone.');

    // 11. Isolated state with zero elections fails closed (no cross-state fallback)
    const s11 = await callApi(makeJwt(state.users[8]));
    assert.equal(s11.status, 200);
    assert.equal(s11.body.data.available, false);
    assert.equal(s11.body.data.stateId, 70);
    console.log('  [PASS 11] State with zero configured elections fails closed with zero cross-state leakage.');

    // 12. Campaign Manager active assignment overrides stale users.state and supports assignment switching
    const s12a = await callApi(makeJwt(state.users[9]));
    assert.equal(s12a.status, 200);
    assert.equal(s12a.body.data.available, true);
    assert.equal(s12a.body.data.electionId, 'EL-ST10-VS');
    assert.equal(s12a.body.data.phaseId, 'PH-ST10-P2');

    const s12b = await callApi(makeJwt(state.users[9]), '?assignmentId=asg-ls');
    assert.equal(s12b.status, 200);
    assert.equal(s12b.body.data.available, true);
    assert.equal(s12b.body.data.electionId, 'EL-NAT-LS');
    console.log('  [PASS 12] Campaign Manager ignores stale users.state and switches deterministically across owned assignments.');

    // 13. Campaign Manager attempting to access unowned/revoked assignmentId gets 403
    const s13 = await callApi(makeJwt(state.users[9]), '?assignmentId=asg-revoked');
    assert.equal(s13.status, 403);
    assert.equal(s13.body.code, 'FORBIDDEN_ASSIGNMENT_ACCESS');
    console.log('  [PASS 13] Campaign Manager requesting revoked/unowned assignmentId rejected with 403.');

    // 14. Revoked Campaign Manager fails closed even with legacy users.assigned_candidate_id populated
    const s14 = await callApi(makeJwt(state.users[10]));
    assert.equal(s14.status, 200);
    assert.equal(s14.body.data.available, false);
    assert.equal(s14.body.data.unavailableCode, 'NO_ACTIVE_ASSIGNMENT');
    console.log('  [PASS 14] Revoked Campaign Manager fails closed (NO_ACTIVE_ASSIGNMENT).');

    // 15. Active Volunteer resolves owning candidate/campaign geography ignoring stale users.state
    const s15 = await callApi(makeJwt(state.users[11]));
    assert.equal(s15.status, 200);
    assert.equal(s15.body.data.available, true);
    assert.equal(s15.body.data.electionId, 'EL-ST10-VS');
    assert.equal(s15.body.data.phaseId, 'PH-ST10-P2');
    console.log('  [PASS 15] Active Volunteer resolves owning candidate/campaign schedule ignoring stale users.state.');

    // 16. Deactivated volunteer fails closed even with legacy users.assigned_candidate_id
    const s16 = await callApi(makeJwt(state.users[12]));
    assert.equal(s16.status, 200);
    assert.equal(s16.body.data.available, false);
    assert.equal(s16.body.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_INACTIVE');
    console.log('  [PASS 16] Deactivated volunteer fails closed (VOLUNTEER_ASSIGNMENT_INACTIVE).');

    // 17. Unassigned volunteer with matching display name ('Active Vol') gets NO access
    const s17 = await callApi(makeJwt(state.users[13]));
    assert.equal(s17.status, 200);
    assert.equal(s17.body.data.available, false);
    assert.equal(s17.body.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_MISSING');
    console.log('  [PASS 17] Display-name matching rejected; unassigned imposter fails closed.');

    // 18. Relational polling_phase_acs junction coverage works even when assigned_acs JSONB is empty
    const s18 = await callApi(makeJwt(state.users[16]));
    assert.equal(s18.status, 200);
    assert.equal(s18.body.data.available, true);
    assert.equal(s18.body.data.electionId, 'EL-ST80-JUNC');
    assert.equal(s18.body.data.phaseId, 'PH-ST80-P1');
    console.log('  [PASS 18] Relational polling_phase_acs junction coverage resolves Phase 1 when JSONB assigned_acs is empty.');

    // 19. Scoped Admin bound to assigned_candidate_id and blocked from cross-candidate access
    const s19a = await callApi(makeJwt(state.users[14]));
    assert.equal(s19a.status, 200);
    assert.equal(s19a.body.data.electionId, 'EL-ST10-VS');
    const s19b = await callApi(makeJwt(state.users[14]), '?candidateId=cand-pub');
    assert.equal(s19b.status, 403);
    console.log('  [PASS 19] Scoped Admin enforced within assigned candidate and blocked (403) from cross-candidate access.');

    // 20. Super Admin global overview + explicit state filter (still respects PROPOSED policy)
    const s20a = await callApi(makeJwt(state.users[15]));
    assert.equal(s20a.status, 200);
    assert.equal(s20a.body.data.available, true);
    assert.equal(s20a.body.data.isOfficialEci, true);
    const s20b = await callApi(makeJwt(state.users[15]), '?stateId=30');
    assert.equal(s20b.status, 200);
    assert.equal(s20b.body.data.available, false);
    assert.equal(s20b.body.data.lifecycleStatus, 'PROPOSED');
    console.log('  [PASS 20] Super Admin overview prioritizes GAZETTED_ECI and still blocks PROPOSED from official countdown.');

    // 21. Direct unit check of Asia/Kolkata (+05:30) timezone boundaries and remainingSeconds accuracy
    const istEpoch = computeIstEpochMs('2027-06-15', '07:00:00');
    const nowBefore = Date.parse('2027-06-15T06:30:00+05:30');
    const directRes = await resolveUserActiveElectionCountdown(mockPool, state.users[3], { nowMs: nowBefore });
    assert.equal(directRes.data.available, true);
    assert.equal(directRes.data.remainingSeconds, 1800); // exact 30 min = 1800s to 07:00 IST
    assert.equal(formatDateInIST(Date.parse('2027-06-15T19:00:00Z')), '2027-06-16'); // UTC 19:00 = next day in IST!
    assert.equal(classifyElectionLifecycle({ status: 'PROPOSED' }).isOfficialEci, false);
    assert.equal(classifyElectionLifecycle({ status: 'UNDER_PREPARATION' }).isOfficialEci, false);
    assert.equal(classifyElectionLifecycle({ status: 'GAZETTED_ECI' }).isOfficialEci, true);
    console.log('  [PASS 21] Asia/Kolkata (+05:30) rollover and exact remainingSeconds calculation verified.');

    // 22. Frontend component hygiene checks (auth deps, stale state clearing, no localStorage schedule caching, no hardcoded fallback dates)
    const countdownSrc = fs.readFileSync(path.join(ROOT, 'src/components/roadmap/UserElectionCountdown.jsx'), 'utf8');
    const idHeaderSrc = fs.readFileSync(path.join(ROOT, 'src/components/candidate/CandidateIdentityHeader.jsx'), 'utf8');
    assert.ok(countdownSrc.includes('useAuth'), 'UserElectionCountdown must depend on useAuth');
    assert.ok(!countdownSrc.includes('localStorage'), 'UserElectionCountdown must not use localStorage');
    assert.ok(countdownSrc.includes('Schedule Pending Official Publication'), 'Must separate PROPOSED pending state');
    assert.ok(!idHeaderSrc.includes('2026-10-18'), 'CandidateIdentityHeader must not hardcode 2026-10-18');
    assert.ok(!idHeaderSrc.includes('days: 48'), 'CandidateIdentityHeader must not hardcode 48 days');
    console.log('  [PASS 22] Frontend UserElectionCountdown & CandidateIdentityHeader static hygiene assertions passed.');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function runLiveNeonReadOnlyVerification() {
  console.log('\n=== PART 2: LIVE NEON POSTGRESQL READ-ONLY VERIFICATION (ZERO WRITES) ===');
  if (!process.env.DATABASE_URL) {
    console.log('  [SKIP] DATABASE_URL not configured.');
    return;
  }

  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    // 1. Candidate Azzu Bedi (13067, Punjab, AC 1196 Bathinda Urban)
    const azzuRes = await resolveUserActiveElectionCountdown(pool, { id: 13067, user_code: 'usr_cand_1794062171646_1704fb', role: 'candidate' });
    assert.equal(azzuRes.httpStatus, 200);
    assert.equal(azzuRes.data.available, false);
    assert.equal(azzuRes.data.unavailableCode, 'ELECTION_PROPOSED_UNPUBLISHED');
    assert.equal(azzuRes.data.electionId, 'ELEC-2027-ST16-8447');
    assert.equal(azzuRes.data.state, 'Punjab');
    assert.equal(azzuRes.data.stateId, 16);
    assert.equal(azzuRes.data.jurisdiction.acId, 1196);
    assert.equal(azzuRes.data.lifecycleStatus, 'PROPOSED');
    assert.equal(azzuRes.data.isOfficialEci, false);
    assert.equal(azzuRes.data.timesAvailable, false);
    assert.equal(azzuRes.data.timezone, CANONICAL_TIMEZONE);
    console.log('  [PASS LIVE] Azzu Bedi (Candidate): Punjab / AC 1196 -> ELEC-2027-ST16-8447 (PROPOSED -> safe unavailable, no UP leak).');

    // 2. Campaign Manager Aman K (13121, stale users.state='Uttar Pradesh', active assignment for Azzu Bedi)
    const amanRes = await resolveUserActiveElectionCountdown(pool, { id: 13121, user_code: 'cm-1794077280304', role: 'campaign_manager' });
    assert.equal(amanRes.httpStatus, 200);
    assert.equal(amanRes.data.available, false);
    assert.equal(amanRes.data.electionId, 'ELEC-2027-ST16-8447');
    assert.equal(amanRes.data.state, 'Punjab');
    assert.equal(amanRes.data.jurisdiction.acId, 1196);
    assert.equal(amanRes.data.lifecycleStatus, 'PROPOSED');
    assert.equal(amanRes.data.isOfficialEci, false);
    console.log('  [PASS LIVE] Aman K (Campaign Manager): Ignores stale UP state -> Punjab / AC 1196 / ELEC-2027-ST16-8447 (PROPOSED).');

    // 3. Volunteer Preeti Singh (13071, stale users.state='Uttar Pradesh', active volunteer for Azzu Bedi)
    const preetiRes = await resolveUserActiveElectionCountdown(pool, { id: 13071, user_code: 'coord-39ji-4', role: 'volunteer' });
    assert.equal(preetiRes.httpStatus, 200);
    assert.equal(preetiRes.data.available, false);
    assert.equal(preetiRes.data.electionId, 'ELEC-2027-ST16-8447');
    assert.equal(preetiRes.data.state, 'Punjab');
    assert.equal(preetiRes.data.jurisdiction.acId, 1196);
    assert.equal(preetiRes.data.lifecycleStatus, 'PROPOSED');
    console.log('  [PASS LIVE] Preeti Singh (Volunteer): Ignores stale UP state -> Punjab / AC 1196 / ELEC-2027-ST16-8447 (PROPOSED).');

    // 4. Volunteer / Booth Incharge Yogesh Goswami (13119, stale users.state='Uttar Pradesh')
    const yogeshRes = await resolveUserActiveElectionCountdown(pool, { id: 13119, user_code: 'bp-45pr-56', role: 'volunteer' });
    assert.equal(yogeshRes.httpStatus, 200);
    assert.equal(yogeshRes.data.available, false);
    assert.equal(yogeshRes.data.electionId, 'ELEC-2027-ST16-8447');
    assert.equal(yogeshRes.data.state, 'Punjab');
    assert.equal(yogeshRes.data.jurisdiction.acId, 1196);
    assert.equal(yogeshRes.data.lifecycleStatus, 'PROPOSED');
    console.log('  [PASS LIVE] Yogesh Goswami (Volunteer): Ignores stale UP state -> Punjab / AC 1196 / ELEC-2027-ST16-8447 (PROPOSED).');

    // 5. Candidate Jamun Devi (13122, Uttar Pradesh, AC 1716 Muzaffarnagar)
    const jamunRes = await resolveUserActiveElectionCountdown(pool, { id: 13122, user_code: 'usr_cand_1794341790652_c57af7', role: 'candidate' });
    assert.equal(jamunRes.httpStatus, 200);
    assert.equal(jamunRes.data.state, 'Uttar Pradesh');
    assert.equal(jamunRes.data.electionId, 'ELEC-2026-UP-AE');
    assert.equal(jamunRes.data.isOfficialEci, false);
    assert.notEqual(jamunRes.data.phaseId, 'PHASE-UP-2026-P4', 'Must not falsely jump to Lucknow Central Phase 4');
    console.log(`  [PASS LIVE] Jamun Devi (UP AC 1716): state=${jamunRes.data.state}, available=${jamunRes.data.available}, code=${jamunRes.data.unavailableCode || jamunRes.data.milestoneType}, phaseId=${jamunRes.data.phaseId}.`);
  } finally {
    await pool.end();
  }
}

async function main() {
  await runSimulatedHttpSuite();
  await runLiveNeonReadOnlyVerification();
  console.log('\nALL P1-C.3 ELECTION COUNTDOWN CHECKS PASSED.');
}

main().catch(err => {
  console.error('\n[FAIL] P1-C.3 Suite failed:', err);
  process.exit(1);
});
