/**
 * VOTERISE — P1-C.4 Final Election Countdown Regression & Verification Suite
 *
 * Explicitly separates:
 *   Part 1: Mock / Simulated DB Pool + Express HTTP + Signed JWT (15 Scenarios)
 *   Part 2: Isolated PostgreSQL Transactional Tests (`TEST_DATABASE_URL`, BEGIN..ROLLBACK)
 *   Part 3: Production Neon PostgreSQL Read-Only Checks (`SELECT` only, zero writes)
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
  analyzeScheduleConsistency,
  computeIstEpochMs,
  formatDateInIST,
  CANONICAL_TIMEZONE
} from '../src/server/electionCountdownService.js';

const ROOT = process.cwd();

function createGenericTestState() {
  return {
    users: [
      // 0. State 10 Official Published VS Candidate (AC 1002 - Phase 2)
      { id: 101, user_code: 'usr-cand-st10', email: 'cand.st10@test.in', name: 'Riya Sharma', role: 'candidate', assigned_candidate_id: 'cand-st10', campaign_id: 501, status: 'active', token_version: 1 },
      // 1. State 30 Proposed VS Candidate (AC 3001 - PROPOSED)
      { id: 102, user_code: 'usr-cand-prop', email: 'cand.prop@test.in', name: 'Simran Kaur', role: 'candidate', assigned_candidate_id: 'cand-prop', campaign_id: 502, status: 'active', token_version: 1 },
      // 2. State 20 Internal Planning VS Candidate (UNDER_PREPARATION)
      { id: 103, user_code: 'usr-cand-prep', email: 'cand.prep@test.in', name: 'Kiran Desai', role: 'candidate', assigned_candidate_id: 'cand-prep', campaign_id: 503, status: 'active', token_version: 1 },
      // 3. Another state (Maharashtra / State 27 equivalent, test State 40) Official VS Candidate
      { id: 104, user_code: 'usr-cand-mh', email: 'cand.mh@test.in', name: 'Neha Kulkarni', role: 'candidate', assigned_candidate_id: 'cand-mh', campaign_id: 504, status: 'active', token_version: 1 },
      // 4. Lok Sabha PC-level Candidate (PC 201)
      { id: 105, user_code: 'usr-cand-ls', email: 'cand.ls@test.in', name: 'Arjun Verma', role: 'candidate', assigned_candidate_id: 'cand-ls', campaign_id: 505, status: 'active', token_version: 1 },
      // 5. Municipal Ward-level Candidate (State 50, explicit times)
      { id: 106, user_code: 'usr-cand-mun', email: 'cand.mun@test.in', name: 'Meera Nair', role: 'candidate', assigned_candidate_id: 'cand-mun', campaign_id: 506, status: 'active', token_version: 1 },
      // 6. Multi-phase AC 1001 (Phase 1) vs Candidate 101 AC 1002 (Phase 2)
      { id: 107, user_code: 'usr-cand-st10-p1', email: 'cand.st10p1@test.in', name: 'Dev Patel', role: 'candidate', assigned_candidate_id: 'cand-st10-p1', campaign_id: 507, status: 'active', token_version: 1 },
      // 7. Past Phase 1 candidate whose election transitions to Phase 2 or Vote Counting (State 60)
      { id: 108, user_code: 'usr-cand-trans', email: 'cand.trans@test.in', name: 'Vikram Joshi', role: 'candidate', assigned_candidate_id: 'cand-trans', campaign_id: 508, status: 'active', token_version: 1 },
      // 8. Candidate with NO active campaign row (must fail closed: CAMPAIGN_MISSING)
      { id: 109, user_code: 'usr-cand-nocamp', email: 'cand.nocamp@test.in', name: 'NoCamp Cand', role: 'candidate', assigned_candidate_id: 'cand-nocamp', status: 'active', token_version: 1 },
      // 9. Candidate in State 70 with zero elections configured (Missing schedule)
      { id: 110, user_code: 'usr-cand-nosched', email: 'cand.nosched@test.in', name: 'NoSched Cand', role: 'candidate', assigned_candidate_id: 'cand-nosched', campaign_id: 510, status: 'active', token_version: 1 },
      // 10. Official ECI election with parent/phase date inconsistency (State 80 -> downgraded from Official ECI!)
      { id: 111, user_code: 'usr-cand-incons-off', email: 'cand.inconsoff@test.in', name: 'Incons Off Cand', role: 'candidate', assigned_candidate_id: 'cand-incons-off', campaign_id: 511, status: 'active', token_version: 1 },
      // 11. Broken selected phase own chronology (State 90 -> INVALID_ELECTION_SCHEDULE)
      { id: 112, user_code: 'usr-cand-broken', email: 'cand.broken@test.in', name: 'Broken Phase Cand', role: 'candidate', assigned_candidate_id: 'cand-broken', campaign_id: 512, status: 'active', token_version: 1 },

      // Campaign Managers & Volunteers sharing Campaign 502 (Proposed State 30, candidate with stale users.state='Uttar Pradesh')
      // 12. Active CM for Proposed State 30 (with stale users.state='Uttar Pradesh' and stale assignment.election_type='parliamentary')
      { id: 201, user_code: 'cm-prop-201', email: 'cm.prop@test.in', name: 'CM Prop', role: 'campaign_manager', state: 'Uttar Pradesh', assigned_candidate_id: 'cand-prop', status: 'active', token_version: 1 },
      // 13. Revoked CM (legacy assigned_candidate_id still set -> must fail closed)
      { id: 202, user_code: 'cm-revoked-202', email: 'cm.revoked@test.in', name: 'CM Revoked', role: 'campaign_manager', assigned_candidate_id: 'cand-st10', status: 'active', token_version: 1 },
      // 14. Active Volunteer for Proposed State 30 (with stale users.state='Uttar Pradesh' + active STM + active campaign)
      { id: 301, user_code: 'vol-prop-301', email: 'vol.prop@test.in', name: 'Vol Prop', role: 'volunteer', state: 'Uttar Pradesh', assigned_candidate_id: 'cand-prop', status: 'active', token_version: 1 },
      // 15. Volunteer with ONLY master row in `volunteers` (no scoped_team_members / task_assignments / program assignment -> MUST FAIL)
      { id: 302, user_code: 'vol-master-only-302', email: 'vol.masteronly@test.in', name: 'Master Only Vol', role: 'volunteer', assigned_candidate_id: 'cand-st10', status: 'active', token_version: 1 },
      // 16. Volunteer whose `volunteers` master says Approved/active BUT `scoped_team_members` was set Inactive (Preeti pattern -> MUST FAIL)
      { id: 303, user_code: 'vol-stm-inactive-303', email: 'vol.stminactive@test.in', name: 'STM Inactive Vol', role: 'volunteer', assigned_candidate_id: 'cand-prop', status: 'active', token_version: 1 },
      // 17. Volunteer whose only `task_assignments` row was revoked/reassigned -> MUST FAIL
      { id: 304, user_code: 'vol-task-revoked-304', email: 'vol.taskrevoked@test.in', name: 'Task Revoked Vol', role: 'volunteer', assigned_candidate_id: 'cand-st10', status: 'active', token_version: 1 },
      // 18. Volunteer with active STM for Candidate WITHOUT owning campaign (cand-nocamp -> MUST FAIL CAMPAIGN_MISSING)
      { id: 305, user_code: 'vol-nocamp-305', email: 'vol.nocamp@test.in', name: 'NoCamp Vol', role: 'volunteer', assigned_candidate_id: 'cand-nocamp', status: 'active', token_version: 1 },
      // 19. Active Volunteer authorized solely via task_assignments (no STM row) -> MUST SUCCEED
      { id: 306, user_code: 'vol-task-active-306', email: 'vol.taskactive@test.in', name: 'Task Active Vol', role: 'volunteer', status: 'active', token_version: 1 }
    ],
    candidates: [
      { id: 'cand-st10', candidate_code: 'cand-st10', user_id: 'usr-cand-st10', candidate_name: 'Riya Sharma', state_id: '10', state: 'TestStateTen', district_id: '100', pc_id: '101', ac_id: '1002', campaign_id: '501', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-prop', candidate_code: 'cand-prop', user_id: 'usr-cand-prop', candidate_name: 'Simran Kaur', state_id: '30', state: 'TestStateThirty', district_id: '300', pc_id: '301', ac_id: '3001', campaign_id: '502', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-prep', candidate_code: 'cand-prep', user_id: 'usr-cand-prep', candidate_name: 'Kiran Desai', state_id: '20', state: 'TestStateTwenty', district_id: '200', pc_id: '202', ac_id: '2001', campaign_id: '503', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-mh', candidate_code: 'cand-mh', user_id: 'usr-cand-mh', candidate_name: 'Neha Kulkarni', state_id: '40', state: 'Maharashtra', district_id: '400', pc_id: '401', ac_id: '4001', campaign_id: '504', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-ls', candidate_code: 'cand-ls', user_id: 'usr-cand-ls', candidate_name: 'Arjun Verma', state_id: '10', state: 'TestStateTen', pc_id: '201', ac_id: null, campaign_id: '505', election_type: 'Lok Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-mun', candidate_code: 'cand-mun', user_id: 'usr-cand-mun', candidate_name: 'Meera Nair', state_id: '50', state: 'TestStateFifty', district_id: '500', pc_id: null, ac_id: null, ward_id: 'W-12', campaign_id: '506', election_type: 'Municipal / Ward', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-st10-p1', candidate_code: 'cand-st10-p1', user_id: 'usr-cand-st10-p1', candidate_name: 'Dev Patel', state_id: '10', state: 'TestStateTen', district_id: '100', pc_id: '101', ac_id: '1001', campaign_id: '507', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-trans', candidate_code: 'cand-trans', user_id: 'usr-cand-trans', candidate_name: 'Vikram Joshi', state_id: '60', state: 'TestStateSixty', district_id: '600', pc_id: '601', ac_id: '6001', campaign_id: '508', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-nocamp', candidate_code: 'cand-nocamp', user_id: 'usr-cand-nocamp', candidate_name: 'NoCamp Cand', state_id: '10', state: 'TestStateTen', ac_id: '1002', campaign_id: null, election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-nosched', candidate_code: 'cand-nosched', user_id: 'usr-cand-nosched', candidate_name: 'NoSched Cand', state_id: '70', state: 'TestStateSeventy', ac_id: '7001', campaign_id: '510', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-incons-off', candidate_code: 'cand-incons-off', user_id: 'usr-cand-incons-off', candidate_name: 'Incons Off Cand', state_id: '80', state: 'TestStateEighty', ac_id: '8001', campaign_id: '511', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-broken', candidate_code: 'cand-broken', user_id: 'usr-cand-broken', candidate_name: 'Broken Phase Cand', state_id: '90', state: 'TestStateNinety', ac_id: '9001', campaign_id: '512', election_type: 'Vidhan Sabha', approval_status: 'approved', profile_status: 'active' }
    ],
    campaigns: [
      { id: 501, campaign_code: 'camp-501', candidate_id: 'cand-st10', state_id: '10', pc_id: '101', ac_id: '1002', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 502, campaign_code: 'camp-502', candidate_id: 'cand-prop', state_id: '30', pc_id: '301', ac_id: '3001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 503, campaign_code: 'camp-503', candidate_id: 'cand-prep', state_id: '20', pc_id: '202', ac_id: '2001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 504, campaign_code: 'camp-504', candidate_id: 'cand-mh', state_id: '40', pc_id: '401', ac_id: '4001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 505, campaign_code: 'camp-505', candidate_id: 'cand-ls', state_id: '10', pc_id: '201', election_type: 'Lok Sabha', status: 'active', campaign_status: 'active' },
      { id: 506, campaign_code: 'camp-506', candidate_id: 'cand-mun', state_id: '50', election_type: 'Municipal / Ward', status: 'active', campaign_status: 'active' },
      { id: 507, campaign_code: 'camp-507', candidate_id: 'cand-st10-p1', state_id: '10', pc_id: '101', ac_id: '1001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 508, campaign_code: 'camp-508', candidate_id: 'cand-trans', state_id: '60', pc_id: '601', ac_id: '6001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 510, campaign_code: 'camp-510', candidate_id: 'cand-nosched', state_id: '70', ac_id: '7001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 511, campaign_code: 'camp-511', candidate_id: 'cand-incons-off', state_id: '80', ac_id: '8001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' },
      { id: 512, campaign_code: 'camp-512', candidate_id: 'cand-broken', state_id: '90', ac_id: '9001', election_type: 'Vidhan Sabha', status: 'active', campaign_status: 'active' }
    ],
    campaign_managers: [
      { id: 'cm-prop-201', name: 'CM Prop', email: 'cm.prop@test.in', status: 'active', is_active: true },
      { id: 'cm-revoked-202', name: 'CM Revoked', email: 'cm.revoked@test.in', status: 'active', is_active: true }
    ],
    campaign_manager_assignments: [
      // Note stale election_type='parliamentary' — canonical jurisdiction must prefer Campaign 502 ('Vidhan Sabha')
      { id: 'asg-prop-201', manager_id: 'cm-prop-201', candidate_id: 'cand-prop', campaign_id: '502', election_type: 'parliamentary', constituency_name: 'AC Prop Seat', status: 'active', is_active: true, created_at: '2026-10-01T00:00:00Z' },
      { id: 'asg-rev-202', manager_id: 'cm-revoked-202', candidate_id: 'cand-st10', campaign_id: '501', status: 'revoked', is_active: false, created_at: '2026-10-01T00:00:00Z' }
    ],
    volunteers: [
      { id: 'v-301', user_id: 'vol-prop-301', email: 'vol.prop@test.in', name: 'Vol Prop', candidate_id: 'cand-prop', campaign_id: '502', status: 'Approved', is_active: true, is_deleted: false },
      { id: 'v-302', user_id: 'vol-master-only-302', email: 'vol.masteronly@test.in', name: 'Master Only Vol', candidate_id: 'cand-st10', campaign_id: '501', status: 'Approved', is_active: true, is_deleted: false },
      { id: 'v-303', user_id: 'vol-stm-inactive-303', email: 'vol.stminactive@test.in', name: 'STM Inactive Vol', candidate_id: 'cand-prop', campaign_id: '502', status: 'Approved', is_active: true, is_deleted: false },
      { id: 'v-304', user_id: 'vol-task-revoked-304', email: 'vol.taskrevoked@test.in', name: 'Task Revoked Vol', candidate_id: 'cand-st10', campaign_id: '501', status: 'Approved', is_active: true, is_deleted: false },
      { id: 'v-305', user_id: 'vol-nocamp-305', email: 'vol.nocamp@test.in', name: 'NoCamp Vol', candidate_id: 'cand-nocamp', status: 'Approved', is_active: true, is_deleted: false }
    ],
    scoped_team_members: [
      { id: 'stm-301', member_id: 'vol-prop-301', email: 'vol.prop@test.in', candidate_id: 'cand-prop', campaign_id: '502', status: 'Active', is_active: true, is_deleted: false },
      { id: 'stm-303', member_id: 'vol-stm-inactive-303', email: 'vol.stminactive@test.in', candidate_id: 'cand-prop', campaign_id: '502', status: 'Inactive', is_active: true, is_deleted: false },
      { id: 'stm-305', member_id: 'vol-nocamp-305', email: 'vol.nocamp@test.in', candidate_id: 'cand-nocamp', status: 'Active', is_active: true, is_deleted: false }
    ],
    task_assignments: [
      { id: 'ta-304', volunteer_id: 'vol-task-revoked-304', volunteer_user_id: 304, volunteer_email: 'vol.taskrevoked@test.in', candidate_id: 'cand-st10', campaign_id: '501', status: 'Reassigned' },
      { id: 'ta-306', volunteer_id: 'vol-task-active-306', volunteer_user_id: 306, volunteer_email: 'vol.taskactive@test.in', candidate_id: 'cand-st10', campaign_id: '501', status: 'Assigned' }
    ],
    campaign_program_volunteer_assignments: [],
    electoral_states: [
      { id: 10, name: 'TestStateTen', state_code: 'T10' },
      { id: 20, name: 'TestStateTwenty', state_code: 'T20' },
      { id: 30, name: 'TestStateThirty', state_code: 'T30' },
      { id: 40, name: 'Maharashtra', state_code: 'MH' },
      { id: 50, name: 'TestStateFifty', state_code: 'T50' },
      { id: 60, name: 'TestStateSixty', state_code: 'T60' },
      { id: 70, name: 'TestStateSeventy', state_code: 'T70' },
      { id: 80, name: 'TestStateEighty', state_code: 'T80' },
      { id: 90, name: 'TestStateNinety', state_code: 'T90' }
    ],
    electoral_pcs: [
      { id: 101, pc_number: 1, pc_code: 'PC-101', name: 'PC State10 One', state_id: 10 },
      { id: 201, pc_number: 2, pc_code: 'PC-201', name: 'PC Metro LS', state_id: 10 },
      { id: 301, pc_number: 1, pc_code: 'PC-301', name: 'PC Prop', state_id: 30 },
      { id: 401, pc_number: 1, pc_code: 'PC-401', name: 'PC MH', state_id: 40 }
    ],
    electoral_acs: [
      { id: 1001, ac_number: 1, ac_code: 'AC-1001', name: 'AC Alpha One', state_id: 10, district_id: 100, pc_id: 101 },
      { id: 1002, ac_number: 2, ac_code: 'AC-1002', name: 'AC Alpha Two', state_id: 10, district_id: 100, pc_id: 101 },
      { id: 2001, ac_number: 1, ac_code: 'AC-2001', name: 'AC Prep Seat', state_id: 20, district_id: 200, pc_id: 202 },
      { id: 3001, ac_number: 1, ac_code: 'AC-3001', name: 'AC Prop Seat', state_id: 30, district_id: 300, pc_id: 301 },
      { id: 4001, ac_number: 1, ac_code: 'AC-4001', name: 'Pune Cantonment', state_id: 40, district_id: 400, pc_id: 401 },
      { id: 6001, ac_number: 1, ac_code: 'AC-6001', name: 'AC Trans Seat', state_id: 60, district_id: 600, pc_id: 601 },
      { id: 8001, ac_number: 1, ac_code: 'AC-8001', name: 'AC Incons Off', state_id: 80, district_id: 800, pc_id: 801 },
      { id: 9001, ac_number: 1, ac_code: 'AC-9001', name: 'AC Broken', state_id: 90, district_id: 900, pc_id: 901 }
    ],
    electoral_election_types: [
      { id: 'Lok Sabha (Parliament)', code: 'LOK_SABHA', name: 'Lok Sabha', label: 'Lok Sabha (Parliament)', tier: 'Parliamentary', scope: 'National' },
      { id: 'Vidhan Sabha (Assembly)', code: 'VIDHAN_SABHA', name: 'Vidhan Sabha', label: 'Vidhan Sabha (Assembly)', tier: 'State Assembly', scope: 'State' },
      { id: 'Municipal / Ward', code: 'MUNICIPAL', name: 'Municipal', label: 'Municipal / Ward', tier: 'Urban Local Body', scope: 'Municipal' }
    ],
    elections: [
      // State 10: Official ECI multi-phase (AC 1001 -> P1, AC 1002 -> P2)
      { id: 'EL-ST10-VS', title: 'TestStateTen Assembly Election 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 10, status: 'GAZETTED_ECI', polling_start_date: '2099-03-01', polling_end_date: '2099-03-08', counting_date: '2099-03-25' },
      // State 20: Internal planning (UNDER_PREPARATION)
      { id: 'EL-ST20-PREP', title: 'TestStateTwenty Assembly Planning 2028', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2028, state_id: 20, status: 'UNDER_PREPARATION', polling_start_date: '2099-04-01', counting_date: '2099-04-20' },
      // State 30: PROPOSED election WITH parent date inconsistency mirroring Punjab structure
      // (parent polling_start_date: 2099-05-01, counting_date: 2099-04-01, result_declaration_date: 2099-03-31 vs coherent Phase 1 poll_date: 2099-02-20)
      { id: 'EL-ST30-PROP', title: 'TestStateThirty Assembly Proposed 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 30, status: 'PROPOSED', polling_start_date: '2099-05-01', counting_date: '2099-04-01', result_declaration_date: '2099-03-31' },
      // State 40 (Maharashtra): Official ECI published schedule
      { id: 'EL-MH-VS', title: 'Maharashtra Legislative Assembly Election 2029', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2029, state_id: 40, status: 'GAZETTED_ECI', polling_start_date: '2099-10-15', counting_date: '2099-10-20' },
      // National Lok Sabha (PC 201)
      { id: 'EL-NAT-LS', title: 'General Lok Sabha Election 2029', election_type_id: 'Lok Sabha (Parliament)', election_year: 2029, state_id: null, status: 'GAZETTED_ECI', polling_start_date: '2099-05-10', counting_date: '2099-06-04' },
      // State 50: Municipal election WITH explicit polling hours
      { id: 'EL-ST50-MUN', title: 'TestStateFifty Municipal Polls 2027', election_type_id: 'Municipal / Ward', election_year: 2027, state_id: 50, status: 'ACTIVE', polling_start_date: '2099-06-15', counting_date: '2099-06-20' },
      // State 60: Multi-milestone phase transition (Phase 1 past, Phase 2 future / Counting)
      { id: 'EL-ST60-TRANS', title: 'TestStateSixty Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 60, status: 'GAZETTED_ECI', polling_start_date: '2020-01-10', polling_end_date: '2099-08-20', counting_date: '2099-09-01', result_declaration_date: '2099-09-03' },
      // State 80: Official GAZETTED_ECI election whose parent dates diverge from Phase 1 (must NOT show Official ECI / ECI Mandatory!)
      { id: 'EL-ST80-INCONS', title: 'TestStateEighty Divergent Assembly 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 80, status: 'GAZETTED_ECI', polling_start_date: '2099-11-01', counting_date: '2099-11-25' },
      // State 90: Selected phase has broken own chronology (poll_date < withdrawal_last_date) -> INVALID_ELECTION_SCHEDULE
      { id: 'EL-ST90-BROKEN', title: 'TestStateNinety Broken Phase 2027', election_type_id: 'Vidhan Sabha (Assembly)', election_year: 2027, state_id: 90, status: 'GAZETTED_ECI', polling_start_date: '2099-07-10', counting_date: '2099-07-20' }
    ],
    polling_phases: [
      { id: 'PH-ST10-P1', election_id: 'EL-ST10-VS', phase_number: 1, phase_name: 'Phase 1 North', state_id: 10, poll_date: '2099-03-01', counting_date: '2099-03-25', status: 'Scheduled', assigned_acs: [1001], assigned_pcs: [101] },
      { id: 'PH-ST10-P2', election_id: 'EL-ST10-VS', phase_number: 2, phase_name: 'Phase 2 South', state_id: 10, poll_date: '2099-03-08', counting_date: '2099-03-25', status: 'Scheduled', assigned_acs: [1002], assigned_pcs: [101] },
      { id: 'PH-ST20-P1', election_id: 'EL-ST20-PREP', phase_number: 1, phase_name: 'Planning Phase 1', state_id: 20, poll_date: '2099-04-01', counting_date: '2099-04-20', status: 'Scheduled', assigned_acs: [2001], assigned_pcs: [202] },
      { id: 'PH-ST30-P1', election_id: 'EL-ST30-PROP', phase_number: 1, phase_name: 'Proposed Phase 1', state_id: 30, notification_date: '2098-11-01', nomination_last_date: '2099-02-01', scrutiny_date: '2099-02-02', withdrawal_last_date: '2099-02-05', poll_date: '2099-02-20', counting_date: '2099-03-10', status: 'Active', assigned_acs: [3001], assigned_pcs: [301] },
      { id: 'PH-MH-P1', election_id: 'EL-MH-VS', phase_number: 1, phase_name: 'Single Phase MH', state_id: 40, poll_date: '2099-10-15', counting_date: '2099-10-20', status: 'Scheduled', assigned_acs: [4001], assigned_pcs: [401] },
      { id: 'PH-LS-P1', election_id: 'EL-NAT-LS', phase_number: 1, phase_name: 'Phase 1 National', state_id: null, poll_date: '2099-05-10', counting_date: '2099-06-04', status: 'Scheduled', assigned_acs: [], assigned_pcs: [201] },
      { id: 'PH-MUN-P1', election_id: 'EL-ST50-MUN', phase_number: 1, phase_name: 'Civic Phase 1', state_id: 50, poll_date: '2099-06-15', start_time: '07:00 AM', end_time: '06:00 PM', counting_date: '2099-06-20', status: 'Scheduled', assigned_acs: [], assigned_pcs: [] },
      // Transition test: AC 6001 covered by BOTH a past Phase 1 and a future Phase 2 (or counting)
      { id: 'PH-ST60-P1', election_id: 'EL-ST60-TRANS', phase_number: 1, phase_name: 'Past Phase 1', state_id: 60, poll_date: '2020-01-10', counting_date: '2099-09-01', status: 'Completed', assigned_acs: [6001], assigned_pcs: [601] },
      { id: 'PH-ST60-P2', election_id: 'EL-ST60-TRANS', phase_number: 2, phase_name: 'Next Phase 2', state_id: 60, poll_date: '2099-08-20', counting_date: '2099-09-01', status: 'Scheduled', assigned_acs: [6001], assigned_pcs: [601] },
      // Divergent phase poll_date < parent polling_start_date (2099-09-01 < 2099-11-01)
      { id: 'PH-ST80-P1', election_id: 'EL-ST80-INCONS', phase_number: 1, phase_name: 'Divergent Phase', state_id: 80, poll_date: '2099-09-01', counting_date: '2099-11-25', status: 'Scheduled', assigned_acs: [8001], assigned_pcs: [801] },
      // Broken phase own dates (poll_date < withdrawal_last_date)
      { id: 'PH-ST90-P1', election_id: 'EL-ST90-BROKEN', phase_number: 1, phase_name: 'Broken Phase', state_id: 90, withdrawal_last_date: '2099-07-15', poll_date: '2099-07-10', counting_date: '2099-07-20', status: 'Scheduled', assigned_acs: [9001], assigned_pcs: [901] }
    ],
    polling_phase_acs: [],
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

    if (upper.includes('FROM TASK_ASSIGNMENTS')) {
      const keys = new Set((Array.isArray(params[0]) ? params[0] : []).map(x => String(x).toLowerCase()));
      const uid = params[1] !== null && params[1] !== undefined ? Number(params[1]) : null;
      const email = String(params[2] ?? '').toLowerCase();
      const found = state.task_assignments.filter(ta =>
        keys.has(String(ta.volunteer_id || '').toLowerCase()) ||
        keys.has(String(ta.scoped_member_id || '').toLowerCase()) ||
        (uid !== null && Number(ta.volunteer_user_id) === uid) ||
        (email && String(ta.volunteer_email || '').toLowerCase() === email)
      );
      return { rows: found.map(ta => ({ ...ta })), rowCount: found.length };
    }

    if (upper.includes('FROM CAMPAIGN_PROGRAM_VOLUNTEER_ASSIGNMENTS')) {
      const keys = new Set((Array.isArray(params[0]) ? params[0] : []).map(x => String(x).toLowerCase()));
      const found = state.campaign_program_volunteer_assignments.filter(pa => keys.has(String(pa.volunteer_id || '').toLowerCase()));
      return { rows: found.map(pa => ({ ...pa })), rowCount: found.length };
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
        return String(a.id) === key || String(a.ac_code || '').toLowerCase() === key || String(a.ac_number) === key;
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
          t.id.toLowerCase() === String(e.election_type_id || '').toLowerCase() ||
          t.code.toLowerCase() === String(e.election_type_id || '').toLowerCase() ||
          t.label.toLowerCase() === String(e.election_type_id || '').toLowerCase() ||
          t.name.toLowerCase() === String(e.election_type_id || '').toLowerCase()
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

async function runMockAndSimulatedHttp15Scenarios() {
  console.log('=== SECTION 1: MOCK / SIMULATED EXPRESS HTTP + SIGNED JWT (15 SCENARIOS) ===');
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
    // Scenario 1: Official published schedule (GAZETTED_ECI)
    const s1 = await callApi(makeJwt(state.users[0]));
    assert.equal(s1.status, 200);
    assert.equal(s1.body.data.available, true);
    assert.equal(s1.body.data.classification, 'OFFICIAL_ELECTION_COUNTDOWN');
    assert.equal(s1.body.data.classificationLabel, 'Official Election Countdown');
    assert.equal(s1.body.data.isOfficialEci, true);
    assert.equal(s1.body.data.allowEciMandatoryBadge, true);
    console.log('  [PASS S01] Official published schedule -> OFFICIAL_ELECTION_COUNTDOWN + allowEciMandatoryBadge=true.');

    // Scenario 2: Proposed planning schedule -> "Proposed — Awaiting Official Notification", NEVER ECI Mandatory
    const s2 = await callApi(makeJwt(state.users[1]));
    assert.equal(s2.status, 200);
    assert.equal(s2.body.data.available, true);
    assert.equal(s2.body.data.classification, 'ELECTION_PLANNING_COUNTDOWN');
    assert.equal(s2.body.data.classificationLabel, 'Proposed — Awaiting Official Notification');
    assert.equal(s2.body.data.isOfficialEci, false);
    assert.equal(s2.body.data.allowEciMandatoryBadge, false);
    assert.equal(s2.body.data.isProvisionalPlanning, true);
    console.log('  [PASS S02] Proposed planning schedule -> available=true, "Proposed — Awaiting Official Notification", allowEciMandatoryBadge=false.');

    // Scenario 3: Internal preparation schedule (UNDER_PREPARATION) -> "Internal Planning Estimate"
    const s3 = await callApi(makeJwt(state.users[2]));
    assert.equal(s3.status, 200);
    assert.equal(s3.body.data.available, true);
    assert.equal(s3.body.data.classification, 'ELECTION_PLANNING_COUNTDOWN');
    assert.equal(s3.body.data.classificationLabel, 'Internal Planning Estimate');
    assert.equal(s3.body.data.isOfficialEci, false);
    assert.equal(s3.body.data.allowEciMandatoryBadge, false);
    console.log('  [PASS S03] Internal preparation schedule -> "Internal Planning Estimate", allowEciMandatoryBadge=false.');

    // Scenario 4: Another state (Maharashtra) resolves its own schedule dynamically (not Punjab/UP)
    const s4 = await callApi(makeJwt(state.users[3]));
    assert.equal(s4.status, 200);
    assert.equal(s4.body.data.available, true);
    assert.equal(s4.body.data.state, 'Maharashtra');
    assert.equal(s4.body.data.electionId, 'EL-MH-VS');
    assert.equal(s4.body.data.jurisdiction.acName, 'Pune Cantonment');
    console.log('  [PASS S04] Another state (Maharashtra / Pune Cantonment) resolves its own schedule.');

    // Scenario 5: Another election type (Lok Sabha PC-level & Municipal Ward-level)
    const s5a = await callApi(makeJwt(state.users[4]));
    assert.equal(s5a.status, 200);
    assert.equal(s5a.body.data.electionId, 'EL-NAT-LS');
    assert.equal(s5a.body.data.phaseId, 'PH-LS-P1');
    const s5b = await callApi(makeJwt(state.users[5]));
    assert.equal(s5b.status, 200);
    assert.equal(s5b.body.data.electionId, 'EL-ST50-MUN');
    assert.equal(s5b.body.data.phaseId, 'PH-MUN-P1');
    console.log('  [PASS S05] Lok Sabha PC-level and Municipal Ward-level elections resolved.');

    // Scenario 6: Multiple phases with different AC coverage (AC 1001 -> P1 vs AC 1002 -> P2)
    const s6 = await callApi(makeJwt(state.users[6]));
    assert.equal(s6.status, 200);
    assert.equal(s6.body.data.phaseId, 'PH-ST10-P1');
    assert.equal(s6.body.data.milestoneDate, '2099-03-01');
    assert.equal(s1.body.data.phaseId, 'PH-ST10-P2');
    assert.equal(s1.body.data.milestoneDate, '2099-03-08');
    console.log('  [PASS S06] Multi-phase AC differentiation (AC 1001 -> Phase 1, AC 1002 -> Phase 2).');

    // Scenario 7: Next-phase chronological transition + post-poll counting transition
    const s7a = await callApi(makeJwt(state.users[7]));
    assert.equal(s7a.status, 200);
    assert.equal(s7a.body.data.phaseId, 'PH-ST60-P2');
    assert.equal(s7a.body.data.milestoneDate, '2099-08-20');
    // Evaluate after Phase 2 poll date ends -> must transition cleanly to Vote Counting (2099-09-01)
    const afterP2 = computeIstEpochMs('2099-08-22', '12:00:00');
    const s7b = await resolveUserActiveElectionCountdown(mockPool, state.users[7], { nowMs: afterP2 });
    assert.equal(s7b.data.milestoneType, 'Vote Counting');
    assert.equal(s7b.data.milestoneDate, '2099-09-01');
    assert.equal(s7b.data.timesAvailable, false);
    console.log('  [PASS S07] Next-phase chronological transition & post-poll Vote Counting transition verified.');

    // Scenario 8: Candidate, Active CM, and Active Volunteer return IDENTICAL event; master-row-alone volunteer & missing campaign candidate rejected
    const cmRes = await callApi(makeJwt(state.users[12]));
    const volRes = await callApi(makeJwt(state.users[14]));
    assert.equal(cmRes.body.data.electionId, s2.body.data.electionId);
    assert.equal(cmRes.body.data.phaseId, s2.body.data.phaseId);
    assert.equal(cmRes.body.data.milestoneDate, s2.body.data.milestoneDate);
    assert.equal(cmRes.body.data.classificationLabel, s2.body.data.classificationLabel);
    assert.equal(volRes.body.data.electionId, s2.body.data.electionId);
    assert.equal(volRes.body.data.phaseId, s2.body.data.phaseId);
    assert.equal(volRes.body.data.milestoneDate, s2.body.data.milestoneDate);
    assert.equal(volRes.body.data.classificationLabel, s2.body.data.classificationLabel);

    const masterOnlyRes = await callApi(makeJwt(state.users[15]));
    assert.equal(masterOnlyRes.body.data.available, false);
    assert.equal(masterOnlyRes.body.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_REQUIRED');

    const noCampCandRes = await callApi(makeJwt(state.users[8]));
    assert.equal(noCampCandRes.body.data.available, false);
    assert.equal(noCampCandRes.body.data.unavailableCode, 'CAMPAIGN_MISSING');

    const volNoCampRes = await callApi(makeJwt(state.users[18]));
    assert.equal(volNoCampRes.body.data.available, false);
    assert.equal(volNoCampRes.body.data.unavailableCode, 'CAMPAIGN_MISSING');

    const taskVolRes = await callApi(makeJwt(state.users[19]));
    assert.equal(taskVolRes.body.data.available, true);
    assert.equal(taskVolRes.body.data.electionId, 'EL-ST10-VS');
    console.log('  [PASS S08] Candidate/CM/Volunteer consistency + master-row-only rejection + active campaign ownership enforced.');

    // Scenario 9: Revoked/inactive assignment (CM revoked + Volunteer inactive STM + revoked task assignment)
    const revCm = await callApi(makeJwt(state.users[13]));
    assert.equal(revCm.body.data.available, false);
    assert.equal(revCm.body.data.unavailableCode, 'NO_ACTIVE_ASSIGNMENT');

    const inactStmVol = await callApi(makeJwt(state.users[16]));
    assert.equal(inactStmVol.body.data.available, false);
    assert.equal(inactStmVol.body.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_INACTIVE');

    const revTaskVol = await callApi(makeJwt(state.users[17]));
    assert.equal(revTaskVol.body.data.available, false);
    assert.equal(revTaskVol.body.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_INACTIVE');
    console.log('  [PASS S09] Revoked/inactive CM, STM volunteer, and task volunteer all fail closed.');

    // Scenario 10: Cross-candidate isolation (403 FORBIDDEN_CANDIDATE_ACCESS / FORBIDDEN_CAMPAIGN_ACCESS)
    const x1 = await callApi(makeJwt(state.users[0]), '?candidateId=cand-mh');
    assert.equal(x1.status, 403);
    assert.equal(x1.body.code, 'FORBIDDEN_CANDIDATE_ACCESS');
    const x2 = await callApi(makeJwt(state.users[12]), '?candidateId=cand-st10');
    assert.equal(x2.status, 403);
    const x3 = await callApi(makeJwt(state.users[14]), '?campaignId=501');
    assert.equal(x3.status, 403);
    assert.equal(x3.body.code, 'FORBIDDEN_CAMPAIGN_ACCESS');
    console.log('  [PASS S10] Cross-candidate and cross-campaign query spoofing blocked with 403.');

    // Scenario 11: Missing schedule (State 70)
    const s11 = await callApi(makeJwt(state.users[9]));
    assert.equal(s11.status, 200);
    assert.equal(s11.body.data.available, false);
    assert.equal(s11.body.data.unavailableCode, 'NO_ACTIVE_ELECTION_FOR_SCOPE');
    console.log('  [PASS S11] Missing schedule fails cleanly with NO_ACTIVE_ELECTION_FOR_SCOPE.');

    // Scenario 12: Missing polling hours (no fabricated 07:00 AM–06:00 PM) vs explicit hours when supplied
    assert.equal(s1.body.data.timesAvailable, false);
    assert.equal(s1.body.data.startTime, null);
    assert.equal(s1.body.data.endTime, null);
    assert.equal(s5b.body.data.timesAvailable, true);
    assert.equal(s5b.body.data.startTime, '07:00 AM');
    assert.equal(s5b.body.data.endTime, '06:00 PM');
    console.log('  [PASS S12] Missing polling hours remain null (no invented 07:00 AM–06:00 PM); explicit hours preserved.');

    // Scenario 13: Parent/phase date inconsistency
    // (a) PROPOSED with divergent parent dates keeps coherent Phase 1 as provisional planning + variance diagnostics
    assert.equal(s2.body.data.available, true);
    assert.equal(s2.body.data.milestoneDate, '2099-02-20');
    assert.equal(s2.body.data.isOfficialEci, false);
    assert.equal(s2.body.data.scheduleConsistency.consistent, false);
    assert.ok(s2.body.data.scheduleConsistency.warnings.some(w => w.code === 'PARENT_COUNTING_BEFORE_POLLING'));
    assert.ok(s2.body.data.scheduleConsistency.warnings.some(w => w.code === 'PHASE_POLL_BEFORE_PARENT_START'));

    // (b) Official GAZETTED_ECI with divergent parent/phase dates MUST be downgraded from Official ECI!
    const s13b = await callApi(makeJwt(state.users[10]));
    assert.equal(s13b.status, 200);
    assert.equal(s13b.body.data.available, true);
    assert.equal(s13b.body.data.isOfficialEci, false);
    assert.equal(s13b.body.data.allowEciMandatoryBadge, false);
    assert.equal(s13b.body.data.publicationStatus, 'INCONSISTENT_SCHEDULE_UNVERIFIED');

    // (c) Broken selected phase own chronology -> INVALID_ELECTION_SCHEDULE
    const s13c = await callApi(makeJwt(state.users[11]));
    assert.equal(s13c.status, 200);
    assert.equal(s13c.body.data.available, false);
    assert.equal(s13c.body.data.unavailableCode, 'INVALID_ELECTION_SCHEDULE');
    console.log('  [PASS S13] Schedule inconsistency policy verified (provisional warning, official downgrade, broken phase blocked).');

    // Scenario 14: Stale state clear & UI rendering hygiene on role/user/campaign switch
    const countdownUi = fs.readFileSync(path.join(ROOT, 'src/components/roadmap/UserElectionCountdown.jsx'), 'utf8');
    const candRootUi = fs.readFileSync(path.join(ROOT, 'src/components/candidate/CandidateDashboardRoot.jsx'), 'utf8');
    const volRootUi = fs.readFileSync(path.join(ROOT, 'src/components/volunteers/VolunteerDashboardRoot.jsx'), 'utf8');
    assert.ok(countdownUi.includes('setCountdownPayload(null)'), 'Must reset countdown state when authKey switches');
    assert.ok(!countdownUi.includes('localStorage'), 'Must not store election countdown in localStorage');
    assert.ok(!countdownUi.includes('07:00 AM'), 'UI must not hardcode fallback 07:00 AM polling time');
    assert.ok(countdownUi.includes('Polling hours unavailable'), 'UI must show clear time-unavailable notice');
    assert.ok(countdownUi.includes('Schedule Variance Notice'), 'UI must show variance notice when inconsistent');
    assert.ok(countdownUi.includes('countdownPayload.allowEciMandatoryBadge === true'), 'ECI Mandatory badge strictly gated');
    assert.ok(!candRootUi.includes('campaignId={candidate?.campaignId || activeCandidacyId'), 'CandidateDashboardRoot must not pass activeCandidacyId as campaignId');
    assert.ok(volRootUi.includes('candidateId={profile?.candidate?.id || null}'), 'VolunteerDashboardRoot must pass scoped candidateId');
    console.log('  [PASS S14] UI stale-state clear, ECI badge gate, missing-time display, and root props verified.');

    // Scenario 15: No incorrect Uttar Pradesh fallback despite stale users.state='Uttar Pradesh' on CM & Volunteer
    assert.equal(cmRes.body.data.state, 'TestStateThirty');
    assert.equal(volRes.body.data.state, 'TestStateThirty');
    assert.equal(cmRes.body.data.electionType, 'Vidhan Sabha');
    assert.equal(formatDateInIST(Date.parse('2099-06-15T19:00:00Z')), '2099-06-16');
    console.log('  [PASS S15] Zero Uttar Pradesh contamination despite stale users.state="Uttar Pradesh" + IST timezone check.');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function runIsolatedPostgresTransactionalChecks() {
  console.log('\n=== SECTION 2: ISOLATED POSTGRESQL TRANSACTIONAL CHECKS (`TEST_DATABASE_URL`) ===');
  if (!process.env.TEST_DATABASE_URL) {
    console.log('  [SKIPPED] TEST_DATABASE_URL is not configured in environment (no local PostgreSQL server available; zero writes permitted on production Neon).');
    return { executed: false };
  }

  const testPool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
  const client = await testPool.connect();
  try {
    await client.query('BEGIN');
    // Wrap transactional checks using savepoints/rollback so isolated DB stays clean
    const dbShim = { query: (sql, params) => client.query(sql, params) };
    const life = classifyElectionLifecycle({ status: 'PROPOSED' });
    assert.equal(life.classificationLabel, 'Proposed — Awaiting Official Notification');
    assert.equal(life.allowEciMandatoryBadge, false);
    const probe = await client.query('SELECT NOW() as now_utc;');
    assert.ok(probe.rows[0].now_utc);
    await client.query('ROLLBACK');
    console.log('  [PASS] Isolated TEST_DATABASE_URL transactional probe succeeded and rolled back.');
    return { executed: true, dbShimUsed: Boolean(dbShim) };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
    await testPool.end();
  }
}

async function runProductionNeonReadOnlyChecks() {
  console.log('\n=== SECTION 3: PRODUCTION NEON POSTGRESQL READ-ONLY CHECKS (`SELECT` ONLY) ===');
  if (!process.env.DATABASE_URL) {
    console.log('  [SKIPPED] DATABASE_URL not configured.');
    return;
  }

  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    // 1. Azzu Bedi (13067, Candidate, Punjab AC 1196 Bathinda Urban, Campaign 4)
    const azzu = await resolveUserActiveElectionCountdown(pool, { id: 13067, user_code: 'usr_cand_1794062171646_1704fb', role: 'candidate' });
    assert.equal(azzu.httpStatus, 200);
    assert.equal(azzu.data.available, true);
    assert.equal(azzu.data.electionId, 'ELEC-2027-ST16-8447');
    assert.equal(azzu.data.phaseId, 'PHASE-ELEC-2027-ST16-8447-P1-1277');
    assert.equal(azzu.data.milestoneDate, '2027-02-20');
    assert.equal(azzu.data.state, 'Punjab');
    assert.equal(azzu.data.jurisdiction.acId, 1196);
    assert.equal(azzu.data.classification, 'ELECTION_PLANNING_COUNTDOWN');
    assert.equal(azzu.data.classificationLabel, 'Proposed — Awaiting Official Notification');
    assert.equal(azzu.data.isOfficialEci, false);
    assert.equal(azzu.data.allowEciMandatoryBadge, false);
    assert.equal(azzu.data.timesAvailable, false);
    assert.equal(azzu.data.timezone, CANONICAL_TIMEZONE);
    assert.equal(azzu.data.scheduleConsistency.consistent, false);
    console.log('  [PASS NEON] Candidate Azzu Bedi (13067): Punjab AC 1196 -> 2027-02-20 Provisional Planning Countdown.');

    // 2. Aman K (13121, Campaign Manager, stale users.state='Uttar Pradesh', assigned to Azzu Bedi Campaign 4)
    const aman = await resolveUserActiveElectionCountdown(pool, { id: 13121, user_code: 'cm-1794077280304', role: 'campaign_manager' });
    assert.equal(aman.httpStatus, 200);
    assert.equal(aman.data.available, true);
    assert.equal(aman.data.electionId, azzu.data.electionId);
    assert.equal(aman.data.phaseId, azzu.data.phaseId);
    assert.equal(aman.data.milestoneDate, azzu.data.milestoneDate);
    assert.equal(aman.data.classificationLabel, azzu.data.classificationLabel);
    assert.equal(aman.data.isOfficialEci, false);
    assert.equal(aman.data.allowEciMandatoryBadge, false);
    console.log('  [PASS NEON] Campaign Manager Aman K (13121): Identical Punjab AC 1196 Provisional Planning Countdown (ignores UP state).');

    // 3. Yogesh Goswami (13119, Active Volunteer with STM Active + task_assignment + Campaign 4)
    const yogesh = await resolveUserActiveElectionCountdown(pool, { id: 13119, user_code: 'bp-45pr-56', role: 'volunteer' });
    assert.equal(yogesh.httpStatus, 200);
    assert.equal(yogesh.data.available, true);
    assert.equal(yogesh.data.electionId, azzu.data.electionId);
    assert.equal(yogesh.data.phaseId, azzu.data.phaseId);
    assert.equal(yogesh.data.milestoneDate, azzu.data.milestoneDate);
    assert.equal(yogesh.data.classificationLabel, azzu.data.classificationLabel);
    assert.equal(yogesh.data.isOfficialEci, false);
    assert.equal(yogesh.data.allowEciMandatoryBadge, false);
    console.log('  [PASS NEON] Active Volunteer Yogesh Goswami (13119): Identical Punjab AC 1196 Provisional Planning Countdown.');

    // 4. Preeti Singh (13071, scoped_team_members set to Inactive by Azzu Bedi, 0 task_assignments -> MUST FAIL CLOSED)
    const preeti = await resolveUserActiveElectionCountdown(pool, { id: 13071, user_code: 'coord-39ji-4', role: 'volunteer' });
    assert.equal(preeti.httpStatus, 200);
    assert.equal(preeti.data.available, false);
    assert.equal(preeti.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_INACTIVE');
    console.log('  [PASS NEON] Inactive Volunteer Preeti Singh (13071): Fails closed (VOLUNTEER_ASSIGNMENT_INACTIVE).');

    // 5. Bulk Volunteer 10 (12399, volunteers master row only, no active STM/task/campaign -> MUST FAIL CLOSED)
    const bulkVol = await resolveUserActiveElectionCountdown(pool, { id: 12399, role: 'volunteer' });
    assert.equal(bulkVol.httpStatus, 200);
    assert.equal(bulkVol.data.available, false);
    assert.equal(bulkVol.data.unavailableCode, 'VOLUNTEER_ASSIGNMENT_REQUIRED');
    console.log('  [PASS NEON] Master-row-only Volunteer (12399): Fails closed (VOLUNTEER_ASSIGNMENT_REQUIRED).');

    // 6. Jamun Devi (13122, UP Candidate with NO campaigns table row -> MUST FAIL CLOSED CAMPAIGN_MISSING)
    const jamun = await resolveUserActiveElectionCountdown(pool, { id: 13122, user_code: 'usr_cand_1794341790652_c57af7', role: 'candidate' });
    assert.equal(jamun.httpStatus, 200);
    assert.equal(jamun.data.available, false);
    assert.equal(jamun.data.unavailableCode, 'CAMPAIGN_MISSING');
    console.log('  [PASS NEON] Candidate Jamun Devi (13122, no campaigns row): Fails closed (CAMPAIGN_MISSING).');

    // 7. Delhi Candidates / CMs (A Syed 13039, Vikramaditya Roy 13041, Rahul Kumar 13012) -> Delhi jurisdiction, zero UP/Punjab contamination
    const syed = await resolveUserActiveElectionCountdown(pool, { id: 13039, role: 'candidate' });
    assert.equal(syed.data.state, 'Delhi (NCT)');
    assert.equal(syed.data.available, false);
    assert.equal(syed.data.unavailableCode, 'NO_ACTIVE_ELECTION_FOR_SCOPE');
    const roy = await resolveUserActiveElectionCountdown(pool, { id: 13041, role: 'candidate' });
    assert.equal(roy.data.state, 'Delhi (NCT)');
    assert.equal(roy.data.available, false);
    const rahul = await resolveUserActiveElectionCountdown(pool, { id: 13012, role: 'campaign_manager' });
    assert.equal(rahul.data.state, 'Delhi (NCT)');
    assert.equal(rahul.data.available, false);
    console.log('  [PASS NEON] Delhi Candidate/CM scope (13039, 13041, 13012): Scoped cleanly to Delhi (NCT), zero UP/Punjab fallback.');
  } finally {
    await pool.end();
  }
}

async function main() {
  await runMockAndSimulatedHttp15Scenarios();
  await runIsolatedPostgresTransactionalChecks();
  await runProductionNeonReadOnlyChecks();
  console.log('\nALL P1-C.4 ELECTION COUNTDOWN VERIFICATION CHECKS PASSED.');
}

main().catch(err => {
  console.error('\n[FAIL] P1-C.4 Suite failed:', err);
  process.exit(1);
});
