import React, { useState, useEffect } from 'react';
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
  Info
} from 'lucide-react';
import {
  getConstituenciesApi,
  createConstituencyApi,
  updateConstituencyApi,
  deleteConstituencyApi,
  bulkUploadConstituenciesApi,
  clearConstituenciesCacheApi
} from '../../services/api';
import VotersManagementModule from '../voters/VotersManagementModule';

export default function ConstituencyIntelModule() {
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
    customId: 'CST-001',
    constituencyMP: 'Varanasi (Lok Sabha)',
    constituencyMLA: 'Varanasi Cantt (Assembly)',
    name: '',
    state: 'Uttar Pradesh',
    population: 485000,
    voterCount: 392000,
    totalBooths: 342,
    pastWinnerName: 'Saurabh Srivastava',
    pastWinnerParty: 'BJP',
    victoryMarginVotes: 24890,
    victoryMarginPct: 11.2,
    literacyRate: 82.4,
    genderRatio: 924,
    urbanPct: 78,
    ruralPct: 22,
    youthPct: 38,
    agriculturePct: 15,
    workingClassPct: 48,
    topKeyLocalIssues: 'Ganga Ghat Cleanliness, Handloom Traders Welfare, Youth Employment, Traffic Infrastructure'
  });

  // Bulk Upload Modal state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkResult, setBulkResult] = useState(null);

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
      const dataList = res.data || [];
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
      constituencyMP: 'Varanasi (Lok Sabha)',
      constituencyMLA: 'Varanasi Cantt (Assembly)',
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

  const handleDeleteConstituency = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete constituency "${name}" (ID: ${id})?`)) return;
    try {
      await deleteConstituencyApi(id);
      setSuccessMsg(`Deleted constituency "${name}".`);
      if (selectedConstituency && String(selectedConstituency.id) === String(id)) {
        setSelectedConstituency(null);
      }
      fetchConstituencies();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete constituency');
    }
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
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-1"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Constituency</span>
          </button>

          <button
            onClick={() => {
              setBulkCsvText('name,state,constituencymp,constituencymla,population,voters,booths,winner,party\nVaranasi North,Uttar Pradesh,Varanasi Lok Sabha,Varanasi North MLA,420000,340000,310,Ravindra Jaiswal,BJP\nKalyan West,Maharashtra,Kalyan Lok Sabha,Kalyan West MLA,610000,480000,410,Vishwanath Bhoir,SHS');
              setShowBulkModal(true);
            }}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center space-x-1"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk CSV</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center space-x-1"
          >
            <Download className="w-4 h-4" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')}><X className="w-4 h-4 text-emerald-600" /></button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4 text-rose-600" /></button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          {/* Autocomplete Search input */}
          <div className="relative md:col-span-1">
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
            <label className="block font-bold text-slate-700 mb-1">Election Type</label>
            <select
              value={electionTypeFilter}
              onChange={(e) => setElectionTypeFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
            >
              <option value="All">All Types</option>
              <option value="Assembly">Assembly (Vidhan Sabha)</option>
              <option value="Parliamentary">Parliamentary (Lok Sabha)</option>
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
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'admin' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Admin Master Data ({constituencies.length})
            </button>
          </div>

          {selectedConstituency && (
            <div className="flex items-center space-x-2 text-slate-700">
              <span>Active Selection:</span>
              <span className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg font-bold flex items-center space-x-1">
                <span>{selectedConstituency.name}</span>
                <span className="text-slate-400">({selectedConstituency.state})</span>
              </span>
            </div>
          )}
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

          {/* TAB 3: Interactive GIS Map Simulation */}
          {activeTab === 'map' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span>Boundary & Polling Booth GIS Layer</span>
                <span className="text-xs font-semibold text-blue-600">{selectedConstituency.totalBooths} Polling Booths Mapped</span>
              </h3>

              <div className="relative w-full h-80 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 p-4 text-white flex flex-col justify-between">
                <svg className="absolute inset-0 w-full h-full opacity-30" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#3b82f6" strokeWidth="0.5" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  <path d="M 50 100 Q 150 40 280 180 T 550 120 T 800 220" fill="none" stroke="#22c55e" strokeWidth="2" strokeDasharray="5,5" />
                  <circle cx="180" cy="120" r="40" fill="#3b82f6" fillOpacity="0.2" stroke="#3b82f6" strokeWidth="1.5" />
                  <circle cx="420" cy="180" r="60" fill="#ef4444" fillOpacity="0.2" stroke="#ef4444" strokeWidth="1.5" />
                  <circle cx="650" cy="110" r="50" fill="#eab308" fillOpacity="0.2" stroke="#eab308" strokeWidth="1.5" />
                </svg>

                <div className="relative z-10 flex justify-between items-start">
                  <div className="bg-slate-800/80 backdrop-blur-md p-3 rounded-xl border border-slate-700 max-w-xs text-xs space-y-1">
                    <strong className="text-white text-sm block">{selectedConstituency.name} Boundary</strong>
                    <p className="text-slate-300">MP Segment: {selectedConstituency.constituencyMP || 'N/A'}</p>
                    <p className="text-slate-300">MLA Segment: {selectedConstituency.constituencyMLA || 'N/A'}</p>
                    <p className="text-emerald-400 font-semibold">● {selectedConstituency.totalBooths || 0} Booths Layered</p>
                  </div>

                  <div className="bg-slate-800/80 backdrop-blur-md p-3 rounded-xl border border-slate-700 text-[11px] space-y-1">
                    <strong className="text-white block font-bold">GIS Heatmap Legend</strong>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
                      <span>Strong Candidate Dominance Zone</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                      <span>Toss-up / Swing Voters</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                      <span>Opposition Stronghold</span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex justify-between items-end text-xs">
                  <div className="bg-slate-800/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 font-semibold">
                    Scale: 1 : 50,000 | ECI Official Boundary Map Layer
                  </div>
                  <button className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition-colors flex items-center space-x-1">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Open High-Res GIS View</span>
                  </button>
                </div>
              </div>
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
            {comparisonList.length === 0 && (
              <span className="text-xs text-amber-600 font-bold bg-amber-50 px-3 py-1 rounded-xl">
                Select constituencies from Admin Master Data or dropdown to compare
              </span>
            )}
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

      {/* Admin Master Data Table with full 20-Field support */}
      {activeTab === 'admin' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Admin Master Data Directory (20-Field Spec)</h3>
              <p className="text-xs text-slate-500">Complete Create, Read, Update, Delete (CRUD) operations for all registered constituencies</p>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Constituency</span>
            </button>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse min-w-[1200px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase text-[10px]">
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
                  <th className="p-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {constituencies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-500">{c.id}</td>
                    <td className="p-2.5 font-bold text-slate-900">{c.name}</td>
                    <td className="p-2.5">{c.state}</td>
                    <td className="p-2.5 font-semibold text-blue-700">{c.constituencyMP || `${c.name} MP`}</td>
                    <td className="p-2.5 font-semibold text-indigo-700">{c.constituencyMLA || `${c.name} MLA`}</td>
                    <td className="p-2.5">{(c.population || c.totalPopulation || 0).toLocaleString()}</td>
                    <td className="p-2.5">{(c.voterCount || c.electoralVoters || 0).toLocaleString()}</td>
                    <td className="p-2.5 font-bold text-emerald-700">{c.totalBooths || 0}</td>
                    <td className="p-2.5">
                      <span className="font-semibold">{c.pastWinnerName || 'N/A'}</span>{' '}
                      <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[9px]">
                        {c.pastWinnerParty || 'IND'}
                      </span>
                    </td>
                    <td className="p-2.5 text-emerald-700 font-bold">
                      +{c.victoryMarginVotes?.toLocaleString()} ({c.victoryMarginPct}%)
                    </td>
                    <td className="p-2.5">{c.literacyRate}%</td>
                    <td className="p-2.5">{c.genderRatio}</td>
                    <td className="p-2.5 font-semibold">
                      {c.urbanPct || c.urbanRuralMix?.urbanPct || 50}% U / {c.ruralPct || c.urbanRuralMix?.ruralPct || 50}% R
                    </td>
                    <td className="p-2.5 text-[10px] font-semibold text-slate-600">
                      Y: {c.youthPct || 35}% | A: {c.agriculturePct || 25}% | W: {c.workingClassPct || 40}%
                    </td>
                    <td className="p-2.5">
                      <div className="flex items-center space-x-1.5">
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
                          onClick={() => handleDeleteConstituency(c.id, c.name)}
                          className="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
    </div>
  );
}
