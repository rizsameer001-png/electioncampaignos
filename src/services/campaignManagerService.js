/**
 * Campaign Manager Service
 * Manages election-type independent Campaign Manager assignments,
 * scoped teams, visual hierarchy trees, task governance,
 * and the Access Control / Anti-Data-Leakage engine.
 */

import {
  ELECTION_TYPES
} from '../data/campaignManagerData.js';
import { normalizeTaskStatus } from '../utils/canonicalTaskStatus.js';

const STORAGE_KEYS = {
  MANAGERS: 'campaign_os_campaign_managers_v2',
  TEAMS: 'campaign_os_cm_teams_v2',
  TASKS: 'campaign_os_cm_tasks_v2',
  TREES: 'campaign_os_cm_trees_v2'
};

// Initialize or get Campaign Managers
export function getCampaignManagers() {
  const saved = localStorage.getItem(STORAGE_KEYS.MANAGERS);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {
      console.error('Error parsing stored campaign managers:', e);
    }
  }
  return [];
}

// Save Campaign Managers
export function saveCampaignManagers(managers) {
  if (Array.isArray(managers)) {
    localStorage.setItem(STORAGE_KEYS.MANAGERS, JSON.stringify(managers));
  }
}

// Get single Campaign Manager by ID
export function getCampaignManagerById(managerId) {
  const managers = getCampaignManagers();
  return managers.find((m) => m.id === managerId) || null;
}

// Get all assignments for a manager
export function getManagerAssignments(managerId) {
  const manager = getCampaignManagerById(managerId);
  return manager?.assignments || [];
}

// Get all scoped team members for an assignment (Authoritative API should be used; never seed static mock fixtures)
export function getScopedTeam(assignmentId, managerId) {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.TEAMS) : null;
  let allMembers = [];
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) allMembers = parsed;
    } catch (_) {
      allMembers = [];
    }
  }
  return allMembers.filter((m) => {
    if (assignmentId && m.assignmentId !== assignmentId) return false;
    if (managerId && m.managerId !== managerId) return false;
    return true;
  });
}

// Get all scoped tasks for an assignment (Never seed static mock fixtures)
export function getScopedTasks(assignmentId) {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.TASKS) : null;
  let allTasks = [];
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) allTasks = parsed;
    } catch (_) {
      allTasks = [];
    }
  }
  if (!assignmentId) return allTasks;
  return allTasks.filter((t) => t.assignmentId === assignmentId);
}

