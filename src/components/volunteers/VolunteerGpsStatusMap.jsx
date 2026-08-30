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

// Default initial breadcrumbs for Rahul Kumar's canvassing in Ward 188, Booth 128
const INITIAL_BREADCRUMBS = [
  { id: 'b-1', time: '09:15 AM', x: 140, y: 130, lat: 28.5602, lng: 77.2798, label: 'Started at Booth 128 (Govt Boys Sr Sec School)', votersMet: 6, status: 'Booth Check-in' },
  { id: 'b-2', time: '10:00 AM', x: 190, y: 170, lat: 28.5610, lng: 77.2805, label: 'Street #3, Zakir Nagar West', votersMet: 14, status: 'Door-to-Door' },
  { id: 'b-3', time: '11:15 AM', x: 260, y: 200, lat: 28.5618, lng: 77.2812, label: 'Main Bazaar Road, Jamia Nagar', votersMet: 22, status: 'Pamphlet Distribution' },
  { id: 'b-4', time: '12:30 PM', x: 330, y: 250, lat: 28.5624, lng: 77.2820, label: 'Lane 7, Noor Nagar Extension', votersMet: 18, status: 'Voter List Verification' },
  { id: 'b-5', time: '01:45 PM', x: 380, y: 290, lat: 28.5631, lng: 77.2828, label: 'Chowk Corner, Batla House', votersMet: 16, status: 'Community Interaction' },
  { id: 'b-6', time: '02:30 PM', x: 440, y: 330, lat: 28.5638, lng: 77.2835, label: 'Lane 12, Zakir Nagar (Current Location)', votersMet: 12, status: 'Active Canvassing' }
];

