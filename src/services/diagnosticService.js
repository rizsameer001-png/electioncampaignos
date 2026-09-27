/**
 * Diagnostic Service for Frontend-Database Connection & Campaign Data Visibility
 * Evaluates connection latency, DATABASE_URL configuration, browser storage isolation,
 * and live candidate synchronization between dev/preview and production (e.g. Render).
 */

export async function fetchDatabaseHealth() {
  const start = performance.now();
  try {
    const res = await fetch('/api/diagnostics/database-status', {
      headers: { 'Cache-Control': 'no-cache' }
    });
    const duration = Math.round(performance.now() - start);

    let data = null;
    try {
      data = await res.json();
    } catch (parseErr) {
      data = null;
    }

    if (!res.ok || !data) {
      return {
        success: false,
        apiReachable: true,
        httpStatus: res.status,
        latencyMs: duration,
        error: data?.error || `Server responded with HTTP ${res.status}: ${res.statusText}`,
        database: {
          configured: false,
          connected: false
        }
      };
    }

    return {
      ...data,
      apiReachable: true,
      frontendToApiLatencyMs: duration
    };
  } catch (err) {
    const duration = Math.round(performance.now() - start);
    return {
      success: false,
      apiReachable: false,
      latencyMs: duration,
      error: `Network connection failed: ${err.message}`,
      database: {
        configured: false,
        connected: false
      }
    };
  }
}

export function inspectLocalStorageCampaignData() {
  const results = {
    crmLeads: [],
    localUsers: [],
    candidateProfiles: [],
    matchingCandidates: []
  };

  try {
    const rawLeads = localStorage.getItem('campaign_os_crm_leads');
    if (rawLeads) results.crmLeads = JSON.parse(rawLeads);
  } catch (e) {
    console.warn('Error reading crm leads:', e);
  }

  try {
    const rawUsers = localStorage.getItem('campaign_os_users');
    if (rawUsers) results.localUsers = JSON.parse(rawUsers);
  } catch (e) {
    console.warn('Error reading local users:', e);
  }

  try {
    const rawProfiles = localStorage.getItem('campaign_os_candidate_profiles');
    if (rawProfiles) results.candidateProfiles = JSON.parse(rawProfiles);
  } catch (e) {
    console.warn('Error reading candidate profiles:', e);
  }

  // Find any candidate matching Kanpur, rizsameer007, or any candidate role
  const allCandidatesMap = new Map();

  // From CRM Leads
  results.crmLeads.forEach(lead => {
    const email = (lead.email || '').toLowerCase().trim();
    if (email) {
      allCandidatesMap.set(email, {
        source: 'localStorage: campaign_os_crm_leads',
        name: lead.name || lead.candidateName || 'Candidate Lead',
        email: lead.email,
        phone: lead.phone,
        constituency: lead.constituency || lead.constituencyName,
        party: lead.party || lead.partyAffiliation || 'Independent',
        state: lead.state || 'Uttar Pradesh',
        status: lead.status || 'pending_approval',
        raw: lead
      });
    }
  });

  // From local users
  results.localUsers.forEach(u => {
    if (u.role === 'candidate' || (u.constituency && u.constituency.toLowerCase().includes('kanpur'))) {
      const email = (u.email || '').toLowerCase().trim();
      if (email && !allCandidatesMap.has(email)) {
        allCandidatesMap.set(email, {
          source: 'localStorage: campaign_os_users',
          name: u.name,
          email: u.email,
          phone: u.phone,
          constituency: u.constituency,
          party: u.party || 'Independent',
          state: u.state || 'Uttar Pradesh',
          status: u.status || 'active',
          raw: u
        });
      }
    }
  });

  results.matchingCandidates = Array.from(allCandidatesMap.values());
  return results;
}

