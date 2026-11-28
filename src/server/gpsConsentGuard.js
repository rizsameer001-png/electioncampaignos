// src/server/gpsConsentGuard.js
// Shared fail-closed GPS consent enforcement, identity reconciliation, telemetry formatting,
// and strict schema-accurate breadcrumb helpers.

import {
  getSchemaCapabilities,
  validateGpsCoordinates,
  classifyTrackingFreshness,
  STALE_GPS_THRESHOLD_SECONDS
} from './schemaCapabilities.js';

export const VOLUNTEER_GPS_ROLES = new Set([
  'volunteer',
  'survey',
  'coordinator',
  'booth_incharge'
]);

export function isVolunteerGpsRole(role) {
  return VOLUNTEER_GPS_ROLES.has(String(role || '').toLowerCase().trim());
}

/**
 * Evaluates authoritative consent and tracking state from a volunteer_telemetries row
 * paired with inspected database schema capabilities.
 * Never infers consent from legacy columns (is_online, status, or existing coordinates).
 */
export function evaluateConsentAndTrackingState(row, caps) {
  const vtCols = caps?.volunteerTelemetriesColumns;
  const hasConsentCol = Boolean(vtCols && vtCols.has('consent_granted'));
  const hasTrackingStateCol = Boolean(vtCols && vtCols.has('tracking_state'));
  const schemaReady = Boolean(!caps?.schemaCheckFailed && hasConsentCol && hasTrackingStateCol);

  if (!schemaReady) {
    return {
      schemaReady: false,
      consentGranted: false,
      trackingState: 'stopped'
    };
  }

  const consentGranted = Boolean(row && row.consent_granted === true);
  const rawState = String(row?.tracking_state || '').toLowerCase().trim();
  const normalizedRawState = rawState === 'active' || rawState === 'paused' || rawState === 'stopped'
    ? rawState
    : 'stopped';

  const trackingState = consentGranted ? normalizedRawState : 'stopped';

  return {
    schemaReady: true,
    consentGranted,
    trackingState
  };
}

/**
 * Collects canonical lookup keys for a volunteer without cross-tenant conflation.
 */
