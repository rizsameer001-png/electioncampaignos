import React, { useState, useMemo } from 'react';
import {
  Footprints,
  Clock,
  Gauge,
  Flame,
  Battery,
  MapPin,
  Compass,
  DoorClosed,
  FileCheck2,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Layers,
  ArrowRight,
  TrendingUp,
  Activity,
  CheckCircle2,
  Navigation,
  Smartphone,
  Share2,
  RefreshCw
} from 'lucide-react';
import { calculateVolunteerGpsSummary } from '../../services/volunteerDistanceService.js';
import { VolunteerStatusBadge, VolunteerBatteryBadge } from './VolunteerStatusBadge.jsx';

export function VolunteerDistanceSummaryModal({
  volunteer,
  allVolunteers = [],
  onClose,
  onSelectVolunteer,
  onNavigateToLiveMap
}) {
  const [activeSessionFilter, setActiveSessionFilter] = useState('all'); // 'all' | 'morning' | 'afternoon'
  const [selectedWaypoint, setSelectedWaypoint] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Compute rich GPS tracking distance summary
  const summary = useMemo(() => {
    if (!volunteer) return null;
    return calculateVolunteerGpsSummary(volunteer);
  }, [volunteer]);

  // Filter logs by session
  const filteredLogs = useMemo(() => {
    if (!summary?.logs) return [];
    if (activeSessionFilter === 'morning') {
      return summary.logs.filter((l) => l.timeOffsetMinutes <= 210); // before ~12:00 PM
    }
    if (activeSessionFilter === 'afternoon') {
      return summary.logs.filter((l) => l.timeOffsetMinutes > 210); // after 12:00 PM
    }
    return summary.logs;
  }, [summary, activeSessionFilter]);

  // Navigate to previous/next volunteer
  const currentVolIndex = allVolunteers.findIndex((v) => (v.id === volunteer?.id || v.volunteerId === volunteer?.volunteerId));
  const hasPrev = currentVolIndex > 0;
  const hasNext = currentVolIndex >= 0 && currentVolIndex < allVolunteers.length - 1;

  const handlePrev = () => {
    if (hasPrev && onSelectVolunteer) {
      onSelectVolunteer(allVolunteers[currentVolIndex - 1]);
      setSelectedWaypoint(null);
    }
  };

  const handleNext = () => {
    if (hasNext && onSelectVolunteer) {
      onSelectVolunteer(allVolunteers[currentVolIndex + 1]);
      setSelectedWaypoint(null);
    }
  };

  // Export CSV Report of GPS Tracking History Logs
  const handleExportCsv = () => {
    if (!summary || !summary.logs) return;

    const headers = [
      'Step',
      'Time',
      'Latitude',
      'Longitude',
      'GPS_Accuracy_Meters',
      'Leg_Distance_Meters',
      'Cumulative_Distance_KM',
      'Speed_KMH',
      'Battery_Percentage',
      'Activity_Description'
    ];

    const rows = summary.logs.map((log) => [
      log.stepNumber,
      `"${log.timestampStr}"`,
      log.latitude,
      log.longitude,
      log.accuracyMeters,
      log.legDistanceMeters,
      log.cumulativeDistanceKm,
      log.speedKmh,
      log.batteryPercentage,
      `"${(log.activityTitle || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `GPS_Distance_Summary_${(summary.volunteerName || 'Volunteer').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print summary report
  const handlePrint = () => {
    window.print();
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  if (!volunteer || !summary) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-5xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
          <div className="flex items-center space-x-3.5">
            <div className="relative">
              <img
                src={
                  summary.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(summary.volunteerName)}&background=2563eb&color=fff`
                }
                alt={summary.volunteerName}
                className="w-12 h-12 rounded-2xl object-cover border-2 border-blue-500/50 shadow-md"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900 animate-pulse" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white flex items-center space-x-2">
                  <span>{summary.volunteerName}</span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {summary.designation}
                </span>
                <span className="text-[11px] font-mono text-slate-400 font-bold">
                  ID: {summary.volunteerId}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-300">
                <span className="flex items-center space-x-1 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{summary.assignedBooth}</span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">{summary.wardName}</span>
                {summary.phone && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="font-mono text-blue-300">{summary.phone}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions & Volunteer Switcher */}
          <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
            {/* Prev / Next Volunteer */}
            {allVolunteers.length > 1 && (
              <div className="flex items-center space-x-1 bg-slate-800 rounded-xl p-1 border border-slate-700">
                <button
                  onClick={handlePrev}
                  disabled={!hasPrev}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Previous Volunteer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-mono font-bold text-slate-400 px-1">
                  {currentVolIndex + 1}/{allVolunteers.length}
                </span>
                <button
                  onClick={handleNext}
                  disabled={!hasNext}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Next Volunteer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              className={`p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 ${
                isRefreshing ? 'animate-spin' : ''
              }`}
              title="Refresh GPS Telemetry Calculation"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Export CSV */}
            <button
              onClick={handleExportCsv}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center space-x-1.5"
              title="Export GPS History Logs as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 transition-colors border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          
          {/* TITLE & CALCULATION BADGE */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-blue-100 text-blue-800 border border-blue-200 flex items-center space-x-1">
                  <Footprints className="w-3 h-3 text-blue-600" />
                  <span>GPS TRACKING LOGS • HAVERSINE FORMULA</span>
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  Date: Today ({new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })})
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900 mt-1">
                Field Movement & Distance Walked Summary
              </h3>
            </div>

            {onNavigateToLiveMap && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToLiveMap(volunteer);
                }}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-all shadow-xs self-start sm:self-auto"
              >
                <Navigation className="w-3.5 h-3.5 text-blue-400" />
                <span>Track on Live GPS Radar</span>
              </button>
            )}
          </div>

          {/* 1. PRIMARY METRICS HIGHLIGHT GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            
            {/* Primary KPI: Total Distance Walked Today */}
            <div className="col-span-2 sm:col-span-3 lg:col-span-2 p-4 rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white shadow-lg relative overflow-hidden">
              <div className="absolute right-2 -bottom-3 opacity-15 pointer-events-none">
                <Footprints className="w-24 h-24 text-white" />
              </div>
              <div className="flex items-center justify-between text-blue-100 text-xs font-bold uppercase tracking-wider">
                <span>Total Walked Today</span>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black">
                  {summary.targetAchievedPct}% of Target
                </span>
              </div>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {summary.totalDistanceKm}
                </span>
                <span className="text-lg font-bold text-blue-200">kilometers</span>
              </div>
              <div className="mt-2 text-xs text-blue-100/90 font-medium flex items-center justify-between pt-2 border-t border-white/15">
                <span>{summary.totalDistanceMeters.toLocaleString()} meters</span>
                <span>•</span>
                <span>{summary.totalDistanceMiles} miles</span>
                <span>•</span>
                <span>Target: {summary.targetKm} km</span>
              </div>
            </div>

            {/* Shift Duration & Active Window */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center justify-between">
                <span>Canvass Window</span>
                <Clock className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {summary.shiftDuration}
              </div>
              <div className="text-[11px] text-slate-500 font-medium truncate">
                {summary.startTimeStr} → {summary.endTimeStr}
              </div>
              <div className="text-[10px] text-emerald-600 font-bold">
                {summary.totalPingsRecorded} GPS Waypoints
              </div>
            </div>

            {/* Average Walking Speed */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center justify-between">
                <span>Avg Walking Pace</span>
                <Gauge className="w-3.5 h-3.5 text-blue-500" />
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {summary.averageSpeedKmh} <span className="text-xs text-slate-500 font-normal">km/h</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                Peak: <strong>{summary.maxSpeedKmh} km/h</strong>
              </div>
              <div className="text-[10px] text-blue-600 font-bold">
                Active Ground Cadence
              </div>
            </div>

            {/* Steps & Energy Burn */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center justify-between">
                <span>Steps & Energy</span>
                <Flame className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {summary.estimatedSteps.toLocaleString()} <span className="text-xs text-slate-500 font-normal">steps</span>
              </div>
              <div className="text-[11px] text-amber-700 font-bold flex items-center space-x-1">
                <span>≈ {summary.estimatedCaloriesBurned} kcal burned</span>
              </div>
              <div className="text-[10px] text-slate-400">
                1,350 steps/km avg
              </div>
            </div>

            {/* Battery Consumption */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
              <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center justify-between">
                <span>Device Battery</span>
                <Battery className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="text-xl font-black text-slate-900 mt-1 flex items-center space-x-1.5">
                <span>{summary.currentBattery}%</span>
                {summary.currentBattery <= 20 && (
                  <span className="text-[10px] px-1.5 py-0.2 bg-rose-100 text-rose-700 rounded-md font-bold">Low</span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                Start: {summary.startBattery}% (-{summary.batteryDrainedPct}%)
              </div>
              <div className="text-[10px] text-emerald-600 font-bold">
                GPS Broadcast Active
              </div>
            </div>
          </div>

          {/* 2. FIELD CANVASSING EFFICIENCY & YIELD */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-100">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                  <Activity className="w-4 h-4 text-blue-600" />
                  <span>Canvassing Yield per Distance Walked</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Calculates doors reached and survey interviews completed against total GPS distance logged.
                </p>
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <div className="flex items-center space-x-1.5 bg-amber-50 px-3 py-1 rounded-xl border border-amber-200">
                  <DoorClosed className="w-3.5 h-3.5 text-amber-600" />
                  <span className="font-bold text-amber-900">{summary.doorsKnocked} Doors</span>
                  <span className="text-amber-700 font-mono text-[11px]">({summary.doorsPerKm} / km)</span>
                </div>

                <div className="flex items-center space-x-1.5 bg-purple-50 px-3 py-1 rounded-xl border border-purple-200">
                  <FileCheck2 className="w-3.5 h-3.5 text-purple-600" />
                  <span className="font-bold text-purple-900">{summary.votersSurveyed} Surveys</span>
                  <span className="text-purple-700 font-mono text-[11px]">({summary.surveysPerKm} / km)</span>
                </div>
              </div>
            </div>

            {/* Efficiency Progress Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 pt-1">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Target Distance Completion</span>
                  <span className="text-blue-600">{summary.totalDistanceKm} km / {summary.targetKm} km ({summary.targetAchievedPct}%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, summary.targetAchievedPct)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Voter Contact Velocity</span>
                  <span className="text-emerald-600">
                    ~{Math.round((summary.doorsKnocked / (summary.shiftDurationMinutes / 60 || 1)))} doors/hr
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: '84%' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. INTERACTIVE VISUAL GPS ROUTE TRACE */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                  <Compass className="w-4 h-4 text-blue-600" />
                  <span>Sequential GPS Route & Waypoint Path</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Visual breadcrumb chain showing start checkpoint (0 km) to current live telemetry position ({summary.totalDistanceKm} km).
                </p>
              </div>

              {/* Waypoint count badge */}
              <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold border border-slate-200">
                {summary.logs.length} Waypoint Legs
              </span>
            </div>

            {/* SVG Visual Route Map */}
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative overflow-hidden">
              <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2 border-b border-slate-800">
                <span className="flex items-center space-x-1.5 text-emerald-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Shift Origin: {summary.logs[0]?.timestampStr} (0.00 km)</span>
                </span>
                <span className="flex items-center space-x-1.5 text-blue-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                  <span>Current Live Location: {summary.totalDistanceKm} km</span>
                </span>
              </div>

              {/* Waypoint Visual Nodes Chain */}
              <div className="py-6 overflow-x-auto">
                <div className="flex items-center justify-between min-w-[700px] px-4 relative">
                  {/* Connecting Route Line */}
                  <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-indigo-500 z-0 rounded-full" />

                  {summary.logs.map((log, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === summary.logs.length - 1;
                    const isSelected = selectedWaypoint?.id === log.id;

                    return (
                      <div
                        key={log.id}
                        onClick={() => setSelectedWaypoint(log)}
                        className={`relative z-10 flex flex-col items-center cursor-pointer group transition-all ${
                          isSelected ? 'scale-110' : 'hover:scale-105'
                        }`}
                      >
                        {/* Node Bubble */}
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs shadow-md border-2 transition-all ${
                            isFirst
                              ? 'bg-emerald-500 border-white text-white ring-2 ring-emerald-400'
                              : isLast
                              ? 'bg-blue-600 border-white text-white ring-4 ring-blue-500/40 animate-pulse'
                              : isSelected
                              ? 'bg-amber-400 border-white text-slate-900 ring-2 ring-amber-300'
                              : 'bg-slate-800 border-slate-600 text-slate-200 group-hover:border-blue-400 group-hover:bg-slate-700'
                          }`}
                        >
                          {log.stepNumber}
                        </div>

                        {/* Time & Distance Labels */}
                        <div className="mt-2 text-center">
                          <div className="text-[10px] font-bold text-white whitespace-nowrap">
                            {log.timestampStr}
                          </div>
                          <div className="text-[9px] font-mono text-blue-300 font-bold whitespace-nowrap">
                            {log.cumulativeDistanceKm} km
                          </div>
                          {log.legDistanceMeters > 0 && (
                            <div className="text-[8px] text-slate-400">
                              (+{log.legDistanceMeters}m)
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Waypoint Detail Card */}
              {selectedWaypoint && (
                <div className="mt-3 p-3 bg-slate-800/90 rounded-xl border border-slate-700 text-white text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 animate-in fade-in duration-150">
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-blue-300 flex items-center space-x-1.5">
                      <span>Waypoint #{selectedWaypoint.stepNumber} • {selectedWaypoint.timestampStr}</span>
                      <span className="text-slate-400">({selectedWaypoint.activityTitle})</span>
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono">
                      Coordinates: {(Number(selectedWaypoint.latitude) || 0).toFixed(6)}, {(Number(selectedWaypoint.longitude) || 0).toFixed(6)} • Accuracy: ±{selectedWaypoint.accuracyMeters || 0}m
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 text-xs shrink-0">
                    <span className="text-emerald-400 font-bold">Leg: +{selectedWaypoint.legDistanceMeters} m</span>
                    <span className="text-blue-300 font-bold">Speed: {selectedWaypoint.speedKmh} km/h</span>
                    <span className="text-amber-300 font-bold">Battery: {selectedWaypoint.batteryPercentage}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4. SEQUENTIAL GPS TRACKING HISTORY LOGS TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-0">
            {/* Table Header Controls */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>GPS Tracking History Logs ({filteredLogs.length} Records)</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Raw telemetry coordinate history logged today from mobile device.
                </p>
              </div>

              {/* Session Filter Tabs */}
              <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                <button
                  onClick={() => setActiveSessionFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeSessionFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  All Shift ({summary.logs.length})
                </button>
                <button
                  onClick={() => setActiveSessionFilter('morning')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeSessionFilter === 'morning'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Morning (8 AM - 12 PM)
                </button>
                <button
                  onClick={() => setActiveSessionFilter('afternoon')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeSessionFilter === 'afternoon'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Afternoon (12 PM+)
                </button>
              </div>
            </div>

            {/* Logs Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 text-[10px] uppercase font-black tracking-wider border-b border-slate-200 select-none">
                    <th className="py-3 px-3.5"># Step</th>
                    <th className="py-3 px-3.5">Time Logged</th>
                    <th className="py-3 px-3.5">GPS Coordinates</th>
                    <th className="py-3 px-3.5">Leg Distance</th>
                    <th className="py-3 px-3.5">Cumulative Distance</th>
                    <th className="py-3 px-3.5">Speed</th>
                    <th className="py-3 px-3.5">Battery</th>
                    <th className="py-3 px-3.5 min-w-[200px]">Field Activity / Waypoint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log, index) => {
                    const isOrigin = log.stepNumber === 1;
                    const isLatest = log.stepNumber === summary.logs.length;

                    return (
                      <tr
                        key={log.id}
                        className={`hover:bg-blue-50/50 transition-colors ${
                          selectedWaypoint?.id === log.id ? 'bg-amber-50/80' : ''
                        }`}
                        onClick={() => setSelectedWaypoint(log)}
                      >
                        {/* Step Number */}
                        <td className="py-2.5 px-3.5 font-bold">
                          <span
                            className={`w-6 h-6 rounded-full inline-flex items-center justify-center font-mono text-[10px] font-black ${
                              isOrigin
                                ? 'bg-emerald-100 text-emerald-800'
                                : isLatest
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {log.stepNumber}
                          </span>
                        </td>

                        {/* Time */}
                        <td className="py-2.5 px-3.5 font-extrabold text-slate-900 whitespace-nowrap">
                          {log.timestampStr}
                        </td>

                        {/* GPS Coordinates */}
                        <td className="py-2.5 px-3.5 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          <span>{(Number(log.latitude) || 0).toFixed(5)}, {(Number(log.longitude) || 0).toFixed(5)}</span>
                          <span className="text-[9px] text-slate-400 block font-sans">
                            ±{log.accuracyMeters || 0}m accuracy
                          </span>
                        </td>

                        {/* Leg Distance */}
                        <td className="py-2.5 px-3.5">
                          {log.legDistanceMeters > 0 ? (
                            <span className="text-emerald-700 font-extrabold font-mono text-[11px]">
                              +{log.legDistanceMeters} m
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-[11px]">0 m (Origin)</span>
                          )}
                        </td>

                        {/* Cumulative Distance */}
                        <td className="py-2.5 px-3.5">
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-md font-black font-mono text-[11px]">
                            {log.cumulativeDistanceKm} km
                          </span>
                        </td>

                        {/* Speed */}
                        <td className="py-2.5 px-3.5 text-slate-700 font-bold font-mono">
                          {log.speedKmh} km/h
                        </td>

                        {/* Battery */}
                        <td className="py-2.5 px-3.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              log.batteryPercentage <= 20
                                ? 'bg-rose-100 text-rose-800 font-black'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {log.batteryPercentage}%
                          </span>
                        </td>

                        {/* Activity Description */}
                        <td className="py-2.5 px-3.5 text-slate-800 font-medium">
                          <div className="flex items-center space-x-1.5">
                            {isOrigin ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : isLatest ? (
                              <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate max-w-[260px]">{log.activityTitle}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
              <span className="font-bold text-slate-700">
                Total Calculated Distance: <strong className="text-blue-700 font-black">{summary.totalDistanceKm} km</strong> ({summary.totalDistanceMeters.toLocaleString()} m)
              </span>
              <button
                onClick={handleExportCsv}
                className="text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1"
              >
                <Download className="w-3 h-3" />
                <span>Download CSV Logs</span>
              </button>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs text-slate-500 flex items-center space-x-2">
            <Smartphone className="w-4 h-4 text-slate-400" />
            <span>Telemetry data recorded via Candidate Campaign Mobile PWA / Android GPS</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 border border-slate-200 shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report</span>
            </button>

            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md"
            >
              Close Summary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