// Helper to resolve authenticated headers with standard token fallbacks (Bearer JWT only)
function getAuthHeaders() {
  let token = '';
  if (typeof localStorage !== 'undefined') {
    try {
      token = localStorage.getItem('campaign_os_token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        localStorage.getItem('jwt') ||
        '';
    } catch (_) {}
  }
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  if (token) {
    headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
}

// Save or Update a task via authenticated PostgreSQL API
export async function updateScopedTask(updatedTask) {
  if (!updatedTask || !updatedTask.id) {
    throw new Error('Task identifier is required to update a scoped task.');
  }

  const headers = getAuthHeaders();
  if (!headers['Authorization']) {
    throw new Error('Authentication required: Please log in before updating a task.');
  }

  const payload = {};
  if (updatedTask.title !== undefined) payload.title = updatedTask.title;
  if (updatedTask.description !== undefined) payload.description = updatedTask.description;
  if (updatedTask.status !== undefined) {
    payload.status = normalizeTaskStatus(updatedTask.status) || updatedTask.status;
  }
  if (updatedTask.priority !== undefined) payload.priority = updatedTask.priority;
  if (updatedTask.progressPct !== undefined) payload.progressPct = updatedTask.progressPct;
  if (updatedTask.progressPercent !== undefined) payload.progressPercent = updatedTask.progressPercent;
  if (updatedTask.completedDoors !== undefined) payload.completedDoors = updatedTask.completedDoors;
  if (updatedTask.notes !== undefined) payload.notes = updatedTask.notes;
  if (updatedTask.submissionNotes !== undefined) payload.submissionNotes = updatedTask.submissionNotes;
  if (updatedTask.instructions !== undefined) payload.instructions = updatedTask.instructions;
  if (updatedTask.dueDate !== undefined) payload.dueDate = updatedTask.dueDate;
  if (updatedTask.operationalScope !== undefined) payload.operationalScope = updatedTask.operationalScope;
  if (updatedTask.reviewNotes !== undefined) payload.reviewNotes = updatedTask.reviewNotes;
  if (updatedTask.reviewFeedback !== undefined) payload.reviewFeedback = updatedTask.reviewFeedback;
  if (updatedTask.taskSource !== undefined || updatedTask.source !== undefined) {
    payload.taskSource = updatedTask.taskSource || updatedTask.source;
  }

  const res = await fetch(`/api/campaign-managers/scoped-tasks/${encodeURIComponent(updatedTask.id)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload)
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to update scoped task (HTTP ${res.status})`);
  }

  const record = json.data || { ...updatedTask, ...json };
  return {
    ...record,
    source: record.source || 'scoped_tasks',
    status: normalizeTaskStatus(record.status) || record.status
  };
}

// Create a new task within authorized scope via authenticated PostgreSQL API
export async function createScopedTask(taskData) {
  if (!taskData) {
    throw new Error('Task payload is required');
  }

  const finalTitle = (taskData.title || taskData.taskTitle || '').trim();
  if (!finalTitle) {
    throw new Error('Task title is required');
  }

  // Validate and format dueDate / deadline
  const rawDate = taskData.dueDate || taskData.deadline;
  let finalDueDate = null;
  if (rawDate) {
    try {
      finalDueDate = new Date(rawDate).toISOString();
    } catch (_) {
      finalDueDate = rawDate;
    }
  }
  if (!finalDueDate) {
    // Default to 2 days from now if not supplied
    finalDueDate = new Date(Date.now() + 86400000 * 2).toISOString();
  }

  // Combine instructions, notes, and description safely
  const instructionParts = [taskData.instructions, taskData.notes, taskData.description]
    .filter(Boolean)
    .map(s => String(s).trim())
    .filter((v, i, a) => a.indexOf(v) === i);
  const finalInstructions = instructionParts.join('\n\n');
  const finalDescription = taskData.description || taskData.notes || finalInstructions;

  const totalDoors = parseInt(taskData.totalDoors ?? taskData.targetDoors, 10) || 0;

  // Resolve scope: Ward / Booth / Operational Scope
  const scopeVal = String(taskData.scopeValue || taskData.area || taskData.operationalScope || '').trim();
  const isWard = /ward/i.test(scopeVal) || /zone/i.test(scopeVal) || taskData.scopeType === 'ward';
  const isBooth = /booth/i.test(scopeVal) || taskData.scopeType === 'booth';
  const targetWard = taskData.targetWard || (isWard ? scopeVal : undefined);
  const targetBooth = taskData.targetBooth || (isBooth ? scopeVal : undefined);

  // Exact request contract for POST /api/campaign-managers/scoped-tasks
  const payload = {
    title: finalTitle,
    taskTitle: finalTitle,
    candidateId: taskData.candidateId || undefined,
    campaignId: taskData.campaignId || undefined,
    assignmentId: taskData.assignmentId || undefined,
    managerId: taskData.managerId || undefined,
    assignedManagerId: taskData.managerId || undefined,
    assignedToMemberId: taskData.assignedToMemberId || taskData.assignedToId || undefined,
    assignedTo: taskData.assignedToName || taskData.assignedTo || undefined,
    assignedRole: taskData.assignedToRole || taskData.assignedRole || undefined,
    ...(Array.isArray(taskData.volunteerIds) ? { volunteerIds: taskData.volunteerIds } : {}),
    priority: taskData.priority || 'High',
    dueDate: finalDueDate,
    deadline: finalDueDate,
    totalDoors: totalDoors,
    targetDoors: totalDoors,
    instructions: finalInstructions,
    description: finalDescription,
    notes: taskData.notes || undefined,
    operationalScope: scopeVal || 'Constituency Scope',
    targetWard: targetWard,
    targetBooth: targetBooth,
    zone: targetWard,
    startDate: taskData.startDate || undefined,
    taskRoute: taskData.taskRoute || undefined,
    measurableTarget: taskData.measurableTarget || undefined,
    evidenceRequirements: taskData.evidenceRequirements || undefined,
    reviewRequirements: taskData.reviewRequirements || undefined,
    parentTaskId: taskData.parentTaskId || undefined,
    status: normalizeTaskStatus(taskData.status) || 'Assigned'
  };

  const headers = getAuthHeaders();
  const res = await fetch('/api/campaign-managers/scoped-tasks', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok || !json.success) {
    const errorMsg = json.error || `Failed to create scoped task (HTTP ${res.status})`;
    console.error('[CampaignManagerService] POST /api/campaign-managers/scoped-tasks failed:', errorMsg);
    throw new Error(errorMsg);
  }

  // Return server-created task record and ID (Never fallback silently to localStorage)
  const serverTask = json.data || { id: json.id, ...payload };
  return {
    ...serverTask,
    source: serverTask.source || 'scoped_tasks',
    status: normalizeTaskStatus(serverTask.status) || serverTask.status
  };
}

// Get Hierarchy Tree for an assignment
export function getHierarchyTree(assignmentId, assignment = null, team = []) {
  if (!assignment) return null;

  const count = (team && team.length) || Number(assignment.teamCount) || 0;

  // Group actual database team members into operational wings
  const managers = (team || []).filter((m) => m.role === 'campaign_manager');
  const coordinators = (team || []).filter((m) => m.role === 'coordinator' || m.designation?.toLowerCase().includes('coordinator'));
  const volunteers = (team || []).filter((m) => m.role === 'volunteer' || (!m.role?.includes('manager') && !m.role?.includes('coordinator')));

  const children = [];

  if (managers.length > 0) {
    children.push({
      id: 'branch-managers',
      name: 'Operations Management Wing',
      role: 'Campaign Manager',
      designation: 'Operations Management',
      scope: assignment.constituencyName || 'Constituency Scope',
      teamCount: managers.length,
      progress: 80,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=managers-${encodeURIComponent(assignment.id || 'wing')}`,
      children: managers.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Campaign Manager',
        designation: m.designation || 'Campaign Lead',
        scope: m.ward || m.assigned_scope || 'Constituency',
        teamCount: 1,
        progress: 75,
        avatar: m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'manager')}`,
        children: []
      }))
    });
  }

  if (coordinators.length > 0) {
    children.push({
      id: 'branch-coordinators',
      name: 'Zonal & Sector Coordinators',
      role: 'Coordinator',
      designation: 'Field Coordinators',
      scope: `${assignment.constituencyName || 'Constituency'} Wards`,
      teamCount: coordinators.length,
      progress: 65,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=coordinators-${encodeURIComponent(assignment.id || 'wing')}`,
      children: coordinators.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Coordinator',
        designation: m.designation || 'Zonal Lead',
        scope: m.ward || m.assigned_scope || 'Ward Segment',
        teamCount: 1,
        progress: 60,
        avatar: m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'coord')}`,
        children: []
      }))
    });
  }

  if (volunteers.length > 0) {
    children.push({
      id: 'branch-volunteers',
      name: 'Ground Volunteers & Canvassers',
      role: 'Volunteer',
      designation: 'Booth Field Volunteers',
      scope: 'Booth Level Micro-Targeting',
      teamCount: volunteers.length,
      progress: 50,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=volunteers-${encodeURIComponent(assignment.id || 'wing')}`,
      children: volunteers.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Volunteer',
        designation: m.designation || 'Canvasser',
        scope: m.ward || m.assigned_scope || 'Booth',
        teamCount: 1,
        progress: 45,
        avatar: m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'vol')}`,
        children: []
      }))
    });
  }

  return {
    id: `root-${assignment.id || assignmentId}`,
    name: assignment.managerName || assignment.title || 'Campaign Manager',
    role: 'Campaign Manager',
    designation: assignment.designation || 'Campaign Lead',
    scope: `${assignment.constituencyName || 'Constituency Scope'} (Apex Authority)`,
    teamCount: count,
    progress: 75,
    avatar: assignment.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(assignment.managerName || 'cm')}`,
    children: children
  };
}

// Create a new Candidate -> Campaign Manager Assignment
export function createCampaignAssignment({
  managerId,
  isNewManager,
  newManagerData,
  electionType,
  candidateId,
  candidateName,
  candidateParty,
  constituencyId,
  constituencyName,
  operationalScope,
  operationalScopeLabel,
  operationalScopeDetails,
  designation,
  purpose,
  permissions,
  boothsCount,
  wardsCount
}) {
  const managers = getCampaignManagers();
  let targetManager = null;

  if (isNewManager) {
    targetManager = {
      id: `cm-${Date.now()}`,
      name: newManagerData.name,
      email: newManagerData.email,
      phone: newManagerData.phone,
      avatar: newManagerData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newManagerData.name || 'cm')}`,
      primaryDesignation: designation,
      status: 'active',
      assignments: []
    };
    managers.push(targetManager);
  } else {
    targetManager = managers.find((m) => m.id === managerId);
  }

  if (!targetManager) {
    throw new Error('Target Campaign Manager not found.');
  }

  const electionTypeObj = ELECTION_TYPES.find((e) => e.id === electionType) || ELECTION_TYPES[0];

  const newAssignment = {
    id: `asg-${Date.now()}`,
    title: `${constituencyName} - ${operationalScopeLabel}`,
    electionType,
    electionTypeName: electionTypeObj.label,
    candidateId: candidateId || null,
    candidateName: candidateName || (electionType === 'internal' ? null : 'Candidate Unspecified'),
    candidateParty: candidateParty || null,
    constituencyId: constituencyId || 'c-custom',
    constituencyName: constituencyName,
    operationalScope,
    operationalScopeLabel,
    operationalScopeDetails: operationalScopeDetails || 'Custom operational territory assigned.',
    designation: designation || 'Ground Operations Manager',
    purpose: purpose || 'Field voter outreach & mobilization',
    boothsCount: parseInt(boothsCount, 10) || 20,
    wardsCount: parseInt(wardsCount, 10) || 2,
    teamCount: 15,
    permissions: permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance', 'view_team_activity'],
    createdAt: new Date().toISOString(),
    metrics: {
      teamMembers: 15,
      activeTasks: 8,
      completedTasks: 12,
      pendingTasks: 4,
      booths: parseInt(boothsCount, 10) || 20,
      volunteers: 15,
      performancePercent: 85,
      doorVisits: 320,
      surveysCompleted: 210
    }
  };

  targetManager.assignments.push(newAssignment);
  saveCampaignManagers(managers);
  return { manager: targetManager, assignment: newAssignment };
}

