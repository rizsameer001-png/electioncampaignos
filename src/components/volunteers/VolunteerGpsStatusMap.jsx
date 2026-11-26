// src/components/volunteers/VolunteerGpsStatusMap.jsx

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Navigation,
  MapPin,
  Radio,
  Battery,
  Wifi,
  Compass,
  Footprints,
  Clock,
  LocateFixed,
  RefreshCw,
  Eye,
  EyeOff,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Play,
  Pause,
  CheckCircle2
} from 'lucide-react';

import {
  getVolunteerGpsTrackingStatus,
  updateVolunteerGpsConsent,
  sendVolunteerLiveGpsPing
} from '../../services/volunteerDashboardService.js';
import { getDeviceBatteryStatus } from '../../services/gpsTrackingService.js';

export const VolunteerGpsStatusMap = ({
  volunteerName = 'Ground Volunteer',
  volunteerPhoto = null,
  boothName = 'Assigned Booth',
  wardName = 'Assigned Territory',
  constituency = 'Assembly Constituency',
  onLogActivityClick
}) => {
  const [trackingState, setTrackingState] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [batteryLevel, setBatteryLevel] = useState(null);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [movementStatus, setMovementStatus] = useState('Not Sharing');

  const [currentCoords, setCurrentCoords] = useState({
    lat: null,
    lng: null,
    x: 300,
    y: 240,
    address: `${wardName || 'Assigned Territory'}${boothName ? ` (${boothName})` : ''}`
  });

  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [selectedPin, setSelectedPin] = useState(null);
  const [mapTheme, setMapTheme] = useState('tactical');
  const [showTrail, setShowTrail] = useState(true);
  const [showHeatZones, setShowHeatZones] = useState(true);
  const [showBooths, setShowBooths] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [isPinging, setIsPinging] = useState(false);
  const [pingNotification, setPingNotification] = useState(null);

  const isLiveTracking = Boolean(trackingState?.consentGranted) && trackingState?.trackingState === 'active';
  const defaultTerritoryAddress = `${wardName || 'Assigned Territory'}${boothName ? ` (${boothName})` : ''}`;

  const applyServerTrackingState = (trk) => {
    if (!trk) return;
    const granted = Boolean(trk.consentGranted ?? trk.consentAccepted);
    setTrackingState(trk);
    setConsentChecked(granted);
    setMovementStatus(trk.statusLabel || 'Stopped');

    if (!granted) {
      setGpsAccuracy(null);
      setSpeedKmh(0);
      setCurrentCoords((prev) => ({
        ...prev,
        lat: null,
        lng: null,
        address: defaultTerritoryAddress
      }));
      setBreadcrumbs([]);
      return;
    }

    const acc = trk.gpsAccuracyMeters ?? trk.accuracy;
    if (acc !== null && acc !== undefined) {
      setGpsAccuracy(Number(acc));
    }
    if (trk.batteryLevel !== null && trk.batteryLevel !== undefined) {
      setBatteryLevel(Number(trk.batteryLevel));
    }
    if (trk.speedKmh !== null && trk.speedKmh !== undefined) {
      setSpeedKmh(Number(trk.speedKmh));
    }
    if (trk.latitude !== null && trk.latitude !== undefined && trk.longitude !== null && trk.longitude !== undefined) {
      setCurrentCoords((prev) => ({
        ...prev,
        lat: Number(trk.latitude),
        lng: Number(trk.longitude),
        address: `Lat ${Number(trk.latitude).toFixed(5)}°, Lng ${Number(trk.longitude).toFixed(5)}°`
      }));
    } else {
      setCurrentCoords((prev) => ({
        ...prev,
        lat: null,
        lng: null,
        address: defaultTerritoryAddress
      }));
    }
    if (Array.isArray(trk.breadcrumbs)) {
      const mapped = trk.breadcrumbs.map((b, idx) => ({
        id: b.id || `b-${idx + 1}`,
        time: b.recordedAt ? new Date(b.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        x: Math.max(90, Math.min(510, 140 + ((idx * 65) % 340))),
        y: Math.max(90, Math.min(410, 140 + ((idx * 45) % 240))),
        lat: b.latitude,
        lng: b.longitude,
        label: `GPS Waypoint #${idx + 1}`,
        status: b.activityStatus || 'Verified Ping'
      }));
      setBreadcrumbs(mapped);
    }
  };

  useEffect(() => {
    getVolunteerGpsTrackingStatus()
      .then((trk) => applyServerTrackingState(trk))
      .catch(() => {});
    getDeviceBatteryStatus()
      .then((b) => {
        if (b?.supported && typeof b.level === 'number') {
          setBatteryLevel(b.level);
        }
      })
      .catch(() => {});
  }, []);

  // Handle Real Device GPS Ping (strictly consent-gated, no fake coordinate fallback)
  const handlePingDeviceGps = () => {
    if (trackingState?.consentSchemaReady === false) {
      setPingNotification('Live GPS sharing is blocked until the database consent schema migration is applied.');
      return;
    }
    if (!Boolean(trackingState?.consentGranted) || !isLiveTracking) {
      setPingNotification('Enable consent-based Live GPS Sharing before sending live location pings.');
      return;
    }

    setIsPinging(true);
    setPingNotification('Acquiring real-time device GPS fix...');

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setIsPinging(false);
      setPingNotification('Geolocation is unavailable in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = +position.coords.latitude.toFixed(6);
        const lng = +position.coords.longitude.toFixed(6);
        const acc = position.coords.accuracy ? +position.coords.accuracy.toFixed(1) : null;
        const speedVal = position.coords.speed && position.coords.speed > 0 ? +(position.coords.speed * 3.6).toFixed(1) : 0;

        try {
          const bat = await getDeviceBatteryStatus();
          const updated = await sendVolunteerLiveGpsPing({
            latitude: lat,
            longitude: lng,
            accuracy: acc,
            speedKmh: speedVal,
            batteryLevel: bat?.supported ? bat.level : batteryLevel,
            activityStatus: 'Active Canvassing',
            capturedAt: new Date(position.timestamp || Date.now()).toISOString()
          });
          applyServerTrackingState(updated);
          setPingNotification(acc !== null ? `Live GPS synced (±${acc}m precision)` : 'Live GPS position synced');
        } catch (err) {
          setPingNotification(err?.message || 'Unable to sync live GPS ping.');
        } finally {
          setIsPinging(false);
          setTimeout(() => setPingNotification(null), 4000);
        }
      },
      (err) => {
        setIsPinging(false);
        setPingNotification(
          err?.code === 1
            ? 'GPS permission denied. Allow location access in browser settings.'
            : (err?.message || 'Device GPS signal unavailable.')
        );
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 0 }
    );
  };

  const handleWithdrawConsent = async () => {
    try {
      const updated = await updateVolunteerGpsConsent('stop', false);
      applyServerTrackingState(updated);
      setPingNotification('Location-sharing consent withdrawn and live coordinates cleared.');
    } catch (err) {
      setPingNotification(err?.message || 'Could not withdraw GPS consent.');
    }
  };

  const handleToggleTracking = async () => {
    try {
      if (trackingState?.consentSchemaReady === false) {
        setPingNotification('Live GPS sharing is pending database consent schema migration.');
        return;
      }
      if (isLiveTracking) {
        const updated = await updateVolunteerGpsConsent('pause', consentChecked);
        applyServerTrackingState(updated);
      } else if (trackingState?.trackingState === 'paused') {
        const updated = await updateVolunteerGpsConsent('resume', true);
        applyServerTrackingState(updated);
      } else {
        if (!consentChecked) {
          setPingNotification('Accept GPS consent on the Field Activity tab to start live sharing.');
          if (typeof onLogActivityClick === 'function') onLogActivityClick();
          return;
        }
        const updated = await updateVolunteerGpsConsent('start', true);
        applyServerTrackingState(updated);
      }
    } catch (err) {
      setPingNotification(err?.message || 'Could not update GPS sharing state.');
    }
  };

  // Background map theme styles
  const themeStyles = {
    tactical: {
      bg: '#0f172a',
      grid: '#1e293b',
      boundary: '#3b82f6',
      boundaryFill: 'rgba(59, 130, 246, 0.08)',
      streets: '#334155',
      trail: '#60a5fa',
      text: '#94a3b8'
    },
    street: {
      bg: '#f8fafc',
      grid: '#e2e8f0',
      boundary: '#2563eb',
      boundaryFill: 'rgba(37, 99, 235, 0.06)',
      streets: '#cbd5e1',
      trail: '#2563eb',
      text: '#475569'
    },
    satellite: {
      bg: '#052e16',
      grid: '#064e3b',
      boundary: '#10b981',
      boundaryFill: 'rgba(16, 185, 129, 0.12)',
      streets: '#047857',
      trail: '#34d399',
      text: '#6ee7b7'
    }
  };

  const currentTheme = themeStyles[mapTheme];
  const lastSeenLabel = trackingState?.lastPingAt
    ? new Date(trackingState.lastPingAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Not shared';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-0">
      
      {/* 1. TOP LIVE GPS STATUS BAR */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white border-b border-slate-700/60">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          
          {/* Volunteer Identity & Live Status */}
          <div className="flex items-start sm:items-center space-x-3.5">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border-2 border-blue-400/40 flex items-center justify-center p-0.5 shadow-inner">
                <img
                  src={volunteerPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(volunteerName)}`}
                  alt={volunteerName}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 flex items-center justify-center ${
                trackingState?.isStale ? 'bg-amber-500' : isLiveTracking ? 'bg-emerald-500' : 'bg-slate-500'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full bg-white ${isLiveTracking && !trackingState?.isStale ? 'animate-ping' : ''}`} />
              </span>
            </div>

            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-black text-white">{volunteerName}</h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  <Radio className={`w-3 h-3 mr-1 text-blue-400 ${isLiveTracking && !trackingState?.isStale ? 'animate-pulse' : ''}`} />
                  {trackingState?.isStale
                    ? 'STALE SIGNAL (>5M)'
                    : isLiveTracking
                    ? 'LIVE GPS BROADCAST'
                    : trackingState?.trackingState === 'paused'
                    ? 'GPS PAUSED'
                    : 'GPS STOPPED'}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                  trackingState?.isStale
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    : isLiveTracking
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-slate-700/60 text-slate-300 border border-slate-600'
                }`}>
                  {movementStatus}
                </span>
              </div>

              <div className="flex items-center space-x-2 text-xs text-slate-300 mt-1 flex-wrap">
                <span className="flex items-center space-x-1 font-semibold text-blue-200">
                  <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{currentCoords.address}</span>
                </span>
                <span className="text-slate-500 hidden sm:inline">•</span>
                <span className="text-slate-400 font-mono text-[11px] tabular-nums">
                  {currentCoords.lat !== null && currentCoords.lng !== null
                    ? `${Number(currentCoords.lat).toFixed(5)}°, ${Number(currentCoords.lng).toFixed(5)}°`
                    : constituency}
                </span>
              </div>
            </div>
          </div>

          {/* Real-Time Telemetry Metrics & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            
            {/* Last Seen Indicator */}
            <div className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center space-x-2 text-xs">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">Last Ping</span>
                <span className="font-extrabold text-slate-100 text-xs tabular-nums">
                  {lastSeenLabel}
                </span>
              </div>
            </div>

            {/* Precision */}
            <div className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center space-x-2 text-xs">
              <LocateFixed className="w-3.5 h-3.5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">GPS Accuracy</span>
                <span className="font-extrabold text-emerald-300 text-xs tabular-nums">
                  {gpsAccuracy !== null ? `±${gpsAccuracy}m` : 'No GPS fix'}
                </span>
              </div>
            </div>

            {/* Battery & Tracking State */}
            <div className="hidden sm:flex px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 items-center space-x-3 text-xs">
              <div className="flex items-center space-x-1" title="Battery">
                <Battery className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-bold text-slate-200 tabular-nums">
                  {batteryLevel !== null ? `${batteryLevel}%` : 'Batt N/A'}
                </span>
              </div>
              <div className="flex items-center space-x-1" title="Sharing Status">
                <Wifi className="w-3.5 h-3.5 text-blue-400" />
                <span className="font-bold text-slate-200">
                  {trackingState?.isStale ? 'Stale' : isLiveTracking ? 'Live' : trackingState?.trackingState === 'paused' ? 'Paused' : 'Stopped'}
                </span>
              </div>
            </div>

            {/* Quick Ping Location Action */}
            <button
              onClick={handlePingDeviceGps}
              disabled={isPinging}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50"
              title="Ping device GPS sensor now"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? 'animate-spin' : ''}`} />
              <span>{isPinging ? 'Pinging...' : 'Ping Location'}</span>
            </button>
          </div>
        </div>

        {/* Ping feedback notification */}
        {pingNotification && (
          <div className="mt-3 py-1.5 px-3 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs font-bold flex items-center space-x-2 animate-in fade-in">
            <Sparkles className="w-3.5 h-3.5 text-blue-300 shrink-0" />
            <span>{pingNotification}</span>
          </div>
        )}
      </div>

      {/* 2. MAP CONTROLS & STATUS BAR */}
      <div className="p-3 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        
        {/* Left: Map Layer & Theme Switchers */}
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          <span className="text-slate-500 font-bold hidden sm:inline">Theme:</span>
          <button
            onClick={() => setMapTheme('tactical')}
            className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] transition-colors cursor-pointer ${
              mapTheme === 'tactical'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
            }`}
          >
            Tactical
          </button>
          <button
            onClick={() => setMapTheme('street')}
            className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] transition-colors cursor-pointer ${
              mapTheme === 'street'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
            }`}
          >
            Street
          </button>
          <button
            onClick={() => setMapTheme('satellite')}
            className={`px-2.5 py-1 rounded-lg font-extrabold text-[11px] transition-colors cursor-pointer ${
              mapTheme === 'satellite'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
            }`}
          >
            Satellite
          </button>

          <div className="h-4 w-px bg-slate-300 mx-1" />

          {/* Toggle Trail */}
          <button
            onClick={() => setShowTrail(!showTrail)}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition-colors cursor-pointer ${
              showTrail ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-white text-slate-600 border border-slate-300'
            }`}
          >
            <Footprints className="w-3 h-3" />
            <span>Trail ({breadcrumbs.length})</span>
          </button>

          {/* Consent-Backed Live Tracking Toggle */}
          <button
            onClick={handleToggleTracking}
            disabled={trackingState?.consentSchemaReady === false}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition-colors cursor-pointer disabled:opacity-50 ${
              isLiveTracking ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-white text-slate-600 border border-slate-300'
            }`}
          >
            {isLiveTracking ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isLiveTracking ? 'Pause Sharing' : trackingState?.trackingState === 'paused' ? 'Resume Sharing' : 'Start Sharing'}</span>
          </button>

          {Boolean(trackingState?.consentGranted) && (
            <button
              onClick={handleWithdrawConsent}
              className="px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition-colors cursor-pointer bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              <span>Withdraw Consent</span>
            </button>
          )}
        </div>

        {/* Right: Zoom Tools */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-white border border-slate-300 rounded-lg p-0.5">
            <button
              onClick={() => setZoom((prev) => Math.max(0.8, +(prev - 0.2).toFixed(1)))}
              className="p-1 hover:bg-slate-100 text-slate-700 rounded cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold text-slate-600 px-1 tabular-nums">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((prev) => Math.min(1.8, +(prev + 0.2).toFixed(1)))}
              className="p-1 hover:bg-slate-100 text-slate-700 rounded cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE SVG VECTOR DASHBOARD MAP CANVAS */}
      <div className="relative w-full h-80 sm:h-96 overflow-hidden select-none" style={{ backgroundColor: currentTheme.bg }}>
        
        {/* SVG Viewport */}
        <svg
          viewBox="0 0 600 480"
          className="w-full h-full cursor-crosshair transition-transform duration-300"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          {/* Map Grid Pattern */}
          <defs>
            <pattern id="gps-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={currentTheme.grid} strokeWidth="0.75" />
            </pattern>
            {/* Radial Radar Gradient for Volunteer's Live Marker */}
            <radialGradient id="radar-pulse" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#60a5fa" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Grid Background */}
          <rect width="600" height="480" fill="url(#gps-grid)" />

          {/* Assigned Sector Polygon Boundary */}
          <polygon
            points="70,70 530,60 550,420 180,440 60,330"
            fill={currentTheme.boundaryFill}
            stroke={currentTheme.boundary}
            strokeWidth="1.8"
            strokeDasharray="5,4"
          />

          {/* Sector Boundary Label */}
          <text x="85" y="90" fill={currentTheme.boundary} fontSize="11" fontWeight="800" letterSpacing="0.5">
            {(wardName || 'ASSIGNED TERRITORY').toUpperCase()} • {(boothName || 'BOOTH').toUpperCase()} BOUNDARY PERIMETER
          </text>

          {/* Major Canvassing Corridors */}
          <g stroke={currentTheme.streets} strokeWidth="3.5" strokeLinecap="round" opacity="0.85">
            <line x1="80" y1="120" x2="520" y2="380" />
            <line x1="120" y1="280" x2="420" y2="100" />
            <line x1="180" y1="410" x2="480" y2="170" />
            <line x1="260" y1="90" x2="340" y2="440" />
          </g>

          {/* Fixed POI: Booth Polling Station */}
          {showBooths && (
            <g transform="translate(140, 130)" className="cursor-pointer" onClick={() => setSelectedPin({ title: `${boothName || 'Polling Center'}`, desc: `${wardName || 'Ward Area'} • Assigned Polling Station`, type: 'booth' })}>
              <circle cx="0" cy="0" r="14" fill="#2563eb" fillOpacity="0.25" stroke="#3b82f6" strokeWidth="2" />
              <rect x="-8" y="-8" width="16" height="16" rx="4" fill="#2563eb" />
              <text x="0" y="4" fill="#ffffff" fontSize="9" fontWeight="black" textAnchor="middle">★</text>
              <text x="18" y="4" fill={currentTheme.text} fontSize="10" fontWeight="bold">Polling Booth ({boothName || 'Assigned'})</text>
            </g>
          )}

          {/* Breadcrumb Walk Trail (Real GPS Checkpoints) */}
          {showTrail && breadcrumbs.length > 1 && (
            <g>
              <polyline
                points={breadcrumbs.map((b) => `${b.x},${b.y}`).join(' ')}
                fill="none"
                stroke={currentTheme.trail}
                strokeWidth="2.5"
                strokeDasharray="4,3"
                strokeLinecap="round"
              />

              {breadcrumbs.map((b, idx) => {
                const isLatest = idx === breadcrumbs.length - 1;
                if (isLatest) return null;
                return (
                  <g
                    key={b.id}
                    transform={`translate(${b.x}, ${b.y})`}
                    className="cursor-pointer group"
                    onClick={() => setSelectedPin({ ...b, title: b.label, desc: `${b.time || 'Recorded'} • ${b.status}` })}
                  >
                    <circle cx="0" cy="0" r="5" fill={currentTheme.trail} stroke="#ffffff" strokeWidth="1.5" />
                    {b.time && (
                      <text x="8" y="3" fill={currentTheme.text} fontSize="8.5" fontWeight="bold" opacity="0.9">
                        {b.time}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* CURRENT VOLUNTEER POSITION MARKER */}
          <g transform={`translate(${currentCoords.x}, ${currentCoords.y})`}>
            {isLiveTracking && !trackingState?.isStale && (
              <>
                <circle cx="0" cy="0" r="28" fill="url(#radar-pulse)" className="animate-ping" style={{ animationDuration: '2.5s' }} />
                <circle cx="0" cy="0" r="16" fill="#3b82f6" fillOpacity="0.25" stroke="#60a5fa" strokeWidth="1.5" />
              </>
            )}

            <circle cx="0" cy="0" r="8" fill={currentCoords.lat !== null ? '#2563eb' : '#64748b'} stroke="#ffffff" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="3" fill="#ffffff" />

            <g transform="translate(14, -12)">
              <rect x="0" y="0" width="142" height="26" rx="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.2" opacity="0.95" />
              <text x="8" y="12" fill="#60a5fa" fontSize="9" fontWeight="900">
                {volunteerName.toUpperCase()}
              </text>
              <text x="8" y="21" fill="#cbd5e1" fontSize="7.5" fontWeight="600">
                {movementStatus}{speedKmh > 0 ? ` • ${speedKmh} km/h` : ''}
              </text>
            </g>
          </g>
        </svg>

        {/* Floating Compass & Map Legend Overlay */}
        <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-xs text-white p-2.5 rounded-xl border border-slate-700/80 text-[11px] space-y-1.5 shadow-md">
          <div className="flex items-center space-x-1.5 font-bold text-slate-200">
            <Compass className="w-3.5 h-3.5 text-blue-400" />
            <span>North • {wardName || 'Active Sector'}</span>
          </div>
          <div className="text-[10px] text-slate-400 space-y-0.5 pt-1 border-t border-slate-700">
            <div className="flex items-center space-x-1.5">
              <span className={`w-2 h-2 rounded-full ${currentCoords.lat !== null ? 'bg-blue-500' : 'bg-slate-400'}`} />
              <span>{currentCoords.lat !== null ? 'Captured Device GPS' : 'Awaiting GPS Fix'}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Verified Checkpoints ({breadcrumbs.length})</span>
            </div>
          </div>
        </div>

        {/* Selected Pin Details Callout Modal (Overlay) */}
        {selectedPin && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 bg-slate-900/95 backdrop-blur-sm text-white p-3.5 rounded-2xl border border-blue-500/50 shadow-xl space-y-2 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider block">
                  Waypoint Inspection
                </span>
                <h4 className="text-xs font-black text-white">{selectedPin.title || selectedPin.label}</h4>
              </div>
              <button
                onClick={() => setSelectedPin(null)}
                className="text-slate-400 hover:text-white text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] text-slate-300 font-medium">{selectedPin.desc || selectedPin.status}</p>
            {selectedPin.lat != null && selectedPin.lng != null && (
              <div className="p-2 bg-blue-950/60 rounded-xl border border-blue-800 text-[11px] flex justify-between items-center text-blue-200 font-mono">
                <span>Coordinates:</span>
                <strong className="text-emerald-400">{Number(selectedPin.lat).toFixed(5)}, {Number(selectedPin.lng).toFixed(5)}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. RECENT GPS TELEMETRY CHECKPOINTS LOG */}
      <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Footprints className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              GPS Waypoint History ({breadcrumbs.length} Recorded Pings)
            </h4>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
            {movementStatus}
          </span>
        </div>

        {breadcrumbs.length === 0 ? (
          <p className="text-xs text-slate-500">
            No live GPS breadcrumbs recorded yet. Enable consent-based Live GPS Sharing or tap Ping Location to record a device checkpoint.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {breadcrumbs.slice(-3).reverse().map((b) => (
              <div
                key={b.id}
                onClick={() => setSelectedPin({ ...b, title: b.label, desc: `${b.time || 'Recorded'} • ${b.status}` })}
                className="p-3 bg-white rounded-xl border border-slate-200/80 hover:border-blue-300 hover:shadow-2xs transition-all cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 truncate">{b.label}</span>
                  <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded tabular-nums">
                    {b.time || 'Synced'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{b.status}</span>
                  {b.lat != null && b.lng != null && (
                    <span className="font-mono text-[10px] text-slate-600">{Number(b.lat).toFixed(4)}, {Number(b.lng).toFixed(4)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
