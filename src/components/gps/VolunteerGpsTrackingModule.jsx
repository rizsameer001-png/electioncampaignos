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
  ThumbsDown,
  Loader2,
  ClipboardList
} from 'lucide-react';
import LiveVolunteerGpsMap from './LiveVolunteerGpsMap.jsx';
import DoorKnockCanvassModal from './DoorKnockCanvassModal.jsx';
import {
  getFieldCoverageStats,
  fetchLiveGpsVolunteers,
  sendGpsTelemetryPing,
  logCanvassInteraction,
  fetchCanvassLogs,
  dispatchVolunteerToBooth,
  getDeviceBatteryStatus
} from '../../services/gpsTrackingService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchRealtimeStreamUrl } from '../../services/campaignSurveysAlertsService.js';
import ElectoralGeographySelector from '../common/ElectoralGeographySelector.jsx';

export default function VolunteerGpsTrackingModule({
  onNavigateToTasks,
  onNavigateToVoters
}) {
  const { showSuccess, showError, showInfo } = useToast();

  // Authentication & Authorized Scope context
  const auth = useAuth() || {};
  const user = auth.user || {};
  const role = auth.role || user.role || 'volunteer';
  const designation = auth.designation || user.designation || 'Field Canvasser';
  const isSuper = role === 'super_admin' || role === 'admin';

  // Dynamic selector and election type states
  const [selectedGeo, setSelectedGeo] = useState({});
  const [electionType, setElectionType] = useState('Lok Sabha');

  // State Management
  const [volunteers, setVolunteers] = useState([]);
  const [policyError, setPolicyError] = useState(null);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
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

  const [telemetryLogs, setTelemetryLogs] = useState([]);

  // Dispatch Modal State
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchTargetBooth, setDispatchTargetBooth] = useState(null);
  const [selectedDispatchVolunteers, setSelectedDispatchVolunteers] = useState([]);
  const [dispatchNote, setDispatchNote] = useState('Reinforcement requested for booth voter outreach.');
  const [activeDispatchVector, setActiveDispatchVector] = useState(null);

  // Door Knock Log Modal State
  const [canvassModalOpen, setCanvassModalOpen] = useState(false);
  const [isSubmittingCanvass, setIsSubmittingCanvass] = useState(false);
  const [canvassForm, setCanvassForm] = useState({
    voterName: '',
    houseNo: '',
    address: '',
    sentiment: 'Supporter',
    feedbackNotes: '',
    issuesNoted: []
  });

  // Device Live GPS Broadcast State
  const [deviceGpsActive, setDeviceGpsActive] = useState(false);
  const [deviceLocation, setDeviceLocation] = useState(null);
  const [deviceBattery, setDeviceBattery] = useState({ level: null, charging: false, supported: false });
  const geoWatchIdRef = useRef(null);

  // Breadcrumb playback slider state for selected volunteer
  const [breadcrumbStep, setBreadcrumbStep] = useState(null);

  // Load real volunteers from Neon PostgreSQL with active filters
  const loadDatabaseVolunteers = async (filters = selectedGeo) => {
    setIsLoadingDb(true);
    try {
      const data = await fetchLiveGpsVolunteers({ ...filters, electionType });
      if (data) {
        setVolunteers(data);
        setPolicyError(null);
        setSelectedVolunteer(prev => {
          if (!prev) return data[0] || null;
          const found = data.find(v => (v.volunteerId === prev.volunteerId || v.id === prev.id));
          return found || data[0] || null;
        });
      }
      const logs = await fetchCanvassLogs();
      if (logs) setCanvassLogs(logs);
    } catch (e) {
      console.error(e);
      if (e.message && (e.message.includes('GPS_ACCESS_DENIED_BY_POLICY') || e.message.includes('Forbidden') || e.message.includes('Your current designation') || e.message.includes('privileges'))) {
        setPolicyError(e.message);
      }
    } finally {
      setIsLoadingDb(false);
    }
  };

  useEffect(() => {
    loadDatabaseVolunteers(selectedGeo);
    // Also check device battery
    getDeviceBatteryStatus().then(res => setDeviceBattery(res));

    // Live Server-Sent Events subscription using single-use ticket for telemetry streaming
    let eventSource = null;
    let isCancelled = false;
    (async () => {
      try {
        if (typeof EventSource === 'undefined') return;
        const streamUrl = await fetchRealtimeStreamUrl();
        if (isCancelled || !streamUrl) return;
        eventSource = new EventSource(streamUrl);
        eventSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed.event === 'TELEMETRY_UPDATED' || parsed.event === 'GPS_UPDATED') {
              const row = parsed.data || {};
              const targetVolId = row.volunteer_id || row.volunteerId;
              const stateStr = String(row.tracking_state || row.trackingState || '').toLowerCase().trim();
              const consentFlag = row.consent_granted ?? row.consentGranted;

              if (consentFlag === false || stateStr === 'stopped') {
                if (targetVolId) {
                  setVolunteers(prevList =>
                    prevList.filter(v => v.volunteerId !== targetVolId && v.id !== targetVolId)
                  );
                }
                return;
              }

              const latVal = row.latitude != null ? parseFloat(row.latitude) : null;
              const lngVal = row.longitude != null ? parseFloat(row.longitude) : null;
              const batVal = (row.battery_percentage ?? row.battery_level ?? row.batteryLevel) != null
                ? parseInt(row.battery_percentage ?? row.battery_level ?? row.batteryLevel, 10)
                : null;
              const accVal = (row.gps_accuracy_meters ?? row.gpsAccuracyMeters ?? row.accuracy) != null
                ? Number(row.gps_accuracy_meters ?? row.gpsAccuracyMeters ?? row.accuracy)
                : null;
              const recordedAt = row.captured_at || row.recorded_at || row.lastPingAt || new Date().toISOString();
              const isPaused = stateStr === 'paused';

              setVolunteers(prevList =>
                prevList.map(v => {
                  if (v.volunteerId === targetVolId || v.id === targetVolId) {
                    return {
                      ...v,
                      ...(latVal != null ? { lat: latVal } : {}),
                      ...(lngVal != null ? { lng: lngVal } : {}),
                      ...(batVal != null ? { batteryLevel: batVal } : {}),
                      ...(accVal != null ? { gpsAccuracyMeters: accVal } : {}),
                      speedKmh: (row.speed_kmh ?? row.speedKmh) != null ? parseFloat(row.speed_kmh ?? row.speedKmh) : v.speedKmh,
                      trackingState: stateStr || v.trackingState || 'active',
                      status: isPaused ? 'Paused' : (row.activity_status || row.status || v.status),
                      isLive: !isPaused,
                      isStale: false,
                      statusLabel: isPaused ? 'Paused' : 'Live Sharing',
                      capturedAt: recordedAt,
                      lastPing: new Date(recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };
                  }
                  return v;
                })
              );

              if (!isPaused && latVal != null && lngVal != null) {
                setTelemetryLogs(prev => [
                  {
                    id: `sse-${Date.now()}-${Math.random()}`,
                    volunteerName: row.volunteer_name || row.name || targetVolId || 'Field Volunteer',
                    wardName: row.ward_name || row.wardName || 'Assigned Ward',
                    message: `GPS Ping: ${latVal.toFixed(5)}, ${lngVal.toFixed(5)}${accVal != null ? ` (±${accVal}m)` : ''}`,
                    timestamp: new Date(recordedAt).toLocaleTimeString(),
                    type: 'gps'
                  },
                  ...prev.slice(0, 49)
                ]);
              }
            } else if (parsed.event === 'FIELD_ACTIVITY_RECORDED') {
              const row = parsed.data || {};
              setTelemetryLogs(prev => [
                {
                  id: `act-${Date.now()}-${Math.random()}`,
                  volunteerName: row.volunteerName || 'Field Volunteer',
                  wardName: row.wardName || 'Assigned Ward',
                  message: `Field Activity: ${row.activityType || 'Update'}`,
                  timestamp: new Date().toLocaleTimeString(),
                  type: 'door'
                },
                ...prev.slice(0, 49)
              ]);
              fetchCanvassLogs().then(logs => {
                if (logs) setCanvassLogs(logs);
              }).catch(() => {});
            }
          } catch (err) {
            console.warn('Error processing real-time SSE stream event:', err);
          }
        };
        eventSource.onerror = () => {
          console.warn('Real-time GPS stream disconnected, EventSource will automatically retry...');
        };
      } catch (err) {
        console.warn('Could not establish real-time GPS SSE stream:', err);
      }
    })();

    // High-res fallback database synchronization interval (5 seconds)
    const syncTimer = setInterval(() => {
      loadDatabaseVolunteers(selectedGeo);
    }, 5000);

    return () => {
      isCancelled = true;
      if (eventSource) {
        eventSource.close();
      }
      clearInterval(syncTimer);
    };
  }, [selectedGeo, electionType]);

  // Dynamically compute wards coverage from actual database volunteer records
  const dynamicWardsCoverage = useMemo(() => {
    const map = new Map();
    volunteers.forEach(v => {
      if (v.wardId && v.wardName) {
        if (!map.has(v.wardId)) {
          map.set(v.wardId, {
            id: v.wardId,
            name: v.wardName,
            activeVolunteers: 0,
            totalDoors: 0,
            totalVoters: 0
          });
        }
        const item = map.get(v.wardId);
        item.activeVolunteers += 1;
        item.totalDoors += (v.doorsKnocked || 0);
        item.totalVoters += (v.votersSurveyed || 0);
      }
    });

    const list = Array.from(map.values()).map(item => {
      const coverageRate = item.activeVolunteers > 0
        ? Math.min(100, Math.round(item.totalDoors > 0 ? Math.min(100, (item.totalDoors / Math.max(1, item.activeVolunteers * 20)) * 100) : 0))
        : 0;
      const tier = coverageRate > 70 ? 'hotspot' : coverageRate < 35 ? 'coldspot' : 'medium';
      return {
        ...item,
        coverageRate,
        tier
      };
    });

    return list;
  }, [volunteers]);

  // Dynamically compute under-covered booths strictly from active volunteer assignments
  const dynamicCriticalBooths = useMemo(() => {
    const map = new Map();
    volunteers.forEach(v => {
      if (v.assignedBoothId && v.assignedBooth) {
        if (!map.has(v.assignedBoothId)) {
          map.set(v.assignedBoothId, {
            id: v.assignedBoothId,
            name: v.assignedBooth,
            volunteerCount: 0,
            doorsKnocked: 0,
            voterCount: null,
            margin: 'Active',
            reason: 'Low canvassing activity logged so far.'
          });
        }
        const item = map.get(v.assignedBoothId);
        item.volunteerCount += 1;
        item.doorsKnocked += (v.doorsKnocked || 0);
      }
    });

    return Array.from(map.values())
      .map(item => ({
        ...item,
        margin: item.doorsKnocked < 15 ? 'Under-covered' : 'Active',
        reason: item.doorsKnocked < 15 ? 'Low field canvassing count logged for this booth.' : 'Active coverage recorded'
      }))
      .slice(0, 3);
  }, [volunteers]);

  // Dynamic Electoral Scope Title
  const currentScopeTitle = useMemo(() => {
    const parts = [];
    if (electionType) parts.push(electionType);
    if (selectedGeo?.pcName) parts.push(selectedGeo.pcName);
    if (selectedGeo?.acName) parts.push(selectedGeo.acName);
    if (selectedGeo?.wardName) parts.push(selectedGeo.wardName);
    if (parts.length === 0) {
      if (user?.constituencyName || user?.constituency) {
        parts.push(user.constituencyName || user.constituency);
      } else {
        parts.push('Authorized Electoral Geography');
      }
    }
    return parts.join(' • ');
  }, [electionType, selectedGeo, user]);

  // Coverage KPI Stats
  const coverageStats = useMemo(() => {
    return getFieldCoverageStats(volunteers, dynamicWardsCoverage);
  }, [volunteers, dynamicWardsCoverage]);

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

  // No synthetic walk simulator — all GPS pings originate from real device Geolocation.

  // --------------------------------------------------------------------------
  // HTML5 DEVICE GEOLOCATION TRACKING (REAL GPS BROADCAST TO DATABASE)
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
          const speedVal = speed != null && speed > 0 ? parseFloat((speed * 3.6).toFixed(1)) : 0;
          const accVal = accuracy != null ? parseFloat(accuracy.toFixed(1)) : null;
          const capturedIso = new Date(position.timestamp || Date.now()).toISOString();

          const locData = {
            lat: latitude,
            lng: longitude,
            accuracy: accVal,
            speedKmh: speedVal,
            heading: heading ?? null,
            timestamp: new Date(capturedIso).toLocaleTimeString()
          };

          const currentVol = selectedVolunteer || volunteers[0];
          const targetVolId = currentVol?.volunteerId || currentVol?.id || user?.user_code || user?.id;
          if (!targetVolId) return;

          const pingRes = await sendGpsTelemetryPing({
            volunteerId: targetVolId,
            name: currentVol?.name || user?.name || 'Field Officer',
            phone: currentVol?.phone || user?.phone || null,
            lat: latitude,
            lng: longitude,
            batteryLevel: battery?.supported ? battery.level : null,
            isCharging: Boolean(battery?.charging),
            accuracy: accVal,
            speedKmh: speedVal,
            heading: heading ?? null,
            status: 'Active Canvassing',
            actionType: 'Live Phone GPS Broadcast'
          });

          if (!pingRes?.success) {
            if (geoWatchIdRef.current !== null) {
              navigator.geolocation.clearWatch(geoWatchIdRef.current);
              geoWatchIdRef.current = null;
            }
            setDeviceGpsActive(false);
            setDeviceLocation(null);
            showError(pingRes?.error || 'Live GPS broadcast requires active location-sharing consent.');
            return;
          }

          setDeviceLocation(locData);
          setDeviceGpsActive(true);

          setVolunteers(prev => prev.map(v => {
            if (v.id === currentVol?.id || v.volunteerId === currentVol?.volunteerId) {
              return {
                ...v,
                lat: latitude,
                lng: longitude,
                gpsAccuracyMeters: accVal,
                batteryLevel: battery?.supported ? battery.level : v.batteryLevel,
                speedKmh: speedVal,
                isLive: true,
                isStale: false,
                statusLabel: 'Live Sharing',
                capturedAt: capturedIso,
                lastPing: new Date(capturedIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };
            }
            return v;
          }));

          showSuccess(`Live Phone GPS synced: ${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`);
        },
        async error => {
          console.warn('Geolocation error:', error);
          showError('Device geolocation signal unavailable. Please ensure browser GPS permissions are granted.');
          setDeviceGpsActive(false);
          setDeviceLocation(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );

      geoWatchIdRef.current = watchId;
    }
  };

  // --------------------------------------------------------------------------
  // LOG REAL DOOR-TO-DOOR CANVASSING & VOTER SENTIMENT TO DATABASE
  // --------------------------------------------------------------------------
  const handleSaveCanvassLog = async (e) => {
    e?.preventDefault();
    if (isSubmittingCanvass) return;

    if (!canvassForm.voterName?.trim() && !canvassForm.houseNo?.trim()) {
      showError('Please enter Voter Name or House #');
      return;
    }

    const currentVol = selectedVolunteer || volunteers[0] || (
      ['volunteer', 'survey', 'coordinator', 'booth_incharge'].includes(String(role || '').toLowerCase())
        ? {
            volunteerId: user?.volunteerId || user?.userCode || user?.userId || user?.id,
            name: user?.name || 'Field Volunteer',
            phone: user?.phone || null,
            assignedBooth: user?.assignedBooth || user?.booth || null,
            wardName: user?.wardName || user?.ward || null,
            assignedBoothId: user?.assignedBoothId || null,
            lat: deviceLocation?.lat ?? null,
            lng: deviceLocation?.lng ?? null
          }
        : null
    );

    if (!currentVol?.volunteerId && !currentVol?.id) {
      showError('Select an assigned volunteer before logging a canvass record.');
      return;
    }

    const payload = {
      volunteerId: currentVol.volunteerId || currentVol.id,
      volunteerName: currentVol.name || user?.name || 'Field Officer',
      volunteerPhone: currentVol.phone || null,
      voterName: canvassForm.voterName,
      houseNo: canvassForm.houseNo,
      address: canvassForm.address || currentVol.assignedBooth || currentVol.wardName || '',
      wardId: currentVol.wardId || null,
      wardName: currentVol.wardName || selectedGeo?.wardName || '',
      boothNumber: parseInt(String(currentVol.assignedBoothId || currentVol.assignedBooth || '').replace(/\D/g, ''), 10) || null,
      sentiment: canvassForm.sentiment,
      issuesNoted: canvassForm.issuesNoted,
      feedbackNotes: canvassForm.feedbackNotes,
      latitude: currentVol.lat ?? null,
      longitude: currentVol.lng ?? null,
      batteryLevel: currentVol.batteryLevel ?? null
    };

    setIsSubmittingCanvass(true);
    try {
      const res = await logCanvassInteraction(payload);
      if (res?.success) {
        showSuccess(`Canvass logged: ${payload.voterName || payload.houseNo} (${payload.sentiment}) saved to database!`);
        setCanvassModalOpen(false);
        setCanvassForm({
          voterName: '',
          houseNo: '',
          address: '',
          sentiment: 'Supporter',
          feedbackNotes: '',
          issuesNoted: []
        });

        // Reload database roster & doorstep logs
        loadDatabaseVolunteers();
      } else {
        showError(res?.error || 'Failed to log canvass to database');
      }
    } catch (err) {
      showError(err?.message || 'Failed to log canvass to database');
    } finally {
      setIsSubmittingCanvass(false);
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
        `"${v.volunteerId || v.id}","${v.name}","${v.phone}","${v.designation}","${v.wardName}","${v.assignedBooth}","${v.status}",${v.lat || ''},${v.lng || ''},${v.batteryLevel || ''}%,${v.doorsKnocked || 0},${v.votersSurveyed || 0},${v.todayDistanceKm || 0} km,"${v.lastPing || ''}"`
      )
      .join('\n');

    const cleanScope = (selectedGeo?.acName || selectedGeo?.pcName || user?.constituencyName || 'Constituency').replace(/[^a-zA-Z0-9]/g, '_');
    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Volunteer_GPS_Telemetry_${cleanScope}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Exported real-time volunteer GPS logs to CSV successfully!');
  };

  return (
    policyError ? (
      <div className="bg-white p-8 rounded-3xl border border-rose-200 shadow-sm max-w-2xl mx-auto text-center space-y-4 my-8">
        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">GPS Telemetry Access Restricted</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          {policyError}
        </p>
        <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/60 p-4 rounded-2xl max-w-md mx-auto leading-relaxed text-left space-y-2">
          <p className="font-bold text-slate-700">Why am I seeing this?</p>
          <p>
            Your current account designation has not been granted real-time GPS monitoring privileges, or your geographic access scope is restricted under the central GPS Permission Policy.
          </p>
          <p className="pt-1.5 border-t border-slate-200">
            <span className="font-bold text-purple-600">Action:</span> Please contact a Super Admin or Campaign System Administrator to adjust the access policy for your designative role in the central admin control panel.
          </p>
        </div>
      </div>
    ) : (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ======================================================================== */}
      {/* 1. TOP HEADER & OPERATIONAL STATUS BAR                                   */}
      {/* ======================================================================== */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-slate-900 relative overflow-hidden">
        {/* Background ambient lighting */}
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse text-blue-600" />
                <span>Live Field Operations Command</span>
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span>Active GPS Satellite Link</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
              <Navigation className="w-8 h-8 text-blue-600" />
              <span>Real-Time Volunteer GPS Tracking</span>
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
              Monitor active volunteers across authorized election constituencies, track live door-to-door routes, identify coverage gaps, and dispatch authorized field reinforcements in real time.
            </p>
            {!isSuper && (
              <div className="mt-3 px-3 py-1.5 bg-blue-50 rounded-xl border border-blue-200 text-xs font-bold text-blue-700 flex items-center gap-2 max-w-max">
                <Compass className="w-3.5 h-3.5 text-blue-600 animate-spin-slow" />
                <span>Authorized Scope Locked: {user?.constituencyName || user?.constituency || "My Assigned Campaign"}</span>
              </div>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={loadDatabaseVolunteers}
              disabled={isLoadingDb}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center space-x-2 border border-slate-200 disabled:opacity-50"
              title="Fetch latest volunteer telemetries and breadcrumbs from Neon PostgreSQL"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-600 ${isLoadingDb ? 'animate-spin' : ''}`} />
              <span>{isLoadingDb ? 'Syncing DB...' : 'Sync GPS Roster'}</span>
            </button>

            <button
              onClick={toggleDeviceGpsBroadcast}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center space-x-2 border ${
                deviceGpsActive
                  ? 'bg-purple-600 text-white border-purple-400 shadow-purple-500/30 animate-pulse'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <LocateFixed className="w-4 h-4" />
              <span>{deviceGpsActive ? '🛰️ Broadcasting Live Phone GPS' : 'Broadcast My Phone GPS'}</span>
            </button>

            <button
              onClick={handleExportGpsLogs}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center space-x-2 border border-blue-500"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Super Admin - Universal Electoral Geography Scope Filter */}
        {isSuper && (
          <div className="relative z-10 mt-6 p-4 bg-slate-50/80 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600 animate-spin-slow" />
                <span>Super Admin - Universal Electoral Geography Scope Filter</span>
              </span>
              <button 
                onClick={() => setSelectedGeo({})}
                className="text-[10px] bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors font-bold shadow-xs"
              >
                Clear Filters
              </button>
            </div>
            <ElectoralGeographySelector
              value={selectedGeo}
              onChange={(val) => setSelectedGeo(val || {})}
              electionType={electionType}
              onElectionTypeChange={setElectionType}
              showElectionTypeSelector={true}
              compact={true}
            />
          </div>
        )}

        {/* Fleet KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">Live GPS Sharing</span>
            <div className="text-xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span>{coverageStats.activeCanvassing}</span>
              <span className="text-slate-500 text-xs font-semibold">/ {coverageStats.totalVolunteers} Volunteers</span>
            </div>
            <span className="text-[10px] text-slate-600 font-bold mt-0.5 block">
              {coverageStats.totalVolunteers > 0 ? `${coverageStats.overallCoveragePct}% Sharing Live` : 'No active volunteers'}
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">Live Share Rate</span>
            <div className="text-xl font-black text-emerald-600 mt-1 tabular-nums">
              {coverageStats.overallCoveragePct}%
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${coverageStats.overallCoveragePct}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">Field Logs Recorded</span>
            <div className="text-xl font-black text-blue-600 mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span>{coverageStats.totalDoorsKnocked}</span>
              <span className="text-slate-500 text-xs font-semibold">({coverageStats.totalVotersSurveyed} Surveys)</span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-0.5 block">{coverageStats.totalDistanceKm} km recorded</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">Monitored Booths</span>
            <div className="text-xl font-black text-rose-600 mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span>{dynamicCriticalBooths.length} Booth{dynamicCriticalBooths.length === 1 ? '' : 's'}</span>
              <span className="text-rose-600 text-xs font-semibold">Scoped</span>
            </div>
            <button
              onClick={() => setActiveDeckTab('gaps')}
              className="text-[10px] text-rose-600 hover:text-rose-700 font-bold underline mt-0.5 block"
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
                  mapTheme === 'tactical' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tactical Dark
              </button>
              <button
                onClick={() => setMapTheme('satellite')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  mapTheme === 'satellite' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Satellite
              </button>
            </div>
          </div>

          {/* Interactive D3 GPS Map Component */}
          <LiveVolunteerGpsMap
            wards={dynamicWardsCoverage}
            booths={dynamicCriticalBooths}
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
            liveSimulating={false}
            userLiveLocation={deviceLocation}
            scopeTitle={currentScopeTitle}
            isLoading={isLoadingDb}
            error={policyError}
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
                    {dynamicWardsCoverage.map(w => (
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
                              vol.isStale
                                ? 'bg-amber-100 text-amber-800'
                                : vol.isLive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {vol.statusLabel || (vol.isStale ? 'Stale Signal (>5m)' : vol.isLive ? 'Live Sharing' : 'Stopped')}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-700 font-medium space-y-0.5">
                          <p className="font-semibold text-slate-900">📍 {vol.wardName || vol.ward || 'Ward Scope'} • {vol.assignedBooth || vol.booth || 'Booth Assigned'}</p>
                          {vol.lat != null && vol.lng != null ? (
                            <p className="text-blue-700 font-mono text-[10px] font-bold">
                              🛰️ {Math.abs(vol.lat).toFixed(4)}° {vol.lat >= 0 ? 'N' : 'S'}, {Math.abs(vol.lng).toFixed(4)}° {vol.lng >= 0 ? 'E' : 'W'}
                              {vol.gpsAccuracyMeters != null ? ` (±${vol.gpsAccuracyMeters}m)` : ''}
                            </p>
                          ) : (
                            <p className="text-slate-400 text-[10px]">No device GPS fix shared yet</p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200/80 font-mono">
                          <span className={isLowBattery ? 'text-rose-600 font-bold' : ''}>
                            🔋 {vol.batteryLevel != null ? `${vol.batteryLevel}%` : 'N/A'}
                          </span>
                          <span>🚪 {vol.doorsKnocked || 0} Logs</span>
                          <span>[{vol.lastPing || 'No ping'}]</span>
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
                  Booths derived strictly from active scoped volunteer assignments and field logs.
                </p>
              </div>

              {/* Critical Coldspot Cards */}
              <div className="space-y-3">
                {dynamicCriticalBooths.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    No scoped booth coverage records loaded yet.
                  </p>
                ) : (
                  dynamicCriticalBooths.map(booth => (
                    <div
                      key={booth.id}
                      className="p-4 bg-rose-50/60 rounded-2xl border border-rose-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                          <h4 className="text-xs font-black text-rose-950">{booth.name}</h4>
                        </div>
                        <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded-full text-[10px] font-black">
                          {booth.margin}
                        </span>
                      </div>

                      <p className="text-[11px] text-rose-800 font-medium">
                        {booth.reason}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-rose-200/80">
                        <span>Volunteers: {booth.volunteerCount || 0}</span>
                        <span>Logs: {booth.doorsKnocked || 0}</span>
                        <button
                          onClick={() => handleOpenDispatchModal(booth)}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs transition-colors flex items-center space-x-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Dispatch Reinforcements</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Ward Coverage Summary Breakdown */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Constituency Wards Coverage Tier
                </span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {dynamicWardsCoverage.map(ward => (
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
                  <h3 className="text-base font-black text-slate-900">{selectedVolunteer.name}</h3>
                  <span className="text-xs text-blue-600 font-bold block">{selectedVolunteer.designation}</span>
                  <div className="text-[11px] text-slate-700 font-medium mt-0.5">
                    <span>{selectedVolunteer.wardName || selectedVolunteer.ward || 'Ward Scope'}</span>
                    <span className="mx-1.5 text-slate-300">•</span>
                    <span>{selectedVolunteer.assignedBooth || selectedVolunteer.booth || 'Booth Scope'}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{selectedVolunteer.phone}</span>
                </div>
                <div className="text-right">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                    selectedVolunteer.isStale
                      ? 'bg-amber-100 text-amber-800'
                      : selectedVolunteer.isLive
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}>
                    {selectedVolunteer.statusLabel || (selectedVolunteer.isStale ? 'Stale Signal (>5m)' : selectedVolunteer.isLive ? 'Live Sharing' : 'Stopped')}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-1 font-mono">
                    🔋 {selectedVolunteer.batteryLevel != null ? `${selectedVolunteer.batteryLevel}%` : 'Batt N/A'}
                  </span>
                </div>
              </div>

              {/* Exact GPS Coordinates & Fix Information */}
              {selectedVolunteer.lat != null && selectedVolunteer.lng != null && (
                <div className="p-3.5 bg-slate-50 text-slate-900 rounded-2xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                      <LocateFixed className={`w-3.5 h-3.5 ${selectedVolunteer.isLive && !selectedVolunteer.isStale ? 'animate-pulse text-emerald-600' : 'text-slate-500'}`} />
                      <span>{selectedVolunteer.isStale ? 'Last Recorded GPS Fix (Stale)' : 'Recorded Device GPS Fix'}</span>
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[9px] font-mono font-bold">
                      {selectedVolunteer.gpsAccuracyMeters != null ? `±${selectedVolunteer.gpsAccuracyMeters}m Accuracy` : 'Accuracy N/A'}
                    </span>
                  </div>
                  <div className="text-sm font-mono font-black text-slate-900">
                    {Math.abs(selectedVolunteer.lat).toFixed(4)}° {selectedVolunteer.lat >= 0 ? 'N' : 'S'}, {Math.abs(selectedVolunteer.lng).toFixed(4)}° {selectedVolunteer.lng >= 0 ? 'E' : 'W'}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-200">
                    <span className={selectedVolunteer.isStale ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                      {selectedVolunteer.statusLabel || 'Verified Ping'}
                    </span>
                    <span>[Last ping: {selectedVolunteer.lastPing || (selectedVolunteer.capturedAt ? new Date(selectedVolunteer.capturedAt).toLocaleTimeString() : 'No ping')}]</span>
                  </div>
                </div>
              )}

              {/* Real-Time Telemetry Stats */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Doors / Logs</span>
                  <div className="text-base font-black text-slate-900 mt-0.5">{selectedVolunteer.doorsKnocked || 0}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Surveys Logged</span>
                  <div className="text-base font-black text-blue-600 mt-0.5">{selectedVolunteer.votersSurveyed || 0}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Walked</span>
                  <div className="text-base font-black text-emerald-600 mt-0.5">{selectedVolunteer.todayDistanceKm || 0} km</div>
                </div>
              </div>

              {/* Active Assignment */}
              <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">Current Assignment</span>
                <p className="text-xs font-bold text-blue-950">{selectedVolunteer.currentTask || 'Assigned Field Duty'}</p>
                <div className="flex items-center justify-between text-[10px] text-blue-800 pt-1">
                  <span>📍 {selectedVolunteer.assignedBooth || selectedVolunteer.wardName || 'Assigned Scope'}</span>
                  <span>Speed: {selectedVolunteer.speedKmh || 0} km/h</span>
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
                      address: selectedVolunteer.assignedBooth || selectedVolunteer.wardName || ''
                    }));
                    setCanvassModalOpen(true);
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black text-center flex items-center justify-center space-x-2 shadow-md transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Log Door Knock & Voter Sentiment</span>
                </button>

                {selectedVolunteer.phone && (
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${selectedVolunteer.phone}`}
                      className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold text-center flex items-center justify-center space-x-1.5 transition-colors"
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
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* 2B. RECENT DOORSTEP LOGS (CANVASS_LOGS FROM NEON POSTGRESQL)            */}
      {/* ======================================================================== */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span>Recent Doorstep Logs</span>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-xs font-extrabold tabular-nums">
                  {canvassLogs.length}
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Authorized campaign doorstep voter sentiment entries synchronized with PostgreSQL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(selectedVolunteer || volunteers[0] || ['volunteer', 'survey', 'coordinator', 'booth_incharge'].includes(String(role || '').toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  const activeVol = selectedVolunteer || volunteers[0];
                  setCanvassForm(prev => ({
                    ...prev,
                    address: activeVol?.assignedBooth || activeVol?.wardName || user?.assignedBooth || ''
                  }));
                  setCanvassModalOpen(true);
                }}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Log Door Knock</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => loadDatabaseVolunteers()}
              disabled={isLoadingDb}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDb ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {isLoadingDb && canvassLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading doorstep sentiment logs...</span>
          </div>
        ) : canvassLogs.length === 0 ? (
          <div className="p-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            No doorstep sentiment logs recorded yet for this authorized campaign scope.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Voter / Resident</th>
                  <th className="py-2.5 px-3">Sentiment</th>
                  <th className="py-2.5 px-3">Booth</th>
                  <th className="py-2.5 px-3">Volunteer</th>
                  <th className="py-2.5 px-3">Feedback &amp; Notes</th>
                  <th className="py-2.5 px-3 text-right">Logged At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {canvassLogs.map((log, idx) => {
                  const sentimentRaw = String(log.response_type || log.sentiment || 'Supporter');
                  const sentLower = sentimentRaw.toLowerCase();
                  const badgeCls = sentLower.includes('supporter')
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : sentLower.includes('opposition')
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';
                  const boothText = log.booth_label || (log.booth_number ? `Booth #${log.booth_number}` : 'Assigned Booth');
                  const rawNotes = String(log.notes || '').trim();
                  const snippet = rawNotes.length > 120 ? `${rawNotes.slice(0, 120)}...` : (rawNotes || '—');
                  const tsRaw = log.activity_timestamp || log.created_at;
                  const formattedTime = tsRaw
                    ? new Date(tsRaw).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : '—';

                  return (
                    <tr key={log.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {log.voter_name || 'Resident'}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${badgeCls}`}>
                          {sentimentRaw}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                        {boothText}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {log.volunteer_name || 'Field Volunteer'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-xs">
                        {snippet}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formattedTime}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ======================================================================== */}
      {/* 3. LOG DOOR KNOCK & VOTER SENTIMENT MODAL (NEON DB SYNCED)                */}
      {/* ======================================================================== */}
      <DoorKnockCanvassModal
        isOpen={canvassModalOpen}
        onClose={() => setCanvassModalOpen(false)}
        canvasserName={selectedVolunteer?.name || volunteers[0]?.name || user?.name || 'Volunteer'}
        assignedBoothLabel={selectedVolunteer?.assignedBooth || volunteers[0]?.assignedBooth || user?.assignedBooth || ''}
        form={canvassForm}
        onChangeForm={setCanvassForm}
        onSubmit={handleSaveCanvassLog}
        isSubmitting={isSubmittingCanvass}
      />

      {/* ======================================================================== */}
      {/* 4. DISPATCH REINFORCEMENTS MODAL                                         */}
      {/* ======================================================================== */}
      {dispatchModalOpen && dispatchTargetBooth && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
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
  )
);
}
