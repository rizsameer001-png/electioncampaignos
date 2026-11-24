import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Target,
  Users,
  Layers,
  CheckSquare,
  Calendar,
  BarChart3,
  AlertTriangle,
  DollarSign,
  Megaphone,
  Bell,
  Clock,
  ChevronDown,
  User,
  ShieldCheck,
  MapPin,
  Flame,
  X,
  ExternalLink,
  Loader2,
  RefreshCw,
  Lock,
  CheckCircle2,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getCampaignAdminDataApi,
  updateCampaignAdminDataApi,
  verifyCampaignApi,
  provisionCampaignApi
} from '../../services/api.js';
import {
  fetchRealtimeStreamUrl,
  markCampaignAlertReadApi
} from '../../services/campaignSurveysAlertsService.js';

import { CampaignAdminDashboardView } from './CampaignAdminDashboardView.jsx';
import { CampaignSetupWizard } from './CampaignSetupWizard.jsx';
import { CampaignPlanView } from './CampaignPlanView.jsx';
import { CampaignProgramsView } from './CampaignProgramsView.jsx';
import { CampaignAdminTasksView } from './CampaignAdminTasksView.jsx';
import { CampaignAdminTeamView } from './CampaignAdminTeamView.jsx';
import { CampaignAdminBoothsView } from './CampaignAdminBoothsView.jsx';
import { CampaignAdminSurveysView } from './CampaignAdminSurveysView.jsx';
import { CampaignAdminIssuesView } from './CampaignAdminIssuesView.jsx';
import { CampaignAdminBudgetView } from './CampaignAdminBudgetView.jsx';
import { CampaignAdminCommunicationView } from './CampaignAdminCommunicationView.jsx';
import { CampaignAdminAlertsView } from './CampaignAdminAlertsView.jsx';
import { CampaignAdminActivityLogView } from './CampaignAdminActivityLogView.jsx';

