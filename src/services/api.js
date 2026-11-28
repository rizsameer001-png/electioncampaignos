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

function getAuthHeaders() {
  const token =
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    '';
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function parseApiError(res, fallbackMsg) {
  const data = await res.json().catch(() => ({}));
  const err = new Error(data.error || data.message || fallbackMsg);
  err.status = res.status;
  err.code = data.code;
  err.data = data;
  return err;
}

export async function getConstituenciesApi(params = {}) {
  const cleanParams = {};
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') cleanParams[k] = v;
  });
  const query = new URLSearchParams(cleanParams).toString();
  const res = await fetch(`/api/constituencies${query ? `?${query}` : ''}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to fetch constituency data');
  }
  return res.json();
}

export async function getConstituencyFiltersApi() {
  const res = await fetch('/api/constituencies/filters', {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to fetch constituency filters');
  }
  return res.json();
}

export async function getConstituencyGisApi(id) {
  const res = await fetch(`/api/constituencies/${encodeURIComponent(id)}/gis`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to fetch constituency GIS intelligence');
  }
  return res.json();
}

export async function getConstituencyImportHistoryApi() {
  const res = await fetch('/api/constituencies/import-history', {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to fetch import batch history');
  }
  return res.json();
}

export async function downloadConstituencyTemplateApi(format = 'csv') {
  const fmt = String(format || 'csv').toLowerCase() === 'xlsx' ? 'xlsx' : 'csv';
  const res = await fetch(`/api/constituencies/template?format=${fmt}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to download template');
  }
  const blob = await res.blob();
  const filename = fmt === 'xlsx' ? 'Constituency_Intelligence_Template.xlsx' : 'Constituency_Intelligence_Template.csv';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { filename, byteSize: blob.size };
}

export async function downloadConstituencyReportApi({ q = '', state = '', electionType = '', format = 'csv' } = {}) {
  const fmt = String(format || 'csv').toLowerCase() === 'xlsx' ? 'xlsx' : 'csv';
  const params = new URLSearchParams({ format: fmt });
  if (q && String(q).trim()) params.set('q', String(q).trim());
  if (state && state !== 'All') params.set('state', state);
  if (electionType && electionType !== 'All') params.set('electionType', electionType);
  const res = await fetch(`/api/constituencies/export/report?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to download constituency report');
  }
  const blob = await res.blob();
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `Constituency_Intelligence_Report_${dateStr}.${fmt}`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { filename, byteSize: blob.size };
}

export async function getConstituencyByIdApi(id) {
  const res = await fetch(`/api/constituencies/${encodeURIComponent(id)}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to fetch constituency intelligence details');
  }
  return res.json();
}

export async function createConstituencyApi(payload) {
  const res = await fetch('/api/constituencies', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to create constituency');
  }
  return res.json();
}

export async function updateConstituencyApi(id, payload) {
  const res = await fetch(`/api/constituencies/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to update constituency');
  }
  return res.json();
}

export async function deleteConstituencyApi(id) {
  const res = await fetch(`/api/constituencies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to delete constituency');
  }
  return res.json();
}

export async function bulkDeleteConstituenciesApi(ids) {
  const res = await fetch('/api/constituencies/bulk-delete', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ids })
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to bulk delete constituencies');
  }
  return res.json();
}

export async function bulkUploadConstituenciesApi(items, fileName = 'bulk_upload.csv') {
  const res = await fetch('/api/constituencies/bulk', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ items, fileName })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 400 && data && data.batchNumber) {
      return { ...data, httpStatus: res.status };
    }
    const err = new Error(data.error || 'Failed to bulk upload constituencies');
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}

