// src/components/volunteers/VolunteerDashboardRoot.jsx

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
  RefreshCw,
  Plus
} from 'lucide-react';
import {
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
  submitVolunteerIssue,
  updateReportStatus,
  getVolunteerEvents,
  updateEventRsvp,
  getVolunteerNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  resetVolunteerDataToDefaults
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

export const VolunteerDashboardRoot = ({ initialTab = 'overview' }) => {
  // Navigation State (Strict 8 items)
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Live persistent data states
  const [profile, setProfile] = useState(getVolunteerProfile);
  const [tasks, setTasks] = useState(getVolunteerTasks);
  const [booth, setBooth] = useState(getBoothDetails);
  const [surveys, setSurveys] = useState(getVolunteerSurveys);
  const [activities, setActivities] = useState(getFieldActivities);
  const [reports, setReports] = useState(getVolunteerReports);
  const [events, setEvents] = useState(getVolunteerEvents);
  const [notifications, setNotifications] = useState(getVolunteerNotifications);

  // Modal States
  const [isReportIssueModalOpen, setIsReportIssueModalOpen] = useState(false);
  const [activeTaskModal, setActiveTaskModal] = useState(null);
  const [activeSurveyModal, setActiveSurveyModal] = useState(null);
  const [activeCandidateModal, setActiveCandidateModal] = useState(null);

  // Handlers
  const handleUpdateProfile = (updates) => {
    const updated = updateVolunteerProfile(updates);
    setProfile(updated);
  };

  const handleUpdateTaskStatus = (taskId, status, extra) => {
    const updated = updateTaskStatus(taskId, status, extra);
    setTasks(updated);
  };

  const handleSubmitSurvey = (surveyId, responseData) => {
    const res = submitSurveyResponse(surveyId, responseData);
    setSurveys(res.surveys);
    setBooth(res.booth);
  };

  const handleRecordActivity = (activityData) => {
    const res = recordFieldActivity(activityData);
    setActivities(res.activities);
    setBooth(res.booth);
  };

  const handleSubmitIssue = (issueData) => {
    const res = submitVolunteerIssue(issueData);
    setReports(res.reports);
    setBooth(res.booth);
  };

  const handleUpdateReportStatus = (reportId, status, note) => {
    const updated = updateReportStatus(reportId, status, note);
    setReports(updated);
  };

  const handleUpdateEventRsvp = (eventId, rsvp) => {
    const updated = updateEventRsvp(eventId, rsvp);
    setEvents(updated);
  };

  const handleMarkNotificationRead = (notifId) => {
    const updated = markNotificationAsRead(notifId);
    setNotifications(updated);
  };

  const handleMarkAllNotificationsRead = () => {
    const updated = markAllNotificationsAsRead();
    setNotifications(updated);
  };

  const handleResetData = () => {
    if (window.confirm('Reset Volunteer Dashboard demo data to initial state?')) {
      const initial = resetVolunteerDataToDefaults();
      setProfile(initial.profile);
      setTasks(initial.tasks);
      setBooth(initial.booth);
      setSurveys(initial.surveys);
      setActivities(initial.activities);
      setReports(initial.reports);
      setEvents(initial.events);
      setNotifications(initial.notifications);
    }
  };

  // Nav Items definition (Strict 8 items)
  const navTabs = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'My Tasks', icon: Target, badge: tasks.filter(t => t.status === 'Pending').length },
    { id: 'surveys', label: 'My Surveys', icon: ClipboardList },
    { id: 'events', label: 'My Events', icon: Calendar },
    { id: 'booth', label: 'My Booth', icon: MapPin },
    { id: 'activity', label: 'Field Activity', icon: Navigation },
    { id: 'reports', label: 'My Reports', icon: AlertTriangle, badge: reports.filter(r => r.status !== 'Resolved').length },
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
        onNavigateTab={(tab) => setActiveTab(tab)}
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
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 w-full grow">
        {activeTab === 'overview' && (
          <VolunteerOverviewTab
            profile={profile}
            tasks={tasks}
            surveys={surveys}
            events={events}
            booth={booth}
            reports={reports}
            notifications={notifications}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenReportIssue={() => setIsReportIssueModalOpen(true)}
            onOpenTaskModal={(tsk) => setActiveTaskModal(tsk)}
            onOpenSurveyModal={(srv) => setActiveSurveyModal(srv)}
            onOpenCandidateModal={(cnd) => setActiveCandidateModal(cnd)}
          />
        )}

        {activeTab === 'tasks' && (
          <VolunteerTasksTab
            tasks={tasks}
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
            booth={booth}
            profile={profile}
          />
        )}

        {activeTab === 'activity' && (
          <VolunteerFieldActivityTab
            activities={activities}
            onRecordActivity={handleRecordActivity}
            currentLocation={`${profile.ward}, ${profile.booth}`}
          />
        )}

        {activeTab === 'reports' && (
          <VolunteerReportsTab
            reports={reports}
            onOpenReportIssue={() => setIsReportIssueModalOpen(true)}
            onUpdateReportStatus={handleUpdateReportStatus}
          />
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
        currentLocation={`${profile.ward}, ${profile.booth}`}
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
