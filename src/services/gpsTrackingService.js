/**
 * Real-Time Volunteer GPS Tracking & Field Coverage Service
 * Provides live telemetry, geospatial calculations, breadcrumbs, and coverage analytics.
 */

// Master Field Volunteer GPS Roster is initially empty and populated ONLY from PostgreSQL DB
export const INITIAL_GPS_VOLUNTEERS = [];

// Calculate Distance in Kilometers between two lat/lng pairs using Haversine formula
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

function getAuthHeaders(extra = {}) {
  let token = '';
  try {
    token =
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('campaign_os_auth_token') ||
      '';
  } catch (_) {
    token = '';
  }
  const headers = { ...extra };
  if (token) {
    headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
}

// Calculate Field Coverage Statistics across all active field volunteers and wards
export const getFieldCoverageStats = (volunteers = INITIAL_GPS_VOLUNTEERS, wards = []) => {
  const totalVolunteers = volunteers.length;
  const activeCanvassing = volunteers.filter(
    (v) => v.isLive === true || v.status === 'Active Canvassing' || v.status === 'Voter Survey' || v.status === 'Pamphlet Drop' || v.isOnline === true
  ).length;
  const onBreak = volunteers.filter(v => v.status === 'On Break' || v.status === 'Lunch Break').length;
  const soloDuty = volunteers.filter(v => v.status === 'Solo Field Duty').length;
  const lowBatteryCount = volunteers.filter(v => typeof v.batteryLevel === 'number' && v.batteryLevel > 0 && v.batteryLevel < 25).length;

  const totalDoorsKnocked = volunteers.reduce((acc, v) => acc + (v.doorsKnocked || 0), 0);
  const totalVotersSurveyed = volunteers.reduce((acc, v) => acc + (v.votersSurveyed || 0), 0);
  const totalPamphlets = volunteers.reduce((acc, v) => acc + (v.pamphletsDistributed || 0), 0);
  const totalDistanceKm = volunteers.reduce((acc, v) => acc + (v.todayDistanceKm || 0), 0);

  // Group by Ward
  const wardCoverageMap = {};
  volunteers.forEach(v => {
    if (!v.wardId) return;
    if (!wardCoverageMap[v.wardId]) {
      wardCoverageMap[v.wardId] = {
        wardId: v.wardId,
        wardName: v.wardName || `Ward #${v.wardId}`,
        wardCode: v.wardCode || `W-${v.wardId}`,
        volunteerCount: 0,
        volunteers: []
      };
    }
    wardCoverageMap[v.wardId].volunteerCount += 1;
    wardCoverageMap[v.wardId].volunteers.push(v);
  });

  return {
    totalVolunteers,
    activeCanvassing,
    onBreak,
    soloDuty,
    lowBatteryCount,
    totalDoorsKnocked,
    totalVotersSurveyed,
    totalPamphlets,
    totalDistanceKm: totalDistanceKm.toFixed(1),
    wardCoverageMap,
    overallCoveragePct: totalVolunteers > 0 ? Math.min(100, Math.round((activeCanvassing / totalVolunteers) * 100)) : 0
  };
};

/**
 * Fetch live volunteer GPS telemetries from Neon PostgreSQL Backend
 */
export const fetchLiveGpsVolunteers = async (filters = {}) => {
  try {
    const headers = getAuthHeaders();

    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== 'All' && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const url = `/api/gps/volunteers${queryString ? `?${queryString}` : ''}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      if (res.status === 403) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'GPS_ACCESS_DENIED_BY_POLICY');
      }
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.success && Array.isArray(data.data)) {
      return data.data;
    }
  } catch (err) {
    console.warn('Could not load /api/gps/volunteers:', err.message);
    throw err;
  }
  return [];
};

/**
 * Send live volunteer device telemetry (lat, lng, battery %, timestamp, metrics)
 * to POST /api/telemetry/update
 */
export const updateVolunteerGpsTracking = async (payload) => {
  try {
    const res = await fetch('/api/telemetry/update', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error updating /api/telemetry/update:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Fetch records from 'gps_tracking' table via GET /api/telemetry/update
 */
export const fetchGpsTrackingTableData = async () => {
  try {
    const res = await fetch('/api/telemetry/update', {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Error fetching gps_tracking table data:', err);
    return [];
  }
};

/**
 * Send live volunteer phone GPS and battery telemetry to Neon PostgreSQL
 */
export const sendGpsTelemetryPing = async (payload) => {
  try {
    const res = await fetch('/api/gps/telemetry/ping', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error sending GPS ping:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Log a real door-to-door canvassing entry with voter sentiment to Neon PostgreSQL
 */
export const logCanvassInteraction = async (payload) => {
  try {
    const res = await fetch('/api/gps/canvass/log', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error logging canvass:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Fetch live door-knock canvassing logs from Neon PostgreSQL
 */
export const fetchCanvassLogs = async () => {
  try {
    const res = await fetch('/api/gps/canvass/logs', {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Error fetching canvass logs:', err);
    return [];
  }
};

/**
 * Dispatch volunteer to a coldspot booth
 */
export const dispatchVolunteerToBooth = async (payload) => {
  try {
    const res = await fetch('/api/gps/dispatch', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('Error dispatching volunteer:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Read battery percentage and charging status from client phone via Battery Status API
 */
export const getDeviceBatteryStatus = async () => {
  if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
    try {
      const battery = await navigator.getBattery();
      return {
        supported: true,
        level: Math.round(battery.level * 100),
        charging: battery.charging,
        chargingTime: battery.chargingTime,
        dischargingTime: battery.dischargingTime
      };
    } catch (e) {
      // ignore
    }
  }
  return { supported: false, level: null, charging: false };
};