export async function resolveVolunteerGpsIdentity(pool, targetVolId, extras = []) {
  const cleanTarget = targetVolId !== undefined && targetVolId !== null ? String(targetVolId).trim() : '';
  const keySet = new Set();
  const emailSet = new Set();

  const addKey = (val) => {
    if (val !== undefined && val !== null) {
      const s = String(val).trim();
      if (s) {
        if (s.includes('@')) {
          emailSet.add(s.toLowerCase());
        } else {
          keySet.add(s);
        }
      }
    }
  };

  addKey(cleanTarget);
  for (const extra of extras) {
    addKey(extra);
  }

  const seedKeys = Array.from(keySet);
  const seedEmails = Array.from(emailSet);

  if (!pool || (seedKeys.length === 0 && seedEmails.length === 0)) {
    return {
      exists: false,
      primaryId: cleanTarget || null,
      allKeys: seedKeys,
      candidateId: null,
      campaignId: null,
      name: null,
      phone: null,
      wardName: null,
      assignedBoothId: null,
      assignedBooth: null,
      isDeleted: false
    };
  }

  // 1. Inspect users table for user_code, id, email, name, phone, assigned_candidate_id
  let userRow = null;
  try {
    const userRes = await pool.query(
      `SELECT id, user_code, email, name, phone, assigned_candidate_id
       FROM users
       WHERE CAST(id AS TEXT) = ANY($1::text[])
          OR user_code = ANY($1::text[])
          OR (email IS NOT NULL AND LOWER(email) = ANY($2::text[]))
       LIMIT 5;`,
      [seedKeys.length > 0 ? seedKeys : ['__none__'], seedEmails.length > 0 ? seedEmails : ['__none__']]
    );
    userRow = userRes.rows?.[0] || null;
    if (userRow) {
      if (userRow.id !== undefined && userRow.id !== null) keySet.add(String(userRow.id));
      if (userRow.user_code) keySet.add(String(userRow.user_code));
      if (userRow.email) emailSet.add(String(userRow.email).toLowerCase().trim());
    }
  } catch (err) {
    console.warn('[resolveVolunteerGpsIdentity] user lookup notice:', err.message);
  }

  // 2. Inspect scoped_team_members for member_id, id, email, candidate_id, booth, ward
  let stmRow = null;
  try {
    const expandedKeys = Array.from(keySet);
    const expandedEmails = Array.from(emailSet);
    const stmRes = await pool.query(
      `SELECT id, member_id, candidate_id, name, email, phone, designation, assigned_scope, ward, assigned_booth
       FROM scoped_team_members
       WHERE CAST(id AS TEXT) = ANY($1::text[])
          OR member_id = ANY($1::text[])
          OR (email IS NOT NULL AND LOWER(email) = ANY($2::text[]))
       LIMIT 5;`,
      [expandedKeys.length > 0 ? expandedKeys : ['__none__'], expandedEmails.length > 0 ? expandedEmails : ['__none__']]
    );
    stmRow = stmRes.rows?.[0] || null;
    if (stmRow) {
      if (stmRow.id) {
        const sid = String(stmRow.id);
        keySet.add(sid);
        if (sid.startsWith('tm-')) {
          keySet.add('vol-' + sid);
        }
      }
      if (stmRow.member_id) {
        keySet.add(String(stmRow.member_id));
      }
      if (stmRow.email) {
        emailSet.add(String(stmRow.email).toLowerCase().trim());
      }
    }
  } catch (err) {
    console.warn('[resolveVolunteerGpsIdentity] scoped_team_members lookup notice:', err.message);
  }

  // Derive any tm- <-> vol- variations
  for (const k of Array.from(keySet)) {
    if (k.startsWith('vol-tm-')) {
      keySet.add(k.replace(/^vol-/, ''));
    } else if (k.startsWith('tm-')) {
      keySet.add('vol-' + k);
    }
  }

  // 3. Inspect volunteers table
  let volRow = null;
  try {
    const expandedKeys = Array.from(keySet);
    const expandedEmails = Array.from(emailSet);
    const volRes = await pool.query(
      `SELECT id, user_id, candidate_id, campaign_id, name, email, phone, ward, assigned_booth_id, assigned_booth, is_deleted
       FROM volunteers
       WHERE CAST(id AS TEXT) = ANY($1::text[])
          OR user_id = ANY($1::text[])
          OR (email IS NOT NULL AND LOWER(email) = ANY($2::text[]))
       LIMIT 5;`,
      [expandedKeys.length > 0 ? expandedKeys : ['__none__'], expandedEmails.length > 0 ? expandedEmails : ['__none__']]
    );
    volRow = (volRes.rows || []).find((r) => r.is_deleted !== true) || volRes.rows?.[0] || null;
    if (volRow) {
      if (volRow.id !== undefined && volRow.id !== null) {
        const vid = String(volRow.id);
        keySet.add(vid);
        if (vid.startsWith('vol-tm-')) {
          keySet.add(vid.replace(/^vol-/, ''));
        }
      }
      if (volRow.user_id) keySet.add(String(volRow.user_id));
      if (volRow.email) emailSet.add(String(volRow.email).toLowerCase().trim());
    }
  } catch (err) {
    console.warn('[resolveVolunteerGpsIdentity] volunteers lookup notice:', err.message);
  }

  // Determine canonical primary ID:
  // Prefer authoritative volunteers.id (e.g. vol-tm-imp-...), then stm prefixed vol-tm-, then cleanTarget/user_code/id
  const canonicalPrimaryId =
    (volRow?.id ? String(volRow.id) : null) ||
    (stmRow?.id ? (String(stmRow.id).startsWith('vol-') ? String(stmRow.id) : 'vol-' + String(stmRow.id)) : null) ||
    cleanTarget ||
    (userRow?.user_code ? String(userRow.user_code) : null) ||
    (userRow?.id ? String(userRow.id) : null);

  return {
    exists: Boolean(volRow || stmRow || userRow),
    primaryId: canonicalPrimaryId,
    allKeys: Array.from(keySet),
    candidateId: volRow?.candidate_id || stmRow?.candidate_id || userRow?.assigned_candidate_id || null,
    campaignId: volRow?.campaign_id || null,
    name: volRow?.name || stmRow?.name || userRow?.name || null,
    phone: volRow?.phone || stmRow?.phone || userRow?.phone || null,
    wardName: volRow?.ward || stmRow?.ward || null,
    assignedBoothId: volRow?.assigned_booth_id || null,
    assignedBooth: volRow?.assigned_booth || stmRow?.assigned_booth || null,
    isDeleted: Boolean(volRow && volRow.is_deleted === true)
  };
}