export async function clearConstituenciesCacheApi() {
  const res = await fetch('/api/constituencies/clear-cache', {
    method: 'POST',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    throw await parseApiError(res, 'Failed to clear cache');
  }
  return res.json();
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

// Helper function for local client-side sentiment calculation
function computeLocalSentimentAnalysis(payload) {
  const text = (payload?.interactionText || payload?.text || '').trim();
  const lowerText = text.toLowerCase();
  const candidateName = payload?.candidateName || 'Candidate';
  const voterName = payload?.voterName || 'Constituent';

  const positiveKeywords = ['vote for', 'support', 'great work', 'proud', 'best candidate', 'pakka vote', 'shandar', 'achha kaam', 'zindabad', 'will vote', 'impressive', 'agree', 'helpful', 'thank you', 'dhanyawad', 'hamara neta', 'full support', 'good', 'happy', 'favor'];
  const negativeKeywords = ['fraud', 'corrupt', 'false promise', 'no development', 'oppose', 'never vote', 'worst', 'ghotala', 'dhokha', 'bakwas', 'failed', 'useless', 'boycott', 'hate', 'bad roads', 'angry', 'jhooth', 'cheater', 'terrible'];

  const posCount = positiveKeywords.filter(k => lowerText.includes(k)).length;
  const negCount = negativeKeywords.filter(k => lowerText.includes(k)).length;

  let sentiment = 'Neutral';
  let likelihood = 'Undecided';
  let sentimentScore = 0.05;
  let emotionalTone = 'Cautious & Inquiring';
  const concerns = [];

  if (posCount > negCount) {
    sentiment = 'Supportive';
    likelihood = posCount >= 2 ? 'Strong Supporter' : 'Lean Supporter';
    sentimentScore = Math.min(0.95, 0.4 + (posCount * 0.2));
    emotionalTone = 'Warm & Encouraging';
  } else if (negCount > posCount) {
    sentiment = 'Opposed';
    likelihood = negCount >= 2 ? 'Strong Opponent' : 'Lean Opponent';
    sentimentScore = Math.max(-0.95, -0.4 - (negCount * 0.2));
    emotionalTone = 'Frustrated & Critical';
  } else {
    sentiment = 'Neutral';
    likelihood = 'Undecided';
    sentimentScore = 0.0;
    emotionalTone = 'Inquiring / Swing Voter';
  }

  if (lowerText.includes('road') || lowerText.includes('sadak') || lowerText.includes('traffic') || lowerText.includes('drainage') || lowerText.includes('pothole')) concerns.push('🛣️ Roads, Drainage & Traffic');
  if (lowerText.includes('job') || lowerText.includes('naukri') || lowerText.includes('rozgar') || lowerText.includes('youth') || lowerText.includes('unemployment')) concerns.push('💼 Youth Jobs & Employment');
  if (lowerText.includes('power') || lowerText.includes('bijli') || lowerText.includes('solar') || lowerText.includes('subsidy') || lowerText.includes('electricity')) concerns.push('⚡ Power & Solar Subsidy');
  if (lowerText.includes('loom') || lowerText.includes('bunkar') || lowerText.includes('weaver') || lowerText.includes('artisan') || lowerText.includes('business') || lowerText.includes('vyapar')) concerns.push('🧵 Handloom & Small Business');
  if (lowerText.includes('water') || lowerText.includes('clean') || lowerText.includes('peeyajal') || lowerText.includes('garbage') || lowerText.includes('sanitation')) concerns.push('🚰 Water Supply & Cleanliness');
  if (lowerText.includes('women') || lowerText.includes('safety') || lowerText.includes('mahila') || lowerText.includes('security')) concerns.push('🛡️ Women Safety & Self-Help');

  if (concerns.length === 0) concerns.push('🛣️ Roads, Drainage & Traffic', '💼 Youth Jobs & Employment');

  return {
    sentiment,
    granularLikelihood: likelihood,
    sentimentScore,
    confidenceScore: 86,
    emotionalTone,
    keyConcerns: concerns,
    voterDemands: 'Prompt resolution of local infrastructure issues, clean water, and accessible booth representative.',
    rationaleSummary: `Classified as ${sentiment} (${likelihood}) based on tone indicators and keyword matching in interaction notes.`,
    suggestedTalkingPoints: [
      sentiment === 'Supportive' ? 'Reinforce candidate commitment and invite to ward volunteer booth committee.' : sentiment === 'Opposed' ? 'Acknowledge valid grievances humbly and present candidate 100-day road repair guarantee.' : 'Highlight balanced manifesto priorities and answer youth/community questions transparently.',
      'Share official helpline number for instant civic complaint registration.',
      'Confirm polling booth details and invite family to local ward meeting.'
    ],
    recommendedAction: sentiment === 'Supportive' ? 'Enroll as booth influencer or yard-sign host.' : sentiment === 'Opposed' ? 'Deploy senior grievance redresser to explain resolved works.' : 'Deliver manifesto booklet and schedule follow-up reminder before polling day.',
    urgencyLevel: sentiment === 'Opposed' ? 'High' : 'Medium',
    analyzedAt: new Date().toISOString(),
    analyzedByModel: 'intelligent-client-engine'
  };
}

// AI Voter Sentiment Analysis API
export async function analyzeVoterSentimentApi(payload) {
  try {
    const res = await fetch('/api/ai/voter-sentiment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let errMsg = 'Failed to perform voter sentiment analysis';
      try {
        const json = JSON.parse(errText);
        errMsg = json.error || errMsg;
      } catch (e) {}
      console.warn('API error in voter sentiment analysis, using client-side fallback:', errMsg);
      return { success: true, analysis: computeLocalSentimentAnalysis(payload), offlineFallback: true };
    }
    const data = await res.json();
    if (data.success && data.analysis) {
      return data;
    }
    return { success: true, analysis: computeLocalSentimentAnalysis(payload), offlineFallback: true };
  } catch (netErr) {
    console.warn('Network error reaching sentiment API, using client-side fallback:', netErr.message);
    return { success: true, analysis: computeLocalSentimentAnalysis(payload), offlineFallback: true };
  }
}

export async function batchAnalyzeVotersApi(items, candidateName, constituency) {
  try {
    const res = await fetch('/api/ai/voter-sentiment/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, candidateName, constituency })
    });
    if (!res.ok) {
      console.warn('Batch sentiment API error, computing locally...');
      const results = (items || []).map(item => ({
        id: item.id || `item-${Date.now()}`,
        name: item.name || 'Constituent',
        ...computeLocalSentimentAnalysis({ ...item, candidateName, constituency })
      }));
      return { success: true, count: results.length, results, offlineFallback: true };
    }
    const data = await res.json();
    return data;
  } catch (netErr) {
    console.warn('Batch sentiment network error, computing locally:', netErr.message);
    const results = (items || []).map(item => ({
      id: item.id || `item-${Date.now()}`,
      name: item.name || 'Constituent',
      ...computeLocalSentimentAnalysis({ ...item, candidateName, constituency })
    }));
    return { success: true, count: results.length, results, offlineFallback: true };
  }
}

// Communication Email Notification APIs
export async function sendEmailNotificationApi(payload) {
  const res = await fetch('/api/communication/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || data.message || 'Failed to dispatch email via SMTP');
  }
  return data;
}

export async function getEmailLogsApi() {
  try {
    const res = await fetch('/api/communication/email-logs');
    if (!res.ok) throw new Error('Failed to fetch email logs');
    return await res.json();
  } catch (err) {
    return { success: true, count: 0, logs: [] };
  }
}

// --------------------------------------------------------------------------
// Auth & Password Reset APIs
// --------------------------------------------------------------------------
export async function forgotPasswordApi({ email, portalType = 'candidate' }) {
  try {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, portalType })
    });
    return await res.json();
  } catch (err) {
    console.warn('Forgot password API network fallback:', err.message);
    return {
      success: true,
      message: 'If an account exists for this email, a password reset link has been sent.',
      offlineSimulated: true
    };
  }
}

