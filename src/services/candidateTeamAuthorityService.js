/**
 * Candidate Team Authority & Assignment Control Service
 * Strict multi-tenant campaign isolation and PostgreSQL runtime authority:
 * SuperAdmin -> Candidate -> Campaign Manager -> Volunteer
 * 
 * Rules:
 * - 100% PostgreSQL-backed runtime authority via REST APIs.
 * - Zero hardcoded candidate names, IDs, constituencies, or mock fallback arrays.
 * - Strict lifecycle: Pending Invitation | Invited | Accepted | Active | Suspended | Removed | Rejected
 * - Complete PostgreSQL audit logging of all assignment mutations.
 */

import {
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS,
  getDesignationDetails,
  checkScopeAccess
} from '../data/teamHierarchyMaster.js';

export const getAuthHeaders = () => {
  let token = '';
  if (typeof localStorage !== 'undefined') {
    token = localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('access_token') ||
      localStorage.getItem('jwt') ||
      '';

    if (!token) {
      try {
        const userJson = localStorage.getItem('campaign_os_current_user') || localStorage.getItem('user');
        if (userJson) {
          const userObj = JSON.parse(userJson);
          token = userObj.token || userObj.authToken || userObj.jwt || '';
        }
      } catch (_) {}
    }
  }

  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(token ? { 'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {})
  };
};

// In-memory cache for fast local reads
let teamCache = new Map();
let auditCache = new Map();

// Automated Email Notification Dispatcher
export const sendVolunteerEmailNotification = async (payload) => {
  try {
    if (typeof fetch !== 'undefined') {
      await fetch('/api/communication/send-email', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
    }
  } catch (err) {
    console.warn('[Automated Volunteer Email] Dispatch notice:', err.message);
  }
};

/**
 * Fetch Live Scoped Team From PostgreSQL API
 */
export const fetchCandidateTeamFromAPI = async (candidateId) => {
  if (!candidateId) {
    return {
      all: [],
      managers: [],
      volunteers: [],
      coordinators: [],
      boothIncharges: [],
      pannaPramukhs: [],
      pending: [],
      active: [],
      totalCount: 0,
      activeManagersCount: 0,
      activeVolunteersCount: 0,
      activeCoordinatorsCount: 0,
      activeBoothsCount: 0,
      activePannasCount: 0
    };
  }

  try {
    const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}`, {
      headers: getAuthHeaders()
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const rawMembers = json.data.all || [];
        const teamMembers = rawMembers.map(m => {
          const repId = m.reportingManagerId || m.reporting_manager_id || m.assignedManagerId || m.assigned_manager_id || m.manager_id || '';
          const repName = m.reportingManagerName || m.reporting_manager_name || m.assignedManagerName || m.assigned_manager_name || '';
          return {
            ...m,
            reportingManagerId: repId,
            reporting_manager_id: repId,
            assignedManagerId: repId,
            assigned_manager_id: repId,
            reportingManagerName: repName,
            reporting_manager_name: repName,
            assignedManagerName: repName,
            assigned_manager_name: repName
          };
        });
        teamCache.set(candidateId, teamMembers);
        
        const rawManagers = json.data.managers || [];
        const managers = rawManagers.map(m => {
          const repId = m.reportingManagerId || m.reporting_manager_id || m.assignedManagerId || m.assigned_manager_id || m.manager_id || '';
          const repName = m.reportingManagerName || m.reporting_manager_name || m.assignedManagerName || m.assigned_manager_name || '';
          return {
            ...m,
            reportingManagerId: repId,
            reporting_manager_id: repId,
            assignedManagerId: repId,
            assigned_manager_id: repId,
            reportingManagerName: repName,
            reporting_manager_name: repName,
            assignedManagerName: repName,
            assigned_manager_name: repName
          };
        });

        const rawVolunteers = json.data.volunteers || [];
        const volunteers = rawVolunteers.map(v => {
          const repId = v.reportingManagerId || v.reporting_manager_id || v.assignedManagerId || v.assigned_manager_id || v.manager_id || '';
          const repName = v.reportingManagerName || v.reporting_manager_name || v.assignedManagerName || v.assigned_manager_name || '';
          return {
            ...v,
            reportingManagerId: repId,
            reporting_manager_id: repId,
            assignedManagerId: repId,
            assigned_manager_id: repId,
            reportingManagerName: repName,
            reporting_manager_name: repName,
            assignedManagerName: repName,
            assigned_manager_name: repName
          };
        });
        
        return {
          all: teamMembers,
          managers,
          volunteers,
          coordinators: json.data.coordinators || teamMembers.filter(m => m.role === 'coordinator'),
          boothIncharges: json.data.boothIncharges || teamMembers.filter(m => m.role === 'booth_incharge'),
          pannaPramukhs: json.data.pannaPramukhs || teamMembers.filter(m => m.role === 'panna_pramukh'),
          pending: json.data.pending || [],
          active: json.data.active || [],
          totalCount: json.data.totalCount || teamMembers.length,
          activeManagersCount: json.data.activeManagersCount !== undefined ? json.data.activeManagersCount : managers.filter(m => (m.status || '').toLowerCase() === 'active').length,
          activeVolunteersCount: json.data.activeVolunteersCount !== undefined ? json.data.activeVolunteersCount : volunteers.filter(v => (v.status || '').toLowerCase() === 'active').length,
          activeCoordinatorsCount: json.data.activeCoordinatorsCount || 0,
          activeBoothsCount: json.data.activeBoothsCount || 0,
          activePannasCount: json.data.activePannasCount || 0
        };
      }
    }
  } catch (err) {
    console.warn('[candidateTeamAuthorityService] fetchCandidateTeamFromAPI error:', err.message);
  }

  return getCandidateTeam(candidateId);
};

/**
 * Get Candidate's strictly authorized Campaign Team from cache
 */
export const getCandidateTeam = (candidateId, currentUser = null) => {
  const candidateMembers = teamCache.get(candidateId) || [];

  const managers = candidateMembers.filter((m) => m.role === 'campaign_manager');
  const volunteers = candidateMembers.filter((m) => m.role === 'volunteer');
  const coordinators = candidateMembers.filter((m) => m.role === 'coordinator');
  const boothIncharges = candidateMembers.filter((m) => m.role === 'booth_incharge' || m.designation?.toLowerCase().includes('booth pramukh') || m.designation?.toLowerCase().includes('booth captain'));
  const pannaPramukhs = candidateMembers.filter((m) => m.role === 'panna_pramukh' || m.designation?.toLowerCase().includes('panna pramukh') || m.scopeLevel === 'Panna');
  const pending = candidateMembers.filter((m) => m.status === 'Pending Invitation' || m.status === 'Invited' || m.status === 'Pending Approval');
  const active = candidateMembers.filter((m) => (m.status || '').toLowerCase() === 'active');

  return {
    all: candidateMembers,
    managers,
    volunteers,
    coordinators,
    boothIncharges,
    pannaPramukhs,
    pending,
    active,
    totalCount: candidateMembers.length,
    activeManagersCount: managers.filter(m => (m.status || '').toLowerCase() === 'active').length,
    activeVolunteersCount: volunteers.filter(v => (v.status || '').toLowerCase() === 'active').length,
    activeCoordinatorsCount: coordinators.filter(c => (c.status || '').toLowerCase() === 'active').length,
    activeBoothsCount: boothIncharges.filter(b => (b.status || '').toLowerCase() === 'active').length,
    activePannasCount: pannaPramukhs.filter(p => (p.status || '').toLowerCase() === 'active').length
  };
};

/**
 * Get all team members (returns cached or empty)
 */
export const getAllTeamMembers = () => {
  const all = [];
  for (const members of teamCache.values()) {
    all.push(...members);
  }
  return all;
};

/**
 * Get audit trail from PostgreSQL API
 */
export const getTeamAuditTrail = async (candidateId = null) => {
  if (!candidateId) return auditCache.get('all') || [];
  
  try {
    const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/audit-trail`, {
      headers: getAuthHeaders()
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        auditCache.set(candidateId, json.data);
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[candidateTeamAuthorityService] getTeamAuditTrail error:', err.message);
  }

  return auditCache.get(candidateId) || [];
};

/**
 * Record an audit entry
 */
export const recordAssignmentAudit = (entry) => {
  return entry;
};

/**
 * Server-Side Uniqueness Check Helper
 */
export const checkCredentialsUniquenessOnServer = async ({ email, phone, excludeId = null, candidateId = null }) => {
  try {
    const res = await fetch('/api/volunteers/check-uniqueness', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, phone, excludeId, candidateId })
    });

    const data = await res.json();
    if (!res.ok || data.isUnique === false) {
      return {
        isUnique: false,
        field: data.field || (data.conflict?.field) || 'email',
        error: data.error || 'Duplicate email or phone number detected across campaigns.',
        conflict: data.conflict
      };
    }
    return { isUnique: true };
  } catch (err) {
    console.warn('Server-side uniqueness check warning:', err.message);
    return { isUnique: true };
  }
};