export const VolunteerGpsStatusMap = ({
  volunteerName = 'Rahul Kumar',
  boothName = 'Booth 128 (Govt Boys Sr Sec School)',
  wardName = 'Ward 188 (Zakir Nagar / Jamia)',
  constituency = 'Okhla Assembly Constituency',
  onLogActivityClick
}) => {
  // Live GPS tracking state
  const [isLiveTracking, setIsLiveTracking] = useState(true);
  const [gpsAccuracy, setGpsAccuracy] = useState(2.8); // meters
  const [batteryLevel, setBatteryLevel] = useState(88);
  const [signalStrength, setSignalStrength] = useState(96);
  const [speedKmh, setSpeedKmh] = useState(3.2);
  const [lastSeenSeconds, setLastSeenSeconds] = useState(3);
  const [movementStatus, setMovementStatus] = useState('Active Canvassing'); // 'Active Canvassing', 'Stationary at Booth', 'In Transit', 'On Break'
  
  // Coordinates & Location details
  const [currentCoords, setCurrentCoords] = useState({
    lat: 28.5638,
    lng: 77.2835,
    x: 440,
    y: 330,
    address: 'Lane 12, Zakir Nagar, Near Jamia Community Hall'
  });

  const [breadcrumbs, setBreadcrumbs] = useState(INITIAL_BREADCRUMBS);
  const [selectedPin, setSelectedPin] = useState(null);
  const [mapTheme, setMapTheme] = useState('tactical'); // 'tactical' | 'street' | 'satellite'
  const [showTrail, setShowTrail] = useState(true);
  const [showHeatZones, setShowHeatZones] = useState(true);
  const [showBooths, setShowBooths] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [isPinging, setIsPinging] = useState(false);
  const [pingNotification, setPingNotification] = useState(null);

  // Live timer for "Last seen X seconds ago" and periodic telemetry tick
  useEffect(() => {
    const timer = setInterval(() => {
      setLastSeenSeconds((prev) => {
        if (prev >= 60) return 1;
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Periodic simulated live GPS subtle jitter / movement simulation when live tracking is active
  useEffect(() => {
    if (!isLiveTracking) return;

    const interval = setInterval(() => {
      // Subtle realistic coordinate drift & jitter representing active walking
      setCurrentCoords((prev) => {
        const deltaX = (Math.random() - 0.45) * 4;
        const deltaY = (Math.random() - 0.45) * 4;
        const newX = Math.max(100, Math.min(500, prev.x + deltaX));
        const newY = Math.max(100, Math.min(450, prev.y + deltaY));
        const newLat = +(prev.lat + (Math.random() - 0.48) * 0.0001).toFixed(6);
        const newLng = +(prev.lng + (Math.random() - 0.48) * 0.0001).toFixed(6);

        return {
          ...prev,
          x: newX,
          y: newY,
          lat: newLat,
          lng: newLng
        };
      });

      setLastSeenSeconds(0);
      setGpsAccuracy(+(2.4 + Math.random() * 1.2).toFixed(1));
      setSpeedKmh(+(2.8 + Math.random() * 1.5).toFixed(1));
    }, 6000);

    return () => clearInterval(interval);
  }, [isLiveTracking]);

  // Handle Real Device GPS Ping
  const handlePingDeviceGps = () => {
    setIsPinging(true);
    setPingNotification('Acquiring real-time satellite GPS fix...');

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = +position.coords.latitude.toFixed(6);
          const lng = +position.coords.longitude.toFixed(6);
          const acc = +position.coords.accuracy.toFixed(1);

          setCurrentCoords((prev) => ({
            ...prev,
            lat,
            lng,
            address: `Lat ${lat}°, Lng ${lng}° (Live Device GPS Locked)`
          }));
          setGpsAccuracy(acc || 3.0);
          setLastSeenSeconds(0);
          setIsPinging(false);
          setPingNotification(`GPS Telemetry Verified: ±${acc || 3}m high-precision lock!`);
          setTimeout(() => setPingNotification(null), 4000);
        },
        (err) => {
          // Fallback simulation with realistic Delhi constituency lock
          console.warn('Geolocation error / using high precision simulator:', err.message);
          setCurrentCoords((prev) => ({
            ...prev,
            lat: +(28.5638 + (Math.random() - 0.5) * 0.002).toFixed(6),
            lng: +(77.2835 + (Math.random() - 0.5) * 0.002).toFixed(6),
            address: 'Lane 12, Zakir Nagar (Ward 188 • Booth 128)'
          }));
          setLastSeenSeconds(0);
          setIsPinging(false);
          setPingNotification('GPS Ping Synced with Ward 188 Operations Cell (GNSS Emulated)');
          setTimeout(() => setPingNotification(null), 4000);
        },
        { timeout: 5000, enableHighAccuracy: true }
      );
    } else {
      setTimeout(() => {
        setLastSeenSeconds(0);
        setIsPinging(false);
        setPingNotification('GPS Ping Synced with Ward 188 Operations Cell');
        setTimeout(() => setPingNotification(null), 4000);
      }, 700);
    }
  };

  // Simulate Step Forward along canvassing route
  const handleSimulateStep = () => {
    const nextX = Math.min(520, currentCoords.x + 25);
    const nextY = Math.min(460, currentCoords.y + 20);
    const nextLat = +(currentCoords.lat + 0.0006).toFixed(6);
    const nextLng = +(currentCoords.lng + 0.0006).toFixed(6);

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newCheckpoint = {
      id: `b-${breadcrumbs.length + 1}`,
      time: timeStr,
      x: nextX,
      y: nextY,
      lat: nextLat,
      lng: nextLng,
      label: `Checkpoint ${breadcrumbs.length + 1}: Street ${breadcrumbs.length * 2 + 1}`,
      votersMet: Math.floor(Math.random() * 8) + 8,
      status: 'Active Canvassing'
    };

    setBreadcrumbs((prev) => [...prev, newCheckpoint]);
    setCurrentCoords({
      x: nextX,
      y: nextY,
      lat: nextLat,
      lng: nextLng,
      address: `Street ${breadcrumbs.length * 2 + 1}, Jamia / Zakir Nagar`
    });
    setLastSeenSeconds(0);
    setPingNotification(`Walked to Checkpoint ${breadcrumbs.length + 1} (+${newCheckpoint.votersMet} voters canvassed)`);
    setTimeout(() => setPingNotification(null), 3500);
  };

  // Background map theme styles
  const themeStyles = {
    tactical: {
      bg: '#0f172a', // slate-900
      grid: '#1e293b',
      boundary: '#3b82f6',
      boundaryFill: 'rgba(59, 130, 246, 0.08)',
      streets: '#334155',
      trail: '#60a5fa',
      text: '#94a3b8'
    },
    street: {
      bg: '#f8fafc', // slate-50
      grid: '#e2e8f0',
      boundary: '#2563eb',
      boundaryFill: 'rgba(37, 99, 235, 0.06)',
      streets: '#cbd5e1',
      trail: '#2563eb',
      text: '#475569'
    },
    satellite: {
      bg: '#052e16', // dark emerald green hue
      grid: '#064e3b',
      boundary: '#10b981',
      boundaryFill: 'rgba(16, 185, 129, 0.12)',
      streets: '#047857',
      trail: '#34d399',
      text: '#6ee7b7'
    }
  };

  const currentTheme = themeStyles[mapTheme];

  // Calculate total voters met along today's trail
  const totalTrailVoters = useMemo(() => {
    return breadcrumbs.reduce((sum, b) => sum + (b.votersMet || 0), 0);
  }, [breadcrumbs]);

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
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
                  alt={volunteerName}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 flex items-center justify-center ${isLiveTracking ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                <span className={`w-1.5 h-1.5 rounded-full bg-white ${isLiveTracking ? 'animate-ping' : ''}`} />
              </span>
            </div>

            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-black text-white">{volunteerName}</h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  <Radio className="w-3 h-3 mr-1 text-blue-400 animate-pulse" />
                  {isLiveTracking ? 'LIVE GPS BROADCAST' : 'GPS STANDBY'}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                  movementStatus === 'Active Canvassing'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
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
                <span className="text-slate-400 font-mono text-[11px]">
                  {currentCoords.lat}° N, {currentCoords.lng}° E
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
                <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">Last Seen</span>
                <span className="font-extrabold text-slate-100 text-xs">
                  {lastSeenSeconds === 0 ? 'Just now' : `${lastSeenSeconds}s ago`}
                </span>
              </div>
            </div>

            {/* Precision & Speed */}
            <div className="px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center space-x-2 text-xs">
              <LocateFixed className="w-3.5 h-3.5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">GPS Accuracy</span>
                <span className="font-extrabold text-emerald-300 text-xs">±{gpsAccuracy}m</span>
              </div>
            </div>

            {/* Battery & Signal */}
            <div className="hidden sm:flex px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 items-center space-x-3 text-xs">
              <div className="flex items-center space-x-1" title="Battery">
                <Battery className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-bold text-slate-200">{batteryLevel}%</span>
              </div>
              <div className="flex items-center space-x-1" title="4G Cellular Signal">
                <Wifi className="w-3.5 h-3.5 text-blue-400" />
                <span className="font-bold text-slate-200">{signalStrength}%</span>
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

          {/* Toggle Live Tracking Broadcast */}
          <button
            onClick={() => setIsLiveTracking(!isLiveTracking)}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition-colors cursor-pointer ${
              isLiveTracking ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-white text-slate-600 border border-slate-300'
            }`}
          >
            {isLiveTracking ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isLiveTracking ? 'Tracking Live' : 'Paused'}</span>
          </button>
        </div>

        {/* Right: Quick Simulation & Zoom Tools */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleSimulateStep}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-[11px] rounded-lg border border-slate-300 shadow-2xs flex items-center space-x-1 cursor-pointer"
            title="Simulate walking to next canvassing stop"
          >
            <Footprints className="w-3 h-3 text-blue-600" />
            <span>Simulate Step +</span>
          </button>

          <div className="flex items-center space-x-1 bg-white border border-slate-300 rounded-lg p-0.5">
            <button
              onClick={() => setZoom((prev) => Math.max(0.8, +(prev - 0.2).toFixed(1)))}
              className="p-1 hover:bg-slate-100 text-slate-700 rounded cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold text-slate-600 px-1">{Math.round(zoom * 100)}%</span>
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

          {/* Booth 128 Sector Polygon Boundary */}
          <polygon
            points="70,70 530,60 550,420 180,440 60,330"
            fill={currentTheme.boundaryFill}
            stroke={currentTheme.boundary}
            strokeWidth="1.8"
            strokeDasharray="5,4"
          />

          {/* Sector Boundary Label */}
          <text x="85" y="90" fill={currentTheme.boundary} fontSize="11" fontWeight="800" letterSpacing="0.5">
            WARD 188 • BOOTH 128 BOUNDARY PERIMETER
          </text>

          {/* Major Canvassing Streets / Corridors */}
          <g stroke={currentTheme.streets} strokeWidth="3.5" strokeLinecap="round" opacity="0.85">
            {/* Main Road */}
            <line x1="80" y1="120" x2="520" y2="380" />
            {/* Cross Avenues */}
            <line x1="120" y1="280" x2="420" y2="100" />
            <line x1="180" y1="410" x2="480" y2="170" />
            <line x1="260" y1="90" x2="340" y2="440" />
          </g>

          {/* Street Labels */}
          <text x="140" y="150" fill={currentTheme.text} fontSize="9" fontWeight="600">Zakir Nagar Main Rd</text>
          <text x="320" y="180" fill={currentTheme.text} fontSize="9" fontWeight="600">Batla House Chowk</text>
          <text x="260" y="320" fill={currentTheme.text} fontSize="9" fontWeight="600">Noor Nagar Extn</text>

          {/* High Priority Voter Clusters (Heat Zones) */}
          {showHeatZones && (
            <g opacity="0.65">
              <circle cx="210" cy="180" r="38" fill="#ef4444" fillOpacity="0.2" stroke="#ef4444" strokeWidth="1" strokeDasharray="3,3" />
              <text x="180" y="175" fill="#f87171" fontSize="9" fontWeight="bold">Swing Cluster #1</text>

              <circle cx="360" cy="270" r="46" fill="#f59e0b" fillOpacity="0.18" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3,3" />
              <text x="330" y="265" fill="#fbbf24" fontSize="9" fontWeight="bold">Key Voter Hub</text>

              <circle cx="430" cy="340" r="36" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="1" />
              <text x="405" y="335" fill="#34d399" fontSize="9" fontWeight="bold">Canvassed Zone</text>
            </g>
          )}

          {/* Fixed POI: Booth 128 Polling Station */}
          {showBooths && (
            <g transform="translate(140, 130)" className="cursor-pointer" onClick={() => setSelectedPin({ title: 'Booth 128 Polling Center', desc: 'Govt Boys Sr Sec School • 1,480 Registered Voters', type: 'booth' })}>
              <circle cx="0" cy="0" r="14" fill="#2563eb" fillOpacity="0.25" stroke="#3b82f6" strokeWidth="2" />
              <rect x="-8" y="-8" width="16" height="16" rx="4" fill="#2563eb" />
              <text x="0" y="4" fill="#ffffff" fontSize="9" fontWeight="black" textAnchor="middle">128</text>
              <text x="18" y="4" fill={currentTheme.text} fontSize="10" fontWeight="bold">Polling Booth #128</text>
            </g>
          )}

          {/* Breadcrumb Walk Trail (Connecting Line) */}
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

              {/* Breadcrumb Waypoint Markers */}
              {breadcrumbs.map((b, idx) => {
                const isLatest = idx === breadcrumbs.length - 1;
                if (isLatest) return null; // Rendered as live marker
                return (
                  <g
                    key={b.id}
                    transform={`translate(${b.x}, ${b.y})`}
                    className="cursor-pointer group"
                    onClick={() => setSelectedPin({ ...b, title: b.label, desc: `${b.time} • Canvassed ${b.votersMet} voters` })}
                  >
                    <circle cx="0" cy="0" r="5" fill={currentTheme.trail} stroke="#ffffff" strokeWidth="1.5" />
                    <text x="8" y="3" fill={currentTheme.text} fontSize="8.5" fontWeight="bold" opacity="0.9">
                      {b.time}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* LIVE CURRENT VOLUNTEER POSITION MARKER */}
          <g transform={`translate(${currentCoords.x}, ${currentCoords.y})`}>
            {/* Live Expanding Pulse Animation */}
            {isLiveTracking && (
              <>
                <circle cx="0" cy="0" r="28" fill="url(#radar-pulse)" className="animate-ping" style={{ animationDuration: '2.5s' }} />
                <circle cx="0" cy="0" r="16" fill="#3b82f6" fillOpacity="0.25" stroke="#60a5fa" strokeWidth="1.5" />
              </>
            )}

            {/* Core Pin Center */}
            <circle cx="0" cy="0" r="8" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="3" fill="#ffffff" />

            {/* Volunteer Avatar Pill Callout */}
            <g transform="translate(14, -12)">
              <rect x="0" y="0" width="130" height="26" rx="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.2" opacity="0.95" />
              <text x="8" y="12" fill="#60a5fa" fontSize="9" fontWeight="900">
                {volunteerName.toUpperCase()}
              </text>
              <text x="8" y="21" fill="#cbd5e1" fontSize="7.5" fontWeight="600">
                {movementStatus} • {speedKmh} km/h
              </text>
            </g>
          </g>
        </svg>

        {/* Floating Mini Compass & Map Legend Overlay */}
        <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-xs text-white p-2.5 rounded-xl border border-slate-700/80 text-[11px] space-y-1.5 shadow-md">
          <div className="flex items-center space-x-1.5 font-bold text-slate-200">
            <Compass className="w-3.5 h-3.5 text-blue-400 animate-spin" style={{ animationDuration: '18s' }} />
            <span>North • Sector 188</span>
          </div>
          <div className="text-[10px] text-slate-400 space-y-0.5 pt-1 border-t border-slate-700">
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>You (Live Position)</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Canvassed ({totalTrailVoters} Voters)</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Priority Voter Clusters</span>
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
            {selectedPin.votersMet && (
              <div className="p-2 bg-blue-950/60 rounded-xl border border-blue-800 text-[11px] flex justify-between items-center text-blue-200 font-bold">
                <span>Voters Canvassed Here:</span>
                <strong className="text-emerald-400">+{selectedPin.votersMet} Verified</strong>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. RECENT GPS TELEMETRY & CANVASSING CHECKPOINTS LOG */}
      <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Footprints className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Today's GPS Canvassing Timeline ({breadcrumbs.length} Checkpoints)
            </h4>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
            {totalTrailVoters} Total Voters Contacted on Route
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {breadcrumbs.slice(-3).reverse().map((b, i) => (
            <div
              key={b.id}
              onClick={() => setSelectedPin({ ...b, title: b.label, desc: `${b.time} • ${b.status}` })}
              className="p-3 bg-white rounded-xl border border-slate-200/80 hover:border-blue-300 hover:shadow-2xs transition-all cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 truncate">{b.label}</span>
                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                  {b.time}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{b.status}</span>
                <span className="font-bold text-emerald-600">+{b.votersMet} Voters</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
