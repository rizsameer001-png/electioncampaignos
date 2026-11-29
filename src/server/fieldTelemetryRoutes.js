// src/server/fieldTelemetryRoutes.js
// Unified, Role-Scoped, Server-Paginated Field Telemetry & Geospatial Intelligence API
// Serves SuperAdmin, Candidate, and Campaign Manager dashboards from live PostgreSQL data.

import {
  requireAuth,
  isSuperAdmin,
  isOwnCandidate,
  isOwnConstituency,
  logSecurityAudit,
  resolveCanonicalCandidateId
} from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import {
  resolveStrictManagerContext,
  operationalScopeCoversTask,
  candidatesEquivalent
} from './cmScopeAuth.js';
import { resolveAuthoritativeCandidateElectoralScope } from './electoralScopeAuthority.js';
import {
  fetchConsentedTelemetryMapStrict,
  evaluateConsentAndTrackingState,
  resolveVolunteerGpsIdentity
} from './gpsConsentGuard.js';
import {
  getSchemaCapabilities,
  validateGpsCoordinates,
  classifyTrackingFreshness,
  STALE_GPS_THRESHOLD_SECONDS,
  sanitizePlainText
} from './schemaCapabilities.js';
import { realtimeHub } from './realtimeHub.js';

const ALLOWED_MANAGEMENT_ROLES = new Set(['super_admin', 'admin', 'candidate', 'campaign_manager']);
const ALLOWED_PAGE_SIZES = new Set([10, 25, 50]);

function cleanStr(val) {
  return val === null || val === undefined ? '' : String(val).trim();
}

function normalizeConstituencyToken(str) {
  return cleanStr(str)
    .toLowerCase()
    .replace(/\[assembly\]|\[parliamentary\]/gi, '')
    .replace(/\s*\((ac|pc)[-\s]*\d+\)/gi, '')
    .replace(/\s*(lok\s*sabha|vidhan\s*sabha|assembly|parliamentary)(\s*campaign)?/gi, '')
    .trim();
}

function clampPct(val, decimals = 1) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num >= 100) return 100;
  return decimals === 0 ? Math.round(num) : Number(num.toFixed(decimals));
}

