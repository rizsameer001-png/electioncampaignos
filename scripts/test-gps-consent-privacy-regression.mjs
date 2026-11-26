// scripts/test-gps-consent-privacy-regression.mjs
// Comprehensive Automated Regression Test Suite (In-Memory Mock PostgreSQL — Zero Neon Writes)
// Covers all 17 GPS consent, privacy, schema-safety, breadcrumb, and multi-tenant ownership rules.

import assert from 'assert/strict';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware, requireAuth } from '../src/server/authMiddleware.js';
import { registerVolunteerDashboardRoutes } from '../src/server/volunteerDashboardRoutes.js';
import { registerOperationalRoutes } from '../src/server/operationalRoutes.js';
import { resetSchemaCapabilitiesCache, getSchemaCapabilities, validateGpsCoordinates } from '../src/server/schemaCapabilities.js';
import {
  verifyVolunteerActiveConsentForWrite,
  fetchConsentedTelemetryMapStrict,
  insertLocationBreadcrumbStrict,
  fetchVolunteerBreadcrumbsStrict,
  evaluateConsentAndTrackingState,
  formatVolunteerTrackingPayload
} from '../src/server/gpsConsentGuard.js';

const PRE_MIGRATION_VT_COLS = [
  'id', 'volunteer_id', 'candidate_id', 'name', 'phone', 'email', 'role',
  'ward_id', 'ward_name', 'ward_code', 'assigned_booth_id', 'assigned_booth',
  'status', 'is_online', 'is_active', 'action_type',
  'latitude', 'longitude', 'map_x', 'map_y', 'battery_level', 'is_charging',
  'gps_accuracy', 'speed_kmh', 'heading', 'today_distance_km', 'total_distance_km',
  'doors_knocked', 'voters_surveyed', 'device_model', 'current_assignment',
  'coverage_radius_meters', 'last_ping_at', 'created_at', 'updated_at'
  // Notice: campaign_id is ABSENT; tracking_state/consent_granted/consent_at/stopped_at are ABSENT
];

const POST_MIGRATION_VT_COLS = [
  ...PRE_MIGRATION_VT_COLS,
  'tracking_state', 'consent_granted', 'consent_at', 'stopped_at'
  // Notice: campaign_id remains ABSENT (explicitly deferred per Neon schema)
];

const BREADCRUMB_COLS = ['id', 'volunteer_id', 'latitude', 'longitude', 'timestamp'];
const GPS_TRACKING_COLS = [
  'id', 'volunteer_id', 'volunteer_name', 'phone', 'assigned_booth',
  'latitude', 'longitude', 'accuracy', 'battery_level', 'speed', 'heading',
  'status', 'activity_type', 'last_ping', 'created_at'
];

class MockPgPool {
  constructor() {
    this.consentColumnsEnabled = true;
    this.failSchemaCheck = false;
    this.failTelemetrySelect = false;
    this.failBreadcrumbInsert = false;
    this.queryHistory = [];

    this.users = [
      {
        id: 201,
        user_code: 'usr-vol-dinesh',
        name: 'Dinesh Prajapati',
        email: 'dinesh.prajapati@campaign.in',
        phone: '+91 98111 22334',
        role: 'volunteer',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-4',
        assigned_candidate_name: 'Azzu Bedi',
        constituency_name: 'Bathinda Urban'
      },
      {
        id: 202,
        user_code: 'usr-vol-other',
        name: 'Neelam Malik',
        email: 'neelam.malik@campaign.in',
        phone: '+91 98222 33445',
        role: 'volunteer',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-4',
        assigned_candidate_name: 'Azzu Bedi',
        constituency_name: 'Bathinda Urban'
      },
      {
        id: 301,
        user_code: 'usr-cand-4',
        name: 'Azzu Bedi',
        email: 'azzu.bedi@campaign.in',
        role: 'candidate',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-4',
        constituency_name: 'Bathinda Urban'
      },
      {
        id: 302,
        user_code: 'usr-cand-99',
        name: 'Rival Candidate',
        email: 'rival@campaign.in',
        role: 'candidate',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-99',
        constituency_name: 'Patiala Rural'
      },
      {
        id: 401,
        user_code: 'usr-cm-suman',
        name: 'Suman Verma',
        email: 'suman.verma@campaign.in',
        role: 'campaign_manager',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-4'
      },
      {
        id: 402,
        user_code: 'usr-cm-rival',
        name: 'Rival Manager',
        email: 'rival.cm@campaign.in',
        role: 'campaign_manager',
        status: 'active',
        token_version: 0,
        assigned_candidate_id: 'cand-99'
      }
    ];

    this.volunteers = [
      {
        id: 'vol-201',
        user_id: 'usr-vol-dinesh',
        candidate_id: 'cand-4',
        campaign_id: '4',
        name: 'Dinesh Prajapati',
        email: 'dinesh.prajapati@campaign.in',
        phone: '+91 98111 22334',
        designation: 'Field Volunteer',
        role: 'volunteer',
        ward: 'Ward #02',
        assigned_booth: 'Booth #102',
        assigned_booth_id: 'booth-102',
        is_deleted: false
      },
      {
        id: 'vol-202',
        user_id: 'usr-vol-other',
        candidate_id: 'cand-4',
        campaign_id: '4',
        name: 'Neelam Malik',
        email: 'neelam.malik@campaign.in',
        phone: '+91 98222 33445',
        designation: 'Field Volunteer',
        role: 'volunteer',
        ward: 'Ward #03',
        assigned_booth: 'Booth #105',
        assigned_booth_id: 'booth-105',
        is_deleted: false
      }
    ];

    this.scopedTeamMembers = [
      {
        id: 501,
        member_id: 'vol-201',
        candidate_id: 'cand-4',
        campaign_id: '4',
        name: 'Dinesh Prajapati',
        email: 'dinesh.prajapati@campaign.in',
        designation: 'Field Volunteer',
        ward: 'Ward #02',
        assigned_booth: 'Booth #102',
        reporting_manager_name: 'Suman Verma',
        candidate_name: 'Azzu Bedi'
      },
      {
        id: 502,
        member_id: 'usr-cm-suman',
        candidate_id: 'cand-4',
        campaign_id: '4',
        name: 'Suman Verma',
        email: 'suman.verma@campaign.in',
        role: 'campaign_manager',
        status: 'active'
      },
      {
        id: 503,
        member_id: 'usr-cm-rival',
        candidate_id: 'cand-99',
        campaign_id: '99',
        name: 'Rival Manager',
        email: 'rival.cm@campaign.in',
        role: 'campaign_manager',
        status: 'active'
      }
    ];

    this.campaigns = [
      { id: 4, campaign_code: 'camp-4', candidate_id: 'cand-4', title: 'Azzu Bedi for Bathinda Urban 2026', campaign_manager_email: 'suman.verma@campaign.in', status: 'Active' },
      { id: 99, campaign_code: 'camp-99', candidate_id: 'cand-99', title: 'Rival Campaign', campaign_manager_email: 'rival.cm@campaign.in', status: 'Active' }
    ];

    this.candidates = [
      { id: 'cand-4', user_id: 'usr-cand-4', candidate_code: 'cand-4', candidate_name: 'Azzu Bedi', constituency_name: 'Bathinda Urban', campaign_id: '4', approval_status: 'approved', profile_status: 'active' },
      { id: 'cand-99', user_id: 'usr-cand-99', candidate_code: 'cand-99', candidate_name: 'Rival Candidate', constituency_name: 'Patiala Rural', campaign_id: '99', approval_status: 'approved', profile_status: 'active' }
    ];

    this.volunteerTelemetries = [];
    this.breadcrumbs = [];
    this.gpsTracking = [];
    this.gpsHistory = [];
    this.telemetryTable = [];
    this.nextId = 1;
  }

