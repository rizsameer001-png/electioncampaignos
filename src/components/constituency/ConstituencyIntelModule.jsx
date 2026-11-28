import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapPin,
  Search,
  Plus,
  Trash2,
  Edit,
  Upload,
  RefreshCw,
  Download,
  CheckCircle2,
  AlertCircle,
  Zap,
  X,
  FileText,
  Compass,
  Vote,
  FileSpreadsheet,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertTriangle,
  ShieldAlert,
  CheckSquare,
  RotateCcw,
  Check,
  ZoomIn,
  ZoomOut,
  History,
  Layers,
  Lock
} from 'lucide-react';
import {
  getConstituenciesApi,
  getConstituencyFiltersApi,
  getConstituencyGisApi,
  getConstituencyImportHistoryApi,
  downloadConstituencyTemplateApi,
  downloadConstituencyReportApi,
  createConstituencyApi,
  updateConstituencyApi,
  deleteConstituencyApi,
  bulkDeleteConstituenciesApi,
  bulkUploadConstituenciesApi,
  clearConstituenciesCacheApi
} from '../../services/api';
import {
  parseConstituencyFile,
  parseConstituencyCsvText,
  exportConstituenciesToCsv,
  exportConstituenciesToXlsx,
  downloadFailedRowsCsv
} from '../../services/constituencyService';
import { useAuth } from '../../context/AuthContext.jsx';
import * as d3 from 'd3';
import VotersManagementModule from '../voters/VotersManagementModule';

const fmtNum = (val) => {
  if (val === null || val === undefined || val === '') return 'Unavailable';
  const n = Number(val);
  return Number.isFinite(n) ? n.toLocaleString() : 'Unavailable';
};

const fmtPct = (val) => {
  if (val === null || val === undefined || val === '') return 'Unavailable';
  const n = Number(val);
  return Number.isFinite(n) ? `${n}%` : 'Unavailable';
};

const fmtText = (val) => {
  if (val === null || val === undefined) return 'Unavailable';
  const s = String(val).trim();
  return s ? s : 'Unavailable';
};

const pctWidth = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(100, n);
};

const formatIssuesText = (issues) => {
  if (Array.isArray(issues)) return issues.length > 0 ? issues.join(', ') : 'Unavailable';
  if (typeof issues === 'string' && issues.trim()) return issues.trim();
  return 'Unavailable';
};

const parseNullableInt = (val) => {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const n = parseInt(String(val).trim(), 10);
  return Number.isFinite(n) ? n : null;
};

const parseNullableFloat = (val) => {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const n = parseFloat(String(val).trim());
  return Number.isFinite(n) ? n : null;
};