/**
 * Fetches current volunteer telemetry row without swallowing database errors.
 */
export async function fetchVolunteerTelemetryStateStrict(pool, volKeys) {
  const cleanKeys = Array.from(new Set((volKeys || []).filter(Boolean).map(String)));
  if (!pool || cleanKeys.length === 0) return null;

  const vtRes = await pool.query(
    `SELECT * FROM volunteer_telemetries
     WHERE volunteer_id = ANY($1::text[])
     ORDER BY COALESCE(last_ping_at, updated_at, created_at) DESC
     LIMIT 1;`,
    [cleanKeys]
  );
  return vtRes.rows?.[0] || null;
}

/**
 * Strictly selects only the 5 authoritative columns in volunteer_location_breadcrumbs:
 * (id, volunteer_id, latitude, longitude, timestamp).
 * Never swallows PostgreSQL errors.
 */
export async function fetchVolunteerBreadcrumbsStrict(pool, volKeys, { limit = 50, todayOnly = false } = {}) {
  const cleanKeys = Array.from(new Set((volKeys || []).filter(Boolean).map(String)));
  if (!pool || cleanKeys.length === 0) return [];

  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 50));
  const dateFilter = todayOnly ? ' AND timestamp >= CURRENT_DATE' : '';
  const orderDir = todayOnly ? 'ASC' : 'DESC';

  const bcRes = await pool.query(
    `SELECT id, volunteer_id, latitude, longitude, timestamp
     FROM volunteer_location_breadcrumbs
     WHERE volunteer_id = ANY($1::text[])${dateFilter}
     ORDER BY timestamp ${orderDir}
     LIMIT $2;`,
    [cleanKeys, safeLimit]
  );

  const rows = bcRes.rows || [];
  if (!todayOnly) rows.reverse();
  return rows;
}

/**
 * Strictly inserts only existing columns (volunteer_id, latitude, longitude, timestamp)
 * into volunteer_location_breadcrumbs. Never swallows database errors.
 */
export async function insertLocationBreadcrumbStrict(pool, { volunteerId, latitude, longitude }) {
  if (!pool) {
    throw new Error('Database pool unavailable for breadcrumb write.');
  }
  const res = await pool.query(
    `INSERT INTO volunteer_location_breadcrumbs (volunteer_id, latitude, longitude, timestamp)
     VALUES ($1, $2, $3, NOW())
     RETURNING id, volunteer_id, latitude, longitude, timestamp;`,
    [String(volunteerId), Number(latitude), Number(longitude)]
  );
  return res.rows?.[0] || null;
}

/**
 * Fail-closed gate invoked before ANY endpoint writes GPS telemetry, live coordinates,
 * or breadcrumbs for a volunteer.
 */