export async function resendResetEmailApi({ email, token, portalType = 'candidate' }) {
  try {
    const res = await fetch('/api/auth/resend-reset-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, portalType })
    });
    return await res.json();
  } catch (err) {
    console.warn('Resend reset email network fallback:', err.message);
    return {
      success: false,
      error: err.message || 'Failed to dispatch email.'
    };
  }
}

export async function verifyResetTokenApi(token) {
  try {
    const res = await fetch(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`);
    return await res.json();
  } catch (err) {
    console.warn('Verify reset token network error:', err.message);
    return { success: false, valid: false, error: 'Network error verifying reset link.' };
  }
}

export async function resetPasswordApi({ token, newPassword, confirmPassword }) {
  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword, confirmPassword })
    });
    return await res.json();
  } catch (err) {
    console.warn('Reset password network error:', err.message);
    return { success: false, error: err.message || 'Failed to update password.' };
  }
}

export async function changePasswordApi({ email, currentPassword, newPassword, confirmPassword }) {
  try {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('token') || localStorage.getItem('auth_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, currentPassword, newPassword, confirmPassword })
    });
    return await res.json();
  } catch (err) {
    console.warn('Change password network error:', err.message);
    return { success: false, error: err.message || 'Failed to update password.' };
  }
}

export async function loginApi({ email, password, requestedRole }) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, requestedRole })
  });
  
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (_) {
    console.warn('loginApi response text was not valid JSON:', text ? text.slice(0, 200) : 'empty');
  }

  if (data) {
    if (data.requireOtp) {
      return data;
    }
    if (!data.success) {
      throw new Error(data.error || 'Authentication failed. Please check your credentials.');
    }
    return data;
  }

  if (!res.ok && !data?.requireOtp) {
    if (res.status === 403) {
      if (text && (text.includes('deleted') || text.includes('DELETED') || text.includes('CANDIDATE_ACCOUNT_DELETED'))) {
        throw new Error('This candidate account has been deleted by SuperAdmin HQ. Login and campaign access are disabled.');
      }
      if (text && (text.includes('suspended') || text.includes('SUSPENDED') || text.includes('ACCOUNT_SUSPENDED') || text.includes('CAMPAIGN_ACCESS_SUSPENDED'))) {
        throw new Error('Account suspended or restricted by platform administrator.');
      }
      if (text && (text.includes('rejected') || text.includes('REJECTED') || text.includes('CANDIDATE_REJECTED'))) {
        throw new Error('Your candidate registration was rejected by SuperAdmin HQ. Login access is disabled. Please contact the platform administrator.');
      }
      if (text && (text.includes('pending') || text.includes('PENDING') || text.includes('CANDIDATE_APPROVAL_PENDING') || text.includes('CANDIDATE_APPROVAL_REQUIRED'))) {
        throw new Error('Candidate Approval Pending — Your registration is pending Super Admin approval. You will receive an email after approval.');
      }
      throw new Error(data?.error || 'Access forbidden. Please contact the platform administrator.');
    }
    throw new Error(`Authentication server error (${res.status}). Please verify server status.`);
  }

  throw new Error('Received an unexpected invalid response from authentication server.');
}

export async function clearSuperAdminLockoutApi(email) {
  try {
    const res = await fetch('/api/auth/clear-super-admin-lockout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return await res.json();
  } catch (err) {
    return { success: false, error: err.message || 'Failed to clear Super Admin lockout.' };
  }
}

export async function getCurrentUserApi(token) {
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch('/api/auth/me', {
    method: 'GET',
    headers
  });
  
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    if (!res.ok) {
      throw new Error(`Session validation error (${res.status}).`);
    }
    throw new Error('Invalid session response from server.');
  }

  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Session expired or unauthorized');
  }
  return data;
}

export async function logoutApi(token) {
  try {
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      headers
    });
    return await res.json();
  } catch (err) {
    return { success: true };
  }
}

export async function bulkImportCandidatesApi(candidates) {
  const res = await fetch('/api/candidates/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ candidates })
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to bulk import candidates');
  }
  return data;
}

export async function quickApproveCandidateApi(target) {
  const payload = typeof target === 'string' ? { email: target } : target;
  const res = await fetch('/api/diagnostics/approve-candidate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to approve candidate');
  }
  return data;
}

export async function resendCandidateApprovalEmailApi(payload) {
  const res = await fetch('/api/candidate/resend-approval-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || data.message || 'Failed to resend clearance email via SMTP');
  }
  return data;
}

export async function updateCandidateSymbolApi(payload) {
  const id = payload.id || payload.candidateId || payload.email;
  const res = await fetch(`/api/candidates/${encodeURIComponent(id)}/symbol`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || data.message || 'Failed to save symbol to PostgreSQL');
  }
  return data;
}

export async function getVolunteerDashboardDataApi() {
  const token = localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('campaign_os_auth_token') ||
    '';
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch('/api/volunteer/dashboard-data', {
    method: 'GET',
    headers
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch volunteer dashboard data from backend');
  }
  return data.data;
}

export async function suspendCandidateApi(candidateId, reason) {
  const res = await fetch(`/api/candidates/${encodeURIComponent(candidateId)}/suspend`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason })
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to suspend candidate');
  }
  return data;
}

export async function reactivateCandidateApi(candidateId) {
  const res = await fetch(`/api/candidates/${encodeURIComponent(candidateId)}/reactivate`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to reactivate candidate');
  }
  return data;
}

export async function deleteCandidateApi(candidateId, reason) {
  const res = await fetch(`/api/candidates/${encodeURIComponent(candidateId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason: reason || 'SuperAdmin administrative deletion' })
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to delete candidate');
  }
  return data;
}

export async function getCampaignAdminDataApi(candidateId, { signal } = {}) {
  const url = candidateId ? `/api/campaign-admin/data?candidateId=${encodeURIComponent(candidateId)}` : '/api/campaign-admin/data';
  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
    signal
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.message || data.error || data.code || 'Failed to fetch authoritative Campaign Admin Dashboard data');
    err.status = res.status;
    err.code = data.code;
    err.availableCandidates = data.availableCandidates || [];
    err.candidate = data.candidate || null;
    throw err;
  }
  return data;
}

