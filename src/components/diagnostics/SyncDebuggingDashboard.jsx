import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code,
  Copy,
  Database,
  ExternalLink,
  FileCode,
  HelpCircle,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  Wrench,
  X,
  Zap
} from 'lucide-react';
import {
  checkGlobalSyncStatus,
  fetchDatabaseHealth,
  pushCandidateToDatabase,
  batchSyncRecords,
  diagnosePendingItems,
  getStoredSyncErrors,
  recordSyncError,
  clearStoredSyncError,
  clearAllStoredSyncErrors,
  seedTestProblematicPendingItems,
  markLeadAsSyncedInStorage
} from '../../services/diagnosticService.js';

export const SyncDebuggingDashboard = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [testingItem, setTestingItem] = useState(null);
  const [pushingAll, setPushingAll] = useState(false);
  const [dbHealth, setDbHealth] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [storedErrors, setStoredErrors] = useState({});
  const [diagnosticResults, setDiagnosticResults] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'failed' | 'pending' | 'resolved'
  const [expandedPayloadId, setExpandedPayloadId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [toastNotification, setToastNotification] = useState(null);

  // Editable drafts for inline fixing
  const [itemDrafts, setItemDrafts] = useState({});

  const showToast = (message, type = 'info') => {
    setToastNotification({ message, type });
    setTimeout(() => setToastNotification(null), 4000);
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [health, status] = await Promise.all([
        fetchDatabaseHealth(),
        checkGlobalSyncStatus()
      ]);
      setDbHealth(health);
      setSyncStatus(status);

      const errs = getStoredSyncErrors();
      setStoredErrors(errs);

      // Pre-fill edit drafts for all pending changes
      const drafts = {};
      (status.unsyncedPendingChanges || []).forEach(item => {
        const key = item.id || item.email || item.title;
        drafts[key] = {
          name: item.raw?.name || item.raw?.candidateName || item.title || '',
          email: item.raw?.email || item.email || '',
          phone: item.raw?.phone || item.raw?.whatsapp || '',
          constituency: item.raw?.constituency || item.raw?.constituencyName || item.raw?.assemblyConstituency || '',
          state: item.raw?.state || 'Uttar Pradesh',
          party: item.raw?.party || item.raw?.partyAffiliation || 'Independent',
          role: 'candidate',
          status: 'active'
        };
      });
      setItemDrafts(drafts);

      // Run live diagnostic dry-run if there are pending changes
      if (status.unsyncedPendingChanges && status.unsyncedPendingChanges.length > 0) {
        const payloadToDiagnose = status.unsyncedPendingChanges.map(item => ({
          id: item.id,
          name: item.raw?.name || item.raw?.candidateName || item.title,
          email: item.raw?.email || item.email,
          phone: item.raw?.phone || item.raw?.whatsapp,
          constituency: item.raw?.constituency || item.raw?.constituencyName,
          state: item.raw?.state || 'Uttar Pradesh',
          party: item.raw?.party || 'Independent',
          source: item.source
        }));
        const diag = await diagnosePendingItems(payloadToDiagnose);
        setDiagnosticResults(diag);
      }
    } catch (err) {
      console.error('Error loading sync debugger data:', err);
      showToast(`Error checking sync: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAllData();
    }
  }, [isOpen]);

  // Listen for background updates
  useEffect(() => {
    const handleErrorsUpdate = () => {
      setStoredErrors(getStoredSyncErrors());
    };
    window.addEventListener('campaign_os_sync_errors_updated', handleErrorsUpdate);
    window.addEventListener('campaign_os_candidate_submitted', loadAllData);
    return () => {
      window.removeEventListener('campaign_os_sync_errors_updated', handleErrorsUpdate);
      window.removeEventListener('campaign_os_candidate_submitted', loadAllData);
    };
  }, []);

  if (!isOpen) return null;

  // Combine unsynced pending changes and stored errors
  const pendingItems = syncStatus?.unsyncedPendingChanges || [];
  
  // Create unified items list with error mappings
  const combinedItems = pendingItems.map(item => {
    const key = (item.email || item.raw?.name || item.title || item.id || '').toLowerCase().trim();
    const storedError = storedErrors[key] || Object.values(storedErrors).find(e => 
      (e.email && e.email.toLowerCase() === (item.email || '').toLowerCase()) ||
      (e.title && e.title.toLowerCase() === (item.title || '').toLowerCase()) ||
      e.itemId === item.id
    );

    const diagnosticItem = diagnosticResults?.results?.find(r => 
      r.id === item.id || (r.item?.email && r.item?.email === item.email)
    );

    const isFailing = Boolean(storedError || (diagnosticItem && !diagnosticItem.isValid));

    return {
      ...item,
      key,
      isFailing,
      storedError,
      diagnosticItem,
      primaryError: storedError?.error || diagnosticItem?.errors?.[0]?.message || (isFailing ? 'Push to database failed' : null),
      errorCode: storedError?.errorCode || diagnosticItem?.errors?.[0]?.code || 'SYNC_ERROR',
      failingField: storedError?.failingField || diagnosticItem?.errors?.[0]?.field || null,
      resolutionGuide: storedError?.resolutionGuide || diagnosticItem?.errors?.[0]?.guidance || 'Inspect field formatting and database schema requirements.'
    };
  });

  const failingCount = combinedItems.filter(i => i.isFailing).length;
  const pendingCount = combinedItems.length;

  // Filter items
  const filteredItems = combinedItems.filter(item => {
    if (filterType === 'failed' && !item.isFailing) return false;
    if (filterType === 'pending' && item.isFailing) return false;
    
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (item.title || '').toLowerCase().includes(term) ||
      (item.email || '').toLowerCase().includes(term) ||
      (item.primaryError || '').toLowerCase().includes(term) ||
      (item.errorCode || '').toLowerCase().includes(term) ||
      (item.source || '').toLowerCase().includes(term)
    );
  });

  // Handle draft field change
  const handleDraftChange = (itemKey, field, value) => {
    setItemDrafts(prev => ({
      ...prev,
      [itemKey]: {
        ...prev[itemKey],
        [field]: value
      }
    }));
  };

  // Quick auto-fix actions
  const applyQuickFix = (itemKey, type) => {
    const current = itemDrafts[itemKey] || {};
    if (type === 'generate_email') {
      const baseName = (current.name || 'candidate').toLowerCase().replace(/[^a-z0-9]/g, '.');
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      handleDraftChange(itemKey, 'email', `${baseName}${randomSuffix}@campaign.in`);
      showToast('Generated valid email address for candidate!', 'success');
    } else if (type === 'format_phone') {
      const raw = current.phone || '';
      const digits = raw.replace(/\D/g, '');
      const validDigits = digits.length >= 10 ? digits.slice(-10) : '98765' + Math.floor(10000 + Math.random() * 90000);
      handleDraftChange(itemKey, 'phone', `+91 ${validDigits.slice(0, 5)} ${validDigits.slice(5)}`);
      showToast('Formatted phone to valid 10-digit Indian mobile standard!', 'success');
    } else if (type === 'set_constituency') {
      handleDraftChange(itemKey, 'constituency', 'Varanasi Cantt.');
      handleDraftChange(itemKey, 'state', 'Uttar Pradesh');
      showToast('Assigned constituency to Varanasi Cantt. (UP)', 'success');
    }
  };

  // Push single item with live draft values
  const handlePushItem = async (item) => {
    const itemKey = item.id || item.email || item.title;
    const draft = itemDrafts[itemKey] || {
      name: item.raw?.name || item.title,
      email: item.raw?.email || item.email,
      phone: item.raw?.phone,
      constituency: item.raw?.constituency,
      state: item.raw?.state || 'Uttar Pradesh',
      party: item.raw?.party || 'Independent'
    };

    setTestingItem(item.id);
    try {
      const payload = {
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
        constituency: draft.constituency,
        state: draft.state || 'Uttar Pradesh',
        party: draft.party || 'Independent',
        role: 'candidate',
        status: 'active'
      };

      const res = await pushCandidateToDatabase(payload);

      if (res.success) {
        // Mark as synced locally
        markLeadAsSyncedInStorage(payload.email || payload.name || item.id);
        clearStoredSyncError(item.key);
        clearStoredSyncError(payload.email);
        showToast(`Successfully synced "${payload.name}" to Cloud PostgreSQL!`, 'success');
        
        // Notify other components
        window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
        window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted'));
        await loadAllData();
      } else {
        showToast(`Sync rejected: ${res.error}`, 'error');
        // Refresh local error state
        setStoredErrors(getStoredSyncErrors());
      }
    } catch (err) {
      showToast(`Push failed: ${err.message}`, 'error');
    } finally {
      setTestingItem(null);
    }
  };

  // Push all valid items
  const handlePushAll = async () => {
    setPushingAll(true);
    try {
      const itemsToSync = combinedItems.map(item => {
        const itemKey = item.id || item.email || item.title;
        const draft = itemDrafts[itemKey] || {};
        return {
          name: draft.name || item.raw?.name || item.title,
          email: draft.email || item.raw?.email || item.email,
          phone: draft.phone || item.raw?.phone,
          constituency: draft.constituency || item.raw?.constituency,
          state: draft.state || item.raw?.state || 'Uttar Pradesh',
          party: draft.party || item.raw?.party || 'Independent',
          role: 'candidate',
          status: 'active'
        };
      });

      const res = await batchSyncRecords(itemsToSync);

      if (res.syncedCount > 0) {
        showToast(`Batch sync: ${res.syncedCount} record(s) written to Cloud DB!`, 'success');
        window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
        window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted'));
      }
      
      if (res.failed && res.failed.length > 0) {
        showToast(`${res.failed.length} record(s) failed validation. See specific errors below.`, 'warning');
      }

      await loadAllData();
    } catch (err) {
      showToast(`Batch sync encountered error: ${err.message}`, 'error');
    } finally {
      setPushingAll(false);
    }
  };

  // Seed the 3 test failing items so the user can easily observe the debugger in action
  const handleLoadTestFailingItems = () => {
    const seeded = seedTestProblematicPendingItems();
    showToast(`Loaded ${seeded.length} test records with realistic sync error scenarios!`, 'info');
    loadAllData();
  };

  // Copy diagnostic report
  const handleCopyReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      databaseHealth: dbHealth,
      syncOverview: {
        totalPending: pendingCount,
        totalFailing: failingCount,
        databaseConnected: dbHealth?.database?.connected
      },
      itemsAudit: combinedItems.map(item => ({
        id: item.id,
        title: item.title,
        email: item.email,
        source: item.source,
        isFailing: item.isFailing,
        errorCode: item.errorCode,
        errorMessage: item.primaryError,
        failingField: item.failingField,
        resolutionGuide: item.resolutionGuide,
        draft: itemDrafts[item.id || item.email || item.title]
      }))
    };

    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopiedKey('report');
    setTimeout(() => setCopiedKey(null), 2500);
    showToast('Diagnostic report copied to clipboard!', 'success');
  };

  return (
    <div
      id="sync-debugging-dashboard-modal"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Top Notification Toast */}
        {toastNotification && (
          <div
            className={`px-4 py-2.5 text-xs font-bold flex items-center justify-between transition-all ${
              toastNotification.type === 'success'
                ? 'bg-emerald-600 text-white'
                : toastNotification.type === 'error'
                ? 'bg-rose-600 text-white'
                : toastNotification.type === 'warning'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-blue-600 text-white'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4" />
              <span>{toastNotification.message}</span>
            </div>
            <button
              onClick={() => setToastNotification(null)}
              className="text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 bg-linear-to-r from-slate-50 via-white to-blue-50/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    Sync Error Debugging Dashboard
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 uppercase tracking-wider">
                    Cloud PostgreSQL
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inspect the specific error messages returned when pushing pending browser changes to the Cloud database.
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                id="refresh-sync-debugger-btn"
                onClick={loadAllData}
                disabled={loading}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 cursor-pointer"
                title="Refresh Diagnostics"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
              </button>

              <button
                onClick={handleCopyReport}
                className="px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                title="Copy Full Diagnostic Audit to Clipboard"
              >
                {copiedKey === 'report' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span className="hidden sm:inline">Export Report</span>
                  </>
                )}
              </button>

              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Database Health & Stat Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3 border-t border-slate-200/70">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Database Target
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbHealth?.database?.connected ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
                  }`}
                />
                <span className="text-xs font-bold text-slate-800 truncate">
                  {dbHealth?.database?.connected ? 'Neon PostgreSQL (Connected)' : 'Database Offline'}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                {dbHealth?.frontendToApiLatencyMs || 0}ms round-trip latency
              </span>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Failed Sync Items
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className="text-base font-black text-rose-600 leading-none">
                  {failingCount}
                </span>
                <span className="text-xs font-semibold text-rose-700">
                  {failingCount === 1 ? 'Error Detected' : 'Errors Detected'}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Requires validation correction
              </span>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Pending Browser Changes
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className="text-base font-black text-amber-600 leading-none">
                  {pendingCount}
                </span>
                <span className="text-xs font-semibold text-amber-700">
                  Total in local queue
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Awaiting cloud database push
              </span>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Cloud Database Live
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className="text-base font-black text-emerald-600 leading-none">
                  {syncStatus?.manifest?.stats?.totalCandidates || dbHealth?.database?.stats?.candidates || 0}
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  Candidates Live
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                {syncStatus?.manifest?.stats?.totalUsers || dbHealth?.database?.stats?.total || 0} registered users
              </span>
            </div>
          </div>
        </div>

        {/* Toolbar & Filter Controls */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search candidate or error..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center space-x-1 bg-slate-200/70 p-0.5 rounded-xl">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({combinedItems.length})
              </button>
              <button
                onClick={() => setFilterType('failed')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  filterType === 'failed'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-rose-700 hover:bg-rose-100/60'
                }`}
              >
                Failing ({failingCount})
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleLoadTestFailingItems}
              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer"
              title="Loads 3 realistic problematic candidate records with missing email, invalid phone, and missing constituency to demonstrate specific cloud database errors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Load 3 Test Failing Items</span>
            </button>

            <button
              onClick={clearAllStoredSyncErrors}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              title="Clear stored error log cache"
            >
              Reset Errors
            </button>

            <button
              id="dashboard-push-all-btn"
              onClick={handlePushAll}
              disabled={pushingAll || combinedItems.length === 0}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-xs font-extrabold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              {pushingAll ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Pushing All...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  <span>Push All to Cloud DB</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Diagnostic Context Alert if there are errors */}
          {failingCount > 0 && (
            <div className="p-4 bg-rose-50/90 border-2 border-rose-200 rounded-2xl flex items-start space-x-3 text-xs text-rose-950">
              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="font-extrabold text-sm text-rose-900">
                  {failingCount} {failingCount === 1 ? 'Item is' : 'Items are'} Failing Cloud Database Synchronization
                </p>
                <p className="text-rose-800 leading-relaxed text-[11px]">
                  PostgreSQL enforces strict schema integrity constraints on user accounts, mobile numbers, and electoral constituencies. 
                  Review the specific server error messages returned below, use the quick fix tools or inline field editor to resolve each defect, and click <strong>"Retry Push"</strong> to commit the record to Cloud PostgreSQL.
                </p>
              </div>
            </div>
          )}

          {/* Empty State when no items exist */}
          {combinedItems.length === 0 && (
            <div className="text-center py-12 px-4 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-800 text-sm">All Records Fully Synchronized</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  There are currently no unsynced changes or error-blocked items in this browser. Local state matches the Cloud PostgreSQL database.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={handleLoadTestFailingItems}
                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs transition-colors inline-flex items-center space-x-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>Load 3 Failing Test Records to Inspect Debugger</span>
                </button>
              </div>
            </div>
          )}

          {/* Items Cards List */}
          <div className="space-y-4">
            {filteredItems.map((item, index) => {
              const itemKey = item.id || item.email || item.title;
              const draft = itemDrafts[itemKey] || {};
              const isItemTesting = testingItem === item.id;
              const isPayloadExpanded = expandedPayloadId === item.id;

              return (
                <div
                  key={item.id || item.key || index}
                  className={`rounded-2xl border transition-all ${
                    item.isFailing
                      ? 'border-rose-300 bg-linear-to-b from-rose-50/30 to-white shadow-xs'
                      : 'border-slate-200 bg-white shadow-2xs'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.isFailing
                            ? 'bg-rose-100 text-rose-600'
                            : 'bg-emerald-100 text-emerald-600'
                        }`}
                      >
                        {item.isFailing ? (
                          <AlertTriangle className="w-5 h-5" />
                        ) : (
                          <CheckCircle2 className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <h4 className="font-extrabold text-sm text-slate-900">
                            {draft.name || item.title}
                          </h4>
                          {item.isFailing ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 text-rose-800 uppercase tracking-wider">
                              Failed to Sync
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 text-amber-800 uppercase tracking-wider">
                              Pending Cloud Sync
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {item.errorCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Source: <span className="font-semibold text-slate-700">{item.source || 'Local Browser State'}</span>
                          {item.raw?.submittedAt && ` · Submitted ${new Date(item.raw.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                        </p>
                      </div>
                    </div>

                    {/* Card Top Actions */}
                    <div className="flex items-center space-x-2 self-end sm:self-auto">
                      <button
                        onClick={() => setExpandedPayloadId(isPayloadExpanded ? null : item.id)}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                      >
                        <Code className="w-3.5 h-3.5" />
                        <span>{isPayloadExpanded ? 'Hide Payload' : 'Raw JSON'}</span>
                        {isPayloadExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      <button
                        onClick={() => handlePushItem(item)}
                        disabled={isItemTesting || pushingAll}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                      >
                        {isItemTesting ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Retrying...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>Retry Push</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Specific Error Message Banner (Prominently Highlighted) */}
                  {item.isFailing && (
                    <div className="p-4 bg-rose-50/70 border-b border-rose-100 space-y-2">
                      <div className="flex items-start space-x-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center justify-between flex-wrap gap-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-rose-800">
                              Specific Cloud Database Error Message:
                            </span>
                            {item.failingField && (
                              <span className="px-2 py-0.2 rounded-md text-[10px] font-black bg-rose-200 text-rose-900">
                                Offending Field: {item.failingField}
                              </span>
                            )}
                          </div>
                          <div className="p-2 bg-white/90 border border-rose-200 rounded-xl font-mono text-xs text-rose-900 font-bold select-all leading-relaxed">
                            {item.primaryError}
                          </div>
                        </div>
                      </div>

                      {/* Plain-Language Root Cause & Actionable Guidance */}
                      <div className="ml-6 text-[11px] text-slate-700 bg-white/60 p-2.5 rounded-xl border border-rose-200/60 space-y-1">
                        <p className="font-bold text-slate-800 flex items-center space-x-1">
                          <HelpCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>How to Resolve This Failure:</span>
                        </p>
                        <p className="text-slate-600 leading-normal pl-4.5">
                          {item.resolutionGuide}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Inline Fixer Form & Quick Actions */}
                  <div className="p-4 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                        <Wrench className="w-3.5 h-3.5 text-slate-500" />
                        <span>Interactive Field Corrector (Edit and re-push directly):</span>
                      </span>

                      {/* Quick Fix Helpers */}
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        {(!draft.email || item.failingField === 'email') && (
                          <button
                            onClick={() => applyQuickFix(itemKey, 'generate_email')}
                            className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[10px] font-bold border border-blue-200 transition-colors cursor-pointer"
                          >
                            + Auto-Fill Valid Email
                          </button>
                        )}
                        {((draft.phone && draft.phone.replace(/\D/g, '').length < 10) || item.failingField === 'phone') && (
                          <button
                            onClick={() => applyQuickFix(itemKey, 'format_phone')}
                            className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-md text-[10px] font-bold border border-amber-200 transition-colors cursor-pointer"
                          >
                            + Fix to 10-Digit Mobile
                          </button>
                        )}
                        {(!draft.constituency || item.failingField === 'constituency') && (
                          <button
                            onClick={() => applyQuickFix(itemKey, 'set_constituency')}
                            className="px-2 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-md text-[10px] font-bold border border-purple-200 transition-colors cursor-pointer"
                          >
                            + Set Varanasi Cantt.
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inputs Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          value={draft.name || ''}
                          onChange={(e) => handleDraftChange(itemKey, 'name', e.target.value)}
                          placeholder="Candidate Full Name"
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs outline-hidden ${
                            !draft.name ? 'border-rose-400 bg-rose-50/50 ring-1 ring-rose-300' : 'border-slate-200 bg-slate-50/50'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Email Address * (Primary Key)
                        </label>
                        <input
                          type="email"
                          value={draft.email || ''}
                          onChange={(e) => handleDraftChange(itemKey, 'email', e.target.value)}
                          placeholder="candidate@domain.com"
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs outline-hidden ${
                            !draft.email || item.failingField === 'email'
                              ? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-300'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Phone Number * (10 Digits)
                        </label>
                        <input
                          type="text"
                          value={draft.phone || ''}
                          onChange={(e) => handleDraftChange(itemKey, 'phone', e.target.value)}
                          placeholder="+91 98765 43210"
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs outline-hidden ${
                            (draft.phone && draft.phone.replace(/\D/g, '').length < 10) || item.failingField === 'phone'
                              ? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-300'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Constituency *
                        </label>
                        <input
                          type="text"
                          value={draft.constituency || ''}
                          onChange={(e) => handleDraftChange(itemKey, 'constituency', e.target.value)}
                          placeholder="e.g. Varanasi Cantt."
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs outline-hidden ${
                            !draft.constituency || item.failingField === 'constituency'
                              ? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-300'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Expandable Raw Payload Inspector */}
                  {isPayloadExpanded && (
                    <div className="p-4 bg-slate-900 text-slate-200 border-t border-slate-200 font-mono text-[11px] space-y-2 rounded-b-2xl">
                      <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
                        <span className="font-bold flex items-center space-x-1.5">
                          <FileCode className="w-3.5 h-3.5 text-blue-400" />
                          <span>Transmission Payload vs Server Response Inspector</span>
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(JSON.stringify({ draft, raw: item.raw, error: item.storedError }, null, 2));
                            showToast('Payload JSON copied!', 'info');
                          }}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] cursor-pointer"
                        >
                          Copy JSON
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">
                            Current Outbound Payload:
                          </span>
                          <pre className="bg-slate-950 p-2.5 rounded-xl overflow-x-auto text-[10px] text-emerald-400 border border-slate-800 max-h-40">
                            {JSON.stringify(draft, null, 2)}
                          </pre>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">
                            Recorded Cloud API Response:
                          </span>
                          <pre className="bg-slate-950 p-2.5 rounded-xl overflow-x-auto text-[10px] text-rose-400 border border-slate-800 max-h-40">
                            {JSON.stringify(item.storedError || item.diagnosticItem || { note: 'No response recorded yet' }, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-500">
            <Database className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Target: <strong>Neon Cloud PostgreSQL</strong> · All corrected records commit directly to live users and candidate tables.
            </span>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200 transition-colors cursor-pointer"
            >
              Close Dashboard
            </button>

            <button
              onClick={handlePushAll}
              disabled={pushingAll || combinedItems.length === 0}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-extrabold rounded-xl transition-all flex items-center space-x-2 cursor-pointer shadow-xs"
            >
              {pushingAll ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Pushing Records...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Push All Valid Changes ({combinedItems.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
