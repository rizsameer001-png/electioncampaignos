/**
 * volunteerTaskService.js
 * Database-backed Campaign Action & Volunteer Task Management Service
 * Directly integrates with PostgreSQL via REST API endpoints:
 * - /api/campaign/action-types
 * - /api/campaign/action-presets
 * - /api/campaign/wings
 * - /api/volunteers
 * - /api/tasks
 *
 * Enforces dynamic loading, multi-tenant candidate isolation, and transactional DB commit.
 */

import { normalizeTaskStatus, isTaskOverdue } from '../utils/canonicalTaskStatus.js';

const getStoredSessionToken = () => {
  if (typeof localStorage === 'undefined') return '';
  try {
    return (
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      ''
    );
  } catch (_) {
    return '';
  }
};

export const getAuthHeaders = () => {
  const token = getStoredSessionToken();
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
};

const requireAuthHeaders = () => {
  const token = getStoredSessionToken();
  if (!token) {
    throw new Error('Authentication required: Please log in with an authorized session before modifying tasks.');
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
  };
};

// In-memory runtime caches
let cachedActionTypes = [];
let cachedWings = [];
let cachedTasks = [];
let cachedVolunteers = [];

/**
 * Legacy exports kept as reactive proxies to prevent breaks in components
 */
export let CAMPAIGN_ACTION_TYPES = [];
export let CAMPAIGN_WINGS = [];
export let INITIAL_VOLUNTEER_ROSTER = [];
export let INITIAL_CAMPAIGN_TASKS = [];

const normalizeTaskRecord = (task) => {
  if (!task || typeof task !== 'object') return task;
  const canonical = normalizeTaskStatus(task.status);
  return {
    ...task,
    source: task.source || task.taskSource || 'tasks',
    status: canonical || task.status,
    isOverdue: isTaskOverdue({ ...task, status: canonical || task.status })
  };
};

/**
 * Batch 4: Fetch eligible volunteers for a task (or pre-creation scope)
 */