/**
 * Access Control Engine - Anti-Data-Leakage Validation
 * Formula:
 * Visibility = Role + Designation + Reporting Relationship + Campaign Assignment +
 *              Election Type + Candidate Assignment + Constituency Scope +
 *              Operational Scope + Permissions
 *
 * Verifies that a Campaign Manager cannot view data from another candidate,
 * another ward/booth, or another manager's private team.
 */
export function evaluateAccessControl({
  currentManagerId,
  currentAssignmentId,
  targetResource
}) {
  const manager = getCampaignManagerById(currentManagerId);
  if (!manager) {
    return {
      allowed: false,
      reason: 'Authentication error: Campaign Manager identity could not be verified.',
      securityCode: 'ERR_AUTH_CM_UNKNOWN'
    };
  }

  const assignment = manager.assignments.find((a) => a.id === currentAssignmentId);
  if (!assignment) {
    return {
      allowed: false,
      reason: 'No active Campaign Assignment found matching the current security context.',
      securityCode: 'ERR_ASG_NOT_FOUND'
    };
  }

  // 1. Candidate Boundary Check (Only applies if candidate is assigned)
  if (assignment.candidateId && targetResource.candidateId) {
    if (assignment.candidateId !== targetResource.candidateId) {
      return {
        allowed: false,
        reason: `Cross-Candidate Security Violation: Current Campaign Assignment belongs to Candidate [${assignment.candidateName || assignment.candidateId}], while target resource belongs to Candidate [${targetResource.candidateName || targetResource.candidateId}].`,
        securityCode: 'ERR_CROSS_CANDIDATE_LEAKAGE_PREVENTED',
        boundaryType: 'Candidate Boundary'
      };
    }
  }

  // 2. Constituency Boundary Check
  if (targetResource.constituencyId && assignment.constituencyId !== targetResource.constituencyId) {
    return {
      allowed: false,
      reason: `Constituency Scope Violation: Manager is restricted to [${assignment.constituencyName}], target resource is in [${targetResource.constituencyName || targetResource.constituencyId}].`,
      securityCode: 'ERR_CONSTITUENCY_MISMATCH',
      boundaryType: 'Constituency Boundary'
    };
  }

  // 3. Operational Territory / Ward / Booth Boundary Check
  if (targetResource.ward && assignment.operationalScope === 'wards') {
    const allowedWardsMatch = assignment.operationalScopeLabel.toLowerCase().includes(targetResource.ward.toLowerCase());
    if (!allowedWardsMatch && !targetResource.isGlobal) {
      return {
        allowed: false,
        reason: `Operational Scope Restriction: Manager is authorized for [${assignment.operationalScopeLabel}], not authorized for [${targetResource.ward}].`,
        securityCode: 'ERR_OPERATIONAL_SCOPE_EXCEEDED',
        boundaryType: 'Territory / Ward Boundary'
      };
    }
  }

  // 4. Permission Check
  if (targetResource.requiredPermission && !assignment.permissions.includes(targetResource.requiredPermission)) {
    return {
      allowed: false,
      reason: `Insufficient Delegated Permissions: Requires permission [${targetResource.requiredPermission}], which has not been granted for this assignment.`,
      securityCode: 'ERR_PERMISSION_DENIED',
      boundaryType: 'Permission Matrix'
    };
  }

  return {
    allowed: true,
    reason: `Access Granted: Fully verified under Assignment [${assignment.title}], Scope [${assignment.operationalScopeLabel}] with active permissions.`,
    securityCode: 'AUTH_SUCCESS_VERIFIED',
    assignment,
    manager
  };
}

