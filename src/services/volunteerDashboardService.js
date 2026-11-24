// src/services/volunteerDashboardService.js
// Authoritative PostgreSQL API Integration for Volunteer Dashboard

import { normalizeTaskStatus } from '../utils/canonicalTaskStatus.js';
import { formatEvidenceRow, formatSubmissionRow } from '../utils/evidenceContract.js';

const getAuthToken = () => {
  try {
    return localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('campaign_os_auth_token') ||
      '';
  } catch (_) {
    return '';
  }
};

const getAuthHeaders = (token) => {
  const effectiveToken = token || getAuthToken();
  const headers = { 'Content-Type': 'application/json' };
  if (effectiveToken) {
    headers['Authorization'] = effectiveToken.startsWith('Bearer ') ? effectiveToken : `Bearer ${effectiveToken}`;
  }
  return headers;
};

const parseJsonSafe = async (res) => {
  try {
    return await res.json();
  } catch (_) {
    return {};
  }
};

const normalizeTaskRecord = (task) => {
  if (!task || typeof task !== 'object') return task;
  const myAsg = task.myAssignment || task.assignment || null;
  const canonical = normalizeTaskStatus(myAsg?.status || task.status);
  return {
    ...task,
    source: task.source || task.taskSource || 'tasks',
    status: canonical || task.status,
    ...(myAsg ? { myAssignment: myAsg, assignment: myAsg } : {}),
    ...(task.assignmentId || myAsg?.id ? { assignmentId: task.assignmentId || myAsg?.id } : {}),
    ...(task.assignedAt || myAsg?.assignedAt ? { assignedAt: task.assignedAt || myAsg?.assignedAt } : {}),
    ...(task.operationalScope || myAsg?.operationalScope ? { operationalScope: task.operationalScope || myAsg?.operationalScope } : {}),
    ...(task.summary || task.assignmentSummary ? { summary: task.summary || task.assignmentSummary } : {}),
    ...(Array.isArray(task.evidence) ? { evidence: task.evidence.map(formatEvidenceRow) } : {}),
    ...(Array.isArray(task.submissions) ? { submissions: task.submissions.map(formatSubmissionRow) } : {})
  };
};

// 1. Fetch Complete Server-Authoritative Volunteer Dashboard Data
export const fetchVolunteerDashboardData = async (token) => {
  const res = await fetch('/api/volunteer/dashboard-data', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to fetch volunteer dashboard data (${res.status})`);
  }
  const payload = data.data || {};
  if (Array.isArray(payload.tasks)) {
    payload.tasks = payload.tasks.map(normalizeTaskRecord);
  }
  return payload;
};

// 2. Profile Management
export const getVolunteerProfile = async (token) => {
  const res = await fetch('/api/volunteer/profile', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to fetch volunteer profile (${res.status})`);
  }
  return data.profile || null;
};

export const updateVolunteerProfile = async (updates, token) => {
  const res = await fetch('/api/volunteer/profile', {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(updates)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to update volunteer profile (${res.status})`);
  }
  return data.profile;
};

// 3. Tasks Management
export const getVolunteerTasks = async (token, view = 'my') => {
  const url = view ? `/api/volunteer/tasks?view=${encodeURIComponent(view)}` : '/api/volunteer/tasks';
  const res = await fetch(url, {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load volunteer tasks (${res.status})`);
  }
  return Array.isArray(data.tasks) ? data.tasks.map(normalizeTaskRecord) : [];
};

export const updateTaskStatus = async (taskId, newStatus, extraData = {}, token) => {
  const canonical = normalizeTaskStatus(newStatus);
  const bodyPayload = {
    status: canonical || newStatus,
    ...(extraData || {})
  };
  if (extraData?.source && !bodyPayload.taskSource) {
    bodyPayload.taskSource = extraData.source;
  }
  const res = await fetch(`/api/volunteer/tasks/${encodeURIComponent(taskId)}/status`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(bodyPayload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err = new Error(data?.error || `Failed to update task status (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return normalizeTaskRecord(data.task);
};

// 4. Booth Details
export const getBoothDetails = async (token) => {
  const res = await fetch('/api/volunteer/booth', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to fetch booth details (${res.status})`);
  }
  return data.booth || null;
};

// 5. Surveys
export const getVolunteerSurveys = async (token) => {
  const res = await fetch('/api/volunteer/surveys', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to fetch volunteer surveys (${res.status})`);
  }
  return Array.isArray(data.surveys) ? data.surveys : [];
};

export const submitSurveyResponse = async (surveyId, responseData, token) => {
  const res = await fetch(`/api/volunteer/surveys/${encodeURIComponent(surveyId)}/response`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(responseData)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to submit survey response (${res.status})`);
  }
  return data;
};

