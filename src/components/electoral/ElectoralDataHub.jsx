import React, { useState, useEffect } from 'react';
import {
  Globe,
  MapPin,
  Building,
  Landmark,
  Layers,
  ChevronRight,
  Search,
  Filter,
  Users,
  Shield,
  Phone,
  Compass,
  Database,
  ArrowRight,
  TrendingUp,
  Map,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Info,
  RefreshCw,
  Plus,
  Eye,
  UserCheck,
  FileCheck,
  Sparkles,
  GitBranch,
  Calendar,
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  X
} from 'lucide-react';
import electoralHubService from '../../services/electoralHubService';
import UniversalDataImporter from '../common/UniversalDataImporter';

export const ElectoralDataHub = () => {
  // Navigation tab: 'hierarchy' | 'importer' | 'exporter'
  const [activeHubTab, setActiveHubTab] = useState('hierarchy');

  // Navigation & Drilldown State: 'national' | 'state' | 'pc' | 'ac' | 'ward' | 'booth'
  const [drillLevel, setDrillLevel] = useState('national');
  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedPc, setSelectedPc] = useState(null);
  const [selectedAc, setSelectedAc] = useState(null);
  const [selectedWard, setSelectedWard] = useState(null);
  const [selectedBoothForModal, setSelectedBoothForModal] = useState(null);

  // Data Store
  const [loading, setLoading] = useState(true);
  const [nationalSummary, setNationalSummary] = useState(null);
  const [rollVersions, setRollVersions] = useState([]);
  const [selectedRollVersion, setSelectedRollVersion] = useState('ROLL-2026-FINAL');
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [pcs, setPcs] = useState([]);
  const [acs, setAcs] = useState([]);
  const [wards, setWards] = useState([]);
  const [booths, setBooths] = useState([]);
  
  // Voter Modal Data
  const [boothVoters, setBoothVoters] = useState([]);
  const [voterLoading, setVoterLoading] = useState(false);
  const [voterSearch, setVoterSearch] = useState('');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [sensitiveFilter, setSensitiveFilter] = useState(false);

  // Load National Summary & States on mount
  useEffect(() => {
    loadNationalData();
  }, []);

  const loadNationalData = async () => {
    setLoading(true);
    try {
      const [sumRes, statesRes, rollRes] = await Promise.all([
        electoralHubService.getNationalSummary(),
        electoralHubService.getStates(),
        electoralHubService.getRollVersions()
      ]);
      if (sumRes.success) setNationalSummary(sumRes);
      if (statesRes.success) setStates(statesRes.data);
      if (rollRes.success) setRollVersions(rollRes.data);
    } catch (err) {
      console.error('Failed to load national electoral data:', err);
    } finally {
      setLoading(false);
    }
  };

  // State selection handler
  const handleSelectState = async (state) => {
    setSelectedState(state);
    setSelectedDistrict(null);
    setSelectedPc(null);
    setSelectedAc(null);
    setSelectedWard(null);
    setDrillLevel('state');
    setLoading(true);

    try {
      const [distRes, pcsRes] = await Promise.all([
        electoralHubService.getDistricts(state.id),
        electoralHubService.getPCs(state.id)
      ]);
      if (distRes.success) setDistricts(distRes.data);
      if (pcsRes.success) setPcs(pcsRes.data);
    } catch (err) {
      console.error('Error fetching state districts/PCs:', err);
    } finally {
      setLoading(false);
    }
  };

  // PC selection handler
  const handleSelectPc = async (pc) => {
    setSelectedPc(pc);
    setSelectedAc(null);
    setSelectedWard(null);
    setDrillLevel('pc');
    setLoading(true);

    try {
      const acRes = await electoralHubService.getACs({ pcId: pc.id });
      if (acRes.success) setAcs(acRes.data);
    } catch (err) {
      console.error('Error fetching ACs for PC:', err);
    } finally {
      setLoading(false);
    }
  };

  // AC selection handler
  const handleSelectAc = async (ac) => {
    setSelectedAc(ac);
    setSelectedWard(null);
    setDrillLevel('ac');
    setLoading(true);

    try {
      const [wardsRes, boothsRes] = await Promise.all([
        electoralHubService.getWards({ acId: ac.id }),
        electoralHubService.getBooths({ acId: ac.id })
      ]);
      if (wardsRes.success) setWards(wardsRes.data);
      if (boothsRes.success) setBooths(boothsRes.data);
    } catch (err) {
      console.error('Error fetching AC deep dive:', err);
    } finally {
      setLoading(false);
    }
  };

  // Ward selection handler
  const handleSelectWard = async (ward) => {
    setSelectedWard(ward);
    setDrillLevel('ward');
    setLoading(true);

    try {
      const boothsRes = await electoralHubService.getBooths({ wardId: ward.id });
      if (boothsRes.success) setBooths(boothsRes.data);
    } catch (err) {
      console.error('Error fetching ward booths:', err);
    } finally {
      setLoading(false);
    }
  };

  // Open Booth Voter Roll Inspector
  const handleInspectBoothVoters = async (booth) => {
    setSelectedBoothForModal(booth);
    setVoterLoading(true);
    try {
      const res = await electoralHubService.getVoters({ boothId: booth.id });
      if (res.success) {
        setBoothVoters(res.data);
      }
    } catch (err) {
      console.error('Error fetching booth voters:', err);
    } finally {
      setVoterLoading(false);
    }
  };

  // Reset / Drill up handler
  const handleResetTo = (level) => {
    if (level === 'national') {
      setSelectedState(null);
      setSelectedDistrict(null);
      setSelectedPc(null);
      setSelectedAc(null);
      setSelectedWard(null);
      setDrillLevel('national');
    } else if (level === 'state') {
      setSelectedDistrict(null);
      setSelectedPc(null);
      setSelectedAc(null);
      setSelectedWard(null);
      setDrillLevel('state');
    } else if (level === 'pc') {
      setSelectedAc(null);
      setSelectedWard(null);
      setDrillLevel('pc');
    } else if (level === 'ac') {
      setSelectedWard(null);
      setDrillLevel('ac');
    }
  };

  // Filtered States
  const filteredStates = states.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.stateCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.capital && s.capital.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Filtered Booths
  const filteredBooths = booths.filter(b => {
    const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.booth_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.building_name && b.building_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (b.blo_name && b.blo_name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesSensitive = sensitiveFilter ? b.is_sensitive : true;
    return matchesSearch && matchesSensitive;
  });

  // Filtered Modal Voters
  const filteredModalVoters = boothVoters.filter(v =>
    v.name.toLowerCase().includes(voterSearch.toLowerCase()) ||
    v.epicNumber.toLowerCase().includes(voterSearch.toLowerCase()) ||
    (v.relativeName && v.relativeName.toLowerCase().includes(voterSearch.toLowerCase())) ||
    (v.houseNumber && v.houseNumber.toLowerCase().includes(voterSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 flex-wrap gap-y-2">
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold uppercase rounded-full tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                ECI Authoritative Discovery Hierarchy
              </span>
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-extrabold uppercase rounded-full">
                India → State → District → PC → AC → Ward → Booth → Voter
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <Globe className="w-7 h-7 text-indigo-400" />
              <span>Universal Electoral Data Hub</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl font-medium leading-relaxed">
              Unified electoral repository managing national delimitation boundaries, assembly seats, municipal wards, polling stations, and authoritative electoral rolls.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Version Selector */}
            <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-700 text-xs">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <select
                value={selectedRollVersion}
                onChange={(e) => setSelectedRollVersion(e.target.value)}
                className="bg-transparent font-bold text-slate-200 outline-none cursor-pointer"
              >
                {rollVersions.map(rv => (
                  <option key={rv.id} value={rv.id} className="bg-slate-900 text-white">
                    {rv.name} ({rv.status})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setActiveHubTab('importer')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer ${
                activeHubTab === 'importer'
                  ? 'bg-emerald-600 text-white shadow-emerald-900/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bulk Data Importer</span>
            </button>

            <button
              onClick={loadNationalData}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync Master Nodes</span>
            </button>
          </div>
        </div>

        {/* Live Aggregates Strip */}
        {nationalSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-xs">
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">States & UTs</div>
              <div className="text-lg font-black text-white mt-0.5">{nationalSummary.stats?.totalStates || 0} Master</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">Parliamentary (PC)</div>
              <div className="text-lg font-black text-indigo-300 mt-0.5">{nationalSummary.stats?.totalPcs || 0} Lok Sabha</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">Assembly (AC)</div>
              <div className="text-lg font-black text-blue-300 mt-0.5">{nationalSummary.stats?.totalAcs || 0} Vidhan Sabha</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">Local Body Wards</div>
              <div className="text-lg font-black text-emerald-300 mt-0.5">{nationalSummary.stats?.totalWards || 0} Wards</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">Polling Booths</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">{nationalSummary.stats?.totalBooths || 0} Stations</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">ECI Parties</div>
              <div className="text-lg font-black text-purple-300 mt-0.5">{nationalSummary.stats?.totalParties || 0} Registered</div>
            </div>
            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl border border-white/10">
              <div className="text-slate-400 text-[11px]">Est. Electorate</div>
              <div className="text-lg font-black text-rose-300 mt-0.5">{(((nationalSummary.stats?.estimatedNationalElectorate || 0) / 10000000) || 0).toFixed(1)} Cr</div>
            </div>
          </div>
        )}
      </div>

      {/* Main Hub Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveHubTab('hierarchy')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeHubTab === 'hierarchy'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>National & State Hierarchy Explorer</span>
        </button>

        <button
          onClick={() => setActiveHubTab('importer')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeHubTab === 'importer'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Data Importer (Bulk CSV / JSON)</span>
          <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-black">
            Auto-Validator
          </span>
        </button>

        <button
          onClick={() => setActiveHubTab('exporter')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeHubTab === 'exporter'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Data Exporter & Backups</span>
        </button>
      </div>

      {/* TAB 2: UNIVERSAL DATA IMPORTER */}
      {activeHubTab === 'importer' && (
        <UniversalDataImporter
          defaultEntity="voters"
          onImportComplete={() => {
            loadNationalData();
          }}
        />
      )}

      {/* TAB 3: DATA EXPORTER & BACKUPS */}
      {activeHubTab === 'exporter' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-600" />
              <span>Electoral Data Exporter & Database Snapshots</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">Export authoritative voter rolls, booth directories, and delimitation hierarchies in CSV, JSON, or Excel format.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs">
                <Users className="w-4 h-4" />
                <span>Voters Roll Electorate</span>
              </div>
              <p className="text-xs text-slate-600">Full elector database with EPIC IDs, demographics, and booth numbers.</p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => window.open('/api/voters?limit=1000', '_blank')}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" /> JSON API
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
                <Building className="w-4 h-4" />
                <span>Polling Booths Directory</span>
              </div>
              <p className="text-xs text-slate-600">All polling stations with GPS coordinates, BLO officers, and voter capacity.</p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => window.open('/api/electoral/booths', '_blank')}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" /> JSON API
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-purple-600 font-bold text-xs">
                <Database className="w-4 h-4" />
                <span>Master Hierarchy Snapshot</span>
              </div>
              <p className="text-xs text-slate-600">Complete national breakdown: States, PCs, ACs, and Local Body Wards.</p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => window.open('/api/electoral/national-summary', '_blank')}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" /> JSON API
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: HIERARCHY EXPLORER */}
      {activeHubTab === 'hierarchy' && (
        <div className="space-y-6">
          {/* Discovery Breadcrumb Navigator */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-2 text-xs font-semibold">
        <button
          onClick={() => handleResetTo('national')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
            drillLevel === 'national'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>India Master</span>
        </button>

        {selectedState && (
          <>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <button
              onClick={() => handleResetTo('state')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                drillLevel === 'state'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{selectedState.name} ({selectedState.stateCode || selectedState.state_code})</span>
            </button>
          </>
        )}

        {selectedPc && (
          <>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <button
              onClick={() => handleResetTo('pc')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                drillLevel === 'pc'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>PC: {selectedPc.name} (#{selectedPc.pcNumber || selectedPc.pc_number})</span>
            </button>
          </>
        )}

        {selectedAc && (
          <>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <button
              onClick={() => handleResetTo('ac')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                drillLevel === 'ac'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>AC: {selectedAc.name} (#{selectedAc.acNumber || selectedAc.ac_number})</span>
            </button>
          </>
        )}

        {selectedWard && (
          <>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
              <Layers className="w-3.5 h-3.5" />
              <span>{selectedWard.name} (#{selectedWard.wardNumber || selectedWard.ward_number})</span>
            </span>
          </>
        )}
      </div>

      {/* Main Content Area Based on Current Drilldown */}

      {/* ========================================================================= */}
      {/* 1. NATIONAL LEVEL VIEW: States & UTs Catalog */}
      {/* ========================================================================= */}
      {drillLevel === 'national' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search state by name, capital, or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
              />
            </div>
            <span className="text-xs text-slate-500 font-medium self-center">
              Showing <strong>{filteredStates.length}</strong> States & Union Territories
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStates.map((st) => (
              <div
                key={st.id}
                onClick={() => handleSelectState(st)}
                className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-400 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-extrabold rounded-lg">
                      {st.stateCode || st.state_code} • {st.type}
                    </span>
                    <span className="text-[11px] font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                      Explore Hierarchy <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 mt-2.5 group-hover:text-indigo-600 transition-colors">
                    {st.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Capital: {st.capital || 'N/A'}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-xs">
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Lok Sabha</span>
                    <strong className="text-slate-800 text-xs">{st.totalPcs || st.total_pcs} PCs</strong>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Vidhan Sabha</span>
                    <strong className="text-slate-800 text-xs">{st.totalAcs || st.total_acs || 0} ACs</strong>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Electors</span>
                    <strong className="text-slate-800 text-xs">{((Number(st.totalElectors || st.total_electors || 0) / 10000000) || 0).toFixed(1)} Cr</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. STATE LEVEL VIEW: Districts & Parliamentary Constituencies (PCs) */}
      {/* ========================================================================= */}
      {drillLevel === 'state' && selectedState && (
        <div className="space-y-8">
          {/* Parliamentary Constituencies (Lok Sabha) Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-indigo-600" />
                  <span>Parliamentary Constituencies (Lok Sabha - {selectedState.name})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Select a Parliamentary seat to inspect constituent Assembly segments</p>
              </div>
              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-100">
                {pcs.length} PCs Seeded
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {pcs.map((pc) => (
                <div
                  key={pc.id}
                  onClick={() => handleSelectPc(pc)}
                  className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-md">
                        PC #{pc.pcNumber || pc.pc_number} • {pc.category}
                      </span>
                      <span className="text-[11px] text-indigo-600 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Drill Down <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 mt-2 group-hover:text-indigo-600 transition-colors">
                      {pc.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">{pc.pcCode || pc.pc_code}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs flex justify-between items-center text-slate-600">
                    <span>Electors:</span>
                    <strong className="text-slate-900 font-bold">{Number(pc.totalElectors || pc.total_electors || 0).toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue Districts Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Building className="w-5 h-5 text-slate-700" />
                  <span>Administrative Revenue Districts ({selectedState.name})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">District Collectorates & District Election Officer (DEO) jurisdictions</p>
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold">
                {districts.length} Districts
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {districts.map((d) => (
                <div key={d.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-bold text-slate-900">{d.name} District</h4>
                    <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{d.districtCode || d.district_code}</span>
                  </div>
                  <div className="text-xs text-slate-500 space-y-1">
                    <p>Headquarters: <strong>{d.headquarters || d.name}</strong></p>
                    <p>Census Division: <strong>{d.censusCode || d.census_code || 'N/A'}</strong></p>
                    <p>Population: <strong>{Number(d.totalPopulation || d.total_population || 0).toLocaleString('en-IN')}</strong></p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. PC LEVEL VIEW: Assembly Constituencies (Vidhan Sabha Segments) */}
      {/* ========================================================================= */}
      {drillLevel === 'pc' && selectedPc && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-lg uppercase">
                Parliamentary Constituency (Lok Sabha)
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                {selectedPc.name} (PC #{selectedPc.pcNumber || selectedPc.pc_number})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Returning Officer: {selectedPc.returningOfficerDesignation || selectedPc.returning_officer_designation || 'District Magistrate'}</p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <span className="text-slate-400 block text-[10px] font-semibold">Assembly Segments</span>
                <strong className="text-indigo-600 font-black text-sm">{acs.length} ACs</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <span className="text-slate-400 block text-[10px] font-semibold">Total Electors</span>
                <strong className="text-slate-800 font-black text-sm">{Number(selectedPc.totalElectors || selectedPc.total_electors || 0).toLocaleString('en-IN')}</strong>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Constituent Assembly Segments (ACs)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {acs.map((ac) => (
                <div
                  key={ac.id}
                  onClick={() => handleSelectAc(ac)}
                  className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-extrabold rounded-md">
                        AC #{ac.acNumber || ac.ac_number} • {ac.category}
                      </span>
                      <span className="text-[11px] text-indigo-600 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Explore Booths <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 mt-2 group-hover:text-indigo-600 transition-colors">
                      {ac.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">District: {ac.district_name || 'Varanasi'}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Total Electors:</span>
                      <strong className="text-slate-900">{Number(ac.totalElectors || ac.total_electors || 0).toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Polling Booths:</span>
                      <strong className="text-slate-900">{ac.totalBooths || ac.total_booths || 0} Stations</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Urban / Rural:</span>
                      <strong className="text-slate-900">{ac.urbanPct || ac.urban_pct || 0}% U / {ac.ruralPct || ac.rural_pct || 0}% R</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Literacy Rate:</span>
                      <strong className="text-slate-900">{ac.literacyRate || ac.literacy_rate || 75.0}%</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. AC DEEP DIVE: Wards, Local Bodies & Polling Stations */}
      {/* ========================================================================= */}
      {(drillLevel === 'ac' || drillLevel === 'ward') && selectedAc && (
        <div className="space-y-6">
          {/* AC Profile Card */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[10px] font-extrabold rounded-lg uppercase">
                    Assembly Constituency
                  </span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded">
                    {selectedAc.acCode || selectedAc.ac_code}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 mt-1">
                  {selectedAc.name} (AC #{selectedAc.acNumber || selectedAc.ac_number})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  District: {selectedAc.district_name || 'Varanasi'} | Parent PC: {selectedAc.pc_name || selectedPc?.name || 'Varanasi'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <div className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px] font-bold">ELECTORS</span>
                  <span className="text-slate-900 font-extrabold">{Number(selectedAc.totalElectors || selectedAc.total_electors || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px] font-bold">BOOTHS</span>
                  <span className="text-slate-900 font-extrabold">{selectedAc.totalBooths || selectedAc.total_booths || booths.length || 0}</span>
                </div>
                <div className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px] font-bold">URBAN/RURAL</span>
                  <span className="text-slate-900 font-extrabold">{selectedAc.urbanPct || selectedAc.urban_pct || 0}% / {selectedAc.ruralPct || selectedAc.rural_pct || 0}%</span>
                </div>
                <div className="px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px] font-bold">LITERACY</span>
                  <span className="text-slate-900 font-extrabold">{selectedAc.literacyRate || selectedAc.literacy_rate || 0}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Wards Horizontal Filter Strip */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Municipal & Local Body Wards</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium">{wards.length} Wards Seeded</span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
              <button
                onClick={() => { setSelectedWard(null); setDrillLevel('ac'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  !selectedWard
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                All Wards ({booths.length} Booths)
              </button>
              {wards.map((w) => (
                <button
                  key={w.id}
                  onClick={() => handleSelectWard(w)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedWard?.id === w.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {w.name} (W#{w.wardNumber || w.ward_number})
                </button>
              ))}
            </div>
          </div>

          {/* Booths Table & Management */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-indigo-600" />
                  <span>Polling Stations & Anchor Nodes</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">High-precision GPS coordinates, BLO contacts, and voter roll gender splits</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search booth name, BLO, code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <button
                  onClick={() => setSensitiveFilter(!sensitiveFilter)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                    sensitiveFilter
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sensitive Only</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-3 px-4">Booth Code & No.</th>
                    <th className="py-3 px-4">Station & Building Name</th>
                    <th className="py-3 px-4">Ward / Area</th>
                    <th className="py-3 px-4">GPS Anchor Coordinates</th>
                    <th className="py-3 px-4">Electors (M / F / 3rd)</th>
                    <th className="py-3 px-4">Booth Level Officer (BLO)</th>
                    <th className="py-3 px-4">Classification</th>
                    <th className="py-3 px-4 text-right">Electoral Roll</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBooths.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-mono text-[11px]">
                          #{b.boothNumber || b.booth_number}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{b.boothCode || b.booth_code}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{b.name}</div>
                        <div className="text-[11px] text-slate-500">{b.buildingName || b.building_name}</div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="font-medium">{b.ward_name || selectedWard?.name || 'Varanasi Ward'}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-indigo-700 font-semibold">
                        {b.latitude && b.longitude ? (
                          <span className="flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100 w-fit">
                            <Compass className="w-3 h-3 text-indigo-500" />
                            {(parseFloat(b.latitude) || 0).toFixed(4)}, {(parseFloat(b.longitude) || 0).toFixed(4)}
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Geo-anchored</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{b.totalVoters || b.total_voters || 0} Total</div>
                        <div className="text-[10px] text-slate-500">
                          {b.maleVoters || b.male_voters || 0} M • {b.femaleVoters || b.female_voters || 0} F {(b.thirdGenderVoters || b.third_gender_voters) > 0 && `• ${b.thirdGenderVoters || b.third_gender_voters} T`}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{b.bloName || b.blo_name || 'Assigned Officer'}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{b.bloPhone || b.blo_phone || '+91 94152 10000'}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {(b.isSensitive || b.is_sensitive) && (
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-bold rounded-md flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Sensitive
                            </span>
                          )}
                          {(b.isModelBooth || b.is_model_booth) && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Model Booth
                            </span>
                          )}
                          {!(b.isSensitive || b.is_sensitive) && !(b.isModelBooth || b.is_model_booth) && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-md">
                              Standard
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleInspectBoothVoters(b)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Voters</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. BOOTH VOTER ROLL DRILLDOWN MODAL (Booth -> Voter) */}
      {/* ========================================================================= */}
      {selectedBoothForModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-extrabold rounded-md uppercase">
                    Authoritative Voter Roll (EPIC Registry)
                  </span>
                  <span className="text-xs text-slate-400">
                    Booth #{selectedBoothForModal.boothNumber || selectedBoothForModal.booth_number}
                  </span>
                </div>
                <h3 className="text-xl font-black mt-1 text-white">
                  {selectedBoothForModal.name}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Building: {selectedBoothForModal.buildingName || selectedBoothForModal.building_name} | BLO: {selectedBoothForModal.bloName || selectedBoothForModal.blo_name}
                </p>
              </div>
              <button
                onClick={() => setSelectedBoothForModal(null)}
                className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search voter by EPIC, name, relative name, or house no..."
                  value={voterSearch}
                  onChange={(e) => setVoterSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 shadow-xs"
                />
              </div>
              <div className="text-xs text-slate-500 font-semibold whitespace-nowrap">
                Showing <strong>{filteredModalVoters.length}</strong> Registered Electors
              </div>
            </div>

            {/* Voter Table */}
            <div className="overflow-y-auto p-4 flex-1">
              {voterLoading ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
                  <span>Loading voter roll records...</span>
                </div>
              ) : filteredModalVoters.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-bold text-slate-700">No voters found matching query</p>
                  <p className="text-slate-400 mt-0.5">Try searching by a different name or EPIC number</p>
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                      <th className="py-2.5 px-3">Serial & EPIC</th>
                      <th className="py-2.5 px-3">Elector Name</th>
                      <th className="py-2.5 px-3">Relative & Relation</th>
                      <th className="py-2.5 px-3">Age / Gender</th>
                      <th className="py-2.5 px-3">House & Section</th>
                      <th className="py-2.5 px-3">Support Status</th>
                      <th className="py-2.5 px-3">Slip Delivered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredModalVoters.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900">#{v.serialNumber}</span>
                          <div className="font-mono text-[11px] text-indigo-700 font-semibold mt-0.5 bg-indigo-50 px-1.5 py-0.5 rounded w-fit">
                            {v.epicNumber}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{v.name}</div>
                          {v.isPwd && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-purple-100 text-purple-700 font-bold text-[9px] rounded">
                              PwD Assisted
                            </span>
                          )}
                          {v.isSeniorCitizen && (
                            <span className="inline-block ml-1 mt-0.5 px-1.5 py-0.5 bg-amber-100 text-amber-800 font-bold text-[9px] rounded">
                              80+ Senior
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          <div>{v.relativeName}</div>
                          <div className="text-[10px] text-slate-400">({v.relationType})</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {v.age} Yrs • {v.gender}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          <div className="font-semibold text-slate-800">{v.houseNumber}</div>
                          <div className="text-[10px] text-slate-400">{v.sectionName}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            v.supportStatus === 'Strong Support' ? 'bg-emerald-100 text-emerald-800' :
                            v.supportStatus === 'Leaning' ? 'bg-blue-100 text-blue-800' :
                            v.supportStatus === 'Undecided' ? 'bg-amber-100 text-amber-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {v.supportStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {v.slipDelivered ? (
                            <span className="text-emerald-600 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Delivered
                            </span>
                          ) : (
                            <span className="text-slate-400 flex items-center gap-1">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
              <span>ECI Form 6/7/8 Compliant • Dual Key Integrity Check</span>
              <button
                onClick={() => setSelectedBoothForModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold cursor-pointer transition-colors"
              >
                Close Voter Roll
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
};

export default ElectoralDataHub;
