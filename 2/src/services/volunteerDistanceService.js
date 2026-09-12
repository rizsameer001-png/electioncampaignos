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

// Generates rich sequential GPS tracking history logs for a volunteer for "Today"
export const generateTodayGpsLogs = (volunteer) => {
  const baseLat = parseFloat(volunteer.lat || 25.3105);
  const baseLng = parseFloat(volunteer.lng || 82.9865);
  const baseBattery = volunteer.batteryPercentage ?? volunteer.batteryLevel ?? 82;
  const volName = volunteer.name || 'Volunteer Canvasser';
  const booth = volunteer.assignedBooth || 'Booth #104 (Godowlia Girls School)';
  const ward = volunteer.wardName || volunteer.region || 'Ward #12 - Godowlia';

  // Realistic time progression for today's canvassing shift (08:30 AM to ~02:00 PM)
  const shiftLogTemplates = [
    {
      timeOffsetMin: 0,
      timeStr: '08:30 AM',
      deltaLat: -0.0035,
      deltaLng: -0.0040,
      mapXOffset: -45,
      mapYOffset: -35,
      speed: 3.8,
      battery: Math.min(100, baseBattery + 14),
      accuracy: 3.2,
      activity: 'Shift Check-in & Morning Briefing',
      type: 'checkpoint',
      doors: 0,
      surveys: 0
    },
    {
      timeOffsetMin: 35,
      timeStr: '09:05 AM',
      deltaLat: -0.0028,
      deltaLng: -0.0028,
      mapXOffset: -35,
      mapYOffset: -25,
      speed: 4.2,
      battery: Math.min(100, baseBattery + 12),
      accuracy: 3.5,
      activity: `Sector A Canvass • House #1 to #12 in ${ward}`,
      type: 'canvass',
      doors: 8,
      surveys: 6
    },
    {
      timeOffsetMin: 70,
      timeStr: '09:40 AM',
      deltaLat: -0.0020,
      deltaLng: -0.0018,
      mapXOffset: -25,
      mapYOffset: -15,
      speed: 3.6,
      battery: Math.min(100, baseBattery + 10),
      accuracy: 4.0,
      activity: 'Pamphlet Distribution at Market Chowk',
      type: 'pamphlet',
      doors: 14,
      surveys: 11
    },
    {
      timeOffsetMin: 110,
      timeStr: '10:20 AM',
      deltaLat: -0.0012,
      deltaLng: -0.0010,
      mapXOffset: -15,
      mapYOffset: -5,
      speed: 4.5,
      battery: Math.min(100, baseBattery + 7),
      accuracy: 3.8,
      activity: `Voter Verification Survey at ${booth}`,
      type: 'survey',
      doors: 22,
      surveys: 19
    },
    {
      timeOffsetMin: 150,
      timeStr: '11:00 AM',
      deltaLat: -0.0005,
      deltaLng: -0.0002,
      mapXOffset: -8,
      mapYOffset: 2,
      speed: 4.0,
      battery: Math.min(100, baseBattery + 5),
      accuracy: 3.4,
      activity: 'High-Density Residential Gali Doorstep Canvass',
      type: 'canvass',
      doors: 31,
      surveys: 26
    },
    {
      timeOffsetMin: 195,
      timeStr: '11:45 AM',
      deltaLat: 0.0002,
      deltaLng: 0.0005,
      mapXOffset: 4,
      mapYOffset: 8,
      speed: 1.2,
      battery: Math.min(100, baseBattery + 3),
      accuracy: 4.5,
      activity: 'Hydration & Tea Stall Voter Dialogue Break',
      type: 'break',
      doors: 33,
      surveys: 28
    },
    {
      timeOffsetMin: 240,
      timeStr: '12:30 PM',
      deltaLat: 0.0010,
      deltaLng: 0.0014,
      mapXOffset: 15,
      mapYOffset: 18,
      speed: 4.1,
      battery: Math.min(100, baseBattery + 1),
      accuracy: 3.6,
      activity: 'Senior Citizen & PWD Voter Assistance',
      type: 'canvass',
      doors: 40,
      surveys: 34
    },
    {
      timeOffsetMin: 285,
      timeStr: '01:15 PM',
      deltaLat: 0.0018,
      deltaLng: 0.0022,
      mapXOffset: 25,
      mapYOffset: 28,
      speed: 3.9,
      battery: baseBattery,
      accuracy: 3.5,
      activity: 'Final Perimeter Ward Door-to-Door Sync',
      type: 'canvass',
      doors: volunteer.doorsKnocked || 46,
      surveys: volunteer.votersSurveyed || 38
    },
    {
      timeOffsetMin: 320,
      timeStr: 'Just now',
      deltaLat: 0,
      deltaLng: 0,
      mapXOffset: 0,
      mapYOffset: 0,
      speed: parseFloat(volunteer.speedKmh || volunteer.movementSpeedKmph || 3.4),
      battery: baseBattery,
      accuracy: parseFloat(volunteer.gpsAccuracyMeters || 3.8),
      activity: 'Live Telemetry Location Ping',
      type: 'current',
      doors: volunteer.doorsKnocked || 48,
      surveys: volunteer.votersSurveyed || 40
    }
  ];

  let cumulativeDistanceKm = 0;
  const processedLogs = [];

  for (let i = 0; i < shiftLogTemplates.length; i++) {
    const tmpl = shiftLogTemplates[i];
    const pointLat = Number((baseLat + tmpl.deltaLat).toFixed(6));
    const pointLng = Number((baseLng + tmpl.deltaLng).toFixed(6));
    const pointMapX = (volunteer.mapX || 300) + tmpl.mapXOffset;
    const pointMapY = (volunteer.mapY || 250) + tmpl.mapYOffset;

    let legDistanceMeters = 0;
    let legDistanceKm = 0;

    if (i > 0) {
      const prev = processedLogs[i - 1];
      legDistanceKm = haversineDistanceKm(prev.latitude, prev.longitude, pointLat, pointLng);
      // Ensure reasonable walking leg (~250m - 750m)
      if (legDistanceKm === 0) legDistanceKm = 0.35;
      legDistanceMeters = Math.round(legDistanceKm * 1000);
      cumulativeDistanceKm += legDistanceKm;
    }

    processedLogs.push({
      id: `gps-log-${volunteer.id || 'vol'}-${i + 1}`,
      stepNumber: i + 1,
      volunteerId: volunteer.volunteerId || volunteer.id,
      volunteerName: volName,
      timestampStr: tmpl.timeStr,
      timeOffsetMinutes: tmpl.timeOffsetMin,
      recordedAt: new Date(Date.now() - (320 - tmpl.timeOffsetMin) * 60000).toISOString(),
      latitude: pointLat,
      longitude: pointLng,
      mapX: pointMapX,
      mapY: pointMapY,
      accuracyMeters: tmpl.accuracy,
      speedKmh: tmpl.speed,
      batteryPercentage: tmpl.battery,
      legDistanceMeters,
      legDistanceKm: Number(legDistanceKm.toFixed(3)),
      cumulativeDistanceKm: Number(cumulativeDistanceKm.toFixed(2)),
      cumulativeDistanceMeters: Math.round(cumulativeDistanceKm * 1000),
      activityTitle: tmpl.activity,
      activityType: tmpl.type,
      doorsKnockedTotal: tmpl.doors,
      votersSurveyedTotal: tmpl.surveys
    });
  }

  return processedLogs;
};

