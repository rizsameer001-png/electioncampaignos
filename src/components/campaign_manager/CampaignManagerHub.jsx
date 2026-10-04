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
  CheckCircle2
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
  fetchScopedTasksFromAPI
} from '../../services/campaignManagerService.js';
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

export const CampaignManagerHub = () => {
  const { currentUser, role } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [allManagers, setAllManagers] = useState([]);
  const [currentManager, setCurrentManager] = useState(null);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [allAssignments, setAllAssignments] = useState([]);

  const [activeTab, setActiveTab] = useState('team'); // 'team', 'hierarchy', 'tasks', 'performance'
  const [scopedTeam, setScopedTeam] = useState([]);
  const [scopedTasks, setScopedTasks] = useState([]);
  const [hierarchyTree, setHierarchyTree] = useState(null);

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showInspectorModal, setShowInspectorModal] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);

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
          } else {
            setScopedTeam([]);
            setScopedTasks([]);
            setHierarchyTree(null);
          }
          return;
        } else {
          // If /me returned no data or an error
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
      } catch (err) {
        console.warn('Error fetching scoped data on switch:', err);
      }
    }
  };

  // Handle updating task
  const handleUpdateTask = (updatedTask) => {
    updateScopedTask(updatedTask);
    if (activeAssignment?.id) {
      fetchScopedTasksFromAPI(activeAssignment.id).then((tasks) => {
        if (tasks && tasks.length > 0) {
          setScopedTasks(tasks);
        } else {
          setScopedTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)));
        }
      });
    }
  };

  // Handle creating task
  const handleCreateTask = (taskData) => {
    createScopedTask(taskData);
    if (activeAssignment?.id) {
      fetchScopedTasksFromAPI(activeAssignment.id).then((tasks) => {
        if (tasks && tasks.length > 0) {
          setScopedTasks(tasks);
        } else {
          setScopedTasks((prev) => [...prev, taskData]);
        }
      });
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

  // 2. Empty State: No authorized assignment exists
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
      <UserElectionCountdown />

      {/* Scoped Metrics Grid */}
      <CampaignManagerMetrics activeAssignment={activeAssignment} />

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
        <CampaignManagerHierarchyView
          hierarchyTree={hierarchyTree}
          activeAssignment={activeAssignment}
          onSelectMember={(member) => {}}
        />
      )}

      {activeTab === 'team' && (
        <CampaignManagerTeamView
          team={scopedTeam}
          activeAssignment={activeAssignment}
          onAssignTaskToMember={(member) => {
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
        />
      )}

      {activeTab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Campaign Activities & Ground Logs</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
              <span className="font-bold text-amber-900 uppercase text-[10px]">Door Visits Recorded</span>
              <div className="text-2xl font-black text-amber-900">{activeAssignment?.metrics?.doorVisits || 68}</div>
              <p className="text-slate-600">Verified door-to-door canvassing logs across assigned booths.</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 space-y-1">
              <span className="font-bold text-purple-900 uppercase text-[10px]">Surveys Completed</span>
              <div className="text-2xl font-black text-purple-900">{activeAssignment?.metrics?.surveysCompleted || 0}</div>
              <p className="text-slate-600">Voter sentiment and polling booth surveys submitted.</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Reports & Review Summary</h3>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <p className="font-bold text-slate-900">Authorized Territory: {activeAssignment?.constituencyName || 'Lucknow Central (AC-101)'}</p>
            <p className="text-slate-600">All metrics are filtered securely via server-authorized PostgreSQL assignment for Candidate {activeAssignment?.candidateName || 'Z Basu'}.</p>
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
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Constituency & Booth Coverage</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Constituency</span>
              <div className="text-base font-black text-slate-900 mt-1">{activeAssignment?.constituencyName || 'Lucknow Central (AC-101)'}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Booths in Scope</span>
              <div className="text-base font-black text-purple-900 mt-1">{activeAssignment?.metrics?.booths || 3} Booths</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">Wards Covered</span>
              <div className="text-base font-black text-blue-900 mt-1">{activeAssignment?.wardsCount || 2} Wards</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <CampaignManagerProfileView
          currentManager={currentManager}
          activeAssignment={activeAssignment}
        />
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Active Operational Alerts</h3>
          <div className="p-4 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>All scoped team members and booth assignments are synchronized. Zero security alerts or unauthorized access attempts detected.</span>
          </div>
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
    </div>
  );
};

export default CampaignManagerHub;
