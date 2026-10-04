// src/services/manualService.js
/**
 * User Manual & Help System Client Service
 * Interacts with PostgreSQL-backed /api/manual endpoints
 */

const getAuthHeaders = () => {
  const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const manualService = {
  /**
   * Fetch manual sections with optional role, category, search, and drafts filter
   */
  async getSections({ role = '', search = '', category = '', includeDrafts = false } = {}) {
    const params = new URLSearchParams();
    if (role && role !== 'all') params.append('role', role);
    if (search && search.trim()) params.append('search', search.trim());
    if (category && category !== 'all') params.append('category', category);
    if (includeDrafts) params.append('include_drafts', 'true');

    const url = `/api/manual/sections?${params.toString()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to fetch manual sections (${response.status})`);
    }

    return await response.json();
  },

  /**
   * Get single section by ID or slug
   */
  async getSectionById(id) {
    const response = await fetch(`/api/manual/sections/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to fetch manual section (${response.status})`);
    }

    return await response.json();
  },

  /**
   * Create new manual section (Super Admin / Admin)
   */
  async createSection(sectionData) {
    const response = await fetch('/api/manual/sections', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(sectionData)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to create manual section');
    }

    return await response.json();
  },

  /**
   * Update existing manual section
   */
  async updateSection(id, sectionData) {
    const response = await fetch(`/api/manual/sections/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(sectionData)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to update manual section');
    }

    return await response.json();
  },

  /**
   * Delete manual section
   */
  async deleteSection(id) {
    const response = await fetch(`/api/manual/sections/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to delete manual section');
    }

    return await response.json();
  },

  /**
   * Batch reorder sections
   */
  async reorderSections(items) {
    const response = await fetch('/api/manual/reorder', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to reorder manual sections');
    }

    return await response.json();
  },

  /**
   * Toggle published state
   */
  async togglePublish(id) {
    const response = await fetch(`/api/manual/toggle-publish/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to toggle publication state');
    }

    return await response.json();
  },

  /**
   * Reset default canonical sections
   */
  async resetDefaults() {
    const response = await fetch('/api/manual/reset-defaults', {
      method: 'POST',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to reset manual sections');
    }

    return await response.json();
  },

  /**
   * Download single manual section as PDF
   */
  async downloadSectionPdf(id, title = 'User_Manual') {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`/api/manual/sections/${encodeURIComponent(id)}/pdf`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to generate PDF document');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeTitle = (title || 'User_Manual').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `${safeTitle}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Download all accessible manual sections as PDF
   */
  async downloadAllSectionsPdf(role = '') {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const params = new URLSearchParams();
    if (role && role !== 'all') params.append('role', role);

    const response = await fetch(`/api/manual/sections/export/pdf?${params.toString()}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to generate combined PDF manual directory');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI_Election_Campaign_OS_User_Manuals_Complete.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
};

export default manualService;