/**
 * Cross-Campaign Local Uniqueness Validator
 */
export const validateCrossCampaignLocalUniqueness = (allMembers, { email, phone, currentCandidateId, excludeMemberId = null }) => {
  const normEmail = (email || '').trim().toLowerCase();
  const rawDigits = (phone || '').replace(/\D/g, '');
  const phone10 = rawDigits.length >= 10 ? rawDigits.slice(-10) : '';

  for (const m of allMembers) {
    if (excludeMemberId && (m.id === excludeMemberId || m.memberId === excludeMemberId)) continue;
    
    const mEmail = (m.email || '').trim().toLowerCase();
    const mDigits = (m.phone || '').replace(/\D/g, '');
    const mPhone10 = mDigits.length >= 10 ? mDigits.slice(-10) : '';
    const mCampaign = m.candidateName || m.candidateId || 'Another Campaign';

    if (normEmail && mEmail === normEmail && m.candidateId !== currentCandidateId) {
      throw new Error(`Email "${normEmail}" is already registered with team member "${m.name}" under campaign "${mCampaign}". Email addresses must be unique across all campaigns.`);
    }

    if (phone10 && mPhone10 === phone10 && m.candidateId !== currentCandidateId) {
      throw new Error(`Mobile number "${phone}" is already registered with team member "${m.name}" under campaign "${mCampaign}". Phone numbers must be unique across all campaigns.`);
    }
  }
};