  async query(sql, params = []) {
    const cleanSql = String(sql).replace(/\s+/g, ' ').trim();
    this.queryHistory.push({ sql: cleanSql, params });

    // 1. information_schema.columns
    if (cleanSql.includes('FROM information_schema.columns')) {
      if (this.failSchemaCheck) {
        throw new Error('ECONNRESET: information_schema lookup failed');
      }
      const vtCols = this.consentColumnsEnabled ? POST_MIGRATION_VT_COLS : PRE_MIGRATION_VT_COLS;
      const rows = [
        ...vtCols.map((c) => ({ table_name: 'volunteer_telemetries', column_name: c })),
        ...BREADCRUMB_COLS.map((c) => ({ table_name: 'volunteer_location_breadcrumbs', column_name: c })),
        ...GPS_TRACKING_COLS.map((c) => ({ table_name: 'gps_tracking', column_name: c }))
      ];
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes("to_regclass('public.field_activity_evidence')")) {
      return { rows: [{ tbl: null }], rowCount: 1 };
    }

    // 2. users lookup
    if (cleanSql.includes('FROM users')) {
      const p0 = String(params[0] || '').toLowerCase();
      const p1 = String(params[1] || '').toLowerCase();
      const p2 = String(params[2] || '');
      const matched = this.users.filter((u) =>
        (p0 && (String(u.id) === p0 || String(u.user_code).toLowerCase() === p0 || u.email.toLowerCase() === p0)) ||
        (p1 && (u.email.toLowerCase() === p1 || String(u.id) === p1)) ||
        (p2 && u.user_code === p2)
      );
      return { rows: matched.slice(0, 1), rowCount: matched.length ? 1 : 0 };
    }

    // 3. volunteers lookup
    if (cleanSql.includes('FROM volunteers')) {
      if (Array.isArray(params[0])) {
        const keys = new Set(params[0].map(String));
        const rows = this.volunteers.filter((v) => keys.has(String(v.id)) || keys.has(String(v.user_id)));
        return { rows, rowCount: rows.length };
      }
      const p0 = String(params[0] || '').toLowerCase();
      const p1 = String(params[1] || '');
      const p2 = String(params[2] || '');
      const rows = this.volunteers.filter((v) =>
        (p0 && (v.email.toLowerCase() === p0 || String(v.id).toLowerCase() === p0 || String(v.user_id).toLowerCase() === p0)) ||
        (p1 && (v.user_id === p1 || String(v.id) === p1)) ||
        (p2 && (v.user_id === p2 || String(v.id) === p2))
      );
      return { rows, rowCount: rows.length };
    }

    // 4. scoped_team_members lookup
    if (cleanSql.includes('FROM scoped_team_members')) {
      const p0 = String(params[0] || '').toLowerCase();
      const p1 = String(params[1] || '');
      const p2 = String(params[2] || '');
      const rows = this.scopedTeamMembers.filter((m) =>
        (p0 && m.email && m.email.toLowerCase() === p0) ||
        (p1 && (String(m.member_id) === p1 || String(m.id) === p1)) ||
        (p2 && String(m.member_id) === p2)
      );
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('FROM campaigns')) {
      const email = String(params[0] || '').toLowerCase();
      const rows = this.campaigns.filter((c) => !email || c.campaign_manager_email.toLowerCase() === email);
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('FROM candidates')) {
      const target = String(params[0] || '');
      const rows = this.candidates.filter((c) => c.id === target || c.user_id === target || c.candidate_code === target);
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('FROM candidate_candidacies')) {
      return { rows: [], rowCount: 0 };
    }

    if (cleanSql.includes('FROM campaign_manager_assignments') || cleanSql.includes('FROM candidate_assignments')) {
      return { rows: [], rowCount: 0 };
    }

    // 5. volunteer_telemetries SELECT
    if (cleanSql.startsWith('SELECT') && cleanSql.includes('FROM volunteer_telemetries')) {
      if (this.failTelemetrySelect) {
        throw new Error('57P01: simulated telemetry select failure');
      }
      const keys = Array.isArray(params[0]) ? new Set(params[0].map(String)) : null;
      const rows = keys
        ? this.volunteerTelemetries.filter((r) => keys.has(String(r.volunteer_id)))
        : this.volunteerTelemetries.slice();
      return { rows, rowCount: rows.length };
    }

    // 6. volunteer_telemetries INSERT
    if (cleanSql.startsWith('INSERT INTO volunteer_telemetries')) {
      const colMatch = cleanSql.match(/INSERT INTO volunteer_telemetries \(([^)]+)\)/i);
      const valMatch = cleanSql.match(/VALUES \((.+?)\)\s*RETURNING/i);
      assert.ok(colMatch && valMatch, 'Malformed volunteer_telemetries INSERT');
      const cols = colMatch[1].split(',').map((s) => s.trim());
      const vals = valMatch[1].split(',').map((s) => s.trim());
      const validCols = new Set(this.consentColumnsEnabled ? POST_MIGRATION_VT_COLS : PRE_MIGRATION_VT_COLS);
      const row = {
        // Simulate Neon's Varanasi defaults ONLY if column omitted from INSERT!
        latitude: 25.3176,
        longitude: 82.9739,
        battery_level: 85,
        gps_accuracy: 10
      };
      cols.forEach((col, i) => {
        if (!validCols.has(col)) {
          throw new Error(`42703: column "${col}" of relation "volunteer_telemetries" does not exist`);
        }
        const tok = vals[i] || '';
        if (tok === 'NOW()' || tok === 'CURRENT_TIMESTAMP') {
          row[col] = new Date().toISOString();
        } else {
          const idxMatch = tok.match(/\$(\d+)/);
          const pIdx = idxMatch ? Number(idxMatch[1]) - 1 : -1;
          row[col] = pIdx >= 0 ? params[pIdx] : null;
        }
      });
      this.volunteerTelemetries.push(row);
      return { rows: [row], rowCount: 1 };
    }