function sanitizeCsvCell(val) {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getTimeWindowClause(timeWindow) {
  switch (String(timeWindow || 'campaign').toLowerCase()) {
    case 'today':
      return `COALESCE(cl.activity_timestamp, cl.created_at) >= CURRENT_DATE`;
    case '48h':
      return `COALESCE(cl.activity_timestamp, cl.created_at) >= NOW() - INTERVAL '48 hours'`;
    case 'week':
      return `COALESCE(cl.activity_timestamp, cl.created_at) >= NOW() - INTERVAL '7 days'`;
    case 'campaign':
    default:
      return 'TRUE';
  }
}

function extractBoothNum(val) {
  const s = cleanStr(val);
  if (!s) return null;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const m = s.match(/(?:BTH-|Booth\s*#?\s*|B)(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Resolves strict server-side Field Telemetry authorization & geographic/candidate scope.
 * Fail-closed: rejects unauthenticated, volunteer/public, inactive CM, or spoofed cross-tenant queries.
 */
export async function resolveTelemetryScope(pool, user, queryParams = {}, reqMeta = {}) {
  if (!user || !user.role || user.role === 'public') {
    return { ok: false, status: 401, code: 'AUTH_REQUIRED', error: 'Unauthorized: Authentication required.' };
  }

  const roleLower = cleanStr(user.role).toLowerCase().replace(/[\s-]+/g, '_');
  const isSuper = isSuperAdmin(user);

  if (!isSuper && !ALLOWED_MANAGEMENT_ROLES.has(roleLower)) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_TELEMETRY_ROLE',
      error: `Forbidden: Role '${roleLower}' is not authorized to access management Field Telemetry.`
    };
  }

  const reqCandidateId = cleanStr(queryParams.candidateId || queryParams.candidate_id);
  const reqCampaignId = cleanStr(queryParams.campaignId || queryParams.campaign_id);
  const reqManagerId = cleanStr(queryParams.managerId || queryParams.manager_id);
  const reqConstituency = cleanStr(queryParams.constituency || queryParams.constituencyName);
  const reqAcId = cleanStr(queryParams.acId || queryParams.ac_id);
  const reqWardId = cleanStr(queryParams.wardId || queryParams.ward_id);

  // Helper to resolve campaign row if campaignId is supplied
  async function lookupCampaignRow(cId) {
    if (!cId) return null;
    const res = await pool.query(
      `SELECT id, campaign_code, title, candidate_id, candidate_name, constituency_name, status
       FROM campaigns
       WHERE CAST(id AS TEXT) = $1 OR LOWER(COALESCE(campaign_code, '')) = LOWER($1)
       LIMIT 1;`,
      [cId]
    ).catch(() => ({ rows: [] }));
    return res.rows?.[0] || null;
  }

  if (isSuper) {
    let ownershipIds = [];
    let acIds = [];
    let pcIds = [];
    let constituencyNames = [];
    let scopeLabel = 'Platform-Wide (SuperAdmin)';
    let activeCampaignRow = null;
    let activeCandidateId = reqCandidateId && reqCandidateId !== 'All' ? reqCandidateId : null;

    if (reqCampaignId && reqCampaignId !== 'All') {
      activeCampaignRow = await lookupCampaignRow(reqCampaignId);
      if (activeCampaignRow) {
        if (!activeCandidateId && activeCampaignRow.candidate_id) {
          activeCandidateId = activeCampaignRow.candidate_id;
        }
        if (activeCampaignRow.constituency_name) {
          constituencyNames.push(activeCampaignRow.constituency_name);
        }
        scopeLabel = activeCampaignRow.title || activeCampaignRow.constituency_name || `Campaign #${activeCampaignRow.id}`;
      } else if (reqCampaignId.toLowerCase().startsWith('camp-')) {
        activeCandidateId = activeCandidateId || reqCampaignId.replace(/^camp-/i, '');
      }
    }

    if (activeCandidateId) {
      const resolved = await resolveCanonicalCandidate(pool, activeCandidateId).catch(() => null);
      ownershipIds = Array.from(new Set([activeCandidateId, ...(resolved?.allIdentifiers || [])].filter(Boolean)));
      const es = await resolveAuthoritativeCandidateElectoralScope(pool, resolved?.candidateId || activeCandidateId);
      if (es?.success) {
        const acSet = new Set((es.validWards || []).map(w => Number(w.ac_id)).concat((es.validBooths || []).map(b => Number(b.ac_id))).filter(Number.isFinite));
        acIds = Array.from(acSet);
        if (es.constituencyName) constituencyNames.push(es.constituencyName);
        if (!activeCampaignRow) scopeLabel = `${es.candidateName || 'Candidate'} • ${es.constituencyName}`;
      } else if (resolved?.constituencyName && resolved.constituencyName !== 'Constituency Scope') {
        constituencyNames.push(resolved.constituencyName);
        if (!activeCampaignRow) scopeLabel = `${resolved.candidateName || 'Candidate'} • ${resolved.constituencyName}`;
      }
    }

    if (reqAcId && /^\d+$/.test(reqAcId)) {
      acIds = Array.from(new Set([...acIds, parseInt(reqAcId, 10)]));
    }

    if (reqConstituency && reqConstituency !== 'All') {
      constituencyNames = [reqConstituency];
      if (!activeCampaignRow && !activeCandidateId) {
        scopeLabel = reqConstituency;
      }
    }

    return {
      ok: true,
      role: 'super_admin',
      isSuperAdmin: true,
      isLockedScope: false,
      ownershipIds,
      acIds,
      pcIds,
      constituencyNames: Array.from(new Set(constituencyNames.filter(Boolean))),
      activeAssignments: [],
      campaignId: activeCampaignRow ? String(activeCampaignRow.id) : (reqCampaignId && reqCampaignId !== 'All' ? reqCampaignId : null),
      candidateId: activeCandidateId,
      candidateName: activeCampaignRow?.candidate_name || null,
      constituencyName: constituencyNames[0] || (reqConstituency && reqConstituency !== 'All' ? reqConstituency : (activeCandidateId ? 'No Mapped Electoral Wards' : 'All Constituencies')),
      operationalScopeLabel: scopeLabel,
      wardIdFilter: reqWardId || null
    };
  }

  // Admin role: restricted to assigned candidate (cannot bypass multi-tenant boundary)
  if (roleLower === 'admin') {
    const adminCandId = cleanStr(user.candidateId || user.assignedCandidateId);
    if (!adminCandId) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_CANDIDATE_CONTEXT',
        error: 'Forbidden: Campaign Admin lacks an assigned candidate scope for Field Telemetry.'
      };
    }
    if (reqCandidateId && reqCandidateId !== 'All' && !isOwnCandidate(user, reqCandidateId)) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'TELEMETRY_CROSS_CANDIDATE_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqCandidateId, adminCandId }, ip: reqMeta.ip
      });
      return { ok: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', error: 'Forbidden: Cross-candidate telemetry access denied.' };
    }
    const resolved = await resolveCanonicalCandidate(pool, adminCandId).catch(() => null);
    const ownershipIds = Array.from(new Set([adminCandId, ...(resolved?.allIdentifiers || [])].filter(Boolean)));
    const es = await resolveAuthoritativeCandidateElectoralScope(pool, resolved?.candidateId || adminCandId);
    const acIds = es?.success
      ? Array.from(new Set((es.validWards || []).map(w => Number(w.ac_id)).concat((es.validBooths || []).map(b => Number(b.ac_id))).filter(Number.isFinite)))
      : [];
    const constName = es?.constituencyName || user.constituencyName || '';
    if (reqConstituency && reqConstituency !== 'All' && !isOwnConstituency(user, reqConstituency)) {
      return { ok: false, status: 403, code: 'FORBIDDEN_CONSTITUENCY_ACCESS', error: 'Forbidden: Cross-constituency telemetry access denied.' };
    }
    return {
      ok: true,
      role: 'admin',
      isSuperAdmin: false,
      isLockedScope: true,
      ownershipIds,
      acIds,
      pcIds: [],
      constituencyNames: [constName].filter(Boolean),
      activeAssignments: [],
      campaignId: user.campaignId || null,
      candidateId: resolved?.candidateId || adminCandId,
      candidateName: es?.candidateName || user.candidateName || '',
      constituencyName: constName || 'Assigned Constituency',
      operationalScopeLabel: constName ? `${constName} (Admin Scope)` : 'Assigned Candidate Scope',
      wardIdFilter: reqWardId || null
    };
  }

  // Candidate role: strict ownership lock
  if (roleLower === 'candidate') {
    const baseCandId = cleanStr(user.candidateId || user.userCode || user.userId || user.id);
    if (reqCandidateId && reqCandidateId !== 'All' && !isOwnCandidate(user, reqCandidateId)) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'TELEMETRY_CROSS_CANDIDATE_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqCandidateId, baseCandId }, ip: reqMeta.ip
      });
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_CANDIDATE_ACCESS',
        error: 'Forbidden: Candidates can only access Field Telemetry for their own campaign.'
      };
    }

    if (reqConstituency && reqConstituency !== 'All' && !isOwnConstituency(user, reqConstituency)) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'TELEMETRY_CROSS_CONSTITUENCY_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqConstituency, userConstituency: user.constituencyName }, ip: reqMeta.ip
      });
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_CONSTITUENCY_ACCESS',
        error: `Forbidden: Access denied to constituency '${reqConstituency}'. Multi-tenant isolation enforced.`
      };
    }

    const resolved = await resolveCanonicalCandidate(pool, baseCandId).catch(() => null);
    const canonicalCandId = resolved?.candidateId || resolveCanonicalCandidateId(baseCandId, user.email) || baseCandId;
    const ownershipIds = Array.from(new Set([baseCandId, canonicalCandId, ...(resolved?.allIdentifiers || [])].filter(Boolean)));

    if (reqCampaignId && reqCampaignId !== 'All') {
      const campRow = await lookupCampaignRow(reqCampaignId);
      let campOk = false;
      if (campRow) {
        campOk = await candidatesEquivalent(pool, canonicalCandId, campRow.candidate_id);
      } else if (reqCampaignId.toLowerCase().startsWith('camp-')) {
        const aliasCand = reqCampaignId.replace(/^camp-/i, '');
        campOk = await candidatesEquivalent(pool, canonicalCandId, aliasCand);
      }
      if (!campOk) {
        await logSecurityAudit(pool, {
          userId: user.userId, userEmail: user.email, role: user.role,
          action: 'TELEMETRY_CROSS_CAMPAIGN_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
          outcome: 'BLOCKED', details: { reqCampaignId, canonicalCandId }, ip: reqMeta.ip
        });
        return { ok: false, status: 403, code: 'FORBIDDEN_CAMPAIGN_ACCESS', error: 'Forbidden: Cross-campaign telemetry access denied.' };
      }
    }

    const es = await resolveAuthoritativeCandidateElectoralScope(pool, canonicalCandId);
    const acIds = es?.success
      ? Array.from(new Set((es.validWards || []).map(w => Number(w.ac_id)).concat((es.validBooths || []).map(b => Number(b.ac_id))).filter(Number.isFinite)))
      : [];

    if (reqAcId && /^\d+$/.test(reqAcId) && acIds.length > 0 && !acIds.includes(parseInt(reqAcId, 10))) {
      return { ok: false, status: 403, code: 'FORBIDDEN_CONSTITUENCY_ACCESS', error: 'Forbidden: Requested assembly segment is outside your campaign scope.' };
    }

    if (reqWardId && es?.validWards?.length > 0) {
      const validWardIds = new Set(es.validWards.map(w => String(w.id)));
      const normalizedWardParam = reqWardId.replace(/^ward-/i, '');
      if (!validWardIds.has(normalizedWardParam) && !validWardIds.has(reqWardId)) {
        return { ok: false, status: 403, code: 'FORBIDDEN_WARD_ACCESS', error: 'Forbidden: Requested ward is outside your campaign scope.' };
      }
    }

    const constName = es?.constituencyName || user.constituencyName || '';
    return {
      ok: true,
      role: 'candidate',
      isSuperAdmin: false,
      isLockedScope: true,
      ownershipIds,
      acIds,
      pcIds: [],
      constituencyNames: [constName].filter(Boolean),
      activeAssignments: [],
      campaignId: user.campaignId || null,
      candidateId: canonicalCandId,
      candidateName: es?.candidateName || user.candidateName || user.name || '',
      constituencyName: constName || 'Assigned Constituency',
      operationalScopeLabel: constName ? `${constName} (Candidate Scope)` : 'Candidate Campaign Scope',
      wardIdFilter: reqWardId || null
    };
  }

  // Campaign Manager role: strict active assignment + candidate + campaign + operational scope
  const mgrCtx = await resolveStrictManagerContext(pool, user);
  if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) {
    await logSecurityAudit(pool, {
      userId: user.userId, userEmail: user.email, role: user.role,
      action: 'CM_TELEMETRY_NO_ACTIVE_ASSIGNMENT', resource: reqMeta.originalUrl || '/api/field-telemetry',
      outcome: 'BLOCKED', details: { disabled: mgrCtx.managerAccountDisabled }, ip: reqMeta.ip
    });
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT',
      error: 'Forbidden: Active Campaign Manager assignment required to access Field Telemetry.'
    };
  }

  if (reqManagerId && !mgrCtx.possibleManagerIds.includes(reqManagerId)) {
    await logSecurityAudit(pool, {
      userId: user.userId, userEmail: user.email, role: user.role,
      action: 'CM_CROSS_MANAGER_TELEMETRY_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
      outcome: 'BLOCKED', details: { reqManagerId, possibleManagerIds: mgrCtx.possibleManagerIds }, ip: reqMeta.ip
    });
    return { ok: false, status: 403, code: 'FORBIDDEN_MANAGER_ACCESS', error: 'Forbidden: Cannot access another Campaign Manager\'s telemetry.' };
  }

  // Resolve all owned candidate aliases across active assignments
  const ownershipSet = new Set();
  const acIdSet = new Set();
  const constSet = new Set();

  for (const asg of mgrCtx.activeAssignments) {
    if (asg.candidate_id) {
      ownershipSet.add(String(asg.candidate_id));
      const resolved = await resolveCanonicalCandidate(pool, asg.candidate_id).catch(() => null);
      if (resolved) {
        ownershipSet.add(resolved.candidateId);
        (resolved.allIdentifiers || []).forEach(id => ownershipSet.add(String(id)));
      }
      const es = await resolveAuthoritativeCandidateElectoralScope(pool, resolved?.candidateId || asg.candidate_id);
      if (es?.success) {
        (es.validWards || []).forEach(w => { if (w.ac_id) acIdSet.add(Number(w.ac_id)); });
        (es.validBooths || []).forEach(b => { if (b.ac_id) acIdSet.add(Number(b.ac_id)); });
        if (es.constituencyName) constSet.add(es.constituencyName);
      }
    }
    if (asg.constituency_name) constSet.add(asg.constituency_name);
    if (asg.constituency_id && /^\d+$/.test(String(asg.constituency_id))) {
      acIdSet.add(Number(asg.constituency_id));
    }
  }

  const ownershipIds = Array.from(ownershipSet);
  const acIds = Array.from(acIdSet).filter(Number.isFinite);
  const constituencyNames = Array.from(constSet).filter(Boolean);

  // Verify spoofed candidateId / campaignId / constituency
  if (reqCandidateId && reqCandidateId !== 'All') {
    const okCand = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, reqCandidateId)));
    if (!okCand.some(Boolean)) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'CM_CROSS_CANDIDATE_TELEMETRY_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqCandidateId, ownedCandidateIds: mgrCtx.ownedCandidateIds }, ip: reqMeta.ip
      });
      return { ok: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', error: 'Forbidden: Cross-candidate telemetry access denied.' };
    }
  }

  if (reqCampaignId && reqCampaignId !== 'All') {
    const campRow = await lookupCampaignRow(reqCampaignId);
    let campOk = false;
    if (campRow) {
      const candMatches = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, campRow.candidate_id)));
      const explicitAsgCamp = mgrCtx.activeAssignments.some(a => !a.campaign_id || String(a.campaign_id) === String(campRow.id) || String(a.campaign_id).toLowerCase() === String(campRow.campaign_code || '').toLowerCase());
      campOk = candMatches.some(Boolean) && explicitAsgCamp;
    } else if (reqCampaignId.toLowerCase().startsWith('camp-')) {
      const aliasCand = reqCampaignId.replace(/^camp-/i, '');
      const candMatches = await Promise.all(mgrCtx.ownedCandidateIds.map(c => candidatesEquivalent(pool, c, aliasCand)));
      campOk = candMatches.some(Boolean);
    }
    if (!campOk) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'CM_CROSS_CAMPAIGN_TELEMETRY_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqCampaignId }, ip: reqMeta.ip
      });
      return { ok: false, status: 403, code: 'FORBIDDEN_CAMPAIGN_ACCESS', error: 'Forbidden: Campaign is outside active manager assignment.' };
    }
  }

  if (reqConstituency && reqConstituency !== 'All') {
    const normReq = normalizeConstituencyToken(reqConstituency);
    const constMatch = constituencyNames.some(c => {
      const nc = normalizeConstituencyToken(c);
      return nc && normReq && (nc === normReq || nc.includes(normReq) || normReq.includes(nc));
    });
    if (!constMatch) {
      await logSecurityAudit(pool, {
        userId: user.userId, userEmail: user.email, role: user.role,
        action: 'CM_CROSS_CONSTITUENCY_TELEMETRY_DENIED', resource: reqMeta.originalUrl || '/api/field-telemetry',
        outcome: 'BLOCKED', details: { reqConstituency, constituencyNames }, ip: reqMeta.ip
      });
      return { ok: false, status: 403, code: 'FORBIDDEN_CONSTITUENCY_ACCESS', error: 'Forbidden: Constituency is outside active manager assignment.' };
    }
  }

  const primaryAsg = mgrCtx.activeAssignments[0];
  const scopeLabel = primaryAsg?.operational_scope_label || primaryAsg?.operational_scope || constituencyNames[0] || 'Assigned Operational Scope';

  return {
    ok: true,
    role: 'campaign_manager',
    isSuperAdmin: false,
    isLockedScope: true,
    mgrCtx,
    ownershipIds,
    acIds,
    pcIds: [],
    constituencyNames,
    activeAssignments: mgrCtx.activeAssignments,
    campaignId: primaryAsg?.campaign_id ? String(primaryAsg.campaign_id) : null,
    candidateId: mgrCtx.ownedCandidateIds[0] || null,
    candidateName: primaryAsg?.candidate_name || '',
    constituencyName: constituencyNames[0] || 'Assigned Scope',
    operationalScopeLabel: `${constituencyNames[0] || 'Assigned'} • ${scopeLabel}`,
    wardIdFilter: reqWardId || null
  };
}

/**
 * Checks whether a Campaign Manager's active assignment(s) cover a given ward or booth.
 */