// Update Campaign Manager Avatar / Profile Photo
export function updateCampaignManagerPhoto(managerId, photoUrl) {
  const managers = getCampaignManagers();
  const updated = managers.map((m) => {
    if (m.id === managerId) {
      return { ...m, avatar: photoUrl };
    }
    return m;
  });
  saveCampaignManagers(updated);
  return updated.find((m) => m.id === managerId);
}

// Fetch Authoritative Authenticated Campaign Manager Profile & Scope from API
export async function fetchCurrentCampaignManager() {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
  const res = await fetch('/api/campaign-managers/me', {
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to load current campaign manager (${res.status})`);
  }
  return json;
}

// Fetch Campaign Managers from Live PostgreSQL API
export async function fetchCampaignManagersFromAPI() {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
  const res = await fetch('/api/campaign-managers', {
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.data)) {
    throw new Error(json.error || `Failed to load campaign managers (${res.status})`);
  }
  saveCampaignManagers(json.data);
  return json.data;
}

// Fetch Scoped Team from Live PostgreSQL API
export async function fetchScopedTeamFromAPI(candidateId) {
  if (!candidateId) return [];
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}`, {
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error || `Failed to fetch scoped campaign team (${res.status})`);
  }
  const teamList = json.data.all || json.data;
  return Array.isArray(teamList) ? teamList : [];
}

// Fetch scoped teams by assignmentId
export async function fetchScopedTeamsFromAPI(assignmentId) {
  const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
  const url = assignmentId ? `/api/campaign-managers/scoped-teams?assignmentId=${encodeURIComponent(assignmentId)}` : '/api/campaign-managers/scoped-teams';
  const res = await fetch(url, {
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.data)) {
    throw new Error(json.error || `Failed to fetch scoped teams (${res.status})`);
  }
  return json.data;
}

// Fetch scoped tasks by assignmentId
export async function fetchScopedTasksFromAPI(assignmentId) {
  const headers = getAuthHeaders();
  const url = assignmentId ? `/api/campaign-managers/scoped-tasks?assignmentId=${encodeURIComponent(assignmentId)}` : '/api/campaign-managers/scoped-tasks';
  const res = await fetch(url, {
    method: 'GET',
    headers
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.data)) {
    throw new Error(json.error || `Failed to fetch scoped tasks (${res.status})`);
  }
  return json.data.map((t) => ({
    ...t,
    source: t.source || 'scoped_tasks',
    status: normalizeTaskStatus(t.status) || t.status
  }));
}

export async function acknowledgeMandateApi(taskId) {
  const res = await fetch(`/api/campaign-managers/scoped-tasks/${encodeURIComponent(taskId)}/acknowledge`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to acknowledge mandate (${res.status})`);
  }
  return json.data;
}

export async function requestMandateClarificationApi(taskId, payload) {
  const res = await fetch(`/api/campaign-managers/scoped-tasks/${encodeURIComponent(taskId)}/clarification`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to submit clarification/change request (${res.status})`);
  }
  return json.data;
}