    // 7. volunteer_telemetries UPDATE
    if (cleanSql.startsWith('UPDATE volunteer_telemetries SET')) {
      // Handle ping update vs consent update cleanly
      const idParam = params[0];
      let target = this.volunteerTelemetries.find((r) => String(r.id) === String(idParam));
      if (!target && cleanSql.includes('WHERE id = $5')) {
        target = this.volunteerTelemetries.find((r) => String(r.id) === String(params[4]));
      }
      if (!target) {
        return { rows: [], rowCount: 0 };
      }
      if (cleanSql.includes('latitude = $2')) {
        // ping update from volunteerDashboardRoutes
        target.latitude = params[1];
        target.longitude = params[2];
        target.gps_accuracy = params[3] ?? target.gps_accuracy;
        target.speed_kmh = params[4] ?? target.speed_kmh;
        target.heading = params[5] ?? target.heading;
        target.battery_level = params[6] ?? target.battery_level;
        target.is_online = true;
        target.status = 'Live Sharing';
        target.last_ping_at = new Date().toISOString();
        target.updated_at = new Date().toISOString();
      } else if (cleanSql.includes('WHERE id = $5')) {
        // operationalRoutes ping update
        target.latitude = params[0];
        target.longitude = params[1];
        target.gps_accuracy = params[2] ?? target.gps_accuracy;
        target.battery_level = params[3] ?? target.battery_level;
        target.is_online = true;
        target.status = 'Live Sharing';
        target.last_ping_at = new Date().toISOString();
        target.updated_at = new Date().toISOString();
      } else {
        // consent state machine update
        const setPart = cleanSql.split('SET')[1].split('WHERE')[0];
        setPart.split(',').forEach((assign) => {
          const m = assign.trim().match(/^([a-z0-9_]+)\s*=\s*(.+)$/i);
          if (!m) return;
          const col = m[1];
          const expr = m[2].trim();
          if (expr === 'NOW()') {
            target[col] = new Date().toISOString();
          } else {
            const pM = expr.match(/\$(\d+)/);
            if (pM) target[col] = params[Number(pM[1]) - 1];
          }
        });
      }
      return { rows: [{ ...target }], rowCount: 1 };
    }

