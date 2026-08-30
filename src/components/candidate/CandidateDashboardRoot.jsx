import React, { useState, useEffect } from 'react';
import {
  CANDIDATE_PRESETS,
  TODAY_CAMPAIGN_ACTIVITIES,
  UPCOMING_CAMPAIGN_PROGRAMS,
  COMPLETED_ACTIVITIES_LOG,
  SURVEY_INTELLIGENCE,
  STRATEGY_INSIGHTS,
  CAMPAIGN_BUDGET_PROGRESS
} from '../../data/candidateDashboardData.js';

import {
  getStoredCandidates,
  getCandidateById,
  updateCandidateDirectFields,
  uploadCandidatePhotoToCloudinary,
  getProfileChangeRequests,
  submitProfileChangeRequest,
  getConstituencyDetails,
  getAssignedCampaignManagers,
  assignExistingManagerToCandidate,
  getCandidatePersonalTasks,
  createCandidatePersonalTask,
  togglePersonalTaskStatus,
  getCandidateCMTasks,
  createCandidateTaskForCM,
  reviewCMTaskByCandidate,
  getPublicIssues,
  updatePublicIssueStatus,
  getCandidateAlerts,
  markAlertAsRead,
  applyAIRecommendedAction
} from '../../services/candidateDashboardService.js';

import { CandidateNavigation } from './CandidateNavigation.jsx';
import { CandidateOverviewTab } from './CandidateOverviewTab.jsx';
import { CandidateProfileTab } from './CandidateProfileTab.jsx';
import { CandidateConstituencyTab } from './CandidateConstituencyTab.jsx';
import { CandidateCampaignManagersTab } from './CandidateCampaignManagersTab.jsx';
import { CandidateVolunteersTab } from './CandidateVolunteersTab.jsx';
import { CandidateTasksTab } from './CandidateTasksTab.jsx';
import { CandidateCampaignActivitiesTab } from './CandidateCampaignActivitiesTab.jsx';
import { CandidateSurveysTab } from './CandidateSurveysTab.jsx';
import { CandidateIssuesTab } from './CandidateIssuesTab.jsx';
import { CandidateBudgetTab } from './CandidateBudgetTab.jsx';
import { CandidateCampaignReviewTab } from './CandidateCampaignReviewTab.jsx';
import { CandidateNotificationsModal } from './CandidateNotificationsModal.jsx';
import { CreateCandidateTaskModal } from './CreateCandidateTaskModal.jsx';

import { useAuth } from '../../context/AuthContext.jsx';
import {
  User,
  ShieldCheck,
  Building,
  MapPin,
  CheckSquare,
  Bell,
  RefreshCw,
  Layers
} from 'lucide-react';

