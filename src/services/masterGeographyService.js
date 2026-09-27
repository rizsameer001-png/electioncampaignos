// src/services/masterGeographyService.js
/**
 * Frontend Service for Master Geography Data Manager
 * Authoritative PostgreSQL-backed CRUD, CSV Template, Export, and Dry-Run Import
 */

const BASE_URL = '/api/electoral/master-reconciliation';

function getAuthHeaders() {
  const token = localStorage.getItem('campaign_os_token') ||
                localStorage.getItem('auth_token') ||
                localStorage.getItem('token') ||
                localStorage.getItem('campaign_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

export const masterGeographyService = {
  // Authoritative Geography Mapping (PostgreSQL single source of truth)
  async getGeographyMapping() {
    const res = await fetch(`${BASE_URL}/mapping`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch geography mapping (HTTP ${res.status})`);
    }
    return res.json();
  },

  // Pre-commit Geography Hierarchy Validation
  async validateGeography(records) {
    const res = await fetch(`${BASE_URL}/validate-geography`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ records: Array.isArray(records) ? records : [records] })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to validate geography hierarchy (HTTP ${res.status})`);
    }
    return res.json();
  },

  // Pre-import & Database Audit
  async getAudit() {
    const res = await fetch(`${BASE_URL}/audit`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  // List States
  async getStates(params = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page !== undefined) qs.set('page', params.page);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.paginate !== undefined) qs.set('paginate', params.paginate);
    const res = await fetch(`${BASE_URL}/states?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  // Create State
  async createState(payload) {
    const res = await fetch(`${BASE_URL}/states`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to create state');
    return data;
  },

  // Update State
  async updateState(id, payload) {
    const res = await fetch(`${BASE_URL}/states/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update state');
    return data;
  },

  // Check Dependency Preflight
  async checkDependency(level, id) {
    const res = await fetch(`${BASE_URL}/check-dependency?level=${level}&id=${id}`, {
      headers: getAuthHeaders()
    });
    const data = await res.json();
    return data;
  },

  // Generic Single Delete
  async deleteRecord(level, id) {
    const res = await fetch(`${BASE_URL}/${level}/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err = new Error(data.error || `Failed to delete ${level} record`);
      err.blocked = data.blocked || false;
      err.voterCount = data.voterCount;
      err.hierarchy = data.hierarchy;
      err.entityName = data.entityName;
      throw err;
    }
    return data;
  },

  // Bulk Delete
  async bulkDelete(level, ids) {
    const res = await fetch(`${BASE_URL}/bulk-delete`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ level, ids })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err = new Error(data.error || `Bulk delete failed for ${level}`);
      err.blocked = data.blocked || false;
      err.blockedCount = data.blockedCount;
      err.totalVoters = data.totalVoters;
      err.blockedDetails = data.blockedDetails;
      throw err;
    }
    return data;
  },

  // Force Delete (Single, Selected, Filtered)
  async forceDelete({ level, mode, ids, filters, preflightOnly = false }) {
    const res = await fetch(`${BASE_URL}/force-delete`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ level, mode, ids, filters, preflightOnly })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || `Force delete failed for ${level}`);
    }
    return data;
  },
  async deleteState(id) { return this.deleteRecord('states', id); },
  async deleteDistrict(id) { return this.deleteRecord('districts', id); },
  async deletePc(id) { return this.deleteRecord('pcs', id); },
  async deleteAc(id) { return this.deleteRecord('acs', id); },

  // List Districts
  async getDistricts(params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.search) qs.set('search', params.search);
    if (params.page !== undefined) qs.set('page', params.page);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.paginate !== undefined) qs.set('paginate', params.paginate);
    const res = await fetch(`${BASE_URL}/districts?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  // Create District
  async createDistrict(payload) {
    const res = await fetch(`${BASE_URL}/districts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to create district');
    return data;
  },

  // Update District
  async updateDistrict(id, payload) {
    const res = await fetch(`${BASE_URL}/districts/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update district');
    return data;
  },

  // List PCs
  async getPcs(params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.search) qs.set('search', params.search);
    if (params.page !== undefined) qs.set('page', params.page);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.paginate !== undefined) qs.set('paginate', params.paginate);
    const res = await fetch(`${BASE_URL}/pcs?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  // Create PC
  async createPc(payload) {
    const res = await fetch(`${BASE_URL}/pcs`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to create PC');
    return data;
  },

  // Update PC
  async updatePc(id, payload) {
    const res = await fetch(`${BASE_URL}/pcs/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update PC');
    return data;
  },

  // List ACs
  async getAcs(params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    if (params.pcId) qs.set('pcId', params.pcId);
    if (params.search) qs.set('search', params.search);
    if (params.page !== undefined) qs.set('page', params.page);
    if (params.limit !== undefined) qs.set('limit', params.limit);
    if (params.paginate !== undefined) qs.set('paginate', params.paginate);
    const res = await fetch(`${BASE_URL}/acs?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  },

  // Create AC
  async createAc(payload) {
    const res = await fetch(`${BASE_URL}/acs`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to create AC');
    return data;
  },

  // Update AC
  async updateAc(id, payload) {
    const res = await fetch(`${BASE_URL}/acs/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update AC');
    return data;
  },

  // Fetch CSV Template text from backend
  async fetchCsvTemplate(level) {
    const res = await fetch(`${BASE_URL}/templates/${level}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch CSV template for ${level} (HTTP ${res.status})`);
    }
    return res.text();
  },

  // Download CSV Template directly as file in browser
  async downloadCsvTemplate(level) {
    const res = await fetch(`${BASE_URL}/templates/${level}?format=csv`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to download CSV template for ${level} (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `electoral_template_${level}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  },

  // Download XLSX Template directly as file in browser
  async downloadXlsxTemplate(level) {
    const res = await fetch(`${BASE_URL}/templates/${level}?format=xlsx`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to download XLSX template for ${level} (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `electoral_template_${level}.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  },

  // Download Export CSV
  getExportDownloadUrl(level, params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    if (params.pcId) qs.set('pcId', params.pcId);
    if (params.search) qs.set('search', params.search);
    return `${BASE_URL}/export/${level}?${qs.toString()}`;
  },

  // Download Export CSV directly as file in browser
  async downloadExportCsv(level, params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    if (params.pcId) qs.set('pcId', params.pcId);
    if (params.search) qs.set('search', params.search);
    qs.set('format', 'csv');
    const res = await fetch(`${BASE_URL}/export/${level}?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to export CSV for ${level} (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `electoral_export_${level}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  },

  // Download Export XLSX directly as file in browser
  async downloadExportXlsx(level, params = {}) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    if (params.pcId) qs.set('pcId', params.pcId);
    if (params.search) qs.set('search', params.search);
    qs.set('format', 'xlsx');
    const res = await fetch(`${BASE_URL}/export/${level}?${qs.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to export XLSX for ${level} (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `electoral_export_${level}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  },

  // Download CSV Template URL
  getTemplateDownloadUrl(level) {
    return `${BASE_URL}/templates/${level}`;
  },

  // Import CSV / XLSX (Dry Run or Commit)
  async importMasterGeography({ level, csvText, records, xlsxData, dryRun = true, confirm = false }) {
    const res = await fetch(`${BASE_URL}/import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        level,
        csvText,
        records,
        xlsxData,
        dryRun,
        confirm
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || data.message || `Import failed with status ${res.status}`);
    }
    return data;
  }
};

export default masterGeographyService;