    // 8. volunteer_location_breadcrumbs INSERT (strict schema enforcement!)
    if (cleanSql.startsWith('INSERT INTO volunteer_location_breadcrumbs')) {
      if (this.failBreadcrumbInsert) {
        throw new Error('23514: simulated breadcrumb SQL failure');
      }
      const colMatch = cleanSql.match(/INSERT INTO volunteer_location_breadcrumbs \(([^)]+)\)/i);
      const cols = colMatch[1].split(',').map((s) => s.trim());
      for (const c of cols) {
        if (!BREADCRUMB_COLS.includes(c)) {
          throw new Error(`42703: column "${c}" of relation "volunteer_location_breadcrumbs" does not exist`);
        }
      }
      const row = {
        id: this.nextId++,
        volunteer_id: params[0],
        latitude: params[1],
        longitude: params[2],
        timestamp: new Date().toISOString()
      };
      this.breadcrumbs.push(row);
      return { rows: [row], rowCount: 1 };
    }

    // 9. volunteer_location_breadcrumbs SELECT (strict schema enforcement!)
    if (cleanSql.includes('FROM volunteer_location_breadcrumbs')) {
      const selCols = cleanSql.match(/SELECT\s+(.+?)\s+FROM/i)[1].split(',').map((s) => s.trim());
      for (const c of selCols) {
        if (!BREADCRUMB_COLS.includes(c)) {
          throw new Error(`42703: column "${c}" of relation "volunteer_location_breadcrumbs" does not exist`);
        }
      }
      const keys = Array.isArray(params[0]) ? new Set(params[0].map(String)) : new Set([String(params[0])]);
      const rows = this.breadcrumbs.filter((b) => keys.has(String(b.volunteer_id))).slice().reverse();
      return { rows, rowCount: rows.length };
    }

    // 10. gps_tracking / gps_tracking_history / telemetry
    if (cleanSql.startsWith('UPDATE gps_tracking')) {
      return { rows: [], rowCount: 0 };
    }
    if (cleanSql.startsWith('INSERT INTO gps_tracking_history')) {
      this.gpsHistory.push({ volunteer_id: params[0], latitude: params[1], longitude: params[2] });
      return { rows: [], rowCount: 1 };
    }
    if (cleanSql.startsWith('INSERT INTO telemetry')) {
      const row = {
        id: params[0],
        candidate_id: params[1],
        campaign_id: params[2],
        volunteer_id: params[3],
        latitude: params[4],
        longitude: params[5],
        accuracy: params[6],
        battery_level: params[9],
        recorded_at: new Date().toISOString()
      };
      this.telemetryTable.push(row);
      return { rows: [row], rowCount: 1 };
    }
    if (cleanSql.startsWith('SELECT * FROM telemetry')) {
      let rows = this.telemetryTable.slice();
      if (cleanSql.includes('volunteer_id = ANY') && Array.isArray(params[0])) {
        const s = new Set(params[0].map(String));
        rows = rows.filter((r) => s.has(String(r.volunteer_id)));
      } else if (cleanSql.includes('candidate_id = $1')) {
        rows = rows.filter((r) => String(r.candidate_id) === String(params[0]));
      }
      return { rows, rowCount: rows.length };
    }

    return { rows: [], rowCount: 0 };
  }
}

