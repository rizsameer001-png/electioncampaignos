// Authoritative Campaign Finance API Service
const API_BASE = '/api/campaign-finance';

async function fetchJson(url, options = {}) {
  const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const errorText = await res.text();
    let errorJson;
    try {
      errorJson = JSON.parse(errorText);
    } catch (e) {
      errorJson = { error: errorText || `HTTP Error ${res.status}` };
    }
    throw new Error(errorJson.error || errorJson.message || `Request failed with status ${res.status}`);
  }
  return res.json();
}

export const campaignFinanceService = {
  // 1. Get complete unified finance summary
  async getSummary(params = {}) {
    const query = new URLSearchParams();
    if (params.candidateId) query.append('candidateId', params.candidateId);
    if (params.campaignId) query.append('campaignId', params.campaignId);
    const qStr = query.toString();
    return fetchJson(qStr ? `${API_BASE}/summary?${qStr}` : `${API_BASE}/summary`);
  },

  // 2. Contributions / Donations Ledger & Creation
  async getContributions(params = {}) {
    const query = new URLSearchParams();
    if (params.candidateId) query.append('candidateId', params.candidateId);
    if (params.campaignId) query.append('campaignId', params.campaignId);
    if (params.category && params.category !== 'All') query.append('category', params.category);
    if (params.paymentMethod && params.paymentMethod !== 'All') query.append('paymentMethod', params.paymentMethod);
    if (params.status && params.status !== 'All') query.append('status', params.status);
    if (params.q) query.append('q', params.q);

    const qStr = query.toString();
    return fetchJson(qStr ? `${API_BASE}/contributions?${qStr}` : `${API_BASE}/contributions`);
  },

  async recordContribution(payload) {
    return fetchJson(`${API_BASE}/contributions`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 3. Expenses Ledger & Pre-Flight Check Record
  async getExpenses(params = {}) {
    const query = new URLSearchParams();
    if (params.candidateId) query.append('candidateId', params.candidateId);
    if (params.campaignId) query.append('campaignId', params.campaignId);
    if (params.categoryId) query.append('categoryId', params.categoryId);
    const qStr = query.toString();
    return fetchJson(qStr ? `/api/expenses?${qStr}` : `/api/expenses`);
  },

  async recordExpense(payload) {
    return fetchJson(`${API_BASE}/expenses`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 4. Budget Categories & Reallocation
  async reallocateBudget(payload) {
    return fetchJson(`${API_BASE}/budgets/reallocate`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // 5. Geographic Financial Review
  async getGeographyFinancials() {
    return fetchJson(`${API_BASE}/geography`);
  },

  // 6. ECI Statutory Audit Export
  async exportAuditData() {
    return fetchJson(`${API_BASE}/audit-export`);
  },
  // 7. Public Candidate Payment Profile & Live Verification
  async getPublicPaymentProfile(candidateSlugOrId) {
    return fetchJson(`/api/payments/public-profile/${encodeURIComponent(candidateSlugOrId)}`);
  },
  async verifyPaymentSignature(payload) {
    return fetchJson(`/api/payments/razorpay/verify`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

};
