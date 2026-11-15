// Authoritative Campaign Finance API Service (Batch 5)
const API_BASE = '/api/campaign-finance';

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'All') {
      query.append(key, String(val));
    }
  });
  return query.toString();
}

async function fetchJson(url, options = {}) {
  const token =
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('auth_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch (_) {
    json = { error: text || `HTTP Error ${res.status}` };
  }

  if (!res.ok) {
    const err = new Error(json.error || json.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.code = json.code;
    err.payload = json;
    throw err;
  }

  return json;
}

export const campaignFinanceService = {
  // Batch 5 Unified Budget & Expenditure Dashboard
  async getDashboard(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/dashboard?${qStr}` : `${API_BASE}/dashboard`);
  },

  // Create Master Campaign Budget
  async createBudget(payload) {
    return fetchJson(`${API_BASE}/budgets`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Edit / Revise Master Campaign Budget
  async updateBudget(budgetId, payload) {
    return fetchJson(`${API_BASE}/budgets/${encodeURIComponent(budgetId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  // Create Category Allocation
  async createAllocation(budgetId, payload) {
    return fetchJson(`${API_BASE}/budgets/${encodeURIComponent(budgetId)}/allocations`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Edit Category Allocation
  async updateAllocation(budgetId, allocationId, payload) {
    return fetchJson(
      `${API_BASE}/budgets/${encodeURIComponent(budgetId)}/allocations/${encodeURIComponent(allocationId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      }
    );
  },

  // Reallocate Between Category Allocations
  async reallocateBudget(payload) {
    return fetchJson(`${API_BASE}/budgets/reallocate`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Filtered Expenses List
  async getExpensesList(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/expenses/list?${qStr}` : `${API_BASE}/expenses/list`);
  },

  // Create Expense (Draft or Submitted)
  async createExpense(payload) {
    return fetchJson(`${API_BASE}/expenses/create`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Edit Expense (Draft / Submitted / Rejected)
  async updateExpense(expenseId, payload) {
    return fetchJson(`${API_BASE}/expenses/${encodeURIComponent(expenseId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  // Submit Expense for Approval
  async submitExpense(expenseId, payload = {}) {
    return fetchJson(`${API_BASE}/expenses/${encodeURIComponent(expenseId)}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Approve Expense (Atomically posts single financial_transaction)
  async approveExpense(expenseId, payload = {}) {
    return fetchJson(`${API_BASE}/expenses/${encodeURIComponent(expenseId)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Reject Expense (Requires reason)
  async rejectExpense(expenseId, payload) {
    return fetchJson(`${API_BASE}/expenses/${encodeURIComponent(expenseId)}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Immutable Expense Approval & Change History
  async getExpenseHistory(expenseId) {
    return fetchJson(`${API_BASE}/expenses/${encodeURIComponent(expenseId)}/history`);
  },

  // Posted Financial Transactions & Reconciliation
  async getTransactions(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/transactions?${qStr}` : `${API_BASE}/transactions`);
  },

  // Immutable Finance Audit & Revision History
  async getAuditHistory(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/audit-history?${qStr}` : `${API_BASE}/audit-history`);
  },

  // Backwards-compatible Unified Summary
  async getSummary(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/summary?${qStr}` : `${API_BASE}/summary`);
  },

  // Backwards-compatible Contributions Ledger
  async getContributions(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/contributions?${qStr}` : `${API_BASE}/contributions`);
  },

  async recordContribution(payload) {
    return fetchJson(`${API_BASE}/contributions`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Legacy Expenses Adapter
  async getExpenses(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `/api/expenses?${qStr}` : `/api/expenses`);
  },

  async recordExpense(payload) {
    return fetchJson(`${API_BASE}/expenses`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getGeographyFinancials() {
    return fetchJson(`${API_BASE}/geography`);
  },

  async exportAuditData(params = {}) {
    const qStr = buildQuery(params);
    return fetchJson(qStr ? `${API_BASE}/audit-export?${qStr}` : `${API_BASE}/audit-export`);
  },

  async getPublicPaymentProfile(candidateSlugOrId) {
    return fetchJson(`/api/payments/public-profile/${encodeURIComponent(candidateSlugOrId)}`);
  },

  async verifyPaymentSignature(payload) {
    return fetchJson(`/api/payments/razorpay/verify`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};
