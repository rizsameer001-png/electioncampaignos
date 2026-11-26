import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Target,
  ClipboardList,
  Calendar,
  MapPin,
  Navigation,
  AlertTriangle,
  User,
  Sparkles,
  Heart,
  RefreshCw,
  Plus,
  Loader2
} from 'lucide-react';
import {
  fetchVolunteerDashboardData,
  getVolunteerProfile,
  updateVolunteerProfile,
  getVolunteerTasks,
  updateTaskStatus,
  getBoothDetails,
  getVolunteerSurveys,
  submitSurveyResponse,
  getFieldActivities,
  recordFieldActivity,
  getVolunteerReports,
  getVolunteerReportBundle,
  submitVolunteerIssue,
  updateReportStatus,
  getVolunteerEvents,
  updateEventRsvp,
  getVolunteerNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from '../../services/volunteerDashboardService.js';

import { VolunteerHeader } from './VolunteerHeader.jsx';
import { VolunteerOverviewTab } from './VolunteerOverviewTab.jsx';
import { VolunteerTasksTab } from './VolunteerTasksTab.jsx';
import { VolunteerSurveysTab } from './VolunteerSurveysTab.jsx';
import { VolunteerEventsTab } from './VolunteerEventsTab.jsx';
import { VolunteerBoothTab } from './VolunteerBoothTab.jsx';
import { VolunteerFieldActivityTab } from './VolunteerFieldActivityTab.jsx';
import { VolunteerReportsTab } from './VolunteerReportsTab.jsx';
import { VolunteerProfileTab } from './VolunteerProfileTab.jsx';

import { VolunteerReportIssueModal } from './VolunteerReportIssueModal.jsx';
import { VolunteerTaskModal } from './VolunteerTaskModal.jsx';
import { VolunteerStartSurveyModal } from './VolunteerStartSurveyModal.jsx';
import { VolunteerCandidateInfoModal } from './VolunteerCandidateInfoModal.jsx';
import { VolunteerContributionShareCard } from './VolunteerContributionShareCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import UserElectionCountdown from '../roadmap/UserElectionCountdown.jsx';
import { normalizeTaskStatus } from '../../utils/canonicalTaskStatus.js';

const TAB_TO_VIEW_MAP = {
  overview: 'dashboard',
  tasks: 'volunteer-tasks',
  surveys: 'volunteer-surveys',
  events: 'volunteer-events',
  booth: 'volunteer-booth',
  activity: 'volunteer-activity',
  reports: 'volunteer-reports',
  profile: 'volunteer-profile'
};

export const VolunteerDashboardRoot = ({ initialTab = 'overview', onTabRouteChange }) => {
  const { currentUser } = useAuth();

  // Navigation State (Strict 8 items + contributions)
  const [activeTab, setActiveTab] = useState(initialTab || 'overview');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    const mappedView = TAB_TO_VIEW_MAP[tabId];
    if (mappedView && typeof onTabRouteChange === 'function') {
      onTabRouteChange(mappedView);
    }
  };

  // Live authoritative data states from backend API
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskView, setTaskView] = useState('my'); // 'my' | 'all'
  const [taskActionError, setTaskActionError] = useState(null);
  const [booth, setBooth] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [activities, setActivities] = useState([]);
  const [reports, setReports] = useState([]);
  const [reportBundle, setReportBundle] = useState(null);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profileLoading, setProfileLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Fetch Authoritative Volunteer Dashboard Data from PostgreSQL
  const loadDashboardData = async (viewOverride) => {
    const effectiveView = viewOverride || taskView;
    try {
      setProfileLoading(true);
      setLoadError(null);
      const [data, bundleData] = await Promise.all([
        fetchVolunteerDashboardData(),
        getVolunteerReportBundle().catch(() => null)
      ]);
      if (data && data.profile) {
        setProfile(data.profile);
        setBooth(data.booth || null);
        setSurveys(data.surveys || []);
        setActivities(data.activities || []);
        setReports(bundleData?.reports || data.reports || []);
        setReportBundle(bundleData || null);
        setEvents(data.events || []);
        setNotifications(data.notifications || []);

        if (effectiveView === 'all') {
          try {
            const allTasksRes = await getVolunteerTasks(undefined, 'all');
            const resolvedAll = Array.isArray(allTasksRes)
              ? allTasksRes
              : (Array.isArray(allTasksRes?.tasks) ? allTasksRes.tasks : (data.tasks || []));
            setTasks(resolvedAll);
          } catch (_) {
            setTasks(data.tasks || []);
          }
        } else {
          setTasks(data.tasks || []);
        }
      } else {
        setProfile(null);
        setLoadError('No volunteer profile assignment found for this account.');
      }
    } catch (err) {
      console.warn('Could not fetch volunteer dashboard data from API:', err);
      setProfile(null);
      setLoadError(err.message || 'Failed to connect to volunteer service.');
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  // Modal States
  const [isReportIssueModalOpen, setIsReportIssueModalOpen] = useState(false);
  const [activeTaskModal, setActiveTaskModal] = useState(null);
  const [activeSurveyModal, setActiveSurveyModal] = useState(null);
  const [activeCandidateModal, setActiveCandidateModal] = useState(null);

  const handleTaskViewChange = async (nextView) => {
    setTaskView(nextView);
    setTaskActionError(null);
    try {
      const res = await getVolunteerTasks(undefined, nextView);
      if (Array.isArray(res)) {
        setTasks(res);
      } else if (res && Array.isArray(res.tasks)) {
        setTasks(res.tasks);
      }
    } catch (err) {
      setTaskActionError(err?.message || 'Failed to refresh tasks from server.');
    }
  };

  // Handlers
  const handleUpdateProfile = async (updates) => {
    const updated = await updateVolunteerProfile(updates);
    if (updated) {
      setProfile(updated);
    }
    return updated;
  };

  const handleUpdateTaskStatus = async (taskId, status, extra) => {
    setTaskActionError(null);
    try {
      const canonicalNext = normalizeTaskStatus(status) || status;
      const result = extra?.alreadySubmitted
        ? (extra.task || { id: taskId, status: canonicalNext })
        : await updateTaskStatus(taskId, canonicalNext, extra);
      const refreshed = await getVolunteerTasks(undefined, taskView);
      const nextList = Array.isArray(refreshed)
        ? refreshed
        : (refreshed && Array.isArray(refreshed.tasks) ? refreshed.tasks : null);
      if (nextList) {
        setTasks(nextList);
        if (activeTaskModal) {
          const targetSource = extra?.taskSource || extra?.source || activeTaskModal.source || 'tasks';
          const matched = nextList.find(
            (t) => String(t.id) === String(activeTaskModal.id) && (t.source || 'tasks') === targetSource
          );
          if (matched) setActiveTaskModal(matched);
        }
        getVolunteerReportBundle().then((b) => {
          if (b) {
            setReportBundle(b);
            setReports(b.reports || []);
          }
        }).catch(() => {});
      } else {
        await loadDashboardData(taskView);
      }
      return result;
    } catch (err) {
      const msg = err?.message || 'Failed to update task status.';
      setTaskActionError(msg);
      console.error('Failed to update task status:', err);
      throw err;
    }
  };

  const handleSubmitSurvey = async (surveyId, responseData) => {
    try {
      const res = await submitSurveyResponse(surveyId, responseData);
      if (res && res.success) {
        await loadDashboardData();
        return { success: true };
      } else {
        throw new Error(res?.error || 'Failed to submit survey');
      }
    } catch (err) {
      console.error('Failed to submit survey:', err);
      throw err;
    }
  };

  const handleRecordActivity = async (activityData) => {
    const res = await recordFieldActivity(activityData);
    await loadDashboardData();
    return res;
  };

  const handleSubmitIssue = async (issueData) => {
    const res = await submitVolunteerIssue(issueData);
    await loadDashboardData();
    return res;
  };

  const handleUpdateReportStatus = async (reportId, status, note) => {
    const updated = await updateReportStatus(reportId, status, note);
    await loadDashboardData();
    return updated;
  };

  const handleUpdateEventRsvp = async (eventId, rsvp) => {
    const updated = await updateEventRsvp(eventId, rsvp);
    await loadDashboardData();
    return updated;
  };

  const handleMarkNotificationRead = async (notifId) => {
    const updated = await markNotificationAsRead(notifId);
    setNotifications((prev) =>
      Array.isArray(prev) ? prev.map((n) => (n.id === notifId ? { ...n, read: true, isRead: true } : n)) : []
    );
    return updated;
  };

  const handleMarkAllNotificationsRead = async () => {
    const updated = await markAllNotificationsAsRead();
    setNotifications((prev) =>
      Array.isArray(prev) ? prev.map((n) => ({ ...n, read: true, isRead: true })) : []
    );
    return updated;
  };

  // 1. Explicit Loading UI State Guard
  if (profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-600 font-sans">
        <div className="flex items-center space-x-3 bg-white px-6 py-4 rounded-2xl border border-slate-200 shadow-xs">
          <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
          <span className="text-xs font-black text-slate-800">Loading Volunteer Ground Workspace...</span>
        </div>
      </div>
    );
  }

  // 2. Explicit Profile Unavailable / Retry State Guard
  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-600 font-sans">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">Volunteer Profile Unavailable</h3>
            <p className="text-xs text-slate-500">
              {loadError || 'Unable to retrieve your authenticated volunteer ground assignment details from the database.'}
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => loadDashboardData()}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Connection</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Only rendered once profile is confirmed non-null
  const safeBooth = booth || {};
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeReports = Array.isArray(reports) ? reports : [];

  const wardLabel = profile.ward || (profile.wardNumber ? `Ward ${profile.wardNumber}` : null);
  const boothLabel = profile.booth || (profile.boothNumber ? `Booth #${profile.boothNumber}` : null);
  const locationString = wardLabel && boothLabel
    ? `${wardLabel}, ${boothLabel}`
    : (wardLabel || boothLabel || 'Not assigned');

  const navTabs = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'tasks',
      label: 'My Tasks',
      icon: Target,
      badge: safeTasks.filter(t => ['Pending', 'Assigned', 'In Progress', 'Correction Required'].includes(normalizeTaskStatus(t?.myAssignment?.status || t?.status))).length
    },
    { id: 'surveys', label: 'My Surveys', icon: ClipboardList },
    { id: 'events', label: 'My Events', icon: Calendar },
    { id: 'booth', label: 'My Booth', icon: MapPin },
    { id: 'activity', label: 'Field Activity', icon: Navigation },
    { id: 'reports', label: 'My Reports', icon: AlertTriangle, badge: safeReports.filter(r => r?.status !== 'Resolved').length },
    { id: 'contributions', label: 'Raise Contributions', icon: Heart },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans pb-12">
      {/* 1. TOP HEADER */}
      <VolunteerHeader
        profile={profile}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onOpenReportIssue={() => setIsReportIssueModalOpen(true)}
        onNavigateTab={selectTab}
      />

      {/* 2. SECONDARY SUB-NAV BAR (Strict 8 Items) */}
      <div className="bg-white border-b border-slate-200 sticky top-[69px] z-20 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto py-2.5 no-scrollbar text-xs font-bold">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => selectTab(tab.id)}
                  className={`flex items-center space-x-1.5 px-3.5 py-2 min-h-[40px] rounded-xl whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        isActive
                          ? 'bg-white text-blue-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. MAIN CONTENT CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 w-full grow space-y-6">
        {/* User-scoped active election countdown */}
        <UserElectionCountdown
          candidateId={profile?.candidate?.id || null}
        />

        {activeTab === 'overview' && (
          <VolunteerOverviewTab
            profile={profile}
            tasks={tasks}
            surveys={surveys}
            events={events}
            booth={safeBooth}
            reports={reports}
            notifications={notifications}
            onNavigateTab={selectTab}
            onOpenReportIssue={() => setIsReportIssueModalOpen(true)}
            onOpenTaskModal={(tsk) => setActiveTaskModal(tsk)}
            onOpenSurveyModal={(srv) => setActiveSurveyModal(srv)}
            onOpenCandidateModal={(cnd) => setActiveCandidateModal(cnd)}
          />
        )}

        {activeTab === 'tasks' && (
          <VolunteerTasksTab
            tasks={tasks}
            taskView={taskView}
            onChangeTaskView={handleTaskViewChange}
            taskActionError={taskActionError}
            onClearTaskError={() => setTaskActionError(null)}
            onOpenTaskModal={(tsk) => setActiveTaskModal(tsk)}
            onUpdateTaskStatus={handleUpdateTaskStatus}
          />
        )}

        {activeTab === 'surveys' && (
          <VolunteerSurveysTab
            surveys={surveys}
            onOpenSurveyModal={(srv) => setActiveSurveyModal(srv)}
          />
        )}

        {activeTab === 'events' && (
          <VolunteerEventsTab
            events={events}
            onUpdateEventRsvp={handleUpdateEventRsvp}
          />
        )}

        {activeTab === 'booth' && (
          <VolunteerBoothTab
            booth={safeBooth}
            profile={profile}
          />
        )}

        {activeTab === 'activity' && (
          <VolunteerFieldActivityTab
            profile={profile}
            activities={activities}
            tasks={safeTasks}
            onRecordActivity={handleRecordActivity}
            currentLocation={locationString}
          />
        )}

        {activeTab === 'reports' && (
          <VolunteerReportsTab
            reports={reports}
            reportBundle={reportBundle}
            onRefreshReports={async () => {
              const b = await getVolunteerReportBundle().catch(() => null);
              if (b) {
                setReportBundle(b);
                setReports(b.reports || []);
              }
            }}
            onOpenReportIssue={() => setIsReportIssueModalOpen(true)}
            onUpdateReportStatus={handleUpdateReportStatus}
          />
        )}

        {activeTab === 'contributions' && (
          <div className="space-y-6">
            <VolunteerContributionShareCard profile={profile} />
          </div>
        )}
        {activeTab === 'profile' && (
          <VolunteerProfileTab
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
      </main>

      {/* MODALS */}
      <VolunteerReportIssueModal
        isOpen={isReportIssueModalOpen}
        onClose={() => setIsReportIssueModalOpen(false)}
        onSubmitIssue={handleSubmitIssue}
        currentLocation={locationString}
      />

      <VolunteerTaskModal
        task={activeTaskModal}
        isOpen={!!activeTaskModal}
        onClose={() => setActiveTaskModal(null)}
        onUpdateTaskStatus={handleUpdateTaskStatus}
      />

      <VolunteerStartSurveyModal
        survey={activeSurveyModal}
        isOpen={!!activeSurveyModal}
        onClose={() => setActiveSurveyModal(null)}
        onSubmitSurvey={handleSubmitSurvey}
      />

      <VolunteerCandidateInfoModal
        candidate={activeCandidateModal}
        isOpen={!!activeCandidateModal}
        onClose={() => setActiveCandidateModal(null)}
      />
    </div>
  );
};
