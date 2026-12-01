// src/services/electoralHubService.js
/**
 * Frontend Client Service for Universal Electoral Data Hub, Roll Versions & Party Lifecycle Management
 */

async function fetchJson(url, options = {}) {
  let token = null;
  let userRole = null;
  let userId = null;
  let userEmail = null;

  try {
    token =
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('campaign_token') ||
      localStorage.getItem('campaign_os_jwt_token');

    const userStr =
      localStorage.getItem('campaign_os_current_user') ||
      localStorage.getItem('user') ||
      localStorage.getItem('currentUser');

    if (userStr) {
      const u = JSON.parse(userStr);
      userRole = u.role;
      userId = u.id || u.user_code || u.userId;
      userEmail = u.email;
    }
  } catch (_) {}

  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(userRole ? { 'x-user-role': userRole } : {}),
    ...(userId ? { 'x-user-id': String(userId) } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers: defaultHeaders
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || `HTTP error ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

export const electoralHubService = {
  // 0. Election Types from Universal Electoral Geography Hub
  async getElectionTypes() {
    return await fetchJson('/api/electoral/election-types');
  },

  // Diagnostic Utility: Verify PostgreSQL Hub Election Types
  async diagnoseElectionTypes() {
    console.group('🔍 [DIAGNOSTIC] Electoral Hub Service - Election Types Check');
    console.log('Fetching election types from PostgreSQL table `electoral_election_types` via /api/electoral/election-types...');
    try {
      const startTime = performance.now();
      const res = await this.getElectionTypes();
      const duration = (performance.now() - startTime).toFixed(2);
      
      console.log(`⏱️ Response received in ${duration}ms:`, res);
      
      if (res && res.success && Array.isArray(res.data)) {
        console.log(`✅ SUCCESS: Retrieved ${res.data.length} Election Type records from Universal Electoral Geography Hub:`);
        console.table(res.data);
        console.groupEnd();
        return { success: true, count: res.data.length, data: res.data, duration: `${duration}ms` };
      } else {
        console.warn('⚠️ UNEXPECTED RESPONSE FORMAT OR EMPTY DATA:', res);
        console.groupEnd();
        return { success: false, response: res, duration: `${duration}ms` };
      }
    } catch (err) {
      console.error('❌ ERROR: Failed to fetch Election Types from Universal Electoral Geography Hub:', err.message || err);
      console.groupEnd();
      return { success: false, error: err.message || err };
    }
  },

  // 1. National Overview & Country Metadata
  async getNationalSummary() {
    return await fetchJson('/api/electoral/national-summary');
  },

  // 1b. Electoral Data Health Dashboard (State -> District -> PC -> AC -> Ward -> Booth)
  async getDataHealthDashboard() {
    return await fetchJson('/api/electoral/data-health');
  },

  // 2. Roll Versions & Delimitation Metadata
  async getRollVersions() {
    return await fetchJson('/api/electoral/roll-versions');
  },

  // 3. Hierarchical Explorer (India -> State -> District -> PC -> AC -> Ward -> Booth -> Voter)
  async getHierarchy(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.pcId) query.append('pcId', params.pcId);
    if (params.acId) query.append('acId', params.acId);
    if (params.wardId) query.append('wardId', params.wardId);
    if (params.boothId) query.append('boothId', params.boothId);

    return await fetchJson(`/api/electoral/hierarchy?${query.toString()}`);
  },

  // 4. States & UTs
  async getStates(params = {}) {
    const query = new URLSearchParams();
    if (typeof params === 'string') query.append('q', params);
    else {
      if (params.query || params.q) query.append('q', params.query || params.q);
    }
    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/states?${qStr}` : '/api/electoral/states');
  },

  // 5. Districts
  async getDistricts(params = {}) {
    const query = new URLSearchParams();
    if (typeof params === 'number') {
      query.append('stateId', String(params));
    } else if (typeof params === 'string') {
      if (/^\d+$/.test(params)) query.append('stateId', params);
      else query.append('state', params);
    } else if (params && typeof params === 'object') {
      if (params.stateId) query.append('stateId', params.stateId);
      if (params.state) query.append('state', params.state);
      if (params.query || params.q) query.append('q', params.query || params.q);
    }
    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/districts?${qStr}` : '/api/electoral/districts');
  },

  // 6. Parliamentary Constituencies (PCs)
  async getPCs(params = {}) {
    const query = new URLSearchParams();
    if (typeof params === 'number') {
      query.append('stateId', String(params));
    } else if (typeof params === 'string') {
      if (/^\d+$/.test(params)) query.append('stateId', params);
      else query.append('state', params);
    } else if (params && typeof params === 'object') {
      if (params.stateId) query.append('stateId', params.stateId);
      if (params.state) query.append('state', params.state);
      if (params.districtId) query.append('districtId', params.districtId);
      if (params.district) query.append('district', params.district);
      if (params.query || params.q) query.append('q', params.query || params.q);
    }
    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/pcs?${qStr}` : '/api/electoral/pcs');
  },

  // 7. Assembly Constituencies (ACs)
  async getACs(params = {}) {
    const query = new URLSearchParams();
    if (typeof params === 'object' && params) {
      if (params.stateId) query.append('stateId', params.stateId);
      if (params.state) query.append('state', params.state);
      if (params.districtId) query.append('districtId', params.districtId);
      if (params.district) query.append('district', params.district);
      if (params.pcId) query.append('pcId', params.pcId);
      if (params.pcIds) {
        query.append('pcIds', Array.isArray(params.pcIds) ? params.pcIds.join(',') : params.pcIds);
      }
      if (params.pc) query.append('pc', params.pc);
      if (params.query || params.q) query.append('q', params.query || params.q);
    }

    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/acs?${qStr}` : '/api/electoral/acs');
  },

  // Aliases for casing compatibility
  async getPcs(params = {}) {
    return this.getPCs(params);
  },
  async getAcs(params = {}) {
    return this.getACs(params);
  },

  // Create Parliamentary Constituency (PC) in Universal Electoral Data Hub
  async createPc(pcData) {
    return await fetchJson('/api/electoral/pcs', {
      method: 'POST',
      body: JSON.stringify(pcData)
    });
  },

  // Create Assembly Constituency (AC) in Universal Electoral Data Hub
  async createAc(acData) {
    return await fetchJson('/api/electoral/acs', {
      method: 'POST',
      body: JSON.stringify(acData)
    });
  },

  // 8. Wards
  async getWards(params = {}) {
    const query = new URLSearchParams();
    if (typeof params === 'object' && params) {
      if (params.acId) query.append('acId', params.acId);
      if (params.ac) query.append('ac', params.ac);
      if (params.districtId) query.append('districtId', params.districtId);
      if (params.district) query.append('district', params.district);
      if (params.municipalBodyId) query.append('municipalBodyId', params.municipalBodyId);
      if (params.query || params.q) query.append('q', params.query || params.q);
    }

    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/wards?${qStr}` : '/api/electoral/wards');
  },

  // 8b. Municipal Bodies
  async getMunicipalBodies(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.bodyType) query.append('bodyType', params.bodyType);
    if (params.query || params.q) query.append('q', params.query || params.q);

    return await fetchJson(`/api/electoral/municipal-bodies?${query.toString()}`);
  },

  // 8c. Blocks
  async getBlocks(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.districtId) query.append('districtId', params.districtId);

    return await fetchJson(`/api/electoral/blocks?${query.toString()}`);
  },

  // 8d. Local Bodies (Panchayats, Zilla Parishad, Local Wards)
  async getLocalBodies(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.blockId) query.append('blockId', params.blockId);
    if (params.bodyType) query.append('bodyType', params.bodyType);
    if (params.zillaParishadId) query.append('zillaParishadId', params.zillaParishadId);
    if (params.gramPanchayatId) query.append('gramPanchayatId', params.gramPanchayatId);

    return await fetchJson(`/api/electoral/local-bodies?${query.toString()}`);
  },

  // 9. Polling Booths
  async getBooths(params = {}) {
    const query = new URLSearchParams();
    if (params.acId) query.append('acId', params.acId);
    if (params.wardId) query.append('wardId', params.wardId);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.sensitiveOnly) query.append('sensitiveOnly', 'true');
    if (params.query || params.q) query.append('q', params.query || params.q);

    const qStr = query.toString();
    return await fetchJson(qStr ? `/api/electoral/booths?${qStr}` : '/api/electoral/booths');
  },

  // 10. Create Polling Booth
  async createBooth(boothData) {
    return await fetchJson('/api/electoral/booths', {
      method: 'POST',
      body: JSON.stringify(boothData)
    });
  },

  // 10a. Create Ward
  async createWard(wardData) {
    return await fetchJson('/api/electoral/wards', {
      method: 'POST',
      body: JSON.stringify(wardData)
    });
  },

  // 10a2. Create AC
  async createAC(acData) {
    return await fetchJson('/api/electoral/acs', {
      method: 'POST',
      body: JSON.stringify(acData)
    });
  },

  // 10a3. Create PC
  async createPC(pcData) {
    return await fetchJson('/api/electoral/pcs', {
      method: 'POST',
      body: JSON.stringify(pcData)
    });
  },

  // 10a4. Create District
  async createDistrict(districtData) {
    return await fetchJson('/api/electoral/districts', {
      method: 'POST',
      body: JSON.stringify(districtData)
    });
  },

  // 10b. Update Polling Booth
  async updateBooth(id, boothData) {
    return await fetchJson(`/api/electoral/booths/${id}`, {
      method: 'PUT',
      body: JSON.stringify(boothData)
    });
  },

  // 10c. Delete Polling Booth
  async deleteBooth(id) {
    return await fetchJson(`/api/electoral/booths/${id}`, {
      method: 'DELETE'
    });
  },

  // 11. Voter Roll Records with Full Geographic Filtering
  async getVoters(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.state) query.append('state', params.state);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.district) query.append('district', params.district);
    if (params.pcId) query.append('pcId', params.pcId);
    if (params.pc) query.append('pc', params.pc);
    if (params.acId) query.append('acId', params.acId);
    if (params.ac) query.append('ac', params.ac);
    if (params.wardId) query.append('wardId', params.wardId);
    if (params.ward) query.append('ward', params.ward);
    if (params.boothId) query.append('boothId', params.boothId);
    if (params.boothNumber) query.append('boothNumber', params.boothNumber);
    if (params.booth) query.append('booth', params.booth);
    if (params.epic) query.append('epic', params.epic);
    if (params.query || params.search || params.q) query.append('query', params.query || params.search || params.q);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);

    return await fetchJson(`/api/electoral/voters?${query.toString()}`);
  },

  // 11b. Create Single Voter
  async createVoter(voterData) {
    return await fetchJson('/api/electoral/voters', {
      method: 'POST',
      body: JSON.stringify(voterData)
    });
  },

  // 11c. Update Single Voter
  async updateVoter(id, voterData) {
    return await fetchJson(`/api/electoral/voters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(voterData)
    });
  },

  // 11d. Delete Single Voter
  async deleteVoter(id) {
    return await fetchJson(`/api/electoral/voters/${id}`, {
      method: 'DELETE'
    });
  },

  // 11e. Bulk Delete Voters from PostgreSQL
  async bulkDeleteVoters(voterIds) {
    return await fetchJson('/api/electoral/voters/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ voterIds })
    });
  },

  // 11f. Bulk Update Voters Status / Geography in PostgreSQL
  async bulkUpdateVoters(voterIds, updates) {
    return await fetchJson('/api/electoral/voters/bulk-update', {
      method: 'POST',
      body: JSON.stringify({ voterIds, updates })
    });
  },

  // 11g. Bulk Import Voters Array
  async bulkImportVoters(voters) {
    return await fetchJson('/api/electoral/voters/bulk', {
      method: 'POST',
      body: JSON.stringify({ voters })
    });
  },

  // 12. Verify Voter EPIC Checksum
  async verifyVoterEpic(epic) {
    return await fetchJson(`/api/electoral/voters/verify/${encodeURIComponent(epic)}`);
  },

  // 13. Political Parties
  async getParties(type) {
    const url = type ? `/api/parties?type=${encodeURIComponent(type)}` : '/api/parties';
    return await fetchJson(url);
  },

  async getElectionSymbols() {
    return await fetchJson('/api/election-symbols');
  },

  async getPartySymbolMappings() {
    return await fetchJson('/api/party-symbol-mappings');
  },

  async createParty(partyData) {
    return await fetchJson('/api/parties', {
      method: 'POST',
      body: JSON.stringify(partyData)
    });
  },

  async updateParty(id, partyData) {
    return await fetchJson(`/api/parties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(partyData)
    });
  },

  // 14. Elections Master & Polling Phases (PostgreSQL Database-Backed)
  async getElections(params = {}) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.electionYear) query.append('electionYear', params.electionYear);
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.electionTypeId) query.append('electionTypeId', params.electionTypeId);
    const qs = query.toString();
    return await fetchJson(`/api/elections${qs ? '?' + qs : ''}`);
  },

  async getElectionById(id) {
    return await fetchJson(`/api/elections/${encodeURIComponent(id)}`);
  },

  async createElection(electionData) {
    return await fetchJson('/api/elections', {
      method: 'POST',
      body: JSON.stringify(electionData)
    });
  },

  async updateElection(id, electionData) {
    return await fetchJson(`/api/elections/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(electionData)
    });
  },

  async deleteElection(id) {
    return await fetchJson(`/api/elections/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async getMyActiveElection(params = {}) {
    const query = new URLSearchParams();
    if (params.assignmentId) query.append('assignmentId', String(params.assignmentId));
    if (params.campaignId) query.append('campaignId', String(params.campaignId));
    if (params.candidateId) query.append('candidateId', String(params.candidateId));
    if (params.electionId) query.append('electionId', String(params.electionId));
    if (params.stateId) query.append('stateId', String(params.stateId));
    const qs = query.toString();
    return await fetchJson(`/api/elections/my-active${qs ? '?' + qs : ''}`);
  },

  // Polling Phases Schedule
  async getPollingPhases(params = {}) {
    const query = new URLSearchParams();
    if (params.electionId) query.append('electionId', params.electionId);
    if (params.stateId) query.append('stateId', params.stateId);
    const qs = query.toString();
    return await fetchJson(`/api/electoral/phases${qs ? '?' + qs : ''}`);
  },

  async getPollingPhaseById(id) {
    return await fetchJson(`/api/electoral/phases/${encodeURIComponent(id)}`);
  },

  async createPollingPhase(phaseData) {
    return await fetchJson('/api/electoral/phases', {
      method: 'POST',
      body: JSON.stringify(phaseData)
    });
  },

  async updatePollingPhase(id, phaseData) {
    return await fetchJson(`/api/electoral/phases/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(phaseData)
    });
  },

  async updatePollingPhaseDates(id, datesData) {
    return await fetchJson(`/api/electoral/phases/${encodeURIComponent(id)}/dates`, {
      method: 'PATCH',
      body: JSON.stringify(datesData)
    });
  },

  async deletePollingPhase(id) {
    return await fetchJson(`/api/electoral/phases/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // 14b. Comprehensive Electoral Schedule & Canonical Consistency Audit
  async auditSchedule() {
    return await fetchJson('/api/electoral/schedule/audit');
  },

  // 15. Candidate Nominations & Election Lifecycle
  async getNominations(params = {}) {
    const query = new URLSearchParams();
    if (params.partyId) query.append('partyId', params.partyId);
    if (params.party) query.append('party', params.party);
    if (params.stage) query.append('stage', params.stage);
    if (params.status) query.append('status', params.status);
    if (params.scrutinyStatus) query.append('scrutinyStatus', params.scrutinyStatus);
    if (params.electionType) query.append('electionType', params.electionType);
    if (params.acId) query.append('acId', params.acId);
    if (params.pcId) query.append('pcId', params.pcId);
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.search) query.append('search', params.search);
    if (params.q) query.append('q', params.q);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.sortBy) query.append('sortBy', params.sortBy);
    if (params.sortOrder) query.append('sortOrder', params.sortOrder);

    return await fetchJson(`/api/nominations?${query.toString()}`);
  },

  async createNomination(nominationData) {
    return await fetchJson('/api/nominations', {
      method: 'POST',
      body: JSON.stringify(nominationData)
    });
  },

  async updateNominationStage(id, stageData) {
    return await fetchJson(`/api/nominations/${id}/stage`, {
      method: 'PATCH',
      body: JSON.stringify(stageData)
    });
  },

  async updateCandidate(id, candidateData) {
    return await fetchJson(`/api/nominations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(candidateData)
    });
  },

  // 16. Import Batches & Staging Engine
  async getImportBatches() {
    return await fetchJson('/api/electoral/imports');
  },

  async stageImportBatch(batchData) {
    return await fetchJson('/api/electoral/imports/stage', {
      method: 'POST',
      body: JSON.stringify(batchData)
    });
  },

  async commitImportBatch(id) {
    return await fetchJson(`/api/electoral/imports/${id}/commit`, {
      method: 'POST'
    });
  },

  // 17. Universal Bulk Ingestion directly to Database Tables
  async bulkImportEntities(entity, records) {
    return await fetchJson('/api/electoral/imports/bulk', {
      method: 'POST',
      body: JSON.stringify({ entity, records })
    });
  },

  // 18. Live Metrics Dashboard for PCs, ACs, Booths, and Parties (100% Database Table Backed)
  async getLiveMetricsDashboard() {
    return await fetchJson('/api/electoral/dashboard/live-metrics');
  },

  // 19. Constituency-Wise Dataset Direct Export
  async exportConstituencyDataset(params = {}) {
    const query = new URLSearchParams();
    if (params.acName) query.append('acName', params.acName);
    if (params.pcName) query.append('pcName', params.pcName);
    if (params.boothNumber) query.append('boothNumber', params.boothNumber);
    if (params.format) query.append('format', params.format);

    return await fetchJson(`/api/electoral/constituency/export?${query.toString()}`);
  },

  // 20. Dedicated Database Commitment & Data Verification Engine (Voters, Volunteers, Managers, Candidates, Assembly)
  async getCommittedDataVerification(params = {}) {
    const query = new URLSearchParams();
    if (params.entity) query.append('entity', params.entity);
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.filter) query.append('filter', params.filter);

    return await fetchJson(`/api/electoral/verification/committed-data?${query.toString()}`);
  },

  // 21. Real-time PostgreSQL Database Health & Row Commit Ping
  async getDatabaseCommitmentHealth() {
    return await fetchJson('/api/electoral/verification/db-health');
  },

  // 21b. Authoritative Template & Export URLs
  getTemplateDownloadUrl(level, format = "csv") {
    return `/api/electoral/master-reconciliation/templates/${encodeURIComponent(level)}?format=${encodeURIComponent(format)}`;
  },
  getExportDownloadUrl(level, format = "csv", filters = {}) {
    const query = new URLSearchParams();
    query.append("format", format);
    if (filters.stateId) query.append("stateId", filters.stateId);
    if (filters.districtId) query.append("districtId", filters.districtId);
    if (filters.pcId) query.append("pcId", filters.pcId);
    if (filters.acId) query.append("acId", filters.acId);
    if (filters.wardId) query.append("wardId", filters.wardId);
    if (filters.boothNumber) query.append("boothNumber", filters.boothNumber);
    if (filters.assemblyName) query.append("assemblyName", filters.assemblyName);
    if (filters.wardName) query.append("wardName", filters.wardName);
    if (filters.stateName) query.append("stateName", filters.stateName);
    if (filters.search) query.append("search", filters.search);
    return `/api/electoral/master-reconciliation/export/${encodeURIComponent(level)}?${query.toString()}`;
  },
  // 22. Real-time Data Ingestion Status Dashboard (Counts, Commit Logs & Failed Summaries)
  async getIngestionStatus(params = {}) {
    const query = new URLSearchParams();
    if (params.entity) query.append('entity', params.entity);
    return await fetchJson(`/api/electoral/ingestion/status?${query.toString()}`);
  },

  // 23. Authoritative Electoral Districts Heatmap Engine (PostgreSQL Aggregates & Geo-Scoping)
  async getDistrictsHeatmap() {
    return await fetchJson('/api/electoral/districts-heatmap');
  },

  // 24. Shared Cross-Dashboard Authoritative Electoral Analytics Summary
  async getElectoralAnalyticsSummary() {
    return await fetchJson('/api/electoral/analytics/summary');
  },

  // 25. Scoped Polling Booth GPS Coordinates for GIS Point Plotting
  async getBoothCoordinates(params = {}) {
    const query = new URLSearchParams();
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.limit) query.append('limit', params.limit);
    const qs = query.toString();
    return await fetchJson(`/api/electoral/booth-coordinates${qs ? `?${qs}` : ''}`);
  }
};

export const diagnoseElectionTypes = () => electoralHubService.diagnoseElectionTypes();

if (typeof window !== 'undefined') {
  window.diagnoseElectionTypes = diagnoseElectionTypes;
  window.electoralHubService = electoralHubService;
}

export default electoralHubService;
