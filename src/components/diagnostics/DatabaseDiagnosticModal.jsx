import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Database,
  ExternalLink,
  HardDrive,
  HelpCircle,
  Laptop,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
  X
} from 'lucide-react';
import {
  fetchDatabaseHealth,
  inspectLocalStorageCampaignData,
  verifyCandidateCloudStatus,
  pushCandidateToDatabase,
  approveCandidateInDatabase,
  compileDiagnosticReport
} from '../../services/diagnosticService.js';

export const DatabaseDiagnosticModal = ({
  isOpen,
  onClose,
  initialEmail = '',
  initialPhone = '',
  initialConstituency = '',
  initialCandidate = null
}) => {
  const [activeTab, setActiveTab] = useState('visibility'); // 'visibility' | 'infrastructure' | 'guide'
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState(null);
  const [localData, setLocalData] = useState(null);
  const [cloudVerification, setCloudVerification] = useState(null);
  const [copied, setCopied] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [approveLoading, setApproveLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  // Search target candidate fields
  const [targetEmail, setTargetEmail] = useState(initialEmail || initialCandidate?.email || 'rizsameer007@gmail.com');
  const [targetPhone, setTargetPhone] = useState(initialPhone || initialCandidate?.phone || '+91 99608 87452');
  const [targetConstituency, setTargetConstituency] = useState(initialConstituency || initialCandidate?.constituency || 'Kanpur');

  useEffect(() => {
    if (initialEmail) setTargetEmail(initialEmail);
    if (initialPhone) setTargetPhone(initialPhone);
    if (initialConstituency) setTargetConstituency(initialConstituency);
  }, [initialEmail, initialPhone, initialConstituency]);

  const currentDomain = typeof window !== 'undefined' ? window.location.origin : '';
  const isRenderDomain = currentDomain.includes('render.com');

  const runDiagnostics = async () => {
    setLoading(true);
    setActionMessage(null);
    try {
      // 1. Inspect Local Storage
      const local = inspectLocalStorageCampaignData();
      setLocalData(local || {});

      // 2. Fetch Backend Database Health
      const health = await fetchDatabaseHealth();
      setHealthData(health || {});

      // 3. Verify Candidate Cloud Status
      const cloud = await verifyCandidateCloudStatus({
        email: targetEmail,
        phone: targetPhone,
        constituency: targetConstituency
      });
      setCloudVerification(cloud || {});
    } catch (err) {
      console.error('Diagnostic error:', err);
      setActionMessage({ type: 'error', text: `Diagnostic error: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runDiagnostics();
    }
  }, [isOpen, targetEmail, targetPhone, targetConstituency]);

  if (!isOpen) return null;

  // Determine Primary Data Status Indicator
  const getStatusBadge = () => {
    if (loading) {
      return {
        color: 'bg-slate-100 text-slate-700 border-slate-300',
        dot: 'bg-slate-400 animate-pulse',
        label: 'Diagnosing Live Connections...',
        type: 'loading'
      };
    }

    if (!healthData?.database?.connected) {
      return {
        color: 'bg-rose-50 text-rose-800 border-rose-300',
        dot: 'bg-rose-600',
        label: healthData?.database?.configured ? 'Database Connection Failed' : 'Cloud Database Not Configured (DATABASE_URL Missing)',
        type: 'error'
      };
    }

    if (cloudVerification?.visibilityStatus === 'ACTIVE_LIVE') {
      return {
        color: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        dot: 'bg-emerald-600',
        label: 'Candidate Data Live & Visible on All Sites',
        type: 'success'
      };
    }

    if (cloudVerification?.visibilityStatus === 'PENDING_APPROVAL') {
      return {
        color: 'bg-amber-50 text-amber-800 border-amber-300',
        dot: 'bg-amber-500 animate-pulse',
        label: 'Candidate in Cloud DB, Pending SuperAdmin Approval',
        type: 'warning'
      };
    }

    const hasLocal = localData?.matchingCandidates?.some(
      (c) => c.email?.toLowerCase() === targetEmail.toLowerCase()
    );

    if (hasLocal) {
      return {
        color: 'bg-amber-50 text-amber-800 border-amber-300',
        dot: 'bg-amber-500 animate-pulse',
        label: 'Domain Isolated: Local-Only Data (Not Synced to Cloud DB)',
        type: 'warning'
      };
    }

    return {
      color: 'bg-slate-50 text-slate-700 border-slate-300',
      dot: 'bg-slate-400',
      label: 'Candidate Record Not Found in DB or LocalStorage',
      type: 'neutral'
    };
  };

  const statusBadge = getStatusBadge();

  // Find target local candidate details
  const currentLocalCandidate = localData?.matchingCandidates?.find(
    (c) => c.email?.toLowerCase() === targetEmail.toLowerCase()
  ) || localData?.matchingCandidates?.[0];

  const handleSyncToDatabase = async () => {
    setSyncLoading(true);
    setActionMessage(null);
    try {
      const candidatePayload = currentLocalCandidate ? {
        name: currentLocalCandidate.name || 'Candidate (Kanpur)',
        email: currentLocalCandidate.email || targetEmail,
        phone: currentLocalCandidate.phone || targetPhone,
        constituency: currentLocalCandidate.constituency || targetConstituency,
        state: currentLocalCandidate.state || 'Uttar Pradesh',
        party: currentLocalCandidate.party || 'Independent',
        role: 'candidate',
        status: 'active' // Directly activate when synced via diagnostic tool
      } : {
        name: 'Candidate (Kanpur)',
        email: targetEmail,
        phone: targetPhone,
        constituency: targetConstituency,
        state: 'Uttar Pradesh',
        party: 'Independent',
        role: 'candidate',
        status: 'active'
      };

      const res = await pushCandidateToDatabase(candidatePayload);
      if (res.success) {
        setActionMessage({
          type: 'success',
          text: `Success! Candidate synchronized to Cloud PostgreSQL database as ACTIVE. Reloading checks...`
        });
        await runDiagnostics();
      } else {
        setActionMessage({
          type: 'error',
          text: res.error || 'Failed to sync candidate to database.'
        });
      }
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleApproveCandidate = async () => {
    setApproveLoading(true);
    setActionMessage(null);
    try {
      const res = await approveCandidateInDatabase(targetEmail);
      if (res.success) {
        setActionMessage({
          type: 'success',
          text: `Candidate "${res.candidate?.name || targetEmail}" is now APPROVED and LIVE on the website!`
        });
        await runDiagnostics();
      } else {
        setActionMessage({ type: 'error', text: res.error || 'Approval failed.' });
      }
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setApproveLoading(false);
    }
  };

  const handleCopyReport = () => {
    const report = compileDiagnosticReport({
      health: healthData,
      localData,
      cloudVerification,
      targetCandidate: { email: targetEmail, phone: targetPhone, constituency: targetConstituency }
    });
    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div
        id="database-diagnostic-modal"
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-600/20 border border-blue-500/30 rounded-2xl text-blue-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white tracking-tight">Database & Data Visibility Diagnostics</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Live Audit Tool
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifying frontend-to-database connections, storage isolation, and live candidate deployment
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              id="refresh-diagnostics-btn"
              onClick={runDiagnostics}
              disabled={loading}
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title="Refresh Diagnostics"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
            <button
              id="close-diagnostics-modal-btn"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Status Banner */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Status:</span>
            <div className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${statusBadge.color}`}>
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusBadge.dot}`} />
              <span>{statusBadge.label}</span>
            </div>
          </div>
          <div className="flex items-center space-x-3 text-xs text-slate-600">
            <span className="flex items-center space-x-1">
              <Laptop className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-medium truncate max-w-[180px]">{currentDomain || 'Current Host'}</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center space-x-1">
              <Server className="w-3.5 h-3.5 text-slate-400" />
              <span>Roundtrip: <strong>{healthData?.frontendToApiLatencyMs ?? '—'} ms</strong></span>
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-white px-6 gap-2">
          <button
            id="tab-visibility-audit"
            onClick={() => setActiveTab('visibility')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'visibility'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Campaign Data & Candidate Visibility</span>
            {statusBadge.type === 'warning' && (
              <span className="w-2 h-2 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            id="tab-infrastructure-health"
            onClick={() => setActiveTab('infrastructure')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'infrastructure'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>PostgreSQL & Cloud Infrastructure</span>
          </button>
          <button
            id="tab-troubleshooting-guide"
            onClick={() => setActiveTab('guide')}
            className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'guide'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Live Site Troubleshooting Guide</span>
          </button>
        </div>

        {/* Action / Alert Messages */}
        {actionMessage && (
          <div className={`mx-6 mt-4 p-3.5 rounded-2xl text-xs font-medium border flex items-center justify-between ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}>
            <div className="flex items-center space-x-2.5">
              {actionMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{actionMessage.text}</span>
            </div>
            <button
              onClick={() => setActionMessage(null)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: Campaign Data Visibility */}
          {activeTab === 'visibility' && (
            <div className="space-y-6">
              {/* Target Candidate Verification Bar */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900">Auditing Candidate Data:</span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-lg">
                      Kanpur • Independent
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Querying email: <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">{targetEmail}</code>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                    <input
                      id="diag-target-email-input"
                      type="email"
                      value={targetEmail}
                      onChange={(e) => setTargetEmail(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. rizsameer007@gmail.com"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone</label>
                    <input
                      id="diag-target-phone-input"
                      type="text"
                      value={targetPhone}
                      onChange={(e) => setTargetPhone(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      placeholder="+91 99608 87452"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Constituency</label>
                    <input
                      id="diag-target-constituency-input"
                      type="text"
                      value={targetConstituency}
                      onChange={(e) => setTargetConstituency(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      placeholder="Kanpur"
                    />
                  </div>
                </div>
              </div>

              {/* Side-by-Side Comparison: Browser LocalStorage vs Cloud PostgreSQL */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Browser LocalStorage State */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <HardDrive className="w-5 h-5 text-indigo-600" />
                        <h3 className="text-sm font-bold text-slate-900">1. Browser LocalStorage</h3>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Domain Specific
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                      Holds data entered during onboarding on this specific browser origin (<code>{currentDomain}</code>).
                    </p>

                    {currentLocalCandidate ? (
                      <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Candidate:</span>
                          <span className="font-bold text-slate-900">{currentLocalCandidate.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Email:</span>
                          <span className="font-mono text-slate-700">{currentLocalCandidate.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Constituency:</span>
                          <span className="font-medium text-slate-800">{currentLocalCandidate.constituency}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Party:</span>
                          <span className="font-medium text-slate-800">{currentLocalCandidate.party}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Storage Key:</span>
                          <span className="font-mono text-[10px] text-indigo-700">{currentLocalCandidate.source}</span>
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                          <span className="text-slate-500">Local Presence:</span>
                          <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Present in Browser</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                        <p>No matching candidate found in this browser's localStorage.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Total local CRM leads: {localData?.crmLeads?.length || 0}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Isolation: Restricted to this tab/domain</span>
                  </div>
                </div>

                {/* 2. Cloud Database State */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Cloud className="w-5 h-5 text-blue-600" />
                        <h3 className="text-sm font-bold text-slate-900">2. Cloud PostgreSQL Database</h3>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        Global Multi-Host
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                      Central persistence shared across all live sites (including <code>chunavjsx.onrender.com</code>).
                    </p>

                    {cloudVerification?.foundInDatabase && cloudVerification?.candidate ? (
                      <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Candidate:</span>
                          <span className="font-bold text-slate-900">{cloudVerification.candidate.name || 'Candidate'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Email:</span>
                          <span className="font-mono text-slate-700">{cloudVerification.candidate.email || targetEmail}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Constituency:</span>
                          <span className="font-medium text-slate-800">{cloudVerification.candidate.constituency || targetConstituency}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">DB Status:</span>
                          <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                            cloudVerification.candidate.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {cloudVerification.candidate.status || 'pending'}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                          <span className="text-slate-500">Cloud Sync:</span>
                          <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Synchronized in Cloud DB</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-2">
                        <div className="flex items-center space-x-2 font-bold text-amber-800">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Not Found in Cloud Database</span>
                        </div>
                        <p className="text-[11px] text-amber-700 leading-relaxed">
                          {cloudVerification?.message || 'The candidate is not saved in the central PostgreSQL database. This is why it does not show on the live Render domain.'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Database: {healthData?.database?.info?.databaseName || (healthData?.database?.configured ? 'Connected' : 'Missing')}</span>
                  </div>
                </div>
              </div>

              {/* Troubleshooting Verdict & One-Click Fix Actions */}
              <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Troubleshooting Verdict & Recommended Fix</span>
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                      {!healthData?.database?.configured ? (
                        <span>
                          <strong>Missing DATABASE_URL on Server:</strong> You need to add <code>DATABASE_URL</code> to your hosting environment (e.g. Render Dashboard) so the server can connect to PostgreSQL.
                        </span>
                      ) : cloudVerification?.visibilityStatus === 'PENDING_APPROVAL' ? (
                        <span>
                          <strong>Pending Approval:</strong> The candidate is in PostgreSQL, but set to <code>pending_approval</code>. Public voter portals only show approved candidates. Click below to approve immediately.
                        </span>
                      ) : !cloudVerification?.foundInDatabase ? (
                        <span>
                          <strong>Domain Isolation:</strong> The candidate exists in your local browser storage, but is missing from Cloud PostgreSQL. Click <strong>"Push Local Data to Cloud DB"</strong> to upload it permanently!
                        </span>
                      ) : (
                        <span>
                          <strong>Everything Synced:</strong> Candidate is present and active in the database. If still not showing on Render, do a hard refresh (Ctrl+Shift+R) or verify you are querying the right constituency.
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Fix Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Sync to Database Button */}
                    {healthData?.database?.configured && !cloudVerification?.foundInDatabase && (
                      <button
                        id="diag-sync-to-db-btn"
                        onClick={handleSyncToDatabase}
                        disabled={syncLoading}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <UploadCloud className={`w-4 h-4 ${syncLoading ? 'animate-bounce' : ''}`} />
                        <span>{syncLoading ? 'Syncing...' : 'Push Local Data to Cloud DB'}</span>
                      </button>
                    )}

                    {/* Approve Candidate Button */}
                    {cloudVerification?.foundInDatabase && cloudVerification?.candidate?.status === 'pending_approval' && (
                      <button
                        id="diag-approve-candidate-btn"
                        onClick={handleApproveCandidate}
                        disabled={approveLoading}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <UserCheck className={`w-4 h-4 ${approveLoading ? 'animate-spin' : ''}`} />
                        <span>{approveLoading ? 'Activating...' : 'Approve & Make Live'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Infrastructure Health */}
          {activeTab === 'infrastructure' && (
            <div className="space-y-6">
              {/* Diagnostic Checklist */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Automated Infrastructure Integrity Checks
                </h3>

                <div className="divide-y divide-slate-100 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                  {Array.isArray(healthData?.diagnostics) && healthData.diagnostics.length > 0 ? (
                    healthData.diagnostics.map((diag) => (
                    <div key={diag.id || diag.name} className="p-4 flex items-start justify-between gap-4">
                      <div className="flex items-start space-x-3">
                        <div className="mt-0.5">
                          {diag.status === 'pass' && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          )}
                          {diag.status === 'warn' && (
                            <AlertTriangle className="w-5 h-5 text-amber-500" />
                          )}
                          {diag.status === 'fail' && (
                            <ShieldAlert className="w-5 h-5 text-rose-500" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="text-xs font-bold text-slate-900">{diag.name}</h4>
                            {diag.latencyMs !== undefined && (
                              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                {diag.latencyMs}ms
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{diag.message}</p>
                          {diag.recommendation && (
                            <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg mt-2 border border-amber-200 font-medium">
                              Recommendation: {diag.recommendation}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                          diag.status === 'pass'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : diag.status === 'warn'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {diag.status}
                      </span>
                    </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {loading ? 'Running automated infrastructure integrity checks...' : 'No diagnostic checks available or server offline.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Database Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Total Users</span>
                  <div className="text-xl font-black text-slate-900 mt-1">
                    {healthData?.database?.stats?.total ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Candidates</span>
                  <div className="text-xl font-black text-blue-600 mt-1">
                    {healthData?.database?.stats?.candidates ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Pending Review</span>
                  <div className="text-xl font-black text-amber-600 mt-1">
                    {healthData?.database?.stats?.pending ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">DB Latency</span>
                  <div className="text-xl font-black text-slate-900 mt-1">
                    {healthData?.database?.queryLatencyMs ? `${healthData.database.queryLatencyMs}ms` : '—'}
                  </div>
                </div>
              </div>

              {/* Environment Variable Details */}
              <div className="p-4 bg-slate-900 text-slate-200 rounded-2xl font-mono text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400 font-bold">DATABASE_URL Configuration</span>
                  <span className={healthData?.database?.configured ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {healthData?.database?.configured ? 'Configured' : 'Missing'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 break-all">
                  {healthData?.database?.connectionStringMasked || 'DATABASE_URL is not set in process.env'}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Troubleshooting Guide */}
          {activeTab === 'guide' && (
            <div className="space-y-6">
              <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
                <h3 className="text-sm font-bold text-blue-950 flex items-center space-x-2">
                  <ExternalLink className="w-4 h-4 text-blue-600" />
                  <span>Why Data Doesn't Automatically Show on chunavjsx.onrender.com</span>
                </h3>
                <p className="text-xs text-blue-800 leading-relaxed">
                  Web apps deployed to cloud services like Render run on their own isolated domain (<code>https://chunavjsx.onrender.com/</code>).
                  Browser storage (<code>localStorage</code>) on your local machine or preview URL cannot cross over to Render.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-xs text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">1</span>
                    <span>Step 1: Set DATABASE_URL in Render.com</span>
                  </div>
                  <p className="text-xs text-slate-600 pl-7 leading-relaxed">
                    Log in to your <strong>Render Dashboard</strong> &rarr; Select your <strong>chunavjsx</strong> Web Service &rarr; <strong>Environment</strong> &rarr; Add:
                  </p>
                  <pre className="ml-7 p-2.5 bg-slate-900 text-slate-200 rounded-xl text-[11px] font-mono overflow-x-auto">
                    DATABASE_URL=postgresql://neondb_owner:...@ep-....us-east-2.aws.neon.tech/neondb?sslmode=require
                  </pre>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-xs text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">2</span>
                    <span>Step 2: Sync Candidate from this Diagnostic Tool</span>
                  </div>
                  <p className="text-xs text-slate-600 pl-7 leading-relaxed">
                    Once the database is connected, click the <strong>"Push Local Data to Cloud DB"</strong> button on the first tab of this diagnostic tool.
                    This directly stores candidate <strong>rizsameer007@gmail.com (Kanpur)</strong> into the live PostgreSQL database.
                  </p>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-xs text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">3</span>
                    <span>Step 3: SuperAdmin Activation</span>
                  </div>
                  <p className="text-xs text-slate-600 pl-7 leading-relaxed">
                    By default, new candidates have status <code>pending_approval</code> to maintain electoral integrity.
                    Log in with <code>admin@aielection.in</code> / <code>Admin@123</code> on the live site, or use the <strong>"Approve & Make Live"</strong> button here to activate.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            id="copy-diagnostic-report-btn"
            onClick={handleCopyReport}
            className="inline-flex items-center space-x-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Report Copied to Clipboard!' : 'Copy Diagnostic Report (JSON)'}</span>
          </button>

          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              id="re-run-diagnostics-footer-btn"
              onClick={runDiagnostics}
              disabled={loading}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Re-Test Live Connection</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
