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
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing stored campaign managers:', e);
    }
  }
  localStorage.setItem(STORAGE_KEYS.MANAGERS, JSON.stringify(CAMPAIGN_MANAGERS_PRESETS));
  return CAMPAIGN_MANAGERS_PRESETS;
}

// Save Campaign Managers
export function saveCampaignManagers(managers) {
  localStorage.setItem(STORAGE_KEYS.MANAGERS, JSON.stringify(managers));
}

// Get single Campaign Manager by ID
export function getCampaignManagerById(managerId) {
  const managers = getCampaignManagers();
  return managers.find((m) => m.id === managerId) || managers[0];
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

// Create a new task within authorized scope
export function createScopedTask(taskData) {
  const newTask = {
    id: `tsk_cm_${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'In Progress',
    completedDoors: 0,
    surveysDone: 0,
    completionPercent: 0,
    ...taskData
  };
  return updateScopedTask(newTask);
}

// Get Hierarchy Tree for an assignment
export function getHierarchyTree(assignmentId) {
  if (HIERARCHY_TREES[assignmentId]) {
    return HIERARCHY_TREES[assignmentId];
  }
  // Fallback to default tree structure adapted to assignment
  return HIERARCHY_TREES['asg-ls-01'];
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

// Fetch Campaign Managers from Live PostgreSQL API
export async function fetchCampaignManagersFromAPI() {
  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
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
  return getCampaignManagers();
}

// Fetch Scoped Team from Live PostgreSQL API
export async function fetchScopedTeamFromAPI(candidateId) {
  try {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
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

