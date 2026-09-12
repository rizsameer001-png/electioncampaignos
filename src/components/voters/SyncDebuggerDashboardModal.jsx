import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  Trash2,
  CheckCircle2,
  XCircle,
  Database,
  ShieldAlert,
  Code,
  Edit3,
  Save,
  Download,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  X,
  HelpCircle,
  Clock,
  Sparkles,
  Server,
  Zap
} from 'lucide-react';
import {
  getPendingSyncQueue,
  retryPendingSyncItem,
  retryAllPendingSync,
  discardPendingSyncItem,
  updatePendingSyncItem
} from '../../services/voterService';

export default function SyncDebuggerDashboardModal({ isOpen, onClose, onSuccessSync }) {
  const [queue, setQueue] = useState([]);
  const [retryingId, setRetryingId] = useState(null);
  const [retryingAll, setRetryingAll] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | '409' | '422' | '403'
  const [expandedPayloadId, setExpandedPayloadId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [actionNotice, setActionNotice] = useState(null);

  // Load items
  const reloadQueue = () => {
    const items = getPendingSyncQueue();
    setQueue(items);
  };

  useEffect(() => {
    if (isOpen) {
      reloadQueue();
    }
  }, [isOpen]);

  // Listen to external queue updates
  useEffect(() => {
    const handleQueueUpdate = () => {
      reloadQueue();
    };
    window.addEventListener('voter_sync_queue_updated', handleQueueUpdate);
    return () => window.removeEventListener('voter_sync_queue_updated', handleQueueUpdate);
  }, []);

  // Filtered queue items
  const filteredQueue = useMemo(() => {
    return queue.filter(item => {
      const matchSearch =
        !searchFilter ||
        item.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        item.epic_No.toLowerCase().includes(searchFilter.toLowerCase()) ||
        item.errorMessage.toLowerCase().includes(searchFilter.toLowerCase()) ||
        item.voterId.toLowerCase().includes(searchFilter.toLowerCase());

      const matchStatus =
        statusFilter === 'ALL' ||
        String(item.httpStatus) === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [queue, searchFilter, statusFilter]);

  // Retry single item
  const handleRetryItem = async (id) => {
    setRetryingId(id);
    setActionNotice(null);
    try {
      const result = await retryPendingSyncItem(id);
      reloadQueue();
      if (result.success) {
        setActionNotice({ type: 'success', message: result.message });
        if (onSuccessSync) onSuccessSync();
      } else {
        setActionNotice({ type: 'error', message: result.message });
      }
    } catch (err) {
      setActionNotice({ type: 'error', message: `Sync retry failed: ${err.message}` });
    } finally {
      setRetryingId(null);
    }
  };

  // Retry all items
  const handleRetryAll = async () => {
    setRetryingAll(true);
    setActionNotice(null);
    try {
      const result = await retryAllPendingSync();
      reloadQueue();
      if (result.succeeded > 0) {
        setActionNotice({
          type: result.failed === 0 ? 'success' : 'warning',
          message: `Synced ${result.succeeded} of ${result.total} items successfully. ${result.failed} items still have unresolved validation constraints.`
        });
        if (onSuccessSync) onSuccessSync();
      } else {
        setActionNotice({
          type: 'error',
          message: `All ${result.total} items failed cloud database validation. Resolve constraint errors below before retrying.`
        });
      }
    } catch (err) {
      setActionNotice({ type: 'error', message: `Retry all error: ${err.message}` });
    } finally {
      setRetryingAll(false);
    }
  };

  // Discard item
  const handleDiscard = (id, name) => {
    if (window.confirm(`Discard pending sync change for '${name}'? This will remove it from the cloud sync queue.`)) {
      discardPendingSyncItem(id);
      reloadQueue();
      setActionNotice({ type: 'info', message: `Removed '${name}' from pending sync queue.` });
    }
  };

  // Start inline editing
  const handleStartEdit = (item) => {
    setEditingItemId(item.id);
    setEditForm({
      name: item.payload.name || item.name,
      epic_No: item.payload.epic_No || item.epic_No,
      age: item.payload.age || 18,
      gender: item.payload.gender || 'Male',
      phone: item.payload.phone || '',
      ward: item.payload.ward || item.ward,
      booth_number: item.payload.booth_number || item.booth_number,
      assembly_name: item.payload.assembly_name || item.assembly_name || 'Varanasi Cantt Assembly (AC-388)',
      support_likelihood: item.payload.support_likelihood || 'Undecided'
    });
  };

  // Save inline edit
  const handleSaveEdit = async (id) => {
    updatePendingSyncItem(id, editForm);
    setEditingItemId(null);
    reloadQueue();
    setActionNotice({
      type: 'info',
      message: `Updated parameters for item ${id}. Click 'Retry Push' to validate against PostgreSQL.`
    });
  };

  // Export JSON diagnostic report
  const handleExportDiagnostics = () => {
    const report = {
      timestamp: new Date().toISOString(),
      environment: 'PostgreSQL Cloud Production',
      syncQueueLength: queue.length,
      failingItems: queue,
      clientSession: {
        agent: navigator.userAgent,
        authStatus: 'Active'
      }
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voter-cloud-sync-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Cloud Database Sync & Error Debugging Dashboard
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                  {queue.length} Pending Errors
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Surfaces transaction rejections, schema constraint failures, and multi-tenant access blocks when writing to PostgreSQL.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportDiagnostics}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
              title="Download diagnostic dump"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Log</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Database Live Health Status Strip */}
        <div className="px-6 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between text-xs gap-3">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-slate-300 font-medium">PostgreSQL Server:</span>
              <span className="text-emerald-300 font-bold">ONLINE (Pool Ready)</span>
            </div>
            <div className="hidden sm:flex items-center space-x-1 text-slate-400">
              <Server className="w-3.5 h-3.5" />
              <span>Tables: <strong className="text-slate-200">voters, canvass_logs, electoral_booths</strong></span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-slate-400">Sync Pipeline:</span>
            <span className="bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded border border-rose-500/40 font-mono text-[11px]">
              {queue.length} BLOCKED MUTATIONS
            </span>
          </div>
        </div>

        {/* Action Notice Banner */}
        {actionNotice && (
          <div
            className={`px-6 py-2.5 text-xs font-medium flex items-center justify-between ${
              actionNotice.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : actionNotice.type === 'warning'
                ? 'bg-amber-50 text-amber-800 border-b border-amber-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <div className="flex items-center space-x-2">
              {actionNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              )}
              <span>{actionNotice.message}</span>
            </div>
            <button
              onClick={() => setActionNotice(null)}
              className="text-slate-400 hover:text-slate-600 ml-4"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Control & Filter Toolbar */}
        <div className="p-4 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[240px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search error message, voter name, or EPIC..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
            </div>
            <div className="flex items-center space-x-1 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="ALL">All Error Codes ({queue.length})</option>
                <option value="409">409 Conflict (Duplicates)</option>
                <option value="422">422 Unprocessable (Validation)</option>
                <option value="403">403 Forbidden (RBAC)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRetryAll}
              disabled={retryingAll || queue.length === 0}
              className="inline-flex items-center space-x-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retryingAll ? 'animate-spin' : ''}`} />
              <span>{retryingAll ? 'Pushing to DB...' : `Retry All (${queue.length})`}</span>
            </button>
          </div>
        </div>

        {/* Error Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
          {filteredQueue.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">All Changes Fully Synchronized!</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                There are no pending database transaction errors in the queue. All voter records and canvass updates are 1:1 aligned with the cloud PostgreSQL database.
              </p>
            </div>
          ) : (
            filteredQueue.map((item, index) => {
              const isRetrying = retryingId === item.id;
              const isPayloadOpen = expandedPayloadId === item.id;
              const isEditing = editingItemId === item.id;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all overflow-hidden"
                >
                  {/* Card Header Strip */}
                  <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {item.epic_No}
                          </span>
                          <span className="text-xs text-slate-400">ID: {item.voterId}</span>
                        </div>
                        <div className="text-xs text-slate-500 flex items-center space-x-3 mt-0.5">
                          <span>Booth: <strong>#{item.booth_number}</strong> ({item.booth_id})</span>
                          <span>•</span>
                          <span>Ward: <strong>{item.ward}</strong></span>
                          <span>•</span>
                          <span>Assembly: <strong>{item.assembly_name}</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          item.httpStatus === 409
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : item.httpStatus === 422
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-purple-100 text-purple-800 border border-purple-200'
                        }`}
                      >
                        HTTP {item.httpStatus}: {item.errorCode}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>Failed {item.attemptCount || 1}x</span>
                      </span>
                    </div>
                  </div>

                  {/* Specific Error Message Banner */}
                  <div className="p-4 bg-rose-50/40 border-b border-rose-100 flex items-start space-x-3">
                    <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs font-bold text-rose-900 font-mono">
                        {item.errorMessage}
                      </div>
                      <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                        <strong className="text-slate-900">Diagnosis:</strong> {item.diagnosisHint}
                      </p>
                      {item.suggestedFix && (
                        <div className="mt-2 text-xs bg-white/80 p-2 rounded-lg border border-rose-200/60 text-slate-800 flex items-center space-x-2">
                          <Zap className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                          <span><strong>Recommended Solution:</strong> {item.suggestedFix}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* In-line Edit Resolver (if active) */}
                  {isEditing && (
                    <div className="p-5 bg-amber-50/50 border-b border-amber-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Edit3 className="w-4 h-4 text-amber-700" />
                          <h5 className="text-xs font-bold text-amber-900">
                            Inline Conflict Resolution Editor — Rectify Database Inconsistencies
                          </h5>
                        </div>
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-600 font-medium mb-1">Constituent Name</label>
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-1">
                            EPIC Number {item.httpStatus === 409 && <span className="text-rose-600">*</span>}
                          </label>
                          <input
                            type="text"
                            value={editForm.epic_No}
                            onChange={(e) => setEditForm({ ...editForm, epic_No: e.target.value })}
                            className={`w-full px-2.5 py-1.5 border rounded-lg bg-white font-mono ${
                              item.httpStatus === 409 ? 'border-amber-500 ring-2 ring-amber-400/20' : 'border-slate-300'
                            }`}
                            placeholder="e.g. UP/01/042/98125"
                          />
                          {item.httpStatus === 409 && (
                            <span className="text-[10px] text-amber-700 mt-0.5 block">
                              Change duplicate suffix to resolve 409 conflict
                            </span>
                          )}
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-1">
                            Voting Age {item.httpStatus === 422 && <span className="text-rose-600">*</span>}
                          </label>
                          <input
                            type="number"
                            min="18"
                            max="110"
                            value={editForm.age}
                            onChange={(e) => setEditForm({ ...editForm, age: parseInt(e.target.value, 10) || 18 })}
                            className={`w-full px-2.5 py-1.5 border rounded-lg bg-white ${
                              item.httpStatus === 422 ? 'border-amber-500 ring-2 ring-amber-400/20 font-bold text-emerald-700' : 'border-slate-300'
                            }`}
                          />
                          {item.httpStatus === 422 && (
                            <span className="text-[10px] text-emerald-700 mt-0.5 block font-medium">
                              Set to 18+ to satisfy Article 326 validation
                            </span>
                          )}
                        </div>
                        <div>
                          <label className="block text-slate-600 font-medium mb-1">
                            Assembly / Constituency {item.httpStatus === 403 && <span className="text-rose-600">*</span>}
                          </label>
                          <select
                            value={editForm.assembly_name}
                            onChange={(e) => setEditForm({ ...editForm, assembly_name: e.target.value })}
                            className={`w-full px-2.5 py-1.5 border rounded-lg bg-white ${
                              item.httpStatus === 403 ? 'border-amber-500 ring-2 ring-amber-400/20' : 'border-slate-300'
                            }`}
                          >
                            <option value="Varanasi Cantt Assembly (AC-388)">Varanasi Cantt (AC-388) [Authorized]</option>
                            <option value="Varanasi South Assembly (AC-389)">Varanasi South (AC-389)</option>
                            <option value="Varanasi North Assembly (AC-390)">Varanasi North (AC-390)</option>
                          </select>
                          {item.httpStatus === 403 && (
                            <span className="text-[10px] text-indigo-700 mt-0.5 block">
                              Reassign to AC-388 to clear 403 boundary block
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end space-x-2">
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="px-3 py-1 text-xs border border-slate-300 rounded-lg text-slate-600 hover:bg-white"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleSaveEdit(item.id)}
                          className="inline-flex items-center space-x-1.5 px-3 py-1 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Modifications</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Raw Server Payload & Traceback Accordion */}
                  {isPayloadOpen && (
                    <div className="p-4 bg-slate-900 text-slate-200 border-b border-slate-800 text-xs font-mono">
                      <div className="flex items-center justify-between text-slate-400 mb-2">
                        <span>Raw JSON Mutation Payload sent to POST /api/voters:</span>
                        <span className="text-slate-500">Operation: {item.operation}</span>
                      </div>
                      <pre className="p-3 bg-slate-950 rounded-lg text-emerald-400 overflow-x-auto text-[11px] leading-snug">
                        {JSON.stringify(item.payload, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Actions Strip */}
                  <div className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setExpandedPayloadId(isPayloadOpen ? null : item.id)}
                        className="inline-flex items-center space-x-1 text-xs text-slate-600 hover:text-slate-900 font-medium px-2 py-1 rounded hover:bg-slate-100"
                      >
                        <Code className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isPayloadOpen ? 'Hide Payload' : 'View Payload & Traceback'}</span>
                        {isPayloadOpen ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
                      </button>

                      {!isEditing && (
                        <button
                          onClick={() => handleStartEdit(item)}
                          className="inline-flex items-center space-x-1 text-xs text-indigo-700 hover:text-indigo-900 font-medium px-2.5 py-1 rounded-lg hover:bg-indigo-50 border border-indigo-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Inline Fix / Resolve Conflict</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleDiscard(item.id, item.name)}
                        className="inline-flex items-center space-x-1 text-xs text-rose-600 hover:text-rose-800 font-medium px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Discard changes from queue"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Discard</span>
                      </button>

                      <button
                        onClick={() => handleRetryItem(item.id)}
                        disabled={isRetrying}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-sm"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                        <span>{isRetrying ? 'Retrying Push...' : 'Retry Push to Cloud DB'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Changes persist locally in offline queue until cloud PostgreSQL transaction confirms commit.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors"
          >
            Close Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
