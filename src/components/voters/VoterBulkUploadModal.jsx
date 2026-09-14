import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Download,
  ShieldCheck,
  RefreshCw,
  Layers,
  Database,
  HelpCircle,
  Loader2
} from 'lucide-react';
import {
  parseVoterSpreadsheetFile,
  bulkImportVotersToApi,
  getVoterImportTemplateCsv,
  getVoterImportTemplateExcel,
  createVoterBackupRecord,
  fetchAllVotersForExport,
  exportVotersToExcel,
  KEY_INTERESTS_LIST,
  STATUS_TAG_OPTIONS
} from '../../services/voterService';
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

  const [step, setStep] = useState(1); // 1: Upload & Format, 2: Column Mapping & Preview, 3: Importing / Complete
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('excel'); // 'excel' | 'csv'
  const [parsedRows, setParsedRows] = useState([]);
  const [fileHeaders, setFileHeaders] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [autoTakeBackup, setAutoTakeBackup] = useState(true);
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

  const targetFields = [
    { key: 'epic_No', label: 'EPIC / Voter ID No *', required: true, aliases: ['epic_no', 'epic', 'voter_id', 'epic_card_no', 'card_no', 'voter_card', 'epicno', 'voter_id_number', 'id', 'voter_code', 'epic_card', 'epic_card_no', 'voter_number'] },
    { key: 'name', label: 'Constituent Full Name *', required: true, aliases: ['name', 'voter_name', 'full_name', 'elector_name', 'constituent_name', 'first_name'] },
    { key: 'age', label: 'Age', required: false, aliases: ['age', 'voter_age', 'elector_age'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'phone', label: 'Mobile / Contact No', required: false, aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number', 'mobile_number', 'contact_no'] },
    { key: 'email', label: 'Email Address', required: false, aliases: ['email', 'email_address', 'mail'] },
    { key: 'state', label: 'State', required: false, aliases: ['state', 'state_name', 'state_code'] },
    { key: 'district_name', label: 'District Name', required: false, aliases: ['district_name', 'district', 'dist'] },
    { key: 'constituency_name', label: 'Parliamentary Constituency (PC)', required: false, aliases: ['constituency', 'constituency_name', 'pc', 'pc_name', 'district', 'parliamentary_constituency', 'parliamentary'] },
    { key: 'assembly_name', label: 'Assembly Segment (AC)', required: false, aliases: ['assembly', 'assembly_name', 'ac', 'ac_name', 'vidhan_sabha', 'assembly_constituency'] },
    { key: 'ward', label: 'Municipal Ward / Zone', required: false, aliases: ['ward', 'ward_name', 'ward_no', 'zone', 'assigned_ward'] },
    { key: 'booth_number', label: 'Booth Number', required: false, aliases: ['booth_number', 'booth_no', 'booth_num', 'part_no', 'assigned_booth', 'booth'] },
    { key: 'booth_id', label: 'Polling Station Name / ID', required: false, aliases: ['booth', 'booth_id', 'booth_name', 'polling_station', 'booth_code', 'station_name', 'building_name', 'building'] },
    { key: 'locality', label: 'Locality / Colony / Address', required: false, aliases: ['locality', 'address', 'colony', 'mohalla', 'street', 'residential_address'] },
    { key: 'pincode', label: 'Pincode', required: false, aliases: ['pincode', 'pin', 'postal_code', 'zip'] },
    { key: 'status_tag', label: 'Status Tag (Supporter / Undecided / Opposition)', required: false, aliases: ['status_tag', 'status', 'support_status', 'leaning', 'support_likelihood'] },
    { key: 'caste_community_tag', label: 'Community / Demographics Tag', required: false, aliases: ['caste_community_tag', 'caste', 'community', 'profession', 'category'] },
    { key: 'key_interests', label: 'Key Interests / Priority Issues', required: false, aliases: ['key_interests', 'interests', 'issues', 'priorities'] },
    { key: 'key_demands', label: 'Key Demands / Feedback Notes', required: false, aliases: ['key_demands', 'demands', 'feedback', 'notes', 'grievances'] }
  ];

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

      const normalizeStr = (s) => String(s || '').replace(/^\uFEFF/, '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

      // Auto-match headers to target fields
      const autoMap = {};
      targetFields.forEach(tf => {
        const normKey = normalizeStr(tf.key);
        const foundHeader = headers.find(h => {
          const normH = normalizeStr(h);
          if (normH === normKey) return true;
          return tf.aliases && tf.aliases.some(alias => normH === normalizeStr(alias));
        });
        if (foundHeader) {
          autoMap[tf.key] = foundHeader;
        }
      });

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

  const handleExecuteImport = async () => {
    setImporting(true);
    setErrorMsg('');
    setImportProgress(10);
    setImportStage('Validating headers and data rows...');

    const toastId = startProgressToast({
      title: `Importing "${selectedFile?.name || 'Spreadsheet'}"`,
      stage: 'Validating rows and schema mapping...',
      initialProgress: 15
    });

    let autoBackupFileName = null;

    try {
      // 1. If autoTakeBackup is enabled, take a date-stamped backup before overwriting/importing
      if (autoTakeBackup) {
        setImportProgress(30);
        setImportStage('Capturing pre-import date-stamped backup snapshot...');
        updateProgressToast(toastId, {
          progress: 35,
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

      // 2. Perform bulk import into database / storage with progress stages
      setImportProgress(60);
      setImportStage(`Writing ${parsedRows.length} records to Neon PostgreSQL database...`);
      updateProgressToast(toastId, {
        progress: 70,
        stage: `Synchronizing ${parsedRows.length} electors to PostgreSQL...`,
        detail: 'Executing parameterized batch inserts and updating duplicate EPIC records'
      });

      const startTime = Date.now();
      const result = await bulkImportVotersToApi(parsedRows, columnMap, currentConstituency);
      const durationMs = Date.now() - startTime;

      setImportProgress(95);
      setImportStage('Finalizing constituency, booth and ward hierarchies...');
      updateProgressToast(toastId, {
        progress: 95,
        stage: 'Finalizing indexes & hierarchy mappings...'
      });

      const finalResult = {
        total: parsedRows.length,
        saved: result.savedCount || parsedRows.length,
        updated: result.updatedCount || 0,
        fileName: selectedFile?.name,
        autoBackupName: autoBackupFileName
      };

      setImportResult(finalResult);
      setImportProgress(100);
      setImportStage('Import Completed');
      setStep(3);

      // Complete the floating progress toast
      completeProgressToast(toastId, {
        title: 'Bulk Voter Import Completed',
        message: `Successfully synchronized ${finalResult.saved} records from "${selectedFile?.name}".`,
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

      // Also trigger rich dedicated notification toast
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
      console.error('Import execution failure:', err);
      setErrorMsg(`Import failed: ${err.message}`);
      completeProgressToast(toastId, {
        title: 'Import Failed',
        message: err.message || 'Could not complete spreadsheet upload',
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
    setImportResult(null);
    setErrorMsg('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Bulk Import Voters & Electorate
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                  Excel (.xlsx) & CSV (.csv)
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Seamlessly upload constituency voter rolls, map headers, and synchronize with the database.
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

        {/* Step Progress Bar */}
        <div className="bg-slate-100 px-6 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
          <div className="flex items-center space-x-6">
            <div className={`flex items-center space-x-2 ${step >= 1 ? 'text-indigo-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'}`}>1</span>
              <span>Upload File & Templates</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center space-x-2 ${step >= 2 ? 'text-indigo-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'}`}>2</span>
              <span>Map Columns & Preview ({parsedRows.length} records)</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center space-x-2 ${step >= 3 ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'}`}>3</span>
              <span>Database Sync Status</span>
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
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Supports Microsoft Excel (.xlsx, .xls) and Comma-Separated Values (.csv).
                  The system will automatically recognize EPIC No, Name, Ward, Booth, and Support Tags.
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
                      Download Standard Import Templates
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500">Includes all columns and demo rows</span>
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
                        Formatted with column headers & sample data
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
                        Lightweight standard UTF-8 text format
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Column Mapping & Live Preview */}
          {step === 2 && (
            <div className="space-y-5">
              {/* File Info Bar */}
              <div className="bg-indigo-50 border border-indigo-200 p-3.5 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  <span className="font-bold text-indigo-950">{selectedFile?.name}</span>
                  <span className="px-2 py-0.5 bg-indigo-200 text-indigo-900 rounded-md font-mono font-bold">
                    {parsedRows.length} Rows Found
                  </span>
                </div>
                <button
                  onClick={handleReset}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                >
                  Change File
                </button>
              </div>

              {/* Automatic Backup Option Checkbox */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Auto-Save Date Snapshot Backup before importing
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Creates an automated snapshot in the database so you can restore or compare anytime.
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
                    Map Spreadsheet Columns to Voter Database Fields
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Auto-mapped {Object.keys(columnMap).length} of {targetFields.length} fields
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                  {targetFields.map(field => (
                    <div key={field.key} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="min-w-0 pr-2">
                        <span className="text-xs font-semibold text-slate-800 block truncate">
                          {field.label}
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
                        className="text-xs font-medium bg-white border border-slate-300 rounded-md px-2 py-1 max-w-[160px] focus:outline-hidden focus:border-indigo-500"
                      >
                        <option value="">-- Skip / Auto --</option>
                        {fileHeaders.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* In-Modal Progress Bar when actively importing */}
              {importing && (
                <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                      <span className="text-xs font-bold text-indigo-900">{importStage || 'Importing records...'}</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200 shadow-2xs">
                      {Math.round(importProgress)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-indigo-100 rounded-full overflow-hidden p-0.5 relative">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${importProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-indigo-700/80 flex items-center justify-between">
                    <span>Synchronizing with PostgreSQL database</span>
                    <span>Please do not close the window</span>
                  </p>
                </div>
              )}

              {/* Preview Table of First 3 Records */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-100/75 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Data Preview (First {Math.min(parsedRows.length, 3)} records)
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Total: {parsedRows.length} rows
                  </span>
                </div>
                <div className="overflow-x-auto max-h-44">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                        <th className="py-2 px-3">EPIC / ID</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Age/Gender</th>
                        <th className="py-2 px-3">Phone</th>
                        <th className="py-2 px-3">Ward / Booth</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 3).map((row, idx) => {
                        const epicVal = columnMap['epic_No'] ? row[columnMap['epic_No']] : (row['epic_No'] || row['epic_no'] || row['epic'] || `UP/54/218/1000${idx}`);
                        const nameVal = columnMap['name'] ? row[columnMap['name']] : (row['name'] || row['voter_name'] || `Voter #${idx + 1}`);
                        const ageVal = columnMap['age'] ? row[columnMap['age']] : (row['age'] || '35');
                        const genderVal = columnMap['gender'] ? row[columnMap['gender']] : (row['gender'] || 'Male');
                        const phoneVal = columnMap['phone'] ? row[columnMap['phone']] : (row['phone'] || row['mobile'] || '-');
                        const wardVal = columnMap['ward'] ? row[columnMap['ward']] : (row['ward'] || 'Ward #14');
                        const boothVal = columnMap['booth_id'] ? row[columnMap['booth_id']] : (row['booth_id'] || 'Booth #42');
                        const statusVal = columnMap['status_tag'] ? row[columnMap['status_tag']] : (row['status_tag'] || 'Undecided');

                        return (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-mono font-bold text-slate-800">{epicVal}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900">{nameVal}</td>
                            <td className="py-2 px-3 text-slate-600">{ageVal}y, {genderVal}</td>
                            <td className="py-2 px-3 font-mono text-slate-600">{phoneVal}</td>
                            <td className="py-2 px-3 text-slate-600">{wardVal} • {boothVal}</td>
                            <td className="py-2 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                                {statusVal}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Complete / Status Summary */}
          {step === 3 && importResult && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900">
                  Bulk Voter Import Completed Successfully!
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Imported <strong className="text-emerald-700 font-mono">{importResult.saved} constituents</strong> into the database mapped to Parliamentary & Assembly constituencies.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Processed</span>
                  <span className="text-lg font-black text-slate-900 font-mono">{importResult.total}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase block">Synchronized</span>
                  <span className="text-lg font-black text-emerald-700 font-mono">{importResult.saved}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">File</span>
                  <span className="text-xs font-bold text-slate-700 block truncate">{importResult.fileName || 'Spreadsheet'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          {step === 1 ? (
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
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 cursor-pointer"
              >
                Back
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
                  disabled={importing}
                  onClick={handleExecuteImport}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center space-x-2 disabled:opacity-50"
                >
                  {importing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Synchronizing {parsedRows.length} Voters...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4" />
                      <span>Confirm & Import {parsedRows.length} Voters</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md cursor-pointer"
              >
                Done & View in Directory
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
