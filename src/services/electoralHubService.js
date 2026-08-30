// src/services/electoralHubService.js
/**
 * Frontend Client Service for Universal Electoral Data Hub, Roll Versions & Party Lifecycle Management
 */

async function fetchJson(url, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json',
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
  // 1. National Overview & Country Metadata
  async getNationalSummary() {
    return await fetchJson('/api/electoral/national-summary');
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
  async getStates() {
    return await fetchJson('/api/electoral/states');
  },

  // 5. Districts
  async getDistricts(stateId) {
    const url = stateId ? `/api/electoral/districts?stateId=${stateId}` : '/api/electoral/districts';
    return await fetchJson(url);
  },

  // 6. Parliamentary Constituencies (PCs)
  async getPCs(stateId) {
    const url = stateId ? `/api/electoral/pcs?stateId=${stateId}` : '/api/electoral/pcs';
    return await fetchJson(url);
  },

  // 7. Assembly Constituencies (ACs)
  async getACs(params = {}) {
    const query = new URLSearchParams();
    if (params.stateId) query.append('stateId', params.stateId);
    if (params.districtId) query.append('districtId', params.districtId);
    if (params.pcId) query.append('pcId', params.pcId);

    return await fetchJson(`/api/electoral/acs?${query.toString()}`);
  },

  // 8. Wards
  async getWards(params = {}) {
    const query = new URLSearchParams();
    if (params.acId) query.append('acId', params.acId);
    if (params.districtId) query.append('districtId', params.districtId);

    return await fetchJson(`/api/electoral/wards?${query.toString()}`);
  },

  // 9. Polling Booths
  async getBooths(params = {}) {
    const query = new URLSearchParams();
    if (params.acId) query.append('acId', params.acId);
    if (params.wardId) query.append('wardId', params.wardId);
    if (params.sensitiveOnly) query.append('sensitiveOnly', 'true');

    return await fetchJson(`/api/electoral/booths?${query.toString()}`);
  },

  // 10. Create Polling Booth
  async createBooth(boothData) {
    return await fetchJson('/api/electoral/booths', {
      method: 'POST',
      body: JSON.stringify(boothData)
    });
  },

  // 11. Voter Roll Records
  async getVoters(params = {}) {
    const query = new URLSearchParams();
    if (params.boothId) query.append('boothId', params.boothId);
    if (params.acId) query.append('acId', params.acId);
    if (params.wardId) query.append('wardId', params.wardId);
    if (params.epic) query.append('epic', params.epic);
    if (params.query) query.append('query', params.query);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);

    return await fetchJson(`/api/electoral/voters?${query.toString()}`);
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

  // 14. Elections Master
  async getElections() {
    return await fetchJson('/api/elections');
  },

  // 15. Candidate Nominations & Election Lifecycle
  async getNominations(params = {}) {
    const query = new URLSearchParams();
    if (params.partyId) query.append('partyId', params.partyId);
    if (params.stage) query.append('stage', params.stage);
    if (params.electionType) query.append('electionType', params.electionType);
    if (params.acId) query.append('acId', params.acId);
    if (params.pcId) query.append('pcId', params.pcId);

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
  }
};

export default electoralHubService;
