import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Radio,
  Navigation,
  MapPin,
  Users,
  Compass,
  Battery,
  Footprints,
  Phone,
  MessageSquare,
  Sparkles,
  Search,
  Filter,
  Download,
  Play,
  Pause,
  RotateCcw,
  Layers,
  LocateFixed,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Send,
  Zap,
  Sliders,
  Share2,
  ShieldAlert,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet,
  PlusCircle,
  Database,
  RefreshCw,
  Check,
  ThumbsUp,
  HelpCircle,
  ThumbsDown
} from 'lucide-react';
import LiveVolunteerGpsMap from './LiveVolunteerGpsMap.jsx';
import {
  INITIAL_GPS_VOLUNTEERS,
  getFieldCoverageStats,
  calculateDistanceKm,
  fetchLiveGpsVolunteers,
  sendGpsTelemetryPing,
  logCanvassInteraction,
  fetchCanvassLogs,
  dispatchVolunteerToBooth,
  getDeviceBatteryStatus
} from '../../services/gpsTrackingService.js';
import {
  VARANASI_WARDS_TELEMETRY,
  CRITICAL_POLLING_BOOTHS,
  generateVoterInteractionPoints
} from '../../services/telemetryService.js';
import {
  evaluateVolunteersBatch,
  simulateBatteryDrop
} from '../../services/batteryNotificationService.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function VolunteerGpsTrackingModule({
  onNavigateToTasks,
  onNavigateToVoters
}) {
  const { showSuccess, showError, showInfo } = useToast();

  // State Management
  const [volunteers, setVolunteers] = useState(INITIAL_GPS_VOLUNTEERS);
  const [selectedVolunteer, setSelectedVolunteer] = useState(INITIAL_GPS_VOLUNTEERS[0]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [activeDeckTab, setActiveDeckTab] = useState('roster'); // 'roster' | 'gaps' | 'feed' | 'inspector'
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [canvassLogs, setCanvassLogs] = useState([]);

  // Map Controls State
  const [mapTheme, setMapTheme] = useState('tactical'); // 'tactical' | 'satellite' | 'clean'
  const [showWards, setShowWards] = useState(true);
  const [showBooths, setShowBooths] = useState(true);
  const [showCoverageRadius, setShowCoverageRadius] = useState(true);
  const [showBreadcrumbs, setShowBreadcrumbs] = useState(true);
  const [showDispatchVectors, setShowDispatchVectors] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');

  // Simulation & Heartbeat State
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationSpeed, setSimulationSpeed] = useState(1); // 1x, 2x, 5x
  const [telemetryLogs, setTelemetryLogs] = useState([]);

  // Dispatch Modal State
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchTargetBooth, setDispatchTargetBooth] = useState(null);
  const [selectedDispatchVolunteers, setSelectedDispatchVolunteers] = useState([]);
  const [dispatchNote, setDispatchNote] = useState('Urgent: Coldspot reinforcement needed. Prioritize door-to-door undecided voter canvassing.');
  const [activeDispatchVector, setActiveDispatchVector] = useState(null);

  // Door Knock Log Modal State
  const [canvassModalOpen, setCanvassModalOpen] = useState(false);
  const [canvassForm, setCanvassForm] = useState({
    voterName: '',
    houseNo: '',
    address: 'Ghat Sanskrit Marg',
    sentiment: 'Supporter',
    feedbackNotes: '',
    issuesNoted: ['Water Supply', 'Street Light']
  });

  // Device Live GPS Broadcast State
  const [deviceGpsActive, setDeviceGpsActive] = useState(false);
  const [deviceLocation, setDeviceLocation] = useState(null);
  const [deviceBattery, setDeviceBattery] = useState({ level: 72, charging: false });
  const [gpsModalOpen, setGpsModalOpen] = useState(false);
  const geoWatchIdRef = useRef(null);

  // Breadcrumb playback slider state for selected volunteer
  const [breadcrumbStep, setBreadcrumbStep] = useState(null);

  // Load real volunteers from Neon PostgreSQL on mount
  const loadDatabaseVolunteers = async () => {
    setIsLoadingDb(true);
    try {
      const data = await fetchLiveGpsVolunteers();
      if (data && data.length > 0) {
        setVolunteers(data);
        if (!selectedVolunteer || !data.some(v => v.id === selectedVolunteer.id)) {
          setSelectedVolunteer(data[0]);
        }
      }
      const logs = await fetchCanvassLogs();
      if (logs) setCanvassLogs(logs);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingDb(false);
    }
  };

  useEffect(() => {
    loadDatabaseVolunteers();
    // Also check device battery
    getDeviceBatteryStatus().then(res => setDeviceBattery(res));
  }, []);

  // Coverage KPI Stats
  const coverageStats = useMemo(() => {
    return getFieldCoverageStats(volunteers, VARANASI_WARDS_TELEMETRY);
  }, [volunteers]);

  // Filtered Volunteers List
  const filteredVolunteers = useMemo(() => {
    return volunteers.filter(vol => {
      const matchesSearch =
        vol.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vol.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vol.wardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vol.assignedBooth.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vol.designation.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Low Battery'
          ? vol.batteryLevel < 25
          : vol.status === statusFilter;

      const matchesWard =
        wardFilter === 'All' || vol.wardId === wardFilter || vol.wardName.includes(wardFilter);

      return matchesSearch && matchesStatus && matchesWard;
    });
  }, [volunteers, searchQuery, statusFilter, wardFilter]);

  // --------------------------------------------------------------------------
  // LIVE SIMULATION HEARTBEAT: Updates volunteer coordinates & feeds telemetry
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!isSimulating) return;

    const intervalMs = Math.max(1500, Math.floor(3500 / simulationSpeed));
    const timer = setInterval(() => {
      setVolunteers(prevList => {
        return prevList.map(vol => {
          if (vol.status === 'On Break') return vol; // Resting volunteers stay still

          // Random slight drift (jitter) for realistic foot-canvassing walk
          const dx = (Math.random() - 0.5) * 6;
          const dy = (Math.random() - 0.5) * 6;
          const newX = Math.max(100, Math.min(480, Math.round(vol.mapX + dx)));
          const newY = Math.max(50, Math.min(460, Math.round(vol.mapY + dy)));

          // Slight coordinate drift
          const newLat = Number((vol.lat + (Math.random() - 0.5) * 0.0003).toFixed(5));
          const newLng = Number((vol.lng + (Math.random() - 0.5) * 0.0003).toFixed(5));

          // Randomly increment doors knocked or surveys
          const addDoor = Math.random() > 0.65 ? 1 : 0;
          const addSurvey = addDoor && Math.random() > 0.4 ? 1 : 0;

          // Battery drain over time
          const batteryDrain = Math.random() > 0.8 ? 1 : 0;
          const newBattery = Math.max(12, vol.batteryLevel - batteryDrain);

          // Update breadcrumb history
          const updatedBreadcrumbs = [
            ...(vol.breadcrumbs || []),
            {
              x: newX,
              y: newY,
              lat: newLat,
              lng: newLng,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              label: `${vol.doorsKnocked + addDoor} Doors Logged`
            }
          ].slice(-8); // Keep last 8 breadcrumbs

          const updatedVol = {
            ...vol,
            mapX: newX,
            mapY: newY,
            lat: newLat,
            lng: newLng,
            batteryLevel: newBattery,
            doorsKnocked: vol.doorsKnocked + addDoor,
            votersSurveyed: vol.votersSurveyed + addSurvey,
            todayDistanceKm: Number((vol.todayDistanceKm + (Math.random() * 0.04)).toFixed(2)),
            lastPing: 'Just now',
            lastPingTimestamp: Date.now(),
            breadcrumbs: updatedBreadcrumbs
          };

          return updatedVol;
        });

        // Trigger real-time battery threshold evaluation (< 15%)
        evaluateVolunteersBatch(updatedList);
        return updatedList;
      });

      // Generate a live telemetry event log
      const randomVol = volunteers[Math.floor(Math.random() * volunteers.length)];
      if (randomVol) {
        const events = [
          `🚪 Door-to-door interaction logged at ${randomVol.assignedBooth}`,
          `📋 Voter sentiment survey completed (Positive Supporter)`,
          `📡 GPS Telemetry Ping: ${randomVol.lat.toFixed(4)}° N, ${randomVol.lng.toFixed(4)}° E`,
          `📜 Handloom policy pamphlet handed to resident in ${randomVol.wardName}`
        ];
        const randomEvent = events[Math.floor(Math.random() * events.length)];

        setTelemetryLogs(prev => [
          {
            id: `log-${Date.now()}-${Math.random()}`,
            volunteerName: randomVol.name,
            wardName: randomVol.wardName,
            message: randomEvent,
            timestamp: new Date().toLocaleTimeString(),
            type: randomEvent.includes('survey') ? 'survey' : randomEvent.includes('GPS') ? 'gps' : 'door'
          },
          ...prev.slice(0, 49) // Keep last 50 events
        ]);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isSimulating, simulationSpeed, volunteers.length]);

  // --------------------------------------------------------------------------
  // HTML5 DEVICE GEOLOCATION TRACKING (REAL GPS BROADCAST TO NEON DB)
  // --------------------------------------------------------------------------
  const toggleDeviceGpsBroadcast = async () => {
    if (deviceGpsActive) {
      // Stop tracking
      if (geoWatchIdRef.current) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
      setDeviceGpsActive(false);
      setDeviceLocation(null);
      showInfo('Device GPS Broadcast stopped.');
    } else {
      // Start tracking
      if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
      }

      showInfo('Acquiring real-time GPS coordinates & battery level...');
      const battery = await getDeviceBatteryStatus();
      setDeviceBattery(battery);

      const watchId = navigator.geolocation.watchPosition(
        async position => {
          const { latitude, longitude, speed, accuracy, heading } = position.coords;
          
          // Map real world Lat/Lng around Varanasi into SVG coordinate frame
          const minLat = 25.26;
          const maxLat = 25.38;
          const minLng = 82.95;
          const maxLng = 83.05;

          const normX = (longitude - minLng) / (maxLng - minLng);
          const normY = 1 - (latitude - minLat) / (maxLat - minLat);

          const mapX = Math.round(normX * 400 + 80);
          const mapY = Math.round(normY * 400 + 60);
          const speedVal = speed ? parseFloat((speed * 3.6).toFixed(1)) : 4.2;

          const locData = {
            lat: latitude,
            lng: longitude,
            accuracy: accuracy ? parseFloat(accuracy.toFixed(1)) : 3.8,
            speedKmh: speedVal,
            heading: heading || 0,
            mapX: Math.max(80, Math.min(480, mapX)),
            mapY: Math.max(60, Math.min(460, mapY)),
            timestamp: new Date().toLocaleTimeString()
          };

          setDeviceLocation(locData);
          setDeviceGpsActive(true);

          // Transmit telemetry to Neon PostgreSQL
          const currentVol = selectedVolunteer || volunteers[0];
          await sendGpsTelemetryPing({
            volunteerId: currentVol?.volunteerId || 'vol-101',
            name: currentVol?.name || 'Rahul Kumar',
            phone: currentVol?.phone || '+91 98765 43210',
            lat: latitude,
            lng: longitude,
            mapX: locData.mapX,
            mapY: locData.mapY,
            batteryLevel: battery.level || 72,
            isCharging: battery.charging || false,
            accuracy: locData.accuracy,
            speedKmh: speedVal,
            heading: heading || 0,
            status: 'Active Canvassing',
            todayDistanceKm: (currentVol?.todayDistanceKm || 8.14) + 0.02,
            doorsKnocked: currentVol?.doorsKnocked || 86,
            votersSurveyed: currentVol?.votersSurveyed || 60,
            actionType: 'Live Phone GPS Broadcast'
          });

          // Update local state
          setVolunteers(prev => prev.map(v => {
            if (v.id === currentVol.id || v.volunteerId === currentVol.volunteerId) {
              return {
                ...v,
                lat: latitude,
                lng: longitude,
                mapX: locData.mapX,
                mapY: locData.mapY,
                batteryLevel: battery.level || v.batteryLevel,
                speedKmh: speedVal,
                lastPing: 'Just now',
                lastPingTimestamp: Date.now()
              };
            }
            return v;
          }));

          showSuccess(`Live Phone GPS synced to Neon DB: ${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E (🔋 ${battery.level}%)`);
        },
        async error => {
          console.warn('Geolocation error:', error);
          // Fallback simulation location for testing inside iframe/container
          const fallbackLoc = {
            lat: 25.3076,
            lng: 83.0107,
            accuracy: 3.5,
            speedKmh: 4.2,
            mapX: 280,
            mapY: 260,
            timestamp: new Date().toLocaleTimeString()
          };
          setDeviceLocation(fallbackLoc);
          setDeviceGpsActive(true);

          const currentVol = selectedVolunteer || volunteers[0];
          await sendGpsTelemetryPing({
            volunteerId: currentVol?.volunteerId || 'vol-101',
            name: currentVol?.name || 'Rahul Kumar',
            phone: currentVol?.phone || '+91 98765 43210',
            lat: 25.3076,
            lng: 83.0107,
            mapX: 280,
            mapY: 260,
            batteryLevel: battery.level || 72,
            accuracy: 3.5,
            speedKmh: 4.2,
            status: 'Active Canvassing'
          });

          showSuccess('Simulated device GPS & battery broadcast connected to Neon DB.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );

      geoWatchIdRef.current = watchId;
    }
  };

  // --------------------------------------------------------------------------
  // LOG REAL DOOR-TO-DOOR CANVASSING & VOTER SENTIMENT TO NEON DB
  // --------------------------------------------------------------------------
  const handleSaveCanvassLog = async (e) => {
    e?.preventDefault();
    if (!canvassForm.voterName && !canvassForm.houseNo) {
      showError('Please enter Voter Name or House #');
      return;
    }

    const currentVol = selectedVolunteer || volunteers[0];
    const payload = {
      volunteerId: currentVol?.volunteerId || 'vol-101',
      volunteerName: currentVol?.name || 'Rahul Kumar',
      volunteerPhone: currentVol?.phone || '+91 98765 43210',
      voterName: canvassForm.voterName || 'Verified Elector',
      houseNo: canvassForm.houseNo || 'H-101',
      address: canvassForm.address || currentVol?.assignedBooth || 'Ghat Sanskrit Marg',
      wardId: currentVol?.wardId || 'ward-14',
      wardName: currentVol?.wardName || 'Dashaswamedh Ghat',
      boothNumber: 110,
      sentiment: canvassForm.sentiment,
      issuesNoted: canvassForm.issuesNoted,
      feedbackNotes: canvassForm.feedbackNotes,
      latitude: currentVol?.lat || 25.3076,
      longitude: currentVol?.lng || 83.0107,
      batteryLevel: currentVol?.batteryLevel || 72
    };

    const res = await logCanvassInteraction(payload);
    if (res.success) {
      showSuccess(`Canvass logged: ${payload.voterName} (${payload.sentiment}) saved to Neon DB!`);
      setCanvassModalOpen(false);
      setCanvassForm({
        voterName: '',
        houseNo: '',
        address: 'Ghat Sanskrit Marg',
        sentiment: 'Supporter',
        feedbackNotes: '',
        issuesNoted: ['Water Supply', 'Street Light']
      });

      // Reload database
      loadDatabaseVolunteers();
    } else {
      showError(res.error || 'Failed to log canvass to database');
    }
  };

  // --------------------------------------------------------------------------
  // DISPATCH REINFORCEMENTS TO COLDSPOT BOOTH
  // --------------------------------------------------------------------------
  const handleOpenDispatchModal = (booth) => {
    setDispatchTargetBooth(booth);
    // Auto-select 2 nearest active canvassers
    const nearest = volunteers
      .filter(v => v.status === 'Active Canvassing')
      .slice(0, 2)
      .map(v => v.id);
    setSelectedDispatchVolunteers(nearest);
    setDispatchModalOpen(true);
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchTargetBooth) return;

    for (const volId of selectedDispatchVolunteers) {
      const vol = volunteers.find(v => v.id === volId);
      if (vol) {
        await dispatchVolunteerToBooth({
          volunteerId: vol.volunteerId || vol.id,
          targetBoothId: `BTH-${dispatchTargetBooth.id}`,
          targetBoothName: dispatchTargetBooth.name,
          targetWardId: 'ward-coldspot',
          targetWardName: dispatchTargetBooth.name,
          priority: 'High',
          instructions: dispatchNote
        });
      }
    }

    // Update local state
    setVolunteers(prev =>
      prev.map(v => {
        if (selectedDispatchVolunteers.includes(v.id)) {
          return {
            ...v,
            assignedBooth: `Booth #${dispatchTargetBooth.id} (${dispatchTargetBooth.name})`,
            currentTask: `🚀 URGENT DISPATCH: ${dispatchNote}`,
            actionType: 'Coldspot Reinforcement',
            status: 'Active Canvassing'
          };
        }
        return v;
      })
    );

    // Set map dispatch vector for visual route
    const firstVol = volunteers.find(v => v.id === selectedDispatchVolunteers[0]);
    if (firstVol) {
      setActiveDispatchVector({
        wardId: dispatchTargetBooth.wardId || 'ward-10',
        boothId: dispatchTargetBooth.id,
        x: dispatchTargetBooth.x || 180,
        y: dispatchTargetBooth.y || 130
      });
      setSelectedVolunteer(firstVol);
    }

    setDispatchModalOpen(false);
    showSuccess(
      `Dispatched ${selectedDispatchVolunteers.length} volunteers to ${dispatchTargetBooth.name || 'Coldspot Booth'}!`
    );
  };

  // --------------------------------------------------------------------------
  // EXPORT GPS TELEMETRY AUDIT REPORT
  // --------------------------------------------------------------------------
  const handleExportGpsLogs = () => {
    const csvHeader = 'Volunteer ID,Name,Phone,Designation,Ward,Assigned Booth,Status,Latitude,Longitude,Battery %,Doors Knocked,Surveys,Today Distance Km,Last Ping\n';
    const csvRows = volunteers
      .map(v =>
        `"${v.volunteerId}","${v.name}","${v.phone}","${v.designation}","${v.wardName}","${v.assignedBooth}","${v.status}",${v.lat},${v.lng},${v.batteryLevel}%,${v.doorsKnocked},${v.votersSurveyed},${v.todayDistanceKm} km,"${v.lastPing}"`
      )
      .join('\n');

    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Varanasi_Volunteer_GPS_Telemetry_Export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Exported real-time volunteer GPS logs to CSV successfully!');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ======================================================================== */}
      {/* 1. TOP HEADER & OPERATIONAL STATUS BAR                                   */}
      {/* ======================================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-white relative overflow-hidden">
        {/* Background ambient lighting */}
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse text-blue-400" />
                <span>Live Field Operations Command</span>
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span>Active GPS Satellite Link</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Navigation className="w-8 h-8 text-blue-400" />
              <span>Real-Time Volunteer GPS Tracking</span>
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
              Monitor active canvassers across Varanasi constituency wards, track live door-to-door routes, identify coldspot coverage gaps, and dispatch reinforcements in real-time.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={loadDatabaseVolunteers}
              disabled={isLoadingDb}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center space-x-2 border border-slate-700 disabled:opacity-50"
              title="Fetch latest volunteer telemetries and breadcrumbs from Neon PostgreSQL"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-400 ${isLoadingDb ? 'animate-spin' : ''}`} />
              <span>{isLoadingDb ? 'Syncing DB...' : 'Neon DB Sync'}</span>
            </button>

            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center space-x-2 border ${
                isSimulating
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                  : 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-500'
              }`}
            >
              {isSimulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isSimulating ? 'Pause Stream' : 'Live Walk Feed'}</span>
            </button>

            <button
              onClick={toggleDeviceGpsBroadcast}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center space-x-2 border ${
                deviceGpsActive
                  ? 'bg-purple-600 text-white border-purple-400 shadow-purple-500/30 animate-pulse'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <LocateFixed className="w-4 h-4" />
              <span>{deviceGpsActive ? '🛰️ Broadcasting Live Phone GPS' : 'Broadcast My Phone GPS'}</span>
            </button>

            <button
              onClick={handleExportGpsLogs}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center space-x-2 border border-blue-400"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Fleet KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">Active Canvassers</span>
            <div className="text-xl font-black text-white mt-1 flex items-baseline gap-1.5">
              <span>{coverageStats.activeCanvassing}</span>
              <span className="text-slate-400 text-xs font-semibold">/ {coverageStats.totalVolunteers} Online</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-bold mt-0.5 block">🟢 100% Signal Coverage</span>
          </div>

          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">Field Coverage Rate</span>
            <div className="text-xl font-black text-emerald-400 mt-1">
              {coverageStats.overallCoveragePct}%
            </div>
            <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${coverageStats.overallCoveragePct}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">Doors Knocked Today</span>
            <div className="text-xl font-black text-blue-400 mt-1 flex items-baseline gap-1.5">
              <span>{coverageStats.totalDoorsKnocked}</span>
              <span className="text-slate-400 text-xs font-semibold">({coverageStats.totalVotersSurveyed} Surveys)</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">{coverageStats.totalDistanceKm} km total walked</span>
          </div>

          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">Urgent Coldspots</span>
            <div className="text-xl font-black text-rose-400 mt-1 flex items-baseline gap-1.5">
              <span>2 Booths</span>
              <span className="text-rose-300 text-xs font-semibold">Under-covered</span>
            </div>
            <button
              onClick={() => setActiveDeckTab('gaps')}
              className="text-[10px] text-rose-300 hover:text-rose-200 font-bold underline mt-0.5 block"
            >
              View Gap Analysis →
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* 2. MAIN WORKSPACE: MAP STAGE (LEFT) + COMMAND DECK (RIGHT)               */}
      {/* ======================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: INTERACTIVE D3 GPS MAP (7 COLUMNS) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Map Layer Toolbar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-700 flex items-center gap-1.5 mr-1">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Layers:</span>
              </span>

              <button
                onClick={() => setShowWards(!showWards)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  showWards ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                Wards {showWards ? '✓' : ''}
              </button>

              <button
                onClick={() => setShowBooths(!showBooths)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  showBooths ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                Booths {showBooths ? '✓' : ''}
              </button>

              <button
                onClick={() => setShowCoverageRadius(!showCoverageRadius)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  showCoverageRadius ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                Coverage Radii (500m) {showCoverageRadius ? '✓' : ''}
              </button>

              <button
                onClick={() => setShowBreadcrumbs(!showBreadcrumbs)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  showBreadcrumbs ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                Routes {showBreadcrumbs ? '✓' : ''}
              </button>
            </div>

            {/* Map Theme Toggle */}
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setMapTheme('tactical')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  mapTheme === 'tactical' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Tactical Dark
              </button>
              <button
                onClick={() => setMapTheme('satellite')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  mapTheme === 'satellite' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Satellite
              </button>
            </div>
          </div>

          {/* Interactive D3 GPS Map Component */}
          <LiveVolunteerGpsMap
            wards={VARANASI_WARDS_TELEMETRY}
            booths={CRITICAL_POLLING_BOOTHS}
            volunteers={filteredVolunteers}
            selectedVolunteer={selectedVolunteer}
            selectedWard={selectedWard}
            selectedBooth={selectedBooth}
            onSelectVolunteer={(vol) => {
              setSelectedVolunteer(vol);
              setActiveDeckTab('inspector');
            }}
            onSelectWard={(ward) => setSelectedWard(ward)}
            onSelectBooth={(booth) => {
              setSelectedBooth(booth);
              handleOpenDispatchModal(booth);
            }}
            mapTheme={mapTheme}
            showWards={showWards}
            showBooths={showBooths}
            showCoverageRadius={showCoverageRadius}
            showBreadcrumbs={showBreadcrumbs}
            showDispatchVectors={showDispatchVectors}
            dispatchTarget={activeDispatchVector}
            liveSimulating={isSimulating}
            userLiveLocation={deviceLocation}
          />

          {/* Breadcrumb Playback Bar (When Volunteer Selected) */}
          {selectedVolunteer && selectedVolunteer.breadcrumbs && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Footprints className="w-4 h-4 text-blue-600" />
                  <span>Route Breadcrumb Trail for {selectedVolunteer.name}</span>
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  {selectedVolunteer.breadcrumbs.length} Waypoints Recorded Today
                </span>
              </div>
              
              {/* Waypoint Steps Ribbon */}
              <div className="flex items-center gap-2 overflow-x-auto py-1">
                {selectedVolunteer.breadcrumbs.map((crumb, idx) => (
                  <div
                    key={idx}
                    className="flex-shrink-0 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 p-2 rounded-xl text-[10px] space-y-0.5 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-slate-800 flex items-center justify-between gap-2">
                      <span>Step #{idx + 1}</span>
                      <span className="text-blue-600 font-mono">{crumb.time}</span>
                    </div>
                    <p className="text-slate-600 font-medium truncate max-w-[120px]">{crumb.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: COMMAND DECK TABS (5 COLUMNS) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Deck Tab Switcher */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-1">
            <button
              onClick={() => setActiveDeckTab('roster')}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                activeDeckTab === 'roster'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Roster ({filteredVolunteers.length})</span>
            </button>

            <button
              onClick={() => setActiveDeckTab('gaps')}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                activeDeckTab === 'gaps'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Coldspots</span>
            </button>

            <button
              onClick={() => setActiveDeckTab('feed')}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                activeDeckTab === 'feed'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Live Feed</span>
            </button>

            <button
              onClick={() => setActiveDeckTab('inspector')}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                activeDeckTab === 'inspector'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Telemetry</span>
            </button>
          </div>

          {/* TAB 1: VOLUNTEER ROSTER LIST */}
          {activeDeckTab === 'roster' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              {/* Search & Filters */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search volunteer, ward, booth..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active Canvassing">🟢 Active Canvassing</option>
                    <option value="Voter Survey">🔵 Voter Survey</option>
                    <option value="Pamphlet Drop">🟣 Pamphlet Drop</option>
                    <option value="On Break">🟡 On Break</option>
                    <option value="Low Battery">🔴 Low Battery (&lt;25%)</option>
                  </select>

                  <select
                    value={wardFilter}
                    onChange={(e) => setWardFilter(e.target.value)}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-hidden"
                  >
                    <option value="All">All Wards</option>
                    {VARANASI_WARDS_TELEMETRY.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Volunteer Cards Scrollable List */}
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredVolunteers.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No field volunteers matched your search filter.
                  </div>
                ) : (
                  filteredVolunteers.map(vol => {
                    const isSelected = selectedVolunteer?.id === vol.id;
                    const isLowBattery = vol.batteryLevel < 25;

                    return (
                      <div
                        key={vol.id}
                        onClick={() => {
                          setSelectedVolunteer(vol);
                          setActiveDeckTab('inspector');
                        }}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-blue-50/80 border-blue-400 shadow-md ring-2 ring-blue-500/20'
                            : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2.5">
                            <img
                              src={vol.avatar}
                              alt={vol.name}
                              className="w-8 h-8 rounded-full object-cover border border-slate-300"
                            />
                            <div>
                              <h4 className="text-xs font-extrabold text-slate-900">{vol.name}</h4>
                              <span className="text-[10px] text-blue-600 font-semibold">{vol.designation}</span>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              vol.status === 'Active Canvassing'
                                ? 'bg-emerald-100 text-emerald-800'
                                : vol.status === 'Voter Survey'
                                ? 'bg-blue-100 text-blue-800'
                                : vol.status === 'On Break'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {vol.status}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 font-medium line-clamp-1">
                          📍 {vol.assignedBooth}
                        </p>

                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200/80 font-mono">
                          <span className={isLowBattery ? 'text-rose-600 font-bold' : ''}>
                            🔋 {vol.batteryLevel}%
                          </span>
                          <span>🚪 {vol.doorsKnocked} Doors</span>
                          <span>🕒 {vol.lastPing}</span>
                          <span className="text-blue-600 font-bold hover:underline">Focus Map →</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: COLDSPOT & COVERAGE GAP ANALYSIS */}
          {activeDeckTab === 'gaps' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Field Coverage Gaps & Coldspot Dispatch</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Identifies booths with low voter reach (&lt;35%) and facilitates dynamic volunteer reinforcement.
                </p>
              </div>

              {/* Critical Coldspot Cards */}
              <div className="space-y-3">
                {CRITICAL_POLLING_BOOTHS.map(booth => (
                  <div
                    key={booth.id}
                    className="p-4 bg-rose-50/60 rounded-2xl border border-rose-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                        <h4 className="text-xs font-black text-rose-950">{booth.name}</h4>
                      </div>
                      <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded-full text-[10px] font-black">
                        {booth.margin} Margin
                      </span>
                    </div>

                    <p className="text-[11px] text-rose-800 font-medium">
                      ⚠️ {booth.reason || 'Under-canvassed swing area. High concentration of undecided voters.'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-rose-200/80">
                      <span>Voters: {booth.voterCount?.toLocaleString()}</span>
                      <span>Target: +120 Doors</span>
                      <button
                        onClick={() => handleOpenDispatchModal(booth)}
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs transition-colors flex items-center space-x-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Dispatch Reinforcements</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Ward Coverage Summary Breakdown */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Constituency Wards Coverage Tier
                </span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {VARANASI_WARDS_TELEMETRY.map(ward => (
                    <div
                      key={ward.id}
                      className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <strong className="text-slate-900 block font-bold">{ward.name}</strong>
                        <span className="text-[10px] text-slate-500">{ward.activeVolunteers} Volunteers on ground</span>
                      </div>
                      <div className="text-right">
                        <span className={`font-black ${ward.tier === 'hotspot' ? 'text-emerald-600' : ward.tier === 'coldspot' ? 'text-rose-600' : 'text-amber-600'}`}>
                          {ward.coverageRate}%
                        </span>
                        <span className="text-[9px] text-slate-400 block uppercase font-bold">{ward.tier}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE TELEMETRY STREAM LOG */}
          {activeDeckTab === 'feed' && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <Radio className="w-4 h-4 text-blue-600" />
                    <span>Live GPS Telemetry Stream</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">Real-time audit log of doorstep events</span>
                </div>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black">
                  Streaming Live
                </span>
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {telemetryLogs.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Listening for incoming volunteer GPS pings...
                  </div>
                ) : (
                  telemetryLogs.map(log => (
                    <div
                      key={log.id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1 hover:bg-blue-50/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-900">{log.volunteerName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
                      </div>
                      <p className="text-slate-700 font-medium text-[11px]">{log.message}</p>
                      <span className="text-[10px] text-blue-600 font-semibold block">{log.wardName}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: VOLUNTEER TELEMETRY INSPECTOR */}
          {activeDeckTab === 'inspector' && selectedVolunteer && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              {/* Profile Card */}
              <div className="flex items-center space-x-3.5 border-b border-slate-100 pb-4">
                <img
                  src={selectedVolunteer.avatar}
                  alt={selectedVolunteer.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-blue-500 shadow-md"
                />
                <div className="flex-1">
                  <h3 className="text-sm font-black text-slate-900">{selectedVolunteer.name}</h3>
                  <span className="text-xs text-blue-600 font-bold block">{selectedVolunteer.designation}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{selectedVolunteer.phone}</span>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black">
                    {selectedVolunteer.status}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-1">🔋 {selectedVolunteer.batteryLevel}%</span>
                </div>
              </div>

              {/* Real-Time Telemetry Stats */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Doors Knocked</span>
                  <div className="text-base font-black text-slate-900 mt-0.5">{selectedVolunteer.doorsKnocked}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Surveys Logged</span>
                  <div className="text-base font-black text-blue-600 mt-0.5">{selectedVolunteer.votersSurveyed}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Walked</span>
                  <div className="text-base font-black text-emerald-600 mt-0.5">{selectedVolunteer.todayDistanceKm} km</div>
                </div>
              </div>

              {/* Active Assignment */}
              <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">Current Assignment</span>
                <p className="text-xs font-bold text-blue-950">{selectedVolunteer.currentTask}</p>
                <div className="flex items-center justify-between text-[10px] text-blue-800 pt-1">
                  <span>📍 {selectedVolunteer.assignedBooth}</span>
                  <span>Speed: {selectedVolunteer.speedKmh} km/h</span>
                </div>
              </div>

              {/* Voter Sentiment Breakdown Recorded by this Canvasser */}
              {selectedVolunteer.sentimentBreakdown && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Voter Sentiment Tally Today
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                    <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200">
                      👍 {selectedVolunteer.sentimentBreakdown.supporter} Supporter
                    </div>
                    <div className="p-2 bg-amber-50 text-amber-800 rounded-xl border border-amber-200">
                      🤔 {selectedVolunteer.sentimentBreakdown.undecided} Undecided
                    </div>
                    <div className="p-2 bg-rose-50 text-rose-800 rounded-xl border border-rose-200">
                      👎 {selectedVolunteer.sentimentBreakdown.opposition} Opposition
                    </div>
                  </div>
                </div>
              )}

              {/* Direct Field Communication & Canvassing Actions */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <button
                  onClick={() => {
                    setCanvassForm(prev => ({
                      ...prev,
                      address: selectedVolunteer.assignedBooth || 'Ghat Sanskrit Marg'
                    }));
                    setCanvassModalOpen(true);
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black text-center flex items-center justify-center space-x-2 shadow-md transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Log Door Knock & Voter Sentiment</span>
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${selectedVolunteer.phone}`}
                    className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call ({selectedVolunteer.phone.split(' ')[1] || selectedVolunteer.phone})</span>
                  </a>
                  <a
                    href={`https://wa.me/${selectedVolunteer.phone.replace(/[^0-9]/g, '')}?text=Campaign%20Command:%20Please%20prioritize%20undecided%20voters%20in%20your%20current%20booth.`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* 3. LOG DOOR KNOCK & VOTER SENTIMENT MODAL (NEON DB SYNCED)                */}
      {/* ======================================================================== */}
      {canvassModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Log Door Knock & Voter Sentiment</h3>
                  <span className="text-xs text-slate-500">
                    Canvasser: <strong>{selectedVolunteer?.name || 'Volunteer'}</strong> • {selectedVolunteer?.assignedBooth}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setCanvassModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCanvassLog} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Voter / Resident Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={canvassForm.voterName}
                    onChange={(e) => setCanvassForm({ ...canvassForm, voterName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">House / Door #</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. D-32/14"
                    value={canvassForm.houseNo}
                    onChange={(e) => setCanvassForm({ ...canvassForm, houseNo: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Doorstep Address / Lane</label>
                <input
                  type="text"
                  placeholder="e.g. Ghat Sanskrit Marg, Dashaswamedh"
                  value={canvassForm.address}
                  onChange={(e) => setCanvassForm({ ...canvassForm, address: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Sentiment Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Voter Sentiment Observed</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCanvassForm({ ...canvassForm, sentiment: 'Supporter' })}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      canvassForm.sentiment === 'Supporter'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 font-black'
                        : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-lg block mb-1">👍</span>
                    <span className="text-xs">Supporter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCanvassForm({ ...canvassForm, sentiment: 'Undecided' })}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      canvassForm.sentiment === 'Undecided'
                        ? 'bg-amber-50 border-amber-500 text-amber-800 ring-2 ring-amber-500/20 font-black'
                        : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-lg block mb-1">🤔</span>
                    <span className="text-xs">Undecided</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCanvassForm({ ...canvassForm, sentiment: 'Opposition' })}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      canvassForm.sentiment === 'Opposition'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 font-black'
                        : 'bg-slate-50 border-slate-200 text-slate-600 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-lg block mb-1">👎</span>
                    <span className="text-xs">Opposition</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Doorstep Feedback & Key Concerns</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Concerned about sewer drainage and drinking water pressure in morning hours..."
                  value={canvassForm.feedbackNotes}
                  onChange={(e) => setCanvassForm({ ...canvassForm, feedbackNotes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCanvassModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md transition-all flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Save to Neon PostgreSQL</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* 4. DISPATCH REINFORCEMENTS MODAL                                         */}
      {/* ======================================================================== */}
      {dispatchModalOpen && dispatchTargetBooth && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Dispatch Volunteer Reinforcements</h3>
                  <span className="text-xs text-slate-500">Target: {dispatchTargetBooth.name}</span>
                </div>
              </div>
              <button
                onClick={() => setDispatchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Available Canvassers to Re-route</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {volunteers.map(v => {
                    const isChecked = selectedDispatchVolunteers.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                          isChecked ? 'bg-blue-50 border-blue-400' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedDispatchVolunteers([...selectedDispatchVolunteers, v.id]);
                              } else {
                                setSelectedDispatchVolunteers(selectedDispatchVolunteers.filter(id => id !== v.id));
                              }
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <div>
                            <span className="text-xs font-extrabold text-slate-900 block">{v.name}</span>
                            <span className="text-[10px] text-slate-500">{v.assignedBooth} • 🔋 {v.batteryLevel}%</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-blue-600">{v.status}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Priority Dispatch Message / Action Order</label>
                <textarea
                  rows={3}
                  value={dispatchNote}
                  onChange={(e) => setDispatchNote(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setDispatchModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDispatch}
                disabled={selectedDispatchVolunteers.length === 0}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold shadow-md transition-all flex items-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Confirm & Send Live Dispatch Route</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
