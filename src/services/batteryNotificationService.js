/**
 * Real-Time Volunteer Battery Notification Service
 * Monitors real-time GPS telemetry from volunteer devices and triggers instant UI alerts
 * on the dashboard when a volunteer's reported battery percentage drops below 15%.
 */

import { INITIAL_GPS_VOLUNTEERS } from './gpsTrackingService.js';

export const CRITICAL_BATTERY_THRESHOLD = 15; // 15% threshold

// In-memory alert store
let activeAlerts = [];
let listeners = new Set();
let soundEnabled = true;
let hasPlayedSoundFor = new Set();

// Load persistent alerts from sessionStorage/localStorage if available
try {
  const saved = localStorage.getItem('campaign_os_battery_alerts');
  if (saved) {
    activeAlerts = JSON.parse(saved);
  }
} catch (e) {
  // fallback
}

const saveAlerts = () => {
  try {
    localStorage.setItem('campaign_os_battery_alerts', JSON.stringify(activeAlerts));
  } catch (e) {
    // ignore
  }
};

const notifyListeners = () => {
  const current = [...activeAlerts];
  listeners.forEach((listener) => {
    try {
      listener(current);
    } catch (err) {
      console.warn('Error in battery alert listener:', err);
    }
  });
};

/**
 * Web Audio API gentle synthesizer alert sound for critical telemetry events
 */
export const playCriticalBatteryChime = () => {
  if (!soundEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    // Two-tone warning beacon
    const now = ctx.currentTime;
    osc1.frequency.setValueAtTime(880, now); // A5
    osc1.frequency.exponentialRampToValueAtTime(587.33, now + 0.18); // D5
    osc1.frequency.setValueAtTime(880, now + 0.22);
    osc1.frequency.exponentialRampToValueAtTime(440, now + 0.45); // A4

    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.exponentialRampToValueAtTime(293.66, now + 0.45);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.55);
    osc2.stop(now + 0.55);
  } catch (e) {
    // AudioContext autoplay restrictions are handled gracefully
  }
};

/**
 * Toggle sound notifications
 */
export const setBatteryAlertSoundEnabled = (enabled) => {
  soundEnabled = !!enabled;
};

export const isBatteryAlertSoundEnabled = () => soundEnabled;

/**
 * Get all current battery alerts
 */
export const getActiveBatteryAlerts = () => {
  return [...activeAlerts];
};

/**
 * Subscribe to real-time battery alert changes
 * @param {Function} callback - called with current array of alerts whenever changes occur
 * @returns {Function} unsubscribe function
 */
export const subscribeToBatteryAlerts = (callback) => {
  listeners.add(callback);
  // Send current alerts immediately
  callback([...activeAlerts]);
  return () => {
    listeners.delete(callback);
  };
};

/**
 * Process volunteer telemetry array or single volunteer object
 * Checks for battery drops below 15% and creates / updates alert
 */
export const evaluateVolunteerBattery = (volunteer) => {
  if (!volunteer) return null;

  const rawBattery = volunteer.batteryPercentage !== undefined
    ? volunteer.batteryPercentage
    : (volunteer.batteryLevel !== undefined
      ? volunteer.batteryLevel
      : (volunteer.battery_level !== undefined ? volunteer.battery_level : null));

  if (rawBattery === null || rawBattery === undefined) return null;

  const battery = parseInt(rawBattery, 10);
  const volId = volunteer.volunteerId || volunteer.id || `vol-${volunteer.name || 'unknown'}`;
  const name = volunteer.name || `Volunteer (${volId})`;
  const phone = volunteer.phone || '+91 98765 43210';
  const booth = volunteer.assignedBooth || volunteer.assigned_booth || volunteer.assigned_booth_id || 'Booth #42';
  const ward = volunteer.wardName || volunteer.ward_name || 'Varanasi Ward';
  const isCharging = !!volunteer.isCharging || !!volunteer.is_charging;

  // Trigger alert if below 15% and not actively charging above threshold
  if (battery < CRITICAL_BATTERY_THRESHOLD) {
    const existingIndex = activeAlerts.findIndex((a) => a.volunteerId === volId);
    const alertId = `bat-alert-${volId}`;

    const alertData = {
      id: alertId,
      volunteerId: volId,
      name,
      phone,
      batteryPercentage: battery,
      isCharging,
      assignedBooth: booth,
      wardName: ward,
      lat: volunteer.lat || volunteer.latitude,
      lng: volunteer.lng || volunteer.longitude,
      timestamp: new Date().toISOString(),
      status: isCharging ? 'charging' : 'critical', // 'critical' | 'charging' | 'powerbank_dispatched' | 'contacted' | 'dismissed'
      actionLog: existingIndex >= 0 ? activeAlerts[existingIndex].actionLog || [] : [],
      severity: battery <= 8 ? 'extreme' : 'critical' // <= 8% is extreme emergency
    };

    let isNewAlert = false;

    if (existingIndex >= 0) {
      // Update existing alert
      const prev = activeAlerts[existingIndex];
      // If previously dismissed, but battery dropped even further (e.g. 14% -> 8%), revive it
      if (prev.status === 'dismissed' && battery < prev.batteryPercentage) {
        alertData.status = 'critical';
        isNewAlert = true;
      } else if (prev.status !== 'dismissed') {
        alertData.status = prev.status;
      }
      activeAlerts[existingIndex] = { ...prev, ...alertData };
    } else {
      activeAlerts.unshift(alertData);
      isNewAlert = true;
    }

    saveAlerts();
    notifyListeners();

    // Play chime sound for new or revived alert
    const soundKey = `${volId}-${Math.floor(battery / 5)}`;
    if (isNewAlert && !hasPlayedSoundFor.has(soundKey)) {
      hasPlayedSoundFor.add(soundKey);
      playCriticalBatteryChime();
    }

    return alertData;
  } else {
    // If battery recovered (e.g. charged to >= 15%), auto-resolve/remove alert
    const existingIndex = activeAlerts.findIndex((a) => a.volunteerId === volId);
    if (existingIndex >= 0) {
      activeAlerts.splice(existingIndex, 1);
      saveAlerts();
      notifyListeners();
    }
  }

  return null;
};