export async function verifyVolunteerActiveConsentForWrite(pool, targetVolId, capsOverride = null, extraKeys = []) {
  if (!pool) {
    return {
      allowed: false,
      httpStatus: 500,
      code: 'DB_UNAVAILABLE',
      error: 'Database unavailable'
    };
  }

  const caps = capsOverride || (await getSchemaCapabilities(pool));
  if (caps.schemaCheckFailed) {
    return {
      allowed: false,
      httpStatus: 500,
      code: 'SCHEMA_CHECK_FAILED',
      error: 'Unable to verify GPS consent schema capabilities.'
    };
  }

  const identity = await resolveVolunteerGpsIdentity(pool, targetVolId, extraKeys);
  if (identity.isDeleted) {
    return {
      allowed: false,
      httpStatus: 403,
      code: 'VOLUNTEER_ACCOUNT_DISABLED',
      error: 'Forbidden: Target volunteer account is disabled or deleted.',
      identity
    };
  }

  const row = await fetchVolunteerTelemetryStateStrict(pool, identity.allKeys);
  const evalState = evaluateConsentAndTrackingState(row, caps);

  if (!evalState.schemaReady) {
    return {
      allowed: false,
      httpStatus: 409,
      code: 'CONSENT_SCHEMA_MIGRATION_REQUIRED',
      error: 'Live GPS consent schema migration is pending. All live GPS coordinate writes are blocked until consent tracking columns exist.',
      schemaMigrationRequired: true,
      identity,
      row,
      evalState,
      caps
    };
  }

  if (!row || !evalState.consentGranted) {
    return {
      allowed: false,
      httpStatus: 403,
      code: 'CONSENT_REQUIRED',
      error: 'Location-sharing consent has not been granted or was withdrawn by this volunteer.',
      identity,
      row,
      evalState,
      caps
    };
  }

  if (evalState.trackingState !== 'active') {
    return {
      allowed: false,
      httpStatus: 409,
      code: 'TRACKING_NOT_ACTIVE',
      error: 'Live GPS sharing is currently paused or stopped. Resume active sharing before sending live coordinates.',
      identity,
      row,
      evalState,
      caps
    };
  }

  return {
    allowed: true,
    identity,
    row,
    evalState,
    caps
  };
}

/**
 * Fetches all volunteer_telemetries rows indexed by volunteer identifiers ONLY when
 * schema is ready and consent_granted = true. Fail-closed otherwise.
 */
export async function fetchConsentedTelemetryMapStrict(pool, capsOverride = null) {
  if (!pool) {
    return { schemaCheckFailed: true, schemaReady: false, rows: [], rowsByVolunteer: new Map() };
  }
  const caps = capsOverride || (await getSchemaCapabilities(pool));
  if (caps.schemaCheckFailed) {
    return { schemaCheckFailed: true, schemaReady: false, rows: [], rowsByVolunteer: new Map() };
  }

  const hasConsentCol = Boolean(caps.volunteerTelemetriesColumns?.has('consent_granted'));
  const hasTrackingCol = Boolean(caps.volunteerTelemetriesColumns?.has('tracking_state'));
  if (!hasConsentCol || !hasTrackingCol) {
    return { schemaCheckFailed: false, schemaReady: false, rows: [], rowsByVolunteer: new Map() };
  }

  const vtRes = await pool.query(
    `SELECT * FROM volunteer_telemetries
     WHERE consent_granted = true
     ORDER BY COALESCE(last_ping_at, updated_at, created_at) DESC;`
  );

  const rowsByVolunteer = new Map();
  for (const row of vtRes.rows || []) {
    if (row.volunteer_id) {
      rowsByVolunteer.set(String(row.volunteer_id), row);
    }
  }

  return {
    schemaCheckFailed: false,
    schemaReady: true,
    rows: vtRes.rows || [],
    rowsByVolunteer
  };
}

/**
 * Builds canonical tracking state response payload for volunteer dashboard & consent endpoints.
 * Redacts coordinates, accuracy, speed, ageSeconds, lastPingAt, and breadcrumbs whenever
 * consentGranted is false.
 */
