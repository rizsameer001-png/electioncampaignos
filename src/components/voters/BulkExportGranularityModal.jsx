import React, { useState, useEffect } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  MapPin,
  Vote,
  Compass,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ChevronRight,
  HardDrive,
  Users,
  Filter,
  CheckSquare,
  Sparkles
} from 'lucide-react';
import {
  canUserExportVoters,
  fetchVotersByGranularity,
  startBackgroundExportJob,
  getRecentExportJobs,
  fetchVoterHierarchySummary
} from '../../services/voterService';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function BulkExportGranularityModal({
  isOpen,
  onClose,
  initialGranularity = 'PC',
  initialPc = 'Varanasi Lok Sabha (PC-77)',
  initialAc = '',
  initialBooth = '',
  currentFilters = {},
  totalRecordsCount = 0,
  onExportStarted = () => {}
}) {
  const { showSuccess, showError, showWarning, showInfo, startProgressToast, updateProgressToast, completeProgressToast } = useToast();
  const { role, currentUser } = useAuth();

  const userRole = role || currentUser?.role || 'super_admin';
  const authStatus = canUserExportVoters(userRole);

  // Export Configuration
  const [granularity, setGranularity] = useState(initialGranularity); // 'PC' | 'AC' | 'BOOTH' | 'CUSTOM'
  const [format, setFormat] = useState('xlsx'); // 'xlsx' | 'csv'
  const [processInBackground, setProcessInBackground] = useState(true);
  const [customTitle, setCustomTitle] = useState('');

  // Geographic Drill-down selections
  const [selectedPc, setSelectedPc] = useState(initialPc || 'Varanasi Lok Sabha (PC-77)');
  const [selectedAc, setSelectedAc] = useState(initialAc || '');
  const [selectedWard, setSelectedWard] = useState('All');
  const [selectedBooth, setSelectedBooth] = useState(initialBooth || 'All');
  const [selectedStatusTag, setSelectedStatusTag] = useState('All');

  // Hierarchy Metadata for Dynamic Dropdowns
  const [hierarchy, setHierarchy] = useState(null);
  const [loadingHierarchy, setLoadingHierarchy] = useState(false);

  // Active Export Progress State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState('');
  const [recentJobs, setRecentJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('configure'); // 'configure' | 'recent_jobs'

  // Load Hierarchy & Recent Jobs
  useEffect(() => {
    if (isOpen) {
      loadHierarchyData();
      setRecentJobs(getRecentExportJobs());
    }
  }, [isOpen, selectedPc]);

  const loadHierarchyData = async () => {
    setLoadingHierarchy(true);
    try {
      const data = await fetchVoterHierarchySummary(selectedPc.includes('Varanasi') ? 'Varanasi' : '');
      setHierarchy(data);
      if (data && data.assemblies && data.assemblies.length > 0) {
        if (!selectedAc || selectedAc === 'All') {
          setSelectedAc(data.assemblies[0].name);
        }
      }
    } catch (e) {
      console.warn('Hierarchy load warning in export modal:', e);
    } finally {
      setLoadingHierarchy(false);
    }
  };

  // Available ACs from hierarchy
  const assemblyOptions = hierarchy?.assemblies || [
    { name: 'Varanasi Cantt (AC-388)', voterCount: 452 },
    { name: 'Varanasi South (AC-389)', voterCount: 385 },
    { name: 'Varanasi North (AC-390)', voterCount: 260 }
  ];

  // Available Wards & Booths for selected AC
  const activeAcObj = assemblyOptions.find(a => a.name === selectedAc) || assemblyOptions[0];
  const wardOptions = activeAcObj?.wards || [];
  const boothOptions = activeAcObj?.booths || [];

  // Estimated Count preview
  const estimatedCount = () => {
    if (granularity === 'PC') {
      return hierarchy?.totalVoters || totalRecordsCount || 1058;
    }
    if (granularity === 'AC') {
      return activeAcObj?.voterCount || Math.round((hierarchy?.totalVoters || 1000) / 3);
    }
    if (granularity === 'BOOTH') {
      if (selectedBooth && selectedBooth !== 'All') {
        const bObj = boothOptions.find(b => b.id === selectedBooth || b.name === selectedBooth || String(b.number) === selectedBooth);
        return bObj?.voterCount || 110;
      }
      return 110;
    }
    return totalRecordsCount || 45;
  };

  // Handle Export Execution
  const handleExecuteExport = async () => {
    if (!authStatus.allowed) {
      showError('Access Denied', authStatus.reason);
      return;
    }

    setIsExporting(true);
    setExportProgress(10);
    setExportStage('Initializing export job...');

    let toastId = null;
    if (processInBackground) {
      toastId = startProgressToast({
        title: `Exporting Voter Roll (${format.toUpperCase()})`,
        stage: `Preparing ${granularity} granularity package...`,
        initialProgress: 15
      });
      onExportStarted({
        granularity,
        format,
        scope: granularity === 'PC' ? selectedPc : granularity === 'AC' ? selectedAc : selectedBooth,
        timestamp: new Date().toISOString()
      });
    }

    try {
      await startBackgroundExportJob({
        format,
        granularity,
        pc: selectedPc,
        ac: selectedAc,
        booth: selectedBooth !== 'All' ? selectedBooth : '',
        ward: selectedWard !== 'All' ? selectedWard : '',
        statusTag: selectedStatusTag !== 'All' ? selectedStatusTag : '',
        customTitle: customTitle.trim(),
        userRole,
        onProgress: (prog) => {
          setExportProgress(prog.percent);
          setExportStage(prog.stage);
          if (toastId) {
            updateProgressToast(toastId, {
              progress: prog.percent,
              stage: prog.stage
            });
          }
        },
        onComplete: (job, records) => {
          setIsExporting(false);
          setRecentJobs(getRecentExportJobs());
          if (toastId) {
            completeProgressToast(toastId, {
              title: '📥 Background Export Ready',
              message: `${job.fileName} (${records.length.toLocaleString()} voter records) generated and downloaded.`,
              type: 'success'
            });
          }
          showSuccess(
            'Export Generated Successfully',
            `Saved ${job.fileName} with ${records.length.toLocaleString()} constituent records for offline use.`
          );
        },
        onError: (err) => {
          setIsExporting(false);
          if (toastId) {
            completeProgressToast(toastId, {
              title: 'Export Failed',
              message: err.message,
              type: 'error'
            });
          }
          showError('Export Operation Failed', err.message);
        }
      });
    } catch (err) {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-2 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-1 sm:my-3">
        {/* Header - Electoral Data Export Hub & Super Admin Auth */}
        <div className="px-5 py-3.5 sm:px-6 sm:py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-indigo-950/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 sm:p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-black text-indigo-300 uppercase tracking-widest">
                  Electoral Data Export Hub
                </span>
                {authStatus.allowed ? (
                  <span className="px-2 py-0.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 rounded-full text-[10px] font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Authorized ({userRole})
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-rose-500/20 border border-rose-400/40 text-rose-300 rounded-full text-[10px] font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    Restricted Role
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span>Bulk Voter Roll Exporter</span>
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
              <button
                onClick={() => setActiveTab('configure')}
                className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                  activeTab === 'configure'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Exporter Form
              </button>
              <button
                onClick={() => setActiveTab('recent_jobs')}
                className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  activeTab === 'recent_jobs'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Job History</span>
                {recentJobs.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-slate-700 text-indigo-200 rounded-full text-[9px] font-mono">
                    {recentJobs.length}
                  </span>
                )}
              </button>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Access Control Notice for Restricted Users */}
        {!authStatus.allowed && (
          <div className="bg-rose-50 border-b border-rose-200 p-3.5 flex items-start space-x-3 text-rose-800">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900">
                Bulk Export Access Restricted
              </h4>
              <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
                Bulk voter roll downloads containing constituent PII and phone records are restricted to <strong>Superadmins</strong>, <strong>Campaign Managers</strong>, and <strong>Candidates</strong> under Election Commission Data Protection Guidelines.
              </p>
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'recent_jobs' ? (
            /* Job History Tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>Recent Background Export Packages</span>
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  {recentJobs.length} packages logged locally
                </span>
              </div>

              {recentJobs.length === 0 ? (
                <div className="text-center py-12 text-slate-400 space-y-2">
                  <HardDrive className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-medium">No export packages generated in this session yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {recentJobs.map((job) => (
                    <div key={job.id} className="p-3.5 bg-slate-50/50 hover:bg-slate-50 transition-colors flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${
                          job.format === 'xlsx' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {job.format === 'xlsx' ? (
                            <FileSpreadsheet className="w-4 h-4" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 font-mono">{job.fileName}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            <span className="font-semibold px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded-md">
                              {job.granularity} Roll
                            </span>
                            <span>•</span>
                            <span>{job.recordCount?.toLocaleString()} records</span>
                            <span>•</span>
                            <span>{new Date(job.completedAt || job.timestamp).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Completed
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Configure Export Tab - Form on Top with Direct Controls */
            <>
              {/* PRIMARY HERO FORM: Bulk Voter Roll Exporter Form (On Top of Page) */}
              <div className="bg-gradient-to-b from-slate-50/80 to-white rounded-2xl border-2 border-indigo-200 shadow-sm p-4 sm:p-5 space-y-4">
                {/* Form Header with Direct Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>Bulk Voter Roll Exporter Form</span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded-full">
                          Live Active
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Configure geographic granularity and export parameters directly
                      </p>
                    </div>
                  </div>

                  {/* Form-level Quick Controls */}
                  <div className="flex items-center gap-2">
                    <div className="px-2.5 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-900 text-xs font-bold flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-600" />
                      <span>~{estimatedCount().toLocaleString()}</span>
                      <span className="text-[10px] text-indigo-600 font-normal">voters in scope</span>
                    </div>
                  </div>
                </div>

                {/* Granularity Selector Buttons on the Form */}
                <div>
                  <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider block mb-1.5">
                    1. Select Granularity Level
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {/* PC Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setGranularity('PC');
                        setSelectedBooth('All');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        granularity === 'PC'
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs font-bold'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Compass className="w-4 h-4" />
                        {granularity === 'PC' && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-200" />}
                      </div>
                      <div className="mt-1.5">
                        <p className="text-xs font-bold leading-tight">Entire PC Roll</p>
                        <p className={`text-[10px] mt-0.5 ${granularity === 'PC' ? 'text-indigo-100' : 'text-slate-500'}`}>
                          ~{hierarchy?.totalVoters || 1058} Electors
                        </p>
                      </div>
                    </button>

                    {/* AC Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setGranularity('AC');
                        setSelectedBooth('All');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        granularity === 'AC'
                          ? 'border-blue-600 bg-blue-600 text-white shadow-xs font-bold'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Layers className="w-4 h-4" />
                        {granularity === 'AC' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-200" />}
                      </div>
                      <div className="mt-1.5">
                        <p className="text-xs font-bold leading-tight">Assembly (AC)</p>
                        <p className={`text-[10px] mt-0.5 ${granularity === 'AC' ? 'text-blue-100' : 'text-slate-500'}`}>
                          ~{activeAcObj?.voterCount || 452} Electors
                        </p>
                      </div>
                    </button>

                    {/* Booth Button */}
                    <button
                      type="button"
                      onClick={() => setGranularity('BOOTH')}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        granularity === 'BOOTH'
                          ? 'border-purple-600 bg-purple-600 text-white shadow-xs font-bold'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <MapPin className="w-4 h-4" />
                        {granularity === 'BOOTH' && <CheckCircle2 className="w-3.5 h-3.5 text-purple-200" />}
                      </div>
                      <div className="mt-1.5">
                        <p className="text-xs font-bold leading-tight">Polling Booth</p>
                        <p className={`text-[10px] mt-0.5 ${granularity === 'BOOTH' ? 'text-purple-100' : 'text-slate-500'}`}>
                          Micro-Station Roll
                        </p>
                      </div>
                    </button>

                    {/* Custom Filter Button */}
                    <button
                      type="button"
                      onClick={() => setGranularity('CUSTOM')}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        granularity === 'CUSTOM'
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs font-bold'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Filter className="w-4 h-4" />
                        {granularity === 'CUSTOM' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />}
                      </div>
                      <div className="mt-1.5">
                        <p className="text-xs font-bold leading-tight">Targeted Filter</p>
                        <p className={`text-[10px] mt-0.5 ${granularity === 'CUSTOM' ? 'text-emerald-100' : 'text-slate-500'}`}>
                          By Ward & Status
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Form Fields: PC, AC, Polling Booth, Ward & Demographics */}
                <div className="space-y-3 pt-1">
                  <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider block">
                    2. Geographic Hierarchy & Target Parameters
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {/* PC Dropdown */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Parliamentary Constituency (PC)
                      </label>
                      <select
                        value={selectedPc}
                        onChange={(e) => setSelectedPc(e.target.value)}
                        className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                      >
                        <option value="Varanasi Lok Sabha (PC-77)">Varanasi Lok Sabha (PC-77)</option>
                        <option value="Lucknow Lok Sabha (PC-35)">Lucknow Lok Sabha (PC-35)</option>
                        <option value="Gorakhpur Lok Sabha (PC-64)">Gorakhpur Lok Sabha (PC-64)</option>
                        <option value="New Delhi (PC-04)">New Delhi (PC-04)</option>
                      </select>
                    </div>

                    {/* AC Dropdown */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1 flex items-center justify-between">
                        <span>Assembly Constituency (AC)</span>
                        {granularity === 'PC' && <span className="text-[10px] text-slate-400 font-normal">All ACs in PC</span>}
                      </label>
                      <select
                        value={selectedAc}
                        onChange={(e) => {
                          setSelectedAc(e.target.value);
                          setSelectedBooth('All');
                        }}
                        className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                      >
                        {assemblyOptions.map((ac) => (
                          <option key={ac.name} value={ac.name}>
                            {ac.name} ({ac.voterCount} Electors)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Booth Dropdown */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1 flex items-center justify-between">
                        <span>Polling Station / Booth</span>
                        {granularity !== 'BOOTH' && selectedBooth === 'All' && (
                          <span className="text-[10px] text-slate-400 font-normal">All Booths</span>
                        )}
                      </label>
                      <select
                        value={selectedBooth}
                        onChange={(e) => setSelectedBooth(e.target.value)}
                        className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Polling Booths in {selectedAc || 'Assembly'}</option>
                        {boothOptions.map((b) => {
                          const val = b.id || b.name;
                          const label = b.id && b.name && b.id !== b.name ? `${b.id} - ${b.name}` : (b.name || b.id);
                          return (
                            <option key={b.id || b.name} value={val}>
                              {label}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Secondary Form Row: Ward, Demographics, Format */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {/* Ward Selector */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Ward / Sector Filter
                      </label>
                      <select
                        value={selectedWard}
                        onChange={(e) => setSelectedWard(e.target.value)}
                        className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Wards / Sectors</option>
                        {wardOptions.map((w) => (
                          <option key={w.name || w} value={w.name || w}>
                            {w.name || w}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Support & Demographic Tag */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Demographic / Support Tag
                      </label>
                      <select
                        value={selectedStatusTag}
                        onChange={(e) => setSelectedStatusTag(e.target.value)}
                        className="w-full text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Voter Demographics</option>
                        <option value="Supporter">Supporters Only</option>
                        <option value="Undecided">Undecided Swing Only</option>
                        <option value="Opposition">Opposition Leanings</option>
                        <option value="First-Time Voter">First-Time Youth (18-24)</option>
                        <option value="Influencer">Community Influencers</option>
                      </select>
                    </div>

                    {/* Format Toggle on Form */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Export File Format
                      </label>
                      <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setFormat('xlsx')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all ${
                            format === 'xlsx'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Excel (.xlsx)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormat('csv')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all ${
                            format === 'csv'
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>CSV (.csv)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Form Action Bar directly on the Bulk Voter Roll Exporter Form */}
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={processInBackground}
                        onChange={(e) => setProcessInBackground(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                    <div className="text-[11px] text-slate-600">
                      <span className="font-bold text-slate-800">Background Processing</span>
                      <span className="text-slate-400 ml-1">(Non-blocking streaming download)</span>
                    </div>
                  </div>

                  {/* Primary Direct Form Export Button */}
                  <button
                    type="button"
                    onClick={handleExecuteExport}
                    disabled={isExporting || !authStatus.allowed}
                    className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all cursor-pointer disabled:opacity-50 hover:shadow-indigo-500/25"
                  >
                    {isExporting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Generating Export Package...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>
                          Download {granularity} Roll (.{format.toUpperCase()})
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Live Progress Bar if Exporting */}
                {isExporting && (
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                        <span>{exportStage || 'Processing bulk electorate export...'}</span>
                      </span>
                      <span className="font-mono text-indigo-700">{exportProgress}%</span>
                    </div>
                    <div className="w-full bg-indigo-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${exportProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Presets Section (Below the Form) */}
              <div>
                <label className="text-xs font-black text-slate-700 uppercase tracking-wider block mb-2">
                  ⚡ 1-Click Roll Presets
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Preset 1: Full PC */}
                  <div
                    onClick={() => {
                      setGranularity('PC');
                      setSelectedBooth('All');
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      granularity === 'PC'
                        ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 font-bold shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Compass className="w-4 h-4 text-indigo-600" />
                      <div>
                        <p className="text-xs font-bold">Varanasi Lok Sabha (PC-77)</p>
                        <p className="text-[10px] text-slate-500">All ~1,058 constituent electors</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>

                  {/* Preset 2: Varanasi Cantt */}
                  <div
                    onClick={() => {
                      setGranularity('AC');
                      setSelectedAc('Varanasi Cantt (AC-388)');
                      setSelectedBooth('All');
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      granularity === 'AC' && selectedAc.includes('388')
                        ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 font-bold shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <div>
                        <p className="text-xs font-bold">Varanasi Cantt (AC-388)</p>
                        <p className="text-[10px] text-slate-500">Segment of ~452 electors</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>

                  {/* Preset 3: Varanasi North */}
                  <div
                    onClick={() => {
                      setGranularity('AC');
                      setSelectedAc('Varanasi North (AC-390)');
                      setSelectedBooth('All');
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      granularity === 'AC' && selectedAc.includes('390')
                        ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 font-bold shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Layers className="w-4 h-4 text-purple-600" />
                      <div>
                        <p className="text-xs font-bold">Varanasi North (AC-390)</p>
                        <p className="text-[10px] text-slate-500">Segment of ~260 electors</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Data Compliance & Package Spec Info */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-slate-600 text-xs">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-[11px]">
                    Includes verified EPIC numbers, voter age, gender, booth designations, and canvassing status.
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase px-2 py-0.5 bg-white border border-slate-200 rounded-md">
                  ECI Standard
                </span>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 sm:px-6 sm:py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Total Scope: </span>
            <span className="font-mono font-black text-indigo-700">~{estimatedCount().toLocaleString()} voters</span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleExecuteExport}
              disabled={isExporting || !authStatus.allowed}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-indigo-500/25"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>
                    Export {granularity} Roll (.{format.toUpperCase()})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
