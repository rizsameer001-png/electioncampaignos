import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
  ArrowRight,
  ArrowLeft,
  Download,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Database,
  Loader2,
  Check,
  FileWarning,
  MapPin,
  Layers
} from 'lucide-react';
import {
  parseVoterSpreadsheetFile,
  bulkImportVotersToApi,
  dryRunVotersApi,
  getVoterImportTemplateCsv,
  getVoterImportTemplateExcel,
  createVoterBackupRecord,
  fetchAllVotersForExport
} from '../../services/voterService';
import {
  CANONICAL_VOTER_FIELDS,
  buildAutoColumnMap
} from '../../utils/canonicalVoterSchema';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function VoterBulkUploadModal({
  isOpen,
  onClose,
  currentConstituency = 'Varanasi',
  onImportSuccess
}) {
  const { role, isCandidateRestricted } = useAuth();
  const isRestrictedRole = role === 'candidate' || role === 'campaign_manager' || role === 'volunteer' || isCandidateRestricted || (role !== 'super_admin' && role !== 'admin');

  const {
    showImportSuccess,
    showError,
    startProgressToast,
    updateProgressToast,
    completeProgressToast
  } = useToast();

  const [step, setStep] = useState(1); // 1: Upload, 2: Column Map, 3: Dry-Run Report, 4: Complete
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('excel');
  const [parsedRows, setParsedRows] = useState([]);
  const [fileHeaders, setFileHeaders] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [autoTakeBackup, setAutoTakeBackup] = useState(true);

  // Dry-run state
  const [dryRunning, setDryRunning] = useState(false);
  const [dryRunResult, setDryRunResult] = useState(null);
  const [issueFilter, setIssueFilter] = useState('all'); // 'all' | 'errors' | 'warnings'

  // Commit state
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importStage, setImportStage] = useState('');
  const [importResult, setImportResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  if (isRestrictedRole) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="relative w-full max-w-lg bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-800 p-6 text-center space-y-4">
          <div className="w-14 h-14 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-500/20 text-rose-300 rounded-full text-xs font-black uppercase tracking-wider border border-rose-500/30">
              <span>Super Admin Restricted</span>
            </span>
            <h2 className="text-lg font-black text-white">Bulk Voter Upload Prohibited</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Adding voters in bulk via Excel/CSV spreadsheets or modifying electoral data is strictly prohibited for Candidate, Campaign Manager, and Volunteer roles. Bulk ingestion is restricted exclusively to Super Admin.
            </p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700 text-xs text-slate-400 text-left font-mono space-y-1">
            <div className="flex justify-between"><span>User Role:</span><strong className="text-amber-400 capitalize">{role || 'Candidate'}</strong></div>
            <div className="flex justify-between"><span>Bulk Ingestion:</span><strong className="text-rose-400">Strictly Prohibited</strong></div>
          </div>
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // Handle uploaded spreadsheet file
  const handleFileChange = async (file) => {
    if (!file) return;
    setErrorMsg('');
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setErrorMsg('Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file.');
      return;
    }

    setSelectedFile(file);
    setFileType(ext === 'csv' ? 'csv' : 'excel');

    try {
      const rows = await parseVoterSpreadsheetFile(file);
      if (!rows || rows.length === 0) {
        setErrorMsg('The selected spreadsheet contains no data rows.');
        return;
      }

      setParsedRows(rows);
      const headers = Object.keys(rows[0]);
      setFileHeaders(headers);

      // Automatic matching against canonical fields registry
      const autoMap = buildAutoColumnMap(headers);
      setColumnMap(autoMap);
      setStep(2);
    } catch (err) {
      console.error('File parsing error:', err);
      setErrorMsg(`Failed to parse file: ${err.message}`);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Run Mandatory Pre-Commit Dry-Run Validation
  const handleRunDryRun = async () => {
    setDryRunning(true);
    setErrorMsg('');
    try {
      const result = await dryRunVotersApi(parsedRows, columnMap);
      if (result && result.success) {
        setDryRunResult(result);
        setStep(3);
      } else {
        setErrorMsg(result?.error || 'Dry-run validation failed. Please check spreadsheet headers and data.');
      }
    } catch (err) {
      console.error('Dry-run request error:', err);
      setErrorMsg(`Dry-run validation error: ${err.message}`);
    } finally {
      setDryRunning(false);
    }
  };

  // Execute Safe Commit after Dry-Run Approval
  const handleExecuteCommit = async () => {
    if (!dryRunResult || !dryRunResult.canCommit) {
      setErrorMsg('Commit is blocked because blocking errors remain in the uploaded dataset.');
      return;
    }

    setImporting(true);
    setErrorMsg('');
    setImportProgress(10);
    setImportStage('Revalidating dataset on server...');

    const toastId = startProgressToast({
      title: `Committing "${selectedFile?.name || 'Spreadsheet'}"`,
      stage: 'Revalidating rows and checking locks...',
      initialProgress: 15
    });

    let autoBackupFileName = null;

    try {
      // 1. Safety backup if enabled
      if (autoTakeBackup) {
        setImportProgress(25);
        setImportStage('Capturing pre-import date-stamped backup snapshot...');
        updateProgressToast(toastId, {
          progress: 30,
          stage: 'Capturing pre-import safety backup...',
          detail: 'Archiving existing electors before synchronizing new dataset'
        });

        try {
          const currentVoters = await fetchAllVotersForExport();
          if (currentVoters && currentVoters.length > 0) {
            const todayStr = new Date().toISOString().slice(0, 10);
            autoBackupFileName = `Pre_Import_AutoBackup_${todayStr}_${Date.now().toString().slice(-4)}.xlsx`;
            await createVoterBackupRecord({
              fileName: autoBackupFileName,
              format: 'xlsx',
              totalRecords: currentVoters.length,
              constituencyScope: currentConstituency || 'All',
              backupDate: todayStr,
              createdBy: 'SuperAdmin (Auto-Import Pre-Backup)',
              meta: {
                timestamp: new Date().toISOString(),
                trigger: `Bulk import of ${parsedRows.length} records from ${selectedFile?.name}`
              }
            });
          }
        } catch (bkErr) {
          console.warn('Pre-import backup notice:', bkErr);
        }
      }

      // 2. Perform transactional bulk commit into PostgreSQL
      setImportProgress(60);
      setImportStage(`Committing ${dryRunResult.validatedVoters?.length || parsedRows.length} electors to PostgreSQL...`);
      updateProgressToast(toastId, {
        progress: 70,
        stage: `Synchronizing electors to Neon PostgreSQL...`,
        detail: 'Executing ACID transaction with upsert concurrency protection'
      });

      const startTime = Date.now();
      const votersPayload = dryRunResult.validatedVoters && dryRunResult.validatedVoters.length > 0
        ? dryRunResult.validatedVoters
        : parsedRows;

      const result = await bulkImportVotersToApi(votersPayload, columnMap, currentConstituency);
      const durationMs = Date.now() - startTime;

      if (!result.success) {
        throw new Error(result.error || 'Server bulk commit rejected');
      }

      setImportProgress(95);
      setImportStage('Finalizing database transaction & cache update...');
      updateProgressToast(toastId, {
        progress: 95,
        stage: 'Finalizing database transaction...'
      });

      const finalResult = {
        total: result.totalProcessed || parsedRows.length,
        saved: result.savedCount || result.insertedCount || 0,
        inserted: result.insertedCount || 0,
        updated: result.updatedCount || 0,
        fileName: selectedFile?.name,
        autoBackupName: autoBackupFileName,
        message: result.message
      };

      setImportResult(finalResult);
      setImportProgress(100);
      setImportStage('Commit Completed');
      setStep(4);

      completeProgressToast(toastId, {
        title: 'Bulk Voter Import Committed',
        message: `Successfully synchronized ${finalResult.saved} new and ${finalResult.updated} updated electors.`,
        type: 'import-success',
        meta: {
          fileName: selectedFile?.name,
          fileType: fileType === 'csv' ? 'CSV' : 'Excel',
          total: finalResult.total,
          saved: finalResult.saved,
          updated: finalResult.updated,
          autoBackupName: autoBackupFileName,
          durationMs
        }
      });

      showImportSuccess({
        fileName: selectedFile?.name || 'electorate.xlsx',
        fileType: fileType === 'csv' ? 'CSV' : 'Excel',
        total: finalResult.total,
        saved: finalResult.saved,
        updated: finalResult.updated,
        autoBackupName: autoBackupFileName,
        durationMs,
        onViewRecords: () => {
          onClose();
        }
      });

      window.dispatchEvent(new CustomEvent('voters_updated', { detail: result }));

      if (onImportSuccess) {
        onImportSuccess(result);
      }
    } catch (err) {
      console.error('Commit execution failure:', err);
      setErrorMsg(`Commit failed: ${err.message}`);
      completeProgressToast(toastId, {
        title: 'Import Failed',
        message: err.message || 'Could not complete database commit',
        type: 'error'
      });
      showError('Spreadsheet Import Failed', err.message || 'Error occurred during database bulk write');
    } finally {
      setImporting(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedFile(null);
    setParsedRows([]);
    setFileHeaders([]);
    setColumnMap({});
    setDryRunResult(null);
    setImportResult(null);
    setErrorMsg('');
  };

  // Filter issues in dry run table
  const filteredIssues = (dryRunResult?.rowIssues || []).filter(issue => {
    if (issueFilter === 'errors') return issue.hasBlockingError;
    if (issueFilter === 'warnings') return issue.warnings && issue.warnings.length > 0;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Universal Electoral Data Hub — Bulk Voter Ingestion
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                  Canonical Schema & Mandatory Dry-Run
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Authoritative electoral validation: India → State → District → PC → AC → Ward → Booth → Voter Roll
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="bg-slate-100 px-6 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-1.5 ${step >= 1 ? 'text-indigo-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'}`}>1</span>
              <span>Upload File</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center space-x-1.5 ${step >= 2 ? 'text-indigo-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'}`}>2</span>
              <span>Column Mapping</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center space-x-1.5 ${step >= 3 ? (dryRunResult?.canCommit ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold') : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? (dryRunResult?.canCommit ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white') : 'bg-slate-300 text-slate-600'}`}>3</span>
              <span>Mandatory Dry Run</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center space-x-1.5 ${step >= 4 ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 4 ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'}`}>4</span>
              <span>Commit Status</span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-5">
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Upload File & Template Downloads */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Drag & Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                  isDragOver
                    ? 'border-indigo-500 bg-indigo-50/70 scale-[0.99]'
                    : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50/80'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                />
                <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3 shadow-inner">
                  <FileSpreadsheet className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Click to select or drag & drop your Excel or CSV file
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
                  Authoritative schema enforces the 3 required fields: <strong>house_no</strong>, <strong>father / husband / guardian_name</strong>, and <strong>relationship</strong>, alongside EPIC, Name, and full Electoral Hierarchy.
                </p>
                <div className="mt-4 inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Browse Spreadsheet from Computer</span>
                </div>
              </div>

              {/* Sample Templates Download Box */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center space-x-2">
                    <Download className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Authoritative ECI-Compliant Templates
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500">Includes house_no, relative_name, relationship, and geography</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      getVoterImportTemplateExcel();
                    }}
                    className="p-3 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-xl text-left transition-all flex items-center space-x-3 cursor-pointer group"
                  >
                    <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg group-hover:scale-105 transition-transform">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block group-hover:text-emerald-900">
                        Excel Template (.xlsx)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Official format with canonical headers & real sample data
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const templateCsv = getVoterImportTemplateCsv();
                      const blob = new Blob([templateCsv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'Voter_Import_Template.csv';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="p-3 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition-all flex items-center space-x-3 cursor-pointer group"
                  >
                    <div className="p-2.5 bg-blue-100 text-blue-700 rounded-lg group-hover:scale-105 transition-transform">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block group-hover:text-blue-900">
                        CSV Template (.csv)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        UTF-8 standard comma-separated format
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Column Mapping & Verification */}
          {step === 2 && (
            <div className="space-y-5">
              {/* File Info Bar */}
              <div className="bg-indigo-50 border border-indigo-200 p-3.5 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  <span className="font-bold text-indigo-950">{selectedFile?.name}</span>
                  <span className="px-2 py-0.5 bg-indigo-200 text-indigo-900 rounded-md font-mono font-bold">
                    {parsedRows.length} Rows Detected
                  </span>
                </div>
                <button
                  onClick={handleReset}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                >
                  Change File
                </button>
              </div>

              {/* The 3 Required Fields Verification Callout */}
              <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      ECI Mandatory Household & Relative Fields Verification
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">3 Statutory Fields Required</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1">
                  <div className={`p-2.5 rounded-lg border flex items-center justify-between ${columnMap['house_no'] ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/60 border-rose-500/40 text-rose-200'}`}>
                    <div>
                      <span className="font-bold block text-[11px]">House No *</span>
                      <span className="text-[10px] opacity-80">{columnMap['house_no'] ? `Mapped: "${columnMap['house_no']}"` : 'Not Mapped'}</span>
                    </div>
                    {columnMap['house_no'] ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                  </div>

                  <div className={`p-2.5 rounded-lg border flex items-center justify-between ${columnMap['relative_name'] ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/60 border-rose-500/40 text-rose-200'}`}>
                    <div>
                      <span className="font-bold block text-[11px]">Relative Name *</span>
                      <span className="text-[10px] opacity-80">{columnMap['relative_name'] ? `Mapped: "${columnMap['relative_name']}"` : 'Not Mapped'}</span>
                    </div>
                    {columnMap['relative_name'] ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                  </div>

                  <div className={`p-2.5 rounded-lg border flex items-center justify-between ${columnMap['relation_type'] ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/60 border-rose-500/40 text-rose-200'}`}>
                    <div>
                      <span className="font-bold block text-[11px]">Relationship *</span>
                      <span className="text-[10px] opacity-80">{columnMap['relation_type'] ? `Mapped: "${columnMap['relation_type']}"` : 'Not Mapped'}</span>
                    </div>
                    {columnMap['relation_type'] ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                  </div>
                </div>
              </div>

              {/* Automatic Safety Backup Checkbox */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Auto-Save Snapshot Backup before commit
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Creates an automated date-stamped archive in PostgreSQL before applying batch modifications.
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoTakeBackup}
                  onChange={(e) => setAutoTakeBackup(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              {/* Column Mapping Grid */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Map Spreadsheet Columns to Canonical Voter Fields
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Auto-mapped {Object.keys(columnMap).length} of {CANONICAL_VOTER_FIELDS.length} fields
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                  {CANONICAL_VOTER_FIELDS.map(field => {
                    const isRequired = field.required;
                    const isMapped = Boolean(columnMap[field.key]);

                    return (
                      <div
                        key={field.key}
                        className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                          isRequired
                            ? isMapped ? 'bg-indigo-50/50 border-indigo-200' : 'bg-rose-50/50 border-rose-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center space-x-1">
                            <span className="text-xs font-semibold text-slate-800 block truncate">
                              {field.label}
                            </span>
                            {isRequired && (
                              <span className="text-[10px] font-bold text-rose-600">*</span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 block truncate">
                            {field.hint || field.key}
                          </span>
                        </div>
                        <select
                          value={columnMap[field.key] || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setColumnMap(prev => ({
                              ...prev,
                              [field.key]: val
                            }));
                          }}
                          className={`text-xs font-medium border rounded-md px-2 py-1 max-w-[170px] focus:outline-hidden ${
                            isRequired && !isMapped ? 'border-rose-400 bg-rose-50 text-rose-900 font-bold' : 'border-slate-300 bg-white'
                          }`}
                        >
                          <option value="">-- Skip / Auto --</option>
                          {fileHeaders.map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Data Preview (First 3 Rows) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-100/75 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Source Data Preview (First {Math.min(parsedRows.length, 3)} rows)
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Total: {parsedRows.length} rows in spreadsheet
                  </span>
                </div>
                <div className="overflow-x-auto max-h-40">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                        <th className="py-2 px-3">EPIC / ID</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">House No</th>
                        <th className="py-2 px-3">Relative Name</th>
                        <th className="py-2 px-3">Relation</th>
                        <th className="py-2 px-3">Ward / Booth</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 3).map((row, idx) => {
                        const epicVal = columnMap['epic_no'] ? row[columnMap['epic_no']] : (row['epic_no'] || row['epic_No'] || `UP/54/218/1000${idx}`);
                        const nameVal = columnMap['name'] ? row[columnMap['name']] : (row['name'] || `Voter #${idx + 1}`);
                        const houseVal = columnMap['house_no'] ? row[columnMap['house_no']] : (row['house_no'] || row['house_number'] || '—');
                        const relNameVal = columnMap['relative_name'] ? row[columnMap['relative_name']] : (row['relative_name'] || row['father_name'] || '—');
                        const relTypeVal = columnMap['relation_type'] ? row[columnMap['relation_type']] : (row['relation_type'] || row['relationship'] || '—');
                        const wardVal = columnMap['ward'] ? row[columnMap['ward']] : (row['ward'] || '—');
                        const boothVal = columnMap['booth_number'] ? row[columnMap['booth_number']] : (row['booth_number'] || row['booth_id'] || '—');

                        return (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-mono font-bold text-slate-800">{epicVal}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900">{nameVal}</td>
                            <td className="py-2 px-3 text-slate-700 font-mono">{houseVal}</td>
                            <td className="py-2 px-3 text-slate-700">{relNameVal}</td>
                            <td className="py-2 px-3 text-slate-700">{relTypeVal}</td>
                            <td className="py-2 px-3 text-slate-600">{wardVal} • Booth {boothVal}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Mandatory Pre-Commit Dry-Run Report */}
          {step === 3 && dryRunResult && (
            <div className="space-y-5">
              {/* Overall Validation Outcome Banner */}
              {dryRunResult.canCommit ? (
                <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-emerald-950">
                        Dry-Run Validation Passed — Ready for Atomic Commit
                      </h3>
                      <p className="text-xs text-emerald-800">
                        All {dryRunResult.summary.totalRows} electors and Electoral Hierarchy relationships verified against Electoral Data Hub.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-600 text-white rounded-full text-xs font-black tracking-wider uppercase">
                    0 Blocking Errors
                  </span>
                </div>
              ) : (
                <div className="bg-rose-50 border border-rose-300 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-rose-950">
                        Commit Blocked: {dryRunResult.summary.blockingErrorCount} Validation Error(s) Detected
                      </h3>
                      <p className="text-xs text-rose-800">
                        Transactions are strictly blocked until all row errors and geographic mismatches are resolved.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-rose-600 text-white rounded-full text-xs font-black tracking-wider uppercase">
                    Commit Disabled
                  </span>
                </div>
              )}

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Rows</span>
                  <span className="text-xl font-black text-slate-900 font-mono">{dryRunResult.summary.totalRows}</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase block">Valid (Ready)</span>
                  <span className="text-xl font-black text-emerald-700 font-mono">{dryRunResult.summary.validRows}</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-rose-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-rose-600 uppercase block">Invalid (Blocked)</span>
                  <span className="text-xl font-black text-rose-700 font-mono">{dryRunResult.summary.invalidRows}</span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-blue-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-blue-600 uppercase block">New / Updates</span>
                  <span className="text-xs font-bold text-slate-800 block mt-1">
                    <strong className="text-emerald-700">{dryRunResult.summary.insertCount}</strong> new, <strong className="text-blue-700">{dryRunResult.summary.updateCount}</strong> update
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-amber-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-amber-600 uppercase block">Unmapped Cols</span>
                  <span className="text-xl font-black text-amber-700 font-mono">{dryRunResult.summary.unmappedColumnCount}</span>
                </div>
              </div>

              {/* Status of Required 3 Fields */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Mandatory ECI Roll Fields Status
                  </h4>
                  <span className="text-[11px] text-slate-500">Must be present on every row</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.entries(dryRunResult.requiredFieldsStatus || {}).map(([fKey, fData]) => (
                    <div key={fKey} className={`p-2.5 rounded-lg border flex items-center justify-between ${fData.mapped ? 'bg-emerald-50/70 border-emerald-300' : 'bg-rose-50/70 border-rose-300'}`}>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">{fData.label}</span>
                        <span className="text-[10px] text-slate-500">
                          {fData.mapped ? `Column: "${fData.sourceColumn}"` : 'Missing / Unmapped'}
                        </span>
                      </div>
                      {fData.mapped ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Mapped
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Missing
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Unmapped Columns Warnings Disclosure */}
              {dryRunResult.unmappedColumns && dryRunResult.unmappedColumns.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl space-y-1.5 text-xs text-amber-900">
                  <div className="flex items-center space-x-1.5 font-bold">
                    <FileWarning className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Unmapped Source Columns Detected ({dryRunResult.unmappedColumns.length}):</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    The following columns from the spreadsheet are not mapped to any canonical database field: <strong>{dryRunResult.unmappedColumns.join(', ')}</strong>. In compliance with strict change control, these columns will not be stored in PostgreSQL.
                  </p>
                </div>
              )}

              {/* Row-Level Issues Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-2">
                <div className="px-4 py-3 bg-slate-100/75 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-800">
                      Row-Level Validation Inspection ({dryRunResult.rowIssues?.length || 0} rows with notices)
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 bg-white p-0.5 rounded-lg border border-slate-200 text-[11px]">
                    <button
                      onClick={() => setIssueFilter('all')}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${issueFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                      All ({dryRunResult.rowIssues?.length || 0})
                    </button>
                    <button
                      onClick={() => setIssueFilter('errors')}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${issueFilter === 'errors' ? 'bg-rose-600 text-white' : 'text-rose-700 hover:bg-rose-50'}`}
                    >
                      Errors Only ({dryRunResult.summary.blockingErrorCount})
                    </button>
                    <button
                      onClick={() => setIssueFilter('warnings')}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${issueFilter === 'warnings' ? 'bg-amber-600 text-white' : 'text-amber-700 hover:bg-amber-50'}`}
                    >
                      Warnings Only
                    </button>
                  </div>
                </div>

                {filteredIssues.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <span>No issues found in the selected category. Dataset complies with authoritative Electoral Data Hub rules.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-60">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                          <th className="py-2 px-3">Row #</th>
                          <th className="py-2 px-3">EPIC & Name</th>
                          <th className="py-2 px-3">Severity</th>
                          <th className="py-2 px-3">Field / Scope</th>
                          <th className="py-2 px-3">Supplied Value</th>
                          <th className="py-2 px-3">Expected Canonical / Hierarchy</th>
                          <th className="py-2 px-3">Actionable Correction</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredIssues.map((issue, idx) => {
                          const allItems = [
                            ...(issue.errors || []).map(e => ({ ...e, severity: 'error' })),
                            ...(issue.warnings || []).map(w => ({ ...w, severity: 'warning' }))
                          ];

                          return allItems.map((item, itemIdx) => (
                            <tr key={`${idx}-${itemIdx}`} className={item.severity === 'error' ? 'bg-rose-50/30 hover:bg-rose-50/60' : 'bg-amber-50/20 hover:bg-amber-50/40'}>
                              <td className="py-2 px-3 font-mono font-bold text-slate-800">Row {issue.rowNumber}</td>
                              <td className="py-2 px-3 font-semibold text-slate-900">
                                <div>{issue.name}</div>
                                <div className="text-[10px] font-mono text-slate-500">{issue.epic}</div>
                              </td>
                              <td className="py-2 px-3">
                                {item.severity === 'error' ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300">
                                    BLOCKING
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                    NOTICE
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-800">{item.label || item.field}</td>
                              <td className="py-2 px-3 font-mono text-slate-600 max-w-[150px] truncate" title={item.suppliedValue}>
                                {item.suppliedValue || '—'}
                              </td>
                              <td className="py-2 px-3 text-slate-600 max-w-[150px] truncate" title={item.expected}>
                                {item.expected || 'Valid database reference'}
                              </td>
                              <td className="py-2 px-3 text-slate-800 font-medium max-w-[200px]" title={item.actionableCorrection || item.message}>
                                {item.actionableCorrection || item.message}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Complete / Status Summary */}
          {step === 4 && importResult && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900">
                  Transactional Bulk Commit Completed Successfully!
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Authoritative commit persisted <strong className="text-emerald-700 font-mono">{importResult.saved} new electors</strong> and updated <strong className="text-blue-700 font-mono">{importResult.updated} existing records</strong> in Neon PostgreSQL.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Processed</span>
                  <span className="text-lg font-black text-slate-900 font-mono">{importResult.total}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase block">New Ingested</span>
                  <span className="text-lg font-black text-emerald-700 font-mono">{importResult.saved}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-blue-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-blue-600 uppercase block">Existing Updated</span>
                  <span className="text-lg font-black text-blue-700 font-mono">{importResult.updated}</span>
                </div>
              </div>

              {importResult.autoBackupName && (
                <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 font-mono">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Snapshot Archived: {importResult.autoBackupName}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          {step === 1 && (
            <>
              <span className="text-xs text-slate-500">
                Supported formats: <strong>.xlsx, .xls, .csv</strong>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer"
              >
                Close
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer flex items-center space-x-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={dryRunning}
                  onClick={handleRunDryRun}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-2 disabled:opacity-50"
                >
                  {dryRunning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Executing Pre-Commit Dry Run...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Run Pre-Commit Dry Run ({parsedRows.length} Rows)</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer flex items-center space-x-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Mapping</span>
              </button>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={dryRunning}
                  onClick={handleRunDryRun}
                  className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer flex items-center space-x-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dryRunning ? 'animate-spin' : ''}`} />
                  <span>Re-Run Dry Run</span>
                </button>

                <button
                  type="button"
                  disabled={!dryRunResult?.canCommit || importing}
                  onClick={handleExecuteCommit}
                  title={!dryRunResult?.canCommit ? 'Commit is blocked while validation errors remain' : 'Commit validated rows to PostgreSQL'}
                  className={`px-6 py-2 text-xs font-black rounded-xl shadow-md flex items-center space-x-2 transition-all cursor-pointer ${
                    dryRunResult?.canCommit && !importing
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
                  }`}
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Committing to PostgreSQL...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4" />
                      <span>Commit {dryRunResult?.summary?.validRows || 0} Validated Electors</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer"
              >
                Done & View in Voter Directory
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