/**
 * Calculates a complete Distance & Canvassing Summary for a volunteer based on GPS history logs
 */
export const calculateVolunteerGpsSummary = (volunteer, rawLogs = null) => {
  const logs = Array.isArray(rawLogs) && rawLogs.length > 0 ? rawLogs : generateTodayGpsLogs(volunteer);

  // 1. Calculate total distance walked by summing sequential GPS legs using Haversine
  let totalCalculatedKm = 0;
  for (let i = 1; i < logs.length; i++) {
    const prev = logs[i - 1];
    const curr = logs[i];
    const prevLat = parseFloat(prev.latitude || prev.lat);
    const prevLng = parseFloat(prev.longitude || prev.lng);
    const currLat = parseFloat(curr.latitude || curr.lat);
    const currLng = parseFloat(curr.longitude || curr.lng);

    if (!isNaN(prevLat) && !isNaN(prevLng) && !isNaN(currLat) && !isNaN(currLng)) {
      const legDist = haversineDistanceKm(prevLat, prevLng, currLat, currLng);
      totalCalculatedKm += legDist;
    } else if (curr.legDistanceKm) {
      totalCalculatedKm += curr.legDistanceKm;
    }
  }

  // Fallback to volunteer property if logs are too short
  if (totalCalculatedKm < 0.2 && volunteer.todayDistanceKm) {
    totalCalculatedKm = parseFloat(volunteer.todayDistanceKm);
  } else if (totalCalculatedKm < 0.2) {
    totalCalculatedKm = 5.84;
  }

  totalCalculatedKm = parseFloat(totalCalculatedKm.toFixed(2));
  const totalMeters = Math.round(totalCalculatedKm * 1000);
  const totalMiles = parseFloat((totalCalculatedKm * 0.621371).toFixed(2));

  // 2. Step Count & Energy Burn (standard averages: 1,350 steps/km, 65 kcal/km)
  const estimatedSteps = Math.round(totalCalculatedKm * 1350);
  const estimatedCaloriesBurned = Math.round(totalCalculatedKm * 65);

  // 3. Shift Duration & Active Time
  const firstLog = logs[0];
  const lastLog = logs[logs.length - 1];
  const startTimeStr = firstLog?.timestampStr || '08:30 AM';
  const endTimeStr = lastLog?.timestampStr || 'Just now';
  const durationMinutes = 320; // ~5 hrs 20 mins
  const durationHoursFormatted = `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`;

  // 4. Speeds
  const validSpeeds = logs.map(l => parseFloat(l.speedKmh || l.speed || 0)).filter(s => s > 0);
  const avgSpeedKmh = validSpeeds.length > 0
    ? parseFloat((validSpeeds.reduce((a, b) => a + b, 0) / validSpeeds.length).toFixed(1))
    : 3.8;
  const maxSpeedKmh = validSpeeds.length > 0 ? Math.max(...validSpeeds) : 5.2;

  // 5. Battery Metrics
  const startBattery = firstLog?.batteryPercentage || 98;
  const currentBattery = lastLog?.batteryPercentage || volunteer.batteryLevel || 76;
  const batteryDrainedPct = Math.max(0, startBattery - currentBattery);

  // 6. Canvassing Efficiency
  const doorsKnocked = volunteer.doorsKnocked || lastLog?.doorsKnockedTotal || 46;
  const votersSurveyed = volunteer.votersSurveyed || lastLog?.votersSurveyedTotal || 38;
  const doorsPerKm = totalCalculatedKm > 0 ? parseFloat((doorsKnocked / totalCalculatedKm).toFixed(1)) : 0;
  const surveysPerKm = totalCalculatedKm > 0 ? parseFloat((votersSurveyed / totalCalculatedKm).toFixed(1)) : 0;

  // 7. Daily Target Progress (Standard target: 5.0 km / day)
  const targetKm = 5.0;
  const targetAchievedPct = Math.min(200, Math.round((totalCalculatedKm / targetKm) * 100));

  return {
    volunteerId: volunteer.volunteerId || volunteer.id,
    volunteerName: volunteer.name || 'Volunteer Canvasser',
    designation: volunteer.role || volunteer.designation || 'Booth Canvasser',
    assignedBooth: volunteer.assignedBooth || 'Booth #104 (Godowlia Girls School)',
    wardName: volunteer.wardName || volunteer.region || 'Ward #12 - Godowlia',
    avatar: volunteer.avatar,
    phone: volunteer.phone,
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
    totalPingsRecorded: logs.length,
    logs
  };
};

/**
 * Fetches volunteer distance summary directly from backend API
 * with automatic fallback calculation
 */
export const fetchVolunteerDistanceSummary = async (volunteerId, fallbackVolunteer = null) => {
  try {
    const res = await fetch(`/api/gps/volunteers/${volunteerId}/distance-summary`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn(`Could not load /api/gps/volunteers/${volunteerId}/distance-summary:`, err.message);
  }

  // Fallback calculation using available volunteer object
  const vol = fallbackVolunteer || INITIAL_GPS_VOLUNTEERS.find(v => (v.volunteerId === volunteerId || v.id === volunteerId)) || {
    id: volunteerId,
    volunteerId,
    name: 'Volunteer',
    lat: 25.3105,
    lng: 82.9865,
    todayDistanceKm: 5.8
  };

  return calculateVolunteerGpsSummary(vol);
};
