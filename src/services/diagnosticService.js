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

    if (!res.ok) {
      return {
        success: false,
        apiReachable: true,
        httpStatus: res.status,
        latencyMs: duration,
        error: `Server responded with HTTP ${res.status}: ${res.statusText}`,
        database: {
          configured: false,
          connected: false
        }
      };
    }

    const data = await res.json();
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
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return await res.json();
  } catch (err) {
    return {
      success: false,
      error: err.message,
      databaseConnected: false,
      visibilityStatus: 'CONNECTION_ERROR'
    };
  }
}

export async function pushCandidateToDatabase(candidateData) {
  try {
    const res = await fetch('/api/diagnostics/sync-to-database', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidateData)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

export async function approveCandidateInDatabase(email) {
  try {
    const res = await fetch('/api/diagnostics/approve-candidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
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
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return await res.json();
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
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err) {
    return {
      success: false,
      error: err.message,
      syncedCount: 0
    };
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

  // Create lookup set of cloud candidate emails
  const cloudCandidateMap = new Map();
  (manifest.candidates || []).forEach(c => {
    if (c.email) {
      cloudCandidateMap.set(c.email.toLowerCase().trim(), c);
    }
  });

  const unsyncedPendingChanges = [];

  // Check Local CRM Leads
  (localData.crmLeads || []).forEach(lead => {
    const email = (lead.email || '').toLowerCase().trim();
    if (email) {
      const cloudMatch = cloudCandidateMap.get(email);
      if (!cloudMatch) {
        unsyncedPendingChanges.push({
          id: lead.id || `lead-${email}`,
          type: 'candidate_lead',
          title: `Candidate Registration: ${lead.name || lead.candidateName || email}`,
          detail: `Local registration in ${lead.constituency || 'constituency'} not yet pushed to Cloud PostgreSQL.`,
          email: lead.email,
          raw: lead,
          source: 'Local Onboarding (campaign_os_crm_leads)',
          timestamp: lead.createdAt || lead.submittedAt || new Date().toISOString()
        });
      }
    }
  });

  // Check Local Candidates in campaign_os_users
  (localData.localUsers || []).forEach(user => {
    if (user.role === 'candidate') {
      const email = (user.email || '').toLowerCase().trim();
      if (email) {
        const cloudMatch = cloudCandidateMap.get(email);
        if (!cloudMatch) {
          // Avoid duplicate if already caught by CRM leads
          if (!unsyncedPendingChanges.some(item => item.email?.toLowerCase() === email)) {
            unsyncedPendingChanges.push({
              id: user.id || `user-${email}`,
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
