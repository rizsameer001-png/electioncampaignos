import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  Activity,
  Users,
  Flame,
  AlertTriangle,
  Radio,
  Filter,
  RefreshCw,
  Search,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  TrendingUp,
  Eye,
  Sliders,
  Send,
  Phone,
  Clock,
  Compass,
  FileSpreadsheet,
  Download,
  Share2,
  ArrowUpRight,
  ShieldAlert,
  Footprints,
  PhoneCall,
  UserCheck,
  Megaphone,
  X,
  GitCompare,
  WifiOff,
  Mic
} from 'lucide-react';
import FieldTelemetryD3Map from './FieldTelemetryD3Map';
import FieldAiDispatchBalancingModal from './FieldAiDispatchBalancingModal';
import ComparativeBoothBenchmarkModal from './ComparativeBoothBenchmarkModal';
import OfflineSyncQueueInspectorModal from './OfflineSyncQueueInspectorModal';
import GroundVoiceMemoTelemetryModal from './GroundVoiceMemoTelemetryModal';
import {
  VARANASI_WARDS_TELEMETRY,
  BOOTH_NODES_TELEMETRY,
  INITIAL_VOLUNTEER_GPS_PINGS,
  generateVoterInteractionPoints,
  getFieldTelemetryMetrics
} from '../../services/telemetryService';