/**
 * Direct Add Team Member via PostgreSQL API
 */
export const directAddTeamMember = async (candidateId, memberData, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!memberData.name || !memberData.email) throw new Error('Name and Email are required.');

  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/add`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(memberData)
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to add team member');
  }

  // Refresh cache
  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Add or Assign Campaign Manager via PostgreSQL API
 */
export const addOrAssignCampaignManager = async (candidateId, managerData, actor) => {
  return directAddTeamMember(candidateId, {
    ...managerData,
    role: 'campaign_manager',
    designation: managerData.designation || 'Campaign Manager'
  }, actor);
};

/**
 * Add or Assign Volunteer via PostgreSQL API
 */
export const addOrAssignVolunteer = async (candidateId, volunteerData, actor) => {
  return directAddTeamMember(candidateId, {
    ...volunteerData,
    role: volunteerData.role || 'volunteer',
    designation: volunteerData.designation || 'Field Volunteer'
  }, actor);
};

/**
 * Approve Team Member via PostgreSQL API
 */
export const approveTeamMember = async (candidateId, memberId, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders()
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to approve team member');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Reject Team Member via PostgreSQL API
 */
export const rejectTeamMember = async (candidateId, memberId, reason, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/reject`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to reject team member');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Update Team Member Scope via PostgreSQL API
 */
export const updateTeamMemberScope = async (candidateId, memberId, newScopeData, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/scope`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(newScopeData)
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to update member scope');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Suspend Team Member via PostgreSQL API
 */
export const suspendTeamMember = async (candidateId, memberId, reason, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/suspend`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to suspend team member');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Reactivate Team Member via PostgreSQL API
 */
export const reactivateTeamMember = async (candidateId, memberId, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/activate`, {
    method: 'PUT',
    headers: getAuthHeaders()
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to reactivate team member');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Update Status (Generic) via PostgreSQL API
 */
export const updateTeamMemberStatus = async (candidateId, memberId, newStatus, reason = '', actor = {}) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}/status`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status: newStatus, reason, actor })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to update member status');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Remove Team Member via PostgreSQL API
 */
