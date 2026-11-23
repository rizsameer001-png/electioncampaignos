import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Eye,
  ShieldCheck,
  History,
  RefreshCw,
  Search,
  ChevronRight,
  Plus,
  Loader2,
  X,
  Radio,
  AlertCircle
} from 'lucide-react';
import {
  getCampaignAlertsApi,
  evaluateCampaignAlertsApi,
  createCampaignAlertApi,
  markCampaignAlertReadApi,
  acknowledgeCampaignAlertApi,
  resolveCampaignAlertApi,
  getCampaignAlertHistoryApi,
  fetchRealtimeStreamUrl
} from '../../services/campaignSurveysAlertsService.js';

const SEVERITY_BADGE = {
  Critical: 'bg-rose-100 text-rose-800 border-rose-200',
  High: 'bg-amber-100 text-amber-900 border-amber-200',
  Medium: 'bg-blue-100 text-blue-800 border-blue-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200'
};

const STATUS_BADGE = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  Acknowledged: 'bg-amber-50 text-amber-800 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200'
};

const ALERT_CATEGORIES = ['Program', 'Task', 'Survey', 'Budget', 'Expense', 'Booth', 'Compliance', 'Grievance', 'System'];

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const CampaignAdminAlertsView = ({ campaign, onNavigateTab, onAlertsChanged }) => {
  const scope = {
    candidateId: campaign?.candidate?.id,
    campaignId: campaign?.dbId
  };

  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    openCount: 0,
    acknowledgedCount: 0,
    resolvedCount: 0,
    unreadCount: 0,
    criticalActiveCount: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Action modals
  const [busyAlertId, setBusyAlertId] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolveError, setResolveError] = useState(null);

  const [historyAlert, setHistoryAlert] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);
  const [raiseForm, setRaiseForm] = useState({
    title: '',
    description: '',
    severity: 'High',
    category: 'System',
    linkTab: 'alerts'
  });
  const [raiseSaving, setRaiseSaving] = useState(false);
  const [raiseError, setRaiseError] = useState(null);

  const loadAlerts = useCallback(async ({ sync = true } = {}) => {
    if (!scope.candidateId && !scope.campaignId) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await getCampaignAlertsApi(scope, {
        sync: sync ? 'true' : 'false',
        status: statusFilter,
        severity: severityFilter,
        category: categoryFilter,
        unreadOnly: unreadOnly ? 'true' : '',
        search: searchQuery.trim()
      });
      setAlerts(res.alerts || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load campaign alerts.');
    } finally {
      setIsLoading(false);
    }
  }, [scope.candidateId, scope.campaignId, statusFilter, severityFilter, categoryFilter, unreadOnly, searchQuery]);

  useEffect(() => {
    loadAlerts({ sync: true });
  }, [loadAlerts]);

  // Real-time SSE listener for CAMPAIGN_ALERT events using single-use SSE ticket
  useEffect(() => {
    if (typeof EventSource === 'undefined') return undefined;

    let es = null;
    let isCancelled = false;

    (async () => {
      try {
        const streamUrl = await fetchRealtimeStreamUrl();
        if (isCancelled || !streamUrl) return;
        es = new EventSource(streamUrl);
        es.addEventListener('CONNECTED', () => {
          if (!isCancelled) setStreamConnected(true);
        });
        es.addEventListener('CAMPAIGN_ALERT', () => {
          if (!isCancelled) {
            loadAlerts({ sync: false });
            onAlertsChanged?.();
          }
        });
        es.onerror = () => {
          if (!isCancelled) setStreamConnected(false);
        };
      } catch (_) {
        if (!isCancelled) setStreamConnected(false);
      }
    })();

    return () => {
      isCancelled = true;
      if (es) es.close();
      setStreamConnected(false);
    };
  }, [loadAlerts, onAlertsChanged]);

  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => {
      setSuccessMsg((cur) => (cur === msg ? null : cur));
    }, 4500);
  };

  const handleEvaluateEvents = async () => {
    setIsEvaluating(true);
    setErrorMsg(null);
    try {
      const res = await evaluateCampaignAlertsApi(scope);
      await loadAlerts({ sync: false });
      onAlertsChanged?.();
      showToast(
        res.createdCount > 0
          ? `Evaluated operational events: ${res.createdCount} new alert(s) raised.`
          : 'Operational events checked. No new unrecorded alerts.'
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to evaluate operational events.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleMarkRead = async (alert) => {
    setBusyAlertId(alert.id);
    setErrorMsg(null);
    try {
      await markCampaignAlertReadApi(alert.id, scope);
      await loadAlerts({ sync: false });
      onAlertsChanged?.();
      showToast('Alert marked as read. Underlying issue status remains unchanged.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to mark alert read.');
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleAcknowledge = async (alert) => {
    setBusyAlertId(alert.id);
    setErrorMsg(null);
    try {
      await acknowledgeCampaignAlertApi(alert.id, 'Acknowledged in Campaign Alerts Center', scope);
      await loadAlerts({ sync: false });
      onAlertsChanged?.();
      showToast('Alert acknowledged.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to acknowledge alert.');
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleConfirmResolve = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    setBusyAlertId(resolveTarget.id);
    setResolveError(null);
    try {
      await resolveCampaignAlertApi(resolveTarget.id, resolutionNote.trim(), scope);
      setResolveTarget(null);
      setResolutionNote('');
      await loadAlerts({ sync: false });
      onAlertsChanged?.();
      showToast('Alert resolved with audit trail.');
    } catch (err) {
      setResolveError(err.message || 'Failed to resolve alert.');
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleOpenHistory = async (alert) => {
    setHistoryAlert(alert);
    setHistoryLoading(true);
    setHistoryItems([]);
    try {
      const res = await getCampaignAlertHistoryApi(alert.id, scope);
      setHistoryItems(res.history || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load alert history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRaiseSubmit = async (e) => {
    e.preventDefault();
    setRaiseSaving(true);
    setRaiseError(null);
    try {
      const res = await createCampaignAlertApi(
        {
          ...raiseForm,
          sourceEventType: 'MANUAL_OPERATIONAL_ALERT',
          sourceEntityType: 'campaign',
          sourceEntityId: String(scope.campaignId || scope.candidateId || 'campaign')
        },
        scope
      );
      setIsRaiseModalOpen(false);
      setRaiseForm({ title: '', description: '', severity: 'High', category: 'System', linkTab: 'alerts' });
      await loadAlerts({ sync: false });
      onAlertsChanged?.();
      showToast(res.deduplicated ? 'Matched existing active alert (deduplicated).' : 'Operational alert created and dispatched.');
    } catch (err) {
      setRaiseError(err.message || 'Failed to create alert.');
    } finally {
      setRaiseSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header + Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-amber-600 uppercase tracking-wider flex items-center space-x-2">
              <span>Operational Warnings & Incident Tracking</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
              <span className={`inline-flex items-center gap-1 font-semibold ${streamConnected ? 'text-emerald-700' : 'text-slate-500'}`}>
                <Radio className="w-3 h-3" />
                {streamConnected ? 'Live Stream Connected' : 'PostgreSQL Synced'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Critical Alerts Center</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Deduplicated operational alerts generated from verified campaign events (overdue programs, overdue tasks, pending expenses, budget thresholds, and critical grievances).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              onClick={handleEvaluateEvents}
              disabled={isEvaluating}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
              <span>{isEvaluating ? 'Checking...' : 'Check Events'}</span>
            </button>
            <button
              onClick={() => {
                setRaiseError(null);
                setIsRaiseModalOpen(true);
              }}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Raise Alert</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl">
            <div className="text-rose-800 font-bold">Unread Active</div>
            <div className="text-2xl font-black text-rose-700 mt-0.5">{summary.unreadCount}</div>
          </div>
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl">
            <div className="text-amber-900 font-bold">Open</div>
            <div className="text-2xl font-black text-amber-800 mt-0.5">{summary.openCount}</div>
          </div>
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl">
            <div className="text-blue-900 font-bold">Acknowledged</div>
            <div className="text-2xl font-black text-blue-700 mt-0.5">{summary.acknowledgedCount}</div>
          </div>
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
            <div className="text-rose-900 font-bold">Critical Active</div>
            <div className="text-2xl font-black text-rose-800 mt-0.5">{summary.criticalActiveCount}</div>
          </div>
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <div className="text-emerald-900 font-bold">Resolved</div>
            <div className="text-2xl font-black text-emerald-700 mt-0.5">{summary.resolvedCount}</div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-600 hover:text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts by title or details..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter alerts by status"
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter alerts by severity"
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter alerts by category"
            className="px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
          >
            <option value="All">All Categories</option>
            {ALERT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            <span>Unread Only</span>
          </label>
        </div>
      </div>

      {/* Alerts List */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Loader2 className="w-7 h-7 animate-spin text-amber-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading campaign operational alerts...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Bell className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">No Matching Alerts</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No active or historical alerts match your current filters for this campaign. Genuine operational events will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((al) => {
            const busy = busyAlertId === al.id;
            return (
              <div
                key={al.id}
                className={`bg-white rounded-2xl border p-5 shadow-2xs space-y-3 transition-colors ${
                  !al.isRead && al.status !== 'Resolved'
                    ? 'border-amber-300 ring-1 ring-amber-200/60'
                    : 'border-slate-200/90'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                      al.severity === 'Critical'
                        ? 'bg-rose-100 text-rose-700'
                        : al.status === 'Resolved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {al.status === 'Resolved' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className={`px-2 py-0.5 rounded border ${SEVERITY_BADGE[al.severity] || SEVERITY_BADGE.Medium}`}>
                          {al.severity}
                        </span>
                        <span className={`px-2 py-0.5 rounded border ${STATUS_BADGE[al.status] || STATUS_BADGE.Open}`}>
                          {al.status}
                        </span>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                          {al.category}
                        </span>
                        {!al.isRead && (
                          <span className="px-2 py-0.5 bg-rose-600 text-white rounded">
                            UNREAD
                          </span>
                        )}
                        {al.occurrenceCount > 1 && (
                          <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded">
                            Triggered {al.occurrenceCount}x
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">{al.title}</h3>
                      <p className="text-xs text-slate-600">{al.description}</p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                        <span>Raised: <strong>{formatDateTime(al.createdAt)}</strong></span>
                        {al.isRead && (
                          <span>Read by <strong>{al.readByName || al.readBy}</strong> ({formatDateTime(al.readAt)})</span>
                        )}
                        {al.acknowledgedAt && (
                          <span>Acknowledged by <strong>{al.acknowledgedByName || al.acknowledgedBy}</strong> ({formatDateTime(al.acknowledgedAt)})</span>
                        )}
                        {al.resolvedAt && (
                          <span>Resolved by <strong>{al.resolvedByName || al.resolvedBy}</strong> ({formatDateTime(al.resolvedAt)})</span>
                        )}
                      </div>

                      {al.resolutionNote && (
                        <div className="mt-1.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
                          <strong>Resolution Note:</strong> {al.resolutionNote}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                    {!al.isRead && (
                      <button
                        onClick={() => handleMarkRead(al)}
                        disabled={busy}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Mark Read</span>
                      </button>
                    )}

                    {al.status === 'Open' && (
                      <button
                        onClick={() => handleAcknowledge(al)}
                        disabled={busy}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Acknowledge</span>
                      </button>
                    )}

                    {al.status !== 'Resolved' && al.canResolve && (
                      <button
                        onClick={() => {
                          setResolveTarget(al);
                          setResolutionNote('');
                          setResolveError(null);
                        }}
                        disabled={busy}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Resolve</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenHistory(al)}
                      className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>History</span>
                    </button>

                    {al.linkTab && al.linkTab !== 'alerts' && onNavigateTab && (
                      <button
                        onClick={() => onNavigateTab(al.linkTab)}
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Workspace</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Resolve Alert Modal */}
      {resolveTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Resolve Alert</h3>
              <button onClick={() => setResolveTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 font-semibold">{resolveTarget.title}</p>
            {resolveError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {resolveError}
              </div>
            )}
            <form onSubmit={handleConfirmResolve} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Resolution Note *</label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Describe the action taken to resolve this alert..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolveTarget(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAlertId === resolveTarget.id}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {busyAlertId === resolveTarget.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Resolve</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Raise Alert Modal */}
      {isRaiseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Raise Critical Operational Alert</h3>
              <button onClick={() => setIsRaiseModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {raiseError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {raiseError}
              </div>
            )}
            <form onSubmit={handleRaiseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Alert Title *</label>
                <input
                  type="text"
                  required
                  value={raiseForm.title}
                  onChange={(e) => setRaiseForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Urgent booth staffing shortage in Ward 12"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={raiseForm.severity}
                    onChange={(e) => setRaiseForm((p) => ({ ...p, severity: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={raiseForm.category}
                    onChange={(e) => setRaiseForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {ALERT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={raiseForm.description}
                  onChange={(e) => setRaiseForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe operational impact and required action..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRaiseModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={raiseSaving}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {raiseSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Alert</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Alert History Modal */}
      {historyAlert && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Alert Audit Trail</h3>
                <p className="text-[11px] text-slate-500">{historyAlert.title}</p>
              </div>
              <button onClick={() => setHistoryAlert(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {historyLoading ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-amber-600" />
                Loading history...
              </div>
            ) : historyItems.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">No audit history entries found.</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {historyItems.map((h) => (
                  <div key={h.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-900">{h.action}</span>
                      <span className="text-[11px] text-slate-400">{formatDateTime(h.created_at)}</span>
                    </div>
                    {h.notes && <div className="text-slate-600">{h.notes}</div>}
                    <div className="text-[11px] text-slate-500">
                      Actor: <strong>{h.actor_name || h.actor_id}</strong> ({h.actor_role || 'system'})
                      {h.previous_status && h.new_status && h.previous_status !== h.new_status
                        ? ` • ${h.previous_status} → ${h.new_status}`
                        : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
