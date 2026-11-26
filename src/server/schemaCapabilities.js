// src/server/schemaCapabilities.js
// Read-only PostgreSQL schema capability inspection & shared field-activity / GPS validation helpers.
// Strictly performs SELECT queries only (zero DDL).

const CACHE_TTL_MS = 60 * 1000;
let cachedCapabilities = null;
let cachedAt = 0;

const REQUIRED_CONSENT_COLUMNS = ['tracking_state', 'consent_granted', 'consent_at', 'stopped_at'];

function hasAllConsentColumns(colsSet) {
  if (!colsSet || typeof colsSet.has !== 'function') return false;
  return REQUIRED_CONSENT_COLUMNS.every(col => colsSet.has(col));
}

let pendingIntrospectionPromise = null;

export async function getSchemaCapabilities(pool) {
  if (!pool) {
    return {
      schemaCheckFailed: true,
      canvassLogsColumns: new Set(),
      volunteerTelemetriesColumns: new Set(),
      gpsTrackingColumns: new Set(),
      breadcrumbColumns: new Set(),
      hasFieldActivityEvidenceTable: false
    };
  }

  const now = Date.now();
  const isFullyReady = cachedCapabilities && !cachedCapabilities.schemaCheckFailed && hasAllConsentColumns(cachedCapabilities.volunteerTelemetriesColumns);

  // If confirmed positive and within TTL, return cached result immediately
  if (isFullyReady && (now - cachedAt < CACHE_TTL_MS)) {
    return cachedCapabilities;
  }

  // Deduplicate concurrent introspection requests
  if (pendingIntrospectionPromise) {
    return await pendingIntrospectionPromise;
  }

  pendingIntrospectionPromise = (async () => {
    try {
      const [colsRes, tblRes] = await Promise.all([
        pool.query(
          `SELECT table_name, column_name
           FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name IN ('canvass_logs', 'volunteer_telemetries', 'gps_tracking', 'volunteer_location_breadcrumbs');`
        ),
        pool.query(`SELECT to_regclass('public.field_activity_evidence') AS tbl;`)
      ]);

      const canvassLogsColumns = new Set();
      const volunteerTelemetriesColumns = new Set();
      const gpsTrackingColumns = new Set();
      const breadcrumbColumns = new Set();

      for (const row of colsRes.rows || []) {
        if (row.table_name === 'canvass_logs') canvassLogsColumns.add(row.column_name);
        else if (row.table_name === 'volunteer_telemetries') volunteerTelemetriesColumns.add(row.column_name);
        else if (row.table_name === 'gps_tracking') gpsTrackingColumns.add(row.column_name);
        else if (row.table_name === 'volunteer_location_breadcrumbs') breadcrumbColumns.add(row.column_name);
      }

      const result = {
        schemaCheckFailed: false,
        canvassLogsColumns,
        volunteerTelemetriesColumns,
        gpsTrackingColumns,
        breadcrumbColumns,
        hasFieldActivityEvidenceTable: Boolean(tblRes.rows?.[0]?.tbl)
      };

      cachedCapabilities = result;
      cachedAt = Date.now();
      return result;
    } catch (_) {
      if (cachedCapabilities) {
        return cachedCapabilities;
      }
      return {
        schemaCheckFailed: true,
        canvassLogsColumns: new Set(),
        volunteerTelemetriesColumns: new Set(),
        gpsTrackingColumns: new Set(),
        breadcrumbColumns: new Set(),
        hasFieldActivityEvidenceTable: false
      };
    } finally {
      pendingIntrospectionPromise = null;
    }
  })();

  return await pendingIntrospectionPromise;
}

export function resetSchemaCapabilitiesCache() {
  cachedCapabilities = null;
  cachedAt = 0;
}

export const VALID_FIELD_ACTIVITY_TYPES = [
  'Door-to-Door Visit',
  'Voter Contact',
  'Booth Mobilization',
  'Public Meeting',
  'Grievance Collection',
  'Leaflet / Material Distribution',
  'Booth Coordination'
];

export const VALID_FIELD_ACTIVITY_TYPE_SET = new Set(VALID_FIELD_ACTIVITY_TYPES);

export function sanitizePlainText(input, maxLen = 2000) {
  if (input === undefined || input === null) return '';
  // Strip angle brackets/HTML tags and null/control characters cleanly while keeping newlines
  const cleaned = String(input)
    .replace(/\u0000/g, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  if (maxLen > 0 && cleaned.length > maxLen) {
    return cleaned.slice(0, maxLen).trim();
  }
  return cleaned;
}

export function validateGpsCoordinates(rawLat, rawLng, rawAccuracy) {
  const hasLat = rawLat !== undefined && rawLat !== null && String(rawLat).trim() !== '';
  const hasLng = rawLng !== undefined && rawLng !== null && String(rawLng).trim() !== '';

  if (!hasLat && !hasLng) {
    return { provided: false, valid: true, lat: null, lng: null, accuracy: null, accuracyStatus: null };
  }

  if (hasLat !== hasLng) {
    return { provided: true, valid: false, error: 'Both latitude and longitude are required when GPS coordinates are provided.' };
  }

  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { provided: true, valid: false, error: 'GPS coordinates must be valid numbers.' };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { provided: true, valid: false, error: 'GPS coordinates are out of valid geographic bounds.' };
  }
  if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) {
    return { provided: true, valid: false, error: 'Zeroed (0, 0) coordinates are rejected as invalid GPS data.' };
  }

  let accuracy = null;
  let accuracyStatus = null;
  if (rawAccuracy !== undefined && rawAccuracy !== null && String(rawAccuracy).trim() !== '') {
    const acc = Number(rawAccuracy);
    if (!Number.isFinite(acc) || acc < 0 || acc > 50000) {
      return { provided: true, valid: false, error: 'GPS accuracy must be a valid non-negative distance in meters.' };
    }
    accuracy = Number(acc.toFixed(1));
    accuracyStatus = accuracy <= 30 ? 'precise' : accuracy <= 100 ? 'moderate' : 'low';
  }

  return {
    provided: true,
    valid: true,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy,
    accuracyStatus
  };
}

export function isValidHttpsUrl(rawUrl) {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(String(rawUrl).trim());
    return parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

export const STALE_GPS_THRESHOLD_SECONDS = 300; // 5 minutes

export function classifyTrackingFreshness({ lastPingAt, trackingState, isOnline }) {
  const now = Date.now();
  const pingMs = lastPingAt ? new Date(lastPingAt).getTime() : NaN;
  const hasValidPing = !Number.isNaN(pingMs) && pingMs > 0;
  const ageSeconds = hasValidPing ? Math.max(0, Math.floor((now - pingMs) / 1000)) : null;

  let normalizedState = String(trackingState || '').toLowerCase().trim();
  if (!['active', 'paused', 'stopped'].includes(normalizedState)) {
    normalizedState = isOnline === true ? 'active' : 'stopped';
  }

  const isStale = hasValidPing ? ageSeconds > STALE_GPS_THRESHOLD_SECONDS : true;
  const isLive = normalizedState === 'active' && hasValidPing && !isStale;

  return {
    trackingState: normalizedState,
    ageSeconds,
    isStale,
    isLive,
    statusLabel: isLive
      ? 'Live Sharing'
      : normalizedState === 'active' && isStale
      ? 'Stale Signal'
      : normalizedState === 'paused'
      ? 'Paused'
      : 'Stopped'
  };
}