export async function verifyCandidateCloudStatus({ email, phone, constituency }) {
  try {
    const res = await fetch('/api/diagnostics/verify-candidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, phone, constituency })
    });
    
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }

    if (!res.ok || !data) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}: ${res.statusText}`,
        databaseConnected: false,
        visibilityStatus: 'CONNECTION_ERROR'
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message,
      databaseConnected: false,
      visibilityStatus: 'CONNECTION_ERROR'
    };
  }
}

export function getStoredSyncErrors() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem('campaign_os_sync_errors');
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.warn('Error reading stored sync errors:', e);
    return {};
  }
}

export function recordSyncError(item, errorData) {
  if (typeof localStorage === 'undefined' || !item) return;
  try {
    const key = (item.email || item.name || item.id || `err-${Date.now()}`).toLowerCase().trim();
    const existing = getStoredSyncErrors();
    existing[key] = {
      itemId: item.id || key,
      title: item.name || item.candidateName || item.title || item.email || 'Candidate Lead',
      email: item.email || '',
      phone: item.phone || item.whatsapp || '',
      constituency: item.constituency || item.constituencyName || '',
      state: item.state || 'Uttar Pradesh',
      party: item.party || 'Independent',
      error: errorData.error || 'Synchronization failed',
      errorCode: errorData.errorCode || 'SYNC_ERROR',
      failingField: errorData.failingField || null,
      resolutionGuide: errorData.resolutionGuide || 'Inspect field formatting and required attributes.',
      statusCode: errorData.statusCode || 400,
      timestamp: new Date().toISOString(),
      rawPayload: item,
      serverDetails: errorData
    };
    localStorage.setItem('campaign_os_sync_errors', JSON.stringify(existing));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_sync_errors_updated', { detail: existing }));
    }
  } catch (e) {
    console.warn('Error recording sync error:', e);
  }
}

export function clearStoredSyncError(identifier) {
  if (typeof localStorage === 'undefined' || !identifier) return;
  try {
    const key = String(identifier).toLowerCase().trim();
    const existing = getStoredSyncErrors();
    if (existing[key]) {
      delete existing[key];
      localStorage.setItem('campaign_os_sync_errors', JSON.stringify(existing));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('campaign_os_sync_errors_updated', { detail: existing }));
      }
    }
  } catch (e) {
    console.warn('Error clearing sync error:', e);
  }
}

export function clearAllStoredSyncErrors() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem('campaign_os_sync_errors');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_sync_errors_updated', { detail: {} }));
    }
  } catch (e) {
    console.warn('Error clearing all sync errors:', e);
  }
}

export async function pushCandidateToDatabase(candidateData) {
  try {
    const res = await fetch('/api/diagnostics/sync-to-database', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidateData)
    });
    
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }

    if (!res.ok || !data?.success) {
      const errorObj = {
        success: false,
        error: data?.error || `HTTP ${res.status}: Failed to push candidate to cloud database.`,
        errorCode: data?.errorCode || (res.status === 401 ? 'UNAUTHORIZED' : res.status === 403 ? 'FORBIDDEN' : `HTTP_${res.status}`),
        failingField: data?.failingField || null,
        resolutionGuide: data?.resolutionGuide || 'Verify required fields (name, email, phone, constituency) and ensure database connection is active.',
        statusCode: res.status,
        receivedPayload: data?.receivedPayload || candidateData
      };
      recordSyncError(candidateData, errorObj);
      return errorObj;
    }

    // Success - clear any error record for this item
    clearStoredSyncError(candidateData.email || candidateData.name);
    return data;
  } catch (err) {
    const errorObj = {
      success: false,
      error: `Network error during push: ${err.message}`,
      errorCode: 'NETWORK_ERROR',
      failingField: 'network',
      resolutionGuide: 'Check backend server reachability and network connection.',
      statusCode: 0,
      receivedPayload: candidateData
    };
    recordSyncError(candidateData, errorObj);
    return errorObj;
  }
}

export async function approveCandidateInDatabase(email) {
  try {
    const res = await fetch('/api/diagnostics/approve-candidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}: Approval failed`
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

export async function fetchSyncManifest() {
  try {
    const res = await fetch('/api/diagnostics/sync-manifest', {
      headers: { 'Cache-Control': 'no-cache' }
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok || !data) {
      return {
        success: false,
        databaseConnected: false,
        error: data?.error || `HTTP ${res.status}: ${res.statusText}`,
        candidates: [],
        stats: { totalUsers: 0, totalCandidates: 0, activeCandidates: 0, pendingCandidates: 0 }
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      databaseConnected: false,
      error: err.message,
      candidates: [],
      stats: { totalUsers: 0, totalCandidates: 0, activeCandidates: 0, pendingCandidates: 0 }
    };
  }
}

export async function batchSyncRecords(items) {
  try {
    const res = await fetch('/api/diagnostics/batch-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}: Batch sync failed`,
        syncedCount: 0,
        failed: items.map(it => ({
          item: it,
          error: data?.error || `HTTP ${res.status}: Batch sync rejected`,
          errorCode: 'BATCH_REJECTED'
        }))
      };
    }

    // Record errors for any failed items
    if (Array.isArray(data.failed) && data.failed.length > 0) {
      data.failed.forEach(f => {
        recordSyncError(f.item, {
          error: f.error,
          errorCode: f.errorCode || 'BATCH_ITEM_FAILED',
          failingField: f.failingField || null,
          resolutionGuide: f.resolutionGuide || 'Check field formatting and database schema requirements.',
          statusCode: 400
        });
      });
    }

    // Clear errors for any synced items
    if (Array.isArray(data.synced) && data.synced.length > 0) {
      data.synced.forEach(s => {
        clearStoredSyncError(s.email || s.name);
      });
    }

    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message,
      syncedCount: 0,
      failed: items.map(it => ({
        item: it,
        error: err.message,
        errorCode: 'BATCH_NETWORK_FAILURE'
      }))
    };
  }
}