function RealConstituencyGisMap({ constituency }) {
  const svgRef = useRef(null);
  const zoomBehaviorRef = useRef(null);
  const [gisData, setGisData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gisError, setGisError] = useState('');
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [showBoundary, setShowBoundary] = useState(true);
  const [showWards, setShowWards] = useState(true);
  const [showBooths, setShowBooths] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadGis() {
      if (!constituency?.id) {
        setGisData(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setGisError('');
      setSelectedBooth(null);
      try {
        const res = await getConstituencyGisApi(constituency.id);
        if (!mounted) return;
        setGisData(res);
      } catch (err) {
        if (!mounted) return;
        setGisError(err.message || 'Unable to load GIS data for this constituency.');
        setGisData(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadGis();
    return () => {
      mounted = false;
    };
  }, [constituency?.id]);

  const width = 640;
  const height = 360;

  const booths = useMemo(() => {
    const raw = Array.isArray(gisData?.booths) ? gisData.booths : [];
    return raw.map((b) => ({
      id: b.id || `bth-${b.boothNumber || b.boothCode || Math.random()}`,
      boothNo: String(b.boothNumber || b.boothCode || ''),
      name: b.name || `Booth #${b.boothNumber || b.boothCode || ''}`,
      buildingName: b.buildingName || '',
      wardName: b.wardName || 'Unmapped Ward',
      electors: b.totalVoters !== null && b.totalVoters !== undefined ? Number(b.totalVoters) : null,
      lat: b.lat !== null && b.lat !== undefined ? Number(b.lat) : null,
      lng: b.lng !== null && b.lng !== undefined ? Number(b.lng) : null,
      isSensitive: Boolean(b.isSensitive),
      isModelBooth: Boolean(b.isModelBooth),
      bloName: b.bloName ? String(b.bloName).trim() : 'Not Recorded',
      bloPhone: b.bloPhone ? String(b.bloPhone).trim() : 'Not Recorded'
    }));
  }, [gisData]);

  const wards = useMemo(() => (Array.isArray(gisData?.wards) ? gisData.wards : []), [gisData]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g').attr('class', 'gis-zoom-root');
    const zoom = d3.zoom()
      .scaleExtent([0.8, 6])
      .on('zoom', (event) => g.attr('transform', event.transform));
    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    g.append('rect')
      .attr('width', width * 3)
      .attr('height', height * 3)
      .attr('x', -width)
      .attr('y', -height)
      .attr('fill', '#090d16');

    const validBooths = booths.filter(
      (b) => b.lat !== null && b.lng !== null && Number.isFinite(b.lat) && Number.isFinite(b.lng)
    );
    const hasGeoBoundary = Boolean(gisData?.boundaryAvailable && gisData?.boundaryGeoJson);

    if (!hasGeoBoundary && validBooths.length === 0) {
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 - 10)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8')
        .attr('font-size', '12.5px')
        .attr('font-weight', 'bold')
        .text(gisData?.boundaryMessage || 'GIS boundary data is not available for this geographic scope.');

      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 + 14)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748b')
        .attr('font-size', '11px')
        .text(`No coordinate polygons or geocoded polling stations recorded in PostgreSQL for ${constituency?.name || 'this scope'}.`);
      return;
    }

    const pad = 42;
    let projectPoint = null;

    if (hasGeoBoundary) {
      try {
        const geo = gisData.boundaryGeoJson;
        const featureObj = geo.type === 'FeatureCollection' || geo.type === 'Feature'
          ? geo
          : { type: 'Feature', geometry: geo, properties: {} };
        const projection = d3.geoMercator().fitExtent([[pad, pad], [width - pad, height - pad]], featureObj);
        const geoPath = d3.geoPath().projection(projection);

        if (showBoundary) {
          g.append('path')
            .datum(featureObj)
            .attr('d', geoPath)
            .attr('fill', 'rgba(37, 99, 235, 0.14)')
            .attr('stroke', '#38bdf8')
            .attr('stroke-width', 1.8);
        }
        projectPoint = (lng, lat) => projection([lng, lat]);
      } catch (_) {
        projectPoint = null;
      }
    }

    if (!projectPoint && validBooths.length > 0) {
      const lngExtent = d3.extent(validBooths, (b) => b.lng);
      const latExtent = d3.extent(validBooths, (b) => b.lat);
      const lngSpan = Math.max(0.01, (lngExtent[1] - lngExtent[0]) * 0.15);
      const latSpan = Math.max(0.01, (latExtent[1] - latExtent[0]) * 0.15);
      const xScale = d3.scaleLinear()
        .domain([lngExtent[0] - lngSpan, lngExtent[1] + lngSpan])
        .range([pad, width - pad]);
      const yScale = d3.scaleLinear()
        .domain([latExtent[1] + latSpan, latExtent[0] - latSpan])
        .range([pad, height - pad]);
      projectPoint = (lng, lat) => [xScale(lng), yScale(lat)];
    }

    if (projectPoint && showWards) {
      const wardGroups = new Map();
      validBooths.forEach((b) => {
        if (!wardGroups.has(b.wardName)) wardGroups.set(b.wardName, []);
        wardGroups.get(b.wardName).push(b);
      });
      wardGroups.forEach((list, wName) => {
        const pts = list.map((b) => projectPoint(b.lng, b.lat)).filter(Boolean);
        if (pts.length === 0) return;
        const cx = d3.mean(pts, (p) => p[0]);
        const cy = d3.mean(pts, (p) => p[1]);
        g.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', Math.max(22, Math.min(48, pts.length * 8)))
          .attr('fill', 'rgba(14, 165, 233, 0.08)')
          .attr('stroke', 'rgba(56, 189, 248, 0.45)')
          .attr('stroke-dasharray', '4,3');
        g.append('text')
          .attr('x', cx)
          .attr('y', cy - 12)
          .attr('text-anchor', 'middle')
          .attr('fill', '#bae6fd')
          .attr('font-size', '9px')
          .attr('font-weight', 'bold')
          .text(wName);
      });
    }

    if (projectPoint && showBooths) {
      validBooths.forEach((b) => {
        const pt = projectPoint(b.lng, b.lat);
        if (!pt) return;
        const [bx, by] = pt;

        const node = g.append('g')
          .attr('class', 'booth-node cursor-pointer')
          .attr('transform', `translate(${bx}, ${by})`)
          .on('click', () => setSelectedBooth(b));

        if (b.isSensitive) {
          node.append('circle')
            .attr('r', 11)
            .attr('fill', 'rgba(239, 68, 68, 0.25)')
            .attr('stroke', '#ef4444')
            .attr('stroke-width', 1);
        }

        node.append('rect')
          .attr('x', -6)
          .attr('y', -6)
          .attr('width', 12)
          .attr('height', 12)
          .attr('rx', 3)
          .attr('fill', b.isSensitive ? '#ef4444' : '#2563eb')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 1.5);

        node.append('text')
          .attr('x', 0)
          .attr('y', 3.5)
          .attr('text-anchor', 'middle')
          .attr('fill', '#ffffff')
          .attr('font-size', '7.5px')
          .attr('font-weight', 'bold')
          .text(b.boothNo);
      });
    }
  }, [booths, gisData, constituency?.name, showBoundary, showWards, showBooths]);

  return (
    <div className="space-y-3">
      {gisError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{gisError}</span>
        </div>
      )}

      {!loading && gisData && !gisData.boundaryAvailable && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{gisData.boundaryMessage || 'GIS boundary data is not available for this geographic scope.'}</span>
        </div>
      )}

      <div className="relative w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-md">
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-white text-xs pointer-events-auto flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-blue-400" />
            <span className="font-bold">{constituency?.name} GIS Layer</span>
            <span className="text-[10px] text-slate-400">
              ({gisData?.mappedBoothsCount ?? booths.filter((b) => b.lat !== null && b.lng !== null).length} Geocoded / {gisData?.boothsCount ?? booths.length} Booths • {wards.length} Wards)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 pointer-events-auto text-xs text-white">
            <button
              type="button"
              onClick={() => setShowBoundary((v) => !v)}
              className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer ${showBoundary ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              Boundary
            </button>
            <button
              type="button"
              onClick={() => setShowWards((v) => !v)}
              className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer ${showWards ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              Wards ({wards.length})
            </button>
            <button
              type="button"
              onClick={() => setShowBooths((v) => !v)}
              className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer ${showBooths ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              Booths ({booths.length})
            </button>
            <span className="w-px h-4 bg-slate-700 mx-0.5" />
            <button
              type="button"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 1.3);
                }
              }}
              className="p-1 hover:bg-slate-800 rounded cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 0.7);
                }
              }}
              className="p-1 hover:bg-slate-800 rounded cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  d3.select(svgRef.current).transition().duration(350).call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
                }
              }}
              className="p-1 hover:bg-slate-800 rounded cursor-pointer"
              title="Reset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative w-full h-80">
          {loading && (
            <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-20 text-white text-xs font-bold space-x-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span>Loading PostgreSQL GIS Polling Booths...</span>
            </div>
          )}
          <svg
            ref={svgRef}
            className="w-full h-full block"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid meet"
          />

          <div className="absolute bottom-3 left-3 z-10 flex items-center gap-3 bg-slate-900/85 px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] text-slate-300 pointer-events-none">
            <span className="flex items-center space-x-1"><span className="w-2.5 h-2.5 rounded bg-blue-500 inline-block" /><span>Polling Station</span></span>
            <span className="flex items-center space-x-1"><span className="w-2.5 h-2.5 rounded bg-rose-500 inline-block" /><span>Sensitive Booth</span></span>
            <span className="flex items-center space-x-1"><span className="w-2.5 h-2.5 rounded-full border border-sky-400 inline-block" /><span>Ward / Boundary</span></span>
          </div>

          {selectedBooth && (
            <div className="absolute top-14 left-4 max-w-xs bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-3.5 text-white shadow-xl z-30 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-[10px] font-bold uppercase text-blue-400">Polling Station #{selectedBooth.boothNo || 'N/A'}</span>
                <button type="button" onClick={() => setSelectedBooth(null)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
              </div>
              <div className="font-bold text-sm">{selectedBooth.name}</div>
              {selectedBooth.buildingName && <div className="text-[11px] text-slate-400">{selectedBooth.buildingName}</div>}
              <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                <div>
                  <span className="text-slate-500 block">Ward:</span>
                  <span className="font-bold">{selectedBooth.wardName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Electors:</span>
                  <span className="font-bold">{fmtNum(selectedBooth.electors)}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">BLO Contact:</span>
                  <span className="font-bold text-slate-200">{selectedBooth.bloName} ({selectedBooth.bloPhone})</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const INITIAL_EMPTY_FORM = {
  customId: '',
  constituencyMP: '',
  constituencyMLA: '',
  name: '',
  state: '',
  electionType: 'Assembly',
  population: '',
  voterCount: '',
  totalBooths: '',
  pastWinnerName: '',
  pastWinnerParty: '',
  victoryMarginVotes: '',
  victoryMarginPct: '',
  literacyRate: '',
  genderRatio: '',
  urbanPct: '',
  ruralPct: '',
  youthPct: '',
  agriculturePct: '',
  workingClassPct: '',
  topKeyLocalIssues: '',
  dataSource: '',
  sourceYear: '',
  methodologyNote: ''
};

export default function ConstituencyIntelModule({
  embedded = false,
  scopedCandidateId = null,
  scopedConstituencyName = null
}) {
  const { role, currentUser, authorizedConstituency, authorizedState, hasPermission } = useAuth();
  const normRole = String(role || '').toLowerCase();
  const isSuperAdminRole = normRole === 'super_admin' || normRole === 'superadmin';
  const isCampaignManager = normRole === 'campaign_manager';
  const isCandidate = normRole === 'candidate';
  const effectiveAuthConstituency = scopedConstituencyName || authorizedConstituency || currentUser?.constituencyName || '';

  const [constituencies, setConstituencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Server scope & permissions
  const [apiPermissions, setApiPermissions] = useState({
    readOnly: !isSuperAdminRole,
    canWrite: isSuperAdminRole,
    canImport: isSuperAdminRole,
    canDelete: isSuperAdminRole,
    canClearCache: isSuperAdminRole,
    canExport: true
  });
  const [scopeStatus, setScopeStatus] = useState('ACTIVE');
  const [scopeLabel, setScopeLabel] = useState('');
  const [scopeReason, setScopeReason] = useState('');

  // Dynamic filter metadata from PostgreSQL
  const [filterMeta, setFilterMeta] = useState({ states: [], electionTypes: [], populationBounds: { min: 0, max: 0 } });

  // Cache stats from backend
  const [cacheStatus, setCacheStatus] = useState('MISS');
  const [cacheEngine, setCacheEngine] = useState('Scoped Process TTL Cache (PostgreSQL-backed)');
  const [queryTimeMs, setQueryTimeMs] = useState(0);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [autocompleteResults, setAutocompleteResults] = useState([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [stateFilter, setStateFilter] = useState('All');
  const [electionTypeFilter, setElectionTypeFilter] = useState('All');
  const [minPopulation, setMinPopulation] = useState('');
  const [maxPopulation, setMaxPopulation] = useState('');

  // Selection & Views
  const [selectedConstituency, setSelectedConstituency] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'voters', 'history', 'map', 'compare', 'admin', 'imports'
  const [comparisonList, setComparisonList] = useState([]);

  // Import batch history (SuperAdmin only)
  const [importHistory, setImportHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Admin Modal state
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_EMPTY_FORM);

  // Admin Master Data Directory Filters & Pagination
  const [adminFilterName, setAdminFilterName] = useState('');
  const [adminFilterState, setAdminFilterState] = useState('All');
  const [adminFilterMP, setAdminFilterMP] = useState('');
  const [adminFilterMLA, setAdminFilterMLA] = useState('');
  const [adminPageSize, setAdminPageSize] = useState(10);
  const [adminCurrentPage, setAdminCurrentPage] = useState(1);

  // Admin Bulk Selection & Deletion
  const [selectedAdminIds, setSelectedAdminIds] = useState([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkDeleteConfirmText, setBulkDeleteConfirmText] = useState('');
  const [bulkDeleteAcknowledged, setBulkDeleteAcknowledged] = useState(false);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  // Single Delete Modal
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeletingSingle, setIsDeletingSingle] = useState(false);

  // Bulk Upload Card (SuperAdmin only)
  const [showTopBulkForm, setShowTopBulkForm] = useState(false);
  const [bulkUploadTab, setBulkUploadTab] = useState('file'); // 'file' or 'paste'
  const [selectedUploadFile, setSelectedUploadFile] = useState(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [fileParsedRecords, setFileParsedRecords] = useState([]);
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkResult, setBulkResult] = useState(null);

  const canMutate = isSuperAdminRole && Boolean(apiPermissions?.canWrite);
  const canImportData = isSuperAdminRole && Boolean(apiPermissions?.canImport);
  const canClearCache = isSuperAdminRole && Boolean(apiPermissions?.canClearCache);
  const canViewVotersTab = isSuperAdminRole || hasPermission?.('voter_canvassing');

  // Guard activeTab if role is not SuperAdmin
  useEffect(() => {
    if (!isSuperAdminRole && (activeTab === 'admin' || activeTab === 'imports')) {
      setActiveTab('overview');
    }
  }, [isSuperAdminRole, activeTab]);

  const loadFilterOptions = async () => {
    try {
      const res = await getConstituencyFiltersApi();
      if (res?.success) {
        setFilterMeta({
          states: Array.isArray(res.states) ? res.states : [],
          electionTypes: Array.isArray(res.electionTypes) ? res.electionTypes : [],
          populationBounds: res.populationBounds || { min: 0, max: 0 }
        });
      }
    } catch (_) {
      // Non-blocking
    }
  };

  const loadImportHistory = async () => {
    if (!isSuperAdminRole) return;
    setLoadingHistory(true);
    try {
      const res = await getConstituencyImportHistoryApi();
      setImportHistory(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Failed to load import batch history');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadFilterOptions();
  }, [role, scopedCandidateId]);

  useEffect(() => {
    if (activeTab === 'imports' && isSuperAdminRole) {
      loadImportHistory();
    }
  }, [activeTab, isSuperAdminRole]);

  const fetchConstituencies = async (queryOverride) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      const q = queryOverride !== undefined ? queryOverride : searchQuery;
      if (q && q.trim().length >= 1) params.q = q.trim();
      if (stateFilter !== 'All') params.state = stateFilter;
      if (electionTypeFilter !== 'All') params.electionType = electionTypeFilter;
      if (minPopulation) params.minPop = minPopulation;
      if (maxPopulation) params.maxPop = maxPopulation;
      if (scopedCandidateId && isSuperAdminRole) params.candidateId = scopedCandidateId;

      const res = await getConstituenciesApi(params);
      const dataList = Array.isArray(res.data) ? res.data : [];

      setConstituencies(dataList);
      setCacheStatus(res.cached ? 'HIT' : 'MISS');
      if (res.cacheEngine) setCacheEngine(res.cacheEngine);
      setQueryTimeMs(res.queryTimeMs ?? 0);
      setScopeStatus(res.scopeStatus || 'ACTIVE');
      setScopeLabel(res.scopeLabel || '');
      setScopeReason(res.scopeReason || '');
      if (res.permissions) {
        setApiPermissions({
          readOnly: !isSuperAdminRole || Boolean(res.permissions.readOnly),
          canWrite: isSuperAdminRole && Boolean(res.permissions.canWrite),
          canImport: isSuperAdminRole && Boolean(res.permissions.canImport),
          canDelete: isSuperAdminRole && Boolean(res.permissions.canDelete),
          canClearCache: isSuperAdminRole && Boolean(res.permissions.canClearCache),
          canExport: Boolean(res.permissions.canExport ?? true)
        });
      }

      if (dataList.length > 0 && !selectedConstituency) {
        setSelectedConstituency(dataList[0]);
      } else if (selectedConstituency) {
        const updatedSel = dataList.find((c) => String(c.id) === String(selectedConstituency.id));
        setSelectedConstituency(updatedSel || dataList[0] || null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load constituencies');
      setConstituencies([]);
      setSelectedConstituency(null);
      if (err.code === 'MISSING_ASSIGNMENT_SCOPE' || err.status === 403) {
        setScopeStatus(err.code || 'ACCESS_DENIED');
        setScopeReason(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConstituencies();
  }, [stateFilter, electionTypeFilter, minPopulation, maxPopulation, role, scopedCandidateId]);

  const handleFileSelect = async (e) => {
    if (!canImportData) return;
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedUploadFile(file);
    setIsParsingFile(true);
    setError('');
    setBulkResult(null);

    try {
      const records = await parseConstituencyFile(file);
      setFileParsedRecords(records);
      const validCnt = records.filter((r) => r.isValid).length;
      const errCnt = records.length - validCnt;
      setSuccessMsg(`Parsed ${records.length} rows from ${file.name} (${validCnt} valid, ${errCnt} flagged for validation).`);
    } catch (err) {
      setError(`Failed to read file: ${err.message}`);
      setFileParsedRecords([]);
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleExecuteBulkImport = async () => {
    if (!canImportData) return;
    setBulkResult(null);
    setError('');

    try {
      let itemsToImport = [];
      let fileName = 'direct_csv_paste.csv';

      if (bulkUploadTab === 'file') {
        if (fileParsedRecords.length === 0) {
          setError('Please select a valid CSV or Excel file first.');
          return;
        }
        itemsToImport = fileParsedRecords;
        fileName = selectedUploadFile?.name || 'bulk_upload.csv';
      } else {
        if (!bulkCsvText.trim()) {
          setError('Please paste CSV content including the header row.');
          return;
        }
        itemsToImport = parseConstituencyCsvText(bulkCsvText);
        fileName = 'direct_csv_paste.csv';
      }

      if (itemsToImport.length === 0) {
        setError('No data rows detected in the import input.');
        return;
      }

      const res = await bulkUploadConstituenciesApi(itemsToImport, fileName);
      setBulkResult(res);

      if (res.httpStatus === 400 || res.success === false) {
        setError(res.error || res.message || `Import batch ${res.batchNumber || ''} rejected because no valid rows passed validation.`);
      } else {
        setSuccessMsg(
          `Batch ${res.batchNumber}: ${res.insertedCount ?? 0} inserted, ${res.updatedCount ?? 0} updated, ${res.duplicateCount ?? 0} duplicates skipped, ${res.errorCount ?? 0} row errors.`
        );
        setFileParsedRecords([]);
        setSelectedUploadFile(null);
        fetchConstituencies();
        loadFilterOptions();
        if (activeTab === 'imports') loadImportHistory();
      }
    } catch (err) {
      setError(err.message || 'Bulk upload failed');
    }
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      const lower = val.toLowerCase();
      const matches = constituencies.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(lower)) ||
          (c.state && c.state.toLowerCase().includes(lower)) ||
          (c.constituencyMP && c.constituencyMP.toLowerCase().includes(lower)) ||
          (c.constituencyMLA && c.constituencyMLA.toLowerCase().includes(lower))
      );
      setAutocompleteResults(matches);
      setShowAutocomplete(true);
    } else {
      setShowAutocomplete(false);
    }
  };

  const handleSelectAutocomplete = (c) => {
    setSelectedConstituency(c);
    setSearchQuery(c.name);
    setShowAutocomplete(false);
  };

  const handleClearCache = async () => {
    if (!canClearCache) return;
    try {
      const res = await clearConstituenciesCacheApi();
      setSuccessMsg(res.message || 'Constituency intelligence cache flushed successfully.');
      fetchConstituencies();
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      setError(err.message || 'Failed to clear cache');
    }
  };

  const toggleComparison = (constituency) => {
    if (comparisonList.some((c) => String(c.id) === String(constituency.id))) {
      setComparisonList(comparisonList.filter((c) => String(c.id) !== String(constituency.id)));
    } else {
      if (comparisonList.length >= 3) {
        setError('You can compare a maximum of 3 constituencies side-by-side.');
        setTimeout(() => setError(''), 3000);
        return;
      }
      setComparisonList([...comparisonList, constituency]);
    }
  };

  const handleOpenCreateModal = () => {
    if (!canMutate) return;
    setIsEditing(false);
    setEditingId(null);
    setFormData(INITIAL_EMPTY_FORM);
    setShowAdminModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEditModal = (c) => {
    if (!canMutate) return;
    setIsEditing(true);
    setEditingId(c.id);
    setFormData({
      customId: c.id ?? '',
      constituencyMP: c.constituencyMP ?? '',
      constituencyMLA: c.constituencyMLA ?? '',
      name: c.name ?? '',
      state: c.state ?? '',
      electionType: c.electionType ?? 'Assembly',
      population: c.population ?? c.totalPopulation ?? '',
      voterCount: c.voterCount ?? c.electoralVoters ?? '',
      totalBooths: c.totalBooths ?? '',
      pastWinnerName: c.pastWinnerName ?? '',
      pastWinnerParty: c.pastWinnerParty ?? '',
      victoryMarginVotes: c.victoryMarginVotes ?? '',
      victoryMarginPct: c.victoryMarginPct ?? '',
      literacyRate: c.literacyRate ?? '',
      genderRatio: c.genderRatio ?? '',
      urbanPct: c.urbanPct ?? c.urbanRuralMix?.urbanPct ?? '',
      ruralPct: c.ruralPct ?? c.urbanRuralMix?.ruralPct ?? '',
      youthPct: c.youthPct ?? '',
      agriculturePct: c.agriculturePct ?? '',
      workingClassPct: c.workingClassPct ?? '',
      topKeyLocalIssues: Array.isArray(c.topKeyLocalIssues)
        ? c.topKeyLocalIssues.join(', ')
        : (c.topKeyLocalIssues ?? ''),
      dataSource: c.dataSource ?? '',
      sourceYear: c.sourceYear ?? '',
      methodologyNote: c.methodologyNote ?? ''
    });
    setShowAdminModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveConstituency = async (e) => {
    e.preventDefault();
    if (!canMutate) return;
    setError('');

    const pop = parseNullableInt(formData.population);
    if (!formData.name.trim()) {
      setError('Validation Error: Constituency Name is required.');
      return;
    }
    if (!formData.state.trim()) {
      setError('Validation Error: State / UT is required.');
      return;
    }
    if (pop === null || pop <= 0) {
      setError('Validation Error: Total Population must be greater than 0.');
      return;
    }

    const ratio = parseNullableInt(formData.genderRatio);
    if (ratio !== null && (ratio < 800 || ratio > 1200)) {
      setError('Validation Error: Gender Ratio must be between 800 and 1200 per 1000 males.');
      return;
    }
    const lit = parseNullableFloat(formData.literacyRate);
    if (lit !== null && (lit < 0 || lit > 100)) {
      setError('Validation Error: Literacy Rate must be between 0% and 100%.');
      return;
    }

    try {
      const voters = parseNullableInt(formData.voterCount);
      const booths = parseNullableInt(formData.totalBooths);
      const marginVotes = parseNullableInt(formData.victoryMarginVotes);
      const marginPct = parseNullableFloat(formData.victoryMarginPct);
      const urban = parseNullableInt(formData.urbanPct);
      const rural = parseNullableInt(formData.ruralPct);
      const youth = parseNullableInt(formData.youthPct);
      const agri = parseNullableInt(formData.agriculturePct);
      const working = parseNullableInt(formData.workingClassPct);

      const payload = {
        ...(formData.customId?.trim() ? { id: formData.customId.trim() } : {}),
        constituencyMP: formData.constituencyMP.trim() || null,
        constituencyMLA: formData.constituencyMLA.trim() || null,
        name: formData.name.trim(),
        state: formData.state.trim(),
        electionType: formData.electionType || 'Assembly',
        population: pop,
        totalPopulation: pop,
        voterCount: voters,
        electoralVoters: voters,
        totalBooths: booths,
        pastWinnerName: formData.pastWinnerName.trim() || null,
        pastWinnerParty: formData.pastWinnerParty.trim() || null,
        victoryMarginVotes: marginVotes,
        victoryMarginPct: marginPct,
        literacyRate: lit,
        genderRatio: ratio,
        urbanPct: urban,
        ruralPct: rural,
        youthPct: youth,
        agriculturePct: agri,
        workingClassPct: working,
        topKeyLocalIssues: formData.topKeyLocalIssues,
        dataSource: formData.dataSource.trim() || null,
        sourceYear: parseNullableInt(formData.sourceYear),
        methodologyNote: formData.methodologyNote.trim() || null
      };

      if (isEditing) {
        const res = await updateConstituencyApi(editingId, payload);
        setSuccessMsg(`Constituency "${res.data.name}" updated successfully.`);
      } else {
        const res = await createConstituencyApi(payload);
        setSuccessMsg(`Constituency "${res.data.name}" created successfully.`);
      }

      setShowAdminModal(false);
      fetchConstituencies();
      loadFilterOptions();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save constituency record');
    }
  };

  const uniqueStatesList = useMemo(() => {
    const combined = new Set([
      ...(filterMeta.states || []),
      ...constituencies.map((c) => c.state).filter(Boolean)
    ]);
    return Array.from(combined).sort((a, b) => a.localeCompare(b));
  }, [filterMeta.states, constituencies]);

  const uniqueElectionTypesList = useMemo(() => {
    const combined = new Set([
      ...(filterMeta.electionTypes || []),
      ...constituencies.map((c) => c.electionType).filter(Boolean)
    ]);
    return Array.from(combined).sort((a, b) => a.localeCompare(b));
  }, [filterMeta.electionTypes, constituencies]);

  const adminFilteredConstituencies = useMemo(() => {
    return constituencies.filter((c) => {
      if (adminFilterName && adminFilterName.trim()) {
        const query = adminFilterName.trim().toLowerCase();
        if (!c.name || !c.name.toLowerCase().includes(query)) return false;
      }
      if (adminFilterState && adminFilterState !== 'All') {
        if (!c.state || c.state.toLowerCase() !== adminFilterState.trim().toLowerCase()) return false;
      }
      if (adminFilterMP && adminFilterMP.trim()) {
        const mpQuery = adminFilterMP.trim().toLowerCase();
        const mpVal = (c.constituencyMP || '').toLowerCase();
        if (!mpVal.includes(mpQuery)) return false;
      }
      if (adminFilterMLA && adminFilterMLA.trim()) {
        const mlaQuery = adminFilterMLA.trim().toLowerCase();
        const mlaVal = (c.constituencyMLA || '').toLowerCase();
        if (!mlaVal.includes(mlaQuery)) return false;
      }
      return true;
    });
  }, [constituencies, adminFilterName, adminFilterState, adminFilterMP, adminFilterMLA]);

  useEffect(() => {
    setAdminCurrentPage(1);
  }, [adminFilterName, adminFilterState, adminFilterMP, adminFilterMLA, adminPageSize]);

  const totalAdminPages = Math.max(1, Math.ceil(adminFilteredConstituencies.length / adminPageSize));
  const validAdminCurrentPage = Math.min(Math.max(1, adminCurrentPage), totalAdminPages);
  const adminStartIndex = (validAdminCurrentPage - 1) * adminPageSize;
  const adminEndIndex = Math.min(adminStartIndex + adminPageSize, adminFilteredConstituencies.length);
  const paginatedAdminConstituencies = adminFilteredConstituencies.slice(adminStartIndex, adminEndIndex);

  const handleToggleSelectAllVisible = () => {
    const visibleIds = paginatedAdminConstituencies.map((c) => String(c.id));
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedAdminIds.includes(id));
    if (allVisibleSelected) {
      setSelectedAdminIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedAdminIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectedAdminIds(adminFilteredConstituencies.map((c) => String(c.id)));
  };

  const handleToggleSelectOne = (id) => {
    const strId = String(id);
    setSelectedAdminIds((prev) =>
      prev.includes(strId) ? prev.filter((i) => i !== strId) : [...prev, strId]
    );
  };

  const handleClearSelection = () => setSelectedAdminIds([]);

  const handleResetAdminFilters = () => {
    setAdminFilterName('');
    setAdminFilterState('All');
    setAdminFilterMP('');
    setAdminFilterMLA('');
    setAdminCurrentPage(1);
  };

  const handleOpenBulkDeleteModal = () => {
    if (!canMutate || selectedAdminIds.length === 0) return;
    setBulkDeleteConfirmText('');
    setBulkDeleteAcknowledged(false);
    setShowBulkDeleteModal(true);
  };

  const handleExecuteBulkDelete = async () => {
    if (!canMutate || selectedAdminIds.length === 0) return;
    if (bulkDeleteConfirmText.trim().toUpperCase() !== 'DELETE' || !bulkDeleteAcknowledged) {
      setError('Precaution verification not satisfied. Please type DELETE and check the acknowledgement box.');
      return;
    }

    setIsDeletingBulk(true);
    setError('');
    try {
      const res = await bulkDeleteConstituenciesApi(selectedAdminIds);
      const count = res.deletedCount || selectedAdminIds.length;
      setSuccessMsg(`Permanently deleted ${count} constituency records.`);

      if (selectedConstituency && selectedAdminIds.includes(String(selectedConstituency.id))) {
        setSelectedConstituency(null);
      }

      setSelectedAdminIds([]);
      setShowBulkDeleteModal(false);
      fetchConstituencies();
      loadFilterOptions();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete selected constituencies');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleOpenSingleDeleteModal = (c) => {
    if (!canMutate) return;
    setItemToDelete(c);
  };

  const handleConfirmSingleDelete = async () => {
    if (!canMutate || !itemToDelete) return;
    setIsDeletingSingle(true);
    setError('');
    try {
      await deleteConstituencyApi(itemToDelete.id);
      setSuccessMsg(`Deleted constituency "${itemToDelete.name}".`);
      if (selectedConstituency && String(selectedConstituency.id) === String(itemToDelete.id)) {
        setSelectedConstituency(null);
      }
      setSelectedAdminIds((prev) => prev.filter((id) => String(id) !== String(itemToDelete.id)));
      setItemToDelete(null);
      fetchConstituencies();
      loadFilterOptions();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete constituency');
    } finally {
      setIsDeletingSingle(false);
    }
  };

  const handleDownloadTemplate = async (format = 'csv') => {
    setError('');
    try {
      const result = await downloadConstituencyTemplateApi(format);
      setSuccessMsg(`Downloaded blank schema template "${result.filename}".`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to download template');
    }
  };

  const handleDownloadReport = async (format = 'csv', customDataset = null, customLabel = '') => {
    setError('');
    try {
      if (customDataset && Array.isArray(customDataset)) {
        if (customDataset.length === 0) {
          setError('No constituency records available to export.');
          return;
        }
        if (format === 'xlsx') {
          const fname = `constituency_report_${customLabel || 'selection'}_${new Date().toISOString().slice(0, 10)}.xlsx`;
          exportConstituenciesToXlsx(customDataset, fname);
          setSuccessMsg(`Downloaded "${fname}" (${customDataset.length} records).`);
        } else {
          const result = exportConstituenciesToCsv(customDataset, {
            state: stateFilter,
            electionType: electionTypeFilter,
            searchQuery,
            customPrefix: `constituency_report_${customLabel || 'selection'}`
          });
          setSuccessMsg(`Downloaded "${result.filename}" (${result.recordCount} records).`);
        }
        setTimeout(() => setSuccessMsg(''), 5000);
        return;
      }

      if (activeTab === 'admin' && selectedAdminIds.length > 0) {
        const subset = constituencies.filter((c) => selectedAdminIds.includes(String(c.id)));
        return handleDownloadReport(format, subset, 'selected_admin');
      }

      if (activeTab === 'compare' && comparisonList.length > 0) {
        return handleDownloadReport(format, comparisonList, 'comparison_matrix');
      }

      const result = await downloadConstituencyReportApi({
        q: searchQuery,
        state: stateFilter,
        electionType: electionTypeFilter,
        format
      });
      setSuccessMsg(`Downloaded server-scoped ${format.toUpperCase()} report "${result.filename}".`);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      setError(err.message || 'Failed to download constituency report');
    }
  };

  const renderIssuesList = (issues) => {
    if (!issues) return <span className="text-slate-400 italic">Unavailable</span>;
    const arr = Array.isArray(issues)
      ? issues
      : typeof issues === 'string'
      ? issues.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    if (arr.length === 0) return <span className="text-slate-400 italic">Unavailable</span>;

    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {arr.map((issue, idx) => (
          <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold text-[10px] rounded-lg border border-slate-200">
            {issue}
          </span>
        ))}
      </div>
    );
  };

  const resolvedScopeTitle = scopeLabel || effectiveAuthConstituency || (selectedConstituency ? `${selectedConstituency.name}${selectedConstituency.state ? ` (${selectedConstituency.state})` : ''}` : 'Scoped Read-Only');

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className={`bg-white ${embedded ? 'p-4' : 'p-6'} rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden`}>
        <div>
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <MapPin className="w-5 h-5 text-blue-600" />
            <h1 className={`${embedded ? 'text-base' : 'text-xl'} font-extrabold text-slate-900`}>
              Constituency Intelligence Engine
            </h1>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              20-Field Intelligence Spec
            </span>
            {!isSuperAdminRole && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-full inline-flex items-center space-x-1">
                <Lock className="w-3 h-3" />
                <span>Read-Only Scoped</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isSuperAdminRole
              ? 'PostgreSQL-backed demographic profiling, MP/MLA mapping, GIS layers, bulk import batches & full CRUD governance'
              : 'Authoritative PostgreSQL constituency specs, 3-election history, GIS layer & CSV/XLSX report exports'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!isSuperAdminRole ? (
            <>
              <div className="flex items-center space-x-2 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 font-bold">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                <span>
                  Authorized Scope: <strong className="text-indigo-800">{resolvedScopeTitle}</strong>
                </span>
                <span className="px-2 py-0.5 bg-indigo-200/80 text-indigo-900 rounded-md text-[10px] uppercase font-black tracking-wider">
                  {isCampaignManager ? 'Campaign Manager Scope' : 'Candidate Scope'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleDownloadReport('csv')}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Report CSV</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('xlsx')}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-extrabold rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
                <span>Report XLSX</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Template CSV</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
                <span>Template XLSX</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                <Zap className={`w-4 h-4 ${cacheStatus === 'HIT' ? 'text-emerald-500 fill-emerald-500' : 'text-amber-500'}`} />
                <div>
                  <span className="font-bold text-slate-800">{cacheEngine}: </span>
                  <span className={cacheStatus === 'HIT' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    {cacheStatus}
                  </span>
                  <span className="text-[10px] text-slate-400 block">{queryTimeMs}ms execution time</span>
                </div>
                {canClearCache && (
                  <button
                    type="button"
                    onClick={handleClearCache}
                    title="Flush Constituency Cache Buffer"
                    className="p-1 hover:bg-slate-200 rounded text-slate-500 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {canMutate && (
                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Constituency</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDownloadReport('csv')}
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Download Report (CSV)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('xlsx')}
                className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-extrabold rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                <span>Report XLSX</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
              >
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>CSV Template</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-purple-600" />
                <span>XLSX Template</span>
              </button>

              {canImportData && (
                <button
                  type="button"
                  onClick={() => setShowTopBulkForm((v) => !v)}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{showTopBulkForm ? 'Hide Bulk Upload' : 'Bulk Data Upload'}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="cursor-pointer"><X className="w-4 h-4 text-emerald-600" /></button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="cursor-pointer"><X className="w-4 h-4 text-rose-600" /></button>
        </div>
      )}

      {/* Explicit Scope Denial / Missing Assignment Warning */}
      {(scopeStatus === 'MISSING_ASSIGNMENT_SCOPE' || scopeStatus === 'ACCESS_DENIED') && (
        <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950 flex items-start space-x-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-black text-sm text-amber-900">Constituency Scope Unavailable ({scopeStatus})</h3>
            <p className="text-amber-800">
              {scopeReason || 'No active candidate/constituency assignment is mapped to your account. Cross-tenant fallback data is disabled.'}
            </p>
          </div>
        </div>
      )}

      {/* SUPERADMIN ONLY: BULK CSV / EXCEL DATA INGESTION CARD */}
      {canImportData && showTopBulkForm && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Bulk CSV / Excel Data Ingestion (SuperAdmin)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Transactional batch import into PostgreSQL with row-level validation, duplicate detection & batch audit logging.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Blank CSV Template</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
                <span>Blank XLSX Template</span>
              </button>
            </div>
          </div>

          <div className="space-y-4 pt-1">
            <div className="flex items-center space-x-2 text-xs">
              <span className="font-extrabold text-slate-700 mr-1">Ingestion Mode:</span>
              <button
                type="button"
                onClick={() => setBulkUploadTab('file')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  bulkUploadTab === 'file' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Upload CSV / XLSX File
              </button>
              <button
                type="button"
                onClick={() => setBulkUploadTab('paste')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  bulkUploadTab === 'paste' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Direct Raw CSV Paste
              </button>
            </div>

            {bulkUploadTab === 'file' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="md:col-span-2 p-5 bg-slate-50/80 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 transition-all">
                  <Upload className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="font-bold text-slate-800">Select or Drag & Drop your CSV / Excel File</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Supported Formats: .csv, .xlsx, .xls</p>
                  </div>
                  <input
                    type="file"
                    accept=".csv, .xlsx, .xls"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="constituency-top-file-input"
                  />
                  <label
                    htmlFor="constituency-top-file-input"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl cursor-pointer shadow-2xs transition-all inline-block mt-1"
                  >
                    Browse Local File
                  </label>
                  {selectedUploadFile && (
                    <span className="text-[11px] font-extrabold text-blue-900 bg-blue-100 px-3 py-1 rounded-full mt-2">
                      {selectedUploadFile.name} ({(selectedUploadFile.size / 1024).toFixed(1)} KB)
                    </span>
                  )}
                </div>

                <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-2xl flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-xs flex items-center space-x-1.5">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Validation Summary</span>
                    </h4>
                    {isParsingFile ? (
                      <p className="text-slate-600 mt-2 font-bold animate-pulse text-[11px]">Reading file data...</p>
                    ) : fileParsedRecords.length > 0 ? (
                      <div className="mt-2 space-y-1.5">
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 font-black rounded-lg text-[11px] block w-fit">
                          {fileParsedRecords.filter((r) => r.isValid).length} Valid / {fileParsedRecords.length} Parsed Rows
                        </span>
                        {fileParsedRecords.some((r) => !r.isValid) && (
                          <span className="px-2.5 py-1 bg-rose-100 text-rose-900 font-bold rounded-lg text-[10px] block w-fit">
                            {fileParsedRecords.filter((r) => !r.isValid).length} rows contain validation errors
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                        Choose a CSV or Excel file matching the blank template headers.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isParsingFile || fileParsedRecords.length === 0}
                    onClick={handleExecuteBulkImport}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center justify-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Process Bulk Import ({fileParsedRecords.length})</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700">Paste CSV Content Below (Header Row Required):</span>
                  <button
                    type="button"
                    onClick={() => setBulkCsvText('Constituency Name,State / UT,Type,Constituency MP,Constituency MLA,Total Population,Electoral Voters,Total Booths,Literacy Rate (%),Gender Ratio,Urban (%),Rural (%),Youth (%),Agriculture (%),Working Class (%),Past Winner Candidate,Winner Party,Victory Margin (Votes),Victory Margin (%),Top Key Local Issues,Data Source\n')}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                  >
                    Insert Blank Header Row
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  placeholder="Paste CSV header and data rows here..."
                  className="w-full p-3 font-mono text-[11px] bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleExecuteBulkImport}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Process CSV Paste Import</span>
                  </button>
                </div>
              </div>
            )}

            {bulkResult && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-slate-900">
                    Batch: <span className="font-mono text-blue-700">{bulkResult.batchNumber}</span>
                  </span>
                  <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                    <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded">Total: {bulkResult.totalRecords ?? 0}</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">Inserted: {bulkResult.insertedCount ?? 0}</span>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded">Updated: {bulkResult.updatedCount ?? 0}</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded">Duplicates: {bulkResult.duplicateCount ?? 0}</span>
                    <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded">Errors: {bulkResult.errorCount ?? 0}</span>
                  </div>
                </div>
                {Array.isArray(bulkResult.errors) && bulkResult.errors.length > 0 && (
                  <ul className="list-disc list-inside text-rose-700 text-[11px] max-h-32 overflow-y-auto">
                    {bulkResult.errors.map((errMsg, idx) => (
                      <li key={idx}>{errMsg}</li>
                    ))}
                  </ul>
                )}
                {Array.isArray(bulkResult.failedRows) && bulkResult.failedRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => downloadFailedRowsCsv(bulkResult.failedRows, `Failed_Rows_${bulkResult.batchNumber || 'batch'}.csv`)}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[11px] inline-flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Failed Rows CSV ({bulkResult.failedRows.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="relative">
            <label className="block font-bold text-slate-700 mb-1">Search Constituency (Autocomplete)</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Type name / MP / MLA..."
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setShowAutocomplete(false);
                    fetchConstituencies(searchQuery);
                  }
                }}
                onFocus={() => searchQuery.trim().length >= 2 && setShowAutocomplete(true)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            {showAutocomplete && autocompleteResults.length > 0 && (
              <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto text-xs">
                {autocompleteResults.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => handleSelectAutocomplete(c)}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-slate-100 last:border-0 flex justify-between items-center cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">{c.name}</span>
                      <span className="text-[10px] text-slate-500">MP: {fmtText(c.constituencyMP)}</span>
                    </div>
                    <span className="text-slate-500 text-[10px] font-semibold">{c.state}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">State Filter</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="All">All States ({uniqueStatesList.length})</option>
              {uniqueStatesList.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Election Type (PC/AC)</label>
            <select
              value={electionTypeFilter}
              onChange={(e) => setElectionTypeFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="All">All Types (PC & AC)</option>
              {uniqueElectionTypesList.length > 0 ? (
                uniqueElectionTypesList.map((et) => (
                  <option key={et} value={et}>{et}</option>
                ))
              ) : (
                <>
                  <option value="Assembly">Assembly</option>
                  <option value="Parliamentary">Parliamentary</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Min Population Filter</label>
            <input
              type="number"
              placeholder={filterMeta.populationBounds?.min ? `e.g. ${filterMeta.populationBounds.min}` : 'Min population'}
              value={minPopulation}
              onChange={(e) => setMinPopulation(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="block font-bold text-slate-700 mb-1">Export Current Scope</label>
            <button
              type="button"
              onClick={() => handleDownloadReport('csv')}
              className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Report</span>
              <span className="px-1.5 py-0.2 bg-emerald-800 text-emerald-100 rounded-full text-[10px]">
                {activeTab === 'admin' ? adminFilteredConstituencies.length : constituencies.length}
              </span>
            </button>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-bold">
          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'overview' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              20-Field Intelligence Specs
            </button>
            {canViewVotersTab && (
              <button
                type="button"
                onClick={() => setActiveTab('voters')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'voters' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Voters Management (Electorate)
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'history' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              3-Election History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'map' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              GIS Boundary Layer
            </button>
            {constituencies.length > 1 && (
              <button
                type="button"
                onClick={() => setActiveTab('compare')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'compare' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Compare Matrix ({comparisonList.length}/3)
              </button>
            )}
            {isSuperAdminRole && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === 'admin' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Admin Master Data ({constituencies.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('imports')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1 ${activeTab === 'imports' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Import Batch History</span>
                </button>
              </>
            )}
          </div>

          {selectedConstituency && (
            <div className="flex items-center space-x-2 text-slate-700">
              <span>Active Selection:</span>
              <select
                value={selectedConstituency.id}
                onChange={(e) => {
                  const found = constituencies.find((c) => String(c.id) === String(e.target.value));
                  if (found) setSelectedConstituency(found);
                }}
                className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg font-bold border border-blue-200 outline-none cursor-pointer"
              >
                {constituencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Loading / Honest Empty State */}
      {loading ? (
        <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500 font-semibold">
          Loading authoritative constituency records from PostgreSQL...
        </div>
      ) : !selectedConstituency && activeTab !== 'admin' && activeTab !== 'imports' && activeTab !== 'voters' ? (
        <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-2 text-xs">
          <MapPin className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-800">No constituency records available for the current filter or scope.</p>
          <p className="text-slate-500">
            {isSuperAdminRole
              ? 'Adjust search filters or create/import constituency records in PostgreSQL.'
              : 'No constituency intelligence record is currently mapped to your authorized campaign scope.'}
          </p>
        </div>
      ) : null}

      {/* Voters Management Tab */}
      {activeTab === 'voters' && canViewVotersTab && (
        <VotersManagementModule selectedConstituencyName={selectedConstituency?.name} />
      )}

      {/* Main Selected Constituency Content */}
      {selectedConstituency && activeTab !== 'admin' && activeTab !== 'compare' && activeTab !== 'voters' && activeTab !== 'imports' && (
        <div className="space-y-6">
          {/* Key Hero Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">ID / Name</span>
              <p className="text-base font-black text-slate-900 truncate">{selectedConstituency.name}</p>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded text-[10px] inline-block mt-1">
                ID: {selectedConstituency.id}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Constituency (MP)</span>
              <p className="text-xs font-black text-blue-800 truncate">{fmtText(selectedConstituency.constituencyMP)}</p>
              <span className="text-[10px] text-slate-500 block mt-1">Lok Sabha Segment</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Constituency (MLA)</span>
              <p className="text-xs font-black text-indigo-800 truncate">{fmtText(selectedConstituency.constituencyMLA)}</p>
              <span className="text-[10px] text-slate-500 block mt-1">Vidhan Sabha Segment</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Total Population</span>
              <p className="text-xl font-black text-slate-900">
                {fmtNum(selectedConstituency.population ?? selectedConstituency.totalPopulation)}
              </p>
              <span className="text-[10px] text-slate-500">
                {selectedConstituency.voterCount != null ? `${fmtNum(selectedConstituency.voterCount)} Voters` : 'Voters: Unavailable'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Polling Booths</span>
              <p className="text-xl font-black text-emerald-700">{fmtNum(selectedConstituency.totalBooths)}</p>
              <span className="text-[10px] text-slate-500">Total Polling Booths</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Winner & Margin</span>
              <p className="text-xs font-black text-slate-900 truncate">{fmtText(selectedConstituency.pastWinnerName)}</p>
              <div className="flex items-center space-x-1 mt-1">
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[10px]">
                  {fmtText(selectedConstituency.pastWinnerParty)}
                </span>
                <span className="text-emerald-700 font-bold text-[10px]">
                  {selectedConstituency.victoryMarginVotes != null
                    ? `+${fmtNum(selectedConstituency.victoryMarginVotes)} (${fmtPct(selectedConstituency.victoryMarginPct)})`
                    : 'Margin Unavailable'}
                </span>
              </div>
            </div>
          </div>

          {/* TAB 1: 20-Field Intelligence Specs Overview */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Complete 20-Field Constituency Intelligence Record</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadReport('csv', [selectedConstituency], selectedConstituency.name.toLowerCase().replace(/\s+/g, '_'))}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1 border border-emerald-200 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Export CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadReport('xlsx', [selectedConstituency], selectedConstituency.name.toLowerCase().replace(/\s+/g, '_'))}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1 border border-indigo-200 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Export XLSX</span>
                    </button>
                    {canMutate && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(selectedConstituency)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit Record</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenSingleDeleteModal(selectedConstituency)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-blue-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      1. Region & Segment Identifiers
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">ID:</span>
                      <span className="font-bold text-slate-900">{selectedConstituency.id}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Name:</span>
                      <span className="font-bold text-slate-900">{selectedConstituency.name}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">State:</span>
                      <span className="font-bold text-slate-900">{fmtText(selectedConstituency.state)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Constituency (MP):</span>
                      <span className="font-bold text-blue-700">{fmtText(selectedConstituency.constituencyMP)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Constituency (MLA):</span>
                      <span className="font-bold text-indigo-700">{fmtText(selectedConstituency.constituencyMLA)}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-emerald-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      2. Population & Electoral Stats
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Total Population:</span>
                      <span className="font-bold text-slate-900">{fmtNum(selectedConstituency.population ?? selectedConstituency.totalPopulation)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Electoral Voters:</span>
                      <span className="font-bold text-slate-900">{fmtNum(selectedConstituency.voterCount ?? selectedConstituency.electoralVoters)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Total Booths:</span>
                      <span className="font-bold text-emerald-700">
                        {selectedConstituency.totalBooths != null ? `${fmtNum(selectedConstituency.totalBooths)} Booths` : 'Unavailable'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-amber-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      3. Electoral Results & Margins
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Past Winner Candidate:</span>
                      <span className="font-bold text-slate-900">{fmtText(selectedConstituency.pastWinnerName)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Winner Party:</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-black rounded text-[10px]">
                        {fmtText(selectedConstituency.pastWinnerParty)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Victory Margin (Votes):</span>
                      <span className="font-bold text-emerald-700">
                        {selectedConstituency.victoryMarginVotes != null ? `+${fmtNum(selectedConstituency.victoryMarginVotes)}` : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Victory Margin (%):</span>
                      <span className="font-bold text-emerald-700">{fmtPct(selectedConstituency.victoryMarginPct)}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-purple-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      4. Demographic Breakdown
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Literacy Rate (%):</span>
                      <span className="font-bold text-slate-900">{fmtPct(selectedConstituency.literacyRate)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Gender Ratio (per 1000 M):</span>
                      <span className="font-bold text-slate-900">
                        {selectedConstituency.genderRatio != null ? `${selectedConstituency.genderRatio} / 1000` : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Urban % / Rural %:</span>
                      <span className="font-bold text-slate-900">
                        {fmtPct(selectedConstituency.urbanPct ?? selectedConstituency.urbanRuralMix?.urbanPct)} U / {fmtPct(selectedConstituency.ruralPct ?? selectedConstituency.urbanRuralMix?.ruralPct)} R
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Youth Demographic %:</span>
                      <span className="font-bold text-blue-600">{fmtPct(selectedConstituency.youthPct)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Agriculture Demographic %:</span>
                      <span className="font-bold text-emerald-600">{fmtPct(selectedConstituency.agriculturePct)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Working Class %:</span>
                      <span className="font-bold text-indigo-600">{fmtPct(selectedConstituency.workingClassPct)}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <span className="font-extrabold text-slate-900 uppercase text-[10px] tracking-wider block">
                    5. Top Key Local Issues
                  </span>
                  {renderIssuesList(selectedConstituency.topKeyLocalIssues)}
                </div>
              </div>

              {/* Side Column: Demographic Visual Progress Bars */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                  Demographic Composition Visualizer
                </h3>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>Urban vs Rural Split</span>
                    <span className="text-slate-600">
                      {fmtPct(selectedConstituency.urbanPct ?? selectedConstituency.urbanRuralMix?.urbanPct)} U | {fmtPct(selectedConstituency.ruralPct ?? selectedConstituency.urbanRuralMix?.ruralPct)} R
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className="bg-blue-600 h-full"
                      style={{ width: `${pctWidth(selectedConstituency.urbanPct ?? selectedConstituency.urbanRuralMix?.urbanPct)}%` }}
                    />
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${pctWidth(selectedConstituency.ruralPct ?? selectedConstituency.urbanRuralMix?.ruralPct)}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Youth Demographic % (18-35 Yrs)</span>
                    <span className="font-bold text-blue-600">{fmtPct(selectedConstituency.youthPct)}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${pctWidth(selectedConstituency.youthPct)}%` }} />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Agriculture Demographic %</span>
                    <span className="font-bold text-emerald-600">{fmtPct(selectedConstituency.agriculturePct)}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pctWidth(selectedConstituency.agriculturePct)}%` }} />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Working Class Demographic %</span>
                    <span className="font-bold text-indigo-600">{fmtPct(selectedConstituency.workingClassPct)}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${pctWidth(selectedConstituency.workingClassPct)}%` }} />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Literacy Rate Index</span>
                    <span className="font-bold text-amber-600">{fmtPct(selectedConstituency.literacyRate)}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: `${pctWidth(selectedConstituency.literacyRate)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Historical Election Results */}
          {activeTab === 'history' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Last 3 Election Results
              </h3>
              {Array.isArray(selectedConstituency.electionHistory) && selectedConstituency.electionHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase">
                        <th className="p-3">Election Year</th>
                        <th className="p-3">Winner Candidate</th>
                        <th className="p-3">Winner Party</th>
                        <th className="p-3">Winner Votes</th>
                        <th className="p-3">Runner-Up Party</th>
                        <th className="p-3">Victory Margin</th>
                        <th className="p-3">Voter Turnout %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                      {selectedConstituency.electionHistory.map((hist, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">{hist.year ?? 'Unavailable'}</td>
                          <td className="p-3 font-semibold">{fmtText(hist.winner)}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded">
                              {fmtText(hist.party)}
                            </span>
                          </td>
                          <td className="p-3">{fmtNum(hist.votes)}</td>
                          <td className="p-3">{fmtText(hist.runnerUpParty)}</td>
                          <td className="p-3 font-bold text-emerald-700">
                            {hist.margin != null ? `+${fmtNum(hist.margin)} votes` : 'Unavailable'}
                          </td>
                          <td className="p-3">{fmtPct(hist.turnoutPct)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                  No verified historical election records stored in PostgreSQL for {selectedConstituency.name}.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Interactive PostgreSQL GIS Map */}
          {activeTab === 'map' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Boundary & Polling Booth GIS Layer</span>
                </span>
                <span className="text-xs font-semibold text-blue-600">
                  {selectedConstituency.totalBooths != null
                    ? `${fmtNum(selectedConstituency.totalBooths)} Polling Booths Recorded`
                    : 'PostgreSQL GIS Registry'}
                </span>
              </h3>

              <RealConstituencyGisMap constituency={selectedConstituency} />
            </div>
          )}

          {/* Attribution Footer */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="font-bold text-slate-800">Data Attribution:</span>
              <span>
                {selectedConstituency.dataSource ||
                  (Array.isArray(selectedConstituency.dataSources) && selectedConstituency.dataSources.length > 0
                    ? selectedConstituency.dataSources.join(', ')
                    : 'Not Recorded')}
              </span>
              {selectedConstituency.sourceYear && (
                <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-bold">
                  Year: {selectedConstituency.sourceYear}
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-500">
              {selectedConstituency.methodologyNote || 'Source: PostgreSQL Constituency Registry'}
            </span>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Matrix */}
      {activeTab === 'compare' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Side-by-Side Constituency Comparison Matrix</h3>
              <p className="text-xs text-slate-500">Compare up to 3 constituencies across all 20-field specs</p>
            </div>
            <div className="flex items-center space-x-2">
              {comparisonList.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleDownloadReport('csv', comparisonList, 'comparison_matrix')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Comparison Report ({comparisonList.length})</span>
                </button>
              ) : (
                <span className="text-xs text-amber-600 font-bold bg-amber-50 px-3 py-1 rounded-xl">
                  Select constituencies below to compare
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {constituencies.slice(0, 12).map((c) => {
              const active = comparisonList.some((item) => String(item.id) === String(c.id));
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => toggleComparison(c)}
                  className={`px-3 py-1 rounded-lg font-bold border cursor-pointer ${
                    active ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {active ? `✓ ${c.name}` : `+ ${c.name}`}
                </button>
              );
            })}
          </div>

          {comparisonList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {comparisonList.map((c) => (
                <div key={c.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">{c.name}</h4>
                      <span className="text-[10px] text-slate-500">{fmtText(c.state)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleComparison(c)}
                      className="p-1 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                      title="Remove from comparison"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5 font-semibold text-[11px]">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">ID:</span>
                      <span className="text-slate-900 font-bold">{c.id}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Constituency (MP):</span>
                      <span className="text-blue-700 font-bold truncate max-w-[140px]">{fmtText(c.constituencyMP)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Constituency (MLA):</span>
                      <span className="text-indigo-700 font-bold truncate max-w-[140px]">{fmtText(c.constituencyMLA)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Total Population:</span>
                      <span className="text-slate-900 font-bold">{fmtNum(c.population ?? c.totalPopulation)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Electoral Voters:</span>
                      <span className="text-slate-900 font-bold">{fmtNum(c.voterCount ?? c.electoralVoters)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Total Booths:</span>
                      <span className="text-emerald-700 font-bold">{fmtNum(c.totalBooths)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Past Winner Candidate:</span>
                      <span className="text-slate-900 font-bold">{fmtText(c.pastWinnerName)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Winner Party:</span>
                      <span className="text-blue-700 font-bold">{fmtText(c.pastWinnerParty)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Victory Margin:</span>
                      <span className="text-emerald-700 font-bold">
                        {c.victoryMarginVotes != null ? `+${fmtNum(c.victoryMarginVotes)} (${fmtPct(c.victoryMarginPct)})` : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Literacy Rate (%):</span>
                      <span className="text-slate-900 font-bold">{fmtPct(c.literacyRate)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Gender Ratio:</span>
                      <span className="text-slate-900 font-bold">{c.genderRatio != null ? `${c.genderRatio} / 1000 M` : 'Unavailable'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Urban % / Rural %:</span>
                      <span className="text-slate-900 font-bold">
                        {fmtPct(c.urbanPct ?? c.urbanRuralMix?.urbanPct)} U / {fmtPct(c.ruralPct ?? c.urbanRuralMix?.ruralPct)} R
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Youth / Agri / Worker %:</span>
                      <span className="text-indigo-600 font-bold">
                        {fmtPct(c.youthPct)} / {fmtPct(c.agriculturePct)} / {fmtPct(c.workingClassPct)}
                      </span>
                    </div>
                    <div className="pt-1">
                      <span className="text-slate-500 block mb-1 font-bold">Top Key Local Issues:</span>
                      {renderIssuesList(c.topKeyLocalIssues)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs">
              Select up to 3 constituencies above to compare them side-by-side.
            </div>
          )}
        </div>
      )}

      {/* SUPERADMIN ONLY: Import Batch History */}
      {isSuperAdminRole && activeTab === 'imports' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Constituency Bulk Import Batch History</h3>
              <p className="text-slate-500">Server-persisted PostgreSQL audit log (`import_batches`)</p>
            </div>
            <button
              type="button"
              onClick={loadImportHistory}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center space-x-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loadingHistory ? (
            <div className="p-6 text-center text-slate-500">Loading import batch history...</div>
          ) : importHistory.length === 0 ? (
            <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              No bulk constituency import batches recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600 font-bold">
                    <th className="p-3">Batch #</th>
                    <th className="p-3">Source File</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Inserted / Updated</th>
                    <th className="p-3">Errors</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Imported At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importHistory.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-blue-700">{b.batch_number}</td>
                      <td className="p-3 font-semibold text-slate-800">{b.file_name || 'direct_upload.csv'}</td>
                      <td className="p-3">{b.total_records ?? 0}</td>
                      <td className="p-3 text-emerald-700 font-bold">{b.inserted_count ?? 0}</td>
                      <td className="p-3 text-rose-700 font-bold">{b.error_count ?? 0}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          b.status === 'FAILED' ? 'bg-rose-100 text-rose-800' :
                          b.status === 'COMPLETED_WITH_ERRORS' ? 'bg-amber-100 text-amber-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">{b.created_at ? new Date(b.created_at).toLocaleString() : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUPERADMIN ONLY: Admin Master Data Table */}
      {isSuperAdminRole && activeTab === 'admin' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900">Admin Master Data Directory</h3>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold text-[10px] rounded-full border border-blue-200">
                  20-Field Spec
                </span>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold text-[10px] rounded-full">
                  Total: {constituencies.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                PostgreSQL Create, Read, Update, Filter & Precautionary Bulk Deletion
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(adminFilterName || (adminFilterState && adminFilterState !== 'All') || adminFilterMP || adminFilterMLA) && (
                <button
                  type="button"
                  onClick={handleResetAdminFilters}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadReport('csv')}
                className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Download Report ({adminFilteredConstituencies.length})</span>
              </button>
              {canMutate && (
                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Constituency</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <span>Filters & Search Directory</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Showing <strong className="text-slate-900">{adminFilteredConstituencies.length}</strong> of{' '}
                <strong className="text-slate-900">{constituencies.length}</strong> records
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Constituency Name</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminFilterName}
                    onChange={(e) => setAdminFilterName(e.target.value)}
                    placeholder="Filter by Name..."
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {adminFilterName && (
                    <button type="button" onClick={() => setAdminFilterName('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">State</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={adminFilterState}
                    onChange={(e) => setAdminFilterState(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="All">All States ({uniqueStatesList.length})</option>
                    {uniqueStatesList.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Constituency (MP)</label>
                <div className="relative">
                  <Vote className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminFilterMP}
                    onChange={(e) => setAdminFilterMP(e.target.value)}
                    placeholder="Filter by MP seat..."
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {adminFilterMP && (
                    <button type="button" onClick={() => setAdminFilterMP('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">Constituency (MLA)</label>
                <div className="relative">
                  <Compass className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminFilterMLA}
                    onChange={(e) => setAdminFilterMLA(e.target.value)}
                    placeholder="Filter by MLA seat..."
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {adminFilterMLA && (
                    <button type="button" onClick={() => setAdminFilterMLA('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {selectedAdminIds.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
              <div className="flex items-center space-x-2 text-xs text-amber-900 font-bold">
                <CheckSquare className="w-4 h-4 text-amber-700" />
                <span>{selectedAdminIds.length} {selectedAdminIds.length === 1 ? 'record' : 'records'} selected</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSelectAllVisible}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] cursor-pointer"
                >
                  {paginatedAdminConstituencies.every((c) => selectedAdminIds.includes(String(c.id)))
                    ? 'Deselect Page'
                    : `Select Page (${paginatedAdminConstituencies.length})`}
                </button>
                {adminFilteredConstituencies.length > paginatedAdminConstituencies.length && (
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] cursor-pointer"
                  >
                    Select All {adminFilteredConstituencies.length} Filtered
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadReport('csv')}
                  className="px-3 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 font-bold rounded-lg text-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>Download Report ({selectedAdminIds.length})</span>
                </button>
                {canMutate && (
                  <button
                    type="button"
                    onClick={handleOpenBulkDeleteModal}
                    className="px-3.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 shadow-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedAdminIds.length})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="overflow-x-auto text-xs border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse min-w-[1300px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase text-[10px] tracking-wider">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedAdminConstituencies.length > 0 &&
                        paginatedAdminConstituencies.every((c) => selectedAdminIds.includes(String(c.id)))
                      }
                      onChange={handleToggleSelectAllVisible}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                    />
                  </th>
                  <th className="p-2.5">ID</th>
                  <th className="p-2.5">Name</th>
                  <th className="p-2.5">State</th>
                  <th className="p-2.5">Constituency (MP)</th>
                  <th className="p-2.5">Constituency (MLA)</th>
                  <th className="p-2.5">Total Pop.</th>
                  <th className="p-2.5">Voters</th>
                  <th className="p-2.5">Booths</th>
                  <th className="p-2.5">Winner & Party</th>
                  <th className="p-2.5">Margin (Votes / %)</th>
                  <th className="p-2.5">Literacy</th>
                  <th className="p-2.5">Gender Ratio</th>
                  <th className="p-2.5">Urban/Rural %</th>
                  <th className="p-2.5">Demographics (Y/A/W)</th>
                  <th className="p-2.5">Top Local Issues</th>
                  <th className="p-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {paginatedAdminConstituencies.length > 0 ? (
                  paginatedAdminConstituencies.map((c) => {
                    const isSelected = selectedAdminIds.includes(String(c.id));
                    const issuesDisplay = formatIssuesText(c.topKeyLocalIssues);
                    return (
                      <tr key={c.id} className={`transition-colors ${isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'}`}>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectOne(c.id)}
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                          />
                        </td>
                        <td className="p-2.5 font-bold text-slate-500 font-mono text-[11px]">{c.id}</td>
                        <td className="p-2.5 font-bold text-slate-900">{c.name}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold text-[11px]">
                            {fmtText(c.state)}
                          </span>
                        </td>
                        <td className="p-2.5 font-semibold text-blue-700">{fmtText(c.constituencyMP)}</td>
                        <td className="p-2.5 font-semibold text-indigo-700">{fmtText(c.constituencyMLA)}</td>
                        <td className="p-2.5 font-semibold">{fmtNum(c.population ?? c.totalPopulation)}</td>
                        <td className="p-2.5 font-semibold text-slate-700">{fmtNum(c.voterCount ?? c.electoralVoters)}</td>
                        <td className="p-2.5 font-bold text-emerald-700">{fmtNum(c.totalBooths)}</td>
                        <td className="p-2.5">
                          <span className="font-semibold">{fmtText(c.pastWinnerName)}</span>{' '}
                          {c.pastWinnerParty && (
                            <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[9px]">
                              {c.pastWinnerParty}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-emerald-700 font-bold whitespace-nowrap">
                          {c.victoryMarginVotes != null ? `+${fmtNum(c.victoryMarginVotes)} (${fmtPct(c.victoryMarginPct)})` : 'Unavailable'}
                        </td>
                        <td className="p-2.5">{fmtPct(c.literacyRate)}</td>
                        <td className="p-2.5">{fmtNum(c.genderRatio)}</td>
                        <td className="p-2.5 font-semibold whitespace-nowrap">
                          {fmtPct(c.urbanPct ?? c.urbanRuralMix?.urbanPct)} U / {fmtPct(c.ruralPct ?? c.urbanRuralMix?.ruralPct)} R
                        </td>
                        <td className="p-2.5 text-[10px] font-semibold text-slate-600 whitespace-nowrap">
                          Y: {fmtPct(c.youthPct)} | A: {fmtPct(c.agriculturePct)} | W: {fmtPct(c.workingClassPct)}
                        </td>
                        <td className="p-2.5 max-w-[200px] truncate text-[11px] text-slate-600" title={issuesDisplay}>
                          {issuesDisplay}
                        </td>
                        <td className="p-2.5">
                          <div className="flex items-center justify-center space-x-1.5">
                            <button
                              type="button"
                              onClick={() => { setSelectedConstituency(c); setActiveTab('overview'); }}
                              className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-bold text-[10px] cursor-pointer"
                            >
                              Select
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleComparison(c)}
                              className={`px-2 py-1 rounded font-bold text-[10px] cursor-pointer ${
                                comparisonList.some((item) => String(item.id) === String(c.id))
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {comparisonList.some((item) => String(item.id) === String(c.id)) ? 'Comparing' : '+ Compare'}
                            </button>
                            {canMutate && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(c)}
                                  className="p-1.5 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Record"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenSingleDeleteModal(c)}
                                  className="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={17} className="p-8 text-center text-slate-500 text-xs">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <AlertCircle className="w-6 h-6 text-slate-400" />
                        <span className="font-semibold text-slate-700">No constituencies matched the selected filter criteria</span>
                        <button
                          type="button"
                          onClick={handleResetAdminFilters}
                          className="mt-2 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs cursor-pointer"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="flex items-center space-x-3 text-xs text-slate-600">
              <div className="flex items-center space-x-1.5">
                <span className="font-medium">Rows per page:</span>
                <select
                  value={adminPageSize}
                  onChange={(e) => setAdminPageSize(Number(e.target.value))}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <span className="text-slate-300">|</span>
              <div>
                Showing <strong className="text-slate-900">{adminFilteredConstituencies.length > 0 ? adminStartIndex + 1 : 0}</strong> to{' '}
                <strong className="text-slate-900">{adminEndIndex}</strong> of{' '}
                <strong className="text-slate-900">{adminFilteredConstituencies.length}</strong> records
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button type="button" onClick={() => setAdminCurrentPage(1)} disabled={validAdminCurrentPage === 1} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setAdminCurrentPage((p) => Math.max(1, p - 1))} disabled={validAdminCurrentPage === 1} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-bold text-slate-700">
                Page {validAdminCurrentPage} of {totalAdminPages}
              </span>
              <button type="button" onClick={() => setAdminCurrentPage((p) => Math.min(totalAdminPages, p + 1))} disabled={validAdminCurrentPage === totalAdminPages} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                <ChevronRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setAdminCurrentPage(totalAdminPages)} disabled={validAdminCurrentPage === totalAdminPages} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUPERADMIN ONLY: Create / Edit Constituency Modal */}
      {isSuperAdminRole && showAdminModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 pt-3 sm:pt-5 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full p-4 sm:p-5 space-y-3 my-2 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>{isEditing ? `Update Constituency: ${formData.name}` : 'Create New Constituency (20-Field Spec)'}</span>
              </h3>
              <button type="button" onClick={() => setShowAdminModal(false)} className="p-1 hover:bg-slate-100 rounded-full cursor-pointer">
                <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveConstituency} className="space-y-2.5">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <strong className="block text-blue-900 font-extrabold text-[10px] uppercase tracking-wider">
                  1. Region & Identifiers
                </strong>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Custom ID</label>
                    <input
                      type="text"
                      value={formData.customId}
                      onChange={(e) => setFormData({ ...formData, customId: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      placeholder="Auto-generated if blank"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      placeholder="Constituency Name"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">State *</label>
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      placeholder="State / UT"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Election Type</label>
                    <select
                      value={formData.electionType}
                      onChange={(e) => setFormData({ ...formData, electionType: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                    >
                      <option value="Assembly">Assembly</option>
                      <option value="Parliamentary">Parliamentary</option>
                      <option value="Municipal">Municipal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency (MP)</label>
                    <input
                      type="text"
                      value={formData.constituencyMP}
                      onChange={(e) => setFormData({ ...formData, constituencyMP: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency (MLA)</label>
                    <input
                      type="text"
                      value={formData.constituencyMLA}
                      onChange={(e) => setFormData({ ...formData, constituencyMLA: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <strong className="block text-emerald-900 font-extrabold text-[10px] uppercase tracking-wider">
                    2. Population & Voters
                  </strong>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Population *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={formData.population}
                        onChange={(e) => setFormData({ ...formData, population: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Voters</label>
                      <input
                        type="number"
                        min={0}
                        value={formData.voterCount}
                        onChange={(e) => setFormData({ ...formData, voterCount: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Booths</label>
                      <input
                        type="number"
                        min={0}
                        value={formData.totalBooths}
                        onChange={(e) => setFormData({ ...formData, totalBooths: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <strong className="block text-amber-900 font-extrabold text-[10px] uppercase tracking-wider">
                    3. Winner & Margin
                  </strong>
                  <div className="grid grid-cols-4 gap-1.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Winner</label>
                      <input
                        type="text"
                        value={formData.pastWinnerName}
                        onChange={(e) => setFormData({ ...formData, pastWinnerName: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Party</label>
                      <input
                        type="text"
                        value={formData.pastWinnerParty}
                        onChange={(e) => setFormData({ ...formData, pastWinnerParty: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Margin (Votes)</label>
                      <input
                        type="number"
                        min={0}
                        value={formData.victoryMarginVotes}
                        onChange={(e) => setFormData({ ...formData, victoryMarginVotes: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Margin (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={100}
                        value={formData.victoryMarginPct}
                        onChange={(e) => setFormData({ ...formData, victoryMarginPct: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <strong className="block text-purple-900 font-extrabold text-[10px] uppercase tracking-wider">
                  4. Demographics (%) — Leave Blank if Unavailable
                </strong>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Literacy %</label>
                    <input type="number" step="0.1" min={0} max={100} value={formData.literacyRate} onChange={(e) => setFormData({ ...formData, literacyRate: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Gender (1k M)</label>
                    <input type="number" min={800} max={1200} value={formData.genderRatio} onChange={(e) => setFormData({ ...formData, genderRatio: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Urban %</label>
                    <input type="number" min={0} max={100} value={formData.urbanPct} onChange={(e) => setFormData({ ...formData, urbanPct: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Rural %</label>
                    <input type="number" min={0} max={100} value={formData.ruralPct} onChange={(e) => setFormData({ ...formData, ruralPct: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Youth %</label>
                    <input type="number" min={0} max={100} value={formData.youthPct} onChange={(e) => setFormData({ ...formData, youthPct: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Agri %</label>
                    <input type="number" min={0} max={100} value={formData.agriculturePct} onChange={(e) => setFormData({ ...formData, agriculturePct: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Worker %</label>
                    <input type="number" min={0} max={100} value={formData.workingClassPct} onChange={(e) => setFormData({ ...formData, workingClassPct: e.target.value })} className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-800 uppercase text-[10px] mb-1">Top Key Local Issues (Comma-Separated)</label>
                  <input
                    type="text"
                    value={formData.topKeyLocalIssues}
                    onChange={(e) => setFormData({ ...formData, topKeyLocalIssues: e.target.value })}
                    placeholder="Comma-separated issues"
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 uppercase text-[10px] mb-1">Data Source</label>
                  <input
                    type="text"
                    value={formData.dataSource}
                    onChange={(e) => setFormData({ ...formData, dataSource: e.target.value })}
                    placeholder="e.g. ECI Official Roll / Census"
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 uppercase text-[10px] mb-1">Source Year</label>
                  <input
                    type="number"
                    value={formData.sourceYear}
                    onChange={(e) => setFormData({ ...formData, sourceYear: e.target.value })}
                    placeholder="e.g. 2024"
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setShowAdminModal(false)} className="px-3.5 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-xs cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs text-xs cursor-pointer">
                  {isEditing ? 'Save Updates' : 'Create Constituency Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUPERADMIN ONLY: Precautionary Bulk Delete Confirmation Modal */}
      {isSuperAdminRole && showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-rose-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Precaution: Permanent Bulk Deletion</h3>
                  <p className="text-rose-600 font-semibold text-[11px]">
                    {selectedAdminIds.length} {selectedAdminIds.length === 1 ? 'Constituency' : 'Constituencies'} targeted
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setShowBulkDeleteModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-900">
              This action will permanently delete <strong>{selectedAdminIds.length} constituency records</strong> from PostgreSQL.
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <label className="flex items-start space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkDeleteAcknowledged}
                  onChange={(e) => setBulkDeleteAcknowledged(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-rose-600 border-slate-300 cursor-pointer"
                />
                <span className="text-[11px] text-slate-700 font-medium">
                  I understand that this deletion is irreversible.
                </span>
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-700 uppercase">
                Type <span className="font-mono text-rose-600 bg-rose-50 px-1 py-0.5 rounded">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={bulkDeleteConfirmText}
                onChange={(e) => setBulkDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE here..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-rose-700"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowBulkDeleteModal(false)} disabled={isDeletingBulk} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkDelete}
                disabled={!bulkDeleteAcknowledged || bulkDeleteConfirmText.trim().toUpperCase() !== 'DELETE' || isDeletingBulk}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingBulk ? 'Purging...' : `Purge ${selectedAdminIds.length} Records`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUPERADMIN ONLY: Single Item Delete Modal */}
      {isSuperAdminRole && itemToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-md w-full p-5 space-y-3.5 text-xs">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Delete Constituency</h3>
              </div>
              <button type="button" onClick={() => setItemToDelete(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl space-y-1 text-slate-800">
              <p className="font-semibold text-rose-900">
                Delete <strong className="underline">{itemToDelete.name}</strong> from PostgreSQL?
              </p>
              <div className="text-[11px] text-slate-600">
                <div>State: <strong>{fmtText(itemToDelete.state)}</strong></div>
                <div>Constituency (MP): <strong>{fmtText(itemToDelete.constituencyMP)}</strong></div>
                <div>Constituency (MLA): <strong>{fmtText(itemToDelete.constituencyMLA)}</strong></div>
                <div>Registered Voters: <strong>{fmtNum(itemToDelete.voterCount ?? itemToDelete.electoralVoters)}</strong></div>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setItemToDelete(null)} disabled={isDeletingSingle} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmSingleDelete} disabled={isDeletingSingle} className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingSingle ? 'Deleting...' : 'Delete Record'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
