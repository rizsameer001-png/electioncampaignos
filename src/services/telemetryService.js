/**
 * Field Telemetry & Geospatial Intelligence API Adapter Service
 * Strict Zero-Mock Data Policy: All telemetry, booths, wards, sector pagination,
 * and volunteer GPS beacons are sourced exclusively from authenticated PostgreSQL endpoints.
 */

const getAuthToken = () => {
  return (
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('campaign_os_auth_token') ||
    ''
  );
};

const getHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

function buildQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '' && val !== 'All') {
      qs.set(key, String(val).trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function clampPct(val, decimals = 1) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num >= 100) return 100;
  return decimals === 0 ? Math.round(num) : Number(num.toFixed(decimals));
}

function sanitizeCsvCell(val) {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Empty default collections (zero mock fallback records)
export const VARANASI_WARDS_TELEMETRY = [];
export const BOOTH_NODES_TELEMETRY = [];
export const INITIAL_VOLUNTEER_GPS_PINGS = [];
export const CRITICAL_POLLING_BOOTHS = [];
export const generateVoterInteractionPoints = () => [];

/**
 * Fetch unified Field Telemetry Summary (KPIs, scope metadata, recommendations, voice memos, pending queue)
 */
export async function fetchFieldTelemetrySummary(params = {}) {
  const res = await fetch(`/api/field-telemetry/summary${buildQueryString(params)}`, {
    headers: getHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load field telemetry summary (${res.status})`);
  }
  return json.data;
}

/**
 * Fetch unified Field Telemetry Map layers (wards, booths, GPS beacons, interaction points, live feed)
 */
export async function fetchFieldTelemetryMap(params = {}) {
  const res = await fetch(`/api/field-telemetry/map${buildQueryString(params)}`, {
    headers: getHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load field telemetry map (${res.status})`);
  }
  return json.data;
}

/**
 * Fetch server-side paginated Constituency Sector Telemetry Matrix
 */
export async function fetchFieldTelemetrySectors(params = {}) {
  const res = await fetch(`/api/field-telemetry/sectors${buildQueryString(params)}`, {
    headers: getHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load sector telemetry matrix (${res.status})`);
  }
  return json.data;
}

/**
 * Dispatch real authorized volunteers to reinforce a ward/booth in PostgreSQL
 */
export async function dispatchFieldVolunteer(payload = {}) {
  const res = await fetch('/api/field-telemetry/dispatch', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Volunteer dispatch failed (${res.status})`);
  }
  return json;
}

/**
 * Download role-scoped complete filtered CSV from PostgreSQL (/api/field-telemetry/export)
 */
export async function downloadFieldTelemetryCsv(params = {}) {
  const res = await fetch(`/api/field-telemetry/export${buildQueryString(params)}`, {
    headers: getHeaders()
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `CSV export failed (${res.status})`);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `voterise-field-telemetry-${new Date().toISOString().slice(0, 10)}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Legacy helper: Fetch Constituency, PC, AC, Ward & Booth Hierarchy from backend
 */
export async function fetchVotersHierarchy(constituency = '') {
  try {
    const url = constituency ? `/api/voters/hierarchy?constituency=${encodeURIComponent(constituency)}` : '/api/voters/hierarchy';
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) {
      throw new Error(`Hierarchy API error: ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    if (json.success && json.data) {
      return json.data;
    }
    return {
      state: '',
      constituencyName: constituency || '',
      parliamentaryConstituency: '',
      totalVoters: 0,
      supporters: 0,
      undecided: 0,
      opposition: 0,
      influencers: 0,
      assemblies: []
    };
  } catch (err) {
    console.error('[TelemetryService] fetchVotersHierarchy failed:', err);
    return {
      state: '',
      constituencyName: constituency || '',
      parliamentaryConstituency: '',
      totalVoters: 0,
      supporters: 0,
      undecided: 0,
      opposition: 0,
      influencers: 0,
      assemblies: [],
      error: err.message
    };
  }
}

/**
 * Legacy helper: Fetch Map Intelligence & Polling Stations from backend (/api/voters/map-intelligence)
 */
export async function fetchMapIntelligence(constituency = '') {
  try {
    const url = constituency ? `/api/voters/map-intelligence?constituency=${encodeURIComponent(constituency)}` : '/api/voters/map-intelligence';
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) {
      throw new Error(`Map Intelligence API error: ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
    return [];
  } catch (err) {
    console.error('[TelemetryService] fetchMapIntelligence failed:', err);
    return [];
  }
}

/**
 * Legacy helper: Fetch Live GPS Telemetry for Volunteers from backend (/api/gps/volunteers)
 */
export async function fetchLiveGpsVolunteers(candidateId = '') {
  try {
    const url = candidateId ? `/api/gps/volunteers?candidateId=${encodeURIComponent(candidateId)}` : '/api/gps/volunteers';
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) {
      throw new Error(`GPS Volunteers API error: ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
    return [];
  } catch (err) {
    console.error('[TelemetryService] fetchLiveGpsVolunteers failed:', err);
    return [];
  }
}

/**
 * Derive deduplicated, clamped Field Telemetry metrics without double-counting wards vs booths
 */
export function getFieldTelemetryMetrics(wards = [], booths = [], volunteers = []) {
  const useWardsPrimary = wards.length > 0;
  const totalRegisteredVoters = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.totalVoters || 0), 0)
    : booths.reduce((acc, b) => acc + (b.totalElectorate || b.registeredVoters || 0), 0);

  const rawContacted = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.contactedVoters || 0), 0)
    : booths.reduce((acc, b) => acc + (b.contactedVoters || b.registeredInDb || 0), 0);

  const totalContactedVoters = totalRegisteredVoters > 0
    ? Math.min(totalRegisteredVoters, rawContacted)
    : rawContacted;

  const overallCoverageRate = totalRegisteredVoters > 0
    ? clampPct((totalContactedVoters / totalRegisteredVoters) * 100, 1).toFixed(1)
    : '0.0';

  const totalSupporters = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.supporterCount || 0), 0)
    : booths.reduce((acc, b) => acc + (b.supporters || 0), 0);
  const totalUndecided = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.undecidedCount || 0), 0)
    : booths.reduce((acc, b) => acc + (b.undecided || 0), 0);
  const totalOpposition = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.oppositionCount || 0), 0)
    : booths.reduce((acc, b) => acc + (b.opposition || 0), 0);

  const sentimentSample = totalSupporters + totalUndecided + totalOpposition;
  const overallSupportRate = sentimentSample > 0
    ? clampPct((totalSupporters / sentimentSample) * 100, 1).toFixed(1)
    : '0.0';

  const totalLiveBeacons = volunteers.filter(v => v.isLive !== false).length;
  const totalActiveVolunteers = wards.reduce((acc, w) => acc + (w.activeVolunteers || 0), 0) || volunteers.length;
  const activeBooths = booths.filter(b => (b.contactedVoters || b.registeredInDb || 0) > 0 || b.coverageStatus === 'Green').length;
  const totalDoorsKnocked = useWardsPrimary
    ? wards.reduce((acc, w) => acc + (w.doorsKnocked || 0), 0)
    : volunteers.reduce((acc, v) => acc + (v.doorsKnocked || 0), 0);

  const hotspots = wards.filter(w => w.tier === 'hotspot' || (w.coverageRate || 0) >= 65);
  const coldspots = wards.filter(w => w.tier === 'coldspot' || (w.coverageRate || 0) < 30);

  const validTimestamps = volunteers.map(v => v.capturedAt).filter(Boolean);
  const lastTelemetryTimestamp = validTimestamps.length > 0 ? validTimestamps[0] : null;

  return {
    totalRegisteredVoters,
    totalContactedVoters,
    overallCoverageRate,
    totalSupporters,
    totalUndecided,
    totalOpposition,
    overallSupportRate,
    totalActiveVolunteers,
    totalLiveBeacons,
    activeBooths,
    totalBoothsCount: booths.length,
    totalDoorsKnocked,
    hotspotsCount: hotspots.length,
    coldspotsCount: coldspots.length,
    lastTelemetryTimestamp
  };
}

