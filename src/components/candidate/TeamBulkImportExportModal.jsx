import React, { useState, useRef } from 'react';
import {
  X,
  FileSpreadsheet,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Trash2,
  Check,
  FileText,
  Users,
  ShieldAlert,
  ShieldCheck,
  Filter,
  Search,
  ChevronDown,
  Info,
  MapPin,
  Building,
  UserCheck,
  UserX,
  Layers,
  ArrowRight
} from 'lucide-react';
import { bulkImportTeamMembers } from '../../services/candidateTeamAuthorityService.js';
import {
  parseAndValidateTeamRoster,
  generateSampleTeamXlsx,
  generateSampleTeamCsv,
  exportTeamToXlsx,
  getCandidateConstituencyContext
} from '../../services/teamBulkImportService.js';

export const TeamBulkImportExportModal = ({
  isOpen,
  onClose,
  candidate,
  currentTeam: currentTeamProp,
  teamMembers: teamMembersProp,
  currentActor,
  onSuccess,
  onImportSuccess,
  onOpenHistoryModal
}) => {
  const currentTeam = currentTeamProp || teamMembersProp || [];
  const handleSuccessCallback = (res) => {
    if (onSuccess) onSuccess(res);
    if (onImportSuccess) onImportSuccess(res);
  };
  const [activeTab, setActiveTab] = useState('import'); // 'import' | 'export'
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [duplicatePolicy, setDuplicatePolicy] = useState('skip'); // 'skip' | 'update'
  const [filterCategory, setFilterCategory] = useState('all'); // 'all' | 'valid' | 'mismatch' | 'duplicate' | 'error'
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  const [errorRows, setErrorRows] = useState([]);
  const [importResult, setImportResult] = useState(null);
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const candidateId = candidate?.id || candidate?.userId || currentActor?.candidateId || currentActor?.id || '';
  const candidateContext = getCandidateConstituencyContext(candidate);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = async (fileObj) => {
    setFile(fileObj);
    setErrorMsg('');
    setErrorDetails('');
    setErrorRows([]);
    setImportResult(null);
    setIsProcessing(true);

    try {
      const data = await parseAndValidateTeamRoster(fileObj, candidate, currentTeam);
      setParsedData(data);
      setFilterCategory('all');
      setSearchQuery('');
    } catch (err) {
      setErrorMsg('Roster upload failed — no successful database commit.');
      setErrorDetails(err.message || 'File parsing or validation failed.');
      setParsedData(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleResetFile = () => {
    setFile(null);
    setParsedData(null);
    setErrorMsg('');
    setErrorDetails('');
    setErrorRows([]);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Calculate rows eligible for actual import based on validation & duplicate policy
  const getEligibleRows = () => {
    if (!parsedData || !parsedData.rows) return [];
    return parsedData.rows.filter(r => {
      // Hard block: Constituency mismatches and syntax errors can NEVER be imported
      if (r.status === 'constituency_mismatch' || r.status === 'error') {
        return false;
      }
      // If duplicate and policy is 'skip', do not import
      if (r.status === 'duplicate' && duplicatePolicy === 'skip') {
        return false;
      }
      return true;
    });
  };

  const eligibleRows = getEligibleRows();

  // Filtered rows for the preview table
  const getFilteredRows = () => {
    if (!parsedData || !parsedData.rows) return [];
    let rows = parsedData.rows;

    if (filterCategory === 'valid') {
      rows = rows.filter(r => r.status === 'valid');
    } else if (filterCategory === 'mismatch') {
      rows = rows.filter(r => r.status === 'constituency_mismatch');
    } else if (filterCategory === 'duplicate') {
      rows = rows.filter(r => r.status === 'duplicate');
    } else if (filterCategory === 'error') {
      rows = rows.filter(r => r.status === 'error');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      rows = rows.filter(r => 
        r.name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.phone?.includes(q) ||
        r.memberId?.toLowerCase().includes(q) ||
        r.designation?.toLowerCase().includes(q) ||
        r.territory?.toLowerCase().includes(q)
      );
    }

    return rows;
  };

  const displayRows = getFilteredRows();

  const handleExecuteImport = async () => {
    if (!eligibleRows || eligibleRows.length === 0) {
      setErrorMsg('Roster upload failed — no successful database commit.');
      setErrorDetails('No eligible rows to import. All rows are either duplicates, syntax errors, or outside candidate constituency boundaries.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg('');
    setErrorDetails('');
    setErrorRows([]);

    try {
      // Map eligible rows to service payload
      const rowsToImport = eligibleRows.map(r => ({
        name: r.name,
        email: r.email,
        phone: r.phone,
        memberId: r.memberId,
        designation: r.designation,
        role: r.role,
        scopeLevel: r.scopeLevel,
        territory: r.territory,
        ward: r.ward,
        booth: r.booth,
        panna: r.panna,
        mandal: r.mandal,
        constituency: candidateContext.pcName,
        reportingManager: r.reportingManager
      }));

      const actor = currentActor || {
        id: candidateId,
        name: candidate?.name || 'Dr. Ananya Verma',
        role: 'candidate'
      };

      const result = await bulkImportTeamMembers(
        candidateId,
        rowsToImport,
        {
          duplicateAction: duplicatePolicy,
          fileName: file?.name || 'Team_Roster_Import.xlsx'
        },
        actor
      );

      // Verify PostgreSQL transaction COMMIT and verification status
      if (!result.success || !result.committed || !result.verified || result.databaseCommitStatus !== 'COMMITTED_AND_VERIFIED') {
        throw new Error(result.message || 'Roster upload failed — no successful database commit.');
      }

      // Attach client-side validation context to result
      const committedMembersCount = result.verifiedRows || result.verifiedCount || (result.importedCount + (result.updatedCount || 0));
      const fullResult = {
        ...result,
        committedMembersCount,
        rejectedMismatches: parsedData?.summary?.constituencyMismatchRows || 0,
        syntaxErrors: parsedData?.summary?.errorRows || 0,
        totalFileRows: parsedData?.summary?.totalRows || rowsToImport.length
      };

      setImportResult(fullResult);
      handleSuccessCallback(fullResult);
    } catch (err) {
      setErrorMsg('Roster upload failed — no successful database commit.');
      setErrorDetails(err.message || err.details?.error || 'Database transaction failed to commit and verify records.');
      setErrorRows(err.errors || err.details?.summary?.errors || []);
      setImportResult(null); // NEVER show success!
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900 text-white shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <FileSpreadsheet className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-bold">
                  XLSX & CSV Team Cadre Import Utility
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/30 text-blue-200 border border-blue-400/30 uppercase tracking-wider">
                  Bulk Engine
                </span>
              </div>
              <p className="text-xs text-blue-100 flex items-center space-x-1 mt-0.5">
                <span>Active Campaign:</span>
                <strong className="text-white">{candidate?.name || 'Dr. Ananya Verma'}</strong>
                <span>•</span>
                <span className="text-amber-300 font-semibold">{candidateContext.pcName}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {onOpenHistoryModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHistoryModal();
                }}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer border border-white/20"
                title="View Database Import History & Status Logs"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">View Import History</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center justify-between px-6 pt-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('import')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'import'
                  ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-sm'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <UploadCloud className="w-4 h-4 text-blue-600" />
              <span>Import Multiple Cadres (.xlsx / .csv)</span>
            </button>

            <button
              onClick={() => setActiveTab('export')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'export'
                  ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg shadow-sm'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Download className="w-4 h-4 text-indigo-600" />
              <span>Export Roster (.xlsx / .csv)</span>
            </button>
          </div>

          {/* Template Download Dropdown */}
          <div className="relative pb-2">
            <button
              type="button"
              onClick={() => setDownloadDropdownOpen(!downloadDropdownOpen)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Download Blank Template</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {downloadDropdownOpen && (
              <div className="absolute right-0 top-full mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-20 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    generateSampleTeamXlsx(candidate);
                    setDownloadDropdownOpen(false);
                  }}
                  className="w-full flex items-center space-x-2.5 p-2 rounded-lg hover:bg-blue-50 text-left transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Excel (.XLSX) Template</div>
                    <div className="text-[10px] text-slate-500">Includes Constituency Reference Sheet</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    generateSampleTeamCsv(candidate);
                    setDownloadDropdownOpen(false);
                  }}
                  className="w-full flex items-center space-x-2.5 p-2 rounded-lg hover:bg-blue-50 text-left transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Standard CSV Template</div>
                    <div className="text-[10px] text-slate-500">Lightweight comma-separated format</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 bg-slate-50/30">
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium animate-fadeIn space-y-2">
              <div className="flex items-center space-x-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span className="font-extrabold text-rose-950 text-sm">
                  {errorMsg}
                </span>
              </div>
              {errorDetails && (
                <div className="text-rose-700 ml-7 text-xs bg-white/80 p-2.5 rounded-lg border border-rose-200/80 font-mono">
                  {errorDetails}
                </div>
              )}
              {errorRows && errorRows.length > 0 && (
                <div className="ml-7 pt-1">
                  <div className="text-[11px] font-bold text-rose-950 mb-1">
                    Row-level Errors ({errorRows.length}):
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 bg-white p-2.5 rounded-lg border border-rose-200 text-[11px]">
                    {errorRows.map((er, idx) => (
                      <div key={idx} className="flex items-start space-x-2 text-rose-800">
                        <span className="font-bold shrink-0">Row {er.row || idx + 1}:</span>
                        <span>{er.error || er.message}</span>
                        {er.name && <span className="text-slate-500 font-normal">({er.name})</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'import' ? (
            <div className="space-y-5">
              
              {/* Completed Import Screen */}
              {importResult ? (
                <div className="text-center py-8 space-y-5 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase tracking-wider mb-1 border border-emerald-300">
                      <Database className="w-3.5 h-3.5 text-emerald-600" />
                      <span>PostgreSQL Verified • Transaction Committed</span>
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Roster uploaded successfully — {importResult.committedMembersCount || importResult.verifiedRows || (importResult.importedCount + (importResult.updatedCount || 0))} members committed to PostgreSQL.
                    </h3>
                    <p className="text-xs text-slate-600 max-w-lg mx-auto">
                      Members have been committed in a verified PostgreSQL transaction, tagged with candidate ID <code>{candidateId}</code>, and assigned within the authorized boundaries of <strong>{candidateContext.pcName}</strong>.
                    </p>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto text-left">
                    <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200">
                      <span className="text-[11px] font-semibold text-emerald-800 block">Committed to DB</span>
                      <span className="text-2xl font-black text-emerald-600">{importResult.committedMembersCount || importResult.importedCount}</span>
                      <span className="text-[10px] text-emerald-700 block mt-0.5">PostgreSQL Verified</span>
                    </div>

                    <div className="bg-blue-50/60 p-3.5 rounded-xl border border-blue-200">
                      <span className="text-[11px] font-semibold text-blue-800 block">Updated Records</span>
                      <span className="text-2xl font-black text-blue-600">{importResult.updatedCount || 0}</span>
                      <span className="text-[10px] text-blue-700 block mt-0.5">Scope Synchronized</span>
                    </div>

                    <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200">
                      <span className="text-[11px] font-semibold text-amber-800 block">Skipped Duplicates</span>
                      <span className="text-2xl font-black text-amber-600">{importResult.skippedCount || 0}</span>
                      <span className="text-[10px] text-amber-700 block mt-0.5">Protected from Re-entry</span>
                    </div>

                    <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-200">
                      <span className="text-[11px] font-semibold text-rose-800 block">Constituency Blocks</span>
                      <span className="text-2xl font-black text-rose-600">{importResult.rejectedMismatches || 0}</span>
                      <span className="text-[10px] text-rose-700 block mt-0.5">Outside PC Boundaries</span>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center justify-center space-x-3">
                    <button
                      onClick={handleResetFile}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Import Another Spreadsheet
                    </button>
                    <button
                      onClick={onClose}
                      className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-md cursor-pointer"
                    >
                      Return to Campaign Command Center
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Campaign Constituency Validation Guarantee Banner */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 border border-blue-200 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" />
                        <div>
                          <h4 className="text-xs font-extrabold text-blue-950 uppercase tracking-wide">
                            Constituency Boundary Enforcement Active
                          </h4>
                          <p className="text-[11px] text-blue-800 mt-0.5">
                            Every personnel record in your spreadsheet is validated against candidate <strong>{candidate?.name}</strong>'s assigned Parliamentary Constituency:
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-blue-700 text-white uppercase tracking-wider">
                        {candidateContext.pcCode} • {candidateContext.pcShortName}
                      </span>
                    </div>

                    {/* Authorized Assembly Constituencies Tag Bar */}
                    <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-slate-500 font-semibold">Authorized Segments:</span>
                      {candidateContext.acs.map(ac => (
                        <span key={ac.id} className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-900 font-medium shadow-2xs">
                          {ac.code} - {ac.shortName}
                        </span>
                      ))}
                      <span className="text-rose-600 font-medium ml-1">
                        (Entries from external PCs or unauthorized segments will be detected and blocked)
                      </span>
                    </div>
                  </div>

                  {/* File Upload / Drag & Drop Area */}
                  {!parsedData ? (
                    <div
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-blue-500 bg-blue-50/70 scale-[0.99]'
                          : 'border-slate-300 hover:border-blue-400 bg-white shadow-xs'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-3 shadow-inner text-blue-600">
                        {isProcessing ? (
                          <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                        ) : (
                          <UploadCloud className="w-7 h-7" />
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-800">
                        {isProcessing ? 'Analyzing and validating spreadsheet...' : 'Choose an XLSX or CSV file to import multiple members'}
                      </h3>
                      
                      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                        Drag & drop Microsoft Excel (.xlsx, .xls) or Comma-Separated Values (.csv).
                        Includes automated duplicate email/ID detection and constituency boundary verification.
                      </p>

                      <div className="mt-4 flex items-center justify-center space-x-2">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          .XLSX Supported
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          .CSV Supported
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                          Constituency Validated
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Active File & Validation Insights Dashboard */
                    <div className="space-y-4">
                      
                      {/* Active File Bar */}
                      <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                            <FileSpreadsheet className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 flex items-center space-x-2">
                              <span>{parsedData.fileName}</span>
                              <span className="text-[10px] text-slate-400">
                                ({(parsedData.fileSize / 1024).toFixed(1)} KB)
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center space-x-2">
                              <span>Sheet: <strong>{parsedData.activeSheet}</strong></span>
                              <span>•</span>
                              <span>Total Rows: <strong>{parsedData.summary.totalRows}</strong></span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleResetFile}
                          className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Change File</span>
                        </button>
                      </div>

                      {/* 4 Summary Stat Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setFilterCategory('valid')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            filterCategory === 'valid'
                              ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 text-[11px] font-semibold">Valid & In-Scope</span>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          </div>
                          <span className="text-xl font-extrabold text-emerald-700 block mt-1">
                            {parsedData.summary.validRows}
                          </span>
                          <span className="text-[10px] text-slate-400">Ready for onboarding</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFilterCategory('mismatch')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            filterCategory === 'mismatch'
                              ? 'bg-rose-50 border-rose-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-rose-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 text-[11px] font-semibold">Constituency Mismatch</span>
                            <ShieldAlert className="w-4 h-4 text-rose-600" />
                          </div>
                          <span className="text-xl font-extrabold text-rose-700 block mt-1">
                            {parsedData.summary.constituencyMismatchRows}
                          </span>
                          <span className="text-[10px] text-rose-600 font-medium">Outside campaign scope</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFilterCategory('duplicate')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            filterCategory === 'duplicate'
                              ? 'bg-amber-50 border-amber-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-amber-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 text-[11px] font-semibold">Duplicate Email / ID</span>
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                          </div>
                          <span className="text-xl font-extrabold text-amber-700 block mt-1">
                            {parsedData.summary.duplicateRows}
                          </span>
                          <span className="text-[10px] text-slate-400">In roster or within file</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFilterCategory('error')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            filterCategory === 'error'
                              ? 'bg-red-50 border-red-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-red-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 text-[11px] font-semibold">Data Syntax Errors</span>
                            <AlertCircle className="w-4 h-4 text-red-600" />
                          </div>
                          <span className="text-xl font-extrabold text-red-700 block mt-1">
                            {parsedData.summary.errorRows}
                          </span>
                          <span className="text-[10px] text-slate-400">Missing Name/Contact</span>
                        </button>
                      </div>

                      {/* Controls Bar: Search, Filters & Duplicate Handling Policy */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white rounded-xl border border-slate-200">
                        {/* Search in preview */}
                        <div className="relative flex-1 max-w-xs">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter by name, email, ID..."
                            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        {/* Filter Pill Buttons */}
                        <div className="flex items-center space-x-1 text-xs">
                          <button
                            type="button"
                            onClick={() => setFilterCategory('all')}
                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                              filterCategory === 'all'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            All ({parsedData.summary.totalRows})
                          </button>
                          <button
                            type="button"
                            onClick={() => setFilterCategory('valid')}
                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                              filterCategory === 'valid'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            Valid ({parsedData.summary.validRows})
                          </button>
                          <button
                            type="button"
                            onClick={() => setFilterCategory('mismatch')}
                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                              filterCategory === 'mismatch'
                                ? 'bg-rose-600 text-white'
                                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                            }`}
                          >
                            Mismatches ({parsedData.summary.constituencyMismatchRows})
                          </button>
                          <button
                            type="button"
                            onClick={() => setFilterCategory('duplicate')}
                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                              filterCategory === 'duplicate'
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                            }`}
                          >
                            Duplicates ({parsedData.summary.duplicateRows})
                          </button>
                        </div>

                        {/* Duplicate Resolution Policy Radio Group */}
                        <div className="flex items-center space-x-3 text-xs border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-3">
                          <span className="text-[11px] font-bold text-slate-600">On Duplicates:</span>
                          <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-slate-700">
                            <input
                              type="radio"
                              name="dupPolicy"
                              value="skip"
                              checked={duplicatePolicy === 'skip'}
                              onChange={() => setDuplicatePolicy('skip')}
                              className="text-blue-600 focus:ring-blue-500 text-xs"
                            />
                            <span>Skip</span>
                          </label>
                          <label className="flex items-center space-x-1.5 cursor-pointer font-medium text-slate-700">
                            <input
                              type="radio"
                              name="dupPolicy"
                              value="update"
                              checked={duplicatePolicy === 'update'}
                              onChange={() => setDuplicatePolicy('update')}
                              className="text-blue-600 focus:ring-blue-500 text-xs"
                            />
                            <span>Update Existing</span>
                          </label>
                        </div>
                      </div>

                      {/* Row Preview Table */}
                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                          <span className="flex items-center space-x-1.5">
                            <span>Row-Level Inspection Table</span>
                            <span className="text-[11px] font-normal text-slate-500">
                              (Showing {displayRows.length} of {parsedData.summary.totalRows} rows)
                            </span>
                          </span>

                          <span className="text-[11px] text-blue-800 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            Target Campaign: {candidateContext.pcName}
                          </span>
                        </div>

                        <div className="overflow-x-auto max-h-72">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="sticky top-0 bg-slate-100 z-10">
                              <tr className="text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                                <th className="p-2.5 w-12 text-center">Row</th>
                                <th className="p-2.5">Validation Status</th>
                                <th className="p-2.5">Member Name</th>
                                <th className="p-2.5">Email / Member ID</th>
                                <th className="p-2.5">Phone</th>
                                <th className="p-2.5">Designation</th>
                                <th className="p-2.5">Scope & Territory</th>
                                <th className="p-2.5">Constituency Check</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {displayRows.length === 0 ? (
                                <tr>
                                  <td colSpan="8" className="p-6 text-center text-slate-500 text-xs">
                                    No records match current filter criteria.
                                  </td>
                                </tr>
                              ) : (
                                displayRows.map((r) => (
                                  <tr
                                    key={r.rowNumber}
                                    className={`hover:bg-slate-50/70 transition-colors ${
                                      r.status === 'constituency_mismatch'
                                        ? 'bg-rose-50/30'
                                        : r.status === 'duplicate'
                                        ? 'bg-amber-50/30'
                                        : r.status === 'error'
                                        ? 'bg-red-50/30'
                                        : ''
                                    }`}
                                  >
                                    <td className="p-2.5 text-center font-mono text-[11px] text-slate-400">
                                      #{r.rowNumber}
                                    </td>

                                    {/* Status Badge */}
                                    <td className="p-2.5">
                                      {r.status === 'valid' && (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                          <Check className="w-3 h-3" />
                                          <span>Valid & Ready</span>
                                        </span>
                                      )}

                                      {r.status === 'constituency_mismatch' && (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
                                          <ShieldAlert className="w-3 h-3 text-rose-600" />
                                          <span>Outside Scope</span>
                                        </span>
                                      )}

                                      {r.status === 'duplicate' && (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                                          <span>Duplicate</span>
                                        </span>
                                      )}

                                      {r.status === 'error' && (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-200">
                                          <AlertCircle className="w-3 h-3" />
                                          <span>Syntax Error</span>
                                        </span>
                                      )}
                                    </td>

                                    {/* Name */}
                                    <td className="p-2.5 font-bold text-slate-900">
                                      {r.name || <span className="text-red-500 italic">Missing Name</span>}
                                    </td>

                                    {/* Email & Member ID */}
                                    <td className="p-2.5 font-mono text-[11px]">
                                      <div className="text-slate-700">{r.email || '--'}</div>
                                      {r.memberId && (
                                        <div className="text-[10px] text-slate-400">ID: {r.memberId}</div>
                                      )}
                                    </td>

                                    {/* Phone */}
                                    <td className="p-2.5 font-mono text-[11px] text-slate-600">
                                      {r.phone || '--'}
                                    </td>

                                    {/* Designation & Derived Tier */}
                                    <td className="p-2.5 text-slate-700 font-medium">
                                      <div className="font-semibold text-slate-900 leading-tight">{r.designation}</div>
                                      <div className="flex items-center space-x-1.5 mt-1 flex-wrap">
                                        <span className={`inline-flex px-1.5 py-0.5 text-[9px] font-extrabold rounded border ${r.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                          {r.tierName || `Tier ${r.tierLevel || 4}`}
                                        </span>
                                        {r.category && (
                                          <span className="text-[10px] text-slate-500 font-normal">
                                            {r.category}
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    {/* Territory / Scope */}
                                    <td className="p-2.5 text-slate-600 max-w-xs">
                                      <div className="font-semibold text-slate-800 text-[11px]">{r.territory}</div>
                                      <div className="text-[10px] text-slate-400 flex items-center space-x-1">
                                        <span>Level: {r.scopeLevel}</span>
                                        {r.ward && <span>• {r.ward}</span>}
                                        {r.booth && <span>• {r.booth}</span>}
                                      </div>
                                    </td>

                                    {/* Constituency Check / Validation Detail */}
                                    <td className="p-2.5 text-[11px]">
                                      {r.status === 'constituency_mismatch' ? (
                                        <div className="text-rose-700 font-medium bg-rose-50 p-1.5 rounded border border-rose-200 text-[10px] leading-tight">
                                          {r.issues.find(i => i.code === 'CONSTITUENCY_MISMATCH')?.message || 'Constituency mismatch detected'}
                                        </div>
                                      ) : r.status === 'duplicate' ? (
                                        <div className="text-amber-800 font-medium bg-amber-50 p-1.5 rounded border border-amber-200 text-[10px] leading-tight">
                                          {r.rosterDupDetail || r.fileDupDetail || 'Duplicate entry'}
                                          <span className="block mt-0.5 text-slate-500">
                                            {duplicatePolicy === 'skip' ? 'Action: Will be skipped' : 'Action: Will update existing record'}
                                          </span>
                                        </div>
                                      ) : r.status === 'error' ? (
                                        <div className="text-red-700 font-medium bg-red-50 p-1.5 rounded border border-red-200 text-[10px] leading-tight">
                                          {r.issues[0]?.message || 'Required fields missing'}
                                        </div>
                                      ) : (
                                        <div className="text-emerald-700 font-medium flex items-center space-x-1 text-[10px]">
                                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                          <span>Verified for {candidateContext.pcShortName}</span>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            /* Export Tab */
            <div className="space-y-5 py-4">
              <div className="p-6 bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 rounded-2xl border border-blue-200 space-y-4">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow-md">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900">
                      Export Authorized Campaign Team Roster
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Download the complete, active directory of Campaign Managers, Coordinators, Booth Pramukhs, and Panna Karyakartas for <strong>{candidate?.name}</strong> ({candidateContext.pcName}).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-slate-500 block text-[11px] font-semibold">Total Roster Members</span>
                    <span className="text-xl font-black text-slate-900">{currentTeam.length}</span>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-slate-500 block text-[11px] font-semibold">Active In-Field</span>
                    <span className="text-xl font-black text-emerald-600">
                      {currentTeam.filter(m => m.status === 'Active').length}
                    </span>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-slate-500 block text-[11px] font-semibold">Leadership & Managers</span>
                    <span className="text-xl font-black text-blue-600">
                      {currentTeam.filter(m => m.role === 'campaign_manager' || m.role === 'coordinator').length}
                    </span>
                  </div>
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-slate-500 block text-[11px] font-semibold">Booth & Panna Cadres</span>
                    <span className="text-xl font-black text-purple-600">
                      {currentTeam.filter(m => m.role === 'booth_incharge' || m.role === 'volunteer').length}
                    </span>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => exportTeamToXlsx(candidate, currentTeam)}
                    className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Download Roster as Excel (.XLSX)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const headers = [
                        'Member ID', 'Full Name', 'Role', 'Designation', 'Scope Level',
                        'Territory', 'Ward', 'Booth', 'Reporting Manager', 'Email', 'Phone', 'Status'
                      ];
                      const rows = currentTeam.map(m => [
                        `"${m.id || m.memberId || ''}"`,
                        `"${m.name || ''}"`,
                        `"${m.role || ''}"`,
                        `"${m.designation || ''}"`,
                        `"${m.scopeLevel || 'Ward'}"`,
                        `"${(m.assignedScope || m.scope || '').replace(/"/g, '""')}"`,
                        `"${m.ward || ''}"`,
                        `"${m.assignedBooth || ''}"`,
                        `"${m.assignedManagerName || m.reportingManagerName || candidate?.name || 'Dr. Ananya Verma'}"`,
                        `"${m.email || ''}"`,
                        `"${m.phone || ''}"`,
                        `"${m.status || 'Active'}"`
                      ]);
                      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                      const link = document.createElement('a');
                      link.setAttribute('href', encodeURI(csvContent));
                      link.setAttribute('download', `Campaign_Team_Roster_${candidateContext.pcShortName}_${Date.now()}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-blue-600" />
                    <span>Download as CSV (.CSV)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        {activeTab === 'import' && !importResult && (
          <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <div className="flex items-center space-x-3">
              {parsedData && (
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-slate-900">
                    {eligibleRows.length} Members Ready to Import
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {parsedData.summary.constituencyMismatchRows > 0 && (
                      <span className="text-rose-600 font-semibold mr-1">
                        {parsedData.summary.constituencyMismatchRows} outside constituency excluded
                      </span>
                    )}
                    {parsedData.summary.duplicateRows > 0 && (
                      <span>• {parsedData.summary.duplicateRows} duplicates ({duplicatePolicy})</span>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={isProcessing || !parsedData || eligibleRows.length === 0}
                className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {isProcessing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>
                  {isProcessing
                    ? 'Validating & Importing...'
                    : `Execute Import (${eligibleRows.length} Members)`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamBulkImportExportModal;