export async function diagnosePendingItems(items) {
  try {
    const res = await fetch('/api/diagnostics/diagnose-pending', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok || !data) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}: ${res.statusText}`,
        totalInspected: items.length,
        failedCount: items.length,
        validCount: 0,
        databaseConnected: false,
        results: items.map((it, idx) => ({
          index: idx,
          id: it.id || `item-${idx}`,
          title: it.name || it.candidateName || `Item #${idx + 1}`,
          item: it,
          isValid: false,
          status: 'FAILED',
          errors: [{
            field: 'network',
            code: 'DIAGNOSTIC_API_FAILED',
            message: `Could not reach diagnostic API: HTTP ${res.status}`,
            guidance: 'Ensure backend server is running and reachable.'
          }],
          warnings: [],
          canSync: false
        }))
      };
    }
    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message,
      totalInspected: items.length,
      failedCount: items.length,
      validCount: 0,
      databaseConnected: false,
      results: items.map((it, idx) => ({
        index: idx,
        id: it.id || `item-${idx}`,
        title: it.name || it.candidateName || `Item #${idx + 1}`,
        item: it,
        isValid: false,
        status: 'FAILED',
        errors: [{
          field: 'network',
          code: 'DIAGNOSTIC_API_FAILED',
          message: `Could not reach diagnostic API: ${err.message}`,
          guidance: 'Ensure backend server is running and reachable.'
        }],
        warnings: [],
        canSync: false
      }))
    };
  }
}