export const CandidateDashboardRoot = () => {
  const { currentUser, allUsers } = useAuth();

  // Determine active candidate id from current logged-in candidate user or preset
  const initialCandidateId = currentUser?.role === 'candidate'
    ? (currentUser?.id || currentUser?.candidateId || 'usr-cand-1787300039192')
    : (currentUser?.candidateId || 'usr-cand-1787300039192');

  const [selectedCandidateId, setSelectedCandidateId] = useState(initialCandidateId);
  const [availableCandidates, setAvailableCandidates] = useState([]);

  const [activeTab, setActiveTab] = useState('overview');
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [taskPreselectedManager, setTaskPreselectedManager] = useState(null);

  // Core Data States
  const [candidate, setCandidate] = useState(getCandidateById(selectedCandidateId, currentUser));
  const [constituency, setConstituency] = useState(getConstituencyDetails(selectedCandidateId, candidate));
  const [managers, setManagers] = useState(getAssignedCampaignManagers(selectedCandidateId));
  const [personalTasks, setPersonalTasks] = useState(getCandidatePersonalTasks(selectedCandidateId));
  const [cmTasks, setCmTasks] = useState(getCandidateCMTasks(selectedCandidateId));
  const [changeRequests, setChangeRequests] = useState(getProfileChangeRequests(selectedCandidateId));
  const [publicIssues, setPublicIssues] = useState(getPublicIssues());
  const [alerts, setAlerts] = useState(getCandidateAlerts());
  const [strategyData, setStrategyData] = useState(STRATEGY_INSIGHTS);
  const [budgetData, setBudgetData] = useState(CAMPAIGN_BUDGET_PROGRESS);
  const [surveyData, setSurveyData] = useState(SURVEY_INTELLIGENCE);

  // Load candidate options list
  useEffect(() => {
    const list = getStoredCandidates();
    setAvailableCandidates(list);
  }, [allUsers]);

  // Sync state when candidate switches or logged in user changes
  const refreshAllData = (candId) => {
    const activeCand = getCandidateById(candId, currentUser);
    setCandidate(activeCand);
    setConstituency(getConstituencyDetails(candId, activeCand));
    setManagers(getAssignedCampaignManagers(candId));
    setPersonalTasks(getCandidatePersonalTasks(candId));
    setCmTasks(getCandidateCMTasks(candId));
    setChangeRequests(getProfileChangeRequests(candId));
    setPublicIssues(getPublicIssues());
    setAlerts(getCandidateAlerts());
  };

  useEffect(() => {
    if (currentUser?.role === 'candidate') {
      const targetId = currentUser.id || currentUser.candidateId || 'usr-cand-1787300039192';
      setSelectedCandidateId(targetId);
      refreshAllData(targetId);
    } else {
      refreshAllData(selectedCandidateId);
    }
  }, [currentUser, selectedCandidateId]);

  // Handler functions
  const handlePhotoUpload = async (file) => {
    const res = await uploadCandidatePhotoToCloudinary(candidate.id, file);
    refreshAllData(candidate.id);
    return res;
  };

  const handleUpdateDirectProfile = (fields) => {
    updateCandidateDirectFields(candidate.id, fields);
    refreshAllData(candidate.id);
  };

  const handleSubmitChangeRequest = (payload) => {
    submitProfileChangeRequest(candidate.id, payload);
    refreshAllData(candidate.id);
  };

  const handleAssignManager = (assignmentData) => {
    assignExistingManagerToCandidate(candidate.id, assignmentData);
    refreshAllData(candidate.id);
  };

  const handleCreatePersonalTask = (taskData) => {
    createCandidatePersonalTask(candidate.id, taskData);
    refreshAllData(candidate.id);
  };

  const handleTogglePersonalTask = (taskId) => {
    togglePersonalTaskStatus(taskId);
    refreshAllData(candidate.id);
  };

  const handleCreateCMTask = (taskData) => {
    createCandidateTaskForCM(candidate.id, taskData);
    refreshAllData(candidate.id);
  };

  const handleReviewCMTask = (taskId, action, feedback) => {
    reviewCMTaskByCandidate(taskId, action, feedback);
    refreshAllData(candidate.id);
  };

  const handleUpdateIssueStatus = (issueId, status) => {
    updatePublicIssueStatus(issueId, status);
    refreshAllData(candidate.id);
  };

  const handleMarkAlertRead = (alertId) => {
    const updated = markAlertAsRead(alertId);
    setAlerts([...updated]);
  };

  const handleApplyRecommendation = (weakAreaId) => {
    applyAIRecommendedAction(candidate.id, weakAreaId);
    refreshAllData(candidate.id);
  };

  const handleOpenCreateTaskForManager = (mgr) => {
    setTaskPreselectedManager(mgr);
    setIsCreateTaskModalOpen(true);
  };

  const pendingReviewsCount = cmTasks.filter((t) => t.status === 'Submitted for Review').length;
  const unreadAlertsCount = alerts.filter((a) => a.unread).length;

  return (
    <div className="min-h-screen bg-slate-100/70 p-3 sm:p-6 lg:p-8 space-y-6">
      {/* Top Scoped Bar: Candidate Identity & Evaluator Persona Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <img
            src={candidate?.profilePhotoUrl}
            alt={candidate?.name}
            className="w-11 h-11 rounded-2xl object-cover border-2 border-slate-100 shadow-xs shrink-0"
          />
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="font-black text-slate-900 text-base">{candidate?.name}</h2>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full font-black text-[10px] uppercase">
                {candidate?.constituencyType} Candidate
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {candidate?.constituencyName} ({candidate?.party})
            </p>
          </div>
        </div>

        {/* Candidate Persona Switcher (For testing zero-leakage scoped view between MLA & MP) */}
        <div className="flex items-center space-x-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs">
          <span className="text-[11px] font-bold text-slate-500 pl-2">Evaluation Switcher:</span>
          <select
            value={selectedCandidateId}
            onChange={(e) => setSelectedCandidateId(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer text-xs"
          >
            {(availableCandidates.length > 0 ? availableCandidates : CANDIDATE_PRESETS).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.electionTypeName || c.partyShort || 'Candidate'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Sub-Navigation Bar matching Section 16 */}
      <CandidateNavigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingReviewsCount={pendingReviewsCount}
        unreadAlertsCount={unreadAlertsCount}
        onOpenAlerts={() => setIsAlertsModalOpen(true)}
      />

      {/* Dynamic Tab Views Rendering */}
      {activeTab === 'overview' && (
        <CandidateOverviewTab
          candidate={candidate}
          constituency={constituency}
          managers={managers}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          todayActivities={TODAY_CAMPAIGN_ACTIVITIES}
          upcomingPrograms={UPCOMING_CAMPAIGN_PROGRAMS}
          surveyData={surveyData}
          publicIssues={publicIssues}
          budgetData={budgetData}
          alerts={alerts}
          strategyData={strategyData}
          onNavigateTab={setActiveTab}
          onOpenCreateTask={() => {
            setTaskPreselectedManager(null);
            setIsCreateTaskModalOpen(true);
          }}
          onOpenNotifications={() => setIsAlertsModalOpen(true)}
          onApplyRecommendation={handleApplyRecommendation}
        />
      )}

      {activeTab === 'profile' && (
        <CandidateProfileTab
          candidate={candidate}
          changeRequests={changeRequests}
          onUploadPhoto={handlePhotoUpload}
          onSubmitChangeRequest={handleSubmitChangeRequest}
          onUpdateDirectFields={handleUpdateDirectProfile}
        />
      )}

      {activeTab === 'constituency' && (
        <CandidateConstituencyTab
          candidate={candidate}
          constituency={constituency}
          surveyData={surveyData}
        />
      )}

      {activeTab === 'campaign' && (
        <CandidateCampaignActivitiesTab
          candidate={candidate}
          todayActivities={TODAY_CAMPAIGN_ACTIVITIES}
          upcomingPrograms={UPCOMING_CAMPAIGN_PROGRAMS}
          completedLog={COMPLETED_ACTIVITIES_LOG}
        />
      )}

      {activeTab === 'managers' && (
        <CandidateCampaignManagersTab
          candidate={candidate}
          managers={managers}
          onAssignManager={handleAssignManager}
          onOpenCreateTaskForManager={handleOpenCreateTaskForManager}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'volunteers' && (
        <CandidateVolunteersTab
          candidate={candidate}
          constituency={constituency}
          managers={managers}
        />
      )}

      {activeTab === 'tasks' && (
        <CandidateTasksTab
          candidate={candidate}
          managers={managers}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          onCreatePersonalTask={handleCreatePersonalTask}
          onTogglePersonalTask={handleTogglePersonalTask}
          onCreateCMTask={handleCreateCMTask}
          onReviewCMTask={handleReviewCMTask}
        />
      )}

      {activeTab === 'surveys' && (
        <CandidateSurveysTab
          candidate={candidate}
          surveyData={surveyData}
        />
      )}

      {activeTab === 'issues' && (
        <CandidateIssuesTab
          candidate={candidate}
          issues={publicIssues}
          onUpdateIssueStatus={handleUpdateIssueStatus}
        />
      )}

      {activeTab === 'budget' && (
        <CandidateBudgetTab
          candidate={candidate}
          budgetData={budgetData}
        />
      )}

      {activeTab === 'review' && (
        <CandidateCampaignReviewTab
          candidate={candidate}
          strategyData={strategyData}
          onApplyRecommendation={handleApplyRecommendation}
          onNavigateTab={setActiveTab}
        />
      )}

      {/* Notifications Modal */}
      <CandidateNotificationsModal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        alerts={alerts}
        onMarkRead={handleMarkAlertRead}
        onNavigateTab={setActiveTab}
      />

      {/* Create Task Modal */}
      <CreateCandidateTaskModal
        isOpen={isCreateTaskModalOpen}
        onClose={() => {
          setIsCreateTaskModalOpen(false);
          setTaskPreselectedManager(null);
        }}
        candidate={candidate}
        managers={managers}
        preselectedManager={taskPreselectedManager}
        onCreateTask={handleCreateCMTask}
      />
    </div>
  );
};
