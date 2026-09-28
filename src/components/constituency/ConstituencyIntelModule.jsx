import React, { useState, useEffect, useMemo } from 'react';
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
  BarChart3,
  PieChart,
  Users,
  Award,
  Zap,
  X,
  FileText,
  Compass,
  Vote,
  Briefcase,
  HelpCircle,
  Info,
  FileSpreadsheet,
  FileDown,
  Layers,
  Check,
  Filter,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertTriangle,
  ShieldAlert,
  CheckSquare,
  Square,
  RotateCcw
} from 'lucide-react';
import {
  getConstituenciesApi,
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
  downloadConstituencyTemplate,
  exportConstituenciesToCsv,
  convertConstituencyJsonToCsv
} from '../../services/constituencyService';
import { useAuth } from '../../context/AuthContext.jsx';
import * as d3 from 'd3';
import VotersManagementModule from '../voters/VotersManagementModule';

function RealConstituencyGisMap({ constituency }) {
  const svgRef = useRef(null);
  const zoomBehaviorRef = useRef(null);
  const [booths, setBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooth, setSelectedBooth] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadBooths() {
      if (!constituency?.name) return;
      setLoading(true);
      const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      try {
        const queryName = constituency.constituencyMLA || constituency.name;
        const res = await fetch(`/api/voters/map-intelligence?constituency=${encodeURIComponent(queryName)}`, { headers })
          .then(r => r.ok ? r.json() : { success: false, pollingStations: [] })
          .catch(() => ({ success: false, pollingStations: [] }));

        if (!mounted) return;
        const mapped = (res.pollingStations || []).map(b => ({
          id: b.id || `bth-${b.booth_number}`,
          boothNo: String(b.booth_number || b.boothNumber || ''),
          name: b.name || b.booth_name || `Booth #${b.booth_number}`,
          buildingName: b.building_name || b.buildingName || '',
          wardName: b.ward_name || b.wardName || 'Ward',
          electors: Number(b.total_voters || b.totalVoters) || 1000,
          lat: b.latitude ? parseFloat(b.latitude) : null,
          lng: b.longitude ? parseFloat(b.longitude) : null,
          isSensitive: Boolean(b.is_sensitive),
          isModelBooth: Boolean(b.is_model_booth),
          bloName: b.blo_name || 'Designated BLO',
          bloPhone: b.blo_phone || '+91 94150 00000'
        }));
        setBooths(mapped);
      } catch (err) {
        console.warn('Error fetching GIS booths:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadBooths();
    return () => { mounted = false; };
  }, [constituency?.name, constituency?.constituencyMLA]);

  const width = 640;
  const height = 360;

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const validBooths = booths.filter(b => b.lat != null && b.lng != null && !isNaN(b.lat) && !isNaN(b.lng));

    const g = svg.append('g').attr('class', 'gis-zoom-root');
    const zoom = d3.zoom()
      .scaleExtent([0.8, 5])
      .on('zoom', (event) => g.attr('transform', event.transform));
    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    // Background
    g.append('rect')
      .attr('width', width * 3)
      .attr('height', height * 3)
      .attr('x', -width)
      .attr('y', -height)
      .attr('fill', '#090d16');

    if (validBooths.length === 0) {
      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 - 10)
        .attr('text-anchor', 'middle')
        .attr('fill', '#94a3b8')
        .attr('font-size', '13px')
        .attr('font-weight', 'bold')
        .text('No GIS boundary coordinates or mapped polling stations');

      g.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2 + 14)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748b')
        .attr('font-size', '11px')
        .text(`Recorded in PostgreSQL for ${constituency?.name || 'this constituency'}`);
      return;
    }

    const lngExtent = d3.extent(validBooths, b => b.lng);
    const latExtent = d3.extent(validBooths, b => b.lat);

    const pad = 40;
    const xScale = d3.scaleLinear()
      .domain([lngExtent[0] - 0.005, lngExtent[1] + 0.005])
      .range([pad, width - pad]);
    const yScale = d3.scaleLinear()
      .domain([latExtent[1] + 0.005, latExtent[0] - 0.005])
      .range([pad, height - pad]);

    // Plot booths
    validBooths.forEach(b => {
      const bx = xScale(b.lng);
      const by = yScale(b.lat);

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

  }, [booths, constituency?.name]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-md">
      {/* HUD Header */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-white text-xs pointer-events-auto flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-blue-400" />
          <span className="font-bold">{constituency?.name} GIS Layer</span>
          <span className="text-[10px] text-slate-400">({booths.length} Polling Stations in PostgreSQL)</span>
        </div>
        <div className="flex items-center space-x-1 bg-slate-900/85 backdrop-blur-md p-1 rounded-xl border border-slate-800 pointer-events-auto text-xs text-white">
          <button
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

        {selectedBooth && (
          <div className="absolute top-14 left-4 max-w-xs bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-3.5 text-white shadow-xl z-30 space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-[10px] font-bold uppercase text-blue-400">Polling Station #{selectedBooth.boothNo}</span>
              <button onClick={() => setSelectedBooth(null)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
            </div>
            <div className="font-bold text-sm">{selectedBooth.name}</div>
            <div className="text-[11px] text-slate-400">{selectedBooth.buildingName}</div>
            <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-800/80 p-2 rounded-xl border border-slate-700">
              <div>
                <span className="text-slate-500 block">Ward:</span>
                <span className="font-bold">{selectedBooth.wardName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Electors:</span>
                <span className="font-bold">{selectedBooth.electors.toLocaleString()}</span>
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
  );
}

export default function ConstituencyIntelModule() {
  const { role, currentUser, authorizedConstituency, authorizedState, hasPermission } = useAuth();
  const isCandidate = role === 'candidate';
  const effectiveAuthConstituency = authorizedConstituency || currentUser?.constituencyName || '';

  const [constituencies, setConstituencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Cache stats
  const [cacheStatus, setCacheStatus] = useState('MISS');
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
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'map', 'history', 'compare', 'admin'
  const [comparisonList, setComparisonList] = useState([]);

  // Admin Modal state for CRUD with all 20 fields
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Initial Form Data State with all 20 required fields
  const [formData, setFormData] = useState({
    customId: '',
    constituencyMP: '',
    constituencyMLA: '',
    name: '',
    state: authorizedState || currentUser?.state || 'Uttar Pradesh',
    population: 0,
    voterCount: 0,
    totalBooths: 0,
    pastWinnerName: '',
    pastWinnerParty: '',
    victoryMarginVotes: 0,
    victoryMarginPct: 0,
    literacyRate: 75.0,
    genderRatio: 940,
    urbanPct: 50,
    ruralPct: 50,
    youthPct: 35,
    agriculturePct: 20,
    workingClassPct: 45,
    topKeyLocalIssues: ''
  });

  // Admin Master Data Directory Filters & Pagination State
  const [adminFilterName, setAdminFilterName] = useState('');
  const [adminFilterState, setAdminFilterState] = useState('All');
  const [adminFilterMP, setAdminFilterMP] = useState('');
  const [adminFilterMLA, setAdminFilterMLA] = useState('');
  const [adminPageSize, setAdminPageSize] = useState(10); // 10, 25, 50, 100
  const [adminCurrentPage, setAdminCurrentPage] = useState(1);

  // Admin Master Data Bulk Selection & Deletion with Precaution
  const [selectedAdminIds, setSelectedAdminIds] = useState([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkDeleteConfirmText, setBulkDeleteConfirmText] = useState('');
  const [bulkDeleteAcknowledged, setBulkDeleteAcknowledged] = useState(false);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  // Single Item Delete Precaution Modal
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeletingSingle, setIsDeletingSingle] = useState(false);

  // Bulk Upload Modal & Top Form State
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showTopBulkForm, setShowTopBulkForm] = useState(true);
  const [bulkUploadTab, setBulkUploadTab] = useState('file'); // 'file' or 'paste'
  const [selectedUploadFile, setSelectedUploadFile] = useState(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [fileParsedRecords, setFileParsedRecords] = useState([]);
  const [bulkCsvText, setBulkCsvText] = useState('name,state,constituencymp,constituencymla,population,voters,booths,winner,party\nLucknow Central,Uttar Pradesh,Lucknow Lok Sabha,Lucknow Central Assembly,485000,392000,342,Ravidas Mehrotra,SP');
  const [bulkResult, setBulkResult] = useState(null);

  // File Select Handler for CSV / XLSX / XLS
  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSelectedUploadFile(file);
    setIsParsingFile(true);
    setError('');

    try {
      const records = await parseConstituencyFile(file);
      setFileParsedRecords(records);
      setSuccessMsg(`Parsed ${records.length} records from ${file.name}!`);
    } catch (err) {
      setError(`Failed to read file: ${err.message}`);
      setFileParsedRecords([]);
    } finally {
      setIsParsingFile(false);
    }
  };

  // Top Bulk Import Processor
  const handleExecuteTopBulkImport = async () => {
    setBulkResult(null);
    setError('');

    try {
      let itemsToImport = [];

      if (bulkUploadTab === 'file') {
        if (fileParsedRecords.length === 0) {
          setError('Please select a valid CSV or Excel file first.');
          return;
        }
        itemsToImport = fileParsedRecords.map((r, idx) => ({
          name: r.name || `Constituency ${idx + 1}`,
          state: r.state || 'Uttar Pradesh',
          constituencyMP: r.constituencyMP || `${r.name} MP`,
          constituencyMLA: r.constituencyMLA || `${r.name} MLA`,
          population: r.population || 400000,
          voterCount: r.voterCount || r.electoralVoters || 320000,
          totalBooths: r.totalBooths || 300,
          pastWinnerName: r.pastWinnerName || 'Candidate',
          pastWinnerParty: r.pastWinnerParty || 'BJP',
          literacyRate: r.literacyRate || 80,
          genderRatio: r.genderRatio || 920,
          urbanPct: r.urbanPct || 60,
          ruralPct: r.ruralPct || 40,
          youthPct: r.youthPct || 35,
          topKeyLocalIssues: Array.isArray(r.topKeyLocalIssues) ? r.topKeyLocalIssues.join(', ') : (r.topKeyLocalIssues || '')
        }));
      } else {
        const lines = bulkCsvText.trim().split('\n');
        if (lines.length < 2) {
          setError('Please enter a header row and at least 1 data row in CSV format.');
          return;
        }

        const header = lines[0].split(',').map(h => h.trim().toLowerCase());
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          const values = lines[i].split(',').map(v => v.trim());

          const nameIdx = header.indexOf('name');
          const stateIdx = header.indexOf('state');
          const mpIdx = header.indexOf('constituencymp');
          const mlaIdx = header.indexOf('constituencymla');
          const popIdx = header.indexOf('population');
          const voterIdx = header.indexOf('voters');
          const boothIdx = header.indexOf('booths');
          const winnerIdx = header.indexOf('winner');
          const partyIdx = header.indexOf('party');

          itemsToImport.push({
            name: values[nameIdx !== -1 ? nameIdx : 0] || `Ward ${i}`,
            state: values[stateIdx !== -1 ? stateIdx : 1] || 'Uttar Pradesh',
            constituencyMP: values[mpIdx !== -1 ? mpIdx : 2] || 'Varanasi MP',
            constituencyMLA: values[mlaIdx !== -1 ? mlaIdx : 3] || 'Varanasi MLA',
            population: parseInt(values[popIdx !== -1 ? popIdx : 4] || '400000', 10),
            voterCount: parseInt(values[voterIdx !== -1 ? voterIdx : 5] || '320000', 10),
            totalBooths: parseInt(values[boothIdx !== -1 ? boothIdx : 6] || '300', 10),
            pastWinnerName: values[winnerIdx !== -1 ? winnerIdx : 7] || 'Candidate',
            pastWinnerParty: values[partyIdx !== -1 ? partyIdx : 8] || 'BJP'
          });
        }
      }

      const res = await bulkUploadConstituenciesApi(itemsToImport);
      setBulkResult(res);
      setSuccessMsg(`✅ Bulk Import Executed Successfully! Processed ${itemsToImport.length} constituency records.`);
      setFileParsedRecords([]);
      setSelectedUploadFile(null);
      fetchConstituencies();
    } catch (err) {
      setError(err.message || 'Bulk upload failed');
    }
  };

  // Initial Fetch
  useEffect(() => {
    fetchConstituencies();
  }, [stateFilter, electionTypeFilter, minPopulation, maxPopulation]);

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

      const res = await getConstituenciesApi(params);
      let dataList = res.data || [];

      // Enforce candidate scope to authorized constituency only
      if (isCandidate && effectiveAuthConstituency) {
        const targetAuth = effectiveAuthConstituency.toLowerCase().trim();
        const candidateFiltered = dataList.filter(c => 
          c.name.toLowerCase().includes(targetAuth) || 
          targetAuth.includes(c.name.toLowerCase()) ||
          (c.constituencyMP && c.constituencyMP.toLowerCase().includes(targetAuth)) ||
          (c.constituencyMLA && c.constituencyMLA.toLowerCase().includes(targetAuth))
        );
        if (candidateFiltered.length > 0) {
          dataList = candidateFiltered;
        }
      }

      setConstituencies(dataList);
      setCacheStatus(res.cached ? 'HIT' : 'MISS');
      setQueryTimeMs(res.queryTimeMs || 12);

      if (dataList.length > 0 && !selectedConstituency) {
        setSelectedConstituency(dataList[0]);
      } else if (selectedConstituency) {
        // Refresh selected if present
        const updatedSel = dataList.find(c => String(c.id) === String(selectedConstituency.id));
        if (updatedSel) setSelectedConstituency(updatedSel);
      }
    } catch (err) {
      setError(err.message || 'Failed to load constituencies');
    } finally {
      setLoading(false);
    }
  };

  // Autocomplete handling
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      const matches = constituencies.filter(c =>
        c.name.toLowerCase().includes(val.toLowerCase()) ||
        c.state.toLowerCase().includes(val.toLowerCase()) ||
        (c.constituencyMP && c.constituencyMP.toLowerCase().includes(val.toLowerCase())) ||
        (c.constituencyMLA && c.constituencyMLA.toLowerCase().includes(val.toLowerCase()))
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
    try {
      await clearConstituenciesCacheApi();
      setSuccessMsg('Redis Cache Buffer Flushed Successfully');
      fetchConstituencies();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to clear cache');
    }
  };

  // Comparison toggle
  const toggleComparison = (constituency) => {
    if (comparisonList.some(c => String(c.id) === String(constituency.id))) {
      setComparisonList(comparisonList.filter(c => String(c.id) !== String(constituency.id)));
    } else {
      if (comparisonList.length >= 3) {
        setError('You can compare a maximum of 3 constituencies side-by-side.');
        setTimeout(() => setError(''), 3000);
        return;
      }
      setComparisonList([...comparisonList, constituency]);
    }
  };

  // Admin CRUD Form Openers
  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      customId: `CST-${Math.floor(100 + Math.random() * 900)}`,
      constituencyMP: '',
      constituencyMLA: '',
      name: '',
      state: 'Uttar Pradesh',
      population: 450000,
      voterCount: 360000,
      totalBooths: 320,
      pastWinnerName: '',
      pastWinnerParty: 'BJP',
      victoryMarginVotes: 15000,
      victoryMarginPct: 5.5,
      literacyRate: 80.0,
      genderRatio: 920,
      urbanPct: 65,
      ruralPct: 35,
      youthPct: 38,
      agriculturePct: 20,
      workingClassPct: 42,
      topKeyLocalIssues: 'Water & Sewage Treatment, Youth Jobs, Traffic Management, Road Infrastructure'
    });
    setShowAdminModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEditModal = (c) => {
    setIsEditing(true);
    setEditingId(c.id);
    setFormData({
      customId: c.id || '',
      constituencyMP: c.constituencyMP || `${c.name} (Lok Sabha)`,
      constituencyMLA: c.constituencyMLA || `${c.name} (Assembly)`,
      name: c.name || '',
      state: c.state || 'Uttar Pradesh',
      population: c.population || c.totalPopulation || 400000,
      voterCount: c.voterCount || c.electoralVoters || 320000,
      totalBooths: c.totalBooths || 300,
      pastWinnerName: c.pastWinnerName || '',
      pastWinnerParty: c.pastWinnerParty || 'BJP',
      victoryMarginVotes: c.victoryMarginVotes || 10000,
      victoryMarginPct: c.victoryMarginPct || 5.0,
      literacyRate: c.literacyRate || 80,
      genderRatio: c.genderRatio || 920,
      urbanPct: c.urbanPct || c.urbanRuralMix?.urbanPct || 60,
      ruralPct: c.ruralPct || c.urbanRuralMix?.ruralPct || 40,
      youthPct: c.youthPct || 35,
      agriculturePct: c.agriculturePct || 25,
      workingClassPct: c.workingClassPct || 40,
      topKeyLocalIssues: Array.isArray(c.topKeyLocalIssues)
        ? c.topKeyLocalIssues.join(', ')
        : (c.topKeyLocalIssues || '')
    });
    setShowAdminModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveConstituency = async (e) => {
    e.preventDefault();
    setError('');

    // Validations
    if (!formData.name.trim()) {
      setError('Validation Error: Constituency Name is required.');
      return;
    }
    if (formData.population <= 0) {
      setError('Validation Error: Total Population must be greater than 0.');
      return;
    }
    if (formData.genderRatio < 800 || formData.genderRatio > 1200) {
      setError('Validation Error: Gender Ratio must be between 800 and 1200 per 1000 males.');
      return;
    }
    if (formData.literacyRate < 0 || formData.literacyRate > 100) {
      setError('Validation Error: Literacy Rate must be between 0% and 100%.');
      return;
    }

    try {
      const payload = {
        id: formData.customId,
        constituencyMP: formData.constituencyMP,
        constituencyMLA: formData.constituencyMLA,
        name: formData.name.trim(),
        state: formData.state.trim(),
        population: parseInt(formData.population, 10),
        totalPopulation: parseInt(formData.population, 10),
        voterCount: parseInt(formData.voterCount, 10),
        electoralVoters: parseInt(formData.voterCount, 10),
        totalBooths: parseInt(formData.totalBooths, 10),
        pastWinnerName: formData.pastWinnerName,
        pastWinnerParty: formData.pastWinnerParty,
        victoryMarginVotes: parseInt(formData.victoryMarginVotes, 10),
        victoryMarginPct: parseFloat(formData.victoryMarginPct),
        literacyRate: parseFloat(formData.literacyRate),
        genderRatio: parseInt(formData.genderRatio, 10),
        urbanPct: parseInt(formData.urbanPct, 10),
        ruralPct: parseInt(formData.ruralPct, 10),
        youthPct: parseInt(formData.youthPct, 10),
        agriculturePct: parseInt(formData.agriculturePct, 10),
        workingClassPct: parseInt(formData.workingClassPct, 10),
        topKeyLocalIssues: formData.topKeyLocalIssues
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
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save constituency record');
    }
  };

  // Admin Master Data Filtered Records (Name, State, Constituency MP, Constituency MLA)
  const uniqueStatesList = useMemo(() => {
    const states = Array.from(new Set(constituencies.map(c => c.state).filter(Boolean)));
    return states.sort((a, b) => a.localeCompare(b));
  }, [constituencies]);

  const adminFilteredConstituencies = useMemo(() => {
    return constituencies.filter(c => {
      // 1. Name Filter
      if (adminFilterName && adminFilterName.trim()) {
        const query = adminFilterName.trim().toLowerCase();
        if (!c.name || !c.name.toLowerCase().includes(query)) return false;
      }
      // 2. State Filter
      if (adminFilterState && adminFilterState !== 'All') {
        if (!c.state || c.state.toLowerCase() !== adminFilterState.trim().toLowerCase()) return false;
      }
      // 3. MP Filter
      if (adminFilterMP && adminFilterMP.trim()) {
        const mpQuery = adminFilterMP.trim().toLowerCase();
        const mpVal = (c.constituencyMP || `${c.name} MP` || '').toLowerCase();
        if (!mpVal.includes(mpQuery)) return false;
      }
      // 4. MLA Filter
      if (adminFilterMLA && adminFilterMLA.trim()) {
        const mlaQuery = adminFilterMLA.trim().toLowerCase();
        const mlaVal = (c.constituencyMLA || `${c.name} MLA` || '').toLowerCase();
        if (!mlaVal.includes(mlaQuery)) return false;
      }
      return true;
    });
  }, [constituencies, adminFilterName, adminFilterState, adminFilterMP, adminFilterMLA]);

  // Reset page to 1 whenever filters change
  useEffect(() => {
    setAdminCurrentPage(1);
  }, [adminFilterName, adminFilterState, adminFilterMP, adminFilterMLA, adminPageSize]);

  // Pagination calculation
  const totalAdminPages = Math.max(1, Math.ceil(adminFilteredConstituencies.length / adminPageSize));
  const validAdminCurrentPage = Math.min(Math.max(1, adminCurrentPage), totalAdminPages);
  const adminStartIndex = (validAdminCurrentPage - 1) * adminPageSize;
  const adminEndIndex = Math.min(adminStartIndex + adminPageSize, adminFilteredConstituencies.length);
  const paginatedAdminConstituencies = adminFilteredConstituencies.slice(adminStartIndex, adminEndIndex);

  // Bulk Selection Handlers
  const handleToggleSelectAllVisible = () => {
    const visibleIds = paginatedAdminConstituencies.map(c => String(c.id));
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedAdminIds.includes(id));
    if (allVisibleSelected) {
      setSelectedAdminIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedAdminIds(prev => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSelectAllFiltered = () => {
    const allFilteredIds = adminFilteredConstituencies.map(c => String(c.id));
    setSelectedAdminIds(allFilteredIds);
  };

  const handleToggleSelectOne = (id) => {
    const strId = String(id);
    setSelectedAdminIds(prev =>
      prev.includes(strId) ? prev.filter(i => i !== strId) : [...prev, strId]
    );
  };

  const handleClearSelection = () => {
    setSelectedAdminIds([]);
  };

  const handleResetAdminFilters = () => {
    setAdminFilterName('');
    setAdminFilterState('All');
    setAdminFilterMP('');
    setAdminFilterMLA('');
    setAdminCurrentPage(1);
  };

  // Bulk Delete with Precaution Modal
  const handleOpenBulkDeleteModal = () => {
    if (selectedAdminIds.length === 0) return;
    setBulkDeleteConfirmText('');
    setBulkDeleteAcknowledged(false);
    setShowBulkDeleteModal(true);
  };

  const handleExecuteBulkDelete = async () => {
    if (selectedAdminIds.length === 0) return;
    if (bulkDeleteConfirmText.trim().toUpperCase() !== 'DELETE' || !bulkDeleteAcknowledged) {
      setError('Precaution verification not satisfied. Please type DELETE and check the acknowledgement box.');
      return;
    }

    setIsDeletingBulk(true);
    setError('');
    try {
      const res = await bulkDeleteConstituenciesApi(selectedAdminIds);
      const count = res.deletedCount || selectedAdminIds.length;
      setSuccessMsg(`✅ Permanently deleted ${count} constituency records with full safety precautions.`);
      
      if (selectedConstituency && selectedAdminIds.includes(String(selectedConstituency.id))) {
        setSelectedConstituency(null);
      }
      
      setSelectedAdminIds([]);
      setShowBulkDeleteModal(false);
      fetchConstituencies();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete selected constituencies');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  // Single Item Delete Precaution
  const handleOpenSingleDeleteModal = (c) => {
    setItemToDelete(c);
  };

  const handleConfirmSingleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeletingSingle(true);
    setError('');
    try {
      await deleteConstituencyApi(itemToDelete.id);
      setSuccessMsg(`Deleted constituency "${itemToDelete.name}".`);
      if (selectedConstituency && String(selectedConstituency.id) === String(itemToDelete.id)) {
        setSelectedConstituency(null);
      }
      setSelectedAdminIds(prev => prev.filter(id => String(id) !== String(itemToDelete.id)));
      setItemToDelete(null);
      fetchConstituencies();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete constituency');
    } finally {
      setIsDeletingSingle(false);
    }
  };

  const handleDeleteConstituency = (id, name) => {
    const target = constituencies.find(c => String(c.id) === String(id)) || { id, name };
    handleOpenSingleDeleteModal(target);
  };

  // Bulk Upload Processing
  const handleBulkSubmit = async () => {
    setBulkResult(null);
    setError('');
    try {
      const lines = bulkCsvText.trim().split('\n');
      if (lines.length < 2) {
        setError('Please enter a header row and at least 1 data row in CSV format.');
        return;
      }

      const header = lines[0].split(',').map(h => h.trim().toLowerCase());
      const items = [];

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const values = lines[i].split(',').map(v => v.trim());

        const nameIdx = header.indexOf('name');
        const stateIdx = header.indexOf('state');
        const mpIdx = header.indexOf('constituencymp');
        const mlaIdx = header.indexOf('constituencymla');
        const popIdx = header.indexOf('population');
        const voterIdx = header.indexOf('voters');
        const boothIdx = header.indexOf('booths');
        const winnerIdx = header.indexOf('winner');
        const partyIdx = header.indexOf('party');

        items.push({
          name: values[nameIdx !== -1 ? nameIdx : 0] || `Ward ${i}`,
          state: values[stateIdx !== -1 ? stateIdx : 1] || 'Uttar Pradesh',
          constituencyMP: values[mpIdx !== -1 ? mpIdx : 2] || 'Varanasi MP',
          constituencyMLA: values[mlaIdx !== -1 ? mlaIdx : 3] || 'Varanasi MLA',
          population: parseInt(values[popIdx !== -1 ? popIdx : 4] || '400000', 10),
          voterCount: parseInt(values[voterIdx !== -1 ? voterIdx : 5] || '320000', 10),
          totalBooths: parseInt(values[boothIdx !== -1 ? boothIdx : 6] || '300', 10),
          pastWinnerName: values[winnerIdx !== -1 ? winnerIdx : 7] || 'Candidate',
          pastWinnerParty: values[partyIdx !== -1 ? partyIdx : 8] || 'BJP'
        });
      }

      const res = await bulkUploadConstituenciesApi(items);
      setBulkResult(res);
      fetchConstituencies();
    } catch (err) {
      setError(err.message || 'Bulk upload failed');
    }
  };

  const handleDownloadReport = (customDataset = null, customLabel = '') => {
    try {
      let targetList = [];
      let contextLabel = customLabel;

      if (customDataset && Array.isArray(customDataset)) {
        targetList = customDataset;
      } else if (activeTab === 'admin') {
        if (selectedAdminIds.length > 0) {
          targetList = constituencies.filter(c => selectedAdminIds.includes(String(c.id)));
          contextLabel = contextLabel || 'selected_admin';
        } else {
          targetList = adminFilteredConstituencies;
          contextLabel = contextLabel || 'admin_directory';
        }
      } else if (activeTab === 'compare' && comparisonList.length > 0) {
        targetList = comparisonList;
        contextLabel = contextLabel || 'comparison_matrix';
      } else {
        targetList = constituencies;
        contextLabel = contextLabel || (electionTypeFilter !== 'All' ? electionTypeFilter.toLowerCase() : 'pc_ac_dataset');
      }

      if (!targetList || targetList.length === 0) {
        setError('No constituency records available in the current filtered view to export.');
        return;
      }

      const activeState = activeTab === 'admin' ? adminFilterState : stateFilter;
      const activeSearch = activeTab === 'admin' ? adminFilterName : searchQuery;

      const result = exportConstituenciesToCsv(targetList, {
        state: activeState,
        electionType: electionTypeFilter,
        searchQuery: activeSearch,
        customPrefix: `constituency_report_${contextLabel}`
      });

      setSuccessMsg(`📊 Successfully converted ${result.recordCount} filtered constituency records (PC/AC level) from JSON to CSV and downloaded "${result.filename}" (${(result.byteSize / 1024).toFixed(1)} KB) for offline analysis.`);
      setTimeout(() => setSuccessMsg(''), 7000);
    } catch (err) {
      console.error('Constituency report export error:', err);
      setError(`Failed to download constituency report: ${err.message}`);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Helper to format issues as pills/array
  const renderIssuesList = (issues) => {
    if (!issues) return <span className="text-slate-400 italic">None specified</span>;
    const arr = Array.isArray(issues)
      ? issues
      : (typeof issues === 'string' ? issues.split(',').map(s => s.trim()).filter(Boolean) : []);
    
    if (arr.length === 0) return <span className="text-slate-400 italic">None specified</span>;
    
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

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center space-x-2">
            <MapPin className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-extrabold text-slate-900">Constituency Intelligence Engine</h1>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              20-Field Intelligence Spec
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Demographic profiling, MP/MLA mapping, voter demographics, local issue tracking & full CRUD management
          </p>
        </div>

        {/* Redis Cache & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isCandidate ? (
            <div className="flex items-center space-x-2 px-3.5 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 font-bold">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
              <span>Authorized Constituency: <strong className="text-indigo-800">{effectiveAuthConstituency}</strong> ({authorizedState || 'Uttar Pradesh'})</span>
              <span className="px-2 py-0.5 bg-indigo-200/80 text-indigo-900 rounded-md text-[10px] uppercase font-black tracking-wider">Candidate Scope</span>
            </div>
          ) : (
            <>
              <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                <Zap className={`w-4 h-4 ${cacheStatus === 'HIT' ? 'text-emerald-500 fill-emerald-500' : 'text-amber-500'}`} />
                <div>
                  <span className="font-bold text-slate-800">Redis Cache: </span>
                  <span className={cacheStatus === 'HIT' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    {cacheStatus}
                  </span>
                  <span className="text-[10px] text-slate-400 block">{queryTimeMs}ms execution time</span>
                </div>
                <button
                  onClick={handleClearCache}
                  title="Flush 1-hour Redis Cache Buffer"
                  className="p-1 hover:bg-slate-200 rounded text-slate-500 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={handleOpenCreateModal}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Constituency</span>
              </button>

              <button
                onClick={() => handleDownloadReport()}
                className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                title="Download CSV Report of currently filtered PC/AC constituencies"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Download Report</span>
                <span className="px-1.5 py-0.2 bg-blue-200 text-blue-900 rounded-full text-[10px] font-bold">
                  {activeTab === 'admin' ? adminFilteredConstituencies.length : constituencies.length}
                </span>
              </button>

              <button
                onClick={() => {
                  downloadConstituencyTemplate('csv');
                  setSuccessMsg('Downloaded Default CSV Template!');
                }}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
                title="Download Default CSV Template"
              >
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Default CSV Template</span>
              </button>

              <button
                onClick={() => {
                  downloadConstituencyTemplate('xlsx');
                  setSuccessMsg('Downloaded Default Excel (.xlsx) Template!');
                }}
                className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl transition-all flex items-center space-x-1 cursor-pointer shadow-2xs"
                title="Download Default XLSX Spreadsheet Template"
              >
                <FileSpreadsheet className="w-4 h-4 text-purple-600" />
                <span>Default XLSX Template</span>
              </button>

              <button
                onClick={() => setShowTopBulkForm(!showTopBulkForm)}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{showTopBulkForm ? 'Hide Top Upload' : 'Bulk Data Upload'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="cursor-pointer"><X className="w-4 h-4 text-emerald-600" /></button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="cursor-pointer"><X className="w-4 h-4 text-rose-600" /></button>
        </div>
      )}

      {/* 🚀 TOP BULK CSV / EXCEL DATA UPLOAD CARD (NO SCROLLING REQUIRED) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl shrink-0">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-black text-slate-900">
                  Bulk CSV / Excel Data Ingestion & Default Template Downloads
                </h3>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-extrabold uppercase">
                  Top Form (Zero Scroll)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Download pre-configured CSV or Excel sample templates with required 20-field headers, or upload bulk files directly on top.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                downloadConstituencyTemplate('csv');
                setSuccessMsg('Downloaded Default CSV Template!');
              }}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download CSV Template</span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadConstituencyTemplate('xlsx');
                setSuccessMsg('Downloaded Default Excel (.xlsx) Template!');
              }}
              className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl text-xs flex items-center space-x-1 transition-all cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
              <span>Download Excel Template</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTopBulkForm(!showTopBulkForm)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
            >
              {showTopBulkForm ? 'Minimize Form' : 'Expand Form'}
            </button>
          </div>
        </div>

        {showTopBulkForm && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center space-x-2 text-xs">
              <span className="font-extrabold text-slate-700 mr-1">Ingestion Mode:</span>
              <button
                type="button"
                onClick={() => setBulkUploadTab('file')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  bulkUploadTab === 'file'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                📁 Upload CSV / XLSX File
              </button>
              <button
                type="button"
                onClick={() => setBulkUploadTab('paste')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  bulkUploadTab === 'paste'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                📝 Direct Raw CSV Paste
              </button>
            </div>

            {bulkUploadTab === 'file' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="md:col-span-2 p-5 bg-slate-50/80 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 transition-all">
                  <Upload className="w-8 h-8 text-blue-600 animate-bounce" />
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
                      📄 {selectedUploadFile.name} ({(selectedUploadFile.size / 1024).toFixed(1)} KB)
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
                          ✅ {fileParsedRecords.length} Verified Records
                        </span>
                        <p className="text-[10px] text-slate-600 font-medium">
                          Found columns: {Object.keys(fileParsedRecords[0] || {}).slice(0, 4).join(', ')}...
                        </p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                        No file uploaded yet. Choose a CSV/Excel file or download the default template to prepare your constituency dataset.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isParsingFile || fileParsedRecords.length === 0}
                    onClick={handleExecuteTopBulkImport}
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
                    onClick={() => {
                      setBulkCsvText('name,state,constituencymp,constituencymla,population,voters,booths,winner,party\nVaranasi North,Uttar Pradesh,Varanasi Lok Sabha,Varanasi North MLA,420000,340000,310,Ravindra Jaiswal,BJP\nKalyan West,Maharashtra,Kalyan Lok Sabha,Kalyan West MLA,610000,480000,410,Vishwanath Bhoir,SHS');
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                  >
                    Load Sample Preset Data
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  placeholder="name,state,constituencymp,constituencymla,population,voters,booths,winner,party..."
                  className="w-full p-3 font-mono text-[11px] bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleExecuteTopBulkImport}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Process CSV Paste Import</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Autocomplete Search input */}
          <div className="relative">
            <label className="block font-bold text-slate-700 mb-1">Search Constituency (Autocomplete)</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Type name / MP / MLA..."
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => searchQuery.trim().length >= 2 && setShowAutocomplete(true)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            {/* Autocomplete dropdown menu */}
            {showAutocomplete && autocompleteResults.length > 0 && (
              <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto text-xs">
                {autocompleteResults.map(c => (
                  <button
                    key={c.id}
                    onClick={() => handleSelectAutocomplete(c)}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-slate-100 last:border-0 flex justify-between items-center"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">{c.name}</span>
                      <span className="text-[10px] text-slate-500">MP: {c.constituencyMP || 'N/A'}</span>
                    </div>
                    <span className="text-slate-500 text-[10px] font-semibold">{c.state}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* State Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">State Filter</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="All">All States</option>
              <option value="Uttar Pradesh">Uttar Pradesh</option>
              <option value="Bihar">Bihar</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Delhi">Delhi</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
            </select>
          </div>

          {/* Election Type Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Election Type (PC/AC)</label>
            <select
              value={electionTypeFilter}
              onChange={(e) => setElectionTypeFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="All">All Types (PC & AC)</option>
              <option value="Assembly">Assembly (Vidhan Sabha / AC)</option>
              <option value="Parliamentary">Parliamentary (Lok Sabha / PC)</option>
            </select>
          </div>

          {/* Population Min Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Min Population Filter</label>
            <input
              type="number"
              placeholder="Min pop e.g. 300000"
              value={minPopulation}
              onChange={(e) => setMinPopulation(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          {/* Download Report Column */}
          <div className="flex flex-col justify-end">
            <label className="block font-bold text-slate-700 mb-1">Export Offline Analysis</label>
            <button
              type="button"
              onClick={() => handleDownloadReport()}
              className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              title="Download Report: Converts filtered JSON dataset (PC/AC level) to CSV for offline analysis"
            >
              <Download className="w-4 h-4" />
              <span>Download Report</span>
              <span className="px-1.5 py-0.2 bg-emerald-800 text-emerald-100 rounded-full text-[10px]">
                {activeTab === 'admin' ? adminFilteredConstituencies.length : constituencies.length}
              </span>
            </button>
          </div>
        </div>

        {/* View Tabs & Comparison Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-bold">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'overview' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              20-Field Intelligence Specs
            </button>
            <button
              onClick={() => setActiveTab('voters')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'voters' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Voters Management (Electorate)
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'history' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              3-Election History
            </button>
            <button
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'map' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              GIS Boundary Layer
            </button>
            <button
              onClick={() => setActiveTab('compare')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'compare' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Compare Matrix ({comparisonList.length}/3)
            </button>
            {!isCandidate && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'admin' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Admin Master Data ({constituencies.length})
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2.5">
            {selectedConstituency && (
              <div className="flex items-center space-x-2 text-slate-700">
                <span>Active Selection:</span>
                <span className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg font-bold flex items-center space-x-1">
                  <span>{selectedConstituency.name}</span>
                  <span className="text-slate-400">({selectedConstituency.state})</span>
                </span>
              </div>
            )}
            <button
              onClick={() => handleDownloadReport()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 text-xs cursor-pointer"
              title="Download Report: Converts filtered JSON records (PC/AC level) to CSV for offline analysis"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Download Report (CSV)</span>
              <span className="px-1.5 py-0.2 bg-blue-800 text-blue-100 rounded-full text-[10px]">
                {activeTab === 'admin' ? adminFilteredConstituencies.length : constituencies.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Voters Management Tab */}
      {activeTab === 'voters' && (
        <VotersManagementModule selectedConstituencyName={selectedConstituency?.name} />
      )}

      {/* Main Selected Constituency Content */}
      {selectedConstituency && activeTab !== 'admin' && activeTab !== 'compare' && activeTab !== 'voters' && (
        <div className="space-y-6">
          {/* Key Hero Cards displaying key 20-field specs */}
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
              <p className="text-xs font-black text-blue-800 truncate">{selectedConstituency.constituencyMP || `${selectedConstituency.name} MP`}</p>
              <span className="text-[10px] text-slate-500 block mt-1">Lok Sabha Segment</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Constituency (MLA)</span>
              <p className="text-xs font-black text-indigo-800 truncate">{selectedConstituency.constituencyMLA || `${selectedConstituency.name} MLA`}</p>
              <span className="text-[10px] text-slate-500 block mt-1">Vidhan Sabha Segment</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Total Population</span>
              <p className="text-xl font-black text-slate-900">{(selectedConstituency.population || selectedConstituency.totalPopulation || 0).toLocaleString()}</p>
              <span className="text-[10px] text-slate-500">{selectedConstituency.voterCount?.toLocaleString()} Voters</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Polling Booths</span>
              <p className="text-xl font-black text-emerald-700">{selectedConstituency.totalBooths || 0}</p>
              <span className="text-[10px] text-slate-500">Total Polling Booths</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Winner & Margin</span>
              <p className="text-xs font-black text-slate-900 truncate">{selectedConstituency.pastWinnerName || 'N/A'}</p>
              <div className="flex items-center space-x-1 mt-1">
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[10px]">
                  {selectedConstituency.pastWinnerParty || 'IND'}
                </span>
                <span className="text-emerald-700 font-bold text-[10px]">
                  +{selectedConstituency.victoryMarginVotes?.toLocaleString()} ({selectedConstituency.victoryMarginPct}%)
                </span>
              </div>
            </div>
          </div>

          {/* TAB 1: 20-Field Intelligence Specs Overview */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Comprehensive 20-Field Property Matrix */}
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Complete 20-Field Constituency Intelligence Record</span>
                  </h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleDownloadReport([selectedConstituency], selectedConstituency.name.toLowerCase().replace(/\s+/g, '_'))}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1 border border-emerald-200 cursor-pointer"
                      title="Download Report (CSV) for this constituency"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download Report (CSV)</span>
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(selectedConstituency)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Record</span>
                    </button>
                    <button
                      onClick={() => handleDeleteConstituency(selectedConstituency.id, selectedConstituency.name)}
                      className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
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
                      <span className="font-bold text-slate-900">{selectedConstituency.state}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Constituency (MP):</span>
                      <span className="font-bold text-blue-700">{selectedConstituency.constituencyMP || `${selectedConstituency.name} MP`}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Constituency (MLA):</span>
                      <span className="font-bold text-indigo-700">{selectedConstituency.constituencyMLA || `${selectedConstituency.name} MLA`}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-emerald-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      2. Population & Electoral Stats
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Total Population:</span>
                      <span className="font-bold text-slate-900">{(selectedConstituency.population || selectedConstituency.totalPopulation || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Electoral Voters:</span>
                      <span className="font-bold text-slate-900">{(selectedConstituency.voterCount || selectedConstituency.electoralVoters || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Total Booths:</span>
                      <span className="font-bold text-emerald-700">{selectedConstituency.totalBooths || 0} Booths</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-amber-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      3. Electoral Results & Margins
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Past Winner Candidate:</span>
                      <span className="font-bold text-slate-900">{selectedConstituency.pastWinnerName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Winner Party:</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-black rounded text-[10px]">
                        {selectedConstituency.pastWinnerParty || 'IND'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Victory Margin (Votes):</span>
                      <span className="font-bold text-emerald-700">+{selectedConstituency.victoryMarginVotes?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Victory Margin (%):</span>
                      <span className="font-bold text-emerald-700">{selectedConstituency.victoryMarginPct}%</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <span className="font-extrabold text-purple-900 uppercase text-[10px] tracking-wider block border-b border-slate-200 pb-1">
                      4. Demographic Breakdown
                    </span>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Literacy Rate (%):</span>
                      <span className="font-bold text-slate-900">{selectedConstituency.literacyRate}%</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Gender Ratio (per 1000 M):</span>
                      <span className="font-bold text-slate-900">{selectedConstituency.genderRatio} / 1000</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Urban % / Rural %:</span>
                      <span className="font-bold text-slate-900">
                        {selectedConstituency.urbanPct || selectedConstituency.urbanRuralMix?.urbanPct || 50}% U / {selectedConstituency.ruralPct || selectedConstituency.urbanRuralMix?.ruralPct || 50}% R
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Youth Demographic %:</span>
                      <span className="font-bold text-blue-600">{selectedConstituency.youthPct || 35}%</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-semibold">Agriculture Demographic %:</span>
                      <span className="font-bold text-emerald-600">{selectedConstituency.agriculturePct || 25}%</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-semibold">Working Class %:</span>
                      <span className="font-bold text-indigo-600">{selectedConstituency.workingClassPct || 40}%</span>
                    </div>
                  </div>
                </div>

                {/* Top Key Local Issues */}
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

                {/* Urban / Rural Split */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>Urban vs Rural Split</span>
                    <span className="text-slate-600">
                      {selectedConstituency.urbanPct || selectedConstituency.urbanRuralMix?.urbanPct || 50}% U | {selectedConstituency.ruralPct || selectedConstituency.urbanRuralMix?.ruralPct || 50}% R
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-emerald-100 rounded-full overflow-hidden flex">
                    <div
                      className="bg-blue-600 h-full text-[9px] text-white font-bold flex items-center justify-center"
                      style={{ width: `${selectedConstituency.urbanPct || selectedConstituency.urbanRuralMix?.urbanPct || 50}%` }}
                    />
                    <div
                      className="bg-emerald-500 h-full text-[9px] text-white font-bold flex items-center justify-center"
                      style={{ width: `${selectedConstituency.ruralPct || selectedConstituency.urbanRuralMix?.ruralPct || 50}%` }}
                    />
                  </div>
                </div>

                {/* Youth Demographic % */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Youth Demographic % (18-35 Yrs)</span>
                    <span className="font-bold text-blue-600">{selectedConstituency.youthPct || 35}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${selectedConstituency.youthPct || 35}%` }} />
                  </div>
                </div>

                {/* Agriculture Demographic % */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Agriculture Demographic %</span>
                    <span className="font-bold text-emerald-600">{selectedConstituency.agriculturePct || 25}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${selectedConstituency.agriculturePct || 25}%` }} />
                  </div>
                </div>

                {/* Working Class Demographic % */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Working Class Demographic %</span>
                    <span className="font-bold text-indigo-600">{selectedConstituency.workingClassPct || 40}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${selectedConstituency.workingClassPct || 40}%` }} />
                  </div>
                </div>

                {/* Literacy Rate Gauge */}
                <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Literacy Rate Index</span>
                    <span className="font-bold text-amber-600">{selectedConstituency.literacyRate}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: `${selectedConstituency.literacyRate}%` }} />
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
                    {selectedConstituency.electionHistory?.map((hist, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{hist.year}</td>
                        <td className="p-3 font-semibold">{hist.winner}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded">
                            {hist.party}
                          </span>
                        </td>
                        <td className="p-3">{hist.votes?.toLocaleString() || 'N/A'}</td>
                        <td className="p-3">{hist.runnerUpParty || 'N/A'}</td>
                        <td className="p-3 font-bold text-emerald-700">+{hist.margin?.toLocaleString()} votes</td>
                        <td className="p-3">{hist.turnoutPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Interactive PostgreSQL GIS Map */}
          {activeTab === 'map' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span>Boundary & Polling Booth GIS Layer</span>
                <span className="text-xs font-semibold text-blue-600">{selectedConstituency.totalBooths} Polling Booths Mapped in PostgreSQL</span>
              </h3>

              <RealConstituencyGisMap constituency={selectedConstituency} />
            </div>
          )}

          {/* Attribution Footer */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 flex flex-col md:flex-row justify-between items-center gap-2">
            <div className="flex items-center space-x-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <span className="font-bold text-slate-800">Attributions:</span>
              <span>{selectedConstituency.dataSources?.join(', ') || 'Election Commission of India (ECI)'}</span>
            </div>
            <span className="text-[10px] text-slate-400">Verified for Campaign OS Compliance</span>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Matrix */}
      {activeTab === 'compare' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Side-by-Side Constituency Comparison Matrix</h3>
              <p className="text-xs text-slate-500">Compare up to 3 constituencies across all 20-field specs</p>
            </div>
            <div className="flex items-center space-x-2">
              {comparisonList.length > 0 ? (
                <button
                  onClick={() => handleDownloadReport(comparisonList, 'comparison_matrix')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
                  title="Download CSV Comparison Report for offline analysis"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Comparison Report ({comparisonList.length})</span>
                </button>
              ) : (
                <span className="text-xs text-amber-600 font-bold bg-amber-50 px-3 py-1 rounded-xl">
                  Select constituencies from Admin Master Data or dropdown to compare
                </span>
              )}
            </div>
          </div>

          {comparisonList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {comparisonList.map((c) => (
                <div key={c.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">{c.name}</h4>
                      <span className="text-[10px] text-slate-500">{c.state}</span>
                    </div>
                    <button
                      onClick={() => toggleComparison(c)}
                      className="p-1 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors"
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
                      <span className="text-blue-700 font-bold truncate max-w-[140px]">{c.constituencyMP || `${c.name} MP`}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Constituency (MLA):</span>
                      <span className="text-indigo-700 font-bold truncate max-w-[140px]">{c.constituencyMLA || `${c.name} MLA`}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Total Population:</span>
                      <span className="text-slate-900 font-bold">{(c.population || c.totalPopulation || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Electoral Voters:</span>
                      <span className="text-slate-900 font-bold">{(c.voterCount || c.electoralVoters || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Total Booths:</span>
                      <span className="text-emerald-700 font-bold">{c.totalBooths || 0}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Past Winner Candidate:</span>
                      <span className="text-slate-900 font-bold">{c.pastWinnerName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Winner Party:</span>
                      <span className="text-blue-700 font-bold">{c.pastWinnerParty || 'IND'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Victory Margin (Votes):</span>
                      <span className="text-emerald-700 font-bold">+{c.victoryMarginVotes?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Victory Margin (%):</span>
                      <span className="text-emerald-700 font-bold">{c.victoryMarginPct}%</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Literacy Rate (%):</span>
                      <span className="text-slate-900 font-bold">{c.literacyRate}%</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Gender Ratio:</span>
                      <span className="text-slate-900 font-bold">{c.genderRatio} / 1000 M</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Urban % / Rural %:</span>
                      <span className="text-slate-900 font-bold">{c.urbanPct || c.urbanRuralMix?.urbanPct || 50}% U / {c.ruralPct || c.urbanRuralMix?.ruralPct || 50}% R</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Youth Demographic %:</span>
                      <span className="text-blue-600 font-bold">{c.youthPct || 35}%</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Agriculture Demographic %:</span>
                      <span className="text-emerald-600 font-bold">{c.agriculturePct || 25}%</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">Working Class Demographic %:</span>
                      <span className="text-indigo-600 font-bold">{c.workingClassPct || 40}%</span>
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
              No constituencies selected for side-by-side comparison. Click "Admin Master Data" tab and hit "+ Compare" on any record.
            </div>
          )}
        </div>
      )}

      {/* Admin Master Data Table with full 20-Field support, Filters, Pagination, and Bulk Actions */}
      {activeTab === 'admin' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          {/* Top Header */}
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
                Complete Create, Read, Update, and Filter Directory with pagination and precautionary bulk deletion
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {(adminFilterName || (adminFilterState && adminFilterState !== 'All') || adminFilterMP || adminFilterMLA) && (
                <button
                  onClick={handleResetAdminFilters}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center space-x-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
              <button
                onClick={() => handleDownloadReport()}
                className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
                title="Download CSV Report of filtered admin records"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>Download Report ({adminFilteredConstituencies.length})</span>
              </button>
              <button
                onClick={handleOpenCreateModal}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Constituency</span>
              </button>
            </div>
          </div>

          {/* 4 Dedicated Filters Bar */}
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
              {/* Filter 1: Name */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  Constituency Name
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminFilterName}
                    onChange={(e) => setAdminFilterName(e.target.value)}
                    placeholder="Filter by Name (e.g. Varanasi)..."
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {adminFilterName && (
                    <button
                      onClick={() => setAdminFilterName('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter 2: State */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  State
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={adminFilterState}
                    onChange={(e) => setAdminFilterState(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="All">All States ({uniqueStatesList.length})</option>
                    {uniqueStatesList.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Filter 3: Constituency (MP) */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  Constituency (MP)
                </label>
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
                    <button
                      onClick={() => setAdminFilterMP('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter 4: Constituency (MLA) */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  Constituency (MLA)
                </label>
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
                    <button
                      onClick={() => setAdminFilterMLA('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bulk Selection Action Toolbar (when items selected) */}
          {selectedAdminIds.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 animate-in fade-in">
              <div className="flex items-center space-x-2 text-xs text-amber-900 font-bold">
                <CheckSquare className="w-4 h-4 text-amber-700" />
                <span>
                  {selectedAdminIds.length} {selectedAdminIds.length === 1 ? 'record' : 'records'} selected for batch operation
                </span>
                <span className="text-amber-600 text-[11px] font-normal">
                  ({Math.round((selectedAdminIds.length / (adminFilteredConstituencies.length || 1)) * 100)}% of filtered view)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleToggleSelectAllVisible}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] transition-colors"
                >
                  {paginatedAdminConstituencies.every(c => selectedAdminIds.includes(String(c.id)))
                    ? 'Deselect Page'
                    : `Select Page (${paginatedAdminConstituencies.length})`}
                </button>
                {adminFilteredConstituencies.length > paginatedAdminConstituencies.length && (
                  <button
                    onClick={handleSelectAllFiltered}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] transition-colors"
                  >
                    Select All {adminFilteredConstituencies.length} Filtered
                  </button>
                )}
                <button
                  onClick={handleClearSelection}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-amber-200 text-slate-700 font-semibold rounded-lg text-[11px] transition-colors cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  onClick={() => handleDownloadReport()}
                  className="px-3 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 font-bold rounded-lg text-xs transition-colors flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Download CSV Report of selected records for offline analysis"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>Download Report ({selectedAdminIds.length})</span>
                </button>
                <button
                  onClick={handleOpenBulkDeleteModal}
                  className="px-3.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected ({selectedAdminIds.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* Table Directory with 20-Field Spec and Selection */}
          <div className="overflow-x-auto text-xs border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse min-w-[1300px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase text-[10px] tracking-wider">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedAdminConstituencies.length > 0 &&
                        paginatedAdminConstituencies.every(c => selectedAdminIds.includes(String(c.id)))
                      }
                      onChange={handleToggleSelectAllVisible}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                      title="Select all on this page"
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
                  <th className="p-2.5">Demographics (Youth/Agri/Work)</th>
                  <th className="p-2.5">Top Local Issues</th>
                  <th className="p-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {paginatedAdminConstituencies.length > 0 ? (
                  paginatedAdminConstituencies.map((c) => {
                    const isSelected = selectedAdminIds.includes(String(c.id));
                    return (
                      <tr
                        key={c.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-amber-50/70 hover:bg-amber-100/70' : 'hover:bg-slate-50'
                        }`}
                      >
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
                            {c.state}
                          </span>
                        </td>
                        <td className="p-2.5 font-semibold text-blue-700">{c.constituencyMP || `${c.name} MP`}</td>
                        <td className="p-2.5 font-semibold text-indigo-700">{c.constituencyMLA || `${c.name} MLA`}</td>
                        <td className="p-2.5 font-semibold">{(c.population || c.totalPopulation || 0).toLocaleString()}</td>
                        <td className="p-2.5 font-semibold text-slate-700">{(c.voterCount || c.electoralVoters || 0).toLocaleString()}</td>
                        <td className="p-2.5 font-bold text-emerald-700">{c.totalBooths || 0}</td>
                        <td className="p-2.5">
                          <span className="font-semibold">{c.pastWinnerName || 'N/A'}</span>{' '}
                          <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[9px]">
                            {c.pastWinnerParty || 'IND'}
                          </span>
                        </td>
                        <td className="p-2.5 text-emerald-700 font-bold whitespace-nowrap">
                          +{c.victoryMarginVotes?.toLocaleString()} ({c.victoryMarginPct}%)
                        </td>
                        <td className="p-2.5">{c.literacyRate}%</td>
                        <td className="p-2.5">{c.genderRatio}</td>
                        <td className="p-2.5 font-semibold whitespace-nowrap">
                          {c.urbanPct || c.urbanRuralMix?.urbanPct || 50}% U / {c.ruralPct || c.urbanRuralMix?.ruralPct || 50}% R
                        </td>
                        <td className="p-2.5 text-[10px] font-semibold text-slate-600 whitespace-nowrap">
                          Y: {c.youthPct || 35}% | A: {c.agriculturePct || 25}% | W: {c.workingClassPct || 40}%
                        </td>
                        <td className="p-2.5 max-w-[200px] truncate text-[11px] text-slate-600" title={c.topKeyLocalIssues}>
                          {c.topKeyLocalIssues || 'N/A'}
                        </td>
                        <td className="p-2.5">
                          <div className="flex items-center justify-center space-x-1.5">
                            <button
                              onClick={() => { setSelectedConstituency(c); setActiveTab('overview'); }}
                              className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-bold text-[10px]"
                            >
                              Select
                            </button>
                            <button
                              onClick={() => toggleComparison(c)}
                              className={`px-2 py-1 rounded font-bold text-[10px] ${
                                comparisonList.some(item => String(item.id) === String(c.id))
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {comparisonList.some(item => String(item.id) === String(c.id)) ? 'Comparing' : '+ Compare'}
                            </button>
                            <button
                              onClick={() => handleOpenEditModal(c)}
                              className="p-1.5 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors"
                              title="Edit Record"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenSingleDeleteModal(c)}
                              className="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors"
                              title="Delete Record with Precaution"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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
                        <p className="text-slate-400 text-[11px]">
                          Try adjusting your name, state, MP, or MLA search terms.
                        </p>
                        <button
                          onClick={handleResetAdminFilters}
                          className="mt-2 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs transition-colors"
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

          {/* Pagination Controls Bar (10 / 25 / 50 / 100) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            {/* Left: Page Size Selector & Count info */}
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

            {/* Right: Pagination Navigation Buttons */}
            <div className="flex items-center space-x-1">
              {/* First Page */}
              <button
                onClick={() => setAdminCurrentPage(1)}
                disabled={validAdminCurrentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="First Page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>

              {/* Prev Page */}
              <button
                onClick={() => setAdminCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={validAdminCurrentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Page Number Buttons */}
              <div className="flex items-center space-x-1 px-1">
                {Array.from({ length: totalAdminPages }, (_, i) => i + 1)
                  .filter(page => {
                    if (totalAdminPages <= 7) return true;
                    if (page === 1 || page === totalAdminPages) return true;
                    return Math.abs(page - validAdminCurrentPage) <= 1;
                  })
                  .map((page, idx, array) => {
                    const prevPage = array[idx - 1];
                    const showEllipsis = prevPage && page - prevPage > 1;

                    return (
                      <React.Fragment key={page}>
                        {showEllipsis && <span className="px-1 text-slate-400 font-bold">...</span>}
                        <button
                          onClick={() => setAdminCurrentPage(page)}
                          className={`min-w-[32px] h-8 px-2 rounded-lg font-bold text-xs transition-colors ${
                            validAdminCurrentPage === page
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {page}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page */}
              <button
                onClick={() => setAdminCurrentPage(prev => Math.min(totalAdminPages, prev + 1))}
                disabled={validAdminCurrentPage === totalAdminPages || totalAdminPages === 0}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Last Page */}
              <button
                onClick={() => setAdminCurrentPage(totalAdminPages)}
                disabled={validAdminCurrentPage === totalAdminPages || totalAdminPages === 0}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Last Page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Create / Edit Constituency Form Modal with all 20 fields */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 pt-3 sm:pt-5 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full p-3.5 sm:p-5 space-y-3 my-2 text-xs animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>{isEditing ? `Update Constituency: ${formData.name}` : 'Create New Constituency (20-Field Spec)'}</span>
              </h3>
              <button onClick={() => setShowAdminModal(false)} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
                <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveConstituency} className="space-y-2.5">
              {/* SECTION 1: Region & Identifiers */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <strong className="block text-blue-900 font-extrabold text-[10px] uppercase tracking-wider">
                  1. Region & Identifiers (5 Fields)
                </strong>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">ID *</label>
                    <input
                      type="text"
                      required
                      value={formData.customId}
                      onChange={(e) => setFormData({ ...formData, customId: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      placeholder="CST-001"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      placeholder="Varanasi Cantt"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">State *</label>
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      placeholder="Uttar Pradesh"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency (MP) *</label>
                    <input
                      type="text"
                      required
                      value={formData.constituencyMP}
                      onChange={(e) => setFormData({ ...formData, constituencyMP: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      placeholder="Varanasi (Lok Sabha)"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Constituency (MLA) *</label>
                    <input
                      type="text"
                      required
                      value={formData.constituencyMLA}
                      onChange={(e) => setFormData({ ...formData, constituencyMLA: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      placeholder="Varanasi Cantt (388)"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2 & 3: Population, Electoral Stats, Winner & Victory Margins */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* SECTION 2 */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <strong className="block text-emerald-900 font-extrabold text-[10px] uppercase tracking-wider">
                    2. Population & Voters (3 Fields)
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
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Voters *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={formData.voterCount}
                        onChange={(e) => setFormData({ ...formData, voterCount: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Booths *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={formData.totalBooths}
                        onChange={(e) => setFormData({ ...formData, totalBooths: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 3 */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <strong className="block text-amber-900 font-extrabold text-[10px] uppercase tracking-wider">
                    3. Winner & Margin (4 Fields)
                  </strong>
                  <div className="grid grid-cols-4 gap-1.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Winner</label>
                      <input
                        type="text"
                        value={formData.pastWinnerName}
                        onChange={(e) => setFormData({ ...formData, pastWinnerName: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                        placeholder="Candidate"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Party</label>
                      <input
                        type="text"
                        value={formData.pastWinnerParty}
                        onChange={(e) => setFormData({ ...formData, pastWinnerParty: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                        placeholder="Party"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Margin (Votes)</label>
                      <input
                        type="number"
                        min={0}
                        value={formData.victoryMarginVotes}
                        onChange={(e) => setFormData({ ...formData, victoryMarginVotes: e.target.value })}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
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
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Socio-Economic & Demographics */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <strong className="block text-purple-900 font-extrabold text-[10px] uppercase tracking-wider">
                  4. Demographics (%) (7 Fields)
                </strong>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Literacy % *</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      min={0}
                      max={100}
                      value={formData.literacyRate}
                      onChange={(e) => setFormData({ ...formData, literacyRate: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Gender (1k M) *</label>
                    <input
                      type="number"
                      required
                      min={800}
                      max={1200}
                      value={formData.genderRatio}
                      onChange={(e) => setFormData({ ...formData, genderRatio: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Urban % *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={formData.urbanPct}
                      onChange={(e) => setFormData({ ...formData, urbanPct: e.target.value, ruralPct: 100 - parseInt(e.target.value || 0, 10) })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Rural % *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={formData.ruralPct}
                      onChange={(e) => setFormData({ ...formData, ruralPct: e.target.value, urbanPct: 100 - parseInt(e.target.value || 0, 10) })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Youth % *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={formData.youthPct}
                      onChange={(e) => setFormData({ ...formData, youthPct: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Agri % *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={formData.agriculturePct}
                      onChange={(e) => setFormData({ ...formData, agriculturePct: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5 text-[10px]">Worker % *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={formData.workingClassPct}
                      onChange={(e) => setFormData({ ...formData, workingClassPct: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 5: Top Key Local Issues */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <label className="block font-bold text-slate-800 uppercase text-[10px] tracking-wider">
                  5. Top Key Local Issues (Comma-Separated)
                </label>
                <input
                  type="text"
                  value={formData.topKeyLocalIssues}
                  onChange={(e) => setFormData({ ...formData, topKeyLocalIssues: e.target.value })}
                  placeholder="e.g. Clean Water & Drainage, Youth Employment, Traffic Infrastructure"
                  className="w-full p-1.5 bg-white border border-slate-200 rounded-md font-medium focus:ring-2 focus:ring-blue-500 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all shadow-xs text-xs"
                >
                  {isEditing ? 'Save Updates' : 'Create Constituency Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Bulk CSV Ingestion Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-bold text-slate-900">Bulk CSV/Excel Data Ingestion</h3>
              <button onClick={() => setShowBulkModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <p className="text-slate-600">
              Paste CSV rows below including header row. Format: <code className="bg-slate-100 p-1 rounded font-mono text-[10px]">name,state,constituencymp,constituencymla,population,voters,booths,winner,party</code>
            </p>

            <textarea
              rows={8}
              value={bulkCsvText}
              onChange={(e) => setBulkCsvText(e.target.value)}
              className="w-full p-3 font-mono text-[11px] bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:outline-none"
            />

            {bulkResult && (
              <div className="p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl space-y-1">
                <strong className="block font-bold">{bulkResult.message}</strong>
                {bulkResult.errors?.length > 0 && (
                  <ul className="list-disc list-inside text-rose-700 text-[10px]">
                    {bulkResult.errors.map((err, idx) => <li key={idx}>{err}</li>)}
                  </ul>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
              >
                Close
              </button>
              <button
                onClick={handleBulkSubmit}
                className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700"
              >
                Process Bulk Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Precautionary Bulk Delete Confirmation Modal */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-rose-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Precaution: Permanent Bulk Deletion</h3>
                  <p className="text-rose-600 font-semibold text-[11px]">
                    {selectedAdminIds.length} {selectedAdminIds.length === 1 ? 'Constituency' : 'Constituencies'} targeted for removal
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowBulkDeleteModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Warning Box */}
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
              <div className="flex items-start space-x-2 text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong>CRITICAL WARNING:</strong> This action will permanently delete{' '}
                  <strong className="underline font-bold text-rose-700">{selectedAdminIds.length} constituency records</strong>{' '}
                  from the master database. All 20-field demographic specs, electoral voter figures, and polling booth mappings
                  will be purged.
                </div>
              </div>
            </div>

            {/* Targeted Constituencies Chip Preview */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                Target Records ({selectedAdminIds.length}):
              </label>
              <div className="max-h-28 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap gap-1.5">
                {selectedAdminIds.slice(0, 12).map(id => {
                  const item = constituencies.find(c => String(c.id) === String(id));
                  return (
                    <span
                      key={id}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-800 shadow-2xs"
                    >
                      {item ? item.name : `ID: ${id}`} {item?.state ? `(${item.state})` : ''}
                    </span>
                  );
                })}
                {selectedAdminIds.length > 12 && (
                  <span className="px-2 py-1 bg-rose-100 text-rose-800 rounded-md text-[10px] font-bold">
                    +{selectedAdminIds.length - 12} more...
                  </span>
                )}
              </div>
            </div>

            {/* Verification Step 1: Checkbox */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <label className="flex items-start space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkDeleteAcknowledged}
                  onChange={(e) => setBulkDeleteAcknowledged(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-rose-600 focus:ring-rose-500 border-slate-300 cursor-pointer"
                />
                <span className="text-[11px] text-slate-700 font-medium leading-tight select-none">
                  I understand that this deletion is irreversible and I take full responsibility for permanently purging these records.
                </span>
              </label>
            </div>

            {/* Verification Step 2: Typed Word Confirmation */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                Type <span className="font-mono text-rose-600 bg-rose-50 px-1 py-0.5 rounded">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={bulkDeleteConfirmText}
                onChange={(e) => setBulkDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE here..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={isDeletingBulk}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-xs"
              >
                Cancel / Keep Data
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkDelete}
                disabled={
                  !bulkDeleteAcknowledged ||
                  bulkDeleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                  isDeletingBulk
                }
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-xs text-xs flex items-center space-x-1.5"
              >
                {isDeletingBulk ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Purging Records...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Permanently Purge {selectedAdminIds.length} Records</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Precautionary Single Item Deletion Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-md w-full p-5 space-y-3.5 text-xs">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Delete Constituency</h3>
              </div>
              <button
                onClick={() => setItemToDelete(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl space-y-1.5 text-slate-800">
              <p className="font-semibold text-rose-900">
                Are you sure you want to delete <strong className="underline">{itemToDelete.name}</strong>?
              </p>
              <div className="text-[11px] text-slate-600 space-y-0.5">
                <div>• State: <strong>{itemToDelete.state}</strong></div>
                <div>• Constituency (MP): <strong>{itemToDelete.constituencyMP || 'N/A'}</strong></div>
                <div>• Constituency (MLA): <strong>{itemToDelete.constituencyMLA || 'N/A'}</strong></div>
                <div>• Registered Voters: <strong>{(itemToDelete.voterCount || itemToDelete.electoralVoters || 0).toLocaleString()}</strong></div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              This will remove all demographic metrics, polling booth mappings, and past election figures for this constituency.
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                disabled={isDeletingSingle}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                disabled={isDeletingSingle}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-all shadow-xs text-xs flex items-center space-x-1.5"
              >
                {isDeletingSingle ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Record</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