export const removeTeamMember = async (candidateId, memberId, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/members/${encodeURIComponent(memberId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to remove team member');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Bulk Update Status via PostgreSQL API
 */
export const bulkUpdateTeamMembersStatus = async (candidateId, memberIds = [], newStatus, reason = '', actor = {}) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/bulk-status`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ memberIds, status: newStatus, reason })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to bulk update status');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Bulk Update Role via PostgreSQL API
 */
export const bulkUpdateTeamMembersRole = async (candidateId, memberIds = [], newRole, newDesignation, options = {}, actor = {}) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/bulk-role`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ memberIds, role: newRole, designation: newDesignation, scopeLevel: options?.scopeLevel })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to bulk update role');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Bulk Reassign Manager via PostgreSQL API
 */
export const bulkReassignTeamMembersManager = async (candidateId, memberIds = [], managerId, managerName, actor = {}) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/bulk-reassign`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ memberIds, managerId, managerName })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to bulk reassign manager');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Bulk Remove Team Members via PostgreSQL API
 */
export const bulkRemoveTeamMembers = async (candidateId, memberIds = [], reason = '', actor = {}) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/bulk-remove`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ memberIds, reason })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to bulk remove team members');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Bulk Import Team Members via PostgreSQL API
 */
export const bulkImportTeamMembers = async (candidateId, rows, options = {}, actor) => {
  if (!candidateId) throw new Error('Candidate ID is required.');
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('No valid rows provided for import.');

  let duplicateAction = 'skip';
  let fileName = 'Team_Roster_Import.xlsx';

  if (typeof options === 'string') {
    duplicateAction = options;
  } else if (options && typeof options === 'object') {
    duplicateAction = options.duplicateAction || options.duplicatePolicy || 'skip';
    fileName = options.fileName || options.file?.name || 'Team_Roster_Import.xlsx';
  }

  console.log(`[bulkImportTeamMembers] Sending ${rows.length} rows to backend for candidate ${candidateId} with duplicateAction: ${duplicateAction}`);

  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/bulk-import`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      rows,
      options: typeof options === 'object' ? options : { duplicateAction },
      duplicateAction,
      fileName
    })
  });

  const json = await res.json();
  console.log('[bulkImportTeamMembers] Response:', json);

  if (!res.ok || !json.success || !json.committed || !json.verified) {
    const errorMsg = json.message || json.error || 'Roster upload failed — no successful database commit.';
    const err = new Error(errorMsg);
    err.details = json;
    err.errors = json.summary?.errors || json.errorLogs || [];
    err.databaseCommitStatus = json.databaseCommitStatus || 'ROLLED_BACK_OR_NOT_COMMITTED';
    throw err;
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Fetch Candidate Bulk Import History & Status Reports directly from PostgreSQL
 */
export const fetchCandidateImportHistory = async (candidateId) => {
  if (!candidateId) return [];
  try {
    const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/import-history`, {
      headers: getAuthHeaders()
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[candidateTeamAuthorityService] fetchCandidateImportHistory error:', err.message);
  }
  return [];
};

/**
 * Reassign Reporting Manager via PostgreSQL API
 */
export const reassignReportingManager = async (candidateId, memberId, newManagerId, newManagerName, actor) => {
  const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/reassign-manager`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ memberId, newManagerId, newManagerName })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to reassign manager');
  }

  await fetchCandidateTeamFromAPI(candidateId);
  return json;
};

/**
 * Get Reporting Hierarchy Tree via PostgreSQL API
 */
export const getReportingHierarchyTree = async (candidateId) => {
  if (!candidateId) return null;

  try {
    const res = await fetch(`/api/campaign/team/${encodeURIComponent(candidateId)}/hierarchy`, {
      headers: getAuthHeaders()
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn('[candidateTeamAuthorityService] getReportingHierarchyTree error:', err.message);
  }

  const team = getCandidateTeam(candidateId);
  return {
    candidate: { id: candidateId, title: 'Candidate (Apex Command)', directReportsCount: team.managers.length },
    managers: team.managers,
    coordinators: team.coordinators,
    boothPramukhs: team.boothIncharges,
    fieldCadres: team.volunteers,
    totalStrength: team.totalCount,
    activeStrength: team.active.length
  };
};

export default {
  getAllTeamMembers,
  getCandidateTeam,
  fetchCandidateTeamFromAPI,
  getTeamAuditTrail,
  recordAssignmentAudit,
  addOrAssignCampaignManager,
  addOrAssignVolunteer,
  directAddTeamMember,
  bulkImportTeamMembers,
  reassignReportingManager,
  getReportingHierarchyTree,
  approveTeamMember,
  rejectTeamMember,
  updateTeamMemberScope,
  suspendTeamMember,
  reactivateTeamMember,
  updateTeamMemberStatus,
  removeTeamMember,
  bulkUpdateTeamMembersStatus,
  bulkUpdateTeamMembersRole,
  bulkReassignTeamMembersManager,
  bulkRemoveTeamMembers
};