export async function createChildExecutionTaskApi(parentTaskId, payload) {
  const res = await fetch(`/api/campaign-managers/scoped-tasks/${encodeURIComponent(parentTaskId)}/child-tasks`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to create volunteer execution task (${res.status})`);
  }
  return json.data;
}

export async function reviewChildExecutionTaskApi(parentTaskId, childTaskId, payload) {
  const url = parentTaskId
    ? `/api/campaign-managers/scoped-tasks/${encodeURIComponent(parentTaskId)}/child-review`
    : `/api/campaign-managers/child-tasks/${encodeURIComponent(childTaskId)}/review`;
  const res = await fetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ childTaskId, ...(payload || {}) })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to review volunteer execution task (${res.status})`);
  }
  return json.data;
}

export async function submitConsolidatedMandateApi(taskId, payload) {
  const res = await fetch(`/api/candidate/tasks/${encodeURIComponent(taskId)}/submit`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload || {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to submit consolidated mandate report (${res.status})`);
  }
  return json.data;
}

export async function fetchCmHubActivityApi(candidateId) {
  const url = candidateId
    ? `/api/campaign-managers/activity?candidateId=${encodeURIComponent(candidateId)}`
    : '/api/campaign-managers/activity';
  const res = await fetch(url, { headers: getAuthHeaders() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch activity (${res.status})`);
  }
  return json.data;
}

export async function fetchCmHubReportsApi() {
  const res = await fetch('/api/campaign-managers/reports', { headers: getAuthHeaders() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch reports (${res.status})`);
  }
  return json.data;
}

export async function fetchCmHubConstituencyApi() {
  const res = await fetch('/api/campaign-managers/constituency', { headers: getAuthHeaders() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch constituency (${res.status})`);
  }
  return json.data;
}

export async function fetchCmHubAlertsApi() {
  const res = await fetch('/api/campaign-managers/alerts', { headers: getAuthHeaders() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to fetch alerts (${res.status})`);
  }
  if (Array.isArray(json.data)) {
    return { alerts: json.data, notifications: [] };
  }
  return json.data || { alerts: [], notifications: [] };
}

export async function acknowledgeCmAlertApi(alertId) {
  const res = await fetch(`/api/campaign-managers/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Failed to acknowledge alert (${res.status})`);
  }
  return json;
}
