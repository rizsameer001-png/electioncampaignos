import React, { useState, useEffect } from 'react';
import {
  Users,
  GitBranch,
  CheckSquare,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  LayoutDashboard,
  DoorOpen,
  ClipboardList,
  MapPin,
  User,
  AlertCircle,
  CheckCircle2,
  Plus,
  X,
  Paperclip,
  ExternalLink,
  Radio
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getScopedTeam,
  getScopedTasks,
  updateScopedTask,
  createScopedTask,
  getHierarchyTree,
  createCampaignAssignment,
  updateCampaignManagerPhoto,
  fetchCampaignManagersFromAPI,
  fetchCurrentCampaignManager,
  fetchScopedTeamsFromAPI,
  fetchScopedTasksFromAPI,
  fetchCmHubActivityApi,
  fetchCmHubReportsApi,
  fetchCmHubConstituencyApi,
  fetchCmHubAlertsApi,
  acknowledgeCmAlertApi
} from '../../services/campaignManagerService.js';
import { normalizeTaskStatus } from '../../utils/canonicalTaskStatus.js';
import { fetchLiveGpsVolunteers } from '../../services/gpsTrackingService.js';
import { fetchRealtimeStreamUrl } from '../../services/campaignSurveysAlertsService.js';
import electoralHubService from '../../services/electoralHubService.js';
import { CampaignManagerHeader } from './CampaignManagerHeader.jsx';
import { CampaignManagerMetrics } from './CampaignManagerMetrics.jsx';
import { CampaignManagerTeamView } from './CampaignManagerTeamView.jsx';
import { CampaignManagerHierarchyView } from './CampaignManagerHierarchyView.jsx';
import { CampaignManagerTasksView } from './CampaignManagerTasksView.jsx';
import { CampaignManagerPerformanceView } from './CampaignManagerPerformanceView.jsx';
import { CampaignManagerProfileView } from './CampaignManagerProfileView.jsx';
import { CandidateAssignmentModal } from './CandidateAssignmentModal.jsx';
import { AccessControlInspectorModal } from './AccessControlInspectorModal.jsx';
import UserElectionCountdown from '../roadmap/UserElectionCountdown.jsx';
import ConstituencyIntelModule from '../constituency/ConstituencyIntelModule.jsx';
import { FieldTelemetryDashboard } from '../telemetry/FieldTelemetryDashboard.jsx';