export async function getEligibleVolunteersForTask({
  taskId = null,
  taskSource = null,
  candidateId = null,
  campaignId = null,
  assignmentId = null,
  operationalScope = null
} = {}) {
  const query = new URLSearchParams();
  if (taskSource) query.append('taskSource', taskSource);
  if (candidateId) query.append('candidateId', candidateId);
  if (campaignId) query.append('campaignId', campaignId);
  if (assignmentId) query.append('assignmentId', assignmentId);
  if (operationalScope) query.append('operationalScope', operationalScope);

  const qs = query.toString();
  const base = taskId
    ? `/api/tasks/${encodeURIComponent(taskId)}/eligible-volunteers`
    : '/api/volunteers/eligible-for-task';
  const url = qs ? `${base}?${qs}` : base;

  const res = await fetch(url, {
    headers: getAuthHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load eligible volunteers (HTTP ${res.status})`);
  }
  return Array.isArray(json.data) ? json.data : [];
}

/**
 * Batch 4: Get assignments, summary, and history for a task
 */
export async function getTaskAssignments(taskId, taskSource = null) {
  if (!taskId) throw new Error('Task ID is required.');
  const query = new URLSearchParams();
  if (taskSource) query.append('taskSource', taskSource);
  const qs = query.toString();
  const url = qs
    ? `/api/tasks/${encodeURIComponent(taskId)}/assignments?${qs}`
    : `/api/tasks/${encodeURIComponent(taskId)}/assignments`;

  const res = await fetch(url, {
    headers: getAuthHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load task assignments (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Batch 4: Assign one or more volunteers to an existing task
 */
export async function assignVolunteersToTask(
  taskId,
  { taskSource = null, volunteerIds = [], notes = '', operationalScope = '', replaceExisting = false } = {}
) {
  if (!taskId) throw new Error('Task ID is required.');
  const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/assignments`, {
    method: 'POST',
    headers: requireAuthHeaders(),
    body: JSON.stringify({
      ...(taskSource ? { taskSource } : {}),
      volunteerIds: Array.isArray(volunteerIds) ? volunteerIds : [],
      notes,
      ...(operationalScope ? { operationalScope } : {}),
      replaceExisting: Boolean(replaceExisting)
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to assign volunteers (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Batch 4: Reassign an individual volunteer slot to another eligible volunteer
 */
export async function reassignTaskVolunteer(
  taskId,
  assignmentId,
  { taskSource = null, newVolunteerId, reason = '' } = {}
) {
  if (!taskId || !assignmentId) throw new Error('Task ID and Assignment ID are required.');
  const res = await fetch(
    `/api/tasks/${encodeURIComponent(taskId)}/assignments/${encodeURIComponent(assignmentId)}/reassign`,
    {
      method: 'POST',
      headers: requireAuthHeaders(),
      body: JSON.stringify({
        ...(taskSource ? { taskSource } : {}),
        newVolunteerId,
        reason
      })
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to reassign volunteer (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Batch 4: Cancel / remove an individual volunteer assignment
 */
export async function cancelTaskAssignment(
  taskId,
  assignmentId,
  { taskSource = null, reason = '' } = {}
) {
  if (!taskId || !assignmentId) throw new Error('Task ID and Assignment ID are required.');
  const res = await fetch(
    `/api/tasks/${encodeURIComponent(taskId)}/assignments/${encodeURIComponent(assignmentId)}/cancel`,
    {
      method: 'POST',
      headers: requireAuthHeaders(),
      body: JSON.stringify({
        ...(taskSource ? { taskSource } : {}),
        reason
      })
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to cancel assignment (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Batch 4: Update an individual assignment's status
 */
export async function updateTaskAssignmentStatus(
  taskId,
  assignmentId,
  { taskSource = null, status, notes = '', completedMetric = null } = {}
) {
  if (!taskId || !assignmentId) throw new Error('Task ID and Assignment ID are required.');
  const canonical = normalizeTaskStatus(status) || status;
  const res = await fetch(
    `/api/tasks/${encodeURIComponent(taskId)}/assignments/${encodeURIComponent(assignmentId)}/status`,
    {
      method: 'PATCH',
      headers: requireAuthHeaders(),
      body: JSON.stringify({
        ...(taskSource ? { taskSource } : {}),
        status: canonical,
        ...(notes ? { notes } : {}),
        ...(completedMetric !== null && completedMetric !== undefined ? { completedMetric } : {})
      })
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to update assignment status (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Batch 4: Get full append-only assignment & reassignment history for a task
 */
export async function getTaskAssignmentHistory(taskId, taskSource = null) {
  if (!taskId) throw new Error('Task ID is required.');
  const query = new URLSearchParams();
  if (taskSource) query.append('taskSource', taskSource);
  const qs = query.toString();
  const url = qs
    ? `/api/tasks/${encodeURIComponent(taskId)}/assignment-history?${qs}`
    : `/api/tasks/${encodeURIComponent(taskId)}/assignment-history`;

  const res = await fetch(url, {
    headers: getAuthHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load assignment history (HTTP ${res.status})`);
  }
  return Array.isArray(json.history) ? json.history : [];
}

/**
 * Fetch dynamic Campaign Action Types from PostgreSQL
 */
export async function getCampaignActionTypes() {
  const res = await fetch('/api/campaign/action-types', {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to load action types: ${res.statusText}`);
  }
  const json = await res.json();
  if (json.success && Array.isArray(json.data)) {
    cachedActionTypes = json.data;
    CAMPAIGN_ACTION_TYPES = json.data;
    return json.data;
  }
  throw new Error(json.error || 'Invalid action types response from server.');
}

/**
 * Fetch dynamic Campaign Action Presets from PostgreSQL
 */
export async function getCampaignActionPresets(actionType = null) {
  const url = actionType
    ? `/api/campaign/action-presets?actionType=${encodeURIComponent(actionType)}`
    : '/api/campaign/action-presets';
  const res = await fetch(url, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to load action presets: ${res.statusText}`);
  }
  const json = await res.json();
  if (json.success && Array.isArray(json.data)) {
    return json.data;
  }
  throw new Error(json.error || 'Invalid action presets response from server.');
}

/**
 * Fetch dynamic Campaign Wings from PostgreSQL
 */
export async function getCampaignWings() {
  const res = await fetch('/api/campaign/wings', {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to load campaign wings: ${res.statusText}`);
  }
  const json = await res.json();
  if (json.success && Array.isArray(json.data)) {
    cachedWings = json.data;
    CAMPAIGN_WINGS = json.data;
    return json.data;
  }
  throw new Error(json.error || 'Invalid campaign wings response from server.');
}

/**
 * Fetches volunteers roster dynamically from PostgreSQL
 */
export async function getStoredVolunteers(params = {}) {
  const query = new URLSearchParams();
  if (params.activeOnly) query.append('activeOnly', 'true');
  if (params.ward) query.append('ward', params.ward);
  if (params.booth) query.append('booth', params.booth);
  if (params.candidateId) query.append('candidateId', params.candidateId);

  const queryString = query.toString();
  const url = queryString ? `/api/volunteers?${queryString}` : '/api/volunteers';

  const res = await fetch(url, {
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to load volunteers: ${res.statusText}`);
  }

  const json = await res.json();
  if (json.success && Array.isArray(json.data)) {
    cachedVolunteers = json.data.map(v => ({
      id: v.id,
      name: v.name,
      email: v.email || '',
      phone: v.phone || '',
      role: v.designation || v.role || 'Ground Canvasser',
      ward: v.region || v.ward || '',
      assignedBooth: v.assignedBooth || v.assigned_booth || '',
      boothCode: v.boothCode || v.booth_code || '',
      avatar: v.avatar || '',
      skills: Array.isArray(v.skills) ? v.skills : [],
      rating: v.rating ?? 0,
      activeTasksCount: v.activeTasksCount || v.active_tasks || 0,
      completedTasksCount: v.tasksCompleted || v.completedTasksCount || v.tasks_completed || 0,
      hoursLogged: v.totalHours || v.total_hours || 0,
      status: v.status || 'Active'
    }));
    INITIAL_VOLUNTEER_ROSTER = cachedVolunteers;
    return cachedVolunteers;
  }
  throw new Error(json.error || 'Invalid volunteers response from server.');
}

/**
 * Fetches campaign tasks dynamically from PostgreSQL
 */
export async function getStoredTasks(params = {}) {
  const query = new URLSearchParams();
  if (params.candidateId) query.append('candidateId', params.candidateId);
  if (params.campaignId) query.append('campaignId', params.campaignId);
  if (params.actionType) query.append('actionType', params.actionType);
  if (params.status) query.append('status', params.status);

  const queryString = query.toString();
  const url = queryString ? `/api/tasks?${queryString}` : '/api/tasks';

  const res = await fetch(url, {
    headers: getAuthHeaders()
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to load tasks: ${res.statusText}`);
  }

  const json = await res.json();
  if (json.success && Array.isArray(json.data)) {
    const normalized = json.data.map(normalizeTaskRecord);
    cachedTasks = normalized;
    INITIAL_CAMPAIGN_TASKS = normalized;
    return normalized;
  }
  throw new Error(json.error || 'Invalid tasks response received from server.');
}

/**
 * Creates a new campaign action task and commits directly to PostgreSQL
 * Returns the committed DB record or throws an error.
 */
export async function createCampaignTask(taskInput) {
  const payload = {
    actionType: taskInput.actionType,
    title: taskInput.title,
    description: taskInput.description || '',
    assignedType: taskInput.assignedType || 'individual',
    assignedToId: taskInput.assignedToId || null,
    assignedToName: taskInput.assignedToName || '',
    assignedToPhone: taskInput.assignedToPhone || '',
    ...(Array.isArray(taskInput.volunteerIds) ? { volunteerIds: taskInput.volunteerIds } : {}),
    assignedWing: taskInput.assignedWing || null,
    stateId: taskInput.stateId || null,
    stateName: taskInput.stateName || null,
    districtId: taskInput.districtId || null,
    districtName: taskInput.districtName || null,
    pcId: taskInput.pcId || null,
    pcName: taskInput.pcName || null,
    acId: taskInput.acId || null,
    acName: taskInput.acName || null,
    wardId: taskInput.wardId || null,
    ward: taskInput.ward || null,
    boothId: taskInput.boothId || null,
    boothCode: taskInput.boothCode || null,
    assignedBooth: taskInput.assignedBooth || null,
    priority: taskInput.priority || 'High',
    targetMetric: Number(taskInput.targetMetric) || 100,
    metricUnit: taskInput.metricUnit || 'Units',
    deadline: taskInput.deadline,
    dueTime: taskInput.dueTime || '18:00',
    supervisor: taskInput.supervisor || '',
    briefingNotes: taskInput.briefingNotes || '',
    candidateId: taskInput.candidateId || null
  };

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: requireAuthHeaders(),
    body: JSON.stringify(payload)
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Server failed to commit task to database (status ${res.status})`);
  }

  const created = normalizeTaskRecord(json.data);
  if (created) {
    cachedTasks = [created, ...cachedTasks];
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_tasks_updated', { detail: { count: cachedTasks.length } }));
    }
  }

  return created;
}

/**
 * Updates an existing task in PostgreSQL
 */
export async function updateCampaignTask(taskId, updates, actingUser = 'Admin') {
  const normalizedUpdates = { ...updates };
  if (normalizedUpdates.status !== undefined) {
    normalizedUpdates.status = normalizeTaskStatus(normalizedUpdates.status) || normalizedUpdates.status;
  }

  const payload = {
    ...normalizedUpdates,
    historyEntry: {
      timestamp: new Date().toISOString(),
      action: normalizedUpdates.status ? `Status updated to ${normalizedUpdates.status}` : 'Task modified',
      user: actingUser,
      details: normalizedUpdates.volunteerNotes || ''
    }
  };

  const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers: requireAuthHeaders(),
    body: JSON.stringify(payload)
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Server failed to update task in database`);
  }

  const updatedTask = normalizeTaskRecord(json.data);
  cachedTasks = cachedTasks.map(t => (t.id === taskId || t.taskCode === taskId ? updatedTask : t));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('campaign_tasks_updated', { detail: { count: cachedTasks.length } }));
  }

  return updatedTask;
}

/**
 * Deletes a task from PostgreSQL
 */
export async function deleteCampaignTask(taskId) {
  const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    headers: requireAuthHeaders()
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to delete task`);
  }

  cachedTasks = cachedTasks.filter(t => t.id !== taskId && t.taskCode !== taskId);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('campaign_tasks_updated', { detail: { count: cachedTasks.length } }));
  }

  return true;
}

/**
 * Bulk updates status for multiple tasks in PostgreSQL
 */
export async function bulkUpdateTasksStatus(taskIds, newStatus, actingUser = 'Admin') {
  const canonical = normalizeTaskStatus(newStatus) || newStatus;
  const res = await fetch('/api/tasks/bulk-status', {
    method: 'POST',
    headers: requireAuthHeaders(),
    body: JSON.stringify({ taskIds, status: canonical, notes: `Bulk update by ${actingUser}` })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Bulk status update failed`);
  }

  await getStoredTasks();
  return cachedTasks;
}

/**
 * Helper to dispatch email notifications for volunteer tasks
 */
export async function sendVolunteerTaskEmailNotification(payload) {
  try {
    if (typeof fetch !== 'undefined') {
      await fetch('/api/communication/send-email', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
    }
  } catch (err) {
    console.warn('[Volunteer Task Email Notification] Dispatch warning:', err.message);
  }
}

/**
 * Helper to compute task telemetry & metrics dynamically based on active action types
 * Never falls back to stale cache when passed an explicit empty array.
 */
export function getTaskTelemetry(tasks = [], actionTypes = []) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeTypes = Array.isArray(actionTypes) && actionTypes.length > 0 ? actionTypes : (cachedActionTypes.length > 0 ? cachedActionTypes : CAMPAIGN_ACTION_TYPES);

  const normalizedTasks = safeTasks.map((t) => ({
    ...t,
    canonicalStatus: normalizeTaskStatus(t.status) || t.status
  }));

  const total = normalizedTasks.length;
  const completed = normalizedTasks.filter(t => t.canonicalStatus === 'Completed' || t.canonicalStatus === 'Approved').length;
  const inProgress = normalizedTasks.filter(t => t.canonicalStatus === 'In Progress').length;
  const submittedForReview = normalizedTasks.filter(t => t.canonicalStatus === 'Submitted for Review').length;
  const correctionRequired = normalizedTasks.filter(t => t.canonicalStatus === 'Correction Required').length;
  const pending = normalizedTasks.filter(t => t.canonicalStatus === 'Pending' || t.canonicalStatus === 'Assigned').length;
  const overdue = normalizedTasks.filter(t => isTaskOverdue({ ...t, status: t.canonicalStatus })).length;

  const totalTargetUnitsAll = normalizedTasks.reduce((sum, t) => sum + (Number(t.targetMetric) || 0), 0);
  const totalDoneUnitsAll = normalizedTasks.reduce((sum, t) => sum + (Number(t.completedMetric) || 0), 0);
  const unitRate = totalTargetUnitsAll > 0 ? Math.round((totalDoneUnitsAll / totalTargetUnitsAll) * 100) : 0;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // By Action Type
  const byActionType = safeTypes.map(type => {
    const matching = normalizedTasks.filter(t => t.actionType === type.id || t.actionTypeId === type.id);
    const typeCompleted = matching.filter(t => t.canonicalStatus === 'Completed' || t.canonicalStatus === 'Approved').length;
    const totalTargetUnits = matching.reduce((sum, t) => sum + (Number(t.targetMetric) || 0), 0);
    const totalDoneUnits = matching.reduce((sum, t) => sum + (Number(t.completedMetric) || 0), 0);

    return {
      ...type,
      totalTasks: matching.length,
      completedTasks: typeCompleted,
      activeTasks: matching.filter(t =>
        ['Pending', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required'].includes(t.canonicalStatus)
      ).length,
      totalTargetUnits,
      totalDoneUnits,
      unitCompletionRate: totalTargetUnits > 0 ? Math.round((totalDoneUnits / totalTargetUnits) * 100) : 0
    };
  });

  return {
    total,
    completed,
    inProgress,
    submittedForReview,
    underReview: submittedForReview,
    correctionRequired,
    pending,
    overdue,
    completionRate,
    unitRate,
    byActionType
  };
}
