/**
 * Volunteer GPS Distance & Tracking History Service
 * Provides distance calculations based on GPS tracking history logs (Haversine formula),
 * pace statistics, energy burn estimates, and route segment reconstructions.
 */

import { calculateDistanceKm, INITIAL_GPS_VOLUNTEERS } from './gpsTrackingService.js';

// Haversine formula calculation in kilometers
export const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  return calculateDistanceKm(lat1, lon1, lat2, lon2);
};

function getDistanceAuthHeaders() {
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

export const generateTodayGpsLogs = () => [];

/**
 * Calculates a Distance & Canvassing Summary strictly from real GPS waypoints.
 */
export const calculateVolunteerGpsSummary = (volunteer = {}, rawLogs = null) => {
  const sourceLogs = Array.isArray(rawLogs)
    ? rawLogs
    : (Array.isArray(volunteer?.breadcrumbs) ? volunteer.breadcrumbs : []);

  let cumulativeDistanceKm = 0;
  const normalizedLogs = [];

  for (let i = 0; i < sourceLogs.length; i++) {
    const item = sourceLogs[i] || {};
    const lat = parseFloat(item.latitude ?? item.lat);
    const lng = parseFloat(item.longitude ?? item.lng);
    let legDistanceKm = 0;
    let legDistanceMeters = 0;

    if (i > 0) {
      const prev = normalizedLogs[i - 1];
      if (Number.isFinite(prev.latitude) && Number.isFinite(prev.longitude) && Number.isFinite(lat) && Number.isFinite(lng)) {
        legDistanceKm = haversineDistanceKm(prev.latitude, prev.longitude, lat, lng);
        legDistanceMeters = Math.round(legDistanceKm * 1000);
        cumulativeDistanceKm += legDistanceKm;
      } else if (Number.isFinite(Number(item.legDistanceKm))) {
        legDistanceKm = Number(item.legDistanceKm);
        legDistanceMeters = Math.round(legDistanceKm * 1000);
        cumulativeDistanceKm += legDistanceKm;
      }
    }

    const recordedAt = item.recordedAt || item.recorded_at || item.capturedAt || null;
    const timestampStr = item.timestampStr || item.time || (recordedAt ? new Date(recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');
    normalizedLogs.push({
      id: item.id || `gps-log-${volunteer.id || 'vol'}-${i + 1}`,
      stepNumber: item.stepNumber || i + 1,
      volunteerId: volunteer.volunteerId || volunteer.id,
      volunteerName: volunteer.name || 'Field Volunteer',
      timestampStr,
      timeOffsetMinutes: item.timeOffsetMinutes ?? i * 15,
      recordedAt,
      latitude: Number.isFinite(lat) ? lat : null,
      longitude: Number.isFinite(lng) ? lng : null,
      accuracyMeters: Number(item.accuracyMeters ?? item.gpsAccuracyMeters ?? 0),
      speedKmh: Number(item.speedKmh ?? item.speed ?? 0),
      batteryPercentage: Number(item.batteryPercentage ?? volunteer.batteryLevel ?? 0),
      legDistanceMeters,
      legDistanceKm: Number(legDistanceKm.toFixed(3)),
      cumulativeDistanceKm: Number(cumulativeDistanceKm.toFixed(2)),
      cumulativeDistanceMeters: Math.round(cumulativeDistanceKm * 1000),
      activityTitle: item.activityTitle || item.label || item.status || 'GPS Waypoint',
      activityType: item.activityType || 'waypoint'
    });
  }

  let totalCalculatedKm = cumulativeDistanceKm;
  if (totalCalculatedKm <= 0 && Number.isFinite(Number(volunteer.todayDistanceKm))) {
    totalCalculatedKm = Number(volunteer.todayDistanceKm);
  }
  totalCalculatedKm = parseFloat(Math.max(0, totalCalculatedKm).toFixed(2));
  const totalMeters = Math.round(totalCalculatedKm * 1000);
  const totalMiles = parseFloat((totalCalculatedKm * 0.621371).toFixed(2));

  const estimatedSteps = Math.round(totalCalculatedKm * 1350);
  const estimatedCaloriesBurned = Math.round(totalCalculatedKm * 65);

  const firstLog = normalizedLogs[0] || null;
  const lastLog = normalizedLogs[normalizedLogs.length - 1] || null;
  const startTimeStr = firstLog?.timestampStr || '—';
  const endTimeStr = lastLog?.timestampStr || (volunteer.lastPing || '—');
  let durationMinutes = 0;
  if (firstLog?.recordedAt && lastLog?.recordedAt) {
    durationMinutes = Math.max(0, Math.round((new Date(lastLog.recordedAt) - new Date(firstLog.recordedAt)) / 60000));
  }
  const durationHoursFormatted = `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`;

  const validSpeeds = normalizedLogs.map((l) => Number(l.speedKmh || 0)).filter((s) => s > 0);
  const avgSpeedKmh = validSpeeds.length > 0
    ? parseFloat((validSpeeds.reduce((a, b) => a + b, 0) / validSpeeds.length).toFixed(1))
    : Number(volunteer.speedKmh || 0);
  const maxSpeedKmh = validSpeeds.length > 0 ? Math.max(...validSpeeds) : Number(volunteer.speedKmh || 0);

  const currentBattery = Number(lastLog?.batteryPercentage ?? volunteer.batteryLevel ?? 0);
  const startBattery = Number(firstLog?.batteryPercentage ?? currentBattery);
  const batteryDrainedPct = Math.max(0, startBattery - currentBattery);

  const doorsKnocked = Number(volunteer.doorsKnocked || 0);
  const votersSurveyed = Number(volunteer.votersSurveyed || 0);
  const doorsPerKm = totalCalculatedKm > 0 ? parseFloat((doorsKnocked / totalCalculatedKm).toFixed(1)) : 0;
  const surveysPerKm = totalCalculatedKm > 0 ? parseFloat((votersSurveyed / totalCalculatedKm).toFixed(1)) : 0;

  const targetKm = 5.0;
  const targetAchievedPct = Math.min(200, Math.round((totalCalculatedKm / targetKm) * 100));

  return {
    volunteerId: volunteer.volunteerId || volunteer.id,
    volunteerName: volunteer.name || 'Field Volunteer',
    designation: volunteer.role || volunteer.designation || 'Field Volunteer',
    assignedBooth: volunteer.assignedBooth || 'Assigned Booth',
    wardName: volunteer.wardName || volunteer.region || 'Assigned Ward',
    avatar: volunteer.avatar,
    phone: volunteer.phone || null,
    totalDistanceKm: totalCalculatedKm,
    totalDistanceMeters: totalMeters,
    totalDistanceMiles: totalMiles,
    targetKm,
    targetAchievedPct,
    estimatedSteps,
    estimatedCaloriesBurned,
    startTimeStr,
    endTimeStr,
    shiftDuration: durationHoursFormatted,
    shiftDurationMinutes: durationMinutes,
    averageSpeedKmh: avgSpeedKmh,
    maxSpeedKmh,
    startBattery,
    currentBattery,
    batteryDrainedPct,
    doorsKnocked,
    votersSurveyed,
    doorsPerKm,
    surveysPerKm,
    totalPingsRecorded: normalizedLogs.length,
    logs: normalizedLogs
  };
};

/**
 * Fetches volunteer distance summary directly from backend API
 */
export const fetchVolunteerDistanceSummary = async (volunteerId, fallbackVolunteer = null) => {
  try {
    const res = await fetch(`/api/gps/volunteers/${encodeURIComponent(volunteerId)}/distance-summary`, {
      headers: getDistanceAuthHeaders()
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn(`Could not load /api/gps/volunteers/${volunteerId}/distance-summary:`, err.message);
  }

  const vol = fallbackVolunteer || INITIAL_GPS_VOLUNTEERS.find(v => (v.volunteerId === volunteerId || v.id === volunteerId));
  return vol ? calculateVolunteerGpsSummary(vol) : null;
};