export const CampaignAdminRoot = ({ onNavigateGlobal, onOpenMyCampaignTeam }) => {
  const { currentUser, role } = useAuth();

  // Authoritative candidate ID strictly derived from session for non-superadmin
  const authorizedCandidateId = role === 'candidate'
    ? (currentUser?.candidateId || currentUser?.userId || currentUser?.userCode || (currentUser?.id ? String(currentUser.id) : ''))
    : (currentUser?.assignedCandidateId || currentUser?.candidateId || '');

  const isSuper = role === 'super_admin' || role === 'superadmin';

  const [selectedCandidateId, setSelectedCandidateId] = useState(authorizedCandidateId || '');
  const [campaignData, setCampaignData] = useState(null);
  const [availableCandidates, setAvailableCandidates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [verificationMessage, setVerificationMessage] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [candidateDetails, setCandidateDetails] = useState(null);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAlertsDrawerOpen, setIsAlertsDrawerOpen] = useState(false);
  const [isCandidateDropdownOpen, setIsCandidateDropdownOpen] = useState(false);

  const loadRequestIdRef = useRef(0);
  const loadAbortControllerRef = useRef(null);

  // Authoritative data loader from backend with race-condition & stale-response protection
  const loadDashboardData = async (targetCandId, { clearPrevious = false } = {}) => {
    const reqId = ++loadRequestIdRef.current;
    if (loadAbortControllerRef.current) {
      loadAbortControllerRef.current.abort();
    }
    const controller = new AbortController();
    loadAbortControllerRef.current = controller;

    if (clearPrevious) {
      setCampaignData(null);
      setCandidateDetails(null);
      setVerificationMessage(null);
    }
    setIsLoading(true);
    setLoadError(null);

    try {
      // For ordinary candidates, strictly rely on backend session scope (pass undefined);
      // for superadmin, allow passing target candidate scope
      const candScope = isSuper ? (targetCandId || undefined) : undefined;
      const res = await getCampaignAdminDataApi(candScope, { signal: controller.signal });

      // Ignore stale responses from earlier requests
      if (reqId !== loadRequestIdRef.current) return;

      if (res && res.code === 'NO_CANDIDATE_SELECTED') {
        setCampaignData(null);
        setLoadError('NO_CANDIDATE_SELECTED');
        setAvailableCandidates(res.availableCandidates || []);
        setVerificationMessage('Select a candidate to verify campaign assignment.');
      } else if (res && res.code === 'CAMPAIGN_MISSING') {
        setCampaignData(null);
        setLoadError('CAMPAIGN_MISSING');
        setAvailableCandidates(res.availableCandidates || []);
        setCandidateDetails(res.candidate || null);
        setVerificationMessage('No campaign exists for this candidate. Administrative provisioning is required.');
      } else if (res && res.success && res.data) {
        setCampaignData(res.data);
        setAvailableCandidates(res.availableCandidates || []);
        if (res.data.candidate?.id) {
          setSelectedCandidateId(res.data.candidate.id);
        }
        setVerificationMessage('Campaign verification successful.');
      } else {
        throw new Error(res?.error || 'Failed to retrieve authoritative campaign data');
      }
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== loadRequestIdRef.current) {
        return;
      }
      console.error('[CampaignAdminRoot] Error loading authoritative data:', err);
      if (err.availableCandidates && err.availableCandidates.length > 0) {
        setAvailableCandidates(err.availableCandidates);
      }
      if (err.candidate) {
        setCandidateDetails(err.candidate);
      }

      if (err.code === 'NO_CANDIDATE_SELECTED' || (err.message && err.message.includes('Select a candidate'))) {
        setCampaignData(null);
        setLoadError('NO_CANDIDATE_SELECTED');
        setVerificationMessage('Select a candidate to verify campaign assignment.');
      } else if (err.status === 409 || err.code === 'CAMPAIGN_MISSING' || (err.message && err.message.includes('No campaign'))) {
        setCampaignData(null);
        setLoadError('CAMPAIGN_MISSING');
        setVerificationMessage('No campaign exists for this candidate. Administrative provisioning is required.');
      } else {
        setCampaignData(null);
        setLoadError('VERIFICATION_FAILED');
        setVerificationMessage(err.message || 'Verification could not be completed. Please retry.');
      }
    } finally {
      if (reqId === loadRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    loadDashboardData(isSuper ? (selectedCandidateId || authorizedCandidateId) : undefined);
    return () => {
      if (loadAbortControllerRef.current) {
        loadAbortControllerRef.current.abort();
      }
    };
  }, [authorizedCandidateId, isSuper]);

  // Real-time SSE listener for CAMPAIGN_ALERT events to keep badge & drawer synchronized
  useEffect(() => {
    if (typeof EventSource === 'undefined' || !campaignData?.dbId) return undefined;
    let es = null;
    let isCancelled = false;
    (async () => {
      try {
        const streamUrl = await fetchRealtimeStreamUrl();
        if (isCancelled || !streamUrl) return;
        es = new EventSource(streamUrl);
        es.addEventListener('CAMPAIGN_ALERT', () => {
          if (!isCancelled) {
            loadDashboardData(isSuper ? (selectedCandidateId || authorizedCandidateId) : undefined);
          }
        });
      } catch (_) {}
    })();
    return () => {
      isCancelled = true;
      if (es) es.close();
    };
  }, [campaignData?.dbId, isSuper, selectedCandidateId, authorizedCandidateId]);

  // Synchronize when campaign candidate changes (SuperAdmin only)
  const handleSelectCandidate = (candidateId) => {
    if (!isSuper) return; // Non-superadmin cannot switch candidate scope
    setSelectedCandidateId(candidateId);
    setIsCandidateDropdownOpen(false);
    loadDashboardData(candidateId, { clearPrevious: true });
  };

  // Genuine Retry Verification re-queries PostgreSQL authority without creating campaigns
  const handleRetryVerification = async () => {
    const targetCandId = isSuper ? (selectedCandidateId || authorizedCandidateId) : authorizedCandidateId;
    if (!targetCandId) {
      setLoadError('NO_CANDIDATE_SELECTED');
      setVerificationMessage('Select a candidate to verify campaign assignment.');
      return;
    }

    setIsVerifying(true);
    try {
      const vRes = await verifyCampaignApi(targetCandId);
      if (vRes.state === 'VERIFIED') {
        setVerificationMessage('Campaign verification successful.');
        setLoadError(null);
        await loadDashboardData(targetCandId);
      } else if (vRes.state === 'CAMPAIGN_MISSING') {
        setLoadError('CAMPAIGN_MISSING');
        setVerificationMessage('No campaign exists for this candidate. Administrative provisioning is required.');
        if (vRes.candidate) setCandidateDetails(vRes.candidate);
      } else if (vRes.state === 'NO_CANDIDATE_SELECTED') {
        setLoadError('NO_CANDIDATE_SELECTED');
        setVerificationMessage('Select a candidate to verify campaign assignment.');
      } else {
        setLoadError('VERIFICATION_FAILED');
        setVerificationMessage('Verification could not be completed. Please retry.');
      }
    } catch (err) {
      setLoadError('VERIFICATION_FAILED');
      setVerificationMessage('Verification could not be completed. Please retry.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Explicit authorized provisioning (SuperAdmin only)
  const handleProvisionCampaign = async () => {
    const targetCandId = isSuper ? (selectedCandidateId || authorizedCandidateId) : authorizedCandidateId;
    if (!targetCandId) return;

    setIsProvisioning(true);
    try {
      const res = await provisionCampaignApi(targetCandId);
      if (res.success) {
        setVerificationMessage('Campaign provisioned successfully.');
        await loadDashboardData(targetCandId);
      }
    } catch (err) {
      setVerificationMessage(`Provisioning failed: ${err.message}`);
    } finally {
      setIsProvisioning(false);
    }
  };

  const handleSaveCampaignSetup = async (setupFields) => {
    if (!campaignData) {
      throw new Error('No active campaign is loaded.');
    }
    const res = await updateCampaignAdminDataApi({
      candidateId: campaignData.candidate?.id,
      dbId: campaignData.dbId,
      campaignId: campaignData.id,
      ...setupFields
    });
    if (!res || res.success !== true || !res.campaign) {
      throw new Error(res?.error || 'Server did not confirm PostgreSQL persistence.');
    }
    const persisted = res.campaign;
    setCampaignData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        dbId: persisted.dbId ?? prev.dbId,
        id: persisted.id || prev.id,
        campaignName: persisted.campaignName ?? prev.campaignName,
        slogan: persisted.slogan ?? setupFields.slogan ?? prev.slogan,
        electionYear: persisted.electionYear ?? prev.electionYear,
        objectives: Array.isArray(setupFields.objectives) ? setupFields.objectives : prev.objectives,
        constituency: {
          ...(prev.constituency || {}),
          targetVotes: persisted.targetVotes ?? prev.constituency?.targetVotes ?? 0,
          registeredVoters: persisted.registeredVoters ?? prev.constituency?.registeredVoters ?? 0
        }
      };
    });
    loadDashboardData(isSuper ? (selectedCandidateId || authorizedCandidateId) : undefined);
    return res;
  };

  const handleUpdateCampaign = (updatedFields) => {
    if (!campaignData) return;
    const updated = { ...campaignData, ...updatedFields };
    setCampaignData(updated);
    updateCampaignAdminDataApi({
      candidateId: campaignData.candidate?.id,
      ...updatedFields
    }).catch(err => console.warn('[Campaign Admin Update Note]', err.message));
  };

  const handleAddObjective = (newObj) => {
    if (!campaignData) return;
    const updatedObjs = [newObj, ...(campaignData.objectives || [])];
    handleUpdateCampaign({ objectives: updatedObjs });
  };

  const computeProgramMetrics = (programs) => ({
    programsUpcoming: programs.filter((p) => p.status === 'Scheduled' || p.status === 'In Progress').length,
    programsCompleted: programs.filter((p) => p.status === 'Completed').length,
    programsCancelled: programs.filter((p) => p.status === 'Cancelled').length,
    programsOverdue: programs.filter((p) => p.isOverdue).length,
    programsTotal: programs.length
  });

  const handleAddProgram = (_newProg, updatedList) => {
    setCampaignData((prev) => {
      if (!prev) return prev;
      const programs = Array.isArray(updatedList) ? updatedList : [_newProg, ...(prev.programs || [])];
      return {
        ...prev,
        programs,
        metrics: {
          ...(prev.metrics || {}),
          ...computeProgramMetrics(programs)
        }
      };
    });
  };

  const handleUpdateProgram = (_updatedProg, updatedList) => {
    setCampaignData((prev) => {
      if (!prev) return prev;
      const programs = Array.isArray(updatedList)
        ? updatedList
        : (prev.programs || []).map((p) => (p.id === _updatedProg?.id ? _updatedProg : p));
      return {
        ...prev,
        programs,
        metrics: {
          ...(prev.metrics || {}),
          ...computeProgramMetrics(programs)
        }
      };
    });
  };

  const handleAddTask = (newTask) => {
    if (!campaignData) return;
    const updatedTasks = [newTask, ...(campaignData.tasks || [])];
    const newPending = (campaignData.metrics?.pendingTasksCount || 0) + 1;
    handleUpdateCampaign({
      tasks: updatedTasks,
      metrics: { ...campaignData.metrics, pendingTasksCount: newPending }
    });
  };

  if (isLoading && !campaignData) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-4 shadow-2xs">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <h3 className="font-bold text-slate-900 text-lg">Loading Authoritative Campaign Operations...</h3>
        <p className="text-slate-500 text-xs">Querying PostgreSQL scoped campaign, candidate & constituency records</p>
      </div>
    );
  }

  // State A: No candidate selected (SuperAdmin view)
  if (loadError === 'NO_CANDIDATE_SELECTED') {
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 bg-slate-50 border border-slate-200 rounded-2xl text-center shadow-sm space-y-5">
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto">
          <UserCheck className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1 tracking-wide uppercase">SELECT CANDIDATE CONTEXT</h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto leading-relaxed">
            Select a candidate to verify campaign assignment.
          </p>
        </div>

        {availableCandidates.length > 0 && (
          <div className="max-w-md mx-auto text-left bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Authorized Candidates (PostgreSQL)</p>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {availableCandidates.map((cand) => (
                <button
                  key={cand.id}
                  onClick={() => handleSelectCandidate(cand.id)}
                  className="w-full p-2.5 rounded-lg text-left flex items-center justify-between hover:bg-blue-50 transition-colors group cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-800 text-xs group-hover:text-blue-900">{cand.name}</div>
                    <div className="text-[11px] text-slate-500">{cand.constituency} • {cand.party}</div>
                  </div>
                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-md ${
                    cand.campaignId ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {cand.campaignId ? 'Active Campaign' : 'Missing Campaign'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleRetryVerification}
          disabled={isVerifying}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
          {isVerifying ? 'Verifying...' : 'Retry Verification'}
        </button>
      </div>
    );
  }

  // State B: Candidate exists but campaign is missing
  if (loadError === 'CAMPAIGN_MISSING' || (loadError && String(loadError).includes('CAMPAIGN_MISSING'))) {
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 bg-amber-50 border border-amber-200 rounded-2xl text-center shadow-sm space-y-4">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-amber-900 mb-1 tracking-wide uppercase">MISSING CAMPAIGN</h2>
          <p className="text-amber-800 text-sm max-w-md mx-auto leading-relaxed font-medium">
            No campaign exists for this candidate. Administrative provisioning is required.
          </p>
          {candidateDetails && (
            <div className="mt-2 text-xs text-amber-700 bg-amber-100/60 py-1.5 px-3 rounded-lg inline-block font-semibold">
              Candidate: {candidateDetails.name} • {candidateDetails.constituency} ({candidateDetails.party})
            </div>
          )}
        </div>

        {/* SuperAdmin Candidate Switcher if available */}
        {isSuper && availableCandidates.length > 0 && (
          <div className="max-w-md mx-auto text-left bg-white p-3 rounded-xl border border-amber-200 shadow-2xs space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Switch Candidate Context (SuperAdmin)</p>
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {availableCandidates.map((cand) => (
                <button
                  key={cand.id}
                  onClick={() => handleSelectCandidate(cand.id)}
                  className={`w-full p-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer ${
                    (selectedCandidateId === cand.id || candidateDetails?.id === cand.id)
                      ? 'bg-amber-100/60 text-amber-900 font-bold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold">{cand.name}</div>
                    <div className="text-[10px] text-slate-500">{cand.constituency} • {cand.party}</div>
                  </div>
                  <span className={`px-1.5 py-0.5 text-[9px] font-semibold rounded ${
                    cand.campaignId ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {cand.campaignId ? 'Assigned' : 'Missing'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={handleRetryVerification}
            disabled={isVerifying}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
            {isVerifying ? 'Verifying...' : 'Retry Verification'}
          </button>

          {isSuper && (
            <button
              onClick={handleProvisionCampaign}
              disabled={isProvisioning}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center gap-2"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isProvisioning ? 'animate-spin' : ''}`} />
              {isProvisioning ? 'Provisioning...' : 'Authorize & Provision Campaign'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // State D: Verification or API failure
  if (loadError && !campaignData) {
    return (
      <div className="p-8 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-4 max-w-xl mx-auto my-12">
        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-black text-rose-900 text-base">Verification Notice</h3>
          <p className="text-rose-700 text-xs mt-1">Verification could not be completed. Please retry.</p>
        </div>
        <button
          onClick={handleRetryVerification}
          disabled={isVerifying}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
          {isVerifying ? 'Verifying...' : 'Retry Verification'}
        </button>
      </div>
    );
  }

  if (!campaignData) {
    return null;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'setup', label: 'Campaign Setup', icon: Sparkles, badge: `${campaignData.setupProgress}%` },
    { id: 'plan', label: 'Campaign Plan', icon: Target },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'booths', label: 'Booths', icon: Layers },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: campaignData.metrics?.pendingTasksCount },
    { id: 'programs', label: 'Programs', icon: Calendar, badge: campaignData.metrics?.programsUpcoming },
    { id: 'surveys', label: 'Surveys', icon: BarChart3, badge: campaignData.metrics?.surveysTotal || undefined },
    { id: 'issues', label: 'Issues', icon: AlertTriangle, badge: campaignData.metrics?.issuesCount || undefined, badgeColor: 'rose' },
    { id: 'budget', label: 'Budget', icon: DollarSign },
    { id: 'communication', label: 'Communication', icon: Megaphone },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: (campaignData.metrics?.alertsUnreadCount ?? campaignData.issuesAndAlerts?.length) || undefined, badgeColor: 'amber' },
    { id: 'activity_log', label: 'Activity Log', icon: Clock }
  ];

  return (
    <div className="space-y-6">
      {verificationMessage === 'Campaign verification successful.' && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">Campaign verification successful.</span>
          </div>
          <button 
            onClick={() => setVerificationMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Bar with Authoritative Context */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Title & Subtitle */}
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Campaign Admin Dashboard
              </h1>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-wider rounded-md">
                Admin OS
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Welcome, <strong className="text-slate-800 font-bold">{currentUser?.name || campaignData.candidate?.name || 'Authorized User'}</strong> — {
                currentUser?.role === 'candidate' ? 'Candidate Command' :
                currentUser?.role === 'super_admin' ? 'Super Admin HQ' :
                'Campaign Admin'
              } {campaignData.manager?.name ? `• Lead Manager: ${campaignData.manager.name}` : ''}
            </p>
          </div>

          {/* Right: Candidate Context Switcher & Alerts */}
          <div className="flex items-center space-x-3">
            {/* Candidate Context Dropdown / Indicator */}
            <div className="relative">
              <button
                onClick={() => {
                  if (isSuper) {
                    setIsCandidateDropdownOpen(!isCandidateDropdownOpen);
                  }
                }}
                className={`flex items-center space-x-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 transition-colors ${
                  isSuper ? 'hover:bg-slate-100 cursor-pointer' : 'cursor-default'
                }`}
                title={isSuper ? 'Switch candidate campaign (Super Admin)' : 'Authoritative Scoped Identity'}
              >
                <img
                  src={campaignData.candidate?.avatar}
                  alt={campaignData.candidate?.name}
                  className="w-5 h-5 rounded-full object-cover border border-slate-300"
                />
                <span className="hidden sm:inline">{campaignData.candidate?.name} ({campaignData.constituency?.name})</span>
                <span className="sm:hidden">{campaignData.constituency?.name}</span>
                {isSuper ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" title="Authoritative Scope Locked" />
                )}
              </button>

              {isCandidateDropdownOpen && isSuper && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Select Active Candidate (PostgreSQL)
                  </div>
                  {availableCandidates.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleSelectCandidate(p.id)}
                      className={`w-full p-2.5 rounded-xl text-left flex items-center space-x-3 cursor-pointer transition-colors ${
                        campaignData.candidate?.id === p.id
                          ? 'bg-blue-50 text-blue-900 border border-blue-200'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0">
                        {p.name ? p.name[0] : 'C'}
                      </div>
                      <div className="truncate">
                        <div className="font-bold truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.constituency} • {p.party}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Refresh live data button */}
            <button
              onClick={() => loadDashboardData(selectedCandidateId)}
              className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Refresh Live PostgreSQL Data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {/* Alerts Notification Button with Live Unread Badge */}
            <button
              onClick={() => setIsAlertsDrawerOpen(!isAlertsDrawerOpen)}
              className="relative p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
              title="Campaign Alerts"
            >
              <Bell className="w-4 h-4" />
              {(campaignData.metrics?.alertsUnreadCount ?? campaignData.issuesAndAlerts?.length ?? 0) > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white font-black text-[9px] rounded-full flex items-center justify-center">
                  {campaignData.metrics?.alertsUnreadCount ?? campaignData.issuesAndAlerts?.length}
                </span>
              )}
            </button>

            {/* User Profile Avatar */}
            <div className="flex items-center space-x-1.5 p-1.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                {(currentUser?.name || campaignData.candidate?.name || 'U')[0]}
              </div>
            </div>
          </div>
        </div>


        {/* Horizontal Navigation Menu for Campaign Admin */}
        <div className="flex items-center space-x-1 overflow-x-auto pt-4 mt-3 border-t border-slate-100 text-xs no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-xl font-bold whitespace-nowrap cursor-pointer transition-all flex items-center space-x-1.5 shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeColor === 'rose'
                        ? 'bg-rose-100 text-rose-800'
                        : item.badgeColor === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main View Area */}
      <div className="min-h-[500px]">
        {activeTab === 'dashboard' && (
          <CampaignAdminDashboardView
            campaign={campaignData}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenCreateTask={() => setActiveTab('tasks')}
            onOpenCreateProgram={() => setActiveTab('programs')}
            onOpenAddObjective={() => setActiveTab('plan')}
          />
        )}

        {activeTab === 'setup' && (
          <CampaignSetupWizard
            key={campaignData.candidate?.id || campaignData.dbId || campaignData.id}
            campaign={campaignData}
            onUpdateCampaign={handleSaveCampaignSetup}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'plan' && (
          <CampaignPlanView
            campaign={campaignData}
            onAddObjective={handleAddObjective}
            onUpdateObjective={handleUpdateCampaign}
          />
        )}

        {activeTab === 'team' && (
          <CampaignAdminTeamView
            campaign={campaignData}
            onNavigateGlobal={onNavigateGlobal}
            onOpenMyCampaignTeam={onOpenMyCampaignTeam}
          />
        )}

        {activeTab === 'booths' && (
          <CampaignAdminBoothsView campaign={campaignData} onNavigateGlobal={onNavigateGlobal} />
        )}

        {activeTab === 'tasks' && (
          <CampaignAdminTasksView
            campaign={campaignData}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateCampaign}
            onRefreshCampaign={() => loadDashboardData(selectedCandidateId)}
          />
        )}

        {activeTab === 'programs' && (
          <CampaignProgramsView
            campaign={campaignData}
            onAddProgram={handleAddProgram}
            onUpdateProgram={handleUpdateProgram}
          />
        )}

        {activeTab === 'surveys' && (
          <CampaignAdminSurveysView
            campaign={campaignData}
            onRefreshCampaign={() => loadDashboardData(selectedCandidateId)}
          />
        )}

        {activeTab === 'issues' && (
          <CampaignAdminIssuesView campaign={campaignData} />
        )}

        {activeTab === 'budget' && (
          <CampaignAdminBudgetView
            campaign={campaignData}
            onRefreshCampaign={() => loadDashboardData(selectedCandidateId)}
          />
        )}

        {activeTab === 'communication' && (
          <CampaignAdminCommunicationView
            campaign={campaignData}
            onConfigUpdated={() => loadDashboardData(selectedCandidateId)}
          />
        )}

        {activeTab === 'alerts' && (
          <CampaignAdminAlertsView
            campaign={campaignData}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onAlertsChanged={() => loadDashboardData(selectedCandidateId)}
          />
        )}

        {activeTab === 'activity_log' && (
          <CampaignAdminActivityLogView campaign={campaignData} />
        )}
      </div>

      {/* Alerts Drawer Slide-over / Modal */}
      {isAlertsDrawerOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-end z-50 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md h-full shadow-2xl p-6 space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Bell className="w-4 h-4 text-amber-600" />
                <span>Campaign Alerts ({campaignData.issuesAndAlerts?.length || 0})</span>
              </h3>
              <button
                onClick={() => setIsAlertsDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(campaignData.issuesAndAlerts || []).length === 0 ? (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                  No active open or acknowledged alerts for this campaign.
                </div>
              ) : (
                campaignData.issuesAndAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    onClick={async () => {
                      if (!alert.isRead && typeof alert.id === 'number') {
                        markCampaignAlertReadApi(alert.id, {
                          candidateId: campaignData.candidate?.id,
                          campaignId: campaignData.dbId
                        })
                          .then(() => loadDashboardData(selectedCandidateId))
                          .catch(() => {});
                      }
                      setIsAlertsDrawerOpen(false);
                      setActiveTab(alert.linkTab || 'alerts');
                    }}
                    className={`p-3.5 border rounded-xl cursor-pointer transition-colors ${
                      !alert.isRead
                        ? 'bg-amber-50/80 border-amber-300 hover:bg-amber-100/70'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 flex items-start justify-between gap-2">
                      <span>{alert.title || alert.text}</span>
                      {!alert.isRead && (
                        <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[9px] shrink-0">NEW</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 font-medium mt-1">
                      {alert.category} • Severity: {alert.severity} • Status: {alert.status || 'Open'}
                    </div>
                  </div>
                ))
              )}

              <button
                onClick={() => {
                  setIsAlertsDrawerOpen(false);
                  setActiveTab('alerts');
                }}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Open Full Critical Alerts Center
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