/**
 * Evaluate a list of volunteers against the 15% battery threshold
 */
export const evaluateVolunteersBatch = (volunteersList = []) => {
  if (!Array.isArray(volunteersList)) return [];
  const triggered = [];
  volunteersList.forEach((v) => {
    const res = evaluateVolunteerBattery(v);
    if (res) triggered.push(res);
  });
  return triggered;
};

/**
 * Dismiss a specific battery alert
 */
export const dismissBatteryAlert = (alertId) => {
  activeAlerts = activeAlerts.filter((a) => a.id !== alertId);
  saveAlerts();
  notifyListeners();
};

/**
 * Clear all battery alerts
 */
export const clearAllBatteryAlerts = () => {
  activeAlerts = [];
  saveAlerts();
  notifyListeners();
};

/**
 * Dispatch power bank or assistance to the volunteer
 */
export const dispatchPowerBankAssistance = (alertId, notes = 'Power bank unit dispatched via field runner') => {
  const alert = activeAlerts.find((a) => a.id === alertId);
  if (alert) {
    alert.status = 'powerbank_dispatched';
    alert.actionLog = alert.actionLog || [];
    alert.actionLog.push({
      action: 'powerbank_dispatched',
      notes,
      timestamp: new Date().toISOString()
    });
    saveAlerts();
    notifyListeners();
    return true;
  }
  return false;
};

/**
 * Log that campaign lead contacted the volunteer
 */
export const markVolunteerContacted = (alertId, notes = 'Contacted volunteer via phone') => {
  const alert = activeAlerts.find((a) => a.id === alertId);
  if (alert) {
    alert.status = 'contacted';
    alert.actionLog = alert.actionLog || [];
    alert.actionLog.push({
      action: 'contacted',
      notes,
      timestamp: new Date().toISOString()
    });
    saveAlerts();
    notifyListeners();
    return true;
  }
  return false;
};

/**
 * Simulate / Trigger a volunteer battery drop below 15% (for testing & verification)
 */
export const simulateBatteryDrop = (
  volunteerId = 'vol-104',
  name = 'Vikram Singh (Booth Lead)',
  batteryPercentage = 11,
  booth = 'Booth #112 (Assi Ghat Primary School)'
) => {
  const mockVol = {
    id: volunteerId,
    volunteerId,
    name,
    phone: '+91 98123 45678',
    batteryPercentage,
    batteryLevel: batteryPercentage,
    isCharging: false,
    assignedBooth: booth,
    wardName: 'Assi Ghat Ward 18',
    lat: 25.2985,
    lng: 82.9982,
    status: 'Active Canvassing'
  };

  return evaluateVolunteerBattery(mockVol);
};

/**
 * Start real-time telemetry battery polling service
 */
let pollingInterval = null;

export const startBatteryTelemetryMonitoring = (intervalMs = 8000) => {
  if (pollingInterval) return;

  const poll = async () => {
    try {
      // 1. Check server-side telemetry
      const res = await fetch('/api/gps/volunteers');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          evaluateVolunteersBatch(data.data);
          return;
        }
      }
    } catch (e) {
      // Fallback
    }

    try {
      const res2 = await fetch('/api/telemetry/update');
      if (res2.ok) {
        const data2 = await res2.json();
        if (data2.data && Array.isArray(data2.data)) {
          evaluateVolunteersBatch(data2.data);
        }
      }
    } catch (e) {
      // Fallback
    }
  };

  // Run initial check
  poll();
  pollingInterval = setInterval(poll, intervalMs);
};

export const stopBatteryTelemetryMonitoring = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
};
