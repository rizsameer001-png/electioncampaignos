import React, { useState } from 'react';
import {
  Building,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Download,
  AlertTriangle,
  History,
  CheckCircle2,
  X,
  Search,
  MapPin,
  Users,
  Vote,
  FileSpreadsheet,
  Layers,
  Filter,
  ShieldCheck,
  Eye,
  Info,
  Tag,
  FileText
} from 'lucide-react';
import { INITIAL_CONSTITUENCIES } from '../data/mockData.js';
import {
  validateConstituencyData,
  parseConstituencyFile,
  parseConstituencyCsvText,
  exportConstituenciesToXlsx,
  exportConstituenciesToCsv,
  downloadConstituencyTemplate
} from '../services/constituencyService.js';
import { useToast } from '../context/ToastContext.jsx';

const PREDEFINED_LOCAL_ISSUES = [
  'Clean Water & Sanitation',
  'Youth Employment',
  'Road & Traffic Infrastructure',
  'Healthcare & Hospitals',
  'Agricultural Subsidies & Irrigation',
  'Power & Electricity Supply',
  'Schools & Education',
  'Women Safety & Welfare',
  'Waste Management & Drainage',
  'Handloom & Silk Traders',
  'Smart City Infrastructure',
  'Ganga Ghat Cleaning'
];

