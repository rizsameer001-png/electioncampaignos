/**
 * Volunteer Aggregated Metrics & Live Telemetry Data-Fetching Service
 * Pulls from the database and computes aggregated metrics (total distance, doors knocked, survey counts, online/offline status, battery levels) for display on the main dashboard and volunteer management list.
 */

import { INITIAL_GPS_VOLUNTEERS } from './gpsTrackingService.js';

/**
 * Fetch aggregated volunteer metrics from PostgreSQL database
 * Returns total distance, doors knocked, survey counts, online/offline status, and battery metrics.
 */
function getMetricsAuthHeaders() {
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
  return token ? { Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {};
}

export const fetchAggregatedVolunteerMetrics = async () => {
  try {
    const res = await fetch('/api/volunteers/aggregated-metrics', {
      headers: getMetricsAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.success && data.metrics) {
      return {
        ...data.metrics,
        source: 'database',
        timestamp: data.timestamp || new Date().toISOString()
      };
    }
  } catch (err) {
    console.warn('Aggregated metrics database query fallback:', err.message);
  }

  return calculateVolunteerAggregations(INITIAL_GPS_VOLUNTEERS);
};

/**
 * Pure calculation utility to aggregate metrics from raw volunteer telemetry records
 */
export const calculateVolunteerAggregations = (volunteers = [], canvassLogs = []) => {
  if (!Array.isArray(volunteers) || volunteers.length === 0) {
    return {
      totalDistanceKm: 0,
      totalDistanceFormatted: '0 km',
      totalDoorsKnocked: 0,
      doorsKnockedFormatted: '0',
      totalSurveyCounts: 0,
      surveyCountsFormatted: '0',
      totalVolunteers: 0,
      onlineVolunteers: 0,
      offlineVolunteers: 0,
      onlinePercentage: 0,
      averageBatteryPercentage: 0,
      lowBatteryAlerts: 0,
      sentimentSummary: { supporters: 0, undecided: 0, opposition: 0, positivePercentage: 0 },
      source: 'computed'
    };
  }

  let totalDistance = 0;
  let totalDoors = 0;
  let totalSurveys = 0;
  let onlineCount = 0;
  let totalBattery = 0;
  let batteryCount = 0;
  let lowBatteryCount = 0;
  let supporterCount = 0;
  let undecidedCount = 0;
  let oppositionCount = 0;

  volunteers.forEach(v => {
    const dist = parseFloat(v.todayDistanceKm || v.distanceKm || v.distance_km || 0) || 0;
    totalDistance += dist;

    const doors = parseInt(v.doorsKnocked || v.doors_knocked || 0, 10) || 0;
    totalDoors += doors;

    const surveys = parseInt(v.votersSurveyed || v.voters_surveyed || v.surveysLogged || 0, 10) || 0;
    totalSurveys += surveys;

    const isOnline = v.isLive === true ||
      v.isOnline === true ||
      v.is_online === true ||
      v.status === 'Active Canvassing' ||
      v.status === 'Voter Survey' ||
      v.status === 'active' ||
      v.status === 'on_duty' ||
      v.activityStatus === 'active' ||
      v.activityStatus === 'canvassing';

    if (isOnline) {
      onlineCount += 1;
    }

    const batt = typeof v.batteryPercentage === 'number'
      ? v.batteryPercentage
      : (typeof v.batteryLevel === 'number' ? v.batteryLevel : (typeof v.battery_level === 'number' ? v.battery_level : null));

    if (batt !== null && Number.isFinite(batt)) {
      totalBattery += batt;
      batteryCount += 1;
      if (batt > 0 && batt <= 20) {
        lowBatteryCount += 1;
      }
    }

    if (v.sentimentBreakdown) {
      supporterCount += (v.sentimentBreakdown.supporter || 0);
      undecidedCount += (v.sentimentBreakdown.undecided || 0);
      oppositionCount += (v.sentimentBreakdown.opposition || 0);
    } else {
      supporterCount += (v.supporter_count || 0);
      undecidedCount += (v.undecided_count || 0);
      oppositionCount += (v.opposition_count || 0);
    }
  });

  if (Array.isArray(canvassLogs) && canvassLogs.length > 0) {
    if (totalDoors < canvassLogs.length) {
      totalDoors = canvassLogs.length;
    }
    canvassLogs.forEach(log => {
      const sent = (log.sentiment || '').toLowerCase();
      if (sent.includes('supporter')) supporterCount += 1;
      else if (sent.includes('undecided')) undecidedCount += 1;
      else if (sent.includes('opposition')) oppositionCount += 1;
    });
  }

  const totalVolunteers = volunteers.length;
  const offlineVolunteers = Math.max(0, totalVolunteers - onlineCount);
  const avgBattery = batteryCount > 0 ? Math.round(totalBattery / batteryCount) : 0;
  const totalSentiment = supporterCount + undecidedCount + oppositionCount;
  const positivePercentage = totalSentiment > 0 ? Math.round((supporterCount / totalSentiment) * 100) : 0;

  return {
    totalDistanceKm: parseFloat(totalDistance.toFixed(2)),
    totalDistanceFormatted: `${totalDistance.toFixed(1)} km`,
    totalDoorsKnocked: totalDoors,
    doorsKnockedFormatted: totalDoors.toLocaleString(),
    totalSurveyCounts: totalSurveys,
    surveyCountsFormatted: totalSurveys.toLocaleString(),
    totalVolunteers,
    onlineVolunteers: onlineCount,
    offlineVolunteers,
    onlinePercentage: totalVolunteers > 0 ? Math.round((onlineCount / totalVolunteers) * 100) : 0,
    averageBatteryPercentage: avgBattery,
    lowBatteryAlerts: lowBatteryCount,
    sentimentSummary: {
      supporters: supporterCount,
      undecided: undecidedCount,
      opposition: oppositionCount,
      positivePercentage
    },
    source: 'computed',
    timestamp: new Date().toISOString()
  };
};

/**
 * Fetch live volunteer telemetry roster with unified online/offline and battery mapping
 */
export const fetchVolunteerTelemetryRoster = async () => {
  const headers = getMetricsAuthHeaders();
  try {
    const res = await fetch('/api/gps/volunteers', { headers });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch (err) {
    console.warn('Telemetry roster fetch fallback:', err.message);
  }

  try {
    const resGps = await fetch('/api/telemetry/update', { headers });
    if (resGps.ok) {
      const dataGps = await resGps.json();
      if (dataGps.data && Array.isArray(dataGps.data) && dataGps.data.length > 0) {
        return dataGps.data.map((r, idx) => ({
          id: r.id || `vol-gps-${idx + 1}`,
          volunteerId: r.volunteerId || `vol-${idx + 1}`,
          name: r.name || `Volunteer ${r.volunteerId || idx + 1}`,
          batteryLevel: typeof r.batteryPercentage === 'number' ? r.batteryPercentage : null,
          batteryPercentage: typeof r.batteryPercentage === 'number' ? r.batteryPercentage : null,
          isOnline: r.activityStatus === 'active' || r.activityStatus === 'canvassing',
          status: r.activityStatus || 'Unshared',
          todayDistanceKm: Number(r.activityMetrics?.distance_km || 0),
          doorsKnocked: Number(r.activityMetrics?.doors_knocked || 0),
          votersSurveyed: Number(r.activityMetrics?.voters_surveyed || 0),
          lat: r.latitude ?? null,
          lng: r.longitude ?? null,
          lastPing: r.updatedAt ? new Date(r.updatedAt).toLocaleTimeString() : null
        }));
      }
    }
  } catch (_) {}

  return INITIAL_GPS_VOLUNTEERS;
};

/**
 * Fetch a unified map of volunteerId -> { batteryPercentage, isOnline, status, distanceKm, doorsKnocked, votersSurveyed }
 */
export const fetchVolunteerTelemetryMap = async () => {
  const list = await fetchVolunteerTelemetryRoster();
  const map = {};

  if (Array.isArray(list)) {
    list.forEach(v => {
      const id = v.volunteerId || v.id;
      if (id) {
        const battery = typeof v.batteryPercentage === 'number'
          ? v.batteryPercentage
          : (typeof v.batteryLevel === 'number' ? v.batteryLevel : null);

        const isOnline = v.isLive === true ||
          v.isOnline === true ||
          v.is_online === true ||
          v.status === 'Active Canvassing' ||
          v.status === 'Voter Survey' ||
          v.status === 'active' ||
          v.status === 'on_duty' ||
          v.activityStatus === 'active';

        map[id] = {
          volunteerId: id,
          batteryPercentage: battery,
          batteryLevel: battery,
          isCharging: !!v.isCharging,
          isOnline,
          isLive: Boolean(v.isLive),
          isStale: Boolean(v.isStale),
          status: v.status || (isOnline ? 'Online' : 'Offline'),
          todayDistanceKm: Number(v.todayDistanceKm || v.distanceKm || 0),
          doorsKnocked: Number(v.doorsKnocked || 0),
          votersSurveyed: Number(v.votersSurveyed || 0),
          lastPing: v.lastPing || null
        };
      }
    });
  }
  return map;
};

/**
 * Real-time subscription helper for volunteer metrics polling
 */
export const subscribeToVolunteerMetrics = (callback, intervalMs = 15000) => {
  let active = true;

  const poll = async () => {
    if (!active) return;
    try {
      const data = await fetchAggregatedVolunteerMetrics();
      if (active && callback) {
        callback(data);
      }
    } catch (err) {
      console.warn('Metrics subscription poll error:', err);
    }
  };

  // Immediate initial load
  poll();

  const timer = setInterval(poll, intervalMs);
  return () => {
    active = false;
    clearInterval(timer);
  };
};