// 6. Field Activities
export const getFieldActivities = async (token) => {
  const res = await fetch('/api/volunteer/activities', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load field activities (${res.status})`);
  }
  return Array.isArray(data.activities) ? data.activities : [];
};

export const recordFieldActivity = async (activity, token) => {
  const res = await fetch('/api/volunteer/activities', {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(activity)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to record field activity (${res.status})`);
  }
  return data;
};

// 7. Reports & Issues
export const getVolunteerReports = async (token) => {
  const res = await fetch('/api/volunteer/reports', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load volunteer reports (${res.status})`);
  }
  return Array.isArray(data.reports) ? data.reports : [];
};

export const getVolunteerReportBundle = async (token) => {
  const res = await fetch('/api/volunteer/reports', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load volunteer report bundle (${res.status})`);
  }
  return {
    reports: Array.isArray(data.reports) ? data.reports : [],
    executionSummary: data.executionSummary || null,
    taskBreakdown: data.taskBreakdown || {},
    submissions: Array.isArray(data.submissions) ? data.submissions : [],
    linkedActivities: Array.isArray(data.linkedActivities) ? data.linkedActivities : [],
    attendanceRecords: Array.isArray(data.attendanceRecords) ? data.attendanceRecords : []
  };
};

export const fetchVolunteerTaskReviewHistory = async (taskId, token) => {
  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}/review-history`, {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    return [];
  }
  return Array.isArray(data.data) ? data.data : [];
};

export const submitVolunteerIssue = async (issueData, token) => {
  const res = await fetch('/api/volunteer/reports', {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(issueData)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to submit issue report (${res.status})`);
  }
  return data;
};

export const updateReportStatus = async (reportId, newStatus, note = '', token) => {
  const res = await fetch(`/api/volunteer/reports/${encodeURIComponent(reportId)}/status`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify({ status: newStatus, note })
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to update report status (${res.status})`);
  }
  return data.report;
};

// 8. Upcoming Events
export const getVolunteerEvents = async (token) => {
  const res = await fetch('/api/volunteer/events', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load volunteer events (${res.status})`);
  }
  return Array.isArray(data.events) ? data.events : [];
};

export const updateEventRsvp = async (eventId, rsvpStatus, token) => {
  const res = await fetch(`/api/volunteer/events/${encodeURIComponent(eventId)}/rsvp`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify({ rsvp: rsvpStatus })
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to update event RSVP (${res.status})`);
  }
  return data.event;
};

// 9. Notifications
export const getVolunteerNotifications = async (token) => {
  const res = await fetch('/api/volunteer/notifications', {
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to load volunteer notifications (${res.status})`);
  }
  return Array.isArray(data.notifications) ? data.notifications : [];
};

export const markNotificationAsRead = async (notifId, token) => {
  const res = await fetch(`/api/volunteer/notifications/${encodeURIComponent(notifId)}/read`, {
    method: 'POST',
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to mark notification as read (${res.status})`);
  }
  return data.notification;
};

export const markAllNotificationsAsRead = async (token) => {
  const res = await fetch('/api/volunteer/notifications/read-all', {
    method: 'POST',
    headers: getAuthHeaders(token)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to mark notifications as read (${res.status})`);
  }
  return data.notifications || [];
};

export const submitVolunteerTask = async (taskId, submissionData = {}, token) => {
  const bodyPayload = { ...(submissionData || {}) };
  if (submissionData?.source && !bodyPayload.taskSource) {
    bodyPayload.taskSource = submissionData.source;
  }
  const res = await fetch(`/api/volunteer/tasks/${encodeURIComponent(taskId)}/submit`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(bodyPayload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err = new Error(data?.error || `Failed to submit task for review (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return normalizeTaskRecord(data.task);
};