function cmCoversScopedGeography(activeAssignments, geoObj, { singleAcCandidate = false } = {}) {
  if (!Array.isArray(activeAssignments) || activeAssignments.length === 0) return true;
  return activeAssignments.some(asg => {
    const lowerScope = cleanStr(asg?.operational_scope).toLowerCase();
    const combined = `${cleanStr(asg?.operational_scope)} ${cleanStr(asg?.operational_scope_label)} ${cleanStr(asg?.operational_scope_details)}`.toLowerCase();
    const isApexNoSub = ['pc_apex', 'pc', 'constituency', 'constituency scope'].includes(lowerScope)
      && !/\b(ward|booth|zone|sector)\b/.test(combined);
    if (isApexNoSub && singleAcCandidate) return true;
    return operationalScopeCoversTask(asg, geoObj);
  });
}

const DATASET_CACHE_TTL_MS = 5000;
const _datasetCache = new Map();
const _inFlightDatasets = new Map();

function buildDatasetCacheKey(scope, timeWindow) {
  return JSON.stringify({
    role: scope.role || '',
    isSuperAdmin: Boolean(scope.isSuperAdmin),
    ownershipIds: [...(scope.ownershipIds || [])].map(String).sort(),
    acIds: [...(scope.acIds || [])].map(Number).sort((a, b) => a - b),
    constituencyNames: [...(scope.constituencyNames || [])].map(String).sort(),
    mgrScopes: (scope.activeAssignments || []).map(a => `${a.id}:${a.operational_scope || ''}:${a.operational_scope_details || ''}`).sort(),
    candidateId: scope.candidateId || null,
    campaignId: scope.campaignId || null,
    timeWindow: String(timeWindow || 'campaign').toLowerCase()
  });
}

export function invalidateFieldTelemetryCache() {
  _datasetCache.clear();
}

/**
 * Builds the authoritative, deduplicated, strictly AC/constituency-scoped Field Telemetry dataset
 * directly from PostgreSQL (with strict tenant-keyed single-flight + short TTL cache). Zero mock data.
 */
