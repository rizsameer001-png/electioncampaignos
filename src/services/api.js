// Client API service communicating with full-stack Express backend

export async function generateSpeechApi(payload) {
  const res = await fetch('/api/ai/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to generate speech');
  }
  return res.json();
}

export async function generateManifestoApi(payload) {
  const res = await fetch('/api/ai/manifesto', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to generate manifesto');
  }
  return res.json();
}

export async function generateSocialPostApi(payload) {
  const res = await fetch('/api/ai/social', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to generate social posts');
  }
  return res.json();
}

export async function generateCampaignPlanApi(payload) {
  const res = await fetch('/api/ai/campaign-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to generate campaign plan');
  }
  return res.json();
}

export async function generateOppositionApi(payload) {
  const res = await fetch('/api/ai/opposition', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to generate opposition intelligence');
  }
  return res.json();
}

export async function getConstituenciesApi(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`/api/constituencies?${query}`);
  if (!res.ok) {
    throw new Error('Failed to fetch constituency data');
  }
  return res.json();
}

export async function createConstituencyApi(payload) {
  const res = await fetch('/api/constituencies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to create constituency');
  }
  return data;
}

export async function updateConstituencyApi(id, payload) {
  const res = await fetch(`/api/constituencies/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update constituency');
  }
  return data;
}

export async function deleteConstituencyApi(id) {
  const res = await fetch(`/api/constituencies/${id}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete constituency');
  }
  return data;
}

export async function bulkUploadConstituenciesApi(items) {
  const res = await fetch('/api/constituencies/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to bulk upload constituencies');
  }
  return data;
}

export async function clearConstituenciesCacheApi() {
  const res = await fetch('/api/constituencies/clear-cache', {
    method: 'POST'
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to clear cache');
  }
  return data;
}

export async function getAiUsageLogsApi() {
  const res = await fetch('/api/ai/usage-logs');
  if (!res.ok) {
    throw new Error('Failed to fetch AI usage logs');
  }
  return res.json();
}

export async function getAiQuotaApi() {
  const res = await fetch('/api/ai/quota');
  if (!res.ok) {
    throw new Error('Failed to fetch AI quota status');
  }
  return res.json();
}

export async function updateAiQuotaApi(payload) {
  const res = await fetch('/api/ai/quota/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error('Failed to update AI quota');
  }
  return res.json();
}

// User Management API Services
export async function getUsersApi() {
  const res = await fetch('/api/users');
  if (!res.ok) {
    throw new Error('Failed to fetch user list');
  }
  return res.json();
}

export async function createUserApi(payload) {
  const res = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to create user');
  }
  return data;
}

export async function updateUserApi(id, payload) {
  const res = await fetch(`/api/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update user');
  }
  return data;
}

export async function deleteUserApi(id) {
  const res = await fetch(`/api/users/${id}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete user');
  }
  return data;
}

export async function bulkUploadUsersApi(items) {
  const res = await fetch('/api/users/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to bulk upload users');
  }
  return data;
}


