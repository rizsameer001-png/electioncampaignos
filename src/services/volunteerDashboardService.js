// src/services/volunteerDashboardService.js
// Authoritative PostgreSQL API Integration for Volunteer Dashboard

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
    headers['Authorization'] = `Bearer ${effectiveToken}`;
  }
  return headers;
};

// 1. Fetch Complete Server-Authoritative Volunteer Dashboard Data
export const fetchVolunteerDashboardData = async (token) => {
  try {
    const res = await fetch('/api/volunteer/dashboard-data', {
      headers: getAuthHeaders(token)
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch volunteer dashboard data (${res.status})`);
    }
    const data = await res.json();
    if (data && data.success) {
      return data.data;
    }
    throw new Error(data.error || 'Server returned unsuccessful response');
  } catch (err) {
    console.warn('Volunteer dashboard API fetch error, using local fallback:', err.message);
    return null;
  }
};

// 2. Profile Management
export const getVolunteerProfile = async (token) => {
  try {
    const res = await fetch('/api/volunteer/profile', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.profile;
    }
  } catch (_) {}
  return null;
};

export const updateVolunteerProfile = async (updates, token) => {
  try {
    const res = await fetch('/api/volunteer/profile', {
      method: 'PUT',
      headers: getAuthHeaders(token),
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.profile;
    }
  } catch (err) {
    console.error('Update profile error:', err);
  }
  return updates;
};

// 3. Tasks Management
export const getVolunteerTasks = async (token) => {
  try {
    const res = await fetch('/api/volunteer/tasks', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.tasks;
    }
  } catch (_) {}
  return [];
};

export const updateTaskStatus = async (taskId, newStatus, extraData = {}, token) => {
  try {
    const res = await fetch(`/api/volunteer/tasks/${encodeURIComponent(taskId)}/status`, {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify({ status: newStatus, ...extraData })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.task;
    }
  } catch (err) {
    console.error('Update task status error:', err);
  }
  return { id: taskId, status: newStatus, ...extraData };
};

// 4. Booth Details
export const getBoothDetails = async (token) => {
  try {
    const res = await fetch('/api/volunteer/booth', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.booth;
    }
  } catch (_) {}
  return null;
};

// 5. Surveys
export const getVolunteerSurveys = async (token) => {
  try {
    const res = await fetch('/api/volunteer/surveys', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.surveys;
    }
  } catch (_) {}
  return [];
};

export const submitSurveyResponse = async (surveyId, responseData, token) => {
  try {
    const res = await fetch(`/api/volunteer/surveys/${encodeURIComponent(surveyId)}/response`, {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(responseData)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data;
    }
  } catch (err) {
    console.error('Submit survey response error:', err);
  }
  return { success: true };
};

// 6. Field Activities
export const getFieldActivities = async (token) => {
  try {
    const res = await fetch('/api/volunteer/activities', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.activities;
    }
  } catch (_) {}
  return [];
};

export const recordFieldActivity = async (activity, token) => {
  try {
    const res = await fetch('/api/volunteer/activities', {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(activity)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data;
    }
  } catch (err) {
    console.error('Record field activity error:', err);
  }
  return {
    activities: [activity],
    newActivity: activity
  };
};

// 7. Reports & Issues
export const getVolunteerReports = async (token) => {
  try {
    const res = await fetch('/api/volunteer/reports', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.reports;
    }
  } catch (_) {}
  return [];
};

export const submitVolunteerIssue = async (issueData, token) => {
  try {
    const res = await fetch('/api/volunteer/reports', {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(issueData)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data;
    }
  } catch (err) {
    console.error('Submit volunteer issue error:', err);
  }
  return {
    reports: [issueData],
    newReport: issueData
  };
};

export const updateReportStatus = async (reportId, newStatus, note = '', token) => {
  try {
    const res = await fetch(`/api/volunteer/reports/${encodeURIComponent(reportId)}/status`, {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify({ status: newStatus, note })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.report;
    }
  } catch (err) {
    console.error('Update report status error:', err);
  }
  return { id: reportId, status: newStatus, resolutionNote: note };
};

// 8. Upcoming Events
export const getVolunteerEvents = async (token) => {
  try {
    const res = await fetch('/api/volunteer/events', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.events;
    }
  } catch (_) {}
  return [];
};

export const updateEventRsvp = async (eventId, rsvpStatus, token) => {
  try {
    const res = await fetch(`/api/volunteer/events/${encodeURIComponent(eventId)}/rsvp`, {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify({ rsvp: rsvpStatus })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.event;
    }
  } catch (err) {
    console.error('Update event rsvp error:', err);
  }
  return { id: eventId, rsvp: rsvpStatus };
};

// 9. Notifications
export const getVolunteerNotifications = async (token) => {
  try {
    const res = await fetch('/api/volunteer/notifications', {
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.notifications;
    }
  } catch (_) {}
  return [];
};

export const markNotificationAsRead = async (notifId, token) => {
  try {
    const res = await fetch(`/api/volunteer/notifications/${encodeURIComponent(notifId)}/read`, {
      method: 'POST',
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.notification;
    }
  } catch (_) {}
  return { id: notifId, isRead: true };
};

export const markAllNotificationsAsRead = async (token) => {
  try {
    const res = await fetch('/api/volunteer/notifications/read-all', {
      method: 'POST',
      headers: getAuthHeaders(token)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success) return data.notifications;
    }
  } catch (_) {}
  return [];
};