export async function buildAuthorizedTelemetryDataset(pool, scope, filters = {}) {
  const timeWindow = filters.timeWindow || 'campaign';
  const cacheKey = buildDatasetCacheKey(scope, timeWindow);

  if (!filters.bypassCache) {
    const cached = _datasetCache.get(cacheKey);
    if (cached && (Date.now() - cached.ts) < DATASET_CACHE_TTL_MS) {
      return cached.data;
    }
    const existingFlight = _inFlightDatasets.get(cacheKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const flight = _buildAuthorizedTelemetryDatasetUncached(pool, scope, { ...filters, timeWindow })
    .then(data => {
      if (_datasetCache.size >= 50) {
        const oldestKey = _datasetCache.keys().next().value;
        if (oldestKey !== undefined) _datasetCache.delete(oldestKey);
      }
      _datasetCache.set(cacheKey, { ts: Date.now(), data });
      _inFlightDatasets.delete(cacheKey);
      return data;
    })
    .catch(err => {
      _inFlightDatasets.delete(cacheKey);
      throw err;
    });

  _inFlightDatasets.set(cacheKey, flight);
  return flight;
}

async function _buildAuthorizedTelemetryDatasetUncached(pool, scope, filters = {}) {
  const { timeWindow = 'campaign' } = filters;

  const whereWards = [];
  const wardParams = [];

  if (scope.acIds && scope.acIds.length > 0) {
    wardParams.push(scope.acIds);
    whereWards.push(`w.ac_id = ANY($${wardParams.length}::int[])`);
  } else if (scope.constituencyNames && scope.constituencyNames.length > 0) {
    const cleanTokens = scope.constituencyNames.map(c => `%${normalizeConstituencyToken(c) || c}%`);
    wardParams.push(cleanTokens);
    whereWards.push(`(ac.name ILIKE ANY($${wardParams.length}::text[]) OR pc.name ILIKE ANY($${wardParams.length}::text[]))`);
  } else if (!scope.isSuperAdmin || scope.candidateId || scope.campaignId) {
    // Non-SuperAdmin OR SuperAdmin scoped to a candidate/campaign with no mapped ACs: fail-closed geography
    whereWards.push('FALSE');
  }

  const wardWhereSql = whereWards.length > 0 ? `WHERE ${whereWards.join(' AND ')}` : '';

  const [wardsRes, boothsRes] = await Promise.all([
    pool.query(`
      SELECT
        w.id,
        w.ward_code,
        w.ward_number,
        w.name,
        w.ac_id,
        w.total_voters,
        COALESCE(ac.name, '') AS ac_name,
        COALESCE(pc.name, '') AS pc_name
      FROM electoral_wards w
      LEFT JOIN electoral_acs ac ON w.ac_id = ac.id
      LEFT JOIN electoral_pcs pc ON ac.pc_id = pc.id
      ${wardWhereSql}
      ORDER BY w.ac_id ASC NULLS LAST, w.ward_number ASC NULLS LAST, w.id ASC;
    `, wardParams),
    pool.query(`
      SELECT
        eb.id,
        eb.booth_code,
        eb.booth_number,
        eb.name,
        eb.building_name,
        eb.ac_id,
        eb.ward_id,
        eb.latitude,
        eb.longitude,
        COALESCE(eb.total_voters, 0) AS total_electorate,
        COALESCE(eb.is_sensitive, false) AS is_sensitive,
        COALESCE(eb.is_model_booth, false) AS is_model_booth,
        eb.blo_name,
        eb.blo_phone,
        COALESCE(ac.name, '') AS ac_name,
        COALESCE(pc.name, '') AS pc_name,
        COALESCE(w.name, '') AS ward_name,
        COALESCE(w.ward_code, '') AS ward_code
      FROM electoral_booths eb
      LEFT JOIN electoral_acs ac ON eb.ac_id = ac.id
      LEFT JOIN electoral_pcs pc ON ac.pc_id = pc.id
      LEFT JOIN electoral_wards w ON eb.ward_id = w.id
      ${wardWhereSql.replace(/\bw\.ac_id\b/g, 'eb.ac_id')}
      ORDER BY eb.ac_id ASC NULLS LAST, eb.booth_number ASC NULLS LAST, eb.id ASC;
    `, wardParams)
  ]);

  let rawWards = wardsRes.rows || [];
  let rawBooths = boothsRes.rows || [];

  // Enforce CM narrower operational_scope (e.g. "Wards 1-4" or "Booth 12")
  const singleAcCandidate = Array.isArray(scope.acIds) && scope.acIds.length === 1;
  if (scope.role === 'campaign_manager' && scope.activeAssignments.length > 0) {
    rawWards = rawWards.filter(w =>
      cmCoversScopedGeography(scope.activeAssignments, {
        ac_name: w.ac_name,
        ward: w.ward_number ? `Ward ${w.ward_number} ${w.name || ''}`.trim() : w.name,
        operational_scope: w.ward_code
      }, { singleAcCandidate })
    );
    const allowedWardIds = new Set(rawWards.map(w => Number(w.id)));
    rawBooths = rawBooths.filter(b => {
      if (b.ward_id && allowedWardIds.has(Number(b.ward_id))) return true;
      return cmCoversScopedGeography(scope.activeAssignments, {
        ac_name: b.ac_name,
        ward: b.ward_name,
        assigned_booth: b.booth_number ? `Booth #${b.booth_number} ${b.name || ''}`.trim() : b.name,
        booth_code: b.booth_code
      }, { singleAcCandidate });
    });
  }

  // Fetch AC/Constituency-scoped voter sentiment & contact aggregates (NO cross-AC booth_number leak!)
  const voterWhere = [];
  const voterParams = [];
  if (scope.acIds && scope.acIds.length > 0 && rawBooths.length > 0) {
    const acNames = Array.from(new Set(rawBooths.map(b => normalizeConstituencyToken(b.ac_name)).filter(Boolean)));
    const pcNames = Array.from(new Set(rawBooths.map(b => normalizeConstituencyToken(b.pc_name)).filter(Boolean)));
    const tokens = Array.from(new Set([...acNames, ...pcNames, ...scope.constituencyNames.map(normalizeConstituencyToken)].filter(Boolean)))
      .map(t => `%${t}%`);
    if (tokens.length > 0) {
      voterParams.push(tokens);
      voterWhere.push(`(
        COALESCE(v.assembly_name, '') ILIKE ANY($1::text[])
        OR COALESCE(v.constituency_name, '') ILIKE ANY($1::text[])
        OR COALESCE(v.parliamentary_constituency, '') ILIKE ANY($1::text[])
      )`);
    } else {
      voterWhere.push('FALSE');
    }
  } else if (scope.constituencyNames && scope.constituencyNames.length > 0) {
    const tokens = scope.constituencyNames.map(c => `%${normalizeConstituencyToken(c) || c}%`);
    voterParams.push(tokens);
    voterWhere.push(`(
      COALESCE(v.assembly_name, '') ILIKE ANY($1::text[])
      OR COALESCE(v.constituency_name, '') ILIKE ANY($1::text[])
      OR COALESCE(v.parliamentary_constituency, '') ILIKE ANY($1::text[])
    )`);
  } else if (!scope.isSuperAdmin || scope.candidateId || scope.campaignId) {
    voterWhere.push('FALSE');
  }

  const voterRows = (await pool.query(`
    SELECT
      v.id,
      v.booth_number,
      v.booth_id,
      COALESCE(v.assembly_name, '') AS assembly_name,
      COALESCE(v.constituency_name, '') AS constituency_name,
      COALESCE(v.parliamentary_constituency, '') AS parliamentary_constituency,
      COALESCE(v.ward, '') AS ward,
      COALESCE(v.status_tag, '') AS status_tag,
      COALESCE(v.support_likelihood, '') AS support_likelihood,
      v.last_contacted_date,
      v.key_interests
    FROM voters v
    ${voterWhere.length > 0 ? `WHERE ${voterWhere.join(' AND ')}` : ''};
  `, voterParams).catch(e => { console.warn('[FieldTelemetry] voters query warning:', e.message); return { rows: [] }; })).rows || [];

  // Fetch scoped volunteers (active, not deleted)
  const volWhere = ['(v.is_deleted IS NULL OR v.is_deleted = false)'];
  const volParams = [];
  if (scope.ownershipIds && scope.ownershipIds.length > 0) {
    volParams.push(scope.ownershipIds);
    volWhere.push(`CAST(v.candidate_id AS TEXT) = ANY($${volParams.length}::text[])`);
  } else if (!scope.isSuperAdmin) {
    volWhere.push('FALSE');
  }

  const volRes = await pool.query(`
    SELECT
      v.id, v.user_id, v.candidate_id, v.campaign_id, v.name, v.phone, v.email,
      v.designation, v.role, v.ward, v.assigned_booth, v.assigned_booth_id, v.status
    FROM volunteers v
    WHERE ${volWhere.join(' AND ')}
    ORDER BY v.created_at DESC;
  `, volParams).catch(e => { console.warn('[FieldTelemetry] volunteers query warning:', e.message); return { rows: [] }; });

  let scopedVolunteersList = volRes.rows || [];
  if (scope.role === 'campaign_manager' && scope.activeAssignments.length > 0) {
    scopedVolunteersList = scopedVolunteersList.filter(v =>
      cmCoversScopedGeography(scope.activeAssignments, {
        ward: v.ward,
        assigned_booth: v.assigned_booth
      }, { singleAcCandidate })
    );
  }

  // Fetch scoped canvass_logs (respecting timeWindow)
  const timeCond = getTimeWindowClause(timeWindow);
  const canvassWhere = [timeCond];
  const canvassParams = [];
  if (scope.ownershipIds && scope.ownershipIds.length > 0) {
    canvassParams.push(scope.ownershipIds);
    canvassWhere.push(`(CAST(cl.candidate_id AS TEXT) = ANY($${canvassParams.length}::text[]) OR CAST(v.candidate_id AS TEXT) = ANY($${canvassParams.length}::text[]))`);
  } else if (!scope.isSuperAdmin) {
    canvassWhere.push('FALSE');
  }

  const canvassRes = await pool.query(`
    SELECT
      cl.id, cl.volunteer_id, cl.voter_id, cl.voter_name, cl.booth_number,
      cl.response_type, cl.sentiment_score, cl.key_issues, cl.notes,
      cl.latitude, cl.longitude, cl.gps_accuracy, cl.ward_name, cl.location_name,
      cl.candidate_id, cl.activity_timestamp, cl.created_at,
      COALESCE(v.name, 'Field Volunteer') AS volunteer_name,
      COALESCE(v.ward, '') AS volunteer_ward,
      COALESCE(v.assigned_booth, '') AS volunteer_booth
    FROM canvass_logs cl
    LEFT JOIN volunteers v ON (CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT) OR CAST(v.user_id AS TEXT) = CAST(cl.volunteer_id AS TEXT))
    WHERE ${canvassWhere.join(' AND ')}
    ORDER BY COALESCE(cl.activity_timestamp, cl.created_at) DESC
    LIMIT 500;
  `, canvassParams).catch(e => { console.warn('[FieldTelemetry] canvass_logs query warning:', e.message); return { rows: [] }; });

  let scopedCanvassLogs = canvassRes.rows || [];
  if (scope.role === 'campaign_manager' && scope.activeAssignments.length > 0) {
    scopedCanvassLogs = scopedCanvassLogs.filter(cl =>
      cmCoversScopedGeography(scope.activeAssignments, {
        ward: cl.ward_name || cl.volunteer_ward,
        assigned_booth: cl.location_name || cl.volunteer_booth || (cl.booth_number ? `Booth #${cl.booth_number}` : '')
      }, { singleAcCandidate })
    );
  }

  // Fetch telemetry rows + consent caps
  const caps = await getSchemaCapabilities(pool);
  const consentedResult = await fetchConsentedTelemetryMapStrict(pool, caps);
  const vtWhere = [];
  const vtParams = [];
  if (scope.ownershipIds && scope.ownershipIds.length > 0) {
    vtParams.push(scope.ownershipIds);
    vtWhere.push(`(CAST(vt.candidate_id AS TEXT) = ANY($1::text[]) OR CAST(v.candidate_id AS TEXT) = ANY($1::text[]))`);
  } else if (!scope.isSuperAdmin) {
    vtWhere.push('FALSE');
  }

  const vtRes = await pool.query(`
    SELECT
      vt.*,
      COALESCE(v.candidate_id, vt.candidate_id) AS resolved_candidate_id,
      COALESCE(v.name, vt.name, 'Field Volunteer') AS resolved_name,
      COALESCE(v.phone, vt.phone) AS resolved_phone,
      COALESCE(v.ward, vt.ward_name) AS resolved_ward,
      COALESCE(v.assigned_booth, vt.assigned_booth) AS resolved_booth,
      COALESCE(v.assigned_booth_id, vt.assigned_booth_id) AS resolved_booth_id,
      v.is_deleted
    FROM volunteer_telemetries vt
    LEFT JOIN volunteers v ON (
      CAST(v.id AS TEXT) = CAST(vt.volunteer_id AS TEXT)
      OR CAST(v.user_id AS TEXT) = CAST(vt.volunteer_id AS TEXT)
    )
    ${vtWhere.length > 0 ? `WHERE ${vtWhere.join(' AND ')}` : ''}
    ORDER BY COALESCE(vt.last_ping_at, vt.updated_at, vt.created_at) DESC;
  `, vtParams).catch(e => { console.warn('[FieldTelemetry] volunteer_telemetries query warning:', e.message); return { rows: [] }; });

  const validBeaconVolunteers = [];
  const seenTelemetryVols = new Set();

  for (const r of (vtRes.rows || [])) {
    if (r.is_deleted === true) continue;
    const volKey = cleanStr(r.volunteer_id || r.id);
    if (seenTelemetryVols.has(volKey)) continue;
    seenTelemetryVols.add(volKey);

    if (scope.role === 'campaign_manager' && scope.activeAssignments.length > 0) {
      const covered = cmCoversScopedGeography(scope.activeAssignments, {
        ward: r.resolved_ward,
        assigned_booth: r.resolved_booth
      }, { singleAcCandidate });
      if (!covered) continue;
    }

    const evalState = evaluateConsentAndTrackingState(r, caps);
    const gpsCheck = validateGpsCoordinates(r.latitude, r.longitude, r.gps_accuracy);
    const lastPingAt = r.last_ping_at || r.updated_at || null;
    const freshness = classifyTrackingFreshness({
      lastPingAt,
      trackingState: evalState.trackingState,
      isOnline: evalState.consentGranted && evalState.trackingState === 'active'
    });

    // Respect consent strictly: only expose coordinates when consentGranted && trackingState === 'active'
    if (consentedResult.schemaReady && evalState.consentGranted && evalState.trackingState === 'active' && gpsCheck.provided && gpsCheck.valid) {
      validBeaconVolunteers.push({
        id: r.id,
        volunteerId: r.volunteer_id,
        volunteerName: r.resolved_name,
        name: r.resolved_name,
        phone: r.resolved_phone || null,
        wardId: r.ward_id || null,
        wardName: r.resolved_ward || 'Assigned Ward',
        assignedBoothId: r.resolved_booth_id || null,
        assignedBooth: r.resolved_booth || null,
        actionType: r.action_type || 'Field Canvassing',
        consentGranted: true,
        status: freshness.statusLabel,
        trackingState: evalState.trackingState,
        isLive: freshness.isLive,
        isStale: freshness.isStale,
        ageSeconds: freshness.ageSeconds,
        latitude: gpsCheck.lat,
        longitude: gpsCheck.lng,
        accuracy: gpsCheck.accuracy,
        speedKmh: r.speed_kmh !== null && r.speed_kmh !== undefined ? Number(r.speed_kmh) : null,
        speedPerHour: Number(r.doors_knocked || 0) > 0 ? Math.round(Number(r.doors_knocked) / Math.max(1, Number(r.total_duration_minutes || 60) / 60)) : 0,
        batteryLevel: r.battery_level !== null && r.battery_level !== undefined ? Number(r.battery_level) : null,
        doorsKnocked: Number(r.doors_knocked || 0),
        todayInteractions: Number(r.voters_surveyed || r.doors_knocked || 0),
        lastPing: lastPingAt ? new Date(lastPingAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
        capturedAt: lastPingAt ? new Date(lastPingAt).toISOString() : null,
        candidateId: r.resolved_candidate_id || null
      });
    }
  }

  // Pre-index voters, volunteers, beacons, and canvass logs into O(1) Maps so 1,800+ wards / 3,700+ booths aggregate in milliseconds
  const votersByBoothNum = new Map();
  for (const v of voterRows) {
    const vBoothNum = extractBoothNum(v.booth_number ?? v.booth_id);
    if (vBoothNum !== null) {
      let arr = votersByBoothNum.get(vBoothNum);
      if (!arr) { arr = []; votersByBoothNum.set(vBoothNum, arr); }
      arr.push(v);
    }
  }

  const logsByBoothNum = new Map();
  const logsByWardLower = new Map();
  for (const cl of scopedCanvassLogs) {
    const wardLow = cleanStr(cl.ward_name || cl.volunteer_ward).toLowerCase();
    const boothNum = cl.booth_number !== null && cl.booth_number !== undefined ? Number(cl.booth_number) : null;
    const entry = { cl, wardLow, boothNum };
    if (boothNum !== null && Number.isFinite(boothNum)) {
      let arr = logsByBoothNum.get(boothNum);
      if (!arr) { arr = []; logsByBoothNum.set(boothNum, arr); }
      arr.push(entry);
    }
    if (wardLow) {
      let arr = logsByWardLower.get(wardLow);
      if (!arr) { arr = []; logsByWardLower.set(wardLow, arr); }
      arr.push(entry);
    }
  }

  const volsByBoothId = new Map();
  const volsByBoothNum = new Map();
  const volsByWardToken = new Map();
  for (const vol of scopedVolunteersList) {
    const volBoothId = cleanStr(vol.assigned_booth_id);
    const volBoothStr = cleanStr(vol.assigned_booth).toLowerCase();
    const volWardLow = cleanStr(vol.ward).toLowerCase();
    const volBoothNum = extractBoothNum(vol.assigned_booth);
    const entry = { vol, volBoothId, volBoothStr, volWardLow, volBoothNum };
    if (volBoothId) {
      let arr = volsByBoothId.get(volBoothId.toLowerCase());
      if (!arr) { arr = []; volsByBoothId.set(volBoothId.toLowerCase(), arr); }
      arr.push(entry);
    }
    if (volBoothNum !== null) {
      let arr = volsByBoothNum.get(volBoothNum);
      if (!arr) { arr = []; volsByBoothNum.set(volBoothNum, arr); }
      arr.push(entry);
    }
    if (volWardLow) {
      const tokens = new Set(volWardLow.split(/[^a-z0-9]+/).filter(t => t.length >= 3));
      for (const tok of tokens) {
        let arr = volsByWardToken.get(tok);
        if (!arr) { arr = []; volsByWardToken.set(tok, arr); }
        arr.push(entry);
      }
    }
  }

  const beaconsByWardToken = new Map();
  for (const bv of validBeaconVolunteers) {
    const bw = cleanStr(bv.wardName).toLowerCase();
    if (!bw) continue;
    const tokens = new Set(bw.split(/[^a-z0-9]+/).filter(t => t.length >= 3));
    for (const tok of tokens) {
      let arr = beaconsByWardToken.get(tok);
      if (!arr) { arr = []; beaconsByWardToken.set(tok, arr); }
      arr.push({ bv, bw });
    }
  }

  // Helper: check if a voter row belongs to a booth's AC/PC
  function voterBelongsToBoothAc(voter, booth) {
    const bAc = normalizeConstituencyToken(booth.ac_name);
    const bPc = normalizeConstituencyToken(booth.pc_name);
    const vAc = normalizeConstituencyToken(voter.assembly_name);
    const vConst = normalizeConstituencyToken(voter.constituency_name);
    const vPc = normalizeConstituencyToken(voter.parliamentary_constituency);

    if (bAc && vAc) {
      return vAc === bAc || vAc.includes(bAc) || bAc.includes(vAc);
    }
    if (bAc && vConst) {
      return vConst === bAc || vConst.includes(bAc) || bAc.includes(vConst);
    }
    if (bPc && vPc) {
      return vPc === bPc || vPc.includes(bPc) || bPc.includes(vPc);
    }
    if (bAc && (vAc || vConst || vPc)) return false;
    return true;
  }

  // Build formatted booths
  const mappedBooths = rawBooths.map(b => {
    const numKey = Number(b.booth_number);
    const candidateVoters = Number.isFinite(numKey) ? (votersByBoothNum.get(numKey) || []) : [];
    const boothVoters = candidateVoters.filter(v => voterBelongsToBoothAc(v, b));
    let supporters = 0, undecided = 0, opposition = 0;
    const issueFreq = new Map();

    for (const v of boothVoters) {
      const st = `${v.status_tag} ${v.support_likelihood}`.toLowerCase();
      if (st.includes('supporter') || st.includes('favor') || st.includes('committed')) supporters++;
      else if (st.includes('opposition') || st.includes('against') || st.includes('rival')) opposition++;
      else undecided++;

      if (Array.isArray(v.key_interests)) {
        for (const item of v.key_interests) {
          const clean = cleanStr(item);
          if (clean) issueFreq.set(clean, (issueFreq.get(clean) || 0) + 1);
        }
      }
    }

    const bCode = cleanStr(b.booth_code).toLowerCase();
    const bName = cleanStr(b.name).toLowerCase();
    const bWardLow = cleanStr(b.ward_name).toLowerCase();
    const candVolSet = new Set([
      ...(volsByBoothId.get(String(b.id).toLowerCase()) || []),
      ...(bCode ? (volsByBoothId.get(bCode) || []) : []),
      ...(Number.isFinite(numKey) ? (volsByBoothNum.get(numKey) || []) : [])
    ]);
    const boothVols = [];
    for (const entry of candVolSet) {
      const { vol, volBoothId, volBoothStr, volWardLow } = entry;
      if (volBoothId && (volBoothId === String(b.id) || volBoothId.toLowerCase() === bCode)) {
        boothVols.push(vol);
        continue;
      }
      if (volBoothStr && (volBoothStr === bCode || volBoothStr === bName || volBoothStr.includes(`#${b.booth_number}`) || volBoothStr.includes(`booth ${b.booth_number}`))) {
        if (volWardLow && bWardLow) {
          if (volWardLow.includes(bWardLow) || bWardLow.includes(volWardLow)) boothVols.push(vol);
        } else {
          boothVols.push(vol);
        }
      }
    }

    const candBoothLogs = Number.isFinite(numKey) ? (logsByBoothNum.get(numKey) || []) : [];
    const boothLogs = [];
    for (const { cl, wardLow } of candBoothLogs) {
      if (wardLow && bWardLow) {
        if (wardLow.includes(bWardLow) || bWardLow.includes(wardLow)) boothLogs.push(cl);
      } else {
        boothLogs.push(cl);
      }
    }

    const totalElectorate = Number(b.total_electorate) > 0 ? Number(b.total_electorate) : boothVoters.length;
    const rawContacted = Math.max(boothVoters.length, boothLogs.length);
    const contactedVoters = totalElectorate > 0 ? Math.min(totalElectorate, rawContacted) : rawContacted;
    const coveragePct = totalElectorate > 0 ? clampPct((contactedVoters / totalElectorate) * 100, 1) : 0;
    const sampleTotal = supporters + undecided + opposition;
    const supporterPct = sampleTotal > 0 ? clampPct((supporters / sampleTotal) * 100, 0) : 0;

    const lat = Number(b.latitude);
    const lng = Number(b.longitude);
    const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001);

    const doorsKnocked = boothLogs.filter(l => !String(l.response_type || '').toLowerCase().includes('call')).length;
    const callsMade = boothLogs.filter(l => String(l.response_type || '').toLowerCase().includes('call')).length;

    return {
      id: `booth-${b.id}`,
      dbId: b.id,
      code: b.booth_code || `BTH-${b.booth_number}`,
      number: b.booth_number,
      name: b.name || `Booth #${b.booth_number}`,
      buildingName: b.building_name || b.name || '',
      acId: b.ac_id,
      acName: b.ac_name || '',
      wardId: b.ward_id ? `ward-${b.ward_id}` : null,
      wardDbId: b.ward_id || null,
      wardName: b.ward_name || 'Unassigned Ward',
      totalElectorate,
      registeredVoters: totalElectorate,
      registeredInDb: boothVoters.length,
      contactedVoters,
      supporters,
      undecided,
      opposition,
      supporterPct,
      coveragePct,
      volunteerCount: boothVols.length,
      assignedVolunteers: boothVols.map(v => v.name).filter(Boolean),
      assignedVolunteerIds: boothVols.map(v => String(v.id)),
      doorsKnocked,
      callsMade,
      isCritical: Boolean(b.is_sensitive),
      reason: b.is_sensitive ? 'Sensitive Polling Station' : '',
      latitude: hasValidCoords ? lat : null,
      longitude: hasValidCoords ? lng : null,
      hasValidCoords,
      coverageStatus: coveragePct >= 65 ? 'Green' : coveragePct >= 30 ? 'Yellow' : 'Red',
      issueFreq
    };
  });

  // Group into unique wards keyed strictly by electoral_wards.id (`ward-${w.id}`)
  const wardMap = new Map();

  for (const w of rawWards) {
    const key = `ward-${w.id}`;
    wardMap.set(key, {
      id: key,
      dbId: w.id,
      code: w.ward_code || `W-${String(w.ward_number || w.id).padStart(2, '0')}`,
      wardNumber: w.ward_number || 0,
      name: w.name || `Ward #${w.ward_number || w.id}`,
      acId: w.ac_id,
      acName: w.ac_name || '',
      pcName: w.pc_name || '',
      electoralWardTotal: Number(w.total_voters || 0),
      booths: [],
      issueFreq: new Map()
    });
  }

  // Handle booths belonging to wards not in rawWards (only if ward_id is null or unassigned)
  for (const b of mappedBooths) {
    const key = b.wardId || `ward-ac-${b.acId || '0'}-unassigned`;
    if (!wardMap.has(key)) {
      wardMap.set(key, {
        id: key,
        dbId: b.wardDbId || null,
        code: b.wardId ? `W-${b.wardDbId}` : `AC-${b.acId || 'GEN'}`,
        wardNumber: 999,
        name: b.wardName || `${b.acName || 'Constituency'} Sector`,
        acId: b.ac_id,
        acName: b.acName || '',
        pcName: '',
        electoralWardTotal: 0,
        booths: [],
        issueFreq: new Map()
      });
    }
    const wEntry = wardMap.get(key);
    wEntry.booths.push(b);
    b.issueFreq.forEach((cnt, issue) => {
      wEntry.issueFreq.set(issue, (wEntry.issueFreq.get(issue) || 0) + cnt);
    });
  }

  const mappedWards = [];
  for (const w of wardMap.values()) {
    const boothElectorateSum = w.booths.reduce((acc, b) => acc + (b.totalElectorate || 0), 0);
    const totalVoters = boothElectorateSum > 0 ? boothElectorateSum : w.electoralWardTotal;

    const rawContacted = w.booths.reduce((acc, b) => acc + (b.contactedVoters || 0), 0);
    const supporterCount = w.booths.reduce((acc, b) => acc + (b.supporters || 0), 0);
    const undecidedCount = w.booths.reduce((acc, b) => acc + (b.undecided || 0), 0);
    const oppositionCount = w.booths.reduce((acc, b) => acc + (b.opposition || 0), 0);

    const contactedVoters = totalVoters > 0 ? Math.min(totalVoters, rawContacted) : rawContacted;
    const coverageRate = totalVoters > 0 ? clampPct((contactedVoters / totalVoters) * 100, 1) : 0;
    const sampleTotal = supporterCount + undecidedCount + oppositionCount;
    const supportRate = sampleTotal > 0 ? clampPct((supporterCount / sampleTotal) * 100, 0) : 0;

    // Volunteers matching this ward via token index + booth assignment
    const wardVolIds = new Set();
    const wNameNorm = cleanStr(w.name).toLowerCase();
    const wTokens = wNameNorm ? wNameNorm.split(/[^a-z0-9]+/).filter(t => t.length >= 3) : [];
    const candVolEntries = new Set();
    for (const tok of wTokens) {
      for (const entry of (volsByWardToken.get(tok) || [])) candVolEntries.add(entry);
    }
    for (const { vol, volWardLow } of candVolEntries) {
      if (volWardLow && wNameNorm && (volWardLow === wNameNorm || volWardLow.includes(wNameNorm) || wNameNorm.includes(volWardLow))) {
        wardVolIds.add(String(vol.id));
      }
    }
    for (const b of w.booths) {
      for (const vid of (b.assignedVolunteerIds || [])) {
        wardVolIds.add(vid);
      }
    }

    const activeVolunteers = wardVolIds.size;

    const candBeacons = new Set();
    for (const tok of wTokens) {
      for (const item of (beaconsByWardToken.get(tok) || [])) candBeacons.add(item);
    }
    let liveBeacons = 0;
    let telemetryDoorsSum = 0;
    for (const { bv, bw } of candBeacons) {
      if (bw && wNameNorm && (bw === wNameNorm || bw.includes(wNameNorm) || wNameNorm.includes(bw))) {
        if (bv.isLive) liveBeacons++;
        telemetryDoorsSum += (bv.doorsKnocked || 0);
      }
    }

    // Canvass logs / Doors knocked / Calls made in this ward
    const wardLogSet = new Set();
    if (wNameNorm) {
      for (const entry of (logsByWardLower.get(wNameNorm) || [])) wardLogSet.add(entry.cl);
    }
    for (const b of w.booths) {
      for (const entry of (logsByBoothNum.get(Number(b.number)) || [])) {
        if (!entry.wardLow || entry.wardLow === wNameNorm || (wNameNorm && (entry.wardLow.includes(wNameNorm) || wNameNorm.includes(entry.wardLow)))) {
          wardLogSet.add(entry.cl);
        }
      }
    }
    const wardLogs = Array.from(wardLogSet);

    const doorsKnockedFromLogs = wardLogs.filter(l => !String(l.response_type || '').toLowerCase().includes('call')).length;
    const callsMade = wardLogs.filter(l => String(l.response_type || '').toLowerCase().includes('call')).length;
    const doorsKnocked = Math.max(doorsKnockedFromLogs, telemetryDoorsSum);

    const latestTs = wardLogs[0]?.activity_timestamp || wardLogs[0]?.created_at || null;
    const lastInteractionTime = latestTs ? new Date(latestTs).toISOString() : null;

    // Tier classification (consistent across KPIs, Map & Matrix)
    const tier = (coverageRate >= 65 || (supportRate >= 65 && contactedVoters > 0 && coverageRate >= 30))
      ? 'hotspot'
      : (coverageRate < 30 || activeVolunteers === 0)
        ? 'coldspot'
        : 'moderate';

    const category = tier === 'hotspot' ? 'High-Activity Zone'
      : tier === 'coldspot' ? 'Low Coverage Area'
      : 'Moderate Engagement';

    const status = tier === 'hotspot' ? 'Optimal Engagement'
      : tier === 'coldspot' ? 'Critical Attention Needed'
      : 'Canvassing Underway';

    const engagementScore = clampPct(coverageRate * 0.6 + supportRate * 0.4, 0);

    // Derive centroid from real booth coordinates inside this ward
    const coordBooths = w.booths.filter(b => b.hasValidCoords);
    const avgLat = coordBooths.length > 0
      ? Number((coordBooths.reduce((acc, b) => acc + b.latitude, 0) / coordBooths.length).toFixed(6))
      : null;
    const avgLng = coordBooths.length > 0
      ? Number((coordBooths.reduce((acc, b) => acc + b.longitude, 0) / coordBooths.length).toFixed(6))
      : null;

    const topIssues = Array.from(w.issueFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([issue]) => issue);

    mappedWards.push({
      id: w.id,
      dbId: w.dbId,
      code: w.code,
      wardNumber: w.wardNumber,
      name: w.name,
      acId: w.acId,
      acName: w.acName,
      category,
      tier,
      status,
      totalVoters,
      contactedVoters,
      coverageRate,
      supporterCount,
      undecidedCount,
      oppositionCount,
      supportRate,
      activeVolunteers,
      liveBeacons,
      boothCount: w.booths.length,
      doorsKnocked,
      callsMade,
      engagementScore,
      topIssues,
      lastInteractionTime,
      geoCoords: avgLat !== null && avgLng !== null ? [avgLat, avgLng] : null,
      boundaryAvailable: coordBooths.length > 0
    });
  }

  // Interaction scatter points (ONLY logs with valid GPS) & Live Voter Interaction Stream
  const interactionPoints = [];
  const recentInteractions = scopedCanvassLogs.slice(0, 40).map(cl => {
    const lat = Number(cl.latitude);
    const lng = Number(cl.longitude);
    const hasGps = Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001);
    if (hasGps) {
      interactionPoints.push({
        id: `ipt-${cl.id}`,
        latitude: lat,
        longitude: lng,
        volunteerName: cl.volunteer_name,
        voterName: cl.voter_name || 'Voter Contact',
        sentiment: cl.response_type || 'Canvassed',
        timestamp: cl.activity_timestamp || cl.created_at
      });
    }
    const resp = cleanStr(cl.response_type || 'Contacted');
    const sentiment = resp.toLowerCase().includes('support') ? 'Supporter'
      : resp.toLowerCase().includes('oppos') ? 'Opposition'
      : resp.toLowerCase().includes('undecided') ? 'Undecided'
      : resp;

    return {
      id: String(cl.id),
      type: String(cl.response_type || '').toLowerCase().includes('call') ? 'call' : 'doorstep',
      volunteerName: cl.volunteer_name || 'Field Volunteer',
      voterName: cl.voter_name || `Booth #${cl.booth_number || '-'} Voter`,
      wardName: cl.ward_name || cl.volunteer_ward || (cl.booth_number ? `Booth #${cl.booth_number}` : 'Assigned Sector'),
      sentiment,
      notes: sanitizePlainText(cl.notes || ''),
      time: (cl.activity_timestamp || cl.created_at)
        ? new Date(cl.activity_timestamp || cl.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '',
      timestamp: cl.activity_timestamp || cl.created_at || null
    };
  });

  const mappedBoothsCount = mappedBooths.filter(b => b.hasValidCoords).length;
  const unmappedBoothsCount = mappedBooths.length - mappedBoothsCount;
  const mappedWardsCount = mappedWards.filter(w => w.geoCoords !== null).length;
  const hasAnyCoordinates = mappedBoothsCount > 0 || mappedWardsCount > 0 || validBeaconVolunteers.length > 0 || interactionPoints.length > 0;

  // Determine most recent timestamp across telemetry & canvass logs
  const timestamps = [
    ...validBeaconVolunteers.map(v => v.capturedAt),
    ...recentInteractions.map(r => r.timestamp)
  ].filter(Boolean).map(t => new Date(t).getTime()).filter(Number.isFinite);

  const lastUpdatedAt = timestamps.length > 0 ? new Date(Math.max(...timestamps)).toISOString() : null;

  return {
    wards: mappedWards,
    booths: mappedBooths.map(({ issueFreq, ...rest }) => rest),
    volunteers: validBeaconVolunteers,
    eligibleVolunteers: scopedVolunteersList.map(v => ({
      id: String(v.id),
      userId: v.user_id || null,
      name: v.name,
      ward: v.ward || '',
      assignedBooth: v.assigned_booth || '',
      assignedBoothId: v.assigned_booth_id || null,
      status: v.status || 'active',
      candidateId: v.candidate_id || null
    })),
    recentInteractions,
    interactionPoints,
    lastUpdatedAt,
    geoCoverage: {
      mappedBoothsCount,
      unmappedBoothsCount,
      mappedWardsCount,
      hasAnyCoordinates
    }
  };
}

function filterAndSortWards(wards = [], { search = '', engagementTier = 'all', sortBy = 'default', sortDir = 'asc' } = {}) {
  const q = cleanStr(search).toLowerCase();

  // First filter by search only (so tierCounts reflect search/campaign/constituency accurately)
  const searchMatched = q
    ? wards.filter(w =>
        cleanStr(w.name).toLowerCase().includes(q) ||
        cleanStr(w.code).toLowerCase().includes(q) ||
        cleanStr(w.acName).toLowerCase().includes(q) ||
        (w.topIssues || []).some(i => cleanStr(i).toLowerCase().includes(q))
      )
    : wards;

  const tierCounts = {
    all: searchMatched.length,
    hotspot: searchMatched.filter(w => w.tier === 'hotspot').length,
    moderate: searchMatched.filter(w => w.tier === 'moderate').length,
    coldspot: searchMatched.filter(w => w.tier === 'coldspot').length
  };

  const tierNorm = cleanStr(engagementTier).toLowerCase();
  const tierFiltered = (!tierNorm || tierNorm === 'all')
    ? searchMatched
    : searchMatched.filter(w => w.tier === tierNorm);

  const dir = cleanStr(sortDir).toLowerCase() === 'desc' ? -1 : 1;
  const sorted = [...tierFiltered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case 'coverageRate':
        cmp = (a.coverageRate - b.coverageRate) * dir;
        break;
      case 'supportRate':
        cmp = (a.supportRate - b.supportRate) * dir;
        break;
      case 'activeVolunteers':
        cmp = (a.activeVolunteers - b.activeVolunteers) * dir;
        break;
      case 'doorsKnocked':
        cmp = (a.doorsKnocked - b.doorsKnocked) * dir;
        break;
      case 'engagementScore':
        cmp = (a.engagementScore - b.engagementScore) * dir;
        break;
      case 'name':
        cmp = cleanStr(a.name).localeCompare(cleanStr(b.name)) * dir;
        break;
      default:
        cmp = ((a.acId || 0) - (b.acId || 0)) || ((a.wardNumber || 0) - (b.wardNumber || 0));
        break;
    }
    if (cmp !== 0) return cmp;
    // Strict deterministic tie-breaker by unique ward ID
    return cleanStr(a.id).localeCompare(cleanStr(b.id));
  });

  return { rows: sorted, tierCounts };
}

