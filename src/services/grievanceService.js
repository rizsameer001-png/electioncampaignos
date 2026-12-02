/**
 * Citizen Ward Grievances Management Service
 * Handles citizen grievance submissions, ticket generation, PostgreSQL synchronization,
 * Super Admin resolution workflow, and conditional Candidate access control.
 */

const STORAGE_KEY_GRIEVANCES = 'campaign_os_ward_grievances';
const STORAGE_KEY_ACCESS_SETTINGS = 'campaign_os_grievance_access_settings';

export const INITIAL_WARD_GRIEVANCES = [];

export const DEFAULT_GRIEVANCE_ACCESS_SETTINGS = {
  allowCandidateGrievanceAccess: true, // Super Admin permission toggle allowing candidate view/action
  autoAssignByConstituency: true,
  notifyCandidateOnGrievance: true,
  allowCandidateStatusUpdate: true,
  defaultSlaHours: 48,
  superadminEscalationHours: 24
};

// Generate randomized professional ticket number
export const generateTicketNumber = () => {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `GRV-${year}-${randomNum}`;
};

/**
 * Get all grievances with optional filters
 */
export const getGrievances = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.candidateId) params.append('candidateId', filters.candidateId);
    if (filters.constituency) params.append('constituency', filters.constituency);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.category && filters.category !== 'all') params.append('category', filters.category);

    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/grievances${queryStr}`).catch(() => null);

    if (res && res.ok) {
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
        localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(json.data));
        return applyClientSideFilters(json.data, filters);
      }
    }
  } catch (err) {
    console.warn('[GrievanceService] Backend sync fetch failed, falling back to cache:', err.message);
  }

  // Fallback to localStorage / seed data
  const cached = localStorage.getItem(STORAGE_KEY_GRIEVANCES);
  let allGrievances = INITIAL_WARD_GRIEVANCES;
  if (cached) {
    try {
      allGrievances = JSON.parse(cached);
    } catch (e) {
      console.error('[GrievanceService] LocalStorage parse error:', e);
    }
  } else {
    localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(INITIAL_WARD_GRIEVANCES));
  }

  return applyClientSideFilters(allGrievances, filters);
};

const applyClientSideFilters = (items, filters) => {
  return items.filter((item) => {
    if (filters.candidateId && item.candidateId && item.candidateId !== filters.candidateId) {
      return false;
    }
    if (filters.status && filters.status !== 'all' && item.status?.toLowerCase() !== filters.status.toLowerCase()) {
      return false;
    }
    if (filters.category && filters.category !== 'all' && item.category?.toLowerCase() !== filters.category.toLowerCase()) {
      return false;
    }
    if (filters.severity && filters.severity !== 'all' && item.severity?.toLowerCase() !== filters.severity.toLowerCase()) {
      return false;
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const match =
        item.ticketNo?.toLowerCase().includes(q) ||
        item.citizenName?.toLowerCase().includes(q) ||
        item.ward?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.landmark?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
};

/**
 * Submit new Citizen Grievance from Public Portal or Admin
 */
export const submitWardGrievance = async (formData) => {
  const ticketNo = formData.ticketNo || generateTicketNumber();
  const id = formData.id || `grv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const newGrievance = {
    id,
    ticketNo,
    citizenName: formData.isAnonymous ? 'Anonymous Citizen' : (formData.citizenName?.trim() || 'Ward Resident'),
    citizenPhone: formData.citizenPhone?.trim() || '',
    citizenEmail: formData.citizenEmail?.trim() || '',
    isAnonymous: !!formData.isAnonymous,
    category: formData.category || 'Roads & Lighting',
    constituency: formData.constituency || '',
    ward: formData.ward?.trim() || 'General Ward',
    boothNo: formData.boothNo?.trim() || '',
    landmark: formData.landmark?.trim() || '',
    title: formData.title?.trim() || `${formData.category} issue reported at ${formData.ward}`,
    description: formData.description?.trim() || 'No detailed description provided.',
    severity: formData.severity || 'Medium',
    status: 'New',
    candidateId: formData.candidateId || '',
    candidateName: formData.candidateName || '',
    assignedManager: 'Unassigned',
    remediationPlan: '',
    resolutionNotes: '',
    resolvedAt: null,
    resolvedBy: '',
    source: formData.source || 'Citizen Services Portal',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Try POST to backend API
  try {
    const res = await fetch('/api/grievances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newGrievance)
    }).catch(() => null);

    if (res && res.ok) {
      const data = await res.json();
      if (data && data.success && data.data) {
        syncGrievanceToLocalCache(data.data);
        return { success: true, ticketNo: data.data.ticketNo || ticketNo, data: data.data };
      }
    }
  } catch (err) {
    console.warn('[GrievanceService] Server POST failed, caching locally:', err.message);
  }

  // Fallback to local storage
  syncGrievanceToLocalCache(newGrievance);
  return { success: true, ticketNo, data: newGrievance };
};

