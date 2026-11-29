import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Users,
  Flame,
  AlertTriangle,
  Radio,
  RefreshCw,
  Search,
  CheckCircle2,
  Layers,
  Sparkles,
  TrendingUp,
  Send,
  Phone,
  Compass,
  Download,
  ShieldAlert,
  Footprints,
  PhoneCall,
  X,
  GitCompare,
  WifiOff,
  Mic,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Lock,
  ArrowUpDown
} from 'lucide-react';
import FieldTelemetryD3Map from './FieldTelemetryD3Map';
import FieldAiDispatchBalancingModal from './FieldAiDispatchBalancingModal';
import ComparativeBoothBenchmarkModal from './ComparativeBoothBenchmarkModal';
import OfflineSyncQueueInspectorModal from './OfflineSyncQueueInspectorModal';
import GroundVoiceMemoTelemetryModal from './GroundVoiceMemoTelemetryModal';
import {
  fetchFieldTelemetrySummary,
  fetchFieldTelemetryMap,
  fetchFieldTelemetrySectors,
  dispatchFieldVolunteer,
  downloadFieldTelemetryCsv
} from '../../services/telemetryService';
import { fetchRealtimeStreamUrl } from '../../services/campaignSurveysAlertsService.js';

export function FieldTelemetryDashboard({
  embeddedMode = false,
  scopedCandidateId = null,
  scopedConstituencyName = '',
  scopedAssignmentLabel = '',
  onNavigateToTasks
}) {
  // Core server-backed datasets
  const [summaryData, setSummaryData] = useState(null);
  const [mapData, setMapData] = useState({
    constituencyName: scopedConstituencyName || 'Constituency',
    wards: [],
    booths: [],
    volunteers: [],
    eligibleVolunteers: [],
    interactionPoints: [],
    recentInteractions: [],
    geoCoverage: null,
    lastUpdatedAt: null
  });
  const [sectorData, setSectorData] = useState({
    rows: [],
    pagination: { page: 1, pageSize: 10, totalRecords: 0, totalPages: 1, startRecord: 0, endRecord: 0 },
    tierCounts: { all: 0, hotspot: 0, moderate: 0, coldspot: 0 }
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isMatrixLoading, setIsMatrixLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // Filters & Pagination
  const [selectedCampaignId, setSelectedCampaignId] = useState('All');
  const [selectedConstituency, setSelectedConstituency] = useState('All');
  const [timeWindow, setTimeWindow] = useState('campaign');
  const [selectedTierFilter, setSelectedTierFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Map Layers
  const [activeLayerMode, setActiveLayerMode] = useState('activity');
  const [layerVisibility, setLayerVisibility] = useState({
    wards: true,
    heatmap: true,
    interactions: true,
    volunteers: true,
    booths: true
  });

  // Modals & Inspection Drawer
  const [showAiDispatchModal, setShowAiDispatchModal] = useState(false);
  const [showBenchmarkModal, setShowBenchmarkModal] = useState(false);
  const [showOfflineSyncModal, setShowOfflineSyncModal] = useState(false);
  const [showVoiceMemoModal, setShowVoiceMemoModal] = useState(false);
  const [selectedWard, setSelectedWard] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);

  // Dispatch Modal State
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchTargetWard, setDispatchTargetWard] = useState(null);
  const [selectedDispatchVolunteerIds, setSelectedDispatchVolunteerIds] = useState([]);
  const [dispatchPriority, setDispatchPriority] = useState('High');
  const [dispatchInstructions, setDispatchInstructions] = useState('Coldspot Door-to-Door Reinforcement');
  const [isDispatching, setIsDispatching] = useState(false);
  const [toastMessage, setToastMessage] = useState({ type: 'success', text: '' });

  const showToast = (text, type = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage({ type: 'success', text: '' }), 4500);
  };

  // Debounce search input cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset pagination to page 1 when filters/search/pageSize change
  useEffect(() => {
    setPage(1);
  }, [selectedCampaignId, selectedConstituency, timeWindow, selectedTierFilter, debouncedSearch, pageSize, sortBy, sortDir]);

  const buildScopeQueryParams = useCallback(() => {
    const params = { timeWindow };
    if (scopedCandidateId) params.candidateId = scopedCandidateId;
    if (selectedCampaignId && selectedCampaignId !== 'All') params.campaignId = selectedCampaignId;
    if (selectedConstituency && selectedConstituency !== 'All') params.constituency = selectedConstituency;
    return params;
  }, [scopedCandidateId, selectedCampaignId, selectedConstituency, timeWindow]);

  const loadSummaryAndMap = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    setLoadError(null);
    try {
      const scopeParams = buildScopeQueryParams();
      const [sumRes, mapRes] = await Promise.all([
        fetchFieldTelemetrySummary(scopeParams),
        fetchFieldTelemetryMap({
          ...scopeParams,
          search: debouncedSearch,
          engagementTier: selectedTierFilter
        })
      ]);
      setSummaryData(sumRes);
      setMapData(mapRes);
    } catch (err) {
      setLoadError(err.message || 'Failed to load Field Telemetry data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [buildScopeQueryParams, debouncedSearch, selectedTierFilter]);

  const loadMatrixPage = useCallback(async () => {
    setIsMatrixLoading(true);
    try {
      const scopeParams = buildScopeQueryParams();
      const res = await fetchFieldTelemetrySectors({
        ...scopeParams,
        page,
        pageSize,
        search: debouncedSearch,
        engagementTier: selectedTierFilter,
        sortBy,
        sortDir
      });
      setSectorData(res);
    } catch (err) {
      setLoadError(err.message || 'Failed to load sector telemetry matrix.');
    } finally {
      setIsMatrixLoading(false);
    }
  }, [buildScopeQueryParams, page, pageSize, debouncedSearch, selectedTierFilter, sortBy, sortDir]);

  useEffect(() => {
    loadSummaryAndMap();
  }, [loadSummaryAndMap]);

  useEffect(() => {
    loadMatrixPage();
  }, [loadMatrixPage]);

  // Real-time SSE listener for telemetry & canvass events
  useEffect(() => {
    let es = null;
    let active = true;
    (async () => {
      try {
        const streamUrl = await fetchRealtimeStreamUrl();
        if (!active || !streamUrl) return;
        es = new EventSource(streamUrl);
        const onEvent = () => {
          if (!active) return;
          loadSummaryAndMap({ silent: true });
          loadMatrixPage();
        };
        es.addEventListener('TELEMETRY_UPDATED', onEvent);
        es.addEventListener('FIELD_ACTIVITY_RECORDED', onEvent);
        es.addEventListener('CAMPAIGN_ALERT', onEvent);
      } catch (_) {}
    })();
    return () => {
      active = false;
      if (es) es.close();
    };
  }, [loadSummaryAndMap, loadMatrixPage]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    loadSummaryAndMap({ silent: true });
    loadMatrixPage();
  };

  const handleToggleSort = (column) => {
    if (sortBy === column) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
  };

  const handleOpenReinforceModal = (ward) => {
    setDispatchTargetWard(ward);
    const eligible = mapData.eligibleVolunteers || [];
    const defaultIds = eligible.slice(0, Math.min(2, eligible.length)).map(v => v.id);
    setSelectedDispatchVolunteerIds(defaultIds);
    setDispatchPriority('High');
    setDispatchInstructions(`Reinforce ${ward.name} (${ward.code}) door-to-door coverage`);
    setDispatchModalOpen(true);
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchTargetWard) return;
    if (selectedDispatchVolunteerIds.length === 0) {
      showToast('Select at least one volunteer in scope to dispatch.', 'error');
      return;
    }

    setIsDispatching(true);
    try {
      const res = await dispatchFieldVolunteer({
        ...buildScopeQueryParams(),
        targetWardId: dispatchTargetWard.id,
        targetWardName: dispatchTargetWard.name,
        volunteerIds: selectedDispatchVolunteerIds,
        priority: dispatchPriority,
        instructions: dispatchInstructions
      });
      showToast(res.message || `Dispatched ${selectedDispatchVolunteerIds.length} volunteer(s) to ${dispatchTargetWard.name}.`);
      setDispatchModalOpen(false);
      await Promise.all([loadSummaryAndMap({ silent: true }), loadMatrixPage()]);
    } catch (err) {
      showToast(err.message || 'Volunteer dispatch failed.', 'error');
    } finally {
      setIsDispatching(false);
    }
  };

  const handleExportTelemetry = async () => {
    setIsExporting(true);
    try {
      await downloadFieldTelemetryCsv({
        ...buildScopeQueryParams(),
        search: debouncedSearch,
        engagementTier: selectedTierFilter,
        sortBy,
        sortDir
      });
      showToast('Exported complete filtered telemetry dataset to CSV.');
    } catch (err) {
      showToast(err.message || 'CSV export failed.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const kpis = summaryData?.kpis || {
    totalRegisteredVoters: 0,
    totalContactedVoters: 0,
    overallCoverageRate: 0,
    totalSupporters: 0,
    overallSupportRate: 0,
    assignedVolunteersCount: 0,
    liveBeaconsCount: 0,
    staleBeaconsCount: 0,
    doorsKnockedTotal: 0,
    callsMadeTotal: 0,
    hotspotsCount: 0,
    coldspotsCount: 0,
    lastUpdatedAt: null
  };

  const scopeInfo = summaryData?.scopeInfo || {};
  const filterOptions = summaryData?.filterOptions || null;
  const tacticalRecommendations = summaryData?.tacticalRecommendations || [];
  const voiceMemos = summaryData?.voiceMemos || [];
  const pendingSyncSubmissions = summaryData?.pendingSyncSubmissions || [];
  const pagination = sectorData?.pagination || { page: 1, pageSize: 10, totalRecords: 0, totalPages: 1, startRecord: 0, endRecord: 0 };
  const tierCounts = sectorData?.tierCounts || { all: 0, hotspot: 0, moderate: 0, coldspot: 0 };
  const matrixRows = sectorData?.rows || [];
  const displayConstituency = scopeInfo.constituencyName || mapData.constituencyName || scopedConstituencyName || 'Authorized Constituency';

  return (
    <div className="space-y-6 text-slate-800 font-sans pb-10">
      {toastMessage.text && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-2xl shadow-2xl border flex items-center space-x-2.5 ${
          toastMessage.type === 'error'
            ? 'bg-rose-950 text-white border-rose-500'
            : 'bg-emerald-900 text-white border-emerald-500'
        }`}>
          <CheckCircle2 className={`w-5 h-5 shrink-0 ${toastMessage.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`} />
          <span className="text-xs font-bold">{toastMessage.text}</span>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-2xl shadow-lg border border-indigo-400/30">
              <Radio className="w-7 h-7 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-white">
                  Field Telemetry & Geospatial Map
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  D3.js Live Heatmap
                </span>
                {scopeInfo.isLockedScope && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>{scopedAssignmentLabel || scopeInfo.operationalScopeLabel || 'Locked Campaign Scope'}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                PostgreSQL-backed visualization of voter interactions, canvassing density, and volunteer movement across <strong className="text-slate-200">{displayConstituency}</strong>.
                {kpis.lastUpdatedAt && (
                  <span className="ml-2 text-slate-500">
                    Last Telemetry: {new Date(kpis.lastUpdatedAt).toLocaleString()}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAiDispatchModal(true)}
              className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-extrabold rounded-xl text-xs flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
              <span>Tactical Dispatch</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBenchmarkModal(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5 text-indigo-400" />
              <span>Compare Booths</span>
            </button>

            <button
              type="button"
              onClick={() => setShowOfflineSyncModal(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span>Sync Queue ({pendingSyncSubmissions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowVoiceMemoModal(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Voice Notes ({voiceMemos.length})</span>
            </button>

            <button
              type="button"
              onClick={handleExportTelemetry}
              disabled={isExporting}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          </div>
        </div>

        {/* Role-aware scope filters */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {!scopeInfo.isLockedScope && filterOptions ? (
              <>
                <select
                  aria-label="Campaign Scope Filter"
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="All">All Authorized Campaigns ({filterOptions.campaigns?.length || 0})</option>
                  {(filterOptions.campaigns || []).map(c => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.candidateName ? `— ${c.candidateName}` : ''}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Constituency Filter"
                  value={selectedConstituency}
                  onChange={(e) => setSelectedConstituency(e.target.value)}
                  className="bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="All">All Constituencies ({filterOptions.constituencies?.length || 0})</option>
                  {(filterOptions.constituencies || []).map(a => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <div className="px-3 py-1.5 bg-slate-800/80 border border-slate-700 rounded-xl text-slate-300 font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-400" />
                <span>Isolated Scope: <strong className="text-white">{scopeInfo.operationalScopeLabel || displayConstituency}</strong></span>
              </div>
            )}

            <select
              aria-label="Time Window"
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value)}
              className="bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            >
              <option value="campaign">Full Campaign Window</option>
              <option value="week">Last 7 Days</option>
              <option value="48h">Last 48 Hours</option>
              <option value="today">Today</option>
            </select>
          </div>

          {!embeddedMode && (
            <span className="text-[11px] text-slate-400 font-medium">
              Active Sectors: <strong className="text-white">{kpis.totalWards || 0} Wards</strong> • <strong className="text-white">{kpis.totalBooths || 0} Booths</strong>
            </span>
          )}
        </div>
      </div>

      {loadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* TELEMETRY KPI TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Field Coverage</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-slate-900">{Number(kpis.overallCoverageRate || 0).toFixed(1)}%</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {Number(kpis.totalContactedVoters || 0).toLocaleString()} of {Number(kpis.totalRegisteredVoters || 0).toLocaleString()} voters
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Active Volunteers</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-black text-blue-600">{kpis.assignedVolunteersCount ?? 0}</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {kpis.liveBeaconsCount ?? 0} Live GPS • {kpis.staleBeaconsCount ?? 0} Stale
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Support Ratio</span>
            <Sparkles className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600">{Number(kpis.overallSupportRate || 0).toFixed(1)}%</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {Number(kpis.totalSupporters || 0).toLocaleString()} confirmed supporters
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">Doors Knocked</span>
            <Footprints className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-black text-indigo-600">{Number(kpis.doorsKnockedTotal || 0).toLocaleString()}</div>
          <div className="text-[10px] text-slate-500 font-medium">
            {Number(kpis.callsMadeTotal || 0).toLocaleString()} outreach calls logged
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold">High Hotspots</span>
            <Flame className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600">{kpis.hotspotsCount ?? 0} Wards</div>
          <div className="text-[10px] text-slate-500 font-medium">
            Strongholds ≥65% coverage
          </div>
        </div>

        <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-[11px] font-black">Coldspots Alert</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-black text-rose-700">{kpis.coldspotsCount ?? 0} Wards</div>
          <div className="text-[10px] text-rose-600 font-bold">
            Under-canvassed (&lt;30% or 0 vol)
          </div>
        </div>
      </div>

      {/* MAP LAYER SELECTOR & FILTER TOOLBAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="font-extrabold text-slate-400 uppercase text-[10px] mr-1 flex items-center space-x-1 shrink-0">
            <Layers className="w-3.5 h-3.5" />
            <span>Heatmap Mode:</span>
          </span>

          {[
            { id: 'activity', label: 'Activity & Engagement', activeClass: 'bg-slate-900 text-white' },
            { id: 'volunteers', label: 'Volunteer Density', activeClass: 'bg-indigo-600 text-white' },
            { id: 'sentiment', label: 'Voter Sentiment %', activeClass: 'bg-emerald-600 text-white' },
            { id: 'coverage', label: 'Voter Contact Rate', activeClass: 'bg-blue-600 text-white' }
          ].map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveLayerMode(m.id)}
              className={`px-3 py-1.5 rounded-xl font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                activeLayerMode === m.id ? `${m.activeClass} shadow-xs` : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="text-slate-400 font-bold">Layers:</span>
          {[
            { key: 'heatmap', label: 'Heat Gradients' },
            { key: 'volunteers', label: 'Volunteers GPS' },
            { key: 'booths', label: 'Booths' },
            { key: 'interactions', label: 'Interactions' }
          ].map(l => (
            <label key={l.key} className="flex items-center space-x-1 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={layerVisibility[l.key]}
                onChange={(e) => setLayerVisibility({ ...layerVisibility, [l.key]: e.target.checked })}
                className="rounded text-indigo-600"
              />
              <span>{l.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* MAIN TWO-COLUMN LAYOUT: D3 MAP STAGE + DETAIL DRILLDOWN DRAWER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {isLoading ? (
            <div className="h-[520px] rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-300 text-xs font-bold">
              <RefreshCw className="w-5 h-5 animate-spin mr-2 text-indigo-400" />
              Loading Geospatial Telemetry...
            </div>
          ) : (
            <FieldTelemetryD3Map
              wards={mapData.wards || []}
              booths={mapData.booths || []}
              volunteers={mapData.volunteers || []}
              interactionPoints={mapData.interactionPoints || []}
              geoCoverage={mapData.geoCoverage || null}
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
              constituencyName={displayConstituency}
            />
          )}

          {/* Zone Filter Tabs & Search */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-1">Zone Filter:</span>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({tierCounts.all})
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('hotspot')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'hotspot' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                Hotspots ({tierCounts.hotspot})
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('moderate')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'moderate' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                Moderate ({tierCounts.moderate})
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('coldspot')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  selectedTierFilter === 'coldspot' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                Coldspots ({tierCounts.coldspot})
              </button>
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                aria-label="Search sector or issue"
                placeholder="Search ward, code, AC..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Sector Explorer & Live Voter Interaction Stream */}
        <div className="lg:col-span-5 space-y-4">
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
                  <p className="text-xs text-slate-500 font-medium">
                    {selectedWard.acName ? `${selectedWard.acName} • ` : ''}Status: {selectedWard.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWard(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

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
                  <span>{Number(selectedWard.contactedVoters || 0).toLocaleString()} contacted</span>
                  <span>{Number(selectedWard.totalVoters || 0).toLocaleString()} total registered</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
                  <span className="text-emerald-700 block font-bold text-[10px] uppercase">Supporters</span>
                  <strong className="text-emerald-800 text-sm font-black">{Number(selectedWard.supporterCount || 0).toLocaleString()}</strong>
                  <span className="text-[10px] text-emerald-600 block">{selectedWard.supportRate}%</span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100">
                  <span className="text-amber-700 block font-bold text-[10px] uppercase">Undecided</span>
                  <strong className="text-amber-800 text-sm font-black">{Number(selectedWard.undecidedCount || 0).toLocaleString()}</strong>
                  <span className="text-[10px] text-amber-600 block">Uncommitted</span>
                </div>
                <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
                  <span className="text-rose-700 block font-bold text-[10px] uppercase">Opposition</span>
                  <strong className="text-rose-800 text-sm font-black">{Number(selectedWard.oppositionCount || 0).toLocaleString()}</strong>
                  <span className="text-[10px] text-rose-600 block">Challenged</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Assigned Volunteers:</span>
                  <span className="font-black text-blue-600">{selectedWard.activeVolunteers} assigned ({selectedWard.liveBeacons || 0} live GPS)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl text-slate-600">
                  <div>Doors Knocked: <strong className="text-slate-800">{Number(selectedWard.doorsKnocked || 0).toLocaleString()}</strong></div>
                  <div>Calls Made: <strong className="text-slate-800">{Number(selectedWard.callsMade || 0).toLocaleString()}</strong></div>
                </div>
              </div>

              {Array.isArray(selectedWard.topIssues) && selectedWard.topIssues.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <span className="font-bold text-slate-700">Top Local Issues:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedWard.topIssues.map((issue, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-medium">
                        {issue}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleOpenReinforceModal(selectedWard)}
                  className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Deploy Reinforcements</span>
                </button>
                {onNavigateToTasks && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTasks(selectedWard.id)}
                    className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Create Tasks
                  </button>
                )}
              </div>
            </div>
          ) : selectedBooth ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-blue-100 text-blue-800">
                    Polling Booth Inspection
                  </span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">{selectedBooth.code} — {selectedBooth.name}</h3>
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

              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-700">Assigned Volunteers at this Booth:</span>
                {selectedBooth.assignedVolunteers?.length > 0 ? (
                  <div className="space-y-1">
                    {selectedBooth.assignedVolunteers.map((volName, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[11px]">
                        <span className="font-semibold text-slate-800">{volName}</span>
                        <span className="text-emerald-600 font-bold">Assigned</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No volunteer directly assigned to this station yet.</p>
                )}
              </div>
            </div>
          ) : selectedVolunteer ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-md space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white font-black flex items-center justify-center text-sm shadow-md">
                    {(selectedVolunteer.volunteerName || 'V').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{selectedVolunteer.volunteerName}</h3>
                    <p className="text-xs text-indigo-600 font-bold">
                      {selectedVolunteer.status} • {selectedVolunteer.actionType}
                    </p>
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
                  <span className="text-emerald-700 text-[10px] block">Interactions Logged</span>
                  <strong className="text-emerald-800 font-black">{selectedVolunteer.todayInteractions ?? 0}</strong>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-xl">
                <span>Doors: <strong className="text-slate-800">{selectedVolunteer.doorsKnocked ?? 0}</strong></span>
                <span>Battery: <strong className="text-slate-800">{selectedVolunteer.batteryLevel != null ? `${selectedVolunteer.batteryLevel}%` : 'N/A'}</strong></span>
                <span>Ping: <strong className="text-slate-800">{selectedVolunteer.lastPing || 'N/A'}</strong></span>
              </div>

              {selectedVolunteer.phone && (
                <a
                  href={`tel:${selectedVolunteer.phone}`}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {selectedVolunteer.volunteerName}</span>
                </a>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-md space-y-3">
              <div className="flex items-center space-x-2 text-amber-400">
                <Compass className="w-5 h-5" />
                <h4 className="font-extrabold text-sm text-white">Interactive Sector Explorer</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Click any ward node, polling booth marker, or consented volunteer GPS beacon on the map (or click <strong>Inspect</strong> on any row below) to inspect live coverage and deploy field resources.
              </p>

              {tacticalRecommendations.length > 0 ? (
                tacticalRecommendations.map(rec => (
                  <div key={rec.id} className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700 text-xs space-y-1.5">
                    <div className="text-[11px] font-bold text-emerald-400">{rec.title}</div>
                    <p className="text-[11px] text-slate-300">{rec.rationale}</p>
                  </div>
                ))
              ) : (
                <div className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700 text-xs">
                  <div className="text-[11px] font-bold text-slate-300">Scope Telemetry Balanced</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    No critical saturated-to-coldspot imbalance detected in the current filter view.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Real-time Interaction Feed Stream */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h4 className="font-black text-xs text-slate-900">Live Voter Interaction Stream</h4>
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                {(mapData.recentInteractions || []).length} Recent Logs
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
              {(mapData.recentInteractions || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No voter interaction logs recorded in this time window and campaign scope yet.
                </p>
              ) : (
                (mapData.recentInteractions || []).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-all space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center space-x-1.5 truncate">
                        {ev.type === 'doorstep' ? (
                          <Footprints className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                        <strong className="text-slate-800 font-bold truncate">{ev.volunteerName}</strong>
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-700 font-medium truncate">{ev.voterName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">{ev.time}</span>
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
                    {ev.notes && <p className="text-[11px] text-slate-600 italic line-clamp-1">{ev.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CONSTITUENCY SECTOR TELEMETRY MATRIX WITH SERVER-SIDE PAGINATION */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
              <span>Constituency Sector Telemetry Matrix</span>
              <span className="text-xs font-normal text-slate-500">
                ({pagination.totalRecords} Authorized Sectors)
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Server-paginated engagement breakdown across authorized wards with support rates, contact coverage, and assigned volunteers.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="telemetry-page-size" className="font-bold text-slate-500">
              Rows per page:
            </label>
            <select
              id="telemetry-page-size"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] font-black tracking-wider bg-slate-50">
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('name')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Ward Code & Name</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Engagement Tier</th>
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('coverageRate')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Contact Coverage</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('supportRate')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Support %</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('activeVolunteers')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Active Volunteers</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('doorsKnocked')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Doors Knocked</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button type="button" onClick={() => handleToggleSort('engagementScore')} className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                    <span>Engagement Health</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isMatrixLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 font-semibold">
                    Loading sector telemetry rows...
                  </td>
                </tr>
              ) : matrixRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 font-semibold">
                    No wards match the active search or engagement tier filters.
                  </td>
                </tr>
              ) : (
                matrixRows.map((w) => {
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
                        <span className="block text-[10px] text-slate-400">
                          {w.acName ? `${w.acName} • ` : ''}{Number(w.totalVoters || 0).toLocaleString()} registered voters
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          isHot ? 'bg-emerald-100 text-emerald-800' :
                          isCold ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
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
                        <span className="text-[10px] text-slate-500">{Number(w.contactedVoters || 0).toLocaleString()} contacted</span>
                      </td>

                      <td className="py-3 px-3">
                        <strong className={`font-black ${w.supportRate >= 60 ? 'text-emerald-700' : 'text-slate-700'}`}>
                          {w.supportRate}%
                        </strong>
                        <span className="block text-[10px] text-slate-400">{Number(w.supporterCount || 0).toLocaleString()} supporters</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-extrabold text-blue-600">{w.activeVolunteers}</span>
                        <span className="text-[10px] text-slate-400 block">
                          {w.lastInteractionTime ? new Date(w.lastInteractionTime).toLocaleDateString() : 'No recent ping'}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-semibold text-slate-700">
                        {Number(w.doorsKnocked || 0).toLocaleString()}
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-black text-slate-800">{w.engagementScore}/100</span>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedWard(w)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] cursor-pointer"
                        >
                          Inspect
                        </button>
                        {isCold && (
                          <button
                            type="button"
                            onClick={() => handleOpenReinforceModal(w)}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-lg text-[11px] shadow-xs cursor-pointer"
                          >
                            Reinforce
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SERVER-SIDE PAGINATION CONTROLS */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{pagination.startRecord}–{pagination.endRecord}</strong> of{' '}
            <strong className="text-slate-900">{pagination.totalRecords}</strong> records
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={pagination.page <= 1}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
              <span>First</span>
            </button>
            <button
              type="button"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-3 py-1.5 font-extrabold text-slate-800 bg-slate-100 rounded-lg">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
              disabled={pagination.page >= pagination.totalPages}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPage(pagination.totalPages)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Last</span>
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* REAL VOLUNTEER REINFORCEMENT DISPATCH MODAL */}
      {dispatchModalOpen && dispatchTargetWard && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Dispatch Authorized Field Volunteers</h3>
                  <p className="text-[11px] text-slate-500">Persists territory reassignment to PostgreSQL</p>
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
              <label className="font-bold text-slate-700 block">
                Select Authorized Volunteers ({selectedDispatchVolunteerIds.length} selected):
              </label>
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1 bg-slate-50">
                {(mapData.eligibleVolunteers || []).length === 0 ? (
                  <p className="text-slate-500 p-2">No active volunteers available inside this campaign scope.</p>
                ) : (
                  (mapData.eligibleVolunteers || []).map(v => {
                    const checked = selectedDispatchVolunteerIds.includes(v.id);
                    return (
                      <label key={v.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedDispatchVolunteerIds(prev =>
                                prev.includes(v.id) ? prev.filter(id => id !== v.id) : [...prev, v.id]
                              )
                            }
                            className="rounded text-indigo-600"
                          />
                          <span className="font-bold text-slate-900">{v.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-500">{v.ward || v.assignedBooth || 'Unassigned'}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Priority:</label>
                <select
                  value={dispatchPriority}
                  onChange={(e) => setDispatchPriority(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800"
                >
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Instructions:</label>
                <input
                  type="text"
                  value={dispatchInstructions}
                  onChange={(e) => setDispatchInstructions(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800"
                />
              </div>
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
                disabled={isDispatching || selectedDispatchVolunteerIds.length === 0}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black rounded-xl cursor-pointer"
              >
                {isDispatching ? 'Dispatching...' : 'Confirm Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXTENSION MODALS */}
      <FieldAiDispatchBalancingModal
        isOpen={showAiDispatchModal}
        onClose={() => setShowAiDispatchModal(false)}
        wards={mapData.wards || []}
        tacticalRecommendations={tacticalRecommendations}
        eligibleVolunteers={mapData.eligibleVolunteers || []}
        onApplyRebalance={async (payload) => {
          await dispatchFieldVolunteer({ ...buildScopeQueryParams(), ...payload });
          await Promise.all([loadSummaryAndMap({ silent: true }), loadMatrixPage()]);
        }}
      />

      <ComparativeBoothBenchmarkModal
        isOpen={showBenchmarkModal}
        onClose={() => setShowBenchmarkModal(false)}
        allBooths={mapData.booths || []}
      />

      <OfflineSyncQueueInspectorModal
        isOpen={showOfflineSyncModal}
        onClose={() => setShowOfflineSyncModal(false)}
        pendingSubmissions={pendingSyncSubmissions}
        onRefresh={() => loadSummaryAndMap({ silent: true })}
      />

      <GroundVoiceMemoTelemetryModal
        isOpen={showVoiceMemoModal}
        onClose={() => setShowVoiceMemoModal(false)}
        voiceMemos={voiceMemos}
      />
    </div>
  );
}

export default FieldTelemetryDashboard;