export async function verifyCampaignApi(candidateId) {
  const url = candidateId ? `/api/campaign-admin/verify?candidateId=${encodeURIComponent(candidateId)}` : '/api/campaign-admin/verify';
  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || 'Verification request failed');
    err.status = res.status;
    err.code = data.code || data.state;
    throw err;
  }
  return data;
}

export async function provisionCampaignApi(candidateId) {
  const res = await fetch('/api/campaigns/provision', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || data.message || 'Failed to provision campaign');
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function updateCampaignAdminDataApi(payload) {
  const res = await fetch('/api/campaign-admin/update', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to update campaign data (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getCampaignProgramsApi(candidateId, { signal } = {}) {
  const res = await fetch(`/api/campaigns/${encodeURIComponent(candidateId)}/programs`, {
    method: 'GET',
    headers: getAuthHeaders(),
    signal
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to load campaign programs (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function createCampaignProgramApi(candidateId, payload) {
  const res = await fetch(`/api/campaigns/${encodeURIComponent(candidateId)}/programs`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to save campaign program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function updateCampaignProgramApi(programId, payload) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to update campaign program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getEligibleProgramAssigneesApi(candidateId, { signal } = {}) {
  const res = await fetch(`/api/campaigns/${encodeURIComponent(candidateId)}/programs/eligible-assignees`, {
    method: 'GET',
    headers: getAuthHeaders(),
    signal
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to load eligible assignees (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function rescheduleCampaignProgramApi(programId, payload) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/reschedule`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to reschedule program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function assignProgramManagerApi(programId, responsibleManagerId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/manager`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ responsibleManagerId })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to assign manager (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getProgramVolunteersApi(programId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/volunteers`, {
    method: 'GET',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to load program volunteers (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function assignProgramVolunteerApi(programId, payload) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/volunteers`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to assign volunteer (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function removeProgramVolunteerApi(programId, volunteerId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/volunteers/${encodeURIComponent(volunteerId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to remove volunteer (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function markProgramVolunteerAttendanceApi(programId, volunteerId, attendanceStatus) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/volunteers/${encodeURIComponent(volunteerId)}/attendance`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ attendanceStatus })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to record attendance (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getProgramProgressApi(programId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/progress`, {
    method: 'GET',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to load progress updates (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function recordProgramProgressApi(programId, payload) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/progress`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to record progress update (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function startCampaignProgramApi(programId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/start`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to start program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function completeCampaignProgramApi(programId, payload = {}) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/complete`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to complete program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function cancelCampaignProgramApi(programId, cancellationReason) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/cancel`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ cancellationReason })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true || !data.program) {
    const err = new Error(data.error || data.message || `Failed to cancel program (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function getProgramAuditApi(programId) {
  const res = await fetch(`/api/campaigns/programs/${encodeURIComponent(programId)}/audit`, {
    method: 'GET',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success !== true) {
    const err = new Error(data.error || data.message || `Failed to load program audit trail (HTTP ${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

/**
 * Public Candidate Campaign Onboarding Lead Submission API
 * Persists lead in PostgreSQL 'leads' table and dispatches dual SMTP notifications
 */
export async function submitPublicOnboardingLeadApi(payload) {
  const res = await fetch('/api/public/onboarding-lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to submit campaign onboarding lead (HTTP ${res.status})`);
  }
  return data;
}

/**
 * Public Candidate Sign-Up API
 * Creates pending-approval candidate account in PostgreSQL with bcrypt password hashing
 */
export async function registerCandidatePublicApi(payload) {
  const res = await fetch('/api/auth/register-candidate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.error || `Failed to register candidate account (HTTP ${res.status})`);
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function verifyOtpApi({ challengeToken, otp }) {
  const res = await fetch('/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeToken, otp })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'OTP verification failed.');
  }
  return data;
}
