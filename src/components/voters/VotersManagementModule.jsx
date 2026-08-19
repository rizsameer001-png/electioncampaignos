import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Trash2,
  Edit2,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  MapPin,
  Vote,
  X,
  FileSpreadsheet,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  Eye,
  ArrowUpDown,
  Tag
} from 'lucide-react';
import {
  getStoredVoters,
  fetchVotersAsync,
  saveVoterRecord,
  deleteVoterRecord,
  bulkDeleteVoterRecords,
  resetVotersData,
  processBulkImport,
  getVoterImportTemplateCsv,
  exportVotersToCsv
} from '../../services/voterService';
import VoterDistributionDashboard from './VoterDistributionDashboard';
import RealtimeVoterSearch from './RealtimeVoterSearch';

export default function VotersManagementModule({ selectedConstituencyName }) {
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState('all'); // 'all' | 'name' | 'epic' | 'booth'
  const [showDashboard, setShowDashboard] = useState(true);
  const [constituencyFilter, setConstituencyFilter] = useState('All');
  const [assemblyFilter, setAssemblyFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');
  const [boothFilter, setBoothFilter] = useState('All');
  const [casteFilter, setCasteFilter] = useState('All');
  const [supportFilter, setSupportFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // View & Table Selection
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [selectedVoterIds, setSelectedVoterIds] = useState([]);
  const [activeVoterDetails, setActiveVoterDetails] = useState(null);

  // Single Voter Create / Edit Modal
  const [showVoterModal, setShowVoterModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [voterForm, setVoterForm] = useState({
    id: '',
    name: '',
    epic_No: '',
    epic_card_no: '',
    age: 35,
    gender: 'Male',
    phone: '',
    email: '',
    constituency_name: selectedConstituencyName || 'Varanasi',
    assembly_name: 'Varanasi Cantt Assembly 388',
    ward: 'Ward #14 Dashaswamedh',
    booth_id: 'Booth #42 - Govt Inter College',
    caste_community_tag: 'Handloom Artisan / OBC',
    support_likelihood: 'Strong Supporter',
    voter_status: 'Active',
    last_contacted_date: new Date().toISOString().slice(0, 10),
    key_demands: ''
  });

  // Bulk Upload Modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkStep, setBulkStep] = useState(1); // 1: Paste/Upload, 2: Map Columns, 3: Result Audit
  const [rawCsvInput, setRawCsvInput] = useState('');
  const [parsedHeaders, setParsedHeaders] = useState([]);
  const [parsedRows, setParsedRows] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [bulkAuditResult, setBulkAuditResult] = useState(null);

  // Sync selectedConstituencyName if passed
  useEffect(() => {
    if (selectedConstituencyName && selectedConstituencyName !== 'All') {
      setConstituencyFilter(selectedConstituencyName);
    }
  }, [selectedConstituencyName]);

  // Load voters on mount
  useEffect(() => {
    loadVoters();
  }, []);

  const loadVoters = async () => {
    setLoading(true);
    // Instant initial render from cache
    const initialData = getStoredVoters();
    setVoters(initialData);
    setLoading(false);

    // Fetch refreshed list from Neon PostgreSQL
    try {
      const refreshedData = await fetchVotersAsync();
      if (refreshedData && Array.isArray(refreshedData)) {
        setVoters(refreshedData);
      }
    } catch (err) {
      console.warn('Neon DB load error, using cached voters:', err);
    }
  };

  // Extract unique dynamic filter options
  const constituencyOptions = useMemo(() => {
    const set = new Set(voters.map(v => v.constituency_name).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [voters]);

  const assemblyOptions = useMemo(() => {
    let filtered = voters;
    if (constituencyFilter !== 'All') {
      filtered = filtered.filter(v => v.constituency_name === constituencyFilter);
    }
    const set = new Set(filtered.map(v => v.assembly_name).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [voters, constituencyFilter]);

  const wardOptions = useMemo(() => {
    let filtered = voters;
    if (constituencyFilter !== 'All') filtered = filtered.filter(v => v.constituency_name === constituencyFilter);
    if (assemblyFilter !== 'All') filtered = filtered.filter(v => v.assembly_name === assemblyFilter);
    const set = new Set(filtered.map(v => v.ward).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [voters, constituencyFilter, assemblyFilter]);

  const boothOptions = useMemo(() => {
    let filtered = voters;
    if (constituencyFilter !== 'All') filtered = filtered.filter(v => v.constituency_name === constituencyFilter);
    if (assemblyFilter !== 'All') filtered = filtered.filter(v => v.assembly_name === assemblyFilter);
    if (wardFilter !== 'All') filtered = filtered.filter(v => v.ward === wardFilter);
    const set = new Set(filtered.map(v => v.booth_id).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [voters, constituencyFilter, assemblyFilter, wardFilter]);

  const casteOptions = useMemo(() => {
    const set = new Set(voters.map(v => v.caste_community_tag).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [voters]);

  // Filtered Voters Output
  const filteredVoters = useMemo(() => {
    return voters.filter(v => {
      // Real-Time Search Filtering
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameVal = (v.name || '').toLowerCase();
        const epicVal = (v.epic_No || '').toLowerCase();
        const cardVal = (v.epic_card_no || '').toLowerCase();
        const boothVal = (v.booth_id || '').toLowerCase();
        const wardVal = (v.ward || '').toLowerCase();
        const phoneVal = (v.phone || '').toLowerCase();
        const demandsVal = (v.key_demands || '').toLowerCase();

        if (searchTarget === 'name') {
          if (!nameVal.includes(q)) return false;
        } else if (searchTarget === 'epic') {
          if (!epicVal.includes(q) && !cardVal.includes(q)) return false;
        } else if (searchTarget === 'booth') {
          if (!boothVal.includes(q)) return false;
        } else {
          // 'all'
          const matchAny =
            nameVal.includes(q) ||
            epicVal.includes(q) ||
            cardVal.includes(q) ||
            boothVal.includes(q) ||
            wardVal.includes(q) ||
            phoneVal.includes(q) ||
            demandsVal.includes(q);
          if (!matchAny) return false;
        }
      }

      if (constituencyFilter !== 'All' && v.constituency_name !== constituencyFilter) return false;
      if (assemblyFilter !== 'All' && v.assembly_name !== assemblyFilter) return false;
      if (wardFilter !== 'All' && v.ward !== wardFilter) return false;
      if (boothFilter !== 'All' && v.booth_id !== boothFilter) return false;
      if (casteFilter !== 'All' && v.caste_community_tag !== casteFilter) return false;
      if (supportFilter !== 'All' && v.support_likelihood !== supportFilter) return false;
      if (statusFilter !== 'All' && v.voter_status !== statusFilter) return false;

      return true;
    });
  }, [voters, searchQuery, searchTarget, constituencyFilter, assemblyFilter, wardFilter, boothFilter, casteFilter, supportFilter, statusFilter]);

  // Electorate Stats
  const stats = useMemo(() => {
    const total = filteredVoters.length;
    const strongSupporters = filteredVoters.filter(v => v.support_likelihood === 'Strong Supporter').length;
    const leanSupporters = filteredVoters.filter(v => v.support_likelihood === 'Lean Supporter').length;
    const undecided = filteredVoters.filter(v => v.support_likelihood === 'Undecided').length;
    const opposers = filteredVoters.filter(v => v.support_likelihood === 'Opposer' || v.support_likelihood === 'Strong Opposer').length;
    const activeVoters = filteredVoters.filter(v => v.voter_status === 'Active' || v.voter_status === 'New Registration').length;

    return {
      total,
      strongSupporters,
      strongPct: total > 0 ? Math.round((strongSupporters / total) * 100) : 0,
      leanSupporters,
      leanPct: total > 0 ? Math.round((leanSupporters / total) * 100) : 0,
      undecided,
      undecidedPct: total > 0 ? Math.round((undecided / total) * 100) : 0,
      opposers,
      opposerPct: total > 0 ? Math.round((opposers / total) * 100) : 0,
      activeVoters
    };
  }, [filteredVoters]);

  // Notification helpers
  const notifySuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const notifyError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setVoterForm({
      id: '',
      name: '',
      epic_No: `UP/54/218/${Math.floor(100000 + Math.random() * 900000)}`,
      epic_card_no: `CARD-${Math.floor(10000 + Math.random() * 90000)}`,
      age: 32,
      gender: 'Male',
      phone: '',
      email: '',
      constituency_name: constituencyFilter !== 'All' ? constituencyFilter : (selectedConstituencyName || 'Varanasi'),
      assembly_name: assemblyFilter !== 'All' ? assemblyFilter : 'Varanasi Cantt Assembly 388',
      ward: wardFilter !== 'All' ? wardFilter : 'Ward #14 Dashaswamedh',
      booth_id: boothFilter !== 'All' ? boothFilter : 'Booth #42 - Govt Inter College',
      caste_community_tag: 'Handloom Artisan / OBC',
      support_likelihood: 'Strong Supporter',
      voter_status: 'Active',
      last_contacted_date: new Date().toISOString().slice(0, 10),
      key_demands: ''
    });
    setShowVoterModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (voter) => {
    setIsEditing(true);
    setVoterForm({ ...voter });
    setShowVoterModal(true);
  };

  // Save Single Voter
  const handleSaveVoter = (e) => {
    e.preventDefault();
    if (!voterForm.name || !voterForm.epic_No) {
      notifyError('Voter Name and EPIC No. are required.');
      return;
    }

    try {
      const { record, isUpdate } = saveVoterRecord(voterForm);
      loadVoters();
      setShowVoterModal(false);
      notifySuccess(
        isUpdate
          ? `Updated Voter Record: ${record.name} (EPIC: ${record.epic_No})`
          : `Created New Voter Record: ${record.name} (EPIC: ${record.epic_No})`
      );
    } catch (err) {
      notifyError(`Save failed: ${err.message}`);
    }
  };

  // Delete Single Voter
  const handleDeleteVoter = (voterId, voterName) => {
    if (window.confirm(`Are you sure you want to delete voter ${voterName} (${voterId})?`)) {
      deleteVoterRecord(voterId);
      loadVoters();
      setSelectedVoterIds(prev => prev.filter(id => id !== voterId));
      notifySuccess(`Deleted voter ${voterName}`);
    }
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedVoterIds.length === 0) return;
    if (window.confirm(`Are you sure you want to delete ${selectedVoterIds.length} selected voter records?`)) {
      bulkDeleteVoterRecords(selectedVoterIds);
      loadVoters();
      setSelectedVoterIds([]);
      notifySuccess(`Successfully deleted ${selectedVoterIds.length} voter records.`);
    }
  };

  // Selection Checkboxes
  const handleToggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedVoterIds(filteredVoters.map(v => v.id));
    } else {
      setSelectedVoterIds([]);
    }
  };

  const handleToggleSelectOne = (id) => {
    setSelectedVoterIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Template Download
  const handleDownloadTemplate = () => {
    const csvContent = getVoterImportTemplateCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Voter_Import_Template_Constituency_Intel.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notifySuccess('Downloaded Voter Import Template CSV');
  };

  // Export Voters
  const handleExportVoters = () => {
    const csvContent = exportVotersToCsv(filteredVoters);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Voters_Directory_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notifySuccess(`Exported ${filteredVoters.length} voter records to CSV.`);
  };

  // Parse Raw CSV Text in Bulk Upload Modal Step 1 -> Step 2
  const handleParseCsvForMapping = () => {
    if (!rawCsvInput || !rawCsvInput.trim()) {
      notifyError('Please paste CSV text or select a CSV/Excel file.');
      return;
    }

    try {
      const lines = rawCsvInput.trim().split(/\r?\n/);
      if (lines.length < 2) {
        notifyError('CSV must contain at least a header row and 1 data row.');
        return;
      }

      // Simple CSV Line Splitter handling quotes
      const splitCsvLine = (line) => {
        const result = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(cur.trim());
            cur = '';
          } else {
            cur += char;
          }
        }
        result.push(cur.trim());
        return result;
      };

      const headers = splitCsvLine(lines[0]).map(h => h.replace(/^["']|["']$/g, ''));
      setParsedHeaders(headers);

      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const vals = splitCsvLine(lines[i]).map(v => v.replace(/^["']|["']$/g, ''));
        const rowObj = {};
        headers.forEach((h, idx) => {
          rowObj[h] = vals[idx] !== undefined ? vals[idx] : '';
        });
        rows.push(rowObj);
      }
      setParsedRows(rows);

      // Auto-detect Column Mapping
      const initialMap = {};
      const targetFields = [
        { key: 'epic_No', matchers: ['epic', 'epic_no', 'epic no', 'epic number', 'voter id', 'card no'] },
        { key: 'name', matchers: ['name', 'voter name', 'voter_name', 'full name', 'elector name'] },
        { key: 'epic_card_no', matchers: ['epic card no', 'card_no', 'epic_card', 'physical card'] },
        { key: 'age', matchers: ['age', 'voter age'] },
        { key: 'gender', matchers: ['gender', 'sex'] },
        { key: 'phone', matchers: ['phone', 'mobile', 'contact'] },
        { key: 'email', matchers: ['email', 'mail'] },
        { key: 'constituency_name', matchers: ['constituency', 'constituency name', 'constituency_name'] },
        { key: 'assembly_name', matchers: ['assembly', 'assembly_name', 'assembly name', 'vidhan sabha'] },
        { key: 'ward', matchers: ['ward', 'ward name', 'ward_no'] },
        { key: 'booth_id', matchers: ['booth', 'booth_id', 'booth id', 'polling booth', 'booth name'] },
        { key: 'caste_community_tag', matchers: ['caste', 'community', 'caste_community_tag', 'category'] },
        { key: 'support_likelihood', matchers: ['support', 'likelihood', 'support_likelihood', 'inclination'] },
        { key: 'voter_status', matchers: ['status', 'voter_status', 'condition'] },
        { key: 'last_contacted_date', matchers: ['last_contacted', 'last contacted', 'contact date'] },
        { key: 'key_demands', matchers: ['demands', 'key_demands', 'issues', 'notes'] }
      ];

      targetFields.forEach(tf => {
        const foundHeader = headers.find(h => {
          const lowerH = h.toLowerCase().trim();
          return tf.matchers.some(m => lowerH === m || lowerH.includes(m));
        });
        if (foundHeader) {
          initialMap[tf.key] = foundHeader;
        }
      });

      setColumnMap(initialMap);
      setBulkStep(2); // Move to Column Mapping Step
    } catch (err) {
      notifyError(`Parsing failed: ${err.message}`);
    }
  };

  // Confirm Import Step 2 -> Step 3
  const handleExecuteBulkImport = () => {
    if (!columnMap.epic_No && !columnMap.name) {
      notifyError('Mapping error: Please map at least EPIC No. or Voter Name column.');
      return;
    }

    const result = processBulkImport(parsedRows, columnMap);
    setBulkAuditResult(result);
    setBulkStep(3);
    loadVoters();
    notifySuccess(`Bulk Import Complete: ${result.createdCount} Created, ${result.updatedCount} Updated.`);
  };

  // Helper colors for support likelihood
  const getSupportBadgeClass = (likelihood) => {
    switch (likelihood) {
      case 'Strong Supporter':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-extrabold';
      case 'Lean Supporter':
        return 'bg-blue-100 text-blue-800 border-blue-300 font-bold';
      case 'Undecided':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
      case 'Opposer':
      case 'Strong Opposer':
        return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Shifted / Outstation':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Deceased':
        return 'bg-slate-200 text-slate-800 border-slate-300 line-through';
      case 'NRI Voter':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'New Registration':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Notifications */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center space-x-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-blue-600" />
            <h2 className="text-lg font-black text-slate-900">Voters Management Directory</h2>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Constituency Intelligence Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Bulk import, match voters by EPIC No + Name, map Ward/Booth hierarchy, track community tags & support likelihood
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setShowDashboard(!showDashboard)}
            className={`px-3 py-2 font-bold rounded-xl transition-all flex items-center space-x-1.5 ${
              showDashboard ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <span>{showDashboard ? 'Hide Analytics Charts' : 'Show Recharts Dashboard'}</span>
          </button>

          <button
            onClick={handleDownloadTemplate}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center space-x-1.5"
            title="Download CSV template format"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Import Template</span>
          </button>

          <button
            onClick={() => {
              setRawCsvInput(getVoterImportTemplateCsv());
              setBulkStep(1);
              setShowBulkModal(true);
            }}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-1.5"
          >
            <Upload className="w-4 h-4 text-blue-400" />
            <span>Bulk Upload Voters</span>
          </button>

          <button
            onClick={handleExportVoters}
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold rounded-xl transition-all flex items-center space-x-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xs flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Voter</span>
          </button>
        </div>
      </div>

      {/* RECHARTS VISUALIZATION DASHBOARD COMPONENT */}
      {showDashboard && (
        <VoterDistributionDashboard
          voters={filteredVoters}
          onFilterSelect={(type, value) => {
            if (type === 'support') setSupportFilter(value);
            if (type === 'caste') setCasteFilter(value);
          }}
        />
      )}

      {/* REAL-TIME VOTER SEARCH COMPONENT */}
      <RealtimeVoterSearch
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchTarget={searchTarget}
        onTargetChange={setSearchTarget}
        matchCount={filteredVoters.length}
        totalCount={voters.length}
        onClear={() => setSearchQuery('')}
      />

      {/* Analytics Summary Stats Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Electorate</span>
          <p className="text-xl font-black text-slate-900 mt-0.5">{stats.total.toLocaleString()}</p>
          <span className="text-[10px] text-slate-400 font-medium">Matching Active Filters</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-emerald-700 font-bold uppercase block">Strong Supporters</span>
          <p className="text-xl font-black text-emerald-600 mt-0.5">{stats.strongSupporters}</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
            <div className="bg-emerald-500 h-full" style={{ width: `${stats.strongPct}%` }} />
          </div>
          <span className="text-[10px] text-emerald-700 font-bold">{stats.strongPct}% of total</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-blue-700 font-bold uppercase block">Lean Supporters</span>
          <p className="text-xl font-black text-blue-600 mt-0.5">{stats.leanSupporters}</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
            <div className="bg-blue-500 h-full" style={{ width: `${stats.leanPct}%` }} />
          </div>
          <span className="text-[10px] text-blue-700 font-bold">{stats.leanPct}% of total</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-amber-700 font-bold uppercase block">Undecided Voters</span>
          <p className="text-xl font-black text-amber-600 mt-0.5">{stats.undecided}</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
            <div className="bg-amber-500 h-full" style={{ width: `${stats.undecidedPct}%` }} />
          </div>
          <span className="text-[10px] text-amber-700 font-bold">{stats.undecidedPct}% Target Reach</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-rose-700 font-bold uppercase block">Opposer Base</span>
          <p className="text-xl font-black text-rose-600 mt-0.5">{stats.opposers}</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
            <div className="bg-rose-500 h-full" style={{ width: `${stats.opposerPct}%` }} />
          </div>
          <span className="text-[10px] text-rose-700 font-bold">{stats.opposerPct}% Opposers</span>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-indigo-700 font-bold uppercase block">Active Verification</span>
          <p className="text-xl font-black text-indigo-600 mt-0.5">{stats.activeVoters}</p>
          <span className="text-[10px] text-slate-500 font-medium">Verified Active / New</span>
        </div>
      </div>

      {/* Filter Toolbar Section */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Active Filter Status */}
          <div className="flex items-center space-x-2 text-xs">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <span className="font-bold text-slate-800">Directory Filters</span>
            {(casteFilter !== 'All' || supportFilter !== 'All' || statusFilter !== 'All' || boothFilter !== 'All' || wardFilter !== 'All') && (
              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-extrabold rounded-md text-[10px]">
                Active Filters Applied
              </span>
            )}
          </div>

          {/* View Switcher & Selection Bar */}
          <div className="flex items-center space-x-2 text-xs">
            {selectedVoterIds.length > 0 && (
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-colors flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete ({selectedVoterIds.length})</span>
              </button>
            )}

            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600'}`}
              >
                Table View
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${viewMode === 'cards' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-600'}`}
              >
                Cards View
              </button>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setConstituencyFilter('All');
                setAssemblyFilter('All');
                setWardFilter('All');
                setBoothFilter('All');
                setCasteFilter('All');
                setSupportFilter('All');
                setStatusFilter('All');
              }}
              className="px-2.5 py-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg font-semibold transition-colors"
              title="Reset Filters"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Dropdown Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2 border-t border-slate-100 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Constituency</label>
            <select
              value={constituencyFilter}
              onChange={(e) => setConstituencyFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              {constituencyOptions.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Assembly</label>
            <select
              value={assemblyFilter}
              onChange={(e) => setAssemblyFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              {assemblyOptions.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Ward</label>
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Booth ID</label>
            <select
              value={boothFilter}
              onChange={(e) => setBoothFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              {boothOptions.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Caste/Community</label>
            <select
              value={casteFilter}
              onChange={(e) => setCasteFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              {casteOptions.map(cg => <option key={cg} value={cg}>{cg}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Support Likelihood</label>
            <select
              value={supportFilter}
              onChange={(e) => setSupportFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              <option value="All">All Likelihoods</option>
              <option value="Strong Supporter">Strong Supporter</option>
              <option value="Lean Supporter">Lean Supporter</option>
              <option value="Undecided">Undecided</option>
              <option value="Opposer">Opposer</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Voter Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Shifted / Outstation">Shifted / Outstation</option>
              <option value="Deceased">Deceased</option>
              <option value="NRI Voter">NRI Voter</option>
              <option value="New Registration">New Registration</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Voters Directory Rendering */}
      {viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-600 uppercase tracking-wider">
                  <th className="p-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={filteredVoters.length > 0 && selectedVoterIds.length === filteredVoters.length}
                      onChange={handleToggleSelectAll}
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </th>
                  <th className="p-3">EPIC No. / Card</th>
                  <th className="p-3">Voter Name & Demographics</th>
                  <th className="p-3">Constituency & Assembly</th>
                  <th className="p-3">Ward & Booth Mapping</th>
                  <th className="p-3">Caste / Community Tag</th>
                  <th className="p-3">Support Likelihood</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Key Demands / Contact</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVoters.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400 font-medium">
                      No voters matching the active criteria. Click "Add Single Voter" or "Bulk Upload Voters" to populate electorate intelligence.
                    </td>
                  </tr>
                ) : (
                  filteredVoters.map((voter) => {
                    const isSelected = selectedVoterIds.includes(voter.id);
                    return (
                      <tr key={voter.id} className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-blue-50/40' : ''}`}>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectOne(voter.id)}
                            className="rounded border-slate-300 text-blue-600"
                          />
                        </td>
                        <td className="p-3 font-mono">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-bold text-[11px] border border-slate-200 block truncate max-w-[140px]">
                            {voter.epic_No}
                          </span>
                          {voter.epic_card_no && (
                            <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                              Card: {voter.epic_card_no}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <strong className="text-slate-900 font-bold block">{voter.name}</strong>
                          <span className="text-[10px] text-slate-500">
                            {voter.age} yrs • {voter.gender} {voter.phone ? `• ${voter.phone}` : ''}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-800 block truncate">{voter.constituency_name}</span>
                          <span className="text-[10px] text-blue-700 block truncate">{voter.assembly_name}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-slate-800 block truncate">{voter.ward}</span>
                          <span className="text-[10px] text-emerald-700 block truncate">{voter.booth_id}</span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-purple-50 text-purple-800 border border-purple-200 rounded font-semibold text-[10px] inline-block">
                            {voter.caste_community_tag}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 border rounded-full text-[10px] inline-block ${getSupportBadgeClass(voter.support_likelihood)}`}>
                            {voter.support_likelihood}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 border rounded text-[10px] font-semibold inline-block ${getStatusBadgeClass(voter.voter_status)}`}>
                            {voter.voter_status}
                          </span>
                        </td>
                        <td className="p-3 max-w-[180px]">
                          <p className="text-[11px] text-slate-700 truncate" title={voter.key_demands}>
                            {voter.key_demands || 'No demands logged'}
                          </p>
                          <span className="text-[10px] text-slate-400 block">
                            Contacted: {voter.last_contacted_date || 'N/A'}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1">
                          <button
                            onClick={() => setActiveVoterDetails(voter)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Full Profile"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(voter)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Edit Voter Record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteVoter(voter.id, voter.name)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARDS GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {filteredVoters.map((voter) => (
            <div key={voter.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 relative hover:border-blue-300 transition-all">
              <div className="flex justify-between items-start">
                <div>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-800 font-mono font-bold text-[10px] rounded border border-slate-200">
                    {voter.epic_No}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">{voter.name}</h3>
                  <span className="text-[11px] text-slate-500">
                    {voter.age} yrs • {voter.gender} • {voter.phone || 'No Phone'}
                  </span>
                </div>
                <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold ${getSupportBadgeClass(voter.support_likelihood)}`}>
                  {voter.support_likelihood}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Constituency:</span>
                  <span className="font-bold text-slate-900">{voter.constituency_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Assembly:</span>
                  <span className="font-semibold text-blue-700 truncate max-w-[150px]">{voter.assembly_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Ward & Booth:</span>
                  <span className="font-semibold text-emerald-700 truncate max-w-[150px]">{voter.ward} ({voter.booth_id})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Community Tag:</span>
                  <span className="font-semibold text-purple-700">{voter.caste_community_tag}</span>
                </div>
              </div>

              {voter.key_demands && (
                <div className="p-2 bg-amber-50/60 border border-amber-200/60 rounded-lg text-[10px]">
                  <strong className="text-amber-900 font-bold block mb-0.5">Key Demands / Local Issue:</strong>
                  <p className="text-slate-700">{voter.key_demands}</p>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="text-[10px] text-slate-400">
                  Contacted: {voter.last_contacted_date || 'Never'}
                </span>
                <div className="space-x-1">
                  <button
                    onClick={() => setActiveVoterDetails(voter)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[10px]"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(voter)}
                    className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-bold text-[10px]"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: SINGLE VOTER CREATE / EDIT MODAL */}
      {showVoterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 space-y-4 my-4 text-xs animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
                <Vote className="w-5 h-5 text-blue-600" />
                <span>{isEditing ? `Update Voter Record: ${voterForm.name}` : 'Add New Electorate Voter Record'}</span>
              </h3>
              <button onClick={() => setShowVoterModal(false)} className="p-1 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveVoter} className="space-y-3">
              {/* Mandatory Identifiers */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <strong className="block text-blue-900 font-extrabold text-[11px] uppercase tracking-wider">
                  Primary Electorate Identifiers (EPIC No. + Name)
                </strong>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">EPIC No. (Unique Identifier) *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.epic_No}
                      onChange={(e) => setVoterForm({ ...voterForm, epic_No: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono font-bold focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. UP/54/218/100001"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Voter Full Name *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.name}
                      onChange={(e) => setVoterForm({ ...voterForm, name: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. Rajesh Kumar Verma"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">EPIC Card No. (Optional)</label>
                    <input
                      type="text"
                      value={voterForm.epic_card_no}
                      onChange={(e) => setVoterForm({ ...voterForm, epic_card_no: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-mono text-slate-600"
                      placeholder="e.g. CARD-UP-100001"
                    />
                  </div>
                </div>
              </div>

              {/* Demographics & Contact */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Age *</label>
                  <input
                    type="number"
                    required
                    min={18}
                    max={120}
                    value={voterForm.age}
                    onChange={(e) => setVoterForm({ ...voterForm, age: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Gender *</label>
                  <select
                    value={voterForm.gender}
                    onChange={(e) => setVoterForm({ ...voterForm, gender: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Phone Number</label>
                  <input
                    type="text"
                    value={voterForm.phone}
                    onChange={(e) => setVoterForm({ ...voterForm, phone: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Email Address</label>
                  <input
                    type="email"
                    value={voterForm.email}
                    onChange={(e) => setVoterForm({ ...voterForm, email: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                    placeholder="voter@example.com"
                  />
                </div>
              </div>

              {/* Administrative Hierarchy Mapping */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <strong className="block text-emerald-900 font-extrabold text-[11px] uppercase tracking-wider">
                  Constituency & Administrative Boundary Mapping
                </strong>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Constituency *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.constituency_name}
                      onChange={(e) => setVoterForm({ ...voterForm, constituency_name: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Assembly Name *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.assembly_name}
                      onChange={(e) => setVoterForm({ ...voterForm, assembly_name: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Ward *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.ward}
                      onChange={(e) => setVoterForm({ ...voterForm, ward: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Booth ID / Name *</label>
                    <input
                      type="text"
                      required
                      value={voterForm.booth_id}
                      onChange={(e) => setVoterForm({ ...voterForm, booth_id: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Voter Intelligence Tags & Sentiment */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Caste / Community Tag *</label>
                  <input
                    type="text"
                    required
                    value={voterForm.caste_community_tag}
                    onChange={(e) => setVoterForm({ ...voterForm, caste_community_tag: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold"
                    placeholder="e.g. Handloom Artisan / OBC"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Support Likelihood *</label>
                  <select
                    value={voterForm.support_likelihood}
                    onChange={(e) => setVoterForm({ ...voterForm, support_likelihood: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold"
                  >
                    <option value="Strong Supporter">Strong Supporter</option>
                    <option value="Lean Supporter">Lean Supporter</option>
                    <option value="Undecided">Undecided</option>
                    <option value="Opposer">Opposer</option>
                    <option value="Strong Opposer">Strong Opposer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Voter Status *</label>
                  <select
                    value={voterForm.voter_status}
                    onChange={(e) => setVoterForm({ ...voterForm, voter_status: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold"
                  >
                    <option value="Active">Active</option>
                    <option value="Shifted / Outstation">Shifted / Outstation</option>
                    <option value="Deceased">Deceased</option>
                    <option value="NRI Voter">NRI Voter</option>
                    <option value="New Registration">New Registration</option>
                  </select>
                </div>
              </div>

              {/* Demands & Last Contacted */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-0.5">Key Local Demands / Notes</label>
                  <input
                    type="text"
                    value={voterForm.key_demands}
                    onChange={(e) => setVoterForm({ ...voterForm, key_demands: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                    placeholder="e.g. Subsidized loom electricity & street lighting"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Last Contacted Date</label>
                  <input
                    type="date"
                    value={voterForm.last_contacted_date}
                    onChange={(e) => setVoterForm({ ...voterForm, last_contacted_date: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowVoterModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  {isEditing ? 'Save Voter Updates' : 'Save New Voter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: BULK UPLOAD & INTERACTIVE COLUMN MAPPER MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full p-5 space-y-4 my-4 text-xs animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Upload className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Bulk Voter Import & Column Mapper (EPIC Match Engine)
                </h3>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="p-1 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {/* Stepper Header */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold border-b border-slate-100 pb-3">
              <div className={`p-2 rounded-xl border ${bulkStep === 1 ? 'bg-blue-50 border-blue-300 text-blue-800' : 'bg-slate-50 text-slate-500'}`}>
                1. Upload CSV / Excel
              </div>
              <div className={`p-2 rounded-xl border ${bulkStep === 2 ? 'bg-blue-50 border-blue-300 text-blue-800' : 'bg-slate-50 text-slate-500'}`}>
                2. Map System Fields
              </div>
              <div className={`p-2 rounded-xl border ${bulkStep === 3 ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 text-slate-500'}`}>
                3. De-duplication Audit
              </div>
            </div>

            {/* STEP 1: CSV INPUT */}
            {bulkStep === 1 && (
              <div className="space-y-3">
                <p className="text-slate-600">
                  Paste raw CSV text or click "Upload Sample Data" below. The system will automatically parse columns and perform duplicate checking using <strong>EPIC No. + Voter Name</strong>.
                </p>

                <textarea
                  rows={8}
                  value={rawCsvInput}
                  onChange={(e) => setRawCsvInput(e.target.value)}
                  placeholder="EPIC No, Voter Name, EPIC Card No, Age, Gender, Phone, Email, Constituency Name, Assembly Name, Ward, Booth ID..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-blue-500"
                />

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setRawCsvInput(getVoterImportTemplateCsv())}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg"
                  >
                    Reset with Template CSV
                  </button>

                  <button
                    type="button"
                    onClick={handleParseCsvForMapping}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                  >
                    Parse Columns & Proceed to Mapping →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: INTERACTIVE COLUMN MAPPER */}
            {bulkStep === 2 && (
              <div className="space-y-4">
                <p className="text-slate-600">
                  Map headers from your uploaded file to the system's voter intelligence schema. Matching EPIC No + Name entries will automatically update existing records.
                </p>

                <div className="max-h-[340px] overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                  {[
                    { key: 'epic_No', label: 'EPIC No. (Primary Key) *', req: true },
                    { key: 'name', label: 'Voter Name (Secondary Key) *', req: true },
                    { key: 'epic_card_no', label: 'EPIC Card No. (Optional)', req: false },
                    { key: 'age', label: 'Age', req: false },
                    { key: 'gender', label: 'Gender', req: false },
                    { key: 'phone', label: 'Phone', req: false },
                    { key: 'email', label: 'Email', req: false },
                    { key: 'constituency_name', label: 'Constituency Name', req: false },
                    { key: 'assembly_name', label: 'Assembly Name', req: false },
                    { key: 'ward', label: 'Ward', req: false },
                    { key: 'booth_id', label: 'Booth ID / Name', req: false },
                    { key: 'caste_community_tag', label: 'Caste / Community Tag', req: false },
                    { key: 'support_likelihood', label: 'Support Likelihood', req: false },
                    { key: 'voter_status', label: 'Voter Status', req: false },
                    { key: 'last_contacted_date', label: 'Last Contacted Date', req: false },
                    { key: 'key_demands', label: 'Key Demands / Issues', req: false }
                  ].map(field => (
                    <div key={field.key} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
                      <div>
                        <strong className="text-slate-900 font-bold block">{field.label}</strong>
                        <span className="text-[10px] text-slate-400">System Field: {field.key}</span>
                      </div>
                      <select
                        value={columnMap[field.key] || ''}
                        onChange={(e) => setColumnMap({ ...columnMap, [field.key]: e.target.value })}
                        className="p-1.5 bg-slate-50 border border-slate-200 rounded-md font-medium text-xs max-w-[200px]"
                      >
                        <option value="">-- Do Not Map --</option>
                        {parsedHeaders.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setBulkStep(1)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                  >
                    ← Back to File Input
                  </button>

                  <button
                    type="button"
                    onClick={handleExecuteBulkImport}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                  >
                    Run Duplicate Check & Import ({parsedRows.length} Rows) →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: AUDIT RESULT REPORT */}
            {bulkStep === 3 && bulkAuditResult && (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                  <h4 className="text-sm font-black text-emerald-900 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Import Audit Execution Successful</span>
                  </h4>
                  <div className="grid grid-cols-4 gap-2 text-center pt-2">
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Processed</span>
                      <strong className="text-base text-slate-900 font-black">{bulkAuditResult.totalProcessed}</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-blue-700 font-bold uppercase block">New Created</span>
                      <strong className="text-base text-blue-600 font-black">{bulkAuditResult.createdCount}</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-amber-700 font-bold uppercase block">Existing Updated</span>
                      <strong className="text-base text-amber-600 font-black">{bulkAuditResult.updatedCount}</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Skipped / Errors</span>
                      <strong className="text-base text-slate-600 font-black">{bulkAuditResult.skippedCount}</strong>
                    </div>
                  </div>
                </div>

                {bulkAuditResult.errors.length > 0 && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-[11px] max-h-32 overflow-y-auto">
                    <strong className="text-rose-900 font-bold block">Skipped Lines / Warnings:</strong>
                    {bulkAuditResult.errors.map((err, idx) => (
                      <p key={idx} className="text-rose-700">• {err}</p>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBulkModal(false);
                      setBulkStep(1);
                    }}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                  >
                    Close & Return to Voters Directory
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: FULL VOTER DETAILS DRAWER / MODAL */}
      {activeVoterDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-5 space-y-4 text-xs animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{activeVoterDetails.name}</h3>
                  <span className="text-[10px] text-slate-400 font-mono">ID: {activeVoterDetails.id}</span>
                </div>
              </div>
              <button onClick={() => setActiveVoterDetails(null)} className="p-1 hover:bg-slate-100 rounded-full">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Identifiers */}
              <div className="p-3 bg-slate-50 rounded-xl grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">EPIC No.</span>
                  <span className="font-mono font-bold text-slate-900 text-xs">{activeVoterDetails.epic_No}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">EPIC Card No.</span>
                  <span className="font-mono text-slate-700 text-xs">{activeVoterDetails.epic_card_no || 'N/A'}</span>
                </div>
              </div>

              {/* Hierarchy */}
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-blue-800 font-bold uppercase block">Constituency & State</span>
                  <strong className="text-slate-900">{activeVoterDetails.constituency_name}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-blue-800 font-bold uppercase block">Assembly</span>
                  <strong className="text-slate-900">{activeVoterDetails.assembly_name}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-800 font-bold uppercase block">Ward</span>
                  <strong className="text-slate-900">{activeVoterDetails.ward}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-800 font-bold uppercase block">Booth ID</span>
                  <strong className="text-slate-900">{activeVoterDetails.booth_id}</strong>
                </div>
              </div>

              {/* Tag & Sentiment */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-purple-50 rounded-xl border border-purple-200">
                  <span className="text-[10px] text-purple-700 font-bold uppercase block">Caste / Community</span>
                  <strong className="text-xs text-purple-900 font-black">{activeVoterDetails.caste_community_tag}</strong>
                </div>
                <div className="p-2 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[10px] text-blue-700 font-bold uppercase block">Support Likelihood</span>
                  <strong className="text-xs text-blue-900 font-black">{activeVoterDetails.support_likelihood}</strong>
                </div>
                <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[10px] text-emerald-700 font-bold uppercase block">Status</span>
                  <strong className="text-xs text-emerald-900 font-black">{activeVoterDetails.voter_status}</strong>
                </div>
              </div>

              {/* Demands */}
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Key Demands & Grassroot Issues</span>
                <p className="text-slate-800 font-medium">{activeVoterDetails.key_demands || 'No specific demands recorded.'}</p>
              </div>

              {/* System Timestamps */}
              <div className="flex justify-between items-center text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                <span>Created: {activeVoterDetails.created_at}</span>
                <span>Updated: {activeVoterDetails.updated_at}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActiveVoterDetails(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