const syncGrievanceToLocalCache = (item) => {
  const cached = localStorage.getItem(STORAGE_KEY_GRIEVANCES);
  let all = INITIAL_WARD_GRIEVANCES;
  if (cached) {
    try {
      all = JSON.parse(cached);
    } catch (e) {
      all = INITIAL_WARD_GRIEVANCES;
    }
  }
  const existingIndex = all.findIndex((g) => g.id === item.id || g.ticketNo === item.ticketNo);
  if (existingIndex >= 0) {
    all[existingIndex] = { ...all[existingIndex], ...item, updatedAt: new Date().toISOString() };
  } else {
    all = [item, ...all];
  }
  localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(all));
  window.dispatchEvent(new CustomEvent('campaign_os_grievances_updated', { detail: item }));
};

/**
 * Update Grievance details / status / resolution
 */
export const updateGrievance = async (id, updateFields) => {
  const payload = {
    ...updateFields,
    updatedAt: new Date().toISOString()
  };

  if (updateFields.status === 'Resolved' && !updateFields.resolvedAt) {
    payload.resolvedAt = new Date().toISOString();
  }

  try {
    const res = await fetch(`/api/grievances/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => null);

    if (res && res.ok) {
      const data = await res.json();
      if (data && data.success && data.data) {
        syncGrievanceToLocalCache(data.data);
        return { success: true, data: data.data };
      }
    }
  } catch (err) {
    console.warn('[GrievanceService] Server PUT failed, updating locally:', err.message);
  }

  // Local storage update
  const cached = localStorage.getItem(STORAGE_KEY_GRIEVANCES);
  let all = INITIAL_WARD_GRIEVANCES;
  if (cached) {
    try {
      all = JSON.parse(cached);
    } catch (e) {}
  }
  const index = all.findIndex((g) => g.id === id);
  if (index >= 0) {
    all[index] = { ...all[index], ...payload };
    localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent('campaign_os_grievances_updated', { detail: all[index] }));
    return { success: true, data: all[index] };
  }
  return { success: false, error: 'Grievance not found' };
};

/**
 * Delete Grievance
 */
export const deleteGrievance = async (id) => {
  try {
    await fetch(`/api/grievances/${id}`, { method: 'DELETE' }).catch(() => {});
  } catch (e) {}

  const cached = localStorage.getItem(STORAGE_KEY_GRIEVANCES);
  if (cached) {
    try {
      const all = JSON.parse(cached);
      const filtered = all.filter((g) => g.id !== id);
      localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(filtered));
      window.dispatchEvent(new CustomEvent('campaign_os_grievances_updated', { detail: { id, deleted: true } }));
    } catch (e) {}
  }
  return { success: true };
};

/**
 * Access Control Settings (Super Admin vs Candidate Portal)
 */
export const getGrievanceAccessSettings = () => {
  const cached = localStorage.getItem(STORAGE_KEY_ACCESS_SETTINGS);
  if (cached) {
    try {
      return { ...DEFAULT_GRIEVANCE_ACCESS_SETTINGS, ...JSON.parse(cached) };
    } catch (e) {}
  }
  return DEFAULT_GRIEVANCE_ACCESS_SETTINGS;
};

export const updateGrievanceAccessSettings = async (newSettings) => {
  const merged = { ...getGrievanceAccessSettings(), ...newSettings };
  localStorage.setItem(STORAGE_KEY_ACCESS_SETTINGS, JSON.stringify(merged));

  try {
    await fetch('/api/settings/grievance-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    }).catch(() => {});
  } catch (e) {}

  window.dispatchEvent(new CustomEvent('campaign_os_grievance_settings_updated', { detail: merged }));
  return merged;
};

/**
 * CSV Export Helper
 */
export const exportGrievancesToCSV = (grievances) => {
  const headers = [
    'Ticket No',
    'Date Logged',
    'Citizen Name',
    'Phone',
    'Email',
    'Category',
    'Constituency',
    'Ward',
    'Booth No',
    'Landmark',
    'Title',
    'Description',
    'Severity',
    'Status',
    'Assigned Candidate',
    'Assigned Manager',
    'Remediation Plan',
    'Resolution Notes',
    'Resolved At',
    'Resolved By'
  ];

  const escapeCSV = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = grievances.map((g) => [
    escapeCSV(g.ticketNo),
    escapeCSV(new Date(g.createdAt).toLocaleString()),
    escapeCSV(g.citizenName),
    escapeCSV(g.citizenPhone),
    escapeCSV(g.citizenEmail),
    escapeCSV(g.category),
    escapeCSV(g.constituency),
    escapeCSV(g.ward),
    escapeCSV(g.boothNo),
    escapeCSV(g.landmark),
    escapeCSV(g.title),
    escapeCSV(g.description),
    escapeCSV(g.severity),
    escapeCSV(g.status),
    escapeCSV(g.candidateName),
    escapeCSV(g.assignedManager),
    escapeCSV(g.remediationPlan),
    escapeCSV(g.resolutionNotes),
    escapeCSV(g.resolvedAt ? new Date(g.resolvedAt).toLocaleString() : 'Pending'),
    escapeCSV(g.resolvedBy || 'N/A')
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `ward_grievances_export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
