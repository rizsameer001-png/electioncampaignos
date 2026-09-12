import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Database,
  Cloud,
  ArrowRight,
  Check,
  Zap,
  Info,
  ExternalLink,
  ChevronDown,
  Wrench
} from 'lucide-react';
import {
  checkGlobalSyncStatus,
  batchSyncRecords,
  pushCandidateToDatabase,
  markLeadAsSyncedInStorage,
  getStoredSyncErrors,
  clearStoredSyncError
} from '../../services/diagnosticService.js';
import { DatabaseDiagnosticModal } from './DatabaseDiagnosticModal.jsx';
import { SyncDebuggingDashboard } from './SyncDebuggingDashboard.jsx';

export const SyncStatusIndicator = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [isDebuggingDashboardOpen, setIsDebuggingDashboardOpen] = useState(false);
  const [storedErrorsMap, setStoredErrorsMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [syncData, setSyncData] = useState({
    status: 'checking', // 'synced' | 'warning' | 'error' | 'checking'
    isSynced: false,
    databaseConnected: true,
    hasUnsyncedChanges: false,
    unsyncedCount: 0,
    unsyncedPendingChanges: [],
    pendingInDb: 0,
    manifest: null,
    localData: null,
    lastChecked: null
  });

  const popoverRef = useRef(null);

  const runSyncCheck = async () => {
    setLoading(true);
    try {
      const res = await checkGlobalSyncStatus();
      setSyncData(res);
      setStoredErrorsMap(getStoredSyncErrors());
    } catch (err) {
      console.error('Error running sync check:', err);
      setSyncData(prev => ({
        ...prev,
        status: 'error',
        isSynced: false,
        hasUnsyncedChanges: true,
        lastChecked: new Date()
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSyncCheck();

    // Auto refresh periodically
    const interval = setInterval(runSyncCheck, 30000);

    const handleSyncEvent = () => runSyncCheck();
    const handleErrorsEvent = () => setStoredErrorsMap(getStoredSyncErrors());
    window.addEventListener('campaign_os_candidate_submitted', handleSyncEvent);
    window.addEventListener('campaign_os_users_updated', handleSyncEvent);
    window.addEventListener('campaign_os_sync_errors_updated', handleErrorsEvent);
    window.addEventListener('storage', handleSyncEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('campaign_os_candidate_submitted', handleSyncEvent);
      window.removeEventListener('campaign_os_users_updated', handleSyncEvent);
      window.removeEventListener('campaign_os_sync_errors_updated', handleErrorsEvent);
      window.removeEventListener('storage', handleSyncEvent);
    };
  }, []);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSyncAll = async () => {
    if (!syncData.unsyncedPendingChanges || syncData.unsyncedPendingChanges.length === 0) {
      return;
    }

    setSyncing(true);
    setSyncResult(null);

    try {
      const candidatesToSync = syncData.unsyncedPendingChanges
        .filter(item => item.raw)
        .map(item => ({
          name: item.raw.name || item.raw.candidateName || item.title,
          email: item.raw.email || item.email,
          phone: item.raw.phone,
          constituency: item.raw.constituency || item.raw.constituencyName,
          state: item.raw.state || 'Uttar Pradesh',
          party: item.raw.party || item.raw.partyAffiliation || 'Independent',
          role: 'candidate',
          status: 'active'
        }));

      if (candidatesToSync.length > 0) {
        const res = await batchSyncRecords(candidatesToSync);
        if (res.success) {
          candidatesToSync.forEach(c => {
            markLeadAsSyncedInStorage(c.email || c.name);
          });
          setSyncResult({
            success: true,
            message: `Successfully synchronized ${res.syncedCount || candidatesToSync.length} record(s) to Cloud Database.`
          });
          // Dispatch event so other components refresh
          window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
          window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted'));
          await runSyncCheck();
        } else {
          setSyncResult({
            success: false,
            message: res.error || 'Failed to complete batch synchronization.'
          });
        }
      }
    } catch (err) {
      setSyncResult({
        success: false,
        message: err.message || 'Synchronization encountered an error.'
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncSingle = async (item) => {
    if (!item.raw) return;
    setSyncing(true);
    try {
      const payload = {
        name: item.raw.name || item.raw.candidateName || item.title,
        email: item.raw.email || item.email,
        phone: item.raw.phone,
        constituency: item.raw.constituency || item.raw.constituencyName,
        state: item.raw.state || 'Uttar Pradesh',
        party: item.raw.party || item.raw.partyAffiliation || 'Independent',
        role: 'candidate',
        status: 'active'
      };

      const res = await pushCandidateToDatabase(payload);
      if (res.success) {
        markLeadAsSyncedInStorage(payload.email || payload.name || item.id);
        window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
        window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted'));
        await runSyncCheck();
      }
    } catch (err) {
      console.error('Error syncing single record:', err);
    } finally {
      setSyncing(false);
    }
  };

  // Determine indicator appearance
  const failingErrorsCount = Object.keys(storedErrorsMap).length;
  const isGreenSynced = syncData.status === 'synced' && syncData.isSynced && !syncData.hasUnsyncedChanges && failingErrorsCount === 0;
  const isFailingSync = failingErrorsCount > 0;
  const isWarningUnsynced = (syncData.hasUnsyncedChanges || syncData.status === 'warning') && !isFailingSync;
  const isErrorOffline = syncData.status === 'error' || !syncData.databaseConnected;

  const getPillStyles = () => {
    if (syncData.status === 'checking' && !syncData.lastChecked) {
      return {
        container: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300',
        icon: <RefreshCw className="w-4 h-4 text-slate-500 animate-spin" />,
        label: 'Checking Sync...',
        dot: 'bg-slate-400 animate-pulse'
      };
    }

    if (isErrorOffline) {
      return {
        container: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300',
        icon: <AlertCircle className="w-4 h-4 text-rose-600" />,
        label: 'Sync: DB Offline',
        dot: 'bg-rose-500'
      };
    }

    if (isFailingSync) {
      return {
        container: 'bg-rose-100 hover:bg-rose-200 text-rose-900 border-rose-400 shadow-sm animate-pulse',
        icon: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />,
        label: `Sync: ${failingErrorsCount} Error${failingErrorsCount > 1 ? 's' : ''}`,
        dot: 'bg-rose-600 animate-ping'
      };
    }

    if (isWarningUnsynced) {
      return {
        container: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-xs',
        icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
        label: syncData.unsyncedCount > 0 ? `Sync: ${syncData.unsyncedCount} Pending` : 'Sync: Pending',
        dot: 'bg-amber-500 animate-pulse'
      };
    }

    // Default: Green icon when local state matches database records
    return {
      container: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 shadow-2xs',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
      label: 'Sync: Synced',
      dot: 'bg-emerald-500'
    };
  };

  const pill = getPillStyles();

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {/* Global Sync Status Button */}
      <button
        id="global-sync-status-indicator-btn"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${pill.container}`}
        title={
          isFailingSync
            ? `Sync Status: ${failingErrorsCount} item(s) failed pushing to cloud database`
            : isGreenSynced
            ? 'Sync Status: In Sync - Local state matches database records'
            : isWarningUnsynced
            ? `Sync Status: Warning - ${syncData.unsyncedCount} unsynced pending change(s)`
            : 'Sync Status: Database Connection Error'
        }
        aria-expanded={isOpen}
      >
        {/* Dynamic Icon: Green Check when matched, Warning Icon when unsynced */}
        {pill.icon}
        <span className={`w-2 h-2 rounded-full shrink-0 ${pill.dot}`} />
        <span className="hidden sm:inline font-bold tracking-tight">{pill.label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Sync Status Dropdown / Popover */}
      {isOpen && (
        <div
          id="global-sync-status-popover"
          className="absolute right-0 mt-2 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-4 space-y-3.5 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  isFailingSync
                    ? 'bg-rose-100 text-rose-700'
                    : isGreenSynced
                    ? 'bg-emerald-100 text-emerald-700'
                    : isWarningUnsynced
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {isFailingSync ? (
                  <AlertCircle className="w-4 h-4" />
                ) : isGreenSynced ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : isWarningUnsynced ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 leading-tight">Global Sync Status</h4>
                <p className="text-[11px] text-slate-500">Local State vs. Cloud Database</p>
              </div>
            </div>

            <button
              onClick={runSyncCheck}
              disabled={loading}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Refresh Sync Verification"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>

          {/* Status Banner */}
          <div
            className={`p-3 rounded-xl border flex items-start space-x-2.5 ${
              isFailingSync
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : isGreenSynced
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : isWarningUnsynced
                ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                : 'bg-rose-50/80 border-rose-200 text-rose-900'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {isFailingSync ? (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              ) : isGreenSynced ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : isWarningUnsynced ? (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
            </div>
            <div className="text-xs space-y-1 flex-1">
              <p className="font-extrabold">
                {isFailingSync
                  ? `${failingErrorsCount} Item${failingErrorsCount > 1 ? 's' : ''} Failing Cloud Database Sync`
                  : isGreenSynced
                  ? 'Local State Matches Database Records'
                  : isWarningUnsynced
                  ? `${syncData.unsyncedCount} Unsynced Pending Change(s)`
                  : 'Database Sync Disconnected'}
              </p>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {isFailingSync
                  ? 'Specific server errors were returned when pushing to PostgreSQL. Open the debugging dashboard to inspect messages and apply corrections.'
                  : isGreenSynced
                  ? 'All local candidates, leads, and edits are securely written to Cloud PostgreSQL.'
                  : isWarningUnsynced
                  ? 'There are candidate submissions or changes stored in this browser that are not yet committed to the Cloud database.'
                  : 'Cannot contact PostgreSQL. Local records are held in browser memory only.'}
              </p>
              {isFailingSync && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setIsDebuggingDashboardOpen(true);
                  }}
                  className="mt-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] flex items-center space-x-1 transition-colors cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Inspect Errors in Debug Dashboard</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Action to open Error Debugging Dashboard */}
          <button
            id="open-sync-debugger-from-popover-btn"
            onClick={() => {
              setIsOpen(false);
              setIsDebuggingDashboardOpen(true);
            }}
            className="w-full py-2 px-3 bg-linear-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-900 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <Wrench className="w-4 h-4 text-blue-600" />
              <span>Sync Error Debugging Dashboard</span>
            </div>
            <span className="text-[10px] bg-blue-200/80 text-blue-800 font-extrabold px-1.5 py-0.5 rounded-md">
              {failingErrorsCount > 0 ? `${failingErrorsCount} Failing` : 'Open'}
            </span>
          </button>

          {/* Records Comparison Matrix */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                Local State
              </span>
              <div className="font-semibold text-slate-800">
                {(syncData.localData?.crmLeads?.length || 0) + (syncData.localData?.matchingCandidates?.length || 0)} tracked records
              </div>
              <div className="text-[10px] text-slate-500">
                {syncData.localData?.crmLeads?.length || 0} CRM leads · {syncData.localData?.matchingCandidates?.length || 0} candidates
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                Database (Cloud)
              </span>
              <div className="font-semibold text-slate-800">
                {syncData.manifest?.stats?.totalCandidates || 0} live candidates
              </div>
              <div className="text-[10px] text-slate-500">
                {syncData.manifest?.stats?.totalUsers || 0} total database users
              </div>
            </div>
          </div>

          {/* Feedback message */}
          {syncResult && (
            <div
              className={`p-2.5 rounded-xl text-xs font-semibold ${
                syncResult.success
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-100 text-rose-800 border border-rose-200'
              }`}
            >
              {syncResult.message}
            </div>
          )}

          {/* Pending Changes List */}
          {syncData.unsyncedPendingChanges.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">Pending Unsynced Items:</span>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-md">
                  {syncData.unsyncedPendingChanges.length} to sync
                </span>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100">
                {syncData.unsyncedPendingChanges.map((item) => {
                  const itemKey = (item.email || item.raw?.name || item.title || item.id || '').toLowerCase().trim();
                  const hasRecordedError = Boolean(storedErrorsMap[itemKey] || Object.values(storedErrorsMap).find(e => 
                    (e.email && e.email.toLowerCase() === (item.email || '').toLowerCase()) ||
                    (e.title && e.title.toLowerCase() === (item.title || '').toLowerCase()) ||
                    e.itemId === item.id
                  ));

                  return (
                    <div key={item.id} className="pt-1.5 first:pt-0 flex items-center justify-between text-xs">
                      <div className="truncate pr-2">
                        <div className="flex items-center space-x-1.5">
                          <p className="font-bold text-slate-800 truncate">{item.title}</p>
                          {hasRecordedError && (
                            <span className="px-1.5 py-0.2 bg-rose-100 text-rose-800 text-[9px] font-bold rounded">
                              Error
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 truncate">{item.source}</p>
                      </div>
                      <div className="flex items-center space-x-1 shrink-0">
                        {hasRecordedError && (
                          <button
                            onClick={() => {
                              setIsOpen(false);
                              setIsDebuggingDashboardOpen(true);
                            }}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                            title="Inspect error message"
                          >
                            Inspect
                          </button>
                        )}
                        <button
                          onClick={() => handleSyncSingle(item)}
                          disabled={syncing}
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                        >
                          Push
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sync All Button */}
              <button
                id="sync-all-pending-changes-btn"
                onClick={handleSyncAll}
                disabled={syncing}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
              >
                {syncing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Synchronizing Records...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Push All Unsynced Changes to Cloud DB</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">
              {syncData.lastChecked
                ? `Updated ${new Date(syncData.lastChecked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                : 'Evaluating...'}
            </span>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsDebuggingDashboardOpen(true);
                }}
                className="text-amber-700 hover:text-amber-900 font-bold flex items-center space-x-1 cursor-pointer"
              >
                <Wrench className="w-3 h-3" />
                <span>Sync Debugger</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsDiagnosticModalOpen(true);
                }}
                className="text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
              >
                <Database className="w-3 h-3" />
                <span>DB Health</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Diagnostics Modal */}
      {isDiagnosticModalOpen && (
        <DatabaseDiagnosticModal
          isOpen={isDiagnosticModalOpen}
          onClose={() => setIsDiagnosticModalOpen(false)}
        />
      )}

      {/* Visual Debugging Dashboard Modal */}
      {isDebuggingDashboardOpen && (
        <SyncDebuggingDashboard
          isOpen={isDebuggingDashboardOpen}
          onClose={() => {
            setIsDebuggingDashboardOpen(false);
            runSyncCheck();
          }}
        />
      )}
    </div>
  );
};