export function registerFieldTelemetryRoutes(app, { getDbPool }) {
  // 1. GET /api/field-telemetry/summary
  app.get('/api/field-telemetry/summary', requireAuth, async (req, res) => {
    try {
      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const scope = await resolveTelemetryScope(pool, req.user, req.query, {
        originalUrl: req.originalUrl,
        ip: req.ip
      });
      if (!scope.ok) {
        return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      }

      const dataset = await buildAuthorizedTelemetryDataset(pool, scope, {
        timeWindow: req.query.timeWindow || 'campaign'
      });

      const { wards, volunteers, eligibleVolunteers, recentInteractions, lastUpdatedAt, geoCoverage } = dataset;

      // Aggregate KPIs cleanly across unique authorized wards (ZERO double-counting with booths!)
      const totalRegisteredVoters = wards.reduce((acc, w) => acc + (w.totalVoters || 0), 0);
      const rawContacted = wards.reduce((acc, w) => acc + (w.contactedVoters || 0), 0);
      const totalContactedVoters = totalRegisteredVoters > 0 ? Math.min(totalRegisteredVoters, rawContacted) : rawContacted;
      const overallCoverageRate = totalRegisteredVoters > 0 ? clampPct((totalContactedVoters / totalRegisteredVoters) * 100, 1) : 0;

      const totalSupporters = wards.reduce((acc, w) => acc + (w.supporterCount || 0), 0);
      const totalUndecided = wards.reduce((acc, w) => acc + (w.undecidedCount || 0), 0);
      const totalOpposition = wards.reduce((acc, w) => acc + (w.oppositionCount || 0), 0);
      const sentimentSample = totalSupporters + totalUndecided + totalOpposition;
      const overallSupportRate = sentimentSample > 0 ? clampPct((totalSupporters / sentimentSample) * 100, 1) : 0;

      const totalDoorsKnocked = wards.reduce((acc, w) => acc + (w.doorsKnocked || 0), 0);
      const totalCallsMade = wards.reduce((acc, w) => acc + (w.callsMade || 0), 0);

      const liveBeaconsCount = volunteers.filter(v => v.isLive).length;
      const staleBeaconsCount = volunteers.filter(v => v.isStale).length;

      const hotspotsCount = wards.filter(w => w.tier === 'hotspot').length;
      const moderateCount = wards.filter(w => w.tier === 'moderate').length;
      const coldspotsCount = wards.filter(w => w.tier === 'coldspot').length;

      // Dynamic evidence-backed tactical recommendations derived strictly from real DB wards
      const tacticalRecommendations = [];
      const coldWards = [...wards].filter(w => w.tier === 'coldspot').sort((a, b) => a.coverageRate - b.coverageRate);
      const surplusWards = [...wards].filter(w => w.activeVolunteers >= 2 && w.coverageRate >= 60).sort((a, b) => b.activeVolunteers - a.activeVolunteers);

      if (coldWards.length > 0 && surplusWards.length > 0) {
        const donor = surplusWards[0];
        const target = coldWards[0];
        const shiftCount = Math.max(1, Math.min(4, Math.floor(donor.activeVolunteers / 2)));
        tacticalRecommendations.push({
          id: `rec-${donor.id}-${target.id}`,
          title: 'Coldspot Volunteer Rebalancing',
          urgency: 'HIGH',
          donorWardId: donor.id,
          donorWard: donor.name,
          donorCode: donor.code,
          recipientWardId: target.id,
          recipientWard: target.name,
          recipientCode: target.code,
          volunteersToMove: shiftCount,
          rationale: `${target.name} (${target.code}) currently has ${target.coverageRate}% voter coverage and ${target.activeVolunteers} assigned volunteers. Shifting ${shiftCount} volunteer(s) from ${donor.name} (${donor.coverageRate}% coverage, ${donor.activeVolunteers} active) targets the lowest-covered sector.`
        });
      } else if (coldWards.length > 0) {
        const target = coldWards[0];
        tacticalRecommendations.push({
          id: `rec-cold-${target.id}`,
          title: 'Under-Covered Sector Alert',
          urgency: 'HIGH',
          donorWard: null,
          donorCode: null,
          recipientWardId: target.id,
          recipientWard: target.name,
          recipientCode: target.code,
          volunteersToMove: 1,
          rationale: `${target.name} (${target.code}) is currently at ${target.coverageRate}% coverage with ${target.activeVolunteers} assigned volunteers out of ${target.totalVoters.toLocaleString()} electors.`
        });
      }

      // Real voice/audio evidence and unreviewed field submission counts (honest DB queries)
      let voiceMemos = [];
      let pendingSyncSubmissions = [];
      if (scope.ownershipIds.length > 0 || scope.isSuperAdmin) {
        const candCond = scope.ownershipIds.length > 0
          ? `WHERE (CAST(cl.candidate_id AS TEXT) = ANY($1::text[]) OR CAST(v.candidate_id AS TEXT) = ANY($1::text[]))`
          : '';
        const candParams = scope.ownershipIds.length > 0 ? [scope.ownershipIds] : [];
        const voiceRes = await pool.query(`
          SELECT cl.id, cl.volunteer_id, cl.booth_number, cl.location_name AS ward_name, cl.response_type, cl.notes,
                 cl.evidence_url, cl.key_issues, cl.activity_timestamp, cl.created_at,
                 COALESCE(v.name, 'Field Volunteer') AS volunteer_name
          FROM canvass_logs cl
          LEFT JOIN volunteers v ON (CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT) OR CAST(v.user_id AS TEXT) = CAST(cl.volunteer_id AS TEXT))
          ${candCond}
          ORDER BY COALESCE(cl.activity_timestamp, cl.created_at) DESC
          LIMIT 50;
        `, candParams).catch(() => ({ rows: [] }));

        voiceMemos = (voiceRes.rows || [])
          .filter(r => r.evidence_url || (r.notes && cleanStr(r.notes).length > 10))
          .slice(0, 15)
          .map(r => ({
            id: String(r.id),
            volunteerName: r.volunteer_name || 'Field Volunteer',
            wardName: r.ward_name || (r.booth_number ? `Booth #${r.booth_number}` : 'Assigned Ward'),
            boothCode: r.booth_number ? `BTH-${r.booth_number}` : 'General',
            recordedAt: (r.activity_timestamp || r.created_at) ? new Date(r.activity_timestamp || r.created_at).toLocaleString() : '',
            sentiment: r.response_type || 'Field Note',
            keywords: Array.isArray(r.key_issues) ? r.key_issues : [],
            transcript: sanitizePlainText(r.notes || ''),
            evidenceUrl: r.evidence_url || null
          }));

        // Pending/Correction task submissions (real DB sync/review queue)
        const subCond = scope.ownershipIds.length > 0
          ? `WHERE (st.candidate_id = ANY($1::text[]) OR t.candidate_id = ANY($1::text[]))`
          : '';
        const subRes = await pool.query(`
          SELECT ts.id, ts.task_id, ts.task_source, ts.completion_notes, ts.total_doors_claimed,
                 ts.status_transitioned_to, ts.review_decision, ts.created_at,
                 COALESCE(u.name, 'Volunteer') AS submitted_by_name,
                 COALESCE(st.title, t.title, 'Field Submission') AS task_title
          FROM task_submissions ts
          LEFT JOIN users u ON u.id = ts.submitted_by_user_id
          LEFT JOIN scoped_tasks st ON ts.task_source = 'scoped_tasks' AND st.id = ts.task_id
          LEFT JOIN tasks t ON ts.task_source = 'tasks' AND (CAST(t.id AS TEXT) = ts.task_id OR t.task_code = ts.task_id)
          ${subCond}
          ORDER BY ts.created_at DESC
          LIMIT 25;
        `, candParams).catch(() => ({ rows: [] }));

        pendingSyncSubmissions = (subRes.rows || [])
          .filter(s => !s.review_decision || String(s.review_decision).toLowerCase() === 'pending')
          .map(s => ({
            id: String(s.id),
            volunteerName: s.submitted_by_name,
            boothCode: s.task_source === 'scoped_tasks' ? 'Mandate' : `Task #${s.task_id}`,
            locality: s.task_title,
            recordsCount: Number(s.total_doors_claimed || 0),
            signalStatus: s.status_transitioned_to || 'Awaiting Review',
            queuedAt: s.created_at ? new Date(s.created_at).toLocaleString() : '',
            conflictStatus: sanitizePlainText(s.completion_notes || 'Pending Verification')
          }));
      }

      // SuperAdmin-only authorized filter dropdowns
      let filterOptions = null;
      if (scope.isSuperAdmin) {
        const [campRes, acRes] = await Promise.all([
          pool.query(`SELECT id, campaign_code, title, candidate_id, candidate_name, constituency_name FROM campaigns ORDER BY id ASC;`).catch(() => ({ rows: [] })),
          pool.query(`SELECT id, ac_code, name FROM electoral_acs ORDER BY ac_number ASC, name ASC;`).catch(() => ({ rows: [] }))
        ]);
        filterOptions = {
          campaigns: (campRes.rows || []).map(c => ({
            id: String(c.id),
            code: c.campaign_code || `CAMP-${c.id}`,
            title: c.title || c.constituency_name || `Campaign #${c.id}`,
            candidateId: c.candidate_id,
            candidateName: c.candidate_name,
            constituencyName: c.constituency_name
          })),
          constituencies: (acRes.rows || []).map(a => ({
            id: String(a.id),
            code: a.ac_code,
            name: a.name
          }))
        };
      }

      return res.json({
        success: true,
        data: {
          scopeInfo: {
            role: scope.role,
            isLockedScope: scope.isLockedScope,
            candidateId: scope.candidateId,
            candidateName: scope.candidateName,
            campaignId: scope.campaignId,
            constituencyName: scope.constituencyName,
            operationalScopeLabel: scope.operationalScopeLabel
          },
          kpis: {
            totalWards: wards.length,
            totalBooths: dataset.booths.length,
            totalRegisteredVoters,
            totalContactedVoters,
            overallCoverageRate,
            totalSupporters,
            totalUndecided,
            totalOpposition,
            overallSupportRate,
            assignedVolunteersCount: eligibleVolunteers.length,
            liveBeaconsCount,
            staleBeaconsCount,
            staleThresholdSeconds: STALE_GPS_THRESHOLD_SECONDS,
            doorsKnockedTotal: totalDoorsKnocked,
            callsMadeTotal: totalCallsMade,
            canvassLogsCount: recentInteractions.length,
            hotspotsCount,
            moderateCount,
            coldspotsCount,
            lastUpdatedAt
          },
          geoCoverage,
          tacticalRecommendations,
          voiceMemos,
          pendingSyncSubmissions,
          filterOptions
        }
      });
    } catch (err) {
      console.error('[FieldTelemetry] Summary error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. GET /api/field-telemetry/map
  app.get('/api/field-telemetry/map', requireAuth, async (req, res) => {
    try {
      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const scope = await resolveTelemetryScope(pool, req.user, req.query, {
        originalUrl: req.originalUrl,
        ip: req.ip
      });
      if (!scope.ok) {
        return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      }

      const dataset = await buildAuthorizedTelemetryDataset(pool, scope, {
        timeWindow: req.query.timeWindow || 'campaign'
      });

      const { rows: filteredWards } = filterAndSortWards(dataset.wards, {
        search: req.query.search || '',
        engagementTier: req.query.engagementTier || req.query.tier || 'all'
      });

      const filteredWardIds = new Set(filteredWards.map(w => w.id));
      const filteredBooths = dataset.booths.filter(b =>
        filteredWards.length === dataset.wards.length || !b.wardId || filteredWardIds.has(b.wardId)
      );

      return res.json({
        success: true,
        data: {
          constituencyName: scope.constituencyName,
          wards: filteredWards,
          booths: filteredBooths,
          volunteers: dataset.volunteers,
          eligibleVolunteers: dataset.eligibleVolunteers,
          interactionPoints: dataset.interactionPoints,
          recentInteractions: dataset.recentInteractions,
          geoCoverage: dataset.geoCoverage,
          lastUpdatedAt: dataset.lastUpdatedAt
        }
      });
    } catch (err) {
      console.error('[FieldTelemetry] Map error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. GET /api/field-telemetry/sectors (Server-Side Paginated Sector Telemetry Matrix)
  app.get('/api/field-telemetry/sectors', requireAuth, async (req, res) => {
    try {
      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const scope = await resolveTelemetryScope(pool, req.user, req.query, {
        originalUrl: req.originalUrl,
        ip: req.ip
      });
      if (!scope.ok) {
        return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      }

      const rawPageSize = parseInt(String(req.query.pageSize || '10'), 10);
      const pageSize = ALLOWED_PAGE_SIZES.has(rawPageSize) ? rawPageSize : 10;
      const rawPage = parseInt(String(req.query.page || '1'), 10);
      const requestedPage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

      const dataset = await buildAuthorizedTelemetryDataset(pool, scope, {
        timeWindow: req.query.timeWindow || 'campaign'
      });

      const { rows: sortedRows, tierCounts } = filterAndSortWards(dataset.wards, {
        search: req.query.search || '',
        engagementTier: req.query.engagementTier || req.query.tier || 'all',
        sortBy: req.query.sortBy || 'default',
        sortDir: req.query.sortDir || 'asc'
      });

      const totalRecords = sortedRows.length;
      const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
      const safePage = Math.min(requestedPage, totalPages);
      const offset = (safePage - 1) * pageSize;
      const pagedRows = sortedRows.slice(offset, offset + pageSize);

      const startRecord = totalRecords === 0 ? 0 : offset + 1;
      const endRecord = totalRecords === 0 ? 0 : Math.min(totalRecords, offset + pagedRows.length);

      return res.json({
        success: true,
        data: {
          rows: pagedRows,
          pagination: {
            page: safePage,
            pageSize,
            totalRecords,
            totalPages,
            startRecord,
            endRecord
          },
          tierCounts
        }
      });
    } catch (err) {
      console.error('[FieldTelemetry] Sectors error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. GET /api/field-telemetry/export (Role-Scoped Complete Filtered CSV Export)
  app.get('/api/field-telemetry/export', requireAuth, async (req, res) => {
    try {
      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const scope = await resolveTelemetryScope(pool, req.user, req.query, {
        originalUrl: req.originalUrl,
        ip: req.ip
      });
      if (!scope.ok) {
        return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      }

      const dataset = await buildAuthorizedTelemetryDataset(pool, scope, {
        timeWindow: req.query.timeWindow || 'campaign'
      });

      const { rows: allMatchingWards } = filterAndSortWards(dataset.wards, {
        search: req.query.search || '',
        engagementTier: req.query.engagementTier || req.query.tier || 'all',
        sortBy: req.query.sortBy || 'default',
        sortDir: req.query.sortDir || 'asc'
      });

      const headers = [
        'Ward ID',
        'Ward Code',
        'Ward Name',
        'Assembly Constituency',
        'Engagement Tier',
        'Status',
        'Registered Voters',
        'Contacted Voters',
        'Coverage %',
        'Supporters',
        'Undecided',
        'Opposition',
        'Support %',
        'Assigned Volunteers',
        'Live GPS Beacons',
        'Doors Knocked',
        'Calls Made',
        'Engagement Score',
        'Last Interaction Timestamp'
      ];

      const lines = [headers.map(sanitizeCsvCell).join(',')];

      for (const w of allMatchingWards) {
        lines.push([
          w.id,
          w.code,
          w.name,
          w.acName,
          w.tier,
          w.status,
          w.totalVoters,
          w.contactedVoters,
          `${w.coverageRate}%`,
          w.supporterCount,
          w.undecidedCount,
          w.oppositionCount,
          `${w.supportRate}%`,
          w.activeVolunteers,
          w.liveBeacons,
          w.doorsKnocked,
          w.callsMade,
          w.engagementScore,
          w.lastInteractionTime || 'No activity recorded'
        ].map(sanitizeCsvCell).join(','));
      }

      await logSecurityAudit(pool, {
        userId: req.user.userId,
        userEmail: req.user.email,
        role: req.user.role,
        action: 'FIELD_TELEMETRY_CSV_EXPORTED',
        resource: req.originalUrl,
        outcome: 'ALLOWED',
        details: { rowCount: allMatchingWards.length, scope: scope.operationalScopeLabel },
        ip: req.ip
      });

      const dateTag = new Date().toISOString().slice(0, 10);
      const csvBody = '\uFEFF' + lines.join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="voterise-field-telemetry-${dateTag}.csv"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(csvBody);
    } catch (err) {
      console.error('[FieldTelemetry] Export error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. POST /api/field-telemetry/dispatch (Scoped Real Volunteer Reinforcement Dispatch)
  app.post('/api/field-telemetry/dispatch', requireAuth, async (req, res) => {
    try {
      const pool = getDbPool();
      if (!pool) return res.status(500).json({ success: false, error: 'Database pool unavailable' });

      const scope = await resolveTelemetryScope(pool, req.user, req.body || {}, {
        originalUrl: req.originalUrl,
        ip: req.ip
      });
      if (!scope.ok) {
        return res.status(scope.status).json({ success: false, code: scope.code, error: scope.error });
      }

      const body = req.body || {};
      const volunteerIds = Array.isArray(body.volunteerIds)
        ? body.volunteerIds.map(cleanStr).filter(Boolean)
        : (body.volunteerId ? [cleanStr(body.volunteerId)] : []);

      const targetWardId = cleanStr(body.targetWardId);
      const targetWardName = cleanStr(body.targetWardName);
      const targetBoothId = cleanStr(body.targetBoothId) || null;
      const targetBoothName = cleanStr(body.targetBoothName) || null;
      const priority = cleanStr(body.priority) || 'High';
      const instructions = sanitizePlainText(body.instructions || 'Coldspot Field Reinforcement');

      if (volunteerIds.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one authorized volunteerId is required.' });
      }
      if (!targetWardName && !targetWardId && !targetBoothName) {
        return res.status(400).json({ success: false, error: 'Target ward or booth is required.' });
      }

      // Authorize target ward/booth against caller's dataset
      const dataset = await buildAuthorizedTelemetryDataset(pool, scope, {});
      const matchedWard = dataset.wards.find(w =>
        (targetWardId && w.id === targetWardId) ||
        (targetWardName && cleanStr(w.name).toLowerCase() === targetWardName.toLowerCase())
      );

      if (!matchedWard && (targetWardId || targetWardName)) {
        await logSecurityAudit(pool, {
          userId: req.user.userId, userEmail: req.user.email, role: req.user.role,
          action: 'TELEMETRY_DISPATCH_OUT_OF_SCOPE_WARD', resource: req.originalUrl, outcome: 'BLOCKED',
          details: { targetWardId, targetWardName }, ip: req.ip
        });
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_WARD_ACCESS',
          error: 'Forbidden: Target ward is outside your authorized campaign operational scope.'
        });
      }

      const resolvedWardName = matchedWard?.name || targetWardName;
      const resolvedWardDbId = matchedWard?.dbId || null;

      // Verify every volunteer belongs strictly to caller's authorized candidate/CM scope
      const dispatched = [];
      for (const volId of volunteerIds) {
        const identity = await resolveVolunteerGpsIdentity(pool, volId);
        if (!identity.exists || identity.isDeleted) {
          return res.status(404).json({ success: false, error: `Volunteer '${volId}' not found or inactive.` });
        }

        if (!scope.isSuperAdmin) {
          if (!identity.candidateId) {
            return res.status(403).json({ success: false, code: 'FORBIDDEN_VOLUNTEER_ACCESS', error: 'Forbidden: Volunteer lacks candidate ownership.' });
          }
          const candOk = await Promise.all(scope.ownershipIds.map(c => candidatesEquivalent(pool, c, identity.candidateId)));
          if (!candOk.some(Boolean)) {
            await logSecurityAudit(pool, {
              userId: req.user.userId, userEmail: req.user.email, role: req.user.role,
              action: 'TELEMETRY_CROSS_CANDIDATE_DISPATCH_BLOCKED', resource: req.originalUrl, outcome: 'BLOCKED',
              details: { volId, volunteerCandidateId: identity.candidateId }, ip: req.ip
            });
            return res.status(403).json({ success: false, code: 'FORBIDDEN_VOLUNTEER_ACCESS', error: `Forbidden: Volunteer '${volId}' belongs to another campaign.` });
          }
          if (scope.role === 'campaign_manager' && !cmCoversScopedGeography(scope.activeAssignments, {
            ward: identity.wardName,
            assigned_booth: identity.assignedBooth
          }, { singleAcCandidate: Array.isArray(scope.acIds) && scope.acIds.length === 1 })) {
            return res.status(403).json({ success: false, code: 'FORBIDDEN_VOLUNTEER_ACCESS', error: `Forbidden: Volunteer '${volId}' is outside your CM operational scope.` });
          }
        }

        const keys = identity.allKeys.length > 0 ? identity.allKeys : [volId];
        // Update volunteer territory in volunteers table & telemetry assignment (consent/last_ping untouched)
        await pool.query(
          `UPDATE volunteers SET
             ward = COALESCE($1, ward),
             assigned_booth = COALESCE($2, assigned_booth),
             assigned_booth_id = COALESCE($3, assigned_booth_id)
           WHERE CAST(id AS TEXT) = ANY($4::text[]) OR CAST(user_id AS TEXT) = ANY($4::text[]);`,
          [resolvedWardName || null, targetBoothName, targetBoothId, keys]
        );

        await pool.query(
          `UPDATE volunteer_telemetries SET
             ward_id = COALESCE($1, ward_id),
             ward_name = COALESCE($2, ward_name),
             assigned_booth_id = COALESCE($3, assigned_booth_id),
             assigned_booth = COALESCE($4, assigned_booth),
             action_type = $5
           WHERE volunteer_id = ANY($6::text[]);`,
          [
            resolvedWardDbId,
            resolvedWardName || null,
            targetBoothId,
            targetBoothName,
            `DISPATCH (${priority}): ${instructions}`.slice(0, 95),
            keys
          ]
        );

        dispatched.push({ volunteerId: identity.primaryId || volId, name: identity.name || volId });
        if (identity.candidateId) {
          realtimeHub.publishTelemetry(identity.candidateId, {
            volunteerId: identity.primaryId || volId,
            wardName: resolvedWardName,
            assignedBooth: targetBoothName,
            dispatched: true
          }, identity.campaignId);
        }
      }

      invalidateFieldTelemetryCache();

      await logSecurityAudit(pool, {
        userId: req.user.userId,
        userEmail: req.user.email,
        role: req.user.role,
        action: 'FIELD_TELEMETRY_VOLUNTEERS_DISPATCHED',
        resource: req.originalUrl,
        outcome: 'SUCCESS',
        details: { count: dispatched.length, targetWard: resolvedWardName, targetBoothName, priority },
        ip: req.ip
      });

      return res.json({
        success: true,
        message: `Dispatched ${dispatched.length} volunteer(s) to ${resolvedWardName || targetBoothName}.`,
        dispatched
      });
    } catch (err) {
      console.error('[FieldTelemetry] Dispatch error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });
}

export default registerFieldTelemetryRoutes;
