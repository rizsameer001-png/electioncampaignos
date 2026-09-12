// src/services/volunteerDashboardService.js

import {
  INITIAL_VOLUNTEER_PROFILE,
  INITIAL_TODAY_TASKS,
  INITIAL_BOOTH_DETAILS,
  INITIAL_SURVEYS,
  INITIAL_FIELD_ACTIVITIES,
  INITIAL_VOLUNTEER_REPORTS,
  INITIAL_UPCOMING_EVENTS,
  INITIAL_VOLUNTEER_NOTIFICATIONS
} from '../data/volunteerDashboardData.js';

const STORAGE_KEYS = {
  PROFILE: 'campaign_os_vol_profile',
  TASKS: 'campaign_os_vol_tasks',
  BOOTH: 'campaign_os_vol_booth',
  SURVEYS: 'campaign_os_vol_surveys',
  ACTIVITIES: 'campaign_os_vol_activities',
  REPORTS: 'campaign_os_vol_reports',
  EVENTS: 'campaign_os_vol_events',
  NOTIFICATIONS: 'campaign_os_vol_notifs'
};

// Helper for safe localStorage retrieval
const getStoredData = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (e) {
    console.error(`Error reading key ${key} from storage:`, e);
    return fallback;
  }
};

const setStoredData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error writing key ${key} to storage:`, e);
  }
};

// 1. Volunteer Profile
export const getVolunteerProfile = () => {
  return getStoredData(STORAGE_KEYS.PROFILE, INITIAL_VOLUNTEER_PROFILE);
};

export const updateVolunteerProfile = (updates) => {
  const current = getVolunteerProfile();
  const updated = { ...current, ...updates };
  setStoredData(STORAGE_KEYS.PROFILE, updated);
  return updated;
};

// 2. Tasks Management
export const getVolunteerTasks = () => {
  return getStoredData(STORAGE_KEYS.TASKS, INITIAL_TODAY_TASKS);
};

export const updateTaskStatus = (taskId, newStatus, extraData = {}) => {
  const tasks = getVolunteerTasks();
  const updated = tasks.map((t) => {
    if (t.id === taskId) {
      return {
        ...t,
        status: newStatus,
        ...extraData,
        completedAt: newStatus === 'Completed' ? new Date().toISOString() : t.completedAt
      };
    }
    return t;
  });
  setStoredData(STORAGE_KEYS.TASKS, updated);
  return updated;
};

// 3. Booth Details
export const getBoothDetails = () => {
  return getStoredData(STORAGE_KEYS.BOOTH, INITIAL_BOOTH_DETAILS);
};

// 4. Surveys
export const getVolunteerSurveys = () => {
  return getStoredData(STORAGE_KEYS.SURVEYS, INITIAL_SURVEYS);
};

export const submitSurveyResponse = (surveyId, responseData) => {
  const surveys = getVolunteerSurveys();
  const updated = surveys.map((s) => {
    if (s.id === surveyId) {
      const newCompleted = Math.min(s.assignedCount, (s.completedCount || 0) + 1);
      return {
        ...s,
        completedCount: newCompleted,
        status: newCompleted >= s.assignedCount ? 'Completed' : 'In Progress'
      };
    }
    return s;
  });
  setStoredData(STORAGE_KEYS.SURVEYS, updated);

  // Also increment booth surveys completed
  const booth = getBoothDetails();
  const updatedBooth = {
    ...booth,
    surveysCompleted: (booth.surveysCompleted || 0) + 1
  };
  setStoredData(STORAGE_KEYS.BOOTH, updatedBooth);

  return { surveys: updated, booth: updatedBooth };
};

// 5. Field Activities
export const getFieldActivities = () => {
  return getStoredData(STORAGE_KEYS.ACTIVITIES, INITIAL_FIELD_ACTIVITIES);
};

export const recordFieldActivity = (activity) => {
  const activities = getFieldActivities();
  const newActivity = {
    id: `act-${Date.now()}`,
    timestamp: new Date().toISOString(),
    verified: true,
    ...activity
  };
  const updated = [newActivity, ...activities];
  setStoredData(STORAGE_KEYS.ACTIVITIES, updated);

  // Increment today's activity on booth card
  const booth = getBoothDetails();
  const updatedBooth = {
    ...booth,
    todayActivity: (booth.todayActivity || 0) + 1
  };
  setStoredData(STORAGE_KEYS.BOOTH, updatedBooth);

  return { activities: updated, newActivity, booth: updatedBooth };
};

// 6. Reports & Issues
export const getVolunteerReports = () => {
  return getStoredData(STORAGE_KEYS.REPORTS, INITIAL_VOLUNTEER_REPORTS);
};

export const submitVolunteerIssue = (issueData) => {
  const reports = getVolunteerReports();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const newReport = {
    id: `rep-${Date.now()}`,
    date: dateStr,
    time: timeStr,
    status: 'Submitted', // Submitted -> Under Review -> Assigned -> Resolved
    assignedTo: 'Pending Triage',
    resolutionNote: null,
    ...issueData
  };

  const updated = [newReport, ...reports];
  setStoredData(STORAGE_KEYS.REPORTS, updated);

  // Increment issues reported on booth
  const booth = getBoothDetails();
  const updatedBooth = {
    ...booth,
    issuesReported: (booth.issuesReported || 0) + 1
  };
  setStoredData(STORAGE_KEYS.BOOTH, updatedBooth);

  return { reports: updated, newReport, booth: updatedBooth };
};

export const updateReportStatus = (reportId, newStatus, note = '') => {
  const reports = getVolunteerReports();
  const updated = reports.map((r) => {
    if (r.id === reportId) {
      return {
        ...r,
        status: newStatus,
        resolutionNote: note || r.resolutionNote
      };
    }
    return r;
  });
  setStoredData(STORAGE_KEYS.REPORTS, updated);
  return updated;
};

// 7. Upcoming Events
export const getVolunteerEvents = () => {
  return getStoredData(STORAGE_KEYS.EVENTS, INITIAL_UPCOMING_EVENTS);
};

export const updateEventRsvp = (eventId, rsvpStatus) => {
  const events = getVolunteerEvents();
  const updated = events.map((e) => {
    if (e.id === eventId) {
      return { ...e, rsvp: rsvpStatus };
    }
    return e;
  });
  setStoredData(STORAGE_KEYS.EVENTS, updated);
  return updated;
};

// 8. Notifications
export const getVolunteerNotifications = () => {
  return getStoredData(STORAGE_KEYS.NOTIFICATIONS, INITIAL_VOLUNTEER_NOTIFICATIONS);
};

export const markNotificationAsRead = (notifId) => {
  const notifs = getVolunteerNotifications();
  const updated = notifs.map((n) => {
    if (n.id === notifId) {
      return { ...n, isRead: true };
    }
    return n;
  });
  setStoredData(STORAGE_KEYS.NOTIFICATIONS, updated);
  return updated;
};

export const markAllNotificationsAsRead = () => {
  const notifs = getVolunteerNotifications();
  const updated = notifs.map((n) => ({ ...n, isRead: true }));
  setStoredData(STORAGE_KEYS.NOTIFICATIONS, updated);
  return updated;
};

// Reset to initial demo data
export const resetVolunteerDataToDefaults = () => {
  localStorage.removeItem(STORAGE_KEYS.PROFILE);
  localStorage.removeItem(STORAGE_KEYS.TASKS);
  localStorage.removeItem(STORAGE_KEYS.BOOTH);
  localStorage.removeItem(STORAGE_KEYS.SURVEYS);
  localStorage.removeItem(STORAGE_KEYS.ACTIVITIES);
  localStorage.removeItem(STORAGE_KEYS.REPORTS);
  localStorage.removeItem(STORAGE_KEYS.EVENTS);
  localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
  return {
    profile: INITIAL_VOLUNTEER_PROFILE,
    tasks: INITIAL_TODAY_TASKS,
    booth: INITIAL_BOOTH_DETAILS,
    surveys: INITIAL_SURVEYS,
    activities: INITIAL_FIELD_ACTIVITIES,
    reports: INITIAL_VOLUNTEER_REPORTS,
    events: INITIAL_UPCOMING_EVENTS,
    notifications: INITIAL_VOLUNTEER_NOTIFICATIONS
  };
};
