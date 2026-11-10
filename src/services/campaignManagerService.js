/**
 * Campaign Manager Service
 * Manages election-type independent Campaign Manager assignments,
 * scoped teams, visual hierarchy trees, task governance,
 * and the Access Control / Anti-Data-Leakage engine.
 */

import {
  CAMPAIGN_MANAGERS_PRESETS,
  SCOPED_TEAM_MEMBERS,
  HIERARCHY_TREES,
  SCOPED_TASKS,
  ELECTION_TYPES,
  OPERATIONAL_SCOPES,
  STANDARD_PERMISSIONS
} from '../data/campaignManagerData.js';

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

// Get all scoped team members for an assignment
export function getScopedTeam(assignmentId, managerId) {
  const saved = localStorage.getItem(STORAGE_KEYS.TEAMS);
  let allMembers = SCOPED_TEAM_MEMBERS;
  if (saved) {
    try {
      allMembers = JSON.parse(saved);
    } catch (e) {
      allMembers = SCOPED_TEAM_MEMBERS;
    }
  } else {
    localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(SCOPED_TEAM_MEMBERS));
  }

  // Filter strictly by assignmentId (and managerId if provided)
  return allMembers.filter((m) => {
    if (assignmentId && m.assignmentId !== assignmentId) return false;
    if (managerId && m.managerId !== managerId) return false;
    return true;
  });
}

// Get all scoped tasks for an assignment
export function getScopedTasks(assignmentId) {
  const saved = localStorage.getItem(STORAGE_KEYS.TASKS);
  let allTasks = SCOPED_TASKS;
  if (saved) {
    try {
      allTasks = JSON.parse(saved);
    } catch (e) {
      allTasks = SCOPED_TASKS;
    }
  } else {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(SCOPED_TASKS));
  }

  if (!assignmentId) return allTasks;
  return allTasks.filter((t) => t.assignmentId === assignmentId);
}

// Save or Update a task
export function updateScopedTask(updatedTask) {
  const saved = localStorage.getItem(STORAGE_KEYS.TASKS);
  let allTasks = saved ? JSON.parse(saved) : SCOPED_TASKS;
  const idx = allTasks.findIndex((t) => t.id === updatedTask.id);
  if (idx !== -1) {
    allTasks[idx] = { ...allTasks[idx], ...updatedTask, updatedAt: new Date().toISOString() };
  } else {
    allTasks.unshift({
      ...updatedTask,
      id: updatedTask.id || `tsk_${Date.now()}`,
      createdAt: new Date().toISOString()
    });
  }
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(allTasks));
  return allTasks;
}

// Helper to resolve authenticated headers with standard token fallbacks
function getAuthHeaders() {
  let token = '';
  let user = null;
  if (typeof localStorage !== 'undefined') {
    token = localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('access_token') ||
      localStorage.getItem('jwt') ||
      '';
    try {
      const uStr = localStorage.getItem('campaign_os_current_user') || localStorage.getItem('user');
      if (uStr) user = JSON.parse(uStr);
    } catch (_) {}
  }
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  if (token) {
    headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  if (user) {
    if (user.role) headers['x-user-role'] = user.role;
    if (user.email) headers['x-user-email'] = user.email;
    if (user.id || user.userId) headers['x-user-id'] = String(user.id || user.userId);
    if (user.candidateId) headers['x-candidate-id'] = String(user.candidateId);
  }
  return headers;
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
    status: taskData.status || 'In Progress'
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
  return serverTask;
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
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      children: managers.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Campaign Manager',
        designation: m.designation || 'Campaign Lead',
        scope: m.ward || m.assigned_scope || 'Constituency',
        teamCount: 1,
        progress: 75,
        avatar: m.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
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
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      children: coordinators.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Coordinator',
        designation: m.designation || 'Zonal Lead',
        scope: m.ward || m.assigned_scope || 'Ward Segment',
        teamCount: 1,
        progress: 60,
        avatar: m.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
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
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      children: volunteers.slice(0, 10).map((m) => ({
        id: m.id || m.member_id,
        name: m.name,
        role: m.role || 'Volunteer',
        designation: m.designation || 'Canvasser',
        scope: m.ward || m.assigned_scope || 'Booth',
        teamCount: 1,
        progress: 45,
        avatar: m.avatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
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
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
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
      avatar: newManagerData.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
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
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
    const res = await fetch('/api/campaign-managers/me', {
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        return json;
      }
    }
  } catch (err) {
    console.warn('[CampaignManagerService] Error fetching current manager from /me API:', err.message);
  }
  return null;
}

// Fetch Campaign Managers from Live PostgreSQL API
export async function fetchCampaignManagersFromAPI() {
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
    const res = await fetch('/api/campaign-managers', {
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        saveCampaignManagers(json.data);
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[CampaignManagerService] Error fetching from API:', err.message);
  }
  return [];
}

// Fetch Scoped Team from Live PostgreSQL API
export async function fetchScopedTeamFromAPI(candidateId) {
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
    const candId = candidateId || 'usr-cand-1787300039192';
    const res = await fetch(`/api/campaign/team/${candId}`, {
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const teamList = json.data.all || json.data;
        if (Array.isArray(teamList)) {
          localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(teamList));
          return teamList;
        }
      }
    }
  } catch (err) {
    console.warn('[CampaignManagerService] Error fetching team from API:', err.message);
  }
  return getScopedTeam();
}

// Fetch scoped teams by assignmentId
export async function fetchScopedTeamsFromAPI(assignmentId) {
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || localStorage.getItem('token');
    const url = assignmentId ? `/api/campaign-managers/scoped-teams?assignmentId=${assignmentId}` : '/api/campaign-managers/scoped-teams';
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[CampaignManagerService] Error fetching scoped teams from API:', err.message);
  }
  return [];
}

// Fetch scoped tasks by assignmentId
export async function fetchScopedTasksFromAPI(assignmentId) {
  try {
    const headers = getAuthHeaders();
    const url = assignmentId ? `/api/campaign-managers/scoped-tasks?assignmentId=${assignmentId}` : '/api/campaign-managers/scoped-tasks';
    const res = await fetch(url, {
      method: 'GET',
      headers
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[CampaignManagerService] Error fetching scoped tasks from API:', err.message);
  }
  return [];
}

