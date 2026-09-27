/**
 * Field Telemetry & Geospatial Intelligence API Adapter Service
 * Connects directly to backend API routes:
 * - /api/gps/volunteers
 * - /api/voters/hierarchy
 * - /api/voters/map-intelligence
 * 
 * Strict Zero-Mock Data Policy: All telemetry, booths, wards, and volunteer GPS
 * positions are sourced exclusively from authenticated PostgreSQL endpoints.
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

// Empty default collections per strict requirement (no mock/demo fallback records)
export const VARANASI_WARDS_TELEMETRY = [];
export const BOOTH_NODES_TELEMETRY = [];
export const INITIAL_VOLUNTEER_GPS_PINGS = [];
export const CRITICAL_POLLING_BOOTHS = [];
export const generateVoterInteractionPoints = () => [];

/**
 * Fetch Constituency, PC, AC, Ward & Booth Hierarchy from backend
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
 * Fetch Map Intelligence & Polling Stations from backend (/api/voters/map-intelligence)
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
 * Fetch Live GPS Telemetry for Volunteers from backend (/api/gps/volunteers)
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
 * Derive Real Field Telemetry Metrics from actual API / database data
 */
export function getFieldTelemetryMetrics(wards = [], booths = [], volunteers = []) {
  const totalRegisteredVoters = wards.reduce((acc, w) => acc + (w.voterCount || w.totalVoters || 0), 0) ||
                                booths.reduce((acc, b) => acc + (b.totalElectorate || b.totalVoters || 0), 0);
  const totalContactedVoters = booths.reduce((acc, b) => acc + (b.registeredInDb || b.contactedVoters || 0), 0) +
                                wards.reduce((acc, w) => acc + (w.contactedVoters || 0), 0);
  
  const overallCoverageRate = totalRegisteredVoters > 0 
    ? ((totalContactedVoters / totalRegisteredVoters) * 100).toFixed(1) 
    : '0.0';

  const totalSupporters = booths.reduce((acc, b) => acc + (b.supporters || b.supporters_count || 0), 0) +
                          wards.reduce((acc, w) => acc + (w.supporterCount || 0), 0);
  const totalUndecided = booths.reduce((acc, b) => acc + (b.undecided || b.undecided_count || 0), 0) +
                         wards.reduce((acc, w) => acc + (w.undecidedCount || 0), 0);
  const totalOpposition = booths.reduce((acc, b) => acc + (b.opposition || b.opposition_count || 0), 0) +
                          wards.reduce((acc, w) => acc + (w.oppositionCount || 0), 0);

  const overallSupportRate = totalContactedVoters > 0
    ? ((totalSupporters / totalContactedVoters) * 100).toFixed(1)
    : '0.0';

  const totalActiveVolunteers = volunteers.filter(v => v.isOnline !== false || v.status === 'Active Canvassing' || v.status === 'Approved').length ||
                                wards.reduce((acc, w) => acc + (w.activeVolunteers || 0), 0);
  const totalLiveBeacons = volunteers.length;
  const activeBooths = booths.filter(b => (b.registeredInDb || 0) > 0 || b.coverageStatus === 'High Activity' || b.coverageStatus === 'Green').length;

  const totalDoorsKnocked = volunteers.reduce((acc, v) => acc + (v.doorsKnocked || 0), 0) +
                            wards.reduce((acc, w) => acc + (w.doorsKnocked || 0), 0);

  const hotspots = wards.filter(w => w.tier === 'hotspot' || (w.coverageRate || 0) >= 65);
  const coldspots = wards.filter(w => w.tier === 'coldspot' || (w.coverageRate || 0) < 30);

  const validTimestamps = volunteers.map(v => v.capturedAt || v.lastPing).filter(Boolean);
  const lastTelemetryTimestamp = validTimestamps.length > 0 ? validTimestamps[0] : 'Just now';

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
 * Export currently loaded authorized database telemetry as CSV
 */
export function exportFieldTelemetryCsv(wards = [], booths = [], volunteers = []) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const filename = `Field_Telemetry_${today}.csv`;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Entity Type,ID/Code,Name,Region/Ward,Electorate/Count,Contacted/Active,Coverage %,Status/State,Last Update\n";

    // Append booths
    booths.forEach(b => {
      const row = [
        "Booth",
        b.id || b.number || '',
        `"${(b.name || '').replace(/"/g, '""')}"`,
        `"${(b.ward || '').replace(/"/g, '""')}"`,
        b.totalElectorate || 0,
        b.registeredInDb || 0,
        `${b.coverageRate || 0}%`,
        `"${b.coverageStatus || b.status || ''}"`,
        `"${b.lastInteraction || 'Live'}"`
      ].join(",");
      csvContent += row + "\n";
    });

    // Append volunteers
    volunteers.forEach(v => {
      const row = [
        "Volunteer",
        v.volunteerId || v.id || '',
        `"${(v.volunteerName || v.name || '').replace(/"/g, '""')}"`,
        `"${(v.wardName || v.ward || '').replace(/"/g, '""')}"`,
        v.todayDistanceKm ? `${v.todayDistanceKm} km` : '0 km',
        v.doorsKnocked || 0,
        `${v.batteryLevel || 100}% Batt`,
        `"${v.status || 'Active'}"`,
        `"${v.lastPing || 'Live'}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error('[TelemetryService] CSV Export failed:', err);
    return false;
  }
}