async function reqJson(baseUrl, method, pathUrl, token, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${pathUrl}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('=== VOTERISE GPS Consent & Privacy Regression Suite (17 Cases) ===');

  const pool = new MockPgPool();
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(pool));
  registerVolunteerDashboardRoutes(app, { getDbPool: () => pool });
  registerOperationalRoutes(app, pool);

  // Mount server.js-equivalent endpoints backed by the exact same gpsConsentGuard exports to test HTTP flows
  app.post(['/api/telemetry/update', '/api/gps/update', '/api/gps-tracking/update', '/api/gps/telemetry/ping'], requireAuth, async (req, res) => {
    try {
      const requestedVolId = req.body?.volunteerId || req.body?.volunteer_id || null;
      const guard = await verifyVolunteerActiveConsentForWrite(pool, req.user, requestedVolId);
      if (!guard.allowed) {
        return res.status(guard.status).json({ success: false, code: guard.code, error: guard.error });
      }
      const gpsCheck = validateGpsCoordinates(
        req.body?.latitude ?? req.body?.lat,
        req.body?.longitude ?? req.body?.lng,
        req.body?.accuracy
      );
      if (!gpsCheck.provided || !gpsCheck.valid) {
        return res.status(400).json({ success: false, code: 'INVALID_GPS_COORDINATES', error: gpsCheck.error });
      }
      await insertLocationBreadcrumbStrict(pool, {
        volunteerId: guard.volunteerId,
        latitude: gpsCheck.lat,
        longitude: gpsCheck.lng
      });
      return res.json({ success: true, volunteerId: guard.volunteerId });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const dineshToken = signToken({ userId: 'usr-vol-dinesh', email: 'dinesh.prajapati@campaign.in', tokenVersion: 0 });
  const neelamToken = signToken({ userId: 'usr-vol-other', email: 'neelam.malik@campaign.in', tokenVersion: 0 });
  const cand4Token = signToken({ userId: 'usr-cand-4', email: 'azzu.bedi@campaign.in', tokenVersion: 0 });
  const rivalCandToken = signToken({ userId: 'usr-cand-99', email: 'rival@campaign.in', tokenVersion: 0 });
  const cmSumanToken = signToken({ userId: 'usr-cm-suman', email: 'suman.verma@campaign.in', tokenVersion: 0 });
  const cmRivalToken = signToken({ userId: 'usr-cm-rival', email: 'rival.cm@campaign.in', tokenVersion: 0 });

  try {
    // ------------------------------------------------------------------------
    // CASE 1: Pre-migration schema (no campaign_id, no 4 consent cols):
    // POST /consent must NOT fail with 500 campaign_id error; returns schemaMigrationRequired: true & pings fail closed.
    // ------------------------------------------------------------------------
    pool.consentColumnsEnabled = false;
    resetSchemaCapabilitiesCache();
    let r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'grant', consentAccepted: true });
    assert.equal(r.status, 200, 'Pre-migration consent grant must not 500 on missing campaign_id');
    assert.equal(r.data.success, true);
    assert.equal(r.data.schemaMigrationRequired, true);
    assert.equal(r.data.tracking.consentSchemaReady, false);
    assert.equal(r.data.tracking.consentGranted, false);

    // Pre-migration ping rejected (fail closed)
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/ping', dineshToken, { latitude: 30.211, longitude: 74.945, accuracy: 12 });
    assert.equal(r.status, 409);
    assert.equal(r.data.code, 'CONSENT_SCHEMA_MIGRATION_REQUIRED');
    console.log('  [PASS] Case 1: Consent API succeeds without campaign_id & pre-migration pings fail closed');

    // ------------------------------------------------------------------------
    // CASE 16 (check on that INSERT): Verify zero Varanasi defaults & no campaign_id referenced
    // ------------------------------------------------------------------------
    const insertSqlEntry = pool.queryHistory.find((q) => q.sql.startsWith('INSERT INTO volunteer_telemetries'));
    assert.ok(insertSqlEntry, 'Expected volunteer_telemetries INSERT');
    assert.ok(!insertSqlEntry.sql.includes('campaign_id'), 'INSERT must never reference missing campaign_id column');
    const insertedRow = pool.volunteerTelemetries[0];
    assert.equal(insertedRow.latitude, null, 'Must explicitly override Varanasi latitude default with NULL');
    assert.equal(insertedRow.longitude, null, 'Must explicitly override Varanasi longitude default with NULL');
    assert.equal(insertedRow.last_ping_at, null, 'last_ping_at must be NULL before real ping');
    console.log('  [PASS] Case 2 (No Defaults): Zero fabricated Varanasi (25.3176, 82.9739) defaults or campaign_id on INSERT');

    // Switch to post-migration schema (4 consent columns active, campaign_id STILL absent!)
    pool.volunteerTelemetries = [];
    pool.breadcrumbs = [];
    pool.consentColumnsEnabled = true;
    resetSchemaCapabilitiesCache();

    // ------------------------------------------------------------------------
    // CASE 3: Grant consent only -> consentGranted=true, trackingState='stopped', coords null, ping still 409 TRACKING_NOT_ACTIVE
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'grant', consentAccepted: true });
    assert.equal(r.status, 200);
    assert.equal(r.data.schemaMigrationRequired, false);
    assert.equal(r.data.tracking.consentGranted, true);
    assert.equal(r.data.tracking.consentAccepted, true);
    assert.equal(r.data.tracking.trackingState, 'stopped');
    assert.ok(r.data.tracking.consentAt, 'consentAt must be set on grant');
    assert.equal(r.data.tracking.latitude, null);
    assert.equal(r.data.tracking.longitude, null);
    const originalConsentAt = r.data.tracking.consentAt;

    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/ping', dineshToken, { latitude: 30.211, longitude: 74.945 });
    assert.equal(r.status, 409);
    assert.equal(r.data.code, 'TRACKING_NOT_ACTIVE');
    console.log('  [PASS] Case 3: Grant consent sets stopped state with null coords and keeps pings blocked until start');

    // ------------------------------------------------------------------------
    // CASE 4: Start sharing after grant -> active, pings succeed across endpoints & breadcrumbs stored cleanly
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'start', consentAccepted: true });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.trackingState, 'active');
    assert.equal(r.data.tracking.consentGranted, true);
    assert.equal(r.data.tracking.consentAt, originalConsentAt, 'Start after grant preserves consentAt');

    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/ping', dineshToken, { latitude: 30.21104, longitude: 74.94552, accuracy: 14, batteryLevel: 88 });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.latitude, 30.21104);
    assert.equal(r.data.tracking.longitude, 74.94552);
    assert.equal(r.data.tracking.accuracy, 14);
    assert.equal(r.data.tracking.gpsAccuracyMeters, 14);
    assert.equal(r.data.tracking.breadcrumbs.length, 1);

    // Also test legacy/operational pings while active
    for (const ep of ['/api/telemetry/record', '/api/gps/ping', '/api/telemetry/update', '/api/gps/update', '/api/gps-tracking/update', '/api/gps/telemetry/ping']) {
      const pr = await reqJson(baseUrl, 'POST', ep, dineshToken, { latitude: 30.212, longitude: 74.946, accuracy: 10 });
      assert.ok([200, 201].includes(pr.status), `Active consented ping should succeed on ${ep}, got ${pr.status}`);
    }
    console.log('  [PASS] Case 4: Active sharing permits pings & breadcrumb inserts across all GPS endpoints');

    // ------------------------------------------------------------------------
    // CASE 5: Pause preserves consentGranted=true & consentAt, blocks ALL ping writers (409 TRACKING_NOT_ACTIVE)
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'pause' });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.trackingState, 'paused');
    assert.equal(r.data.tracking.consentGranted, true);
    assert.equal(r.data.tracking.consentAt, originalConsentAt, 'Pause must preserve original consentAt');

    for (const ep of ['/api/volunteer/gps-tracking/ping', '/api/telemetry/record', '/api/gps/ping', '/api/telemetry/update', '/api/gps/telemetry/ping']) {
      const pr = await reqJson(baseUrl, 'POST', ep, dineshToken, { latitude: 30.22, longitude: 74.95 });
      assert.equal(pr.status, 409, `Paused session must reject ${ep} with 409`);
      assert.equal(pr.data.code, 'TRACKING_NOT_ACTIVE');
    }
    console.log('  [PASS] Case 5: Pause preserves consentAt & blocks all GPS writers (409 TRACKING_NOT_ACTIVE)');

    // ------------------------------------------------------------------------
    // CASE 6: Resume from pause restores active & keeps consentAt; supervisor live views exclude paused volunteer
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live', cand4Token);
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 0, 'Paused volunteer must NOT appear as live on /api/telemetry/live');

    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'resume' });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.trackingState, 'active');
    assert.equal(r.data.tracking.consentAt, originalConsentAt);

    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live', cand4Token);
    assert.equal(r.status, 200);
    assert.ok(r.data.count >= 1, 'Active consented volunteer appears on own candidate /api/telemetry/live');
    console.log('  [PASS] Case 6: Resume restores active sharing & supervisor live telemetry excludes paused state');

    // ------------------------------------------------------------------------
    // CASE 7: Withdraw / Stop -> consentGranted=false, trackingState='stopped', stoppedAt set, coords & breadcrumbs redacted
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'withdraw' });
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.consentGranted, false);
    assert.equal(r.data.tracking.consentAccepted, false);
    assert.equal(r.data.tracking.trackingState, 'stopped');
    assert.ok(r.data.tracking.stoppedAt, 'stoppedAt must be recorded on withdrawal');
    assert.equal(r.data.tracking.latitude, null, 'Coordinates must be redacted after consent withdrawal');
    assert.equal(r.data.tracking.longitude, null, 'Coordinates must be redacted after consent withdrawal');
    assert.deepEqual(r.data.tracking.breadcrumbs, [], 'Breadcrumbs must be redacted after consent withdrawal');

    // Resume after stop/withdraw MUST be rejected
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'resume' });
    assert.equal(r.status, 400);
    assert.equal(r.data.code, 'CONSENT_REQUIRED');
    console.log('  [PASS] Case 7: Withdraw/stop revokes consent, redacts coordinates/breadcrumbs, and blocks resume');

    // ------------------------------------------------------------------------
    // CASE 8: Post-withdrawal pings rejected with 403 CONSENT_REQUIRED across ALL endpoints + no DB writes
    // ------------------------------------------------------------------------
    const bcCountBefore = pool.breadcrumbs.length;
    const telCountBefore = pool.telemetryTable.length;
    for (const ep of [
      '/api/volunteer/gps-tracking/ping',
      '/api/telemetry/record',
      '/api/gps/ping',
      '/api/telemetry/update',
      '/api/gps/update',
      '/api/gps-tracking/update',
      '/api/gps/telemetry/ping'
    ]) {
      const pr = await reqJson(baseUrl, 'POST', ep, dineshToken, { latitude: 30.299, longitude: 74.999, volunteerId: 'vol-201' });
      assert.equal(pr.status, 403, `Withdrawn volunteer must get 403 on ${ep}, got ${pr.status}`);
      assert.equal(pr.data.code, 'CONSENT_REQUIRED');
    }
    assert.equal(pool.breadcrumbs.length, bcCountBefore, 'Zero breadcrumbs written after withdrawal');
    assert.equal(pool.telemetryTable.length, telCountBefore, 'Zero telemetry rows written after withdrawal');
    console.log('  [PASS] Case 8: Post-withdrawal pings rejected (403 CONSENT_REQUIRED) across all 7 endpoints with 0 DB writes');

    // ------------------------------------------------------------------------
    // CASE 9: Persistence across refresh & supervisor feed exclusion after withdrawal
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'GET', '/api/volunteer/gps-tracking/status', dineshToken);
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.consentGranted, false);
    assert.equal(r.data.tracking.consentAccepted, false);
    assert.equal(r.data.tracking.trackingState, 'stopped');
    assert.equal(r.data.tracking.latitude, null);
    assert.deepEqual(r.data.tracking.breadcrumbs, []);

    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live', cand4Token);
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 0, 'Withdrawn volunteer must vanish from /api/telemetry/live');
    console.log('  [PASS] Case 9: Withdrawal persists across status reload and disappears from supervisor telemetry');

    // ------------------------------------------------------------------------
    // CASE 10: Ownership & Role Enforcement (Volunteer B / Candidate / CM cannot tamper with Volunteer A's consent or telemetry)
    // ------------------------------------------------------------------------
    // Volunteer B (Neelam) cannot change Dinesh consent or read Dinesh status or ping for Dinesh
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', neelamToken, { action: 'start', consentAccepted: true, volunteerId: 'vol-201' });
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_VOLUNTEER_CONSENT');

    r = await reqJson(baseUrl, 'GET', '/api/volunteer/gps-tracking/status?volunteerId=vol-201', neelamToken);
    assert.equal(r.status, 403);

    // Candidate cannot grant consent or write telemetry on volunteer's behalf
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', cand4Token, { action: 'start', consentAccepted: true, volunteerId: 'vol-201' });
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_CONSENT_ROLE');

    r = await reqJson(baseUrl, 'POST', '/api/telemetry/record', cand4Token, { volunteerId: 'vol-201', latitude: 30.2, longitude: 74.9 });
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_VOLUNTEER_TELEMETRY');

    // Campaign Manager cannot grant consent or ping for volunteer
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', cmSumanToken, { action: 'start', consentAccepted: true, volunteerId: 'vol-201' });
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_CONSENT_ROLE');
    console.log('  [PASS] Case 10: Ownership & role isolation enforced (other volunteers, candidates, and CMs blocked 403)');

    // ------------------------------------------------------------------------
    // CASE 11: Multi-tenant Candidate / CM isolation on /api/telemetry/live
    // ------------------------------------------------------------------------
    // Re-grant & activate Dinesh for multi-tenant read test
    await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/consent', dineshToken, { action: 'start', consentAccepted: true });
    await reqJson(baseUrl, 'POST', '/api/telemetry/record', dineshToken, { latitude: 30.215, longitude: 74.948, accuracy: 8 });

    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live', rivalCandToken);
    assert.equal(r.status, 200);
    assert.equal(r.data.count, 0, 'Rival candidate must see 0 telemetry records for Candidate 4 volunteer');

    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live?candidateId=cand-4', rivalCandToken);
    assert.equal(r.status, 403, 'Rival candidate querying cand-4 explicitly must get 403');

    r = await reqJson(baseUrl, 'GET', '/api/telemetry/live?candidateId=cand-4', cmRivalToken);
    assert.equal(r.status, 403, 'Rival CM querying cand-4 explicitly must get 403');
    console.log('  [PASS] Case 11: Multi-tenant Candidate & CM isolation enforced on telemetry reads');

    // ------------------------------------------------------------------------
    // CASE 12: Consent survives refresh when active
    // ------------------------------------------------------------------------
    r = await reqJson(baseUrl, 'GET', '/api/volunteer/gps-tracking/status', dineshToken);
    assert.equal(r.status, 200);
    assert.equal(r.data.tracking.consentGranted, true);
    assert.equal(r.data.tracking.consentAccepted, true);
    assert.equal(r.data.tracking.trackingState, 'active');
    console.log('  [PASS] Case 12: Active consent & state persist cleanly across status reloads');

    // ------------------------------------------------------------------------
    // CASE 13: Breadcrumb insertion strict schema & error propagation (no gps_accuracy/battery_level, errors NOT swallowed)
    // ------------------------------------------------------------------------
    const bcInserts = pool.queryHistory.filter((q) => q.sql.startsWith('INSERT INTO volunteer_location_breadcrumbs'));
    assert.ok(bcInserts.length > 0, 'Expected breadcrumb inserts');
    for (const q of bcInserts) {
      assert.ok(!q.sql.includes('gps_accuracy') && !q.sql.includes('battery_level'), 'Breadcrumb insert must ONLY use actual schema columns');
    }

    pool.failBreadcrumbInsert = true;
    await assert.rejects(
      () => insertLocationBreadcrumbStrict(pool, { volunteerId: 'vol-201', latitude: 30.2, longitude: 74.9 }),
      /23514/,
      'insertLocationBreadcrumbStrict must never swallow SQL errors'
    );
    pool.failBreadcrumbInsert = false;
    console.log('  [PASS] Case 13: Breadcrumbs use strict schema columns & propagate SQL errors');

    // ------------------------------------------------------------------------
    // CASE 14: DB failure on schema check or consent lookup fails CLOSED (500, zero writes)
    // ------------------------------------------------------------------------
    pool.failSchemaCheck = true;
    resetSchemaCapabilitiesCache();
    const writesBeforeFail = pool.breadcrumbs.length;
    r = await reqJson(baseUrl, 'POST', '/api/volunteer/gps-tracking/ping', dineshToken, { latitude: 30.22, longitude: 74.95 });
    assert.equal(r.status, 500);
    assert.equal(r.data.code, 'CONSENT_VERIFICATION_FAILED');
    assert.equal(pool.breadcrumbs.length, writesBeforeFail, 'Must NOT write telemetry when schema check fails');
    pool.failSchemaCheck = false;
    resetSchemaCapabilitiesCache();

    pool.failTelemetrySelect = true;
    r = await reqJson(baseUrl, 'POST', '/api/telemetry/record', dineshToken, { latitude: 30.22, longitude: 74.95 });
    assert.equal(r.status, 500);
    assert.equal(r.data.code, 'CONSENT_VERIFICATION_FAILED');
    pool.failTelemetrySelect = false;
    console.log('  [PASS] Case 14: Schema/DB lookup failures fail closed (500) with zero writes');

    // ------------------------------------------------------------------------
    // CASE 15: Never infer consent from is_online=true or status='Active' when consent_granted is false/missing
    // ------------------------------------------------------------------------
    const legacyFakeActiveRow = {
      id: 'vt-neelam',
      volunteer_id: 'vol-202',
      status: 'Active Canvassing',
      is_online: true,
      latitude: 30.21,
      longitude: 74.94,
      consent_granted: false,
      tracking_state: 'active'
    };
    const fakeEval = evaluateConsentAndTrackingState(legacyFakeActiveRow, await getSchemaCapabilities(pool));
    assert.equal(fakeEval.consentGranted, false);
    assert.equal(fakeEval.trackingState, 'stopped', 'False consent must force trackingState=stopped regardless of is_online/status');
    const formattedRedacted = formatVolunteerTrackingPayload(legacyFakeActiveRow, { vId: 'vol-202' }, await getSchemaCapabilities(pool), [{ id: 1, latitude: 30.21, longitude: 74.94 }]);
    assert.equal(formattedRedacted.latitude, null);
    assert.equal(formattedRedacted.longitude, null);
    assert.deepEqual(formattedRedacted.breadcrumbs, []);
    console.log('  [PASS] Case 15: Consent NEVER inferred from is_online=true or status; unconsented coords redacted');

    // ------------------------------------------------------------------------
    // CASE 16: fetchConsentedTelemetryMapStrict expands vol_id aliases cleanly & fails closed on DB error
    // ------------------------------------------------------------------------
    const mapRes = await fetchConsentedTelemetryMapStrict(pool, ['vol-201']);
    assert.equal(mapRes.schemaReady, true);
    assert.ok(mapRes.map.has('vol-201'));
    assert.ok(mapRes.map.has('usr-vol-dinesh'));
    pool.failTelemetrySelect = true;
    await assert.rejects(() => fetchConsentedTelemetryMapStrict(pool, ['vol-201']), /57P01/);
    pool.failTelemetrySelect = false;
    console.log('  [PASS] Case 16: Alias-aware consent lookup succeeds & never swallows DB errors');

    // ------------------------------------------------------------------------
    // CASE 17: Static verification of server.js legacy GPS endpoints & frontend consent guards
    // ------------------------------------------------------------------------
    const serverSrc = fs.readFileSync(path.resolve('server.js'), 'utf8');
    assert.ok(serverSrc.includes("app.post(['/api/telemetry/update', '/api/gps/update', '/api/gps-tracking/update']") && serverSrc.includes('verifyVolunteerActiveConsentForWrite(pool, user, requestedVolId)'), 'server.js /api/telemetry/update must call verifyVolunteerActiveConsentForWrite');
    assert.ok(serverSrc.includes("app.post('/api/gps/telemetry/ping'") && serverSrc.includes('insertLocationBreadcrumbStrict(pool,'), 'server.js /api/gps/telemetry/ping must use verifyVolunteerActiveConsentForWrite and insertLocationBreadcrumbStrict');
    assert.ok(!serverSrc.includes('gps_accuracy, battery_level) VALUES ($1, $2, $3'), 'server.js must not insert nonexistent gps_accuracy/battery_level into volunteer_location_breadcrumbs');
    assert.ok(!serverSrc.includes('map_x: 300') && !serverSrc.includes('batteryLevel: 80'), 'server.js /api/gps/volunteers must not fabricate map_x:300 or batteryLevel:80');
    assert.ok(serverSrc.includes('Never touch last_ping_at or is_online during canvass log') && serverSrc.includes('never overwrites GPS tracking status or last_ping_at'), 'canvass/log and dispatch must not mutate last_ping_at or tracking status');

    const opSrc = fs.readFileSync(path.resolve('src/server/operationalRoutes.js'), 'utf8');
    assert.ok(opSrc.includes('verifyVolunteerActiveConsentForWrite(pool, user, requestedVolId'), 'operationalRoutes must enforce unified consent guard');
    assert.ok(opSrc.includes('fetchConsentedTelemetryMapStrict('), 'operationalRoutes /api/telemetry/live must verify consent');

    const uiFieldSrc = fs.readFileSync(path.resolve('src/components/volunteers/VolunteerFieldActivityTab.jsx'), 'utf8');
    assert.ok(uiFieldSrc.includes('consentSchemaReady === false') && uiFieldSrc.includes("action === 'stop' || action === 'withdraw'"), 'VolunteerFieldActivityTab must guard pre-migration schema and reset consent on withdrawal');

    const uiMapSrc = fs.readFileSync(path.resolve('src/components/volunteers/VolunteerGpsStatusMap.jsx'), 'utf8');
    assert.ok(uiMapSrc.includes('handleWithdrawConsent') && uiMapSrc.includes('!granted'), 'VolunteerGpsStatusMap must support Withdraw Consent and clear coords/breadcrumbs');

    const uiModSrc = fs.readFileSync(path.resolve('src/components/gps/VolunteerGpsTrackingModule.jsx'), 'utf8');
    assert.ok(uiModSrc.includes('isWithdrawn') && uiModSrc.includes('if (!pingRes?.success)'), 'VolunteerGpsTrackingModule must handle SSE withdrawal and ping failure fail-closed');
    console.log('  [PASS] Case 17: Legacy server.js & frontend UI consent/privacy invariants verified');

    console.log('\nALL 17/17 GPS CONSENT & PRIVACY REGRESSION CASES PASSED SUCCESSFULLY.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

runTests().catch((err) => {
  console.error('\n[FAIL] GPS Consent & Privacy Regression Test Failed:', err);
  process.exit(1);
});