export function ConstituencyManagement({ isSuperAdmin = true }) {
  // Enhanced initial data mapped to expanded CI schema
  const [constituencies, setConstituencies] = useState(() => {
    return INITIAL_CONSTITUENCIES.map((c, idx) => {
      const name = c.name || 'Varanasi North';
      return {
        id: c.id || `c-${idx + 1}`,
        name,
        type: c.type || (idx % 2 === 0 ? 'Assembly' : 'Lok Sabha'),
        state: c.state || 'Uttar Pradesh',
        constituencyMP: c.constituencyMP || `${name} (Lok Sabha MP)`,
        constituencyMLA: c.constituencyMLA || `${name} (Assembly MLA)`,
        population: c.population || c.totalPopulation || 1250000,
        totalPopulation: c.population || c.totalPopulation || 1250000,
        electoralVoters: c.voterCount || c.electoralVoters || 980000,
        voterCount: c.voterCount || c.electoralVoters || 980000,
        totalBooths: c.totalBooths || 1120,
        pastWinnerName: c.pastWinner || c.pastWinnerName || 'Rajesh Sharma',
        pastWinnerParty: c.pastWinnerParty || 'BJP',
        victoryMarginVotes: c.victoryMarginVotes || 18450,
        victoryMarginPct: c.victoryMarginPercent || c.victoryMarginPct || 14.2,
        literacyRate: c.literacyRate || 78.5,
        genderRatio: c.genderRatio || 912,
        urbanPct: c.urbanPercent || c.urbanRuralMix?.urbanPct || 65,
        ruralPct: c.ruralPercent || c.urbanRuralMix?.ruralPct || 35,
        youthDensityPct: c.demographics?.youthPercentage || c.youthDensityPct || 38,
        youthPct: c.demographics?.youthPercentage || c.youthPct || 38,
        agriculturePct: c.agriculturePct || 28,
        workingClassPct: c.demographics?.workingClassPercentage || c.workingClassPct || 45,
        topKeyLocalIssues: Array.isArray(c.demographics?.keyIssues)
          ? c.demographics.keyIssues
          : (Array.isArray(c.topKeyLocalIssues)
            ? c.topKeyLocalIssues
            : ['Clean Water & Sanitation', 'Youth Employment', 'Road & Traffic Infrastructure']),
        linkedCampaignsCount: c.linkedCampaignsCount ?? (idx === 0 ? 2 : 0)
      };
    });
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL'); // 'ALL', 'Assembly', 'Lok Sabha'
  const [selectedState, setSelectedState] = useState('ALL');
  
  // Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showAuditModal, setShowAuditModal] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    type: 'Assembly',
    state: 'Uttar Pradesh',
    constituencyMP: '',
    constituencyMLA: '',
    totalPopulation: 1200000,
    electoralVoters: 950000,
    totalBooths: 1050,
    pastWinnerName: '',
    pastWinnerParty: 'BJP',
    victoryMarginVotes: 12500,
    victoryMarginPct: 8.5,
    literacyRate: 78.0,
    genderRatio: 920,
    urbanPct: 60,
    ruralPct: 40,
    youthDensityPct: 36,
    agriculturePct: 30,
    workingClassPct: 44,
    topKeyLocalIssues: ['Clean Water & Sanitation', 'Youth Employment', 'Road & Traffic Infrastructure'],
    linkedCampaignsCount: 0
  });

  const [customIssueInput, setCustomIssueInput] = useState('');

  // Validation warnings (AD-C-006 / AD-C-005)
  const [validationErrors, setValidationErrors] = useState([]);
  const [validationWarnings, setValidationWarnings] = useState([]);

  // Audit Logs State (AD-C-003)
  const [auditLogs, setAuditLogs] = useState([
    {
      id: 1,
      constituencyId: 'c-1',
      constituencyName: 'Varanasi',
      action: 'Demographics Updated',
      oldVal: 'Population: 1,800,000 | Urban: 60%',
      newVal: 'Population: 1,850,000 | Urban: 65%',
      changedBy: 'Super Admin',
      timestamp: '2026-08-05 14:20'
    },
    {
      id: 2,
      constituencyId: 'c-2',
      constituencyName: 'South Delhi',
      action: 'Created Constituency',
      oldVal: 'N/A',
      newVal: 'Lok Sabha Seat Created',
      changedBy: 'System Administrator',
      timestamp: '2026-08-02 09:15'
    }
  ]);

  // Bulk Upload Preview State
  const [bulkParsedData, setBulkParsedData] = useState([]);
  const [bulkError, setBulkError] = useState('');
  const [rawPasteText, setRawPasteText] = useState('');
  const [isParsing, setIsParsing] = useState(false);

  // Notification Toast
  const { showSuccess, showError, showImportSuccess, startProgressToast, updateProgressToast, completeProgressToast } = useToast();
  const [notification, setNotification] = useState(null);
  const showToast = (msg, type = 'success') => {
    setNotification({ msg, type });
    if (type === 'success') showSuccess('Constituency Updated', msg);
    else if (type === 'error') showError('Constituency Error', msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // States List for filter
  const allStates = Array.from(new Set(constituencies.map(c => c.state))).sort();

  // Filtered List
  const filteredConstituencies = constituencies.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.pastWinnerName && c.pastWinnerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.pastWinnerParty && c.pastWinnerParty.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.constituencyMP && c.constituencyMP.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.constituencyMLA && c.constituencyMLA.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === 'ALL' || c.type === selectedType;
    const matchesState = selectedState === 'ALL' || c.state === selectedState;

    return matchesSearch && matchesType && matchesState;
  });

  // Multi-Select Tag Handlers
  const handleAddIssueTag = (tagToAdd) => {
    const tag = tagToAdd.trim();
    if (!tag) return;
    if (!formData.topKeyLocalIssues.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        topKeyLocalIssues: [...prev.topKeyLocalIssues, tag]
      }));
    }
    setCustomIssueInput('');
  };

  const handleRemoveIssueTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      topKeyLocalIssues: prev.topKeyLocalIssues.filter(t => t !== tagToRemove)
    }));
  };

  // Form Field Validation Logic (AD-C-005)
  const validateForm = (data) => {
    const result = validateConstituencyData({
      name: data.name,
      state: data.state,
      population: data.totalPopulation,
      voterCount: data.electoralVoters,
      literacyRate: data.literacyRate,
      genderRatio: data.genderRatio,
      urbanPct: data.urbanPct,
      ruralPct: data.ruralPct,
      youthPct: data.youthDensityPct,
      agriculturePct: data.agriculturePct,
      workingClassPct: data.workingClassPct
    });

    setValidationErrors(result.errors);
    setValidationWarnings(result.warnings);
    return result.isValid;
  };

  // Open Modal for Create
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({
      id: `c_${Date.now()}`,
      name: '',
      type: 'Assembly',
      state: 'Uttar Pradesh',
      constituencyMP: '',
      constituencyMLA: '',
      totalPopulation: 1200000,
      electoralVoters: 950000,
      totalBooths: 1050,
      pastWinnerName: '',
      pastWinnerParty: 'BJP',
      victoryMarginVotes: 12500,
      victoryMarginPct: 8.5,
      literacyRate: 78.0,
      genderRatio: 920,
      urbanPct: 60,
      ruralPct: 40,
      youthDensityPct: 36,
      agriculturePct: 30,
      workingClassPct: 44,
      topKeyLocalIssues: ['Clean Water & Sanitation', 'Youth Employment', 'Road & Traffic Infrastructure'],
      linkedCampaignsCount: 0
    });
    setCustomIssueInput('');
    setValidationErrors([]);
    setValidationWarnings([]);
    setShowFormModal(true);
  };

  // Open Modal for Edit
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      id: item.id,
      name: item.name,
      type: item.type || 'Assembly',
      state: item.state,
      constituencyMP: item.constituencyMP || '',
      constituencyMLA: item.constituencyMLA || '',
      totalPopulation: item.totalPopulation || item.population || 1200000,
      electoralVoters: item.electoralVoters || item.voterCount || 950000,
      totalBooths: item.totalBooths || 1050,
      pastWinnerName: item.pastWinnerName || '',
      pastWinnerParty: item.pastWinnerParty || 'BJP',
      victoryMarginVotes: item.victoryMarginVotes || 12500,
      victoryMarginPct: item.victoryMarginPct || 8.5,
      literacyRate: item.literacyRate || 78.0,
      genderRatio: item.genderRatio || 920,
      urbanPct: item.urbanPct ?? 60,
      ruralPct: item.ruralPct ?? 40,
      youthDensityPct: item.youthDensityPct || item.youthPct || 36,
      agriculturePct: item.agriculturePct || 30,
      workingClassPct: item.workingClassPct || 44,
      topKeyLocalIssues: Array.isArray(item.topKeyLocalIssues)
        ? item.topKeyLocalIssues
        : (typeof item.topKeyLocalIssues === 'string' && item.topKeyLocalIssues
          ? item.topKeyLocalIssues.split(',').map(s => s.trim()).filter(Boolean)
          : ['Clean Water & Sanitation', 'Youth Employment']),
      linkedCampaignsCount: item.linkedCampaignsCount || 0
    });
    setCustomIssueInput('');
    setValidationErrors([]);
    setValidationWarnings([]);
    setShowFormModal(true);
  };

  // Save Constituency (Create / Update)
  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm(formData)) return;

    const formattedData = {
      ...formData,
      population: Number(formData.totalPopulation),
      totalPopulation: Number(formData.totalPopulation),
      voterCount: Number(formData.electoralVoters),
      electoralVoters: Number(formData.electoralVoters),
      totalBooths: Number(formData.totalBooths),
      victoryMarginVotes: Number(formData.victoryMarginVotes),
      victoryMarginPct: Number(formData.victoryMarginPct),
      literacyRate: Number(formData.literacyRate),
      genderRatio: Number(formData.genderRatio),
      urbanPct: Number(formData.urbanPct),
      ruralPct: Number(formData.ruralPct),
      urbanRuralMix: { urbanPct: Number(formData.urbanPct), ruralPct: Number(formData.ruralPct) },
      youthDensityPct: Number(formData.youthDensityPct),
      youthPct: Number(formData.youthDensityPct),
      agriculturePct: Number(formData.agriculturePct),
      workingClassPct: Number(formData.workingClassPct),
      topKeyLocalIssues: formData.topKeyLocalIssues
    };

    if (editingItem) {
      // Edit
      setConstituencies(prev =>
        prev.map(item => item.id === editingItem.id ? { ...formattedData, id: item.id } : item)
      );

      // Audit Log Entry
      setAuditLogs(prev => [
        {
          id: Date.now(),
          constituencyId: editingItem.id,
          constituencyName: formattedData.name,
          action: 'Updated Constituency Fields & Demographics',
          oldVal: `Pop: ${editingItem.totalPopulation?.toLocaleString()} | Winner: ${editingItem.pastWinnerName || 'N/A'}`,
          newVal: `Pop: ${formattedData.totalPopulation?.toLocaleString()} | MP: ${formattedData.constituencyMP || 'N/A'}`,
          changedBy: 'Super Admin',
          timestamp: new Date().toLocaleString('en-IN')
        },
        ...prev
      ]);

      showToast(`Constituency "${formattedData.name}" updated successfully.`);
    } else {
      // Add
      const newItem = {
        ...formattedData,
        id: formData.id || `c_${Date.now()}`
      };
      setConstituencies(prev => [newItem, ...prev]);

      setAuditLogs(prev => [
        {
          id: Date.now(),
          constituencyId: newItem.id,
          constituencyName: newItem.name,
          action: 'Created New Constituency',
          oldVal: 'N/A',
          newVal: `${newItem.type} Seat in ${newItem.state}`,
          changedBy: 'Super Admin',
          timestamp: new Date().toLocaleString('en-IN')
        },
        ...prev
      ]);

      showToast(`Constituency "${formattedData.name}" created successfully.`);
    }

    setShowFormModal(false);
  };

  // Delete guard check (AD-C-008)
  const handleDelete = (item) => {
    if (item.linkedCampaignsCount > 0) {
      alert(`⚠️ Action Blocked (AD-C-008): Cannot delete "${item.name}" because it has ${item.linkedCampaignsCount} active campaign(s) linked to it! Please reassign active candidate campaigns first.`);
      return;
    }

    if (confirm(`Are you sure you want to delete constituency "${item.name}"? This action will be logged.`)) {
      setConstituencies(prev => prev.filter(c => c.id !== item.id));

      setAuditLogs(prev => [
        {
          id: Date.now(),
          constituencyId: item.id,
          constituencyName: item.name,
          action: 'Deleted Constituency',
          oldVal: item.name,
          newVal: 'DELETED',
          changedBy: 'Super Admin',
          timestamp: new Date().toLocaleString('en-IN')
        },
        ...prev
      ]);

      showToast(`Constituency "${item.name}" deleted.`, 'warning');
    }
  };

  // Export Master Dataset to XLSX using constituencyService
  const handleExportExcel = () => {
    exportConstituenciesToXlsx(constituencies, `Constituencies_Intelligence_Export_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Download CSV Report for currently filtered view (PC/AC level) for offline analysis
  const handleDownloadReport = () => {
    exportConstituenciesToCsv(filteredConstituencies, `Constituencies_Report_${selectedType}_${selectedState}_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast(`Exported ${filteredConstituencies.length} constituency records to CSV report for offline analysis!`);
  };

  // Download XLSX Template
  const handleDownloadExcelTemplate = () => {
    const templateList = [
      {
        id: 'AC-388',
        name: 'Varanasi North',
        type: 'Assembly',
        state: 'Uttar Pradesh',
        constituencyMP: 'Varanasi Parliamentary (Narendra Modi)',
        constituencyMLA: 'Varanasi North Assembly (Ravindra Jaiswal)',
        population: 1250000,
        electoralVoters: 980000,
        totalBooths: 1120,
        pastWinnerName: 'Rajesh Sharma',
        pastWinnerParty: 'BJP',
        victoryMarginVotes: 18450,
        victoryMarginPct: 14.2,
        literacyRate: 78.5,
        genderRatio: 912,
        urbanPct: 65,
        ruralPct: 35,
        youthPct: 38,
        agriculturePct: 28,
        workingClassPct: 45,
        topKeyLocalIssues: ['Ganga Ghat Sanitation', 'Handloom Silk Traders', 'Traffic De-congestion']
      }
    ];
    exportConstituenciesToXlsx(templateList, 'Constituencies_Intelligence_Template.xlsx');
  };

  // Bulk Upload XLSX / CSV Parser using service
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsParsing(true);
    setBulkError('');

    try {
      const records = await parseConstituencyFile(file);
      setBulkParsedData(records);
    } catch (err) {
      setBulkError(`Error reading Excel/CSV file: ${err.message}`);
    } finally {
      setIsParsing(false);
    }
  };

  // Parse Raw Text Paste for CSV
  const handleParseRawPaste = () => {
    if (!rawPasteText.trim()) return;

    try {
      const records = parseConstituencyCsvText(rawPasteText);
      setBulkParsedData(records);
      setBulkError('');
    } catch (err) {
      setBulkError(`Failed to parse raw pasted text: ${err.message}`);
    }
  };

  // Confirm Bulk Import
  const handleConfirmBulkImport = () => {
    const validRows = bulkParsedData.filter(r => r.isValid);
    if (validRows.length === 0) return;

    setConstituencies(prev => {
      const existingIds = new Set(prev.map(c => c.id));
      const newItems = validRows.filter(r => !existingIds.has(r.id));
      const updatedExisting = prev.map(c => {
        const match = validRows.find(r => r.id === c.id);
        return match ? { ...c, ...match } : c;
      });
      return [...newItems, ...updatedExisting];
    });

    setAuditLogs(prev => [
      {
        id: Date.now(),
        constituencyId: 'BULK_IMPORT',
        constituencyName: `${validRows.length} Constituencies`,
        action: 'Bulk Upload Executed',
        oldVal: 'XLSX/CSV Import',
        newVal: `Imported ${validRows.length} seats from file`,
        changedBy: 'Super Admin',
        timestamp: new Date().toLocaleString('en-IN')
      },
      ...prev
    ]);

    showToast(`Successfully bulk imported ${validRows.length} constituencies!`);
    setBulkParsedData([]);
    setShowBulkModal(false);
  };

  // Summary Counters
  const totalConstituencies = constituencies.length;
  const assemblySeats = constituencies.filter(c => c.type === 'Assembly').length;
  const lokSabhaSeats = constituencies.filter(c => c.type === 'Lok Sabha').length;
  const totalVotersSum = constituencies.reduce((acc, c) => acc + (c.electoralVoters || c.voterCount || 0), 0);

  return (
    <div className="space-y-6 text-xs font-sans">
      
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">Constituency Management & Intelligence Directory</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-extrabold uppercase">
                  AD-C-001 - AD-C-008
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Manage Assembly & Lok Sabha seats, census demographics, MP/MLA representatives, key local issues, and bulk XLSX intelligence.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => downloadConstituencyTemplate('csv')}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Download Default CSV Template"
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>Default CSV Template</span>
          </button>

          <button
            onClick={() => downloadConstituencyTemplate('xlsx')}
            className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-extrabold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Download Default XLSX Template"
          >
            <FileSpreadsheet className="w-4 h-4 text-purple-600" />
            <span>Default XLSX Template</span>
          </button>

          <button
            onClick={handleDownloadReport}
            className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-extrabold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Download Report (CSV) of filtered PC/AC constituencies"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Download Report (CSV)</span>
            <span className="px-1.5 py-0.2 bg-blue-200 text-blue-900 rounded-full text-[10px]">
              {filteredConstituencies.length}
            </span>
          </button>

          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Export XLSX</span>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => { setBulkParsedData([]); setBulkError(''); setShowBulkModal(true); }}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Bulk CSV / XLSX Ingestion</span>
            </button>
          )}

          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Constituency</span>
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div className={`p-4 rounded-2xl font-bold flex items-center space-x-2 border shadow-xs animate-in fade-in duration-200 ${
          notification.type === 'warning'
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}>
          <CheckCircle2 className={`w-5 h-5 ${notification.type === 'warning' ? 'text-amber-600' : 'text-emerald-600'}`} />
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Total Constituencies</span>
          <div className="text-xl font-black text-slate-900">{totalConstituencies}</div>
          <span className="text-[10px] text-slate-500 font-medium">Master Directory Seats</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-blue-500">Vidhan Sabha (Assembly)</span>
          <div className="text-xl font-black text-slate-900">{assemblySeats}</div>
          <span className="text-[10px] text-slate-500 font-medium">State Assembly Seats</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-purple-600">Lok Sabha (Parliamentary)</span>
          <div className="text-xl font-black text-slate-900">{lokSabhaSeats}</div>
          <span className="text-[10px] text-slate-500 font-medium">Parliamentary Seats</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-emerald-600">Registered Voters</span>
          <div className="text-xl font-black text-slate-900">{totalVotersSum.toLocaleString()}</div>
          <span className="text-[10px] text-slate-500 font-medium">Electoral Roll Count</span>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search constituency, state, MP, MLA, winner..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSelectedType('ALL')}
              className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                selectedType === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setSelectedType('Assembly')}
              className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                selectedType === 'Assembly' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Assembly
            </button>
            <button
              onClick={() => setSelectedType('Lok Sabha')}
              className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                selectedType === 'Lok Sabha' ? 'bg-white text-purple-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lok Sabha
            </button>
          </div>

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-700 outline-hidden"
          >
            <option value="ALL">All States ({allStates.length})</option>
            {allStates.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <button
            onClick={handleDownloadReport}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
            title="Download Report (CSV) of filtered PC/AC constituencies"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report</span>
            <span className="px-1.5 py-0.2 bg-emerald-800 text-emerald-100 rounded-full text-[10px]">
              {filteredConstituencies.length}
            </span>
          </button>
        </div>
      </div>

      {/* Main Constituencies Data Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-extrabold uppercase">
                <th className="p-3.5">ID / Name</th>
                <th className="p-3.5">Type & State</th>
                <th className="p-3.5">MP & MLA Representatives</th>
                <th className="p-3.5">Population & Voters</th>
                <th className="p-3.5">Past Winner (Party)</th>
                <th className="p-3.5">Demographics Breakdown</th>
                <th className="p-3.5">Top Local Issues</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredConstituencies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">
                    No constituencies found matching your search query or state filter.
                  </td>
                </tr>
              ) : (
                filteredConstituencies.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5">
                      <div className="font-extrabold text-slate-900 flex items-center space-x-1.5">
                        <span>{item.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">ID: {item.id}</span>
                    </td>

                    <td className="p-3.5">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        item.type === 'Lok Sabha' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {item.type || 'Assembly'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium block mt-0.5">{item.state}</span>
                    </td>

                    <td className="p-3.5 text-[11px] space-y-0.5">
                      <div className="text-slate-800">
                        <span className="font-bold text-slate-500">MP:</span> {item.constituencyMP || 'N/A'}
                      </div>
                      <div className="text-slate-700">
                        <span className="font-bold text-slate-500">MLA:</span> {item.constituencyMLA || 'N/A'}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-bold text-slate-800 font-mono">
                        {(item.totalPopulation || item.population || 0).toLocaleString()} <span className="text-[10px] text-slate-400 font-sans font-normal">Pop</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {(item.electoralVoters || item.voterCount || 0).toLocaleString()} <span className="text-slate-400 font-sans">Voters</span> ({item.totalBooths || 0} booths)
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{item.pastWinnerName || 'N/A'}</div>
                      <div className="flex items-center space-x-1 mt-0.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 inline-block">
                          {item.pastWinnerParty || 'INC / BJP'}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-bold">
                          +{item.victoryMarginPct || 0}%
                        </span>
                      </div>
                    </td>

                    <td className="p-3.5 text-[10px] text-slate-600 space-y-0.5">
                      <div>Literacy: <strong>{item.literacyRate}%</strong> | Gender: <strong>{item.genderRatio}</strong></div>
                      <div>Urban/Rural: <strong>{item.urbanPct}% / {item.ruralPct}%</strong></div>
                      <div>Youth: <strong>{item.youthDensityPct || item.youthPct}%</strong> | Agri: <strong>{item.agriculturePct}%</strong> | Working: <strong>{item.workingClassPct}%</strong></div>
                    </td>

                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(Array.isArray(item.topKeyLocalIssues)
                          ? item.topKeyLocalIssues
                          : (item.topKeyLocalIssues ? String(item.topKeyLocalIssues).split(',') : [])
                        ).slice(0, 2).map((issue, i) => (
                          <span key={i} className="px-2 py-0.5 bg-purple-50 text-purple-700 font-semibold rounded text-[10px]">
                            {issue.trim()}
                          </span>
                        ))}
                        {Array.isArray(item.topKeyLocalIssues) && item.topKeyLocalIssues.length > 2 && (
                          <span className="text-[10px] text-slate-400 font-bold">+{item.topKeyLocalIssues.length - 2} more</span>
                        )}
                      </div>
                    </td>

                    <td className="p-3.5 text-right space-x-1">
                      <button
                        onClick={() => setShowDetailModal(item)}
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="View Full Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setShowAuditModal(item)}
                        className="p-1.5 text-slate-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                        title="View Audit History"
                      >
                        <History className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit Data"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(item)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Constituency"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* MODAL 1: ADD / EDIT CONSTITUENCY FORM (DETAILED MULTI-SECTION FORM)      */}
      {/* ======================================================================== */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 sticky top-0 bg-white z-10">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-purple-600" />
                <h2 className="text-base font-black text-slate-900">
                  {editingItem ? `Edit Constituency: ${editingItem.name}` : 'Add New Constituency (AD-C-001)'}
                </h2>
              </div>
              <button onClick={() => setShowFormModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Validation Alerts */}
            {validationErrors.length > 0 && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl space-y-1">
                <span className="font-bold block text-xs">Please fix the following validation errors:</span>
                <ul className="list-disc list-inside text-[11px] font-medium">
                  {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              </div>
            )}

            {validationWarnings.length > 0 && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl space-y-1">
                <span className="font-bold flex items-center space-x-1 text-xs">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Census & Data Validation Warnings (AD-C-005 / AD-C-006):</span>
                </span>
                <ul className="list-disc list-inside text-[11px] font-medium">
                  {validationWarnings.map((warn, i) => <li key={i}>{warn}</li>)}
                </ul>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-6 text-xs">
              
              {/* SECTION 1: Basic & Parliamentary Identifiers */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold border-b border-slate-200 pb-2">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  <span>Section 1: Basic & Parliamentary Identifiers</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Constituency Name & Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Varanasi North (AC-388)"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Constituency Type *</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold"
                    >
                      <option value="Assembly">Assembly (Vidhan Sabha)</option>
                      <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">State / UT *</label>
                    <input
                      type="text"
                      required
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="e.g. Uttar Pradesh"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Constituency MP Name (Lok Sabha Segment)</label>
                    <input
                      type="text"
                      value={formData.constituencyMP}
                      onChange={(e) => setFormData({ ...formData, constituencyMP: e.target.value })}
                      placeholder="e.g. Narendra Modi (Varanasi PC)"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Constituency MLA Name (Assembly Segment)</label>
                    <input
                      type="text"
                      value={formData.constituencyMLA}
                      onChange={(e) => setFormData({ ...formData, constituencyMLA: e.target.value })}
                      placeholder="e.g. Ravindra Jaiswal (Varanasi North AC)"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: Census & Electoral Metrics */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold border-b border-slate-200 pb-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  <span>Section 2: Census & Electoral Metrics (AD-C-005)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Total Census Population *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={formData.totalPopulation}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormData({ ...formData, totalPopulation: val });
                      }}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">Must be positive integer (&gt; 0)</span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Total Electoral Voters *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max={formData.totalPopulation}
                      value={formData.electoralVoters}
                      onChange={(e) => setFormData({ ...formData, electoralVoters: Number(e.target.value) })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">Cannot exceed total population</span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Total Polling Booths</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.totalBooths}
                      onChange={(e) => setFormData({ ...formData, totalBooths: Number(e.target.value) })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">~1,000 voters per booth</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Demographic Percentages & Indices */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold border-b border-slate-200 pb-2">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>Section 3: Demographic Percentages & Indices (Input Masks)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Literacy & Gender Ratio */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Literacy Rate % (0 - 100%): <span className="font-mono text-purple-700">{formData.literacyRate}%</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="0.5"
                        value={formData.literacyRate}
                        onChange={(e) => setFormData({ ...formData, literacyRate: Number(e.target.value) })}
                        className="w-full accent-purple-600"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={formData.literacyRate}
                        onChange={(e) => setFormData({ ...formData, literacyRate: Number(e.target.value) })}
                        className="w-20 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Gender Ratio (Females per 1000 Males): <span className="font-mono text-purple-700">{formData.genderRatio}</span>
                    </label>
                    <input
                      type="number"
                      min="800"
                      max="1200"
                      value={formData.genderRatio}
                      onChange={(e) => setFormData({ ...formData, genderRatio: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                  </div>

                  {/* Urban vs Rural Split Input Mask */}
                  <div className="sm:col-span-2 p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-xs font-extrabold text-slate-800">
                      <span>Urban / Rural Distribution Mix (Total 100%)</span>
                      <span className="font-mono text-purple-700">Urban: {formData.urbanPct}% | Rural: {formData.ruralPct}%</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.urbanPct}
                        onChange={(e) => {
                          const u = Number(e.target.value);
                          setFormData({ ...formData, urbanPct: u, ruralPct: 100 - u });
                        }}
                        className="w-full accent-purple-600"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Urban %</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={formData.urbanPct}
                          onChange={(e) => {
                            const u = Math.min(100, Math.max(0, Number(e.target.value)));
                            setFormData({ ...formData, urbanPct: u, ruralPct: 100 - u });
                          }}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Rural %</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={formData.ruralPct}
                          onChange={(e) => {
                            const r = Math.min(100, Math.max(0, Number(e.target.value)));
                            setFormData({ ...formData, ruralPct: r, urbanPct: 100 - r });
                          }}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Youth Density % */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Youth Population % (18-35 Yrs): <span className="font-mono text-purple-700">{formData.youthDensityPct}%</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.youthDensityPct}
                        onChange={(e) => setFormData({ ...formData, youthDensityPct: Number(e.target.value) })}
                        className="w-full accent-purple-600"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.youthDensityPct}
                        onChange={(e) => setFormData({ ...formData, youthDensityPct: Number(e.target.value) })}
                        className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
                      />
                    </div>
                  </div>

                  {/* Agriculture % */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Agriculture Dependent %: <span className="font-mono text-purple-700">{formData.agriculturePct}%</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.agriculturePct}
                        onChange={(e) => setFormData({ ...formData, agriculturePct: Number(e.target.value) })}
                        className="w-full accent-purple-600"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.agriculturePct}
                        onChange={(e) => setFormData({ ...formData, agriculturePct: Number(e.target.value) })}
                        className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
                      />
                    </div>
                  </div>

                  {/* Working Class % */}
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Working Class Population %: <span className="font-mono text-purple-700">{formData.workingClassPct}%</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.workingClassPct}
                        onChange={(e) => setFormData({ ...formData, workingClassPct: Number(e.target.value) })}
                        className="w-full accent-purple-600"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.workingClassPct}
                        onChange={(e) => setFormData({ ...formData, workingClassPct: Number(e.target.value) })}
                        className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-center font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Top Key Local Issues (Multi-Select Tags) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold border-b border-slate-200 pb-2">
                  <Tag className="w-4 h-4 text-purple-600" />
                  <span>Section 4: Top Key Local Issues (Multi-Select Tags)</span>
                </div>

                {/* Selected Tags Display */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-700">Selected Local Issues ({formData.topKeyLocalIssues.length}):</label>
                  <div className="flex flex-wrap gap-2 p-3 bg-white border border-slate-200 rounded-xl min-h-12 items-center">
                    {formData.topKeyLocalIssues.length === 0 ? (
                      <span className="text-slate-400 text-[11px] italic">No local issues selected yet. Select from common tags below or type a custom issue.</span>
                    ) : (
                      formData.topKeyLocalIssues.map((tag, idx) => (
                        <span key={idx} className="px-3 py-1 bg-purple-100 text-purple-900 font-extrabold rounded-lg flex items-center space-x-1 text-xs">
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveIssueTag(tag)}
                            className="p-0.5 hover:bg-purple-200 rounded cursor-pointer text-purple-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Custom Issue Input */}
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={customIssueInput}
                    onChange={(e) => setCustomIssueInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddIssueTag(customIssueInput);
                      }
                    }}
                    placeholder="Type custom local issue & press Enter..."
                    className="flex-1 p-2 bg-white border border-slate-200 rounded-xl font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddIssueTag(customIssueInput)}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>

                {/* Predefined Local Issues Quick Selector */}
                <div>
                  <label className="block font-bold text-slate-500 mb-1.5 text-[11px]">Quick Add Common Local Issues:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PREDEFINED_LOCAL_ISSUES.map((issue) => {
                      const isSelected = formData.topKeyLocalIssues.includes(issue);
                      return (
                        <button
                          key={issue}
                          type="button"
                          onClick={() => isSelected ? handleRemoveIssueTag(issue) : handleAddIssueTag(issue)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-purple-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '} {issue}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SECTION 5: Historical Winner & Victory Margin */}
              <div className="p-4 bg-purple-50/60 border border-purple-100 rounded-2xl space-y-3">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold border-b border-purple-200 pb-2">
                  <Vote className="w-4 h-4 text-purple-600" />
                  <span>Section 5: Historical Election Winner & Victory Margin (AD-C-002)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Past Winner Candidate Name</label>
                    <input
                      type="text"
                      value={formData.pastWinnerName}
                      onChange={(e) => setFormData({ ...formData, pastWinnerName: e.target.value })}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Past Winner Political Party</label>
                    <input
                      type="text"
                      value={formData.pastWinnerParty}
                      onChange={(e) => setFormData({ ...formData, pastWinnerParty: e.target.value })}
                      placeholder="e.g. BJP, INC, SP, AAP"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Victory Margin (Total Votes)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.victoryMarginVotes}
                      onChange={(e) => setFormData({ ...formData, victoryMarginVotes: Number(e.target.value) })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Victory Margin (% Share)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={formData.victoryMarginPct}
                      onChange={(e) => setFormData({ ...formData, victoryMarginPct: Number(e.target.value) })}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Action Submit Buttons */}
              <div className="pt-2 flex justify-end space-x-2 sticky bottom-0 bg-white py-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl shadow-md cursor-pointer"
                >
                  {editingItem ? 'Save Updates' : 'Create Constituency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 2: BULK XLSX UPLOAD MODAL                                           */}
      {/* ======================================================================== */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    SuperAdmin Bulk Upload: Constituencies_Intelligence.xlsx
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Import Lok Sabha & Assembly seat datasets with complete demographic & MP/MLA fields.
                  </p>
                </div>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {bulkError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl text-xs font-bold">
                {bulkError}
              </div>
            )}

            {/* File Upload Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-6 border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-2xl text-center space-y-3">
                <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
                <div>
                  <span className="font-extrabold text-slate-900 block text-xs">Upload .XLSX / .CSV File</span>
                  <span className="text-[10px] text-slate-500">Supports Constituencies_Intelligence.xlsx schema</span>
                </div>
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-slate-500 file:mr-2 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                />
              </div>

              {/* Paste Text Fallback */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 text-xs">Or Paste Raw CSV / Excel Content</label>
                <textarea
                  rows={4}
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  placeholder="ID,Constituency Name,Type,State,Total Population..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-mono"
                />
                <button
                  type="button"
                  onClick={handleParseRawPaste}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-xs cursor-pointer"
                >
                  Parse Text
                </button>
              </div>
            </div>

            {/* Preview Parsed Data */}
            {bulkParsedData.length > 0 && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-900">
                    Preview Parsed Rows ({bulkParsedData.filter(r => r.isValid).length} Valid / {bulkParsedData.length} Total)
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">Ready to import into master database</span>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                        <th className="p-2">Status</th>
                        <th className="p-2">ID</th>
                        <th className="p-2">Constituency</th>
                        <th className="p-2">Type</th>
                        <th className="p-2">State</th>
                        <th className="p-2">Population</th>
                        <th className="p-2">Winner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {bulkParsedData.map((row, idx) => (
                        <tr key={idx} className={row.isValid ? 'bg-white' : 'bg-rose-50'}>
                          <td className="p-2 font-bold">
                            {row.isValid ? (
                              <span className="text-emerald-600 flex items-center space-x-1"><CheckCircle2 className="w-3.5 h-3.5" /><span>Valid</span></span>
                            ) : (
                              <span className="text-rose-600 font-bold">Invalid</span>
                            )}
                          </td>
                          <td className="p-2 font-mono">{row.id}</td>
                          <td className="p-2 font-bold">{row.name}</td>
                          <td className="p-2">{row.type}</td>
                          <td className="p-2">{row.state}</td>
                          <td className="p-2 font-mono">{(row.population || row.totalPopulation || 0).toLocaleString()}</td>
                          <td className="p-2">{row.pastWinnerName || 'N/A'} ({row.pastWinnerParty})</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2 flex justify-end space-x-2">
                  <button
                    onClick={() => setBulkParsedData([])}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                  >
                    Clear Preview
                  </button>
                  <button
                    onClick={handleConfirmBulkImport}
                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-md cursor-pointer"
                  >
                    Confirm & Import {bulkParsedData.filter(r => r.isValid).length} Seats
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 3: HISTORICAL AUDIT LOG MODAL (AD-C-003)                            */}
      {/* ======================================================================== */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <History className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-black text-slate-900">
                  Audit Logs: {showAuditModal.name}
                </h3>
              </div>
              <button onClick={() => setShowAuditModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {auditLogs.filter(l => l.constituencyId === showAuditModal.id || l.constituencyName === showAuditModal.name).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No previous field edit records for this constituency.</p>
              ) : (
                auditLogs.filter(l => l.constituencyId === showAuditModal.id || l.constituencyName === showAuditModal.name).map(log => (
                  <div key={log.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{log.action}</span>
                      <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">Old: <span className="font-mono text-slate-500">{log.oldVal}</span></p>
                    <p className="text-slate-800 text-[11px]">New: <span className="font-mono font-bold text-slate-900">{log.newVal}</span></p>
                    <span className="text-[10px] text-purple-600 font-semibold block pt-0.5">Changed by: {log.changedBy}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 4: FULL CONSTITUENCY DETAIL VIEW                                   */}
      {/* ======================================================================== */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-extrabold text-[10px]">
                  {showDetailModal.type} Seat
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">{showDetailModal.name}</h3>
                <p className="text-xs text-slate-500 font-medium">{showDetailModal.state}</p>
              </div>
              <button onClick={() => setShowDetailModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Representative Details */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold block">Lok Sabha MP</span>
                <span className="font-extrabold text-slate-900">{showDetailModal.constituencyMP || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold block">Vidhan Sabha MLA</span>
                <span className="font-extrabold text-slate-900">{showDetailModal.constituencyMLA || 'N/A'}</span>
              </div>
            </div>

            {/* Demographic Numbers */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Total Population</span>
                <span className="font-black text-slate-900 font-mono text-sm">{(showDetailModal.totalPopulation || showDetailModal.population)?.toLocaleString()}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Electoral Voters</span>
                <span className="font-black text-slate-900 font-mono text-sm">{(showDetailModal.electoralVoters || showDetailModal.voterCount)?.toLocaleString()}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Polling Booths</span>
                <span className="font-black text-slate-900 font-mono text-sm">{showDetailModal.totalBooths}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Literacy Rate</span>
                <span className="font-black text-slate-900 font-mono">{showDetailModal.literacyRate}%</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Gender Ratio</span>
                <span className="font-black text-slate-900 font-mono">{showDetailModal.genderRatio}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold block">Urban / Rural Split</span>
                <span className="font-black text-slate-900 font-mono">{showDetailModal.urbanPct}% / {showDetailModal.ruralPct}%</span>
              </div>
            </div>

            {/* Demographics Percentages Bar */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
              <span className="text-[10px] text-slate-400 font-bold block">Demographic Sector Breakdown</span>
              <div className="flex justify-between font-extrabold text-slate-800 text-[11px]">
                <span>Youth: <strong className="text-purple-700">{showDetailModal.youthDensityPct || showDetailModal.youthPct}%</strong></span>
                <span>Agriculture: <strong className="text-purple-700">{showDetailModal.agriculturePct}%</strong></span>
                <span>Working Class: <strong className="text-purple-700">{showDetailModal.workingClassPct}%</strong></span>
              </div>
            </div>

            {/* Past Election Winner Summary */}
            <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
              <span className="font-extrabold text-purple-900 block text-xs">Past Election Winner Details</span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Candidate: <strong>{showDetailModal.pastWinnerName || 'N/A'}</strong></div>
                <div>Party: <strong>{showDetailModal.pastWinnerParty || 'N/A'}</strong></div>
                <div>Victory Margin: <strong>{showDetailModal.victoryMarginVotes?.toLocaleString()} votes</strong></div>
                <div>Margin %: <strong>+{showDetailModal.victoryMarginPct}%</strong></div>
              </div>
            </div>

            {/* Key Local Issues */}
            <div className="space-y-1">
              <span className="font-bold text-slate-800 text-xs">Top Key Local Issues:</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(Array.isArray(showDetailModal.topKeyLocalIssues)
                  ? showDetailModal.topKeyLocalIssues
                  : (showDetailModal.topKeyLocalIssues ? String(showDetailModal.topKeyLocalIssues).split(',') : ['Local Sanitation', 'Road Paving'])
                ).map((issue, idx) => (
                  <span key={idx} className="px-2.5 py-1 bg-purple-100 text-purple-900 font-extrabold rounded-lg text-[11px]">
                    • {String(issue).trim()}
                  </span>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default ConstituencyManagement;