/**
 * Legacy client-side CSV fallback helper (with formula-injection neutralization)
 */
export function exportFieldTelemetryCsv(wards = [], booths = [], volunteers = []) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const filename = `Field_Telemetry_${today}.csv`;
    const rows = [
      ['Entity Type', 'ID/Code', 'Name', 'Region/Ward', 'Electorate/Count', 'Contacted/Active', 'Coverage %', 'Status/State', 'Last Update']
        .map(sanitizeCsvCell)
        .join(',')
    ];

    wards.forEach(w => {
      rows.push([
        'Ward',
        w.code || w.id || '',
        w.name || '',
        w.acName || '',
        w.totalVoters || 0,
        w.contactedVoters || 0,
        `${clampPct(w.coverageRate, 1)}%`,
        w.status || w.tier || '',
        w.lastInteractionTime || 'No activity'
      ].map(sanitizeCsvCell).join(','));
    });

    booths.forEach(b => {
      rows.push([
        'Booth',
        b.code || b.id || b.number || '',
        b.name || '',
        b.wardName || '',
        b.totalElectorate || 0,
        b.contactedVoters || b.registeredInDb || 0,
        `${clampPct(b.coveragePct, 1)}%`,
        b.coverageStatus || '',
        'Active'
      ].map(sanitizeCsvCell).join(','));
    });

    volunteers.forEach(v => {
      rows.push([
        'Volunteer',
        v.volunteerId || v.id || '',
        v.volunteerName || v.name || '',
        v.wardName || '',
        v.todayInteractions || 0,
        v.doorsKnocked || 0,
        `${v.batteryLevel ?? '-'}% Batt`,
        v.status || 'Active',
        v.capturedAt || v.lastPing || ''
      ].map(sanitizeCsvCell).join(','));
    });

    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (err) {
    console.error('[TelemetryService] CSV Export failed:', err);
    return false;
  }
}