export const CampaignManagerHub = () => {
  const { currentUser, role } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [allManagers, setAllManagers] = useState([]);
  const [currentManager, setCurrentManager] = useState(null);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [allAssignments, setAllAssignments] = useState([]);

  const [activeTab, setActiveTab] = useState('team');
  const [scopedTeam, setScopedTeam] = useState([]);
  const [scopedTasks, setScopedTasks] = useState([]);
  const [hierarchyTree, setHierarchyTree] = useState(null);

  // Live CM Hub Datasets (PostgreSQL)
  const [cmActivity, setCmActivity] = useState({ canvassLogs: [], attendance: [], submissions: [], programs: [], feed: [] });
  const [cmReports, setCmReports] = useState({ mandateSummary: {}, childTaskSummary: {}, volunteerLeaderboard: [], submissions: [], reviewHistory: [] });
  const [cmConstituency, setCmConstituency] = useState(null);
  const [cmAlerts, setCmAlerts] = useState({ alerts: [], notifications: [] });
  const [electoralSummary, setElectoralSummary] = useState(null);
  const [liveGpsRoster, setLiveGpsRoster] = useState([]);
  const [cmHubLoading, setCmHubLoading] = useState(false);
  const [cmHubError, setCmHubError] = useState(null);
  const [acknowledgingAlertId, setAcknowledgingAlertId] = useState(null);

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showInspectorModal, setShowInspectorModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [selectedMemberForTask, setSelectedMemberForTask] = useState(null);
  const [quickCoVolunteerIds, setQuickCoVolunteerIds] = useState([]);
  const [taskCreateError, setTaskCreateError] = useState(null);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);

  const loadCmOperationalFeeds = async (candidateIdOverride) => {
    const scopedCandId = candidateIdOverride || activeAssignment?.candidateId;
    setCmHubLoading(true);
    setCmHubError(null);
    try {
      const [actData, repData, constData, alertData, gpsData, summaryRes] = await Promise.all([
        fetchCmHubActivityApi(scopedCandId).catch(() => null),
        fetchCmHubReportsApi().catch(() => null),
        fetchCmHubConstituencyApi().catch(() => null),
        fetchCmHubAlertsApi().catch(() => null),
        fetchLiveGpsVolunteers(scopedCandId ? { candidateId: scopedCandId } : {}).catch(() => []),
        electoralHubService.getElectoralAnalyticsSummary().catch(() => null)
      ]);
      if (actData) setCmActivity(actData);
      if (repData) setCmReports(repData);
      if (constData) setCmConstituency(constData);
      if (alertData) setCmAlerts({
        alerts: Array.isArray(alertData.alerts) ? alertData.alerts : [],
        notifications: Array.isArray(alertData.notifications) ? alertData.notifications : []
      });
      if (Array.isArray(gpsData)) setLiveGpsRoster(gpsData);
      if (summaryRes?.summary) setElectoralSummary(summaryRes.summary);
    } catch (err) {
      setCmHubError(err?.message || 'Failed to load operational telemetry.');
    } finally {
      setCmHubLoading(false);
    }
  };

  // Authoritative data loading anchored to authenticated session
  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      // 1. If authenticated as Campaign Manager, fetch authoritative profile & scope directly from /me
      if (role === 'campaign_manager' || (currentUser && currentUser.role === 'campaign_manager')) {
        const meData = await fetchCurrentCampaignManager();
        if (meData && meData.success) {
          const mgr = meData.manager;
          const activeAsg = meData.activeAssignment;
          const assignmentsList = meData.allAssignments || (activeAsg ? [activeAsg] : []);

          setCurrentManager(mgr);
          setAllManagers(mgr ? [mgr] : []);
          setAllAssignments(assignmentsList);
          setActiveAssignment(activeAsg || null);

          if (activeAsg && activeAsg.id) {
            const [liveTeams, liveTasks] = await Promise.all([
              fetchScopedTeamsFromAPI(activeAsg.id),
              fetchScopedTasksFromAPI(activeAsg.id)
            ]);
            setScopedTeam(liveTeams || []);
            setScopedTasks(liveTasks || []);
            setHierarchyTree(getHierarchyTree(activeAsg.id, activeAsg, liveTeams || []));
            loadCmOperationalFeeds();
          } else {
            setScopedTeam([]);
            setScopedTasks([]);
            setHierarchyTree(null);
          }
          return;
        } else {
          setCurrentManager(null);
          setActiveAssignment(null);
          setScopedTeam([]);
          setScopedTasks([]);
          setHierarchyTree(null);
          return;
        }
      }

      // 2. Candidate or Admin flow
      const managers = await fetchCampaignManagersFromAPI();
      if (Array.isArray(managers) && managers.length > 0) {
        setAllManagers(managers);
        const firstMgr = managers[0];
        setCurrentManager(firstMgr);
        const assignmentsList = firstMgr.assignments || [];
        setAllAssignments(assignmentsList);
        const firstAsg = assignmentsList[0] || null;
        setActiveAssignment(firstAsg);

        if (firstAsg && firstAsg.id) {
          const [liveTeams, liveTasks] = await Promise.all([
            fetchScopedTeamsFromAPI(firstAsg.id),
            fetchScopedTasksFromAPI(firstAsg.id)
          ]);
          setScopedTeam(liveTeams || []);
          setScopedTasks(liveTasks || []);
          setHierarchyTree(getHierarchyTree(firstAsg.id, firstAsg, liveTeams || []));
          loadCmOperationalFeeds();
        }
      } else {
        setAllManagers([]);
        setCurrentManager(null);
        setActiveAssignment(null);
        setAllAssignments([]);
        setScopedTeam([]);
        setScopedTasks([]);
        setHierarchyTree(null);
      }
    } catch (err) {
      console.error('[CampaignManagerHub] Error loading authoritative data:', err);
      setLoadError('Failed to load campaign operations data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id, currentUser?.email, role]);

  useEffect(() => {
    if (activeAssignment?.id && ['team', 'overview', 'activity', 'reports', 'constituency', 'alerts'].includes(activeTab)) {
      loadCmOperationalFeeds(activeAssignment?.candidateId);
    }
  }, [activeTab, activeAssignment?.id]);

  useEffect(() => {
    if (!activeAssignment?.id) return undefined;
    let eventSource = null;
    let isCancelled = false;
    (async () => {
      try {
        if (typeof EventSource === 'undefined') return;
        const streamUrl = await fetchRealtimeStreamUrl();
        if (isCancelled || !streamUrl) return;
        eventSource = new EventSource(streamUrl);
        eventSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed?.event === 'FIELD_ACTIVITY_RECORDED' || parsed?.event === 'TELEMETRY_UPDATED' || parsed?.event === 'GPS_UPDATED') {
              loadCmOperationalFeeds(activeAssignment?.candidateId);
            }
          } catch {}
        };
      } catch {}
    })();
    return () => {
      isCancelled = true;
      if (eventSource) eventSource.close();
    };
  }, [activeAssignment?.id, activeAssignment?.candidateId]);

  // Handle assignment switch (only amongst authorized assignments)
  const handleSelectAssignment = async (newAssignmentId) => {
    const targetAsg = allAssignments.find((a) => a.id === newAssignmentId);
    if (targetAsg) {
      setActiveAssignment(targetAsg);
      try {
        const [liveTeams, liveTasks] = await Promise.all([
          fetchScopedTeamsFromAPI(targetAsg.id),
          fetchScopedTasksFromAPI(targetAsg.id)
        ]);
        setScopedTeam(liveTeams || []);
        setScopedTasks(liveTasks || []);
        setHierarchyTree(getHierarchyTree(targetAsg.id, targetAsg, liveTeams || []));
        loadCmOperationalFeeds();
      } catch (err) {
        console.warn('Error fetching scoped data on switch:', err);
      }
    }
  };

  const refreshTasksAndFeeds = async () => {
    if (activeAssignment?.id) {
      const liveTasks = await fetchScopedTasksFromAPI(activeAssignment.id);
      if (Array.isArray(liveTasks)) setScopedTasks(liveTasks);
    }
    await loadCmOperationalFeeds();
  };

  // Handle updating task
  const handleUpdateTask = async (updatedTask) => {
    const saved = await updateScopedTask(updatedTask);
    await refreshTasksAndFeeds();
    return saved;
  };

  // Handle creating task via PostgreSQL API
  const handleCreateTask = async (taskData) => {
    if (!activeAssignment || !activeAssignment.candidateId || !activeAssignment.managerId) {
      throw new Error('No authorized active campaign assignment found for authenticated user. Task creation is disabled.');
    }

    const payload = {
      ...taskData,
      candidateId: activeAssignment.candidateId,
      managerId: activeAssignment.managerId,
      campaignId: activeAssignment.campaignId || (activeAssignment.candidateId ? `camp-${activeAssignment.candidateId}` : undefined),
      assignmentId: activeAssignment.id
    };

    const created = await createScopedTask(payload);
    await refreshTasksAndFeeds();
    return created;
  };

  const handleAcknowledgeAlert = async (alertId) => {
    if (!alertId) return;
    setAcknowledgingAlertId(alertId);
    setCmHubError(null);
    try {
      await acknowledgeCmAlertApi(alertId);
      await loadCmOperationalFeeds();
    } catch (err) {
      setCmHubError(err?.message || 'Failed to acknowledge alert.');
    } finally {
      setAcknowledgingAlertId(null);
    }
  };

  // Handle new assignment save (Candidate / Admin flow)
  const handleSaveAssignment = (assignmentParams) => {
    createCampaignAssignment(assignmentParams);
    loadData();
  };

  // Handle updating manager photo
  const handleUpdateManagerPhoto = (photoUrl) => {
    if (currentManager?.id) {
      updateCampaignManagerPhoto(currentManager.id, photoUrl);
      setCurrentManager((prev) => (prev ? { ...prev, avatar: photoUrl } : null));
    }
  };

  // 1. Loading State: Never temporarily display another manager or stale data
  if (isLoading) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
        <Loader2 className="w-9 h-9 animate-spin text-blue-600" />
        <div className="text-center space-y-1">
          <p className="text-sm font-black text-slate-800">
            Verifying Session & Authorized Campaign Scope...
          </p>
          <p className="text-xs text-slate-400 font-medium">
            Authoritatively resolving database identity and electoral assignment
          </p>
        </div>
      </div>
    );
  }

  // 2. Explicit Error State: Never disguise API failure as missing assignment
  if (loadError) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-rose-200 shadow-2xs text-center space-y-4 max-w-lg mx-auto my-8">
        <div className="p-3.5 bg-rose-50 rounded-2xl text-rose-600 border border-rose-200 inline-block shadow-2xs">
          <AlertCircle className="w-8 h-8 mx-auto" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-slate-900">
            Unable to Load Campaign Operations
          </h2>
          <p className="text-xs text-rose-700 font-semibold leading-relaxed">
            {loadError}
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // 3. Empty State: No authorized assignment exists
  if (!currentManager || !activeAssignment) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-slate-200/80 shadow-2xs text-center space-y-4 max-w-lg mx-auto my-8">
        <div className="p-3.5 bg-amber-50 rounded-2xl text-amber-600 border border-amber-200 inline-block shadow-2xs">
          <ShieldAlert className="w-8 h-8 mx-auto" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-slate-900">
            No Authorized Campaign Assignment
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {currentUser?.name ? `${currentUser.name} (${currentUser.email})` : 'Your account'} is verified in the system, but does not currently have an active candidate or constituency operational scope assigned.
          </p>
          <p className="text-[11px] text-slate-400">
            Please contact your Campaign Administrator or Candidate to assign your operational constituency.
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
        >
          Refresh Assignment Status
        </button>
      </div>
    );
  }

  const openAlertsCount = (cmAlerts.alerts || []).filter((a) => a.status === 'Open').length;
  const pendingMandatesCount = scopedTasks.filter(
    (t) => !t.parentTaskId && (t.managerAcceptanceStatus || 'Pending') === 'Pending'
  ).length;
  const childTasksCount = scopedTasks.reduce((acc, t) => acc + (Array.isArray(t.childTasks) ? t.childTasks.length : 0), 0);

  // 3. Authorized View
  return (
    <div className="space-y-6 pb-12">
      {/* Dynamic Header Component */}
      <CampaignManagerHeader
        manager={currentManager}
        activeAssignment={activeAssignment}
        allAssignments={allAssignments}
        onSelectAssignment={handleSelectAssignment}
        onOpenAssignModal={() => setShowAssignModal(true)}
        onOpenInspectorModal={() => setShowInspectorModal(true)}
        onOpenCreateTaskModal={() => setShowCreateTaskModal(true)}
        onUpdateManagerPhoto={handleUpdateManagerPhoto}
        allManagers={allManagers}
      />

      {/* User-scoped active election countdown */}
      <UserElectionCountdown
        assignmentId={activeAssignment?.id || null}
        campaignId={activeAssignment?.campaignId || null}
        candidateId={activeAssignment?.candidateId || null}
      />

      {/* Scoped Metrics Grid */}
      <CampaignManagerMetrics
        activeAssignment={activeAssignment}
        cmConstituency={cmConstituency}
        campaignActivitySummary={electoralSummary?.campaignActivitySummary || cmConstituency?.campaignActivitySummary}
      />

      {/* Main Tab Navigation */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl shadow-2xs p-1.5 px-3 overflow-x-auto text-xs font-bold gap-1">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Live Command Center</span>
        </button>

        <button
          onClick={() => setActiveTab('team')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'team'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Campaign Team ({scopedTeam.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'tasks'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Tasks & Assignments ({scopedTasks.length})</span>
          {pendingMandatesCount > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${activeTab === 'tasks' ? 'bg-white text-blue-700' : 'bg-amber-100 text-amber-800'}`}>
              {pendingMandatesCount} New
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'activity'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <DoorOpen className="w-4 h-4" />
          <span>Campaign Activities</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'reports'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Reports & Review</span>
        </button>

        <button
          onClick={() => setActiveTab('performance')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'performance'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Performance</span>
        </button>

        <button
          onClick={() => setActiveTab('constituency')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'constituency'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Constituency</span>
        </button>

        <button
          onClick={() => setActiveTab('telemetry')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'telemetry'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Field Telemetry</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <User className="w-4 h-4" />
          <span>My Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'alerts'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>Alerts</span>
          {openAlertsCount > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${activeTab === 'alerts' ? 'bg-white text-blue-700' : 'bg-rose-100 text-rose-700'}`}>
              {openAlertsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setShowInspectorModal(true)}
          className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-purple-700 hover:bg-purple-50 transition-all cursor-pointer whitespace-nowrap ml-auto"
        >
          <ShieldCheck className="w-4 h-4 text-purple-600" />
          <span>Access & Leakage Inspector</span>
        </button>
      </div>

      {/* Render Active View Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {cmHubError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold">{cmHubError}</span>
              <button
                type="button"
                onClick={() => loadCmOperationalFeeds(activeAssignment?.candidateId)}
                className="px-3 py-1 bg-white border border-rose-300 text-rose-700 font-bold rounded-lg hover:bg-rose-100 cursor-pointer shrink-0"
              >
                Retry Sync
              </button>
            </div>
          )}

          {/* Live Command Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Candidate Mandates</span>
              <span className="text-xl font-black text-slate-900">{scopedTasks.length}</span>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-amber-600 uppercase block">Pending Acceptance</span>
              <span className="text-xl font-black text-amber-700">{pendingMandatesCount}</span>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-indigo-600 uppercase block">Child Volunteer Tasks</span>
              <span className="text-xl font-black text-indigo-700">{childTasksCount}</span>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-blue-600 uppercase block">Field Activity Logs</span>
              <span className="text-xl font-black text-blue-700">{cmActivity.canvassLogs?.length || 0}</span>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-emerald-600 uppercase block">Booth Coverage</span>
              <span className="text-xl font-black text-emerald-700">
                {cmConstituency
                  ? `${cmConstituency.coveredBooths}/${cmConstituency.totalBooths}`
                  : (activeAssignment?.metrics?.booths != null ? `${activeAssignment.metrics.booths}` : 'Unavailable')}
              </span>
            </div>
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold text-rose-600 uppercase block">Open Alerts</span>
              <span className="text-xl font-black text-rose-700">{openAlertsCount}</span>
            </div>
          </div>

          <CampaignManagerHierarchyView
            hierarchyTree={hierarchyTree}
            activeAssignment={activeAssignment}
            onSelectMember={() => {}}
          />

          {/* Live Operational Feed Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-black text-slate-900">Recent Operational Activity Stream</h3>
              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className="text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
              >
                View Full Activity →
              </button>
            </div>
            {(cmActivity.feed || []).length === 0 ? (
              <p className="text-slate-500 py-3">No recent operational events recorded in this campaign scope yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {cmActivity.feed.slice(0, 6).map((item) => (
                  <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 truncate">{item.title}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">
                      <strong>{item.actor}:</strong> {item.description || 'Logged'}
                    </p>
                    {(item.meta?.latitude != null && item.meta?.longitude != null || item.meta?.evidenceUrl || item.meta?.relatedTaskId) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        {item.meta?.latitude != null && item.meta?.longitude != null && (
                          <a
                            href={`https://www.openstreetmap.org/?mlat=${item.meta.latitude}&mlon=${item.meta.longitude}#map=16/${item.meta.latitude}/${item.meta.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono"
                          >
                            <MapPin className="w-2.5 h-2.5" />
                            <span>{Number(item.meta.latitude).toFixed(4)}, {Number(item.meta.longitude).toFixed(4)}</span>
                          </a>
                        )}
                        {item.meta?.evidenceUrl && (
                          <a
                            href={item.meta.evidenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold"
                          >
                            <Paperclip className="w-2.5 h-2.5" />
                            <span>{item.meta?.evidenceCount || 1} File{(item.meta?.evidenceCount || 1) > 1 ? 's' : ''}</span>
                          </a>
                        )}
                        {item.meta?.relatedTaskId && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                            Task #{item.meta.relatedTaskId}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'team' && (
        <CampaignManagerTeamView
          team={scopedTeam}
          activeAssignment={activeAssignment}
          onAssignTaskToMember={(member) => {
            setSelectedMemberForTask(member);
            setQuickCoVolunteerIds([]);
            setShowCreateTaskModal(true);
          }}
        />
      )}

      {activeTab === 'tasks' && (
        <CampaignManagerTasksView
          tasks={scopedTasks}
          team={scopedTeam}
          activeAssignment={activeAssignment}
          onUpdateTask={handleUpdateTask}
          onCreateTask={handleCreateTask}
          onRefreshTasks={refreshTasksAndFeeds}
        />
      )}

      {activeTab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">Campaign Activities & Ground Execution Logs</h3>
              <p className="text-[11px] text-slate-500">Live door-to-door logs, volunteer booth check-ins, task submissions, and scheduled programs</p>
            </div>
            <button
              type="button"
              onClick={loadCmOperationalFeeds}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer self-start"
            >
              {cmHubLoading ? 'Refreshing...' : 'Refresh Activity'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
              <span className="font-bold text-amber-900 uppercase text-[10px]">Ground Field Logs</span>
              <div className="text-2xl font-black text-amber-900">{cmActivity.canvassLogs?.length || 0}</div>
            </div>
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
              <span className="font-bold text-emerald-900 uppercase text-[10px]">Booth Check-Ins</span>
              <div className="text-2xl font-black text-emerald-900">{cmActivity.attendance?.length || 0}</div>
            </div>
            <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200 space-y-1">
              <span className="font-bold text-purple-900 uppercase text-[10px]">Task Submissions</span>
              <div className="text-2xl font-black text-purple-900">{cmActivity.submissions?.length || 0}</div>
            </div>
            <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 space-y-1">
              <span className="font-bold text-blue-900 uppercase text-[10px]">Campaign Programs</span>
              <div className="text-2xl font-black text-blue-900">{cmActivity.programs?.length || 0}</div>
            </div>
          </div>

          {/* Volunteer Live GPS Sharing Status Roster */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-blue-600" />
                <span>Volunteer Live GPS Sharing Status ({liveGpsRoster.length})</span>
              </h4>
              <span className="text-[10px] font-bold text-emerald-700">
                {liveGpsRoster.filter(v => v.isLive).length} Live • {liveGpsRoster.filter(v => v.isStale).length} Stale (&gt;5m)
              </span>
            </div>
            {liveGpsRoster.length === 0 ? (
              <p className="text-slate-500 text-[11px]">No volunteer GPS status records in this campaign scope yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {liveGpsRoster.map((vol) => (
                  <div key={vol.id || vol.volunteerId} className="p-2.5 bg-white rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 truncate">{vol.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${
                        vol.isStale
                          ? 'bg-amber-100 text-amber-800'
                          : vol.isLive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {vol.statusLabel || (vol.isStale ? 'Stale (>5m)' : vol.isLive ? 'Live Sharing' : 'Stopped')}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-600 truncate">
                      {vol.wardName || 'Assigned Ward'}{vol.assignedBooth ? ` • ${vol.assignedBooth}` : ''}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>
                        {vol.lat != null && vol.lng != null
                          ? `${Number(vol.lat).toFixed(4)}, ${Number(vol.lng).toFixed(4)}${vol.gpsAccuracyMeters != null ? ` (±${vol.gpsAccuracyMeters}m)` : ''}`
                          : 'No GPS fix'}
                      </span>
                      <span>{vol.lastPing || 'No ping'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Live Ground Activity Timeline</h4>
              {(cmActivity.feed || []).length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
                  No field activity logs recorded yet in this constituency scope.
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {cmActivity.feed.map((evt) => (
                    <div key={evt.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{evt.title}</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                          {String(evt.category || '').replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-slate-700">{evt.description || 'Completed'}</p>
                      {(evt.meta?.latitude != null && evt.meta?.longitude != null || evt.meta?.evidenceUrl || evt.meta?.relatedTaskId || evt.meta?.boothNumber) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {evt.meta?.boothNumber && (
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                              Booth #{evt.meta.boothNumber}
                            </span>
                          )}
                          {evt.meta?.latitude != null && evt.meta?.longitude != null && (
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${evt.meta.latitude}&mlon=${evt.meta.longitude}#map=16/${evt.meta.latitude}/${evt.meta.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono hover:bg-emerald-100"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>
                                {Number(evt.meta.latitude).toFixed(4)}, {Number(evt.meta.longitude).toFixed(4)}
                                {evt.meta?.gpsAccuracy != null ? ` (±${evt.meta.gpsAccuracy}m)` : ''}
                              </span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                          {evt.meta?.evidenceUrl && (
                            <a
                              href={evt.meta.evidenceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold hover:bg-blue-100"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span>{evt.meta?.evidenceCount || 1} Evidence</span>
                            </a>
                          )}
                          {evt.meta?.relatedTaskId && (
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                              Task #{evt.meta.relatedTaskId}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span>Volunteer: <strong>{evt.actor || 'Field Volunteer'}</strong></span>
                        <span>{evt.timestamp ? new Date(evt.timestamp).toLocaleString() : ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Authorized Campaign Programs & Events</h4>
              {(cmActivity.programs || []).length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
                  No campaign programs scheduled yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {cmActivity.programs.map((prog) => (
                    <div key={prog.id} className="p-3 bg-blue-50/50 rounded-xl border border-blue-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{prog.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                          {prog.status || prog.programType || 'Program'}
                        </span>
                      </div>
                      <p className="text-slate-600">{prog.description || prog.location || 'Campaign field program'}</p>
                      <div className="text-[10px] text-slate-500">
                        {prog.eventDate ? new Date(prog.eventDate).toLocaleDateString() : ''} {prog.location ? `• ${prog.location}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">Reports & Review Summary</h3>
              <p className="text-[11px] text-slate-500">
                Territory: <strong>{cmConstituency?.acName || activeAssignment?.constituencyName || 'Authorized Territory'}</strong>
                {activeAssignment?.candidateName ? ` • Candidate: ${activeAssignment.candidateName}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={loadCmOperationalFeeds}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer self-start"
            >
              {cmHubLoading ? 'Syncing...' : 'Sync Reports'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Candidate Parent Mandates</h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-slate-900">{cmReports.mandateSummary?.total ?? 0}</div>
                  <div className="text-[10px] text-slate-500">Total</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-purple-700">{cmReports.mandateSummary?.inReview ?? 0}</div>
                  <div className="text-[10px] text-slate-500">In Review</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-emerald-700">{cmReports.mandateSummary?.completed ?? 0}</div>
                  <div className="text-[10px] text-slate-500">Approved</div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Child Volunteer Execution Tasks</h4>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-slate-900">{cmReports.childTaskSummary?.total ?? 0}</div>
                  <div className="text-[10px] text-slate-500">Total</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-blue-700">{cmReports.childTaskSummary?.inProgress ?? 0}</div>
                  <div className="text-[10px] text-slate-500">Active</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-amber-700">{cmReports.childTaskSummary?.correctionRequired ?? 0}</div>
                  <div className="text-[10px] text-slate-500">Correction</div>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <div className="text-lg font-black text-purple-700">{cmReports.childTaskSummary?.inReview ?? 0}</div>
                  <div className="text-[10px] text-slate-500">In Review</div>
                </div>
              </div>
            </div>
          </div>

          {/* Volunteer Execution Leaderboard */}
          <div className="space-y-2">
            <h4 className="font-black text-slate-800 uppercase text-[11px]">Volunteer Execution Summary ({cmReports.volunteerLeaderboard?.length || 0})</h4>
            {(cmReports.volunteerLeaderboard || []).length === 0 ? (
              <p className="text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">No scoped volunteers found.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                      <th className="p-2.5">Volunteer</th>
                      <th className="p-2.5">Ward / Booth</th>
                      <th className="p-2.5">Assigned</th>
                      <th className="p-2.5">Completed</th>
                      <th className="p-2.5">Field Logs</th>
                      <th className="p-2.5">Check-Ins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cmReports.volunteerLeaderboard.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-slate-900">{v.name} <span className="text-[10px] text-slate-500 font-normal">({v.designation})</span></td>
                        <td className="p-2.5 text-slate-600">{v.ward} • {v.booth}</td>
                        <td className="p-2.5 font-bold">{v.assignedCount}</td>
                        <td className="p-2.5 font-bold text-emerald-700">{v.completedCount}</td>
                        <td className="p-2.5 font-bold text-blue-700">{v.fieldLogsCount}</td>
                        <td className="p-2.5 font-bold text-purple-700">{v.attendanceCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Review History Audit Trail */}
          <div className="space-y-2">
            <h4 className="font-black text-slate-800 uppercase text-[11px]">Task Review & Approval Audit Trail ({cmReports.reviewHistory?.length || 0})</h4>
            {(cmReports.reviewHistory || []).length === 0 ? (
              <p className="text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">No review decisions recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {cmReports.reviewHistory.map((rh) => (
                  <div key={rh.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        {rh.reviewer_name || 'Reviewer'} ({rh.reviewer_role}) — <span className="text-blue-700 uppercase">{String(rh.decision || '').replace(/_/g, ' ')}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5">{rh.comments || 'No comments'}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {rh.created_at ? new Date(rh.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <CampaignManagerPerformanceView
          team={scopedTeam}
          tasks={scopedTasks}
          activeAssignment={activeAssignment}
        />
      )}

      {activeTab === 'constituency' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">Constituency & Booth Coverage</h3>
                {cmConstituency?.scopeStatus && (
                  <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[10px] font-black text-blue-800 uppercase">
                    {cmConstituency.scopeLevel || cmConstituency.operationalScopeLevel || 'SCOPED'} • {cmConstituency.scopeStatus}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {[cmConstituency?.scopeName || cmConstituency?.acName || activeAssignment?.constituencyName, cmConstituency?.pcName, cmConstituency?.districtName, cmConstituency?.stateName].filter(Boolean).join(' • ') || 'Authorized Constituency Scope'}
                {cmConstituency?.lastUpdatedAt ? ` • Synced ${new Date(cmConstituency.lastUpdatedAt).toLocaleTimeString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadCmOperationalFeeds(activeAssignment?.candidateId)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer self-start"
            >
              {cmHubLoading ? 'Refreshing...' : 'Refresh Coverage'}
            </button>
          </div>

          {cmHubError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center justify-between gap-3">
              <span className="font-semibold">{cmHubError}</span>
              <button
                type="button"
                onClick={() => loadCmOperationalFeeds(activeAssignment?.candidateId)}
                className="px-2.5 py-1 bg-white border border-rose-300 text-rose-700 font-bold rounded-lg hover:bg-rose-100 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Authorized Scope</span>
              <div className="text-base font-black text-slate-900 mt-1">{cmConstituency?.scopeName || cmConstituency?.acName || activeAssignment?.constituencyName || 'Assigned Scope'}</div>
              {activeAssignment?.operationalScopeLabel && (
                <div className="text-[10px] text-slate-500 mt-0.5 truncate">{activeAssignment.operationalScopeLabel}</div>
              )}
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Registered Electors</span>
              <div className="text-base font-black text-purple-900 mt-1">
                {cmConstituency?.electoralAnalytics?.registeredElectors != null
                  ? Number(cmConstituency.electoralAnalytics.registeredElectors).toLocaleString()
                  : (electoralSummary?.totalElectors != null ? Number(electoralSummary.totalElectors).toLocaleString() : 'Unavailable')}
              </div>
              {cmConstituency?.electoralAnalytics?.acTotalBooths != null && (
                <div className="text-[10px] text-slate-500 mt-0.5">
                  AC Roll Booths: {Number(cmConstituency.electoralAnalytics.acTotalBooths).toLocaleString()}
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Wards in Scope</span>
              <div className="text-base font-black text-blue-900 mt-1">
                {cmConstituency?.totalWards != null
                  ? `${cmConstituency.totalWards} Wards`
                  : (activeAssignment?.wardsCount != null ? `${activeAssignment.wardsCount} Wards` : 'Unavailable')}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Booths Covered</span>
              <div className="text-base font-black text-emerald-700 mt-1">
                {cmConstituency
                  ? `${cmConstituency.coveredBooths} / ${cmConstituency.totalBooths}`
                  : (activeAssignment?.metrics?.booths != null ? `${activeAssignment.metrics.booths} Booths` : 'Unavailable')}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Sensitive Booths</span>
              <div className="text-base font-black text-amber-700 mt-1">
                {cmConstituency?.sensitiveBooths != null ? `${cmConstituency.sensitiveBooths} Booths` : 'Unavailable'}
              </div>
            </div>
          </div>

          {(cmConstituency?.electoralAnalytics?.totalDistrictElectors != null || cmConstituency?.boothToVoterIntegrity || cmConstituency?.gisCoverage) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {cmConstituency?.scopeLevel === 'AC' && cmConstituency?.electoralAnalytics?.totalDistrictElectors != null && (
                <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 space-y-1">
                  <span className="text-[10px] font-black uppercase text-amber-800 block">District Roll Context ({cmConstituency.districtName || 'District'})</span>
                  <div className="text-sm font-black text-amber-950">
                    {Number(cmConstituency.electoralAnalytics.totalDistrictElectors).toLocaleString()} District Electors
                  </div>
                  {cmConstituency.electoralAnalytics.totalDistrictBooths != null && (
                    <div className="text-[11px] text-amber-800 font-semibold">
                      District AC Booths: {Number(cmConstituency.electoralAnalytics.totalDistrictBooths).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {cmConstituency?.boothToVoterIntegrity && (
                <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-emerald-800">Booth-to-Voter Integrity</span>
                    <span className="px-1.5 py-0.5 bg-white border border-emerald-200 rounded text-[10px] font-black text-emerald-800">
                      {cmConstituency.boothToVoterIntegrity.mappingStatus}
                    </span>
                  </div>
                  <div className="text-sm font-black text-emerald-950">
                    {cmConstituency.boothToVoterIntegrity.validMatchedRecords != null
                      ? `${cmConstituency.boothToVoterIntegrity.validMatchedRecords.toLocaleString()} / ${(cmConstituency.boothToVoterIntegrity.totalVoterRecords ?? 0).toLocaleString()} matched`
                      : 'Unavailable'}
                    {cmConstituency.boothToVoterIntegrity.mappingPercentage != null ? ` (${cmConstituency.boothToVoterIntegrity.mappingPercentage}%)` : ''}
                  </div>
                  <div className="text-[10px] text-emerald-800">
                    Unmatched: {cmConstituency.boothToVoterIntegrity.unmatchedRecords ?? 0} • Ambiguous: {cmConstituency.boothToVoterIntegrity.ambiguousRecords ?? 0}
                  </div>
                </div>
              )}

              {cmConstituency?.gisCoverage && (
                <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-blue-800">GIS Boundary & Coords</span>
                    <span className="px-1.5 py-0.5 bg-white border border-blue-200 rounded text-[10px] font-black text-blue-800">
                      {cmConstituency.gisCoverage.coordinatePointsAvailable ? 'GPS Points' : 'No GIS'}
                    </span>
                  </div>
                  <div className="text-sm font-black text-blue-950">
                    {cmConstituency.gisCoverage.polygonBoundariesCount ?? 0} Polygons • {cmConstituency.gisCoverage.boothsWithGpsCount ?? 0}/{cmConstituency.gisCoverage.totalBoothsCount ?? 0} Booths GPS
                  </div>
                  <div className="text-[10px] text-blue-800 truncate">
                    {cmConstituency.gisCoverage.missingDatasetExplanation || 'Area / Boundary Polygons Unavailable'}
                  </div>
                </div>
              )}
            </div>
          )}

          {(cmConstituency?.wards || []).length > 0 && (
            <div className="space-y-2">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Ward Breakdown ({cmConstituency.wards.length})</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {cmConstituency.wards.map((w) => (
                  <div key={w.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-900">{w.name}</div>
                    <div className="text-[11px] text-slate-600">
                      Booths: <strong>{w.coveredBoothsCount}/{w.boothsCount}</strong> covered • Volunteers: <strong>{w.volunteersCount}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(cmConstituency?.booths || []).length > 0 && (
            <div className="space-y-2">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Booth Coverage Matrix ({cmConstituency.booths.length})</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                      <th className="p-2.5">Booth</th>
                      <th className="p-2.5">Voters</th>
                      <th className="p-2.5">Assigned Volunteers</th>
                      <th className="p-2.5">Canvass Logs</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cmConstituency.booths.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-slate-900">
                          {b.boothCode || `#${b.boothNumber}`} — {b.name}
                          {b.isSensitive && (
                            <span className="ml-2 px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">Sensitive</span>
                          )}
                        </td>
                        <td className="p-2.5">{b.totalVoters != null ? Number(b.totalVoters).toLocaleString() : 'Unavailable'}</td>
                        <td className="p-2.5 font-semibold text-slate-700">
                          {b.assignedVolunteers?.length > 0 ? b.assignedVolunteers.map((v) => v.name).join(', ') : 'Unassigned'}
                        </td>
                        <td className="p-2.5 font-bold text-blue-700">{b.canvassLogsCount}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${b.covered ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {b.covered ? 'Covered' : 'Needs Coverage'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200">
            <ConstituencyIntelModule
              embedded
              scopedCandidateId={activeAssignment?.candidateId}
              scopedConstituencyName={cmConstituency?.acName || activeAssignment?.constituencyName}
            />
          </div>
        </div>
      )}

      {activeTab === 'telemetry' && (
        <FieldTelemetryDashboard
          embeddedMode
          scopedCandidateId={activeAssignment?.candidateId}
          scopedConstituencyName={cmConstituency?.acName || activeAssignment?.constituencyName || ''}
          scopedAssignmentLabel={activeAssignment?.operationalScopeLabel || activeAssignment?.operationalScope || ''}
          onNavigateToTasks={() => setActiveTab('tasks')}
          onNavigateToVoters={() => setActiveTab('constituency')}
        />
      )}

      {activeTab === 'profile' && (
        <CampaignManagerProfileView
          currentManager={currentManager}
          activeAssignment={activeAssignment}
        />
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">Active Operational Alerts & Mandate Notifications</h3>
              <p className="text-[11px] text-slate-500">Scoped strictly to your authorized campaign territory</p>
            </div>
            <button
              type="button"
              onClick={loadCmOperationalFeeds}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
            >
              Refresh Alerts
            </button>
          </div>

          {cmHubError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
              {cmHubError}
            </div>
          )}

          {(cmAlerts.alerts || []).length === 0 ? (
            <div className="p-4 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>All scoped team members and booth assignments are synchronized. Zero open operational alerts.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cmAlerts.alerts.map((al) => (
                <div key={al.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        al.severity === 'critical' || al.severity === 'high' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {al.severity || 'warning'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        al.status === 'Open' ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {al.status}
                      </span>
                      <strong className="text-slate-900">{al.title || al.alert_type || 'Operational Alert'}</strong>
                    </div>
                    <p className="text-slate-600">{al.message || al.description}</p>
                    {al.last_triggered_at && (
                      <span className="text-[10px] text-slate-400">
                        Triggered {new Date(al.last_triggered_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {al.status === 'Open' && (
                    <button
                      type="button"
                      disabled={acknowledgingAlertId === al.id}
                      onClick={() => handleAcknowledgeAlert(al.id)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer shrink-0"
                    >
                      {acknowledgingAlertId === al.id ? 'Acknowledging...' : 'Acknowledge'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {(cmAlerts.notifications || []).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h4 className="font-black text-slate-800 uppercase text-[11px]">Recent Scoped Notifications ({cmAlerts.notifications.length})</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {cmAlerts.notifications.map((n) => (
                  <div key={n.id} className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{n.title}</div>
                      <p className="text-slate-600">{n.message}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Candidate -> Campaign Manager Assignment Modal */}
      <CandidateAssignmentModal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        existingManagers={allManagers}
        onSaveAssignment={handleSaveAssignment}
      />

      {/* Access Control & Anti-Data-Leakage Inspector Modal */}
      <AccessControlInspectorModal
        isOpen={showInspectorModal}
        onClose={() => setShowInspectorModal(false)}
        currentManager={currentManager}
        activeAssignment={activeAssignment}
      />

      {/* Create New Scoped Task Modal (Workstream 1) */}
      {showCreateTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <span>Assign Scoped Field Task to {selectedMemberForTask?.name || 'Team Member'}</span>
              </h3>
              <button
                onClick={() => { setShowCreateTaskModal(false); setSelectedMemberForTask(null); setTaskCreateError(null); }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {taskCreateError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{taskCreateError}</span>
              </div>
            )}

            <form onSubmit={async (e) => {
              e.preventDefault();
              setTaskCreateError(null);
              setIsSubmittingTask(true);
              try {
                const formData = new FormData(e.target);
                const title = formData.get('title');
                const priority = formData.get('priority');
                const targetDoors = formData.get('targetDoors');
                const notes = formData.get('notes');

                const primaryVolId = String(selectedMemberForTask?.memberId || selectedMemberForTask?.member_id || selectedMemberForTask?.id || '');
                const combinedVolunteerIds = Array.from(new Set([primaryVolId, ...quickCoVolunteerIds].filter(Boolean)));

                await handleCreateTask({
                  candidateId: activeAssignment?.candidateId,
                  campaignId: activeAssignment?.campaignId || (activeAssignment?.candidateId ? `camp-${activeAssignment.candidateId}` : undefined),
                  assignmentId: activeAssignment?.id,
                  managerId: activeAssignment?.managerId || currentManager?.id,
                  title: title.trim(),
                  scopeValue: selectedMemberForTask?.ward || activeAssignment?.operationalScopeLabel || 'Assigned Territory',
                  area: selectedMemberForTask?.ward || activeAssignment?.operationalScopeLabel || 'Assigned Territory',
                  assignedToMemberId: selectedMemberForTask?.id || selectedMemberForTask?.memberId,
                  assignedToId: selectedMemberForTask?.id || selectedMemberForTask?.memberId,
                  assignedToName: combinedVolunteerIds.length > 1
                    ? `${selectedMemberForTask?.name || 'Field Member'} +${combinedVolunteerIds.length - 1} more`
                    : (selectedMemberForTask?.name || 'Field Member'),
                  assignedToRole: selectedMemberForTask?.designation || selectedMemberForTask?.role || 'Field Volunteer',
                  ...(combinedVolunteerIds.length > 0 ? { volunteerIds: combinedVolunteerIds } : {}),
                  priority: priority || 'High',
                  deadline: new Date(Date.now() + 86400000 * 2).toISOString(),
                  dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
                  deadlineFormatted: 'In 2 days',
                  status: 'Assigned',
                  targetDoors: parseInt(targetDoors, 10) || 120,
                  totalDoors: parseInt(targetDoors, 10) || 120,
                  completedDoors: 0,
                  surveysDone: 0,
                  completionPercent: 0,
                  notes: notes,
                  description: notes,
                  instructions: notes
                });
                setShowCreateTaskModal(false);
                setSelectedMemberForTask(null);
                setQuickCoVolunteerIds([]);
              } catch (err) {
                console.error('[CampaignManagerHub] Error dispatching scoped task:', err);
                setTaskCreateError(err.message || 'Failed to dispatch task to server');
              } finally {
                setIsSubmittingTask(false);
              }
            }} className="space-y-3.5">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Task Title *</label>
                <input
                  type="text"
                  name="title"
                  required
                  defaultValue={`Voter Slip Verification & Booth Canvassing — ${selectedMemberForTask?.name || ''}`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Member</label>
                  <input
                    type="text"
                    disabled
                    value={`${selectedMemberForTask?.name || ''} (${selectedMemberForTask?.designation || ''})`}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority Level</label>
                  <select
                    name="priority"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Door Count</label>
                  <input
                    type="number"
                    name="targetDoors"
                    min="1"
                    defaultValue="120"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Territory</label>
                  <input
                    type="text"
                    disabled
                    value={selectedMemberForTask?.ward || activeAssignment?.operationalScopeLabel || 'Assigned Territory'}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Instructions & Objectives</label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue="Distribute voter slips and verify demographic updates across assigned polling booths."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {Array.isArray(scopedTeam) && scopedTeam.length > 1 && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Add Co-Assigned Volunteers (Optional — {quickCoVolunteerIds.length} added)
                  </label>
                  <div className="max-h-28 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {scopedTeam
                      .filter((m) => String(m.id || m.memberId) !== String(selectedMemberForTask?.id || selectedMemberForTask?.memberId))
                      .map((m) => {
                        const vid = String(m.memberId || m.member_id || m.id);
                        const checked = quickCoVolunteerIds.includes(vid);
                        return (
                          <label key={vid} className="flex items-center space-x-2 p-1.5 bg-white rounded-lg border border-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setQuickCoVolunteerIds((prev) =>
                                  prev.includes(vid) ? prev.filter((x) => x !== vid) : [...prev, vid]
                                )
                              }
                              className="rounded text-indigo-600 cursor-pointer"
                            />
                            <span className="truncate font-semibold text-slate-800">{m.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => { setShowCreateTaskModal(false); setSelectedMemberForTask(null); setTaskCreateError(null); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTask}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  {isSubmittingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmittingTask ? 'Dispatching...' : 'Dispatch Scoped Task'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignManagerHub;
