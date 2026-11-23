/**
 * Frontend API Service for Batch 6:
 * Opinion Surveys, Polling Analytics & Real-Time Critical Alerts
 */

function getAuthToken() {
  return (
    localStorage.getItem('campaign_os_token') ||
    localStorage.getItem('auth_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

function getAuthHeaders() {
  const token = getAuthToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

function buildScopeQuery(scope = {}, extra = {}) {
  const params = new URLSearchParams();
  if (scope?.candidateId) params.set('candidateId', String(scope.candidateId));
  if (scope?.campaignId) params.set('campaignId', String(scope.campaignId));
  for (const [k, v] of Object.entries(extra || {})) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

async function handleApiResponse(res, fallbackMsg) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || fallbackMsg);
    err.status = res.status;
    err.code = data.code || null;
    throw err;
  }
  return data;
}

export async function fetchRealtimeStreamUrl(channel = null) {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/realtime/ticket', {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    if (!data?.ticket) return null;
    const params = new URLSearchParams({ ticket: data.ticket });
    if (channel) params.set('channel', String(channel));
    return `/api/events/stream?${params.toString()}`;
  } catch (_) {
    return null;
  }
}

// ============================================================================
// SURVEYS & POLLING APIs
// ============================================================================

export async function getCampaignSurveysApi(scope = {}, filters = {}) {
  const qs = buildScopeQuery(scope, filters);
  const res = await fetch(`/api/campaign-surveys${qs}`, { headers: getAuthHeaders() });
  return handleApiResponse(res, 'Failed to fetch campaign surveys.');
}

export async function getCampaignSurveyDetailApi(surveyId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}${qs}`, {
    headers: getAuthHeaders()
  });
  return handleApiResponse(res, 'Failed to fetch survey details.');
}

export async function createCampaignSurveyApi(payload, scope = {}) {
  const res = await fetch('/api/campaign-surveys', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to create survey.');
}

export async function updateCampaignSurveyApi(surveyId, payload, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to update survey.');
}

export async function publishCampaignSurveyApi(surveyId, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/publish`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to publish survey.');
}

export async function pauseCampaignSurveyApi(surveyId, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/pause`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to pause survey.');
}

export async function closeCampaignSurveyApi(surveyId, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/close`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to close survey.');
}

export async function createSurveyNewVersionApi(surveyId, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/new-version`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to create new survey version.');
}

export async function addSurveyQuestionApi(surveyId, payload, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/questions`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to add survey question.');
}

export async function updateSurveyQuestionApi(surveyId, questionId, payload, scope = {}) {
  const res = await fetch(
    `/api/campaign-surveys/${encodeURIComponent(surveyId)}/questions/${encodeURIComponent(questionId)}`,
    {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
    }
  );
  return handleApiResponse(res, 'Failed to update survey question.');
}

export async function reorderSurveyQuestionsApi(surveyId, orderedIds, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/questions/reorder`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ orderedIds, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to reorder survey questions.');
}

export async function deleteSurveyQuestionApi(surveyId, questionId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(
    `/api/campaign-surveys/${encodeURIComponent(surveyId)}/questions/${encodeURIComponent(questionId)}${qs}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders()
    }
  );
  return handleApiResponse(res, 'Failed to delete survey question.');
}

export async function submitSurveyResponseApi(surveyId, payload, scope = {}) {
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/responses`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to submit survey response.');
}

export async function getSurveyAnalyticsApi(surveyId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/analytics${qs}`, {
    headers: getAuthHeaders()
  });
  return handleApiResponse(res, 'Failed to fetch polling analytics.');
}

export async function getSurveyHistoryApi(surveyId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-surveys/${encodeURIComponent(surveyId)}/history${qs}`, {
    headers: getAuthHeaders()
  });
  return handleApiResponse(res, 'Failed to fetch survey history.');
}

// ============================================================================
// REAL-TIME CRITICAL ALERTS APIs
// ============================================================================

export async function getCampaignAlertsApi(scope = {}, filters = {}) {
  const qs = buildScopeQuery(scope, filters);
  const res = await fetch(`/api/campaign-alerts${qs}`, { headers: getAuthHeaders() });
  return handleApiResponse(res, 'Failed to fetch campaign alerts.');
}

export async function getCampaignAlertsUnreadCountApi(scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-alerts/unread-count${qs}`, { headers: getAuthHeaders() });
  return handleApiResponse(res, 'Failed to load unread alerts count.');
}

export async function evaluateCampaignAlertsApi(scope = {}) {
  const res = await fetch('/api/campaign-alerts/evaluate', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to evaluate campaign alerts.');
}

export async function createCampaignAlertApi(payload, scope = {}) {
  const res = await fetch('/api/campaign-alerts', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...payload, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to create campaign alert.');
}

export async function getCampaignAlertDetailApi(alertId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-alerts/${encodeURIComponent(alertId)}${qs}`, {
    headers: getAuthHeaders()
  });
  return handleApiResponse(res, 'Failed to fetch alert details.');
}

export async function markCampaignAlertReadApi(alertId, scope = {}) {
  const res = await fetch(`/api/campaign-alerts/${encodeURIComponent(alertId)}/read`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to mark alert as read.');
}

export async function acknowledgeCampaignAlertApi(alertId, note = '', scope = {}) {
  const res = await fetch(`/api/campaign-alerts/${encodeURIComponent(alertId)}/acknowledge`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ note, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to acknowledge alert.');
}

export async function resolveCampaignAlertApi(alertId, resolutionNote, scope = {}) {
  const res = await fetch(`/api/campaign-alerts/${encodeURIComponent(alertId)}/resolve`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ resolutionNote, candidateId: scope?.candidateId, campaignId: scope?.campaignId })
  });
  return handleApiResponse(res, 'Failed to resolve alert.');
}

export async function getCampaignAlertHistoryApi(alertId, scope = {}) {
  const qs = buildScopeQuery(scope);
  const res = await fetch(`/api/campaign-alerts/${encodeURIComponent(alertId)}/history${qs}`, {
    headers: getAuthHeaders()
  });
  return handleApiResponse(res, 'Failed to load alert history.');
}