export function formatVolunteerTrackingPayload(row, ctx = {}, caps = null, breadcrumbs = []) {
  const evalState = evaluateConsentAndTrackingState(row, caps);
  const volunteerId = row?.volunteer_id || ctx.vId || ctx.uId || ctx.uCode || null;

  if (!evalState.consentGranted) {
    return {
      volunteerId,
      trackingState: 'stopped',
      statusLabel: 'Stopped',
      isLive: false,
      isStale: true,
      staleThresholdSeconds: STALE_GPS_THRESHOLD_SECONDS,
      ageSeconds: null,
      consentGranted: false,
      consentAccepted: false,
      consentSchemaReady: evalState.schemaReady,
      consentAt: row?.consent_at || null,
      stoppedAt: row?.stopped_at || null,
      latitude: null,
      longitude: null,
      accuracy: null,
      gpsAccuracyMeters: null,
      accuracyStatus: null,
      speedKmh: null,
      batteryLevel: row?.battery_level !== undefined && row?.battery_level !== null ? Number(row.battery_level) : null,
      lastPingAt: null,
      wardName: row?.ward_name || ctx.ward || null,
      assignedBooth: row?.assigned_booth || ctx.booth || null,
      breadcrumbs: []
    };
  }

  const lastPingAt = row?.last_ping_at || row?.updated_at || null;
  const freshness = classifyTrackingFreshness({
    lastPingAt,
    trackingState: evalState.trackingState,
    isOnline: evalState.trackingState === 'active'
  });

  const gpsCheck = validateGpsCoordinates(row?.latitude, row?.longitude, row?.gps_accuracy);
  const acc = gpsCheck.provided && gpsCheck.valid ? gpsCheck.accuracy : (
    row?.gps_accuracy !== null && row?.gps_accuracy !== undefined && Number.isFinite(Number(row.gps_accuracy))
      ? Number(row.gps_accuracy)
      : null
  );
  const speedKmh = row?.speed_kmh !== null && row?.speed_kmh !== undefined && Number.isFinite(Number(row.speed_kmh))
    ? Number(row.speed_kmh)
    : null;

  const formattedCrumbs = Array.isArray(breadcrumbs)
    ? breadcrumbs.map((b, idx) => ({
        id: b.id || `bc-${idx + 1}`,
        volunteerId: b.volunteer_id || volunteerId,
        latitude: Number(b.latitude),
        longitude: Number(b.longitude),
        recordedAt: b.timestamp || null,
        activityStatus: 'Verified Ping'
      }))
    : [];

  return {
    volunteerId,
    trackingState: freshness.trackingState,
    statusLabel: freshness.statusLabel,
    isLive: freshness.isLive,
    isStale: freshness.isStale,
    staleThresholdSeconds: STALE_GPS_THRESHOLD_SECONDS,
    ageSeconds: freshness.ageSeconds,
    consentGranted: true,
    consentAccepted: true,
    consentSchemaReady: evalState.schemaReady,
    consentAt: row?.consent_at || null,
    stoppedAt: row?.stopped_at || null,
    latitude: gpsCheck.provided && gpsCheck.valid ? gpsCheck.lat : null,
    longitude: gpsCheck.provided && gpsCheck.valid ? gpsCheck.lng : null,
    accuracy: acc,
    gpsAccuracyMeters: acc,
    accuracyStatus: acc === null ? null : acc <= 30 ? 'precise' : acc <= 100 ? 'moderate' : 'low',
    speedKmh,
    batteryLevel: row?.battery_level !== undefined && row?.battery_level !== null ? Number(row.battery_level) : null,
    lastPingAt: row?.last_ping_at || null,
    wardName: row?.ward_name || ctx.ward || null,
    assignedBooth: row?.assigned_booth || ctx.booth || null,
    breadcrumbs: formattedCrumbs
  };
}