export default function FieldTelemetryDashboard({ onNavigateToTasks, onNavigateToVoters }) {
  // State for Wards, Booths, Volunteers and Scatter Points
  const [wards, setWards] = useState(VARANASI_WARDS_TELEMETRY);
  const [booths, setBooths] = useState(BOOTH_NODES_TELEMETRY);
  const [volunteers, setVolunteers] = useState(INITIAL_VOLUNTEER_GPS_PINGS);
  const [interactionPoints, setInteractionPoints] = useState(() => generateVoterInteractionPoints());

  // Extension Modals
  const [showAiDispatchModal, setShowAiDispatchModal] = useState(false);
  const [showBenchmarkModal, setShowBenchmarkModal] = useState(false);
  const [showOfflineSyncModal, setShowOfflineSyncModal] = useState(false);
  const [showVoiceMemoModal, setShowVoiceMemoModal] = useState(false);

  // Selected Entities for Drilldown
  const [selectedWard, setSelectedWard] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);

  // Active Map Layer & Visualization Filters
  const [activeLayerMode, setActiveLayerMode] = useState('activity'); // 'activity' | 'volunteers' | 'sentiment' | 'coverage'
  const [timeWindow, setTimeWindow] = useState('today'); // 'today' | '48h' | 'week' | 'campaign'
  const [selectedTierFilter, setSelectedTierFilter] = useState('all'); // 'all' | 'hotspot' | 'moderate' | 'coldspot'
  const [channelFilter, setChannelFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Layer Visibility Toggles
  const [layerVisibility, setLayerVisibility] = useState({
    wards: true,
    heatmap: true,
    interactions: true,
    volunteers: true,
    booths: true,
    flowVectors: true
  });

  // Live Simulation Stream Mode
  const [liveSimulating, setLiveSimulating] = useState(true);
  const [recentEventsLog, setRecentEventsLog] = useState([
    {
      id: 'ev-1',
      type: 'doorstep',
      volunteerName: 'Aarav Kumar',
      wardName: 'Dashaswamedh Ghat',
      voterName: 'Santosh Mishra',
      sentiment: 'Supporter',
      time: 'Just now',
      notes: 'Confirmed attendance for upcoming ward townhall'
    },
    {
      id: 'ev-2',
      type: 'phone',
      volunteerName: 'Priya Sharma',
      wardName: 'Assi Ghat',
      voterName: 'Dr. Alok Nath',
      sentiment: 'Supporter',
      time: '2 mins ago',
      notes: 'Endorsed youth skill development agenda'
    },
    {
      id: 'ev-3',
      type: 'doorstep',
      volunteerName: 'Amit Mishra',
      wardName: 'Cantt Station',
      voterName: 'Virendra Singh',
      sentiment: 'Undecided',
      time: '4 mins ago',
      notes: 'Inquired about water tariff and drainage plan'
    }
  ]);

  // Dispatch Reinforcement Modal
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchTargetWard, setDispatchTargetWard] = useState(null);
  const [dispatchVolunteersCount, setDispatchVolunteersCount] = useState(4);
  const [dispatchSuccessToast, setDispatchSuccessToast] = useState('');

  // Live Simulation Heartbeat: Simulates incoming volunteer pings and voter interactions
  useEffect(() => {
    if (!liveSimulating) return;

    const interval = setInterval(() => {
      // Pick random volunteer to move slightly and log an interaction
      const randomVolIndex = Math.floor(Math.random() * volunteers.length);
      const targetVol = volunteers[randomVolIndex];

      const deltaX = (Math.random() - 0.5) * 6;
      const deltaY = (Math.random() - 0.5) * 6;

      setVolunteers(prev => {
        const next = [...prev];
        next[randomVolIndex] = {
          ...targetVol,
          x: Math.max(80, Math.min(460, targetVol.x + deltaX)),
          y: Math.max(40, Math.min(460, targetVol.y + deltaY)),
          todayInteractions: targetVol.todayInteractions + 1,
          lastPing: 'Just now'
        };
        return next;
      });

      // Add a live event
      const sentiments = ['Supporter', 'Supporter', 'Undecided', 'Opposition'];
      const pickedSentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
      const newEvent = {
        id: `ev-${Date.now()}`,
        type: Math.random() > 0.4 ? 'doorstep' : 'phone',
        volunteerName: targetVol.volunteerName,
        wardName: targetVol.wardName,
        voterName: `Voter #${Math.floor(Math.random() * 8999 + 1000)}`,
        sentiment: pickedSentiment,
        time: 'Just now',
        notes: `Canvassing log recorded in ${targetVol.wardName}`
      };

      setRecentEventsLog(prev => [newEvent, ...prev.slice(0, 7)]);
    }, 4500);

    return () => clearInterval(interval);
  }, [liveSimulating, volunteers]);

  // Filtered Wards calculation
  const filteredWards = useMemo(() => {
    return wards.filter(w => {
      const matchTier = selectedTierFilter === 'all' || w.tier === selectedTierFilter;
      const matchSearch =
        searchQuery.trim() === '' ||
        w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.topIssues.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchTier && matchSearch;
    });
  }, [wards, selectedTierFilter, searchQuery]);

  // Overall Telemetry Metrics
  const metrics = useMemo(() => getFieldTelemetryMetrics(wards), [wards]);

  // Handle Dispatching Reinforcements to Low-Engagement Areas
  const handleConfirmDispatch = () => {
    if (!dispatchTargetWard) return;

    // Update target ward's volunteer count and coverage projection
    setWards(prev =>
      prev.map(w => {
        if (w.id === dispatchTargetWard.id) {
          const newVolunteers = w.activeVolunteers + Number(dispatchVolunteersCount);
          const newCoverage = Math.min(95, w.coverageRate + 6.5);
          const newScore = Math.min(90, w.engagementScore + 14);
          return {
            ...w,
            activeVolunteers: newVolunteers,
            coverageRate: Number(newCoverage.toFixed(1)),
            engagementScore: newScore,
            status: newScore >= 60 ? 'Reinforcements Deployed' : 'Outreach Escalation Active'
          };
        }
        return w;
      })
    );

    setDispatchSuccessToast(
      `Successfully dispatched ${dispatchVolunteersCount} additional field volunteers to ${dispatchTargetWard.name}!`
    );
    setDispatchModalOpen(false);
    setTimeout(() => setDispatchSuccessToast(''), 4500);
  };

  // Export CSV Telemetry Data
  const handleExportTelemetry = () => {
    const headers = [
      'Ward Code',
      'Ward Name',
      'Tier',
      'Total Voters',
      'Contacted Voters',
      'Coverage %',
      'Supporters',
      'Support %',
      'Active Volunteers',
      'Doors Knocked',
      'Calls Made',
      'Engagement Score'
    ];

    const rows = wards.map(w => [
      w.code,
      w.name,
      w.category,
      w.totalVoters,
      w.contactedVoters,
      `${w.coverageRate}%`,
      w.supporterCount,
      `${w.supportRate}%`,
      w.activeVolunteers,
      w.doorsKnocked,
      w.callsMade,
      `${w.engagementScore}/100`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Varanasi_Field_Telemetry_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-slate-800 font-sans pb-12">
      
      {/* Toast Confirmation Alert */}
      {dispatchSuccessToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-emerald-500 flex items-center space-x-2.5 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{dispatchSuccessToast}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HEADER BAR: TITLE, CONSTITUENCY, TELEMETRY STATUS, LIVE STREAM TOGGLE      */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-2xl shadow-lg border border-indigo-400/30">
            <Radio className="w-7 h-7 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h1 className="text-xl font-black tracking-tight text-white">
                Field Telemetry & Geospatial Map
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                D3.js Live Heatmap
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Real-time visualization of voter interactions, canvassing density, and volunteer movement across Varanasi Parliamentary Constituency.
            </p>
          </div>
        </div>

        {/* Global Controls & Actions */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setLiveSimulating(!liveSimulating)}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 transition-all shadow-md cursor-pointer ${
              liveSimulating
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${liveSimulating ? 'animate-spin' : ''}`} />
            <span>{liveSimulating ? 'Live Feed' : 'Feed Paused'}</span>
          </button>

          {/* AI Ground Dispatch & Rebalancing */}
          <button
            type="button"
            onClick={() => setShowAiDispatchModal(true)}
            className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-extrabold rounded-xl text-xs flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
            title="AI Ground Dispatch & Auto-Rebalancing Engine"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
            <span>AI Dispatch</span>
          </button>

          {/* Comparative Booth Benchmark Matrix */}
          <button
            type="button"
            onClick={() => setShowBenchmarkModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Comparative Polling Booth Benchmarking Matrix"
          >
            <GitCompare className="w-3.5 h-3.5 text-indigo-400" />
            <span>Compare Booths</span>
          </button>

          {/* Offline Sync Queue Inspector */}
          <button
            type="button"
            onClick={() => setShowOfflineSyncModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Zero-Connectivity Mesh Sync Queue"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline Sync</span>
          </button>

          {/* Ground Voice Memo Telemetry */}
          <button
            type="button"
            onClick={() => setShowVoiceMemoModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Live Audio & Voice Memo Intelligence"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice Memos</span>
          </button>

          <button
            type="button"
            onClick={handleExportTelemetry}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TELEMETRY KPI TILES                                                       */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Field Coverage</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.overallCoverageRate}%</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {metrics.totalContactedVoters.toLocaleString()} of {metrics.totalRegisteredVoters.toLocaleString()} voters
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Active Volunteers</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-black text-blue-600">{metrics.totalActiveVolunteers}</div>
          <div className="text-[10px] text-slate-500 font-medium">
            10 Live GPS beacons transmitting
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Support Ratio</span>
            <Sparkles className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600">{metrics.overallSupportRate}%</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {metrics.totalSupporters.toLocaleString()} confirmed supporters
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Doors Knocked</span>
            <Footprints className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-black text-indigo-600">{metrics.totalDoorsKnocked.toLocaleString()}</div>
          <div className="text-[10px] text-slate-500 font-medium">
            Direct doorstep canvass visits
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">High Hotspots</span>
            <Flame className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600">{metrics.hotspotsCount} Wards</div>
          <div className="text-[10px] text-slate-500 font-medium">
            Strongholds &gt;65% coverage
          </div>
        </div>

        <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-[11px] font-black">Coldspots Alert</span>
            <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
          </div>
          <div className="text-xl font-black text-rose-700">{metrics.coldspotsCount} Wards</div>
          <div className="text-[10px] text-rose-600 font-bold">
            Under-canvassed (&lt;30% coverage)
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAP LAYER SELECTOR & FILTER TOOLBAR                                       */}
      {/* ========================================================================= */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Layer Mode Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="font-extrabold text-slate-400 uppercase text-[10px] mr-1 flex items-center space-x-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Heatmap Mode:</span>
          </span>

          <button
            type="button"
            onClick={() => setActiveLayerMode('activity')}
            className={`px-3 py-1.5 rounded-xl font-extrabold transition-all cursor-pointer ${
              activeLayerMode === 'activity'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🔥 Activity & Engagement
          </button>

          <button
            type="button"
            onClick={() => setActiveLayerMode('volunteers')}
            className={`px-3 py-1.5 rounded-xl font-extrabold transition-all cursor-pointer ${
              activeLayerMode === 'volunteers'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            👥 Volunteer Density
          </button>

          <button
            type="button"
            onClick={() => setActiveLayerMode('sentiment')}
            className={`px-3 py-1.5 rounded-xl font-extrabold transition-all cursor-pointer ${
              activeLayerMode === 'sentiment'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            📊 Voter Sentiment %
          </button>

          <button
            type="button"
            onClick={() => setActiveLayerMode('coverage')}
            className={`px-3 py-1.5 rounded-xl font-extrabold transition-all cursor-pointer ${
              activeLayerMode === 'coverage'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🎯 Voter Contact Rate
          </button>
        </div>

        {/* Layer Visibility Toggles */}
        <div className="flex items-center space-x-2 text-[11px]">
          <span className="text-slate-400 font-bold">Layers:</span>
          <label className="flex items-center space-x-1 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={layerVisibility.heatmap}
              onChange={(e) => setLayerVisibility({ ...layerVisibility, heatmap: e.target.checked })}
              className="rounded text-indigo-600"
            />
            <span>Heat Gradients</span>
          </label>

          <label className="flex items-center space-x-1 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={layerVisibility.volunteers}
              onChange={(e) => setLayerVisibility({ ...layerVisibility, volunteers: e.target.checked })}
              className="rounded text-indigo-600"
            />
            <span>Volunteers GPS</span>
          </label>

          <label className="flex items-center space-x-1 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={layerVisibility.booths}
              onChange={(e) => setLayerVisibility({ ...layerVisibility, booths: e.target.checked })}
              className="rounded text-indigo-600"
            />
            <span>Booths</span>
          </label>

          <label className="flex items-center space-x-1 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={layerVisibility.interactions}
              onChange={(e) => setLayerVisibility({ ...layerVisibility, interactions: e.target.checked })}
              className="rounded text-indigo-600"
            />
            <span>Interactions</span>
          </label>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAIN TWO-COLUMN LAYOUT: D3 MAP STAGE + DETAIL DRILLDOWN DRAWER            */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Interactive D3 Map Component (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <FieldTelemetryD3Map
            wards={wards}
            booths={booths}
            volunteers={volunteers}
            interactionPoints={interactionPoints}
            selectedWard={selectedWard}
            selectedBooth={selectedBooth}
            selectedVolunteer={selectedVolunteer}
            activeLayerMode={activeLayerMode}
            layerVisibility={layerVisibility}
            onSelectWard={(w) => {
              setSelectedWard(w);
              setSelectedBooth(null);
              setSelectedVolunteer(null);
            }}
            onSelectBooth={(b) => {
              setSelectedBooth(b);
              setSelectedVolunteer(null);
            }}
            onSelectVolunteer={(v) => {
              setSelectedVolunteer(v);
              setSelectedBooth(null);
            }}
            liveSimulating={liveSimulating}
          />

          {/* Quick Zone Filter Tabs below map */}
          <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className="text-[11px] font-bold text-slate-500">Zone Filter:</span>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All (12)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('hotspot')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'hotspot' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                Hotspots (4)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('moderate')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'moderate' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                Moderate (5)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('coldspot')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'coldspot' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                Coldspots (3)
              </button>
            </div>

            <div className="relative w-44">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search ward or issue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Deep Inspection Drawer & Real-Time Telemetry Feed (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Active Entity Drilldown Card */}
          {selectedWard ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                    selectedWard.tier === 'hotspot' ? 'bg-emerald-100 text-emerald-800' :
                    selectedWard.tier === 'coldspot' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedWard.category}
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-1">
                    {selectedWard.name} ({selectedWard.code})
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Status: {selectedWard.status}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWard(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Progress & Coverage Stats */}
              <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>Voter Contact Coverage</span>
                  <span className="text-indigo-600 font-black">{selectedWard.coverageRate}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      selectedWard.tier === 'coldspot' ? 'bg-rose-500' :
                      selectedWard.tier === 'hotspot' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${selectedWard.coverageRate}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>{selectedWard.contactedVoters.toLocaleString()} contacted</span>
                  <span>{selectedWard.totalVoters.toLocaleString()} total registered</span>
                </div>
              </div>

              {/* Sentiment Breakdown */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
                  <span className="text-emerald-700 block font-bold text-[10px] uppercase">Supporters</span>
                  <strong className="text-emerald-800 text-sm font-black">{selectedWard.supporterCount.toLocaleString()}</strong>
                  <span className="text-[10px] text-emerald-600 block">{selectedWard.supportRate}%</span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100">
                  <span className="text-amber-700 block font-bold text-[10px] uppercase">Undecided</span>
                  <strong className="text-amber-800 text-sm font-black">{selectedWard.undecidedCount.toLocaleString()}</strong>
                  <span className="text-[10px] text-amber-600 block">Swing Base</span>
                </div>
                <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
                  <span className="text-rose-700 block font-bold text-[10px] uppercase">Opposition</span>
                  <strong className="text-rose-800 text-sm font-black">{selectedWard.oppositionCount.toLocaleString()}</strong>
                  <span className="text-[10px] text-rose-600 block">Challenged</span>
                </div>
              </div>

              {/* Assigned Volunteers & Field Activity */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Assigned Volunteers:</span>
                  <span className="font-black text-blue-600">{selectedWard.activeVolunteers} on active duty</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl text-slate-600">
                  <div>Doors Knocked: <strong className="text-slate-800">{selectedWard.doorsKnocked.toLocaleString()}</strong></div>
                  <div>Calls Made: <strong className="text-slate-800">{selectedWard.callsMade.toLocaleString()}</strong></div>
                </div>
              </div>

              {/* Top Local Issues */}
              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-700">Key Constituent Topics in this Ward:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedWard.topIssues.map((issue, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-medium">
                      {issue}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setDispatchTargetWard(selectedWard);
                    setDispatchModalOpen(true);
                  }}
                  className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Deploy Reinforcements</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigateToTasks) onNavigateToTasks(selectedWard.id);
                  }}
                  className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Create Tasks
                </button>
              </div>
            </div>
          ) : selectedBooth ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-blue-100 text-blue-800">
                    Polling Booth Inspection
                  </span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">{selectedBooth.name}</h3>
                  <p className="text-xs text-slate-500">{selectedBooth.wardName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooth(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-500 text-[10px] block">Coverage</span>
                  <strong className="text-slate-900 font-black">{selectedBooth.contactedVoters} / {selectedBooth.registeredVoters} ({selectedBooth.coveragePct}%)</strong>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl">
                  <span className="text-emerald-700 text-[10px] block">Support Ratio</span>
                  <strong className="text-emerald-800 font-black">{selectedBooth.supporterPct}%</strong>
                </div>
              </div>

              {selectedBooth.isCritical && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold block">Critical Booth Notice:</strong>
                    <span>{selectedBooth.reason}</span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-700">Assigned Volunteers at this Booth:</span>
                <div className="space-y-1">
                  {selectedBooth.assignedVolunteers?.map((volName, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[11px]">
                      <span className="font-semibold text-slate-800">{volName}</span>
                      <span className="text-emerald-600 font-bold">Checked-in</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : selectedVolunteer ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white font-black flex items-center justify-center text-sm shadow-md">
                    {selectedVolunteer.volunteerName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{selectedVolunteer.volunteerName}</h3>
                    <p className="text-xs text-indigo-600 font-bold">{selectedVolunteer.actionType}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVolunteer(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 text-[10px] block">Assigned Sector</span>
                  <strong className="text-slate-800 font-bold">{selectedVolunteer.wardName}</strong>
                </div>
                <div className="p-2.5 bg-emerald-50 rounded-xl">
                  <span className="text-emerald-700 text-[10px] block">Today Interactions</span>
                  <strong className="text-emerald-800 font-black">{selectedVolunteer.todayInteractions} recorded</strong>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-xl">
                <span>Speed: <strong className="text-slate-800">{selectedVolunteer.speedPerHour} / hr</strong></span>
                <span>Phone Battery: <strong className="text-slate-800">{selectedVolunteer.batteryLevel}%</strong></span>
              </div>

              <a
                href={`tel:${selectedVolunteer.phone}`}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call {selectedVolunteer.volunteerName}</span>
              </a>
            </div>
          ) : (
            /* Default Hint Card */
            <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-md space-y-3">
              <div className="flex items-center space-x-2 text-amber-400">
                <Compass className="w-5 h-5 animate-spin" />
                <h4 className="font-extrabold text-sm text-white">Interactive Sector Explorer</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Click any ward boundary, polling booth node, or pulsing volunteer GPS beacon on the map to inspect real-time coverage, sentiment breakdown, and deploy field resources.
              </p>
              <div className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700 text-xs space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-400">💡 Tactical Campaign Recommendation</div>
                <p className="text-[11px] text-slate-300">
                  Ward 10 (Cantt Station) and Ward 15 (Shivpur Industrial) currently exhibit critical engagement deficits (&lt;25% coverage). Reallocating 4 volunteers from Ward 14 can elevate coverage by 18% within 48 hours.
                </p>
              </div>
            </div>
          )}

          {/* Real-time Interaction Feed Stream */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h4 className="font-black text-xs text-slate-900">Live Voter Interaction Stream</h4>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
              {recentEventsLog.map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-all space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center space-x-1.5">
                      {ev.type === 'doorstep' ? (
                        <Footprints className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                      )}
                      <strong className="text-slate-800 font-bold">{ev.volunteerName}</strong>
                      <span className="text-slate-400">→</span>
                      <span className="text-slate-700 font-medium">{ev.voterName}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{ev.time}</span>
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">{ev.wardName}</span>
                    <span className={`font-black uppercase px-1.5 py-0.2 rounded text-[9px] ${
                      ev.sentiment === 'Supporter' ? 'bg-emerald-100 text-emerald-700' :
                      ev.sentiment === 'Opposition' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {ev.sentiment}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 italic line-clamp-1">{ev.notes}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* COMPARATIVE TABLE: HIGH ACTIVITY HOTSPOTS VS LOW ENGAGEMENT AREAS        */}
      {/* ========================================================================= */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
              <span>Constituency Sector Telemetry Matrix</span>
              <span className="text-xs font-normal text-slate-500">({filteredWards.length} Wards Analyzed)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Comparative engagement breakdown across all wards with support rates, voter contact velocities, and assigned volunteer counts.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black tracking-wider bg-slate-50">
                <th className="py-3 px-3">Ward Code & Name</th>
                <th className="py-3 px-3">Engagement Tier</th>
                <th className="py-3 px-3">Contact Coverage</th>
                <th className="py-3 px-3">Support %</th>
                <th className="py-3 px-3">Active Volunteers</th>
                <th className="py-3 px-3">Doors Knocked</th>
                <th className="py-3 px-3">Engagement Health</th>
                <th className="py-3 px-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWards.map((w) => {
                const isCold = w.tier === 'coldspot';
                const isHot = w.tier === 'hotspot';

                return (
                  <tr
                    key={w.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      selectedWard?.id === w.id ? 'bg-indigo-50/50' : ''
                    }`}
                  >
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => setSelectedWard(w)}
                        className="font-extrabold text-slate-900 hover:text-indigo-600 text-left cursor-pointer"
                      >
                        {w.name} ({w.code})
                      </button>
                      <span className="block text-[10px] text-slate-400">{w.totalVoters.toLocaleString()} registered voters</span>
                    </td>

                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        isHot ? 'bg-emerald-100 text-emerald-800' :
                        isCold ? 'bg-rose-100 text-rose-800 font-black animate-pulse' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {w.category}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-2">
                        <span className="font-black text-slate-800">{w.coverageRate}%</span>
                        <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isCold ? 'bg-rose-500' : isHot ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${w.coverageRate}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500">{w.contactedVoters.toLocaleString()} contacted</span>
                    </td>

                    <td className="py-3 px-3">
                      <strong className={`font-black ${w.supportRate >= 60 ? 'text-emerald-700' : 'text-slate-700'}`}>
                        {w.supportRate}%
                      </strong>
                      <span className="block text-[10px] text-slate-400">{w.supporterCount.toLocaleString()} supporters</span>
                    </td>

                    <td className="py-3 px-3">
                      <span className="font-extrabold text-blue-600">{w.activeVolunteers}</span>
                      <span className="text-[10px] text-slate-400 block">{w.lastInteractionTime}</span>
                    </td>

                    <td className="py-3 px-3 font-semibold text-slate-700">
                      {w.doorsKnocked.toLocaleString()}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-black text-slate-800">{w.engagementScore}/100</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right">
                      {isCold ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDispatchTargetWard(w);
                            setDispatchModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-lg text-[11px] shadow-xs cursor-pointer"
                        >
                          Reinforce
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedWard(w)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] cursor-pointer"
                        >
                          Inspect
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DISPATCH REINFORCEMENT MODAL                                              */}
      {/* ========================================================================= */}
      {dispatchModalOpen && dispatchTargetWard && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scaleUp text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Reallocate Field Volunteers</h3>
                  <p className="text-[11px] text-slate-500">Deploy extra canvassers to low-engagement zone</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDispatchModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
              <span className="text-slate-500 font-semibold block text-[11px]">Target Sector:</span>
              <div className="font-black text-sm text-slate-900">
                {dispatchTargetWard.name} ({dispatchTargetWard.code})
              </div>
              <div className="text-rose-600 font-bold text-[11px]">
                Current Coverage: {dispatchTargetWard.coverageRate}% • Active Staff: {dispatchTargetWard.activeVolunteers}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block">Number of Volunteers to Deploy:</label>
              <div className="flex items-center space-x-2">
                {[2, 4, 6, 8, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setDispatchVolunteersCount(num)}
                    className={`flex-1 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer ${
                      dispatchVolunteersCount === num
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    +{num}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-indigo-50 text-indigo-900 rounded-xl text-[11px] space-y-1">
              <strong className="block font-bold">Projected Outcome:</strong>
              <p>
                Adding {dispatchVolunteersCount} volunteers will increase daily door-to-door touchpoints by approx.{' '}
                {dispatchVolunteersCount * 35} voters/day, elevating {dispatchTargetWard.name} out of coldspot status within 48 hours.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDispatchModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDispatch}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl cursor-pointer"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Ground Dispatch & Rebalancing Modal */}
      <FieldAiDispatchBalancingModal
        isOpen={showAiDispatchModal}
        onClose={() => setShowAiDispatchModal(false)}
        wards={wards}
        onApplyRebalance={(recs) => {
          setDispatchSuccessToast(`AI Auto-Balancing applied across selected wards.`);
          setTimeout(() => setDispatchSuccessToast(''), 4000);
        }}
      />

      {/* Comparative Booth Benchmark Matrix Modal */}
      <ComparativeBoothBenchmarkModal
        isOpen={showBenchmarkModal}
        onClose={() => setShowBenchmarkModal(false)}
        allBooths={booths}
      />

      {/* Offline Sync & Mesh Queue Inspector Modal */}
      <OfflineSyncQueueInspectorModal
        isOpen={showOfflineSyncModal}
        onClose={() => setShowOfflineSyncModal(false)}
      />

      {/* Ground Voice Memo & Micro-Audio Telemetry Modal */}
      <GroundVoiceMemoTelemetryModal
        isOpen={showVoiceMemoModal}
        onClose={() => setShowVoiceMemoModal(false)}
      />

    </div>
  );
}
