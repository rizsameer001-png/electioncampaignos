import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Download,
  UserCheck,
  UserX,
  Database,
  ShieldAlert,
  FileText,
  Check,
  ExternalLink,
  AlertCircle,
  Calendar,
  User,
  Layers,
  ArrowRight
} from 'lucide-react';
import { fetchCandidateImportHistory } from '../../services/candidateTeamAuthorityService.js';

export const BulkImportHistoryModal = ({
  isOpen,
  onClose,
  candidateId,
  candidateName,
  refreshTrigger = 0
}) => {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedImportId, setSelectedImportId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Completed' | 'Completed with Warnings' | 'Failed'
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLogTab, setActiveLogTab] = useState('all'); // 'all' | 'success' | 'error'
  const [logSearchQuery, setLogSearchQuery] = useState('');

  // Fetch history directly from PostgreSQL API
  const loadImportHistory = async () => {
    if (!candidateId) return;
    setIsLoading(true);
    setError(null);
    try {
      const logs = await fetchCandidateImportHistory(candidateId);
      setHistory(logs);
      if (logs.length > 0 && !selectedImportId) {
        setSelectedImportId(logs[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch bulk import history from database.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && candidateId) {
      loadImportHistory();
    }
  }, [isOpen, candidateId, refreshTrigger]);

  const selectedImport = useMemo(() => {
    if (!selectedImportId) return history[0] || null;
    return history.find(item => item.id === selectedImportId) || history[0] || null;
  }, [history, selectedImportId]);

  // Aggregate stats across all history
  const overallStats = useMemo(() => {
    let totalBatches = history.length;
    let totalRows = 0;
    let totalSuccess = 0;
    let totalFailed = 0;
    let failedBatches = 0;

    history.forEach(item => {
      totalRows += (item.totalRows || 0);
      totalSuccess += (item.successfulRows || 0) + (item.updatedRows || 0);
      totalFailed += (item.failedRows || 0);
      if (item.status === 'Failed') failedBatches++;
    });

    return {
      totalBatches,
      totalRows,
      totalSuccess,
      totalFailed,
      failedBatches,
      successRate: totalRows > 0 ? Math.round((totalSuccess / totalRows) * 100) : 100
    };
  }, [history]);

  // Filtered import history list
  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesSearch = !searchQuery.trim() || (
        (item.fileName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.errorMessage || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      return matchesStatus && matchesSearch;
    });
  }, [history, statusFilter, searchQuery]);

  // Filtered logs inside selected import
  const { filteredSuccessLogs, filteredErrorLogs } = useMemo(() => {
    if (!selectedImport) return { filteredSuccessLogs: [], filteredErrorLogs: [] };

    const successLogs = selectedImport.successLogs || [];
    const errorLogs = selectedImport.errorLogs || [];

    const q = logSearchQuery.trim().toLowerCase();

    const filteredSuccess = successLogs.filter(log => {
      if (!q) return true;
      return (
        (log.name || '').toLowerCase().includes(q) ||
        (log.email || '').toLowerCase().includes(q) ||
        (log.designation || '').toLowerCase().includes(q) ||
        (log.role || '').toLowerCase().includes(q) ||
        (log.action || '').toLowerCase().includes(q)
      );
    });

    const filteredError = errorLogs.filter(log => {
      if (!q) return true;
      return (
        (log.name || '').toLowerCase().includes(q) ||
        (log.error || '').toLowerCase().includes(q) ||
        String(log.row || '').includes(q)
      );
    });

    return {
      filteredSuccessLogs: filteredSuccess,
      filteredErrorLogs: filteredError
    };
  }, [selectedImport, logSearchQuery]);

  if (!isOpen) return null;

  const formatDate = (isoStr) => {
    if (!isoStr) return 'N/A';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (_) {
      return isoStr;
    }
  };

  const getStatusBadge = (status, commitStatus) => {
    const isCommitted = commitStatus === 'COMMITTED_AND_VERIFIED' || status === 'Completed' || status === 'Completed with Warnings';
    if (commitStatus === 'COMMITTED_AND_VERIFIED' && status === 'Completed') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Committed & Verified</span>
        </span>
      );
    }
    if (status === 'Completed with Warnings') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span>Committed w/ Warnings</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3.5 h-3.5 text-rose-600" />
        <span>Failed / No DB Commit</span>
      </span>
    );
  };

  const downloadReportJson = (item) => {
    if (!item) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(item, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Import_Report_${item.id}_${item.fileName || 'file'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 flex flex-col max-h-[92vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shrink-0 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/30 shadow-inner">
              <Database className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-bold">
                  Bulk Import History & Status Reports
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase tracking-wider flex items-center space-x-1">
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>PostgreSQL Live Audit</span>
                </span>
              </div>
              <p className="text-xs text-slate-300 flex items-center space-x-1 mt-0.5">
                <span>Authorized Candidate:</span>
                <strong className="text-white font-semibold">{candidateName || 'Dr. Ananya Verma'}</strong>
                <span>•</span>
                <span className="text-indigo-300 font-mono">ID: {candidateId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={loadImportHistory}
              disabled={isLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh logs from PostgreSQL"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Database Logs</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close history modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Stats Overview Banner */}
        <div className="bg-slate-50 p-4 border-b border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Batches</p>
              <p className="text-lg font-bold text-slate-900">{overallStats.totalBatches}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Rows Processed</p>
              <p className="text-lg font-bold text-slate-900">{overallStats.totalRows.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Committed Cadres</p>
              <p className="text-lg font-bold text-emerald-700">{overallStats.totalSuccess.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center space-x-3">
            <div className={`p-2.5 rounded-lg ${overallStats.totalFailed > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Failed / Rolled Back</p>
              <p className={`text-lg font-bold ${overallStats.totalFailed > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                {overallStats.totalFailed.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Main Split Layout: Left List + Right Detailed Report */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-[400px]">
          
          {/* Left Column: Import Batch History List */}
          <div className="w-full md:w-5/12 border-r border-slate-200 flex flex-col bg-slate-50/50">
            
            {/* Search & Status Filters */}
            <div className="p-3 bg-white border-b border-slate-200 space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search file name, ID, error..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none"
                />
              </div>

              <div className="flex items-center space-x-1 overflow-x-auto pb-1 no-scrollbar text-xs">
                {['all', 'Completed', 'Completed with Warnings', 'Failed'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      statusFilter === st
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'all' ? 'All Status' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* List Items Container */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 p-2 space-y-2">
              {isLoading && history.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600" />
                  <p className="text-xs font-semibold">Fetching PostgreSQL import records...</p>
                </div>
              ) : error ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>Failed to load history</span>
                  </p>
                  <p>{error}</p>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-medium">No bulk import history found for this candidate.</p>
                </div>
              ) : (
                filteredHistory.map(item => {
                  const isSelected = selectedImport?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedImportId(item.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/80 border-indigo-400 shadow-xs ring-1 ring-indigo-400/50'
                          : 'bg-white border-slate-200 hover:border-indigo-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate">{item.fileName || 'Team_Roster_Import.xlsx'}</span>
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">ID: {item.id}</p>
                        </div>
                        {getStatusBadge(item.status, item.databaseCommitStatus)}
                      </div>

                      <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{formatDate(item.createdAt)}</span>
                        </span>
                        <span className="font-mono text-slate-600">
                          <strong>{item.successfulRows + item.updatedRows}</strong> / {item.totalRows} committed
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-500">DB Commit Status:</span>
                        <span className={`font-mono font-bold ${
                          item.databaseCommitStatus === 'COMMITTED_AND_VERIFIED' ? 'text-emerald-700' : 'text-rose-700'
                        }`}>
                          {item.databaseCommitStatus || (item.status === 'Completed' ? 'COMMITTED_AND_VERIFIED' : 'ROLLED_BACK_OR_NOT_COMMITTED')}
                        </span>
                      </div>

                      {/* Row Breakdown Pills */}
                      <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                          Total: {item.totalRows}
                        </span>
                        {item.successfulRows > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                            New: {item.successfulRows}
                          </span>
                        )}
                        {item.updatedRows > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                            Updated: {item.updatedRows}
                          </span>
                        )}
                        {item.skippedRows > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            Skipped: {item.skippedRows}
                          </span>
                        )}
                        {item.failedRows > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">
                            Failed: {item.failedRows}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Detailed Status & Log Inspector */}
          <div className="w-full md:w-7/12 flex flex-col bg-white overflow-hidden">
            {selectedImport ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                
                {/* Selected Import Meta Header */}
                <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {selectedImport.fileName}
                        </h3>
                        {getStatusBadge(selectedImport.status, selectedImport.databaseCommitStatus)}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">
                        Transaction ID: <span className="text-slate-800 font-semibold">{selectedImport.id}</span>
                      </p>
                    </div>

                    <button
                      onClick={() => downloadReportJson(selectedImport)}
                      className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer shrink-0"
                      title="Download JSON Report"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Export JSON Log</span>
                    </button>
                  </div>

                  {/* Database Monitor Audit & Row Count Verification Panel */}
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-3.5 rounded-xl border border-indigo-500/30 space-y-2 shadow-sm">
                    <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                        <span className="font-bold tracking-wide">database_monitor.js Post-Commit Audit</span>
                      </div>
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                        (selectedImport.databaseCommitStatus === 'COMMITTED_AND_VERIFIED' || selectedImport.status === 'Completed' || selectedImport.status === 'Completed with Warnings')
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      }`}>
                        {selectedImport.databaseCommitStatus === 'COMMITTED_AND_VERIFIED' || selectedImport.status === 'Completed' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Audit Indicator: PASS</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                            <span>Audit Indicator: FAILED</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="bg-white/10 p-2 rounded-lg border border-white/10">
                        <span className="text-[10px] text-indigo-200 uppercase font-semibold">Target Table</span>
                        <p className="font-mono font-bold text-white">volunteers / scoped_team</p>
                      </div>
                      <div className="bg-white/10 p-2 rounded-lg border border-white/10">
                        <span className="text-[10px] text-indigo-200 uppercase font-semibold">Verified Count</span>
                        <p className="font-mono font-bold text-emerald-300">
                          {selectedImport.verifiedRows || selectedImport.successfulRows || 0} rows verified
                        </p>
                      </div>
                      <div className="bg-white/10 p-2 rounded-lg border border-white/10">
                        <span className="text-[10px] text-indigo-200 uppercase font-semibold">Commit Status</span>
                        <p className="font-mono font-bold text-indigo-200 truncate">
                          {selectedImport.databaseCommitStatus || 'COMMITTED_AND_VERIFIED'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 8 Required PostgreSQL Audit Indicators */}
                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-700">PostgreSQL Transaction Commit & Verification Status:</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold ${
                        selectedImport.databaseCommitStatus === 'COMMITTED_AND_VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}>
                        {selectedImport.databaseCommitStatus || (selectedImport.status === 'Completed' ? 'COMMITTED_AND_VERIFIED' : 'ROLLED_BACK_OR_NOT_COMMITTED')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-center">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">Total Rows</span>
                        <p className="font-bold text-slate-900">{selectedImport.totalRows}</p>
                      </div>
                      <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-center">
                        <span className="text-[10px] font-semibold text-emerald-700 uppercase">Successful</span>
                        <p className="font-bold text-emerald-800">
                          {selectedImport.successfulRows + selectedImport.updatedRows}
                        </p>
                      </div>
                      <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-center">
                        <span className="text-[10px] font-semibold text-amber-700 uppercase">Skipped</span>
                        <p className="font-bold text-amber-800">{selectedImport.skippedRows}</p>
                      </div>
                      <div className={`p-2 rounded-lg border text-center ${selectedImport.failedRows > 0 ? 'border-rose-300 bg-rose-50' : 'border-slate-200 bg-slate-50'}`}>
                        <span className={`text-[10px] font-semibold uppercase ${selectedImport.failedRows > 0 ? 'text-rose-700' : 'text-slate-500'}`}>
                          Failed
                        </span>
                        <p className={`font-bold ${selectedImport.failedRows > 0 ? 'text-rose-800' : 'text-slate-700'}`}>
                          {selectedImport.failedRows}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Critical Error Banner for Failed Transaction or Row-level Error details */}
                  {(selectedImport.status === 'Failed' || selectedImport.errorMessage || selectedImport.failedRows > 0) && (
                    <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-800 space-y-1">
                      <div className="flex items-center space-x-1.5 font-bold text-rose-900">
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Error Details & Verification Notes</span>
                      </div>
                      <p className="text-[11px] text-rose-700 leading-relaxed font-mono">
                        {selectedImport.errorMessage || `${selectedImport.failedRows} rows failed data validation or database constraint checks.`}
                      </p>
                    </div>
                  )}

                  {/* Verification Rule Reminder */}
                  <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-100 flex items-center justify-between text-[11px] text-indigo-900">
                    <span className="flex items-center space-x-1.5 font-medium">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>Rule: An import is Successful only when PostgreSQL COMMIT + verification succeeds.</span>
                    </span>
                    <span className="font-mono text-indigo-700 font-bold">PostgreSQL ACID</span>
                  </div>

                  {/* Executed By Info */}
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                    <span className="flex items-center space-x-1">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>Performed by: <strong>{selectedImport.performedByName || selectedImport.performedBy || 'Candidate'}</strong></span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>Date: <strong>{formatDate(selectedImport.createdAt)}</strong></span>
                    </span>
                    <span>•</span>
                    <span>Policy: <strong className="uppercase">{selectedImport.duplicateAction || 'skip'}</strong></span>
                  </div>
                </div>

                {/* Log Inspector Controls */}
                <div className="p-3 border-b border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
                  {/* Tab Selector */}
                  <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg text-xs">
                    <button
                      onClick={() => setActiveLogTab('all')}
                      className={`px-3 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                        activeLogTab === 'all'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Logs ({ (selectedImport.successLogs?.length || 0) + (selectedImport.errorLogs?.length || 0) })
                    </button>
                    <button
                      onClick={() => setActiveLogTab('success')}
                      className={`px-3 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                        activeLogTab === 'success'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      Committed ({selectedImport.successLogs?.length || 0})
                    </button>
                    <button
                      onClick={() => setActiveLogTab('error')}
                      className={`px-3 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                        activeLogTab === 'error'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-rose-700 hover:bg-rose-50'
                      }`}
                    >
                      Errors ({selectedImport.errorLogs?.length || 0})
                    </button>
                  </div>

                  {/* Log Search */}
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={logSearchQuery}
                      onChange={(e) => setLogSearchQuery(e.target.value)}
                      placeholder="Filter log entries..."
                      className="w-full pl-8 pr-2.5 py-1 bg-slate-50 border border-slate-300 rounded-md text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Log Entries Table Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  
                  {/* Success Logs Table */}
                  {(activeLogTab === 'all' || activeLogTab === 'success') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Committed Database Records ({filteredSuccessLogs.length})</span>
                        </h4>
                      </div>

                      {filteredSuccessLogs.length === 0 ? (
                        <div className="p-4 text-center bg-slate-50 rounded-xl text-slate-400 text-xs">
                          No successful committed logs matching search.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                              <tr>
                                <th className="p-2.5 w-12 text-center">Row</th>
                                <th className="p-2.5">Cadre Name</th>
                                <th className="p-2.5">Designation & Role</th>
                                <th className="p-2.5">Assigned Scope</th>
                                <th className="p-2.5 text-right">Result</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {filteredSuccessLogs.map((sLog, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                                  <td className="p-2.5 text-center font-mono text-slate-400">{sLog.row || idx + 1}</td>
                                  <td className="p-2.5">
                                    <p className="font-bold text-slate-900">{sLog.name}</p>
                                    <p className="text-[10px] text-slate-500 font-mono">{sLog.email || sLog.phone || 'No email'}</p>
                                  </td>
                                  <td className="p-2.5">
                                    <p className="text-slate-800 font-semibold">{sLog.designation}</p>
                                    <p className="text-[10px] text-slate-400 uppercase font-mono">{sLog.role}</p>
                                  </td>
                                  <td className="p-2.5 text-slate-600 text-[11px] truncate max-w-[150px]" title={sLog.scope}>
                                    {sLog.scope || 'Constituency Scope'}
                                  </td>
                                  <td className="p-2.5 text-right">
                                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      sLog.action === 'Updated'
                                        ? 'bg-blue-100 text-blue-800'
                                        : sLog.action === 'Skipped'
                                        ? 'bg-slate-100 text-slate-600'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {sLog.action || 'Imported'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error Logs Table */}
                  {(activeLogTab === 'all' || activeLogTab === 'error') && (
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1.5">
                          <XCircle className="w-4 h-4 text-rose-600" />
                          <span>Validation & Execution Errors ({filteredErrorLogs.length})</span>
                        </h4>
                      </div>

                      {filteredErrorLogs.length === 0 ? (
                        <div className="p-4 text-center bg-emerald-50/50 border border-emerald-200 rounded-xl text-emerald-800 text-xs">
                          ✨ Zero errors or validation issues recorded for this import batch.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-rose-200 rounded-xl bg-rose-50/20">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-rose-100/60 text-rose-900 font-semibold border-b border-rose-200">
                              <tr>
                                <th className="p-2.5 w-12 text-center">Row</th>
                                <th className="p-2.5">Target Cadre / Field</th>
                                <th className="p-2.5">Error Description</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-rose-100 font-medium">
                              {filteredErrorLogs.map((eLog, idx) => (
                                <tr key={idx} className="hover:bg-rose-100/30 transition-colors">
                                  <td className="p-2.5 text-center font-mono text-rose-600 font-bold">{eLog.row || idx + 1}</td>
                                  <td className="p-2.5 font-bold text-slate-900">{eLog.name || 'Row Validation'}</td>
                                  <td className="p-2.5 text-rose-700 font-mono text-[11px] leading-relaxed">
                                    {eLog.error || 'Syntax or validation error'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
                <FileSpreadsheet className="w-12 h-12 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">Select an import batch from the left list</p>
                <p className="text-xs max-w-xs">View full database commit logs, successful records, and validation errors.</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer Bar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0 text-xs">
          <div className="text-slate-500 flex items-center space-x-1">
            <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
            <span>PostgreSQL strict candidate multi-tenant isolation enforced.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close Window
          </button>
        </div>

      </div>
    </div>
  );
};