export function seedTestProblematicPendingItems() {
  if (typeof localStorage === 'undefined') return [];
  const testItems = [
    {
      id: 'test-lead-failing-1',
      name: 'Devendra Kashyap',
      candidateName: 'Devendra Kashyap',
      email: '', // MISSING EMAIL: Fails non-null user constraint in PostgreSQL
      phone: '+91 98390 12345',
      constituency: 'Varanasi South',
      constituencyName: 'Varanasi South',
      state: 'Uttar Pradesh',
      party: 'Samajwadi Party',
      role: 'candidate',
      status: 'pending_approval',
      submittedAt: new Date(Date.now() - 3600000).toISOString(),
      note: 'Failing Reason: Missing mandatory email identifier required by PostgreSQL users table.'
    },
    {
      id: 'test-lead-failing-2',
      name: 'Meenakshi Sundaram',
      candidateName: 'Meenakshi Sundaram',
      email: 'meenakshi.sundaram@demo.org',
      phone: '98765', // INVALID PHONE: Contains only 5 digits instead of 10
      constituency: 'Kanpur Cantt.',
      constituencyName: 'Kanpur Cantt.',
      state: 'Uttar Pradesh',
      party: 'Independent',
      role: 'candidate',
      status: 'pending_approval',
      submittedAt: new Date(Date.now() - 7200000).toISOString(),
      note: 'Failing Reason: Phone number contains only 5 digits. Must be at least 10 digits for verification.'
    },
    {
      id: 'test-lead-failing-3',
      name: 'Tariq Anwar Siddiqui',
      candidateName: 'Tariq Anwar Siddiqui',
      email: 'tariq.anwar@demo.org',
      phone: '+91 94150 99887',
      constituency: '', // MISSING CONSTITUENCY: Candidate record missing electoral seat
      constituencyName: '',
      state: 'Uttar Pradesh',
      party: 'Indian National Congress',
      role: 'candidate',
      status: 'pending_approval',
      submittedAt: new Date(Date.now() - 10800000).toISOString(),
      note: 'Failing Reason: Missing constituency. Candidate registration cannot be indexed without an electoral seat.'
    }
  ];

  try {
    const existing = JSON.parse(localStorage.getItem('campaign_os_crm_leads') || '[]');
    const filtered = existing.filter(l => !l.id?.startsWith('test-lead-failing-'));
    localStorage.setItem('campaign_os_crm_leads', JSON.stringify([...testItems, ...filtered]));

    // Also pre-record the initial sync errors for immediate visual display
    testItems.forEach(item => {
      if (!item.email) {
        recordSyncError(item, {
          error: "Validation failed: 'email' is required. PostgreSQL unique user identity depends on a valid email key.",
          errorCode: "MISSING_REQUIRED_EMAIL",
          failingField: "email",
          resolutionGuide: "Enter a valid email address (e.g. 'devendra.kashyap@gmail.com') to serve as the cloud database primary identifier.",
          statusCode: 400
        });
      } else if (item.phone && item.phone.length < 10) {
        recordSyncError(item, {
          error: `Validation failed: Phone number '${item.phone}' has only ${item.phone.length} digits. Minimum 10 digits required.`,
          errorCode: "INVALID_PHONE_FORMAT",
          failingField: "phone",
          resolutionGuide: "Provide a valid 10-digit mobile number with or without country code (e.g. '+91 98765 43210').",
          statusCode: 400
        });
      } else if (!item.constituency) {
        recordSyncError(item, {
          error: "Validation failed: 'constituency' is missing. Candidate records must specify an electoral constituency.",
          errorCode: "MISSING_CONSTITUENCY",
          failingField: "constituency",
          resolutionGuide: "Select or enter an Assembly or Parliamentary constituency (e.g. 'Varanasi Cantt.').",
          statusCode: 400
        });
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('campaign_os_candidate_submitted'));
      window.dispatchEvent(new CustomEvent('campaign_os_users_updated'));
    }
    return testItems;
  } catch (e) {
    console.warn('Could not seed test failing items:', e);
    return [];
  }
}

export function markLeadAsSyncedInStorage(identifier) {
  if (typeof localStorage === 'undefined' || !identifier) return;
  try {
    const cleanId = String(identifier).toLowerCase().trim();
    const rawLeads = localStorage.getItem('campaign_os_crm_leads');
    if (rawLeads) {
      const leads = JSON.parse(rawLeads);
      if (Array.isArray(leads)) {
        const seenKeys = new Set();
        const updatedLeads = [];
        leads.forEach(l => {
          const lEmail = (l.email || '').toLowerCase().trim();
          const lName = (l.name || l.candidateName || '').toLowerCase().trim();
          const key = lEmail || lName;
          const matches = (lEmail && (lEmail === cleanId || cleanId.includes(lEmail))) ||
                          (lName && (lName === cleanId || cleanId.includes(lName))) ||
                          (l.id && String(l.id) === String(identifier));
          
          if (matches) {
            l.syncedToCloud = true;
            l.cloudSyncedAt = new Date().toISOString();
          }

          // Deduplicate multiple submissions of the same lead
          if (key && !seenKeys.has(key)) {
            seenKeys.add(key);
            updatedLeads.push(l);
          } else if (!key) {
            updatedLeads.push(l);
          }
        });
        localStorage.setItem('campaign_os_crm_leads', JSON.stringify(updatedLeads));
      }
    }
  } catch (err) {
    console.warn('Could not update lead in localStorage:', err);
  }
}

export async function checkGlobalSyncStatus() {
  const localData = inspectLocalStorageCampaignData();
  const manifest = await fetchSyncManifest();

  // If manifest failed or DB is not connected
  if (!manifest?.success || !manifest?.databaseConnected) {
    return {
      status: 'error', // 'synced' | 'warning' | 'error'
      isSynced: false,
      databaseConnected: false,
      hasUnsyncedChanges: true,
      unsyncedPendingChanges: [
        {
          id: 'db-offline',
          type: 'connection',
          title: 'Cloud Database Offline or Unreachable',
          detail: manifest?.error || 'Unable to establish live connection to PostgreSQL database.',
          source: 'Server API'
        }
      ],
      manifest,
      localData,
      lastChecked: new Date()
    };
  }

  // Create lookup indices of cloud candidates by email, phone, and normalized name
  const cloudCandidateEmailMap = new Map();
  const cloudCandidatePhoneMap = new Map();
  const cloudCandidateNameMap = new Map();

  (manifest.candidates || []).forEach(c => {
    if (c.email) {
      cloudCandidateEmailMap.set(c.email.toLowerCase().trim(), c);
    }
    const phoneDigits = (c.phone || '').replace(/\D/g, '').slice(-10);
    if (phoneDigits && phoneDigits.length === 10) {
      cloudCandidatePhoneMap.set(phoneDigits, c);
    }
    if (c.name) {
      cloudCandidateNameMap.set(c.name.toLowerCase().trim(), c);
    }
  });

  const unsyncedPendingChanges = [];
  const processedKeys = new Set();

  // Check Local CRM Leads
  (localData.crmLeads || []).forEach(lead => {
    const email = (lead.email || '').toLowerCase().trim();
    const phoneDigits = (lead.phone || lead.whatsapp || '').replace(/\D/g, '').slice(-10);
    const name = (lead.name || lead.candidateName || '').toLowerCase().trim();

    // Check if matched in Cloud PostgreSQL
    const cloudMatch = (email && cloudCandidateEmailMap.get(email)) ||
                       (phoneDigits && phoneDigits.length === 10 && cloudCandidatePhoneMap.get(phoneDigits)) ||
                       (name && cloudCandidateNameMap.get(name));

    if (cloudMatch) {
      // Record already exists in Cloud Database - mark local storage as synced
      if (!lead.syncedToCloud) {
        markLeadAsSyncedInStorage(email || name || lead.id);
      }
      return;
    }

    // Deduplication key to avoid showing multiple cards for repeated submissions
    const dedupeKey = email || (phoneDigits.length === 10 ? phoneDigits : name);
    if (dedupeKey && processedKeys.has(dedupeKey)) {
      return;
    }
    if (dedupeKey) {
      processedKeys.add(dedupeKey);
    }

    unsyncedPendingChanges.push({
      id: lead.id || `lead-${dedupeKey || Date.now()}`,
      type: 'candidate_lead',
      title: `Candidate Registration: ${lead.name || lead.candidateName || email || 'Candidate'}`,
      detail: `Local registration in ${lead.constituency || lead.assemblyConstituency || 'constituency'} ready for Cloud PostgreSQL sync.`,
      email: lead.email,
      raw: lead,
      source: 'Local Onboarding (campaign_os_crm_leads)',
      timestamp: lead.createdAt || lead.submittedAt || new Date().toISOString()
    });
  });

  // Check Local Candidates in campaign_os_users
  (localData.localUsers || []).forEach(user => {
    if (user.role === 'candidate') {
      const email = (user.email || '').toLowerCase().trim();
      const phoneDigits = (user.phone || user.whatsapp || '').replace(/\D/g, '').slice(-10);
      const name = (user.name || '').toLowerCase().trim();

      const cloudMatch = (email && cloudCandidateEmailMap.get(email)) ||
                         (phoneDigits && phoneDigits.length === 10 && cloudCandidatePhoneMap.get(phoneDigits)) ||
                         (name && cloudCandidateNameMap.get(name));

      if (!cloudMatch) {
        const dedupeKey = email || (phoneDigits.length === 10 ? phoneDigits : name);
        if (dedupeKey && !processedKeys.has(dedupeKey)) {
          processedKeys.add(dedupeKey);
          unsyncedPendingChanges.push({
            id: user.id || `user-${dedupeKey || Date.now()}`,
            type: 'candidate_user',
            title: `Local Candidate User: ${user.name || email}`,
            detail: `Candidate user account exists in browser storage but is absent from Cloud database.`,
            email: user.email,
            raw: user,
            source: 'Local Users (campaign_os_users)',
            timestamp: user.createdAt || new Date().toISOString()
          });
        }
      }
    }
  });

  // Check any generic unsynced queue if present
  try {
    const rawQueue = localStorage.getItem('campaign_os_unsynced_queue');
    if (rawQueue) {
      const queue = JSON.parse(rawQueue);
      if (Array.isArray(queue) && queue.length > 0) {
        queue.forEach(item => {
          unsyncedPendingChanges.push({
            id: item.id || `queue-${Date.now()}`,
            type: item.type || 'offline_mutation',
            title: item.title || 'Queued Offline Mutation',
            detail: item.detail || 'Pending record change awaiting cloud synchronization.',
            raw: item,
            source: 'Offline Queue',
            timestamp: item.timestamp || new Date().toISOString()
          });
        });
      }
    }
  } catch (e) {
    console.warn('Error checking offline queue:', e);
  }

  // Database pending approval items (awaiting SuperAdmin approval)
  const pendingInDb = manifest?.stats?.pendingCandidates || 0;

  const hasUnsynced = unsyncedPendingChanges.length > 0;
  const isSynced = !hasUnsynced && manifest.databaseConnected;

  return {
    status: isSynced ? 'synced' : 'warning',
    isSynced,
    databaseConnected: manifest.databaseConnected,
    hasUnsyncedChanges: hasUnsynced,
    unsyncedCount: unsyncedPendingChanges.length,
    unsyncedPendingChanges,
    pendingInDb,
    manifest,
    localData,
    lastChecked: new Date()
  };
}

export function compileDiagnosticReport({ health, localData, cloudVerification, targetCandidate }) {
  const currentDomain = typeof window !== 'undefined' ? window.location.origin : 'unknown';
  const isRenderDomain = currentDomain.includes('render.com');

  return {
    generatedAt: new Date().toISOString(),
    clientEnvironment: {
      origin: currentDomain,
      isRenderProduction: isRenderDomain,
      browserStorageAvailable: typeof localStorage !== 'undefined',
      crmLeadsCount: localData?.crmLeads?.length || 0,
      localCandidatesCount: localData?.matchingCandidates?.length || 0
    },
    backendHealth: {
      reachable: health?.apiReachable,
      latency: `${health?.frontendToApiLatencyMs || 0}ms`,
      databaseConfigured: health?.database?.configured,
      databaseConnected: health?.database?.connected,
      overallStatus: health?.overallStatus,
      connectionMasked: health?.database?.connectionStringMasked || 'None',
      usersCount: health?.database?.stats?.total || 0,
      candidatesCount: health?.database?.stats?.candidates || 0,
      pendingCount: health?.database?.stats?.pending || 0
    },
    targetCandidateAudit: {
      queried: targetCandidate,
      foundLocally: Boolean(localData?.matchingCandidates?.find(c => 
        c.email?.toLowerCase() === targetCandidate.email?.toLowerCase() ||
        c.phone?.includes(targetCandidate.phone)
      )),
      foundInCloudDatabase: cloudVerification?.foundInDatabase,
      cloudVisibilityStatus: cloudVerification?.visibilityStatus,
      candidateDetails: cloudVerification?.candidate || null
    },
    conclusionSummary: determineIssueSummary({ health, localData, cloudVerification, targetCandidate, currentDomain })
  };
}

function determineIssueSummary({ health, localData, cloudVerification, targetCandidate, currentDomain }) {
  if (!health?.apiReachable) {
    return 'CRITICAL: Backend API is unreachable from the browser. Check if the server is sleeping or CORS is blocked.';
  }

  if (!health?.database?.configured) {
    return `ACTION REQUIRED: DATABASE_URL is NOT set on the server (${currentDomain}). Candidate data uploaded in this environment exists only in volatile browser storage or in-memory, and cannot be shared across domains. Add DATABASE_URL to your Render environment.`;
  }

  if (!health?.database?.connected) {
    return 'CRITICAL: DATABASE_URL is set, but PostgreSQL rejected the connection. Check database credentials, host, and SSL settings.';
  }

  if (cloudVerification?.visibilityStatus === 'ACTIVE_LIVE') {
    return 'HEALTHY: Candidate is ACTIVE in the cloud database and fully synchronized across all domains.';
  }

  if (cloudVerification?.visibilityStatus === 'PENDING_APPROVAL') {
    return 'ACTION REQUIRED: Candidate exists in the cloud database, but has status "pending_approval". SuperAdmin approval is required for visibility in public directories.';
  }

  if (cloudVerification?.visibilityStatus === 'NOT_FOUND_IN_DB') {
    const isLocal = localData?.matchingCandidates?.some(c => c.email?.toLowerCase() === targetCandidate?.email?.toLowerCase());
    if (isLocal) {
      return 'DOMAIN ISOLATION DETECTED: Candidate data exists in this browser\'s localStorage, but has NOT been inserted into the cloud PostgreSQL database. Click "Sync Local Data to Database" to make it visible on the live site.';
    }
    return 'NOT FOUND: Candidate data is not found in either the cloud database or local storage for this domain.';
  }

  return 'DIAGNOSTIC RUN COMPLETE.';
}
