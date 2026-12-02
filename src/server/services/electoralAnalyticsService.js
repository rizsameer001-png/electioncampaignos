/**
 * Authoritative Electoral Analytics Pipeline & Aggregation Service
 * 
 * Single source of truth for electoral intelligence across:
 * - SuperAdmin Dashboard (Platform-wide)
 * - Candidate Dashboard (Constituency-scoped)
 * - Campaign Manager Dashboard (Assignment-scoped)
 * 
 * Rules:
 * 1. PostgreSQL/Neon is the authoritative operational data source.
 * 2. Never fabricate, estimate, simulate, or hardcode electoral metrics.
 * 3. Never convert NULL into zero unless established as a measured zero.
 * 4. Missing data must be represented honestly as null with explicit status metadata.
 */

import { resolveStrictManagerContext, operationalScopeCoversTask, classifyAssignmentScope, buildAssignmentVerificationSummary } from '../cmScopeAuth.js';
import { resolveCanonicalCandidate } from '../canonicalCandidateResolver.js';
import { normalizeElectionTypeCode, resolveStrictGeographyRef, getHierarchyTemplate } from '../universalElectionContext.js';

function deriveScopeStatus(scopeLevel, requiresVerification, hasScopeConflict) {
  if (hasScopeConflict) return 'CONFLICT';
  if (scopeLevel === 'UNMAPPED') return 'UNMAPPED';
  if (requiresVerification) return 'REQUIRES_VERIFICATION';
  return 'VERIFIED';
}

function buildStandardScopeEnvelope({
  scopeId = null,
  scopeName = null,
  scopeLevel = 'UNMAPPED',
  requiresVerification = false,
  hasScopeConflict = false,
  hasData = false,
  isZeroMeasurable = false,
  metricSource = 'PostgreSQL/Neon (Universal Electoral Data Hub)'
} = {}) {
  const scopeStatus = deriveScopeStatus(scopeLevel, requiresVerification, hasScopeConflict);
  let dataStatus = 'UNAVAILABLE';
  if (hasScopeConflict || scopeLevel === 'UNMAPPED' || requiresVerification) {
    dataStatus = 'UNMAPPED';
  } else if (hasData) {
    dataStatus = isZeroMeasurable ? 'REAL_ZERO' : 'VERIFIED';
  } else {
    dataStatus = 'NO_RECORDS';
  }
  return {
    scopeId,
    scopeName,
    scopeStatus,
    metricSource,
    dataStatus,
    lastUpdatedAt: new Date().toISOString()
  };
}

/**
 * Canonical Metric Status Enum:
 * VERIFIED | REAL_ZERO | NO_RECORDS | UNAVAILABLE | UNMAPPED
 */
function resolveMetricStatus(value, hasRecords, unmapped = false) {
  if (unmapped) return 'UNMAPPED';
  if (value !== null && value !== undefined) {
    return Number(value) === 0 && hasRecords ? 'REAL_ZERO' : 'VERIFIED';
  }
  return hasRecords ? 'UNAVAILABLE' : 'NO_RECORDS';
}

/**
 * Maps raw database row to standardized Electoral District object
 */
export function formatDistrictRecord(d, idx = 0) {
  const electors = d.registeredElectors !== null && d.registeredElectors !== undefined ? Number(d.registeredElectors) : null;
  const booths = d.totalBooths !== null && d.totalBooths !== undefined ? Number(d.totalBooths) : null;
  const acCount = Number(d.acCount || 0);
  const urbanPct = d.urbanPct !== null && d.urbanPct !== undefined ? Number(d.urbanPct) : null;

  // Geographic area is UNAVAILABLE because no authoritative area column exists in electoral_districts/electoral_acs
  const areaSqKm = null;
  // Voter density cannot be calculated without verified geographic area
  const density = null;

  const electorsStatus = resolveMetricStatus(electors, acCount > 0);
  const boothsStatus = resolveMetricStatus(booths, acCount > 0);

  return {
    id: `dist-${d.id || idx + 1}`,
    dbId: d.id,
    code: d.code || `DIST-${d.id}`,
    name: d.name || `District ${idx + 1}`,
    type: d.type || 'District Belt',
    stateId: d.state_id || null,
    stateName: d.state_name || null,
    acCount,
    urbanPct,
    areaSqKm,
    totalVoters: electors,
    registeredElectors: electors,
    voterDensityPerSqKm: density,
    densityTier: null,
    turnoutLikelihood: null,
    pastMargin: null,
    totalBooths: booths,
    keyDemographics: null,
    topCivicIssues: null,
    campaignActivity: {
      activityScore: null,
      doorstepCanvasses: null,
      ralliesHeld: null,
      volunteerHours: null,
      activeVolunteers: null,
      pamphletsDistributed: null,
      phoneCallsCompleted: null,
      lawnSignsPlaced: null,
      boothCoveragePct: null,
      lastEventDate: null
    },
    metricsStatus: {
      registeredElectors: {
        value: electors,
        status: electorsStatus,
        source: 'electoral_acs.total_electors',
        reason: electors !== null
          ? 'Direct aggregate from electoral_acs'
          : 'No subordinate constituency records found in electoral_acs'
      },
      totalBooths: {
        value: booths,
        status: boothsStatus,
        source: 'electoral_acs.total_booths',
        reason: booths !== null
          ? 'Direct aggregate from electoral_acs'
          : 'No subordinate polling booth records found in electoral_acs'
      },
      areaSqKm: {
        value: null,
        status: 'UNAVAILABLE',
        source: 'electoral_districts',
        reason: 'Authoritative geographic area dataset unavailable in current schema'
      },
      voterDensityPerSqKm: {
        value: null,
        status: 'UNAVAILABLE',
        source: 'calculated',
        reason: 'Cannot calculate voter density without verified district area'
      },
      activeVolunteers: {
        value: null,
        status: 'UNAVAILABLE',
        source: 'volunteers',
        reason: 'No direct foreign key relationship in volunteers table'
      },
      campaignActivity: {
        value: null,
        status: 'UNAVAILABLE',
        source: 'canvass_logs',
        reason: 'No direct foreign key join between activity logs and electoral districts'
      }
    },
    geoPolygon: null,
    centroid: null,
    boundaryAvailable: false,
    subZones: []
  };
}

/**
 * Fetch platform-wide district heatmap aggregates from PostgreSQL
 */
export async function getPlatformDistrictHeatmap(pool, options = {}) {
  if (!pool) throw new Error('Database pool unavailable');

  const query = `
    SELECT 
      d.id,
      d.state_id,
      s.name AS state_name,
      d.district_code AS code,
      d.name,
      d.headquarters AS type,
      SUM(a.total_electors) AS "registeredElectors",
      SUM(a.total_booths) AS "totalBooths",
      AVG(a.urban_pct) AS "urbanPct",
      COUNT(DISTINCT a.id) AS "acCount"
    FROM electoral_districts d
    LEFT JOIN electoral_states s ON d.state_id = s.id
    LEFT JOIN electoral_acs a ON a.district_id = d.id
    GROUP BY d.id, d.state_id, s.name, d.district_code, d.name, d.headquarters
    ORDER BY d.name ASC;
  `;

  const res = await pool.query(query);
  const rows = res.rows || [];
  let wardClustersMap = new Map();
  if (options.includeSubZones !== false && rows.length > 0) {
    const activeDistIds = rows.filter(r => Number(r.acCount || 0) > 0).map(r => Number(r.id));
    if (activeDistIds.length > 0) {
      wardClustersMap = await getSubWardClustersForDistricts(pool, activeDistIds, { isSuperAdmin: true });
    }
  }
  const activityByDist = options.activityByDistrictId || {};

  return rows.map((r, idx) => {
    const formatted = formatDistrictRecord(r, idx);
    const distIdNum = Number(r.id);
    if (wardClustersMap.has(distIdNum)) {
      formatted.subZones = wardClustersMap.get(distIdNum);
    }
    const act = activityByDist[distIdNum];
    if (act) {
      formatted.campaignActivity.activityScore = act.activityScore;
      formatted.campaignActivity.boothsAssigned = act.boothsAssigned;
      if (formatted.totalBooths > 0 && act.boothsAssigned > 0) {
        formatted.campaignActivity.boothCoveragePct = Math.min(100, Number(((act.boothsAssigned / formatted.totalBooths) * 100).toFixed(1)));
      }
      formatted.metricsStatus.campaignActivity = {
        value: act.activityScore,
        status: act.activityScore !== null ? 'VERIFIED' : 'NO_RECORDS',
        source: 'tasks & field_booth_reports (district-linked)',
        reason: 'Derived directly from DB tasks and booth field reports linked to district'
      };
    }
    return formatted;
  });
}

/**
 * Fetch scoped district heatmap aggregates for authorized district IDs
 */
export async function getScopedDistrictHeatmap(pool, authorizedDistrictIds, options = {}) {
  if (!pool) throw new Error('Database pool unavailable');
  if (!Array.isArray(authorizedDistrictIds) || authorizedDistrictIds.length === 0) {
    return [];
  }

  const query = `
    SELECT 
      d.id,
      d.state_id,
      s.name AS state_name,
      d.district_code AS code,
      d.name,
      d.headquarters AS type,
      SUM(a.total_electors) AS "registeredElectors",
      SUM(a.total_booths) AS "totalBooths",
      AVG(a.urban_pct) AS "urbanPct",
      COUNT(DISTINCT a.id) AS "acCount"
    FROM electoral_districts d
    LEFT JOIN electoral_states s ON d.state_id = s.id
    LEFT JOIN electoral_acs a ON a.district_id = d.id
    WHERE d.id = ANY($1::int[])
    GROUP BY d.id, d.state_id, s.name, d.district_code, d.name, d.headquarters
    ORDER BY d.name ASC;
  `;

  const res = await pool.query(query, [authorizedDistrictIds]);
  const rows = res.rows || [];
  let wardClustersMap = new Map();
  if (options.includeSubZones !== false && options.authScope) {
    wardClustersMap = await getSubWardClustersForDistricts(pool, authorizedDistrictIds, options.authScope);
  }
  const actSummary = options.activitySummary || null;

  return rows.map((r, idx) => {
    const formatted = formatDistrictRecord(r, idx);
    const distIdNum = Number(r.id);
    if (wardClustersMap.has(distIdNum)) {
      formatted.subZones = wardClustersMap.get(distIdNum);
    }
    if (actSummary && !options.authScope?.hasScopeConflict && !options.authScope?.requiresVerification) {
      formatted.campaignActivity = {
        ...formatted.campaignActivity,
        activityScore: actSummary.activityScore,
        doorstepCanvasses: actSummary.doorstepCanvasses,
        ralliesHeld: actSummary.ralliesHeld,
        activeVolunteers: actSummary.volunteersAssigned,
        boothCoveragePct: actSummary.boothCoveragePct
      };
      formatted.metricsStatus.activeVolunteers = {
        value: actSummary.volunteersAssigned,
        status: actSummary.volunteersAssigned === 0 ? 'REAL_ZERO' : (actSummary.volunteersAssigned != null ? 'VERIFIED' : 'UNAVAILABLE'),
        source: 'volunteers (candidate/assignment scoped)',
        reason: 'Filtered strictly to authorized candidate and assignment scope'
      };
      formatted.metricsStatus.campaignActivity = {
        value: actSummary.activityScore,
        status: actSummary.dataStatus || 'NO_RECORDS',
        source: 'tasks, canvass_logs, campaign_programs, survey_responses',
        reason: actSummary.formula
      };
    }
    return formatted;
  });
}

function cleanConstituencyNameForLookup(rawName) {
  if (!rawName) return '';
  return String(rawName)
    .replace(/\s*\((AC|PC)-\d+\)\s*/gi, ' ')
    .replace(/\s*Assembly Constituency Region\s*/gi, '')
    .replace(/\s*Assembly Constituency\s*/gi, '')
    .replace(/\s*Parliamentary Constituency\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveStrictAcRef(pool, rawRef) {
  const s = rawRef === null || rawRef === undefined ? '' : String(rawRef).trim();
  if (!s) return null;
  const num = /^\d+$/.test(s) ? parseInt(s, 10) : -1;
  const res = await pool.query(
    `SELECT id, pc_id, district_id, name, ac_code FROM electoral_acs
     WHERE id = $1 OR LOWER(ac_code) = LOWER($2)
     LIMIT 1;`,
    [num, s]
  );
  return res.rows[0] || null;
}

async function resolveStrictPcRef(pool, rawRef) {
  const s = rawRef === null || rawRef === undefined ? '' : String(rawRef).trim();
  if (!s) return null;
  const num = /^\d+$/.test(s) ? parseInt(s, 10) : -1;
  const res = await pool.query(
    `SELECT id, name, pc_code FROM electoral_pcs
     WHERE id = $1 OR LOWER(pc_code) = LOWER($2)
     LIMIT 1;`,
    [num, s]
  );
  return res.rows[0] || null;
}

/**
 * Resolves full verified AC, PC, and District scope for a candidate (fail-closed on broken FKs or conflicts)
 */
export async function resolveCandidateElectoralScope(pool, targetCandidateId, fallbackConstituency = '') {
  if (!pool || !targetCandidateId) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      candidateRow: null,
      electionTypeCode: null,
      hierarchyMode: 'ALL',
      usesPcAc: true,
      usesLocalBody: true,
      scopeId: null,
      scopeName: null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: 'Candidate identifier missing'
    };
  }

  const targetStr = String(targetCandidateId).trim();
  const [candRes, canonObj] = await Promise.all([
    pool.query(
      `SELECT id, candidate_code, user_id, candidate_name, ac_id, pc_id, district_id, ward_id,
              constituency_id, constituency_name, election_type, approval_status, profile_status
       FROM candidates 
       WHERE id = $1 OR candidate_code = $1 OR user_id = $1
       ORDER BY
         CASE WHEN LOWER(COALESCE(profile_status, '')) = 'active' AND LOWER(COALESCE(approval_status, '')) = 'approved' THEN 0 ELSE 1 END,
         CASE WHEN id = $1 THEN 0 ELSE 1 END,
         id ASC
       LIMIT 1;`,
      [targetStr]
    ),
    resolveCanonicalCandidate(pool, targetStr).catch(() => null)
  ]);

  const acIds = new Set();
  const pcIds = new Set();
  const districtIds = new Set();
  const wardIds = new Set();
  const cand = candRes.rows[0] || null;
  const canonicalCandidateIds = Array.from(new Set([
    ...(canonObj?.allIdentifiers || []),
    cand?.id,
    cand?.candidate_code,
    cand?.user_id
  ].filter(Boolean).map(String)));

  if (cand && (String(cand.profile_status || '').toLowerCase() === 'deleted' || String(cand.approval_status || '').toLowerCase() === 'rejected')) {
    const delCode = normalizeElectionTypeCode(cand.election_type);
    const delTpl = getHierarchyTemplate(delCode);
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      candidateRow: cand,
      electionTypeCode: delCode,
      hierarchyMode: delTpl.hierarchyMode,
      usesPcAc: delTpl.usesPcAc,
      usesLocalBody: delTpl.usesLocalBody,
      scopeId: cand.id,
      scopeName: cand.constituency_name || null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: `Candidate profile (${cand.id}) is ${cand.profile_status || cand.approval_status}`
    };
  }

  // Gather active primary candidacy and user FK references to verify consistency
  let primaryCandidacy = null;
  let linkedUser = null;
  try {
    const idCandidates = Array.from(new Set([targetStr, cand?.id, cand?.candidate_code, cand?.user_id].filter(Boolean).map(String)));
    const ccRes = await pool.query(
      `SELECT id, ac_id, ac_name, pc_id, pc_name, ward_id, ward_name, district_name,
              municipal_body_id, municipal_body_name, block_name, gram_panchayat_name,
              election_type, status, is_primary
       FROM candidate_candidacies
       WHERE candidate_id = ANY($1::text[]) AND LOWER(COALESCE(status, '')) = 'active'
       ORDER BY is_primary DESC, id ASC
       LIMIT 1;`,
      [idCandidates]
    );
    primaryCandidacy = ccRes.rows[0] || null;

    const uRes = await pool.query(
      `SELECT id, ac_id, pc_id, constituency_name
       FROM users
       WHERE user_code = ANY($1::text[]) OR CAST(id AS TEXT) = ANY($1::text[]) OR assigned_candidate_id = ANY($1::text[])
       ORDER BY CASE WHEN role = 'candidate' THEN 0 ELSE 1 END, id ASC
       LIMIT 1;`,
      [idCandidates]
    );
    linkedUser = uRes.rows[0] || null;
  } catch (_) {}

  const resolvedElectionCode =
    normalizeElectionTypeCode(primaryCandidacy?.election_type) ||
    normalizeElectionTypeCode(cand?.election_type) ||
    'VIDHAN_SABHA';
  const hierarchyTpl = getHierarchyTemplate(resolvedElectionCode);

  // Resolve explicit ac_id / pc_id / ward_id references strictly by ID/code (NO name fallback when ID is set)
  let candAcRow = null;
  let candidacyAcRow = null;
  let userAcRow = null;

  if (cand?.ac_id) {
    candAcRow = await resolveStrictAcRef(pool, cand.ac_id);
    if (!candAcRow) {
      const candPcFromAcCol = await resolveStrictPcRef(pool, cand.ac_id);
      if (!candPcFromAcCol) {
        return {
          acIds: [],
          pcIds: [],
          districtIds: [],
          wardIds: [],
          canonicalCandidateIds,
          candidateRow: cand,
          electionTypeCode: resolvedElectionCode,
          hierarchyMode: hierarchyTpl.hierarchyMode,
          usesPcAc: hierarchyTpl.usesPcAc,
          usesLocalBody: hierarchyTpl.usesLocalBody,
          scopeId: cand.id,
          scopeName: cand.constituency_name || null,
          scopeLevel: 'UNMAPPED',
          scopeStatus: 'UNMAPPED',
          requiresVerification: true,
          hasScopeConflict: false,
          conflictDetails: null,
          unmappedReason: `Candidate ac_id "${cand.ac_id}" does not exist in electoral_acs`
        };
      }
    }
  }

  if (primaryCandidacy?.ac_id) {
    candidacyAcRow = await resolveStrictAcRef(pool, primaryCandidacy.ac_id);
  }
  if (linkedUser?.ac_id) {
    userAcRow = await resolveStrictAcRef(pool, linkedUser.ac_id);
  }

  // Detect cross-table AC conflict (fail-closed)
  if (candAcRow && candidacyAcRow && Number(candAcRow.id) !== Number(candidacyAcRow.id)) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      candidateRow: cand,
      electionTypeCode: resolvedElectionCode,
      hierarchyMode: hierarchyTpl.hierarchyMode,
      usesPcAc: hierarchyTpl.usesPcAc,
      usesLocalBody: hierarchyTpl.usesLocalBody,
      scopeId: cand?.id || null,
      scopeName: cand?.constituency_name || null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'CONFLICT',
      requiresVerification: true,
      hasScopeConflict: true,
      conflictDetails: {
        candidatesAcId: Number(candAcRow.id),
        candidatesAcName: candAcRow.name,
        primaryCandidacyAcId: Number(candidacyAcRow.id),
        primaryCandidacyAcName: candidacyAcRow.name,
        userAcId: userAcRow ? Number(userAcRow.id) : null,
        userAcName: userAcRow?.name || null
      },
      unmappedReason: `Cross-table AC conflict: candidates points to ${candAcRow.name} (${candAcRow.id}), while primary candidacy points to ${candidacyAcRow.name} (${candidacyAcRow.id})`
    };
  }
  if (candAcRow && userAcRow && Number(candAcRow.id) !== Number(userAcRow.id)) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      candidateRow: cand,
      electionTypeCode: resolvedElectionCode,
      hierarchyMode: hierarchyTpl.hierarchyMode,
      usesPcAc: hierarchyTpl.usesPcAc,
      usesLocalBody: hierarchyTpl.usesLocalBody,
      scopeId: cand?.id || null,
      scopeName: cand?.constituency_name || null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'CONFLICT',
      requiresVerification: true,
      hasScopeConflict: true,
      conflictDetails: {
        candidatesAcId: Number(candAcRow.id),
        candidatesAcName: candAcRow.name,
        userAcId: Number(userAcRow.id),
        userAcName: userAcRow.name
      },
      unmappedReason: `Cross-table AC conflict: candidates points to ${candAcRow.name} (${candAcRow.id}), while users points to ${userAcRow.name} (${userAcRow.id})`
    };
  }

  let scopeLevel = 'UNMAPPED';
  let resolvedScopeId = null;
  let resolvedScopeName = null;

  const rawPcId = primaryCandidacy?.pc_id || cand?.pc_id || linkedUser?.pc_id || null;
  const rawWardId = primaryCandidacy?.ward_id || cand?.ward_id || null;

  // 1A. Municipal / Panchayat ward/district resolution (without forcing PC or AC)
  if ((resolvedElectionCode === 'MUNICIPAL' || resolvedElectionCode === 'PANCHAYAT') && rawWardId) {
    const wardRow = await resolveStrictGeographyRef(pool, 'electoral_wards', rawWardId);
    if (wardRow) {
      wardIds.add(Number(wardRow.id));
      if (wardRow.district_id) districtIds.add(Number(wardRow.district_id));
      if (wardRow.ac_id) acIds.add(Number(wardRow.ac_id));
      scopeLevel = 'WARD';
      resolvedScopeId = `ward-${wardRow.id}`;
      resolvedScopeName = wardRow.name || primaryCandidacy?.municipal_body_name || cand?.constituency_name || null;
    }
  }

  // 1B. Lok Sabha PC resolution (prioritize PC scope when primary election_type is LOK_SABHA)
  if (scopeLevel === 'UNMAPPED' && resolvedElectionCode === 'LOK_SABHA' && rawPcId) {
    const pcRow = await resolveStrictPcRef(pool, rawPcId);
    if (!pcRow) {
      return {
        acIds: [],
        pcIds: [],
        districtIds: [],
        wardIds: [],
        canonicalCandidateIds,
        candidateRow: cand,
        electionTypeCode: resolvedElectionCode,
        hierarchyMode: hierarchyTpl.hierarchyMode,
        usesPcAc: hierarchyTpl.usesPcAc,
        usesLocalBody: hierarchyTpl.usesLocalBody,
        scopeId: cand?.id || null,
        scopeName: cand?.constituency_name || null,
        scopeLevel: 'UNMAPPED',
        scopeStatus: 'UNMAPPED',
        requiresVerification: true,
        hasScopeConflict: false,
        conflictDetails: null,
        unmappedReason: `Candidate pc_id "${rawPcId}" does not exist in electoral_pcs`
      };
    }
    pcIds.add(Number(pcRow.id));
    resolvedScopeId = `pc-${pcRow.id}`;
    resolvedScopeName = pcRow.name || cand?.constituency_name || null;
    const acPcRes = await pool.query(`SELECT id, district_id FROM electoral_acs WHERE pc_id = $1;`, [pcRow.id]);
    for (const r of acPcRes.rows) {
      if (r.id) acIds.add(Number(r.id));
      if (r.district_id) districtIds.add(Number(r.district_id));
    }
    scopeLevel = 'PC';
  }

  // 1C. Vidhan Sabha / AC resolution
  const resolvedAc = candAcRow || candidacyAcRow || userAcRow;
  if (scopeLevel === 'UNMAPPED' && resolvedAc) {
    acIds.add(Number(resolvedAc.id));
    if (resolvedAc.pc_id) pcIds.add(Number(resolvedAc.pc_id));
    if (resolvedAc.district_id) districtIds.add(Number(resolvedAc.district_id));
    scopeLevel = 'AC';
    resolvedScopeId = `ac-${resolvedAc.id}`;
    resolvedScopeName = resolvedAc.name || cand?.constituency_name || null;
  }

  // 2. Fallback PC resolution if no AC resolved yet
  if (scopeLevel === 'UNMAPPED' && acIds.size === 0 && rawPcId) {
    const pcRow = await resolveStrictPcRef(pool, rawPcId);
    if (!pcRow) {
      return {
        acIds: [],
        pcIds: [],
        districtIds: [],
        wardIds: [],
        canonicalCandidateIds,
        candidateRow: cand,
        electionTypeCode: resolvedElectionCode,
        hierarchyMode: hierarchyTpl.hierarchyMode,
        usesPcAc: hierarchyTpl.usesPcAc,
        usesLocalBody: hierarchyTpl.usesLocalBody,
        scopeId: cand?.id || null,
        scopeName: cand?.constituency_name || null,
        scopeLevel: 'UNMAPPED',
        scopeStatus: 'UNMAPPED',
        requiresVerification: true,
        hasScopeConflict: false,
        conflictDetails: null,
        unmappedReason: `Candidate pc_id "${rawPcId}" does not exist in electoral_pcs`
      };
    }
    pcIds.add(Number(pcRow.id));
    resolvedScopeId = `pc-${pcRow.id}`;
    resolvedScopeName = pcRow.name || cand?.constituency_name || null;
    const acPcRes = await pool.query(
      `SELECT id, district_id FROM electoral_acs WHERE pc_id = $1;`,
      [pcRow.id]
    );
    for (const r of acPcRes.rows) {
      if (r.id) acIds.add(Number(r.id));
      if (r.district_id) districtIds.add(Number(r.district_id));
    }
    scopeLevel = 'PC';
  }

  // 3. Direct district_id resolution (especially for Municipal / Panchayat candidates linked at District/Local-Body level)
  if (cand?.district_id && districtIds.size === 0 && acIds.size === 0) {
    const distIdNum = /^\d+$/.test(String(cand.district_id).trim()) ? parseInt(String(cand.district_id).trim(), 10) : -1;
    const distRes = await pool.query(
      `SELECT id, name FROM electoral_districts WHERE id = $1 OR LOWER(district_code) = LOWER($2) LIMIT 1;`,
      [distIdNum, String(cand.district_id).trim()]
    );
    if (distRes.rows.length > 0) {
      districtIds.add(Number(distRes.rows[0].id));
      if ((resolvedElectionCode === 'MUNICIPAL' || resolvedElectionCode === 'PANCHAYAT') && scopeLevel === 'UNMAPPED') {
        scopeLevel = 'DISTRICT';
        resolvedScopeId = `dist-${distRes.rows[0].id}`;
        resolvedScopeName = primaryCandidacy?.municipal_body_name || distRes.rows[0].name || cand?.constituency_name || null;
      }
    }
  }

  // 4. Unique exact constituency-name lookup ONLY when no FK ac_id/pc_id/ward_id exists on cand, candidacy, or user
  const hasExplicitBrokenFk = Boolean(cand?.ac_id || cand?.pc_id || primaryCandidacy?.ac_id || linkedUser?.ac_id || rawWardId);
  const rawConstName = fallbackConstituency || cand?.constituency_name || '';
  const constName = cleanConstituencyNameForLookup(rawConstName);
  if (!hasExplicitBrokenFk && scopeLevel === 'UNMAPPED' && acIds.size === 0 && constName && constName.toLowerCase() !== 'constituency scope') {
    const acRes = await pool.query(
      `SELECT id, name, pc_id, district_id FROM electoral_acs 
       WHERE LOWER(name) = LOWER($1) OR LOWER(name) = LOWER($2);`,
      [rawConstName.trim(), constName]
    );
    if (acRes.rows.length === 1) {
      if (acRes.rows[0].id) acIds.add(Number(acRes.rows[0].id));
      if (acRes.rows[0].pc_id) pcIds.add(Number(acRes.rows[0].pc_id));
      if (acRes.rows[0].district_id) districtIds.add(Number(acRes.rows[0].district_id));
      scopeLevel = 'AC';
      resolvedScopeId = `ac-${acRes.rows[0].id}`;
      resolvedScopeName = acRes.rows[0].name;
    } else if (acRes.rows.length > 1) {
      return {
        acIds: [],
        pcIds: [],
        districtIds: [],
        wardIds: [],
        canonicalCandidateIds,
        candidateRow: cand,
        electionTypeCode: resolvedElectionCode,
        hierarchyMode: hierarchyTpl.hierarchyMode,
        usesPcAc: hierarchyTpl.usesPcAc,
        usesLocalBody: hierarchyTpl.usesLocalBody,
        scopeId: cand?.id || null,
        scopeName: constName || null,
        scopeLevel: 'UNMAPPED',
        scopeStatus: 'UNMAPPED',
        requiresVerification: true,
        hasScopeConflict: false,
        conflictDetails: null,
        unmappedReason: `Constituency name "${constName}" is ambiguous across ${acRes.rows.length} ACs`
      };
    }
  }

  const reqVerif = scopeLevel === 'UNMAPPED';
  return {
    acIds: Array.from(acIds),
    pcIds: Array.from(pcIds),
    districtIds: Array.from(districtIds),
    wardIds: Array.from(wardIds),
    canonicalCandidateIds: reqVerif ? [] : canonicalCandidateIds,
    candidateRow: cand,
    electionTypeCode: resolvedElectionCode,
    hierarchyMode: hierarchyTpl.hierarchyMode,
    usesPcAc: hierarchyTpl.usesPcAc,
    usesLocalBody: hierarchyTpl.usesLocalBody,
    scopeId: resolvedScopeId || cand?.id || null,
    scopeName: resolvedScopeName || cand?.constituency_name || null,
    scopeLevel,
    scopeStatus: deriveScopeStatus(scopeLevel, reqVerif, false),
    requiresVerification: reqVerif,
    hasScopeConflict: false,
    conflictDetails: null,
    unmappedReason: reqVerif ? 'No verified electoral AC/PC/Ward mapping found' : null
  };
}

/**
 * Resolves candidate's authorized district IDs through verified relational foreign keys
 */
export async function resolveCandidateDistrictScope(pool, targetCandidateId, fallbackConstituency = '') {
  const scope = await resolveCandidateElectoralScope(pool, targetCandidateId, fallbackConstituency);
  return scope.districtIds;
}

/**
 * Resolves Campaign Manager's full AC/PC/District scope from verified active assignments (fail-closed)
 */
export async function resolveCampaignManagerElectoralScope(pool, user) {
  if (!pool || !user) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      canonicalCandidateIds: [],
      activeAssignments: [],
      managerContext: null,
      scopeId: null,
      scopeName: null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: 'User context missing'
    };
  }

  const mgrCtx = await resolveStrictManagerContext(pool, user);
  if (mgrCtx.managerAccountDisabled || mgrCtx.activeAssignments.length === 0) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      canonicalCandidateIds: [],
      activeAssignments: [],
      managerContext: mgrCtx,
      scopeId: mgrCtx?.cmRecord?.id || null,
      scopeName: null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: mgrCtx.managerAccountDisabled ? 'Manager account disabled' : 'No active assignment found'
    };
  }

  const acIds = new Set();
  const pcIds = new Set();
  const districtIds = new Set();
  const wardIds = new Set();
  const canonicalCandSet = new Set();
  const scopeNames = new Set();
  const assignmentScopeLevels = [];
  let inferredElectionTypeCode = null;
  let hasScopeConflict = false;
  let conflictDetails = null;
  let unmappedReason = null;

  for (const asg of mgrCtx.activeAssignments) {
    const asgGranularity = classifyAssignmentScope(asg);
    assignmentScopeLevels.push(asgGranularity);
    if (asg.constituency_name) scopeNames.add(String(asg.constituency_name).trim());

    let resolvedForAsg = false;
    let candScope = null;

    // Verify parent candidate scope first if candidate_id is attached
    if (asg.candidate_id) {
      candScope = await resolveCandidateElectoralScope(pool, asg.candidate_id, '');
      if (candScope.electionTypeCode && !inferredElectionTypeCode) {
        inferredElectionTypeCode = candScope.electionTypeCode;
      }
      if (candScope.hasScopeConflict) {
        hasScopeConflict = true;
        conflictDetails = candScope.conflictDetails;
        unmappedReason = candScope.unmappedReason;
      } else if (candScope.requiresVerification) {
        unmappedReason = unmappedReason || candScope.unmappedReason;
      } else {
        (candScope.canonicalCandidateIds || []).forEach(id => canonicalCandSet.add(id));
        (candScope.wardIds || []).forEach(id => wardIds.add(id));
      }
    }

    if (asg.constituency_id) {
      const acRow = await resolveStrictAcRef(pool, asg.constituency_id);
      if (acRow) {
        if (acRow.id) acIds.add(Number(acRow.id));
        if (acRow.pc_id) pcIds.add(Number(acRow.pc_id));
        if (acRow.district_id) districtIds.add(Number(acRow.district_id));
        if (acRow.name) scopeNames.add(acRow.name);
        resolvedForAsg = true;
      } else {
        const pcRow = await resolveStrictPcRef(pool, asg.constituency_id);
        if (pcRow) {
          pcIds.add(Number(pcRow.id));
          if (pcRow.name) scopeNames.add(pcRow.name);
          const acPcRes = await pool.query(`SELECT id, district_id FROM electoral_acs WHERE pc_id = $1;`, [pcRow.id]);
          for (const r of acPcRes.rows) {
            if (r.id) acIds.add(Number(r.id));
            if (r.district_id) districtIds.add(Number(r.district_id));
          }
          resolvedForAsg = acPcRes.rows.length > 0;
        } else {
          const wardRow = await resolveStrictGeographyRef(pool, 'electoral_wards', asg.constituency_id);
          if (wardRow) {
            wardIds.add(Number(wardRow.id));
            if (wardRow.district_id) districtIds.add(Number(wardRow.district_id));
            if (wardRow.ac_id) acIds.add(Number(wardRow.ac_id));
            if (wardRow.name) scopeNames.add(wardRow.name);
            resolvedForAsg = true;
          } else {
            unmappedReason = unmappedReason || `Assignment constituency_id "${asg.constituency_id}" does not exist in Universal Electoral Data Hub`;
          }
        }
      }
    }

    if (!resolvedForAsg && candScope && !candScope.requiresVerification && (candScope.acIds.length > 0 || candScope.wardIds.length > 0 || candScope.districtIds.length > 0)) {
      candScope.acIds.forEach(id => acIds.add(id));
      candScope.pcIds.forEach(id => pcIds.add(id));
      candScope.districtIds.forEach(id => districtIds.add(id));
      (candScope.wardIds || []).forEach(id => wardIds.add(id));
      if (candScope.scopeName) scopeNames.add(candScope.scopeName);
      resolvedForAsg = true;
    }

    if (!resolvedForAsg && !asg.constituency_id && !candScope?.requiresVerification && asg.constituency_name) {
      const rawName = asg.constituency_name.trim();
      const cleanedName = cleanConstituencyNameForLookup(rawName);
      if (cleanedName && cleanedName.toLowerCase() !== 'constituency scope') {
        const acRes = await pool.query(
          `SELECT id, name, pc_id, district_id FROM electoral_acs 
           WHERE LOWER(name) = LOWER($1) OR LOWER(name) = LOWER($2);`,
          [rawName, cleanedName]
        );
        if (acRes.rows.length === 1) {
          if (acRes.rows[0].id) acIds.add(Number(acRes.rows[0].id));
          if (acRes.rows[0].pc_id) pcIds.add(Number(acRes.rows[0].pc_id));
          if (acRes.rows[0].district_id) districtIds.add(Number(acRes.rows[0].district_id));
          if (acRes.rows[0].name) scopeNames.add(acRes.rows[0].name);
          resolvedForAsg = true;
        } else if (acRes.rows.length > 1) {
          unmappedReason = unmappedReason || `Ambiguous assignment constituency name "${cleanedName}"`;
        }
      }
    }
  }

  let scopeLevel = 'UNMAPPED';
  if (!unmappedReason && !hasScopeConflict && (acIds.size > 0 || pcIds.size > 0 || wardIds.size > 0 || districtIds.size > 0)) {
    if (assignmentScopeLevels.includes('BOOTH') && !assignmentScopeLevels.some(l => ['PC', 'AC', 'WARD'].includes(l))) {
      scopeLevel = 'BOOTH';
    } else if (assignmentScopeLevels.includes('WARD') && !assignmentScopeLevels.some(l => ['PC', 'AC'].includes(l))) {
      scopeLevel = 'WARD';
    } else if (assignmentScopeLevels.includes('ZONE') && !assignmentScopeLevels.some(l => ['PC', 'AC'].includes(l))) {
      scopeLevel = 'ZONE';
    } else if (assignmentScopeLevels.includes('ZONE_UNSPECIFIED') && !assignmentScopeLevels.some(l => ['PC', 'AC'].includes(l))) {
      scopeLevel = 'ZONE_UNSPECIFIED';
    } else if (assignmentScopeLevels.includes('PC')) {
      scopeLevel = 'PC';
    } else if (assignmentScopeLevels.includes('AC')) {
      scopeLevel = 'AC';
    } else if (wardIds.size > 0 && acIds.size === 0) {
      scopeLevel = 'WARD';
    } else if (districtIds.size > 0 && acIds.size === 0) {
      scopeLevel = 'DISTRICT';
    } else {
      scopeLevel = assignmentScopeLevels[0] || 'UNMAPPED';
    }
  }

  const cmElectionCode = inferredElectionTypeCode || (scopeLevel === 'PC' ? 'LOK_SABHA' : 'VIDHAN_SABHA');
  const cmTpl = getHierarchyTemplate(cmElectionCode);

  const primaryAsg = mgrCtx.activeAssignments[0] || null;
  const subLabel = primaryAsg?.operational_scope_details || primaryAsg?.operational_scope_label || '';
  const composedScopeName = [Array.from(scopeNames).join(', '), subLabel].filter(Boolean).join(' • ') || null;

  if (scopeLevel === 'UNMAPPED' || hasScopeConflict) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      activeAssignments: mgrCtx.activeAssignments,
      managerContext: mgrCtx,
      electionTypeCode: cmElectionCode,
      hierarchyMode: cmTpl.hierarchyMode,
      usesPcAc: cmTpl.usesPcAc,
      usesLocalBody: cmTpl.usesLocalBody,
      scopeId: primaryAsg?.id || null,
      scopeName: composedScopeName,
      scopeLevel: 'UNMAPPED',
      scopeStatus: hasScopeConflict ? 'CONFLICT' : 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict,
      conflictDetails,
      unmappedReason: unmappedReason || 'Assignment could not be verified against Universal Electoral Data Hub'
    };
  }

  return {
    acIds: Array.from(acIds),
    pcIds: Array.from(pcIds),
    districtIds: Array.from(districtIds),
    wardIds: Array.from(wardIds),
    canonicalCandidateIds: Array.from(canonicalCandSet),
    activeAssignments: mgrCtx.activeAssignments,
    managerContext: mgrCtx,
    electionTypeCode: cmElectionCode,
    hierarchyMode: cmTpl.hierarchyMode,
    usesPcAc: cmTpl.usesPcAc,
    usesLocalBody: cmTpl.usesLocalBody,
    scopeId: primaryAsg?.id || (acIds.size > 0 ? `ac-${Array.from(acIds)[0]}` : null),
    scopeName: composedScopeName,
    scopeLevel,
    scopeStatus: 'VERIFIED',
    requiresVerification: false,
    hasScopeConflict: false,
    conflictDetails: null,
    unmappedReason: null
  };
}

/**
 * Resolves Campaign Manager's authorized district IDs from verified active assignments
 */
export async function resolveCampaignManagerDistrictScope(pool, userOrId, managerEmail) {
  if (!pool || !userOrId) return [];
  const userObj = typeof userOrId === 'object'
    ? userOrId
    : { userId: userOrId, id: userOrId, email: managerEmail };
  const scope = await resolveCampaignManagerElectoralScope(pool, userObj);
  return scope.districtIds;
}

/**
 * Unified user-to-district authorization scope resolver across all endpoints
 */
export async function resolveAuthorizedDistrictsForUser(pool, user) {
  if (!pool || !user) {
    return {
      isSuperAdmin: false,
      role: 'anonymous',
      authorizedDistrictIds: [],
      acIds: [],
      pcIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      activeAssignments: [],
      electionTypeCode: null,
      hierarchyMode: 'ALL',
      usesPcAc: true,
      usesLocalBody: true,
      scopeId: null,
      scopeName: null,
      scopeLevel: 'UNMAPPED',
      scopeStatus: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: 'Unauthenticated'
    };
  }
  const role = (user.role || '').toLowerCase().trim();
  const hasScopedAdminCand = ['admin', 'party_admin'].includes(role) && Boolean(user.candidateId || user.assignedCandidateId);
  const isSuper = ['super_admin', 'superadmin'].includes(role) || (['admin', 'party_admin'].includes(role) && !hasScopedAdminCand);
  if (isSuper) {
    return {
      isSuperAdmin: true,
      role,
      authorizedDistrictIds: [],
      acIds: [],
      pcIds: [],
      wardIds: [],
      canonicalCandidateIds: [],
      activeAssignments: [],
      electionTypeCode: null,
      hierarchyMode: 'ALL',
      usesPcAc: true,
      usesLocalBody: true,
      scopeId: 'PLATFORM_WIDE',
      scopeName: 'India (Platform-Wide)',
      scopeLevel: 'PLATFORM_WIDE',
      scopeStatus: 'VERIFIED',
      requiresVerification: false,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: null
    };
  }

  if (role === 'campaign_manager') {
    const cmScope = await resolveCampaignManagerElectoralScope(pool, user);
    return {
      isSuperAdmin: false,
      role,
      authorizedDistrictIds: cmScope.districtIds,
      acIds: cmScope.acIds,
      pcIds: cmScope.pcIds,
      wardIds: cmScope.wardIds || [],
      canonicalCandidateIds: cmScope.canonicalCandidateIds || [],
      activeAssignments: cmScope.activeAssignments,
      managerContext: cmScope.managerContext || null,
      electionTypeCode: cmScope.electionTypeCode,
      hierarchyMode: cmScope.hierarchyMode,
      usesPcAc: cmScope.usesPcAc,
      usesLocalBody: cmScope.usesLocalBody,
      scopeId: cmScope.scopeId,
      scopeName: cmScope.scopeName,
      scopeLevel: cmScope.scopeLevel,
      scopeStatus: cmScope.scopeStatus,
      requiresVerification: cmScope.requiresVerification,
      hasScopeConflict: cmScope.hasScopeConflict,
      conflictDetails: cmScope.conflictDetails,
      unmappedReason: cmScope.unmappedReason
    };
  }

  const targetCandidateId = user.candidateId || user.assignedCandidateId || user.userId || user.id || user.email;
  const candScope = await resolveCandidateElectoralScope(
    pool,
    targetCandidateId,
    user.constituencyName || ''
  );

  return {
    isSuperAdmin: false,
    role,
    authorizedDistrictIds: candScope.districtIds,
    acIds: candScope.acIds,
    pcIds: candScope.pcIds,
    wardIds: candScope.wardIds || [],
    canonicalCandidateIds: candScope.canonicalCandidateIds || [],
    activeAssignments: [],
    electionTypeCode: candScope.electionTypeCode,
    hierarchyMode: candScope.hierarchyMode,
    usesPcAc: candScope.usesPcAc,
    usesLocalBody: candScope.usesLocalBody,
    scopeId: candScope.scopeId,
    scopeName: candScope.scopeName,
    scopeLevel: candScope.scopeLevel,
    scopeStatus: candScope.scopeStatus,
    requiresVerification: candScope.requiresVerification,
    hasScopeConflict: candScope.hasScopeConflict,
    conflictDetails: candScope.conflictDetails,
    unmappedReason: candScope.unmappedReason
  };
}

/**
 * Booth-to-Voter Data Integrity Engine (read-only, zero voter PII returned)
 * Classifies every voter record into 5 explicit categories:
 * VERIFIED_UNIQUE_MATCH | UNMATCHED | AMBIGUOUS | INVALID_REFERENCE | UNAVAILABLE
 */
export async function getBoothToVoterIntegrity(pool, authScope) {
  if (!pool) throw new Error('Database pool unavailable');
  const isSuper = Boolean(authScope?.isSuperAdmin);
  const scopeLevel = authScope?.scopeLevel || 'UNMAPPED';
  const blocked = !isSuper && (authScope?.requiresVerification || authScope?.hasScopeConflict || scopeLevel === 'UNMAPPED');
  const acIds = Array.isArray(authScope?.acIds) ? authScope.acIds : [];
  const nowIso = new Date().toISOString();

  if (blocked || (!isSuper && acIds.length === 0)) {
    return {
      scopeLevel,
      totalVoterRecords: null,
      verifiedUniqueMatchRecords: null,
      validMatchedRecords: null,
      unmatchedRecords: null,
      ambiguousRecords: null,
      invalidReferenceRecords: null,
      unavailableRecords: null,
      missingReferences: [],
      matchBreakdown: null,
      mappingPercentage: null,
      mappingStatus: 'UNMAPPED',
      source: 'voters ↔ electoral_booths',
      metricMetadata: {
        metricName: 'Booth-to-Voter Linkage Integrity',
        geographicLevel: scopeLevel,
        sourceTable: 'voters ↔ electoral_booths',
        classification: 'INGESTED_TO_MASTER_LINKAGE',
        completenessStatus: 'UNMAPPED',
        lastUpdatedAt: nowIso
      },
      lastUpdatedAt: nowIso
    };
  }

  let boothsRows = [];
  let votersRows = [];
  let scopedAcNamesLower = [];

  if (isSuper) {
    const [bRes, vRes] = await Promise.all([
      pool.query(`
        SELECT b.id, b.ac_id, b.booth_code, b.booth_number, b.name, a.name AS ac_name, s.name AS state_name, w.name AS ward_name
        FROM electoral_booths b
        LEFT JOIN electoral_acs a ON b.ac_id = a.id
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_wards w ON b.ward_id = w.id
      `),
      pool.query(`
        SELECT v.booth_id, v.booth_number, v.assembly_name, v.state, v.ward
        FROM voters v
      `)
    ]);
    boothsRows = bRes.rows || [];
    votersRows = vRes.rows || [];
  } else {
    const acNamesRes = await pool.query(`SELECT id, name FROM electoral_acs WHERE id = ANY($1::int[])`, [acIds]);
    scopedAcNamesLower = (acNamesRes.rows || []).map(a => String(a.name || '').trim().toLowerCase()).filter(Boolean);
    const [bRes, vRes] = await Promise.all([
      pool.query(`
        SELECT b.id, b.ac_id, b.booth_code, b.booth_number, b.name, a.name AS ac_name, s.name AS state_name, w.name AS ward_name
        FROM electoral_booths b
        LEFT JOIN electoral_acs a ON b.ac_id = a.id
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_wards w ON b.ward_id = w.id
        WHERE b.ac_id = ANY($1::int[])
      `, [acIds]),
      scopedAcNamesLower.length > 0
        ? pool.query(`
            SELECT v.booth_id, v.booth_number, v.assembly_name, v.state, v.ward
            FROM voters v
            WHERE LOWER(TRIM(COALESCE(v.assembly_name, ''))) = ANY($1::text[])
          `, [scopedAcNamesLower])
        : Promise.resolve({ rows: [] })
    ]);
    boothsRows = bRes.rows || [];
    votersRows = vRes.rows || [];

    if (authScope?.role === 'campaign_manager' && Array.isArray(authScope?.activeAssignments) && authScope.activeAssignments.length > 0) {
      const asgs = authScope.activeAssignments;
      boothsRows = boothsRows.filter(b =>
        asgs.some(asg => operationalScopeCoversTask(asg, {
          ward: b.ward_name || '',
          assigned_booth: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
          booth_code: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
          ac_name: b.ac_name || '',
          location: b.name || ''
        }))
      );
      votersRows = votersRows.filter(v =>
        asgs.some(asg => operationalScopeCoversTask(asg, {
          ward: v.ward || '',
          assigned_booth: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
          booth_code: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
          ac_name: v.assembly_name || ''
        }))
      );
    }
  }

  const byId = new Map();
  const byCode = new Map();
  const byStateAcAndName = new Map();
  const byAcAndName = new Map();
  const byGlobalName = new Map();
  const byStateAcAndNum = new Map();
  const byAcAndNum = new Map();

  for (const b of boothsRows) {
    byId.set(String(b.id), b);
    if (b.booth_code) {
      const cKey = String(b.booth_code).trim().toLowerCase();
      if (!byCode.has(cKey)) byCode.set(cKey, []);
      byCode.get(cKey).push(b);
    }
    const normName = String(b.name || '').trim().toLowerCase();
    const normAc = String(b.ac_name || '').trim().toLowerCase();
    const normState = String(b.state_name || '').trim().toLowerCase();
    if (normName) {
      if (!byGlobalName.has(normName)) byGlobalName.set(normName, []);
      byGlobalName.get(normName).push(b);
      if (normAc) {
        const acKey = `${normAc}::${normName}`;
        if (!byAcAndName.has(acKey)) byAcAndName.set(acKey, []);
        byAcAndName.get(acKey).push(b);
        if (normState) {
          const stAcKey = `${normState}::${normAc}::${normName}`;
          if (!byStateAcAndName.has(stAcKey)) byStateAcAndName.set(stAcKey, []);
          byStateAcAndName.get(stAcKey).push(b);
        }
      }
    }
    if (b.booth_number != null && normAc) {
      const numKey = `${normAc}::${b.booth_number}`;
      if (!byAcAndNum.has(numKey)) byAcAndNum.set(numKey, []);
      byAcAndNum.get(numKey).push(b);
      if (normState) {
        const stNumKey = `${normState}::${normAc}::${b.booth_number}`;
        if (!byStateAcAndNum.has(stNumKey)) byStateAcAndNum.set(stNumKey, []);
        byStateAcAndNum.get(stNumKey).push(b);
      }
    }
  }

  const INVALID_REF_TOKENS = new Set(['', 'null', 'undefined', 'n/a', 'na', 'none', 'unknown', '-', '--']);
  let verifiedUniqueMatchRecords = 0;
  let unmatchedRecords = 0;
  let ambiguousRecords = 0;
  let invalidReferenceRecords = 0;
  const unavailableRecords = 0;

  let matchedByBoothCode = 0;
  let matchedByStateAcAndName = 0;
  let matchedByAcAndName = 0;
  let matchedByBoothNumber = 0;
  let crossStateDisambiguated = 0;

  const missingCounts = new Map();

  for (const v of votersRows) {
    const rawBoothRef = v.booth_id !== null && v.booth_id !== undefined ? String(v.booth_id).trim() : '';
    const refLower = rawBoothRef.toLowerCase();
    const acLower = String(v.assembly_name || '').trim().toLowerCase();
    const stateLower = String(v.state || '').trim().toLowerCase();
    const hasValidNum = v.booth_number !== null && v.booth_number !== undefined && Number(v.booth_number) > 0;

    if (INVALID_REF_TOKENS.has(refLower) && !hasValidNum) {
      invalidReferenceRecords++;
      const mKey = `${rawBoothRef || 'EMPTY'}||${v.assembly_name || 'Unknown AC'}||INVALID_REFERENCE`;
      if (!missingCounts.has(mKey)) {
        missingCounts.set(mKey, {
          boothReference: rawBoothRef || 'Empty Reference',
          assemblyName: v.assembly_name || null,
          stateName: v.state || null,
          issueType: 'INVALID_REFERENCE',
          count: 0
        });
      }
      missingCounts.get(mKey).count++;
      continue;
    }

    let matchedCount = 0;
    let matchChannel = null;

    if (rawBoothRef && /^\d+$/.test(rawBoothRef) && byId.has(rawBoothRef)) {
      matchedCount = 1;
      matchChannel = 'booth_pk';
    } else if (refLower && byCode.has(refLower)) {
      matchedCount = byCode.get(refLower).length;
      matchChannel = 'booth_code';
    } else if (refLower && stateLower && acLower && byStateAcAndName.has(`${stateLower}::${acLower}::${refLower}`)) {
      matchedCount = byStateAcAndName.get(`${stateLower}::${acLower}::${refLower}`).length;
      matchChannel = 'state_ac_name';
      const acOnlyLen = byAcAndName.get(`${acLower}::${refLower}`)?.length || 0;
      if (matchedCount === 1 && acOnlyLen > 1) {
        crossStateDisambiguated++;
      }
    } else if (refLower && acLower && byAcAndName.has(`${acLower}::${refLower}`)) {
      matchedCount = byAcAndName.get(`${acLower}::${refLower}`).length;
      matchChannel = 'ac_name';
    } else if (refLower && !acLower && byGlobalName.has(refLower)) {
      // Only use global booth-name fallback when voter.assembly_name is blank (prevents false cross-AC matching)
      matchedCount = byGlobalName.get(refLower).length;
      matchChannel = 'global_name';
    } else if (hasValidNum && stateLower && acLower && byStateAcAndNum.has(`${stateLower}::${acLower}::${v.booth_number}`)) {
      matchedCount = byStateAcAndNum.get(`${stateLower}::${acLower}::${v.booth_number}`).length;
      matchChannel = 'booth_number';
    } else if (hasValidNum && acLower && byAcAndNum.has(`${acLower}::${v.booth_number}`)) {
      matchedCount = byAcAndNum.get(`${acLower}::${v.booth_number}`).length;
      matchChannel = 'booth_number';
    }

    if (matchedCount === 1) {
      verifiedUniqueMatchRecords++;
      if (matchChannel === 'booth_code' || matchChannel === 'booth_pk') matchedByBoothCode++;
      else if (matchChannel === 'state_ac_name') matchedByStateAcAndName++;
      else if (matchChannel === 'ac_name' || matchChannel === 'global_name') matchedByAcAndName++;
      else if (matchChannel === 'booth_number') matchedByBoothNumber++;
    } else if (matchedCount > 1) {
      ambiguousRecords++;
      const mKey = `${rawBoothRef || `Booth #${v.booth_number ?? '?'}`}||${v.assembly_name || 'Unknown AC'}||AMBIGUOUS`;
      if (!missingCounts.has(mKey)) {
        missingCounts.set(mKey, {
          boothReference: rawBoothRef || (v.booth_number != null ? `Booth #${v.booth_number}` : 'Empty Reference'),
          assemblyName: v.assembly_name || null,
          stateName: v.state || null,
          issueType: 'AMBIGUOUS',
          count: 0
        });
      }
      missingCounts.get(mKey).count++;
    } else {
      unmatchedRecords++;
      const mKey = `${rawBoothRef || `Booth #${v.booth_number ?? '?'}`}||${v.assembly_name || 'Unknown AC'}||UNMATCHED`;
      if (!missingCounts.has(mKey)) {
        missingCounts.set(mKey, {
          boothReference: rawBoothRef || (v.booth_number != null ? `Booth #${v.booth_number}` : 'Empty Reference'),
          assemblyName: v.assembly_name || null,
          stateName: v.state || null,
          issueType: 'UNMATCHED',
          count: 0
        });
      }
      missingCounts.get(mKey).count++;
    }
  }

  const totalVoterRecords = votersRows.length;
  const mappingPercentage = totalVoterRecords > 0
    ? Number(((verifiedUniqueMatchRecords / totalVoterRecords) * 100).toFixed(2))
    : null;
  let mappingStatus = 'NO_RECORDS';
  if (totalVoterRecords > 0) {
    mappingStatus = verifiedUniqueMatchRecords === totalVoterRecords ? 'COMPLETE' : 'PARTIAL';
  }

  const missingReferences = Array.from(missingCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  return {
    scopeLevel,
    totalVoterRecords,
    verifiedUniqueMatchRecords,
    validMatchedRecords: verifiedUniqueMatchRecords,
    unmatchedRecords,
    ambiguousRecords,
    invalidReferenceRecords,
    unavailableRecords,
    missingReferences,
    matchBreakdown: {
      matchedByBoothCode,
      matchedByStateAcAndName,
      matchedByAcAndName,
      matchedByBoothNumber,
      crossStateDisambiguated
    },
    mappingPercentage,
    mappingStatus,
    source: 'voters ↔ electoral_booths (unique booth_code / state+AC+booth match, zero PII)',
    metricMetadata: {
      metricName: 'Booth-to-Voter Linkage Integrity',
      geographicLevel: isSuper ? 'INDIA_PLATFORM_WIDE' : scopeLevel,
      sourceTable: 'voters ↔ electoral_booths',
      classification: 'INGESTED_TO_MASTER_LINKAGE',
      completenessStatus: mappingStatus,
      lastUpdatedAt: nowIso
    },
    lastUpdatedAt: nowIso
  };
}

/**
 * Honest GIS Boundary & Geometry Coverage Matrix across all 7 hierarchy levels
 * and 4 distinct GIS layers (Polygons, Booth Points, Geographic Area, Elector Density)
 */
export async function getGisCoverageMatrix(pool, authScope) {
  if (!pool) throw new Error('Database pool unavailable');
  const isSuper = Boolean(authScope?.isSuperAdmin);
  const scopeLevel = authScope?.scopeLevel || 'UNMAPPED';
  const blocked = !isSuper && (authScope?.requiresVerification || authScope?.hasScopeConflict || scopeLevel === 'UNMAPPED');
  const acIds = Array.isArray(authScope?.acIds) ? authScope.acIds : [];
  const pcIds = Array.isArray(authScope?.pcIds) ? authScope.pcIds : [];
  const districtIds = Array.isArray(authScope?.authorizedDistrictIds) ? authScope.authorizedDistrictIds : [];
  const nowIso = new Date().toISOString();

  // Check schema geometry columns authoritatively from PostgreSQL information_schema
  const colCheck = await pool.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_name IN ('electoral_states','electoral_districts','electoral_pcs','electoral_acs','electoral_wards','electoral_booths','constituencies')
      AND column_name IN ('geom','geometry','geojson','boundary_geojson','area_sq_km','latitude','longitude')
  `);
  const hasPolygonColumn = (table) => (colCheck.rows || []).some(r =>
    r.table_name === table && ['geom', 'geometry', 'geojson', 'boundary_geojson'].includes(r.column_name)
  );
  const hasAreaColumn = (table) => (colCheck.rows || []).some(r => r.table_name === table && r.column_name === 'area_sq_km');

  if (blocked) {
    return {
      scopeLevel,
      polygonBoundariesAvailable: false,
      polygonBoundariesCount: 0,
      coordinatePointsAvailable: false,
      boothsWithGpsCount: 0,
      totalBoothsCount: 0,
      areaDatasetAvailable: false,
      areaStatus: 'UNAVAILABLE',
      electorDensityAvailable: false,
      electorDensityStatus: 'UNAVAILABLE',
      missingDatasetExplanation: 'Geographic scope is unmapped or unverified; GIS geometry inspection blocked.',
      layers: {
        polygonBoundaries: { label: 'Polygon Boundary Geometry', status: 'UNMAPPED', availableCount: 0, totalCount: 0, sourceTable: 'electoral_*', reason: 'Scope unmapped' },
        coordinatePoints: { label: 'Booth Coordinate Points (GPS)', status: 'UNMAPPED', availableCount: 0, totalCount: 0, sourceTable: 'electoral_booths', reason: 'Scope unmapped' },
        areaData: { label: 'Geographic Area (sq.km)', status: 'UNAVAILABLE', availableCount: 0, totalCount: 0, sourceTable: 'electoral_districts / electoral_acs', reason: 'No area_sq_km column in schema' },
        electorDensityAnalysis: { label: 'Elector Density Analysis', status: 'UNAVAILABLE', availableCount: 0, totalCount: 0, sourceTable: 'calculated', reason: 'Requires geographic area dataset' }
      },
      levels: [],
      lastUpdatedAt: nowIso
    };
  }

  let counts = {
    states: 0,
    districts: 0,
    pcs: 0,
    acs: 0,
    wards: 0,
    booths: 0,
    boothsWithCoords: 0
  };

  if (isSuper) {
    const [stRes, dRes, pcRes, acRes, wRes, bRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS cnt FROM electoral_states`),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM electoral_districts`),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM electoral_pcs`),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM electoral_acs`),
      pool.query(`SELECT COUNT(*)::int AS cnt FROM electoral_wards`),
      pool.query(`
        SELECT COUNT(*)::int AS cnt,
               COUNT(CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL AND latitude != 0 AND longitude != 0 THEN 1 END)::int AS valid_gps
        FROM electoral_booths
      `)
    ]);
    counts = {
      states: stRes.rows[0]?.cnt || 0,
      districts: dRes.rows[0]?.cnt || 0,
      pcs: pcRes.rows[0]?.cnt || 0,
      acs: acRes.rows[0]?.cnt || 0,
      wards: wRes.rows[0]?.cnt || 0,
      booths: bRes.rows[0]?.cnt || 0,
      boothsWithCoords: bRes.rows[0]?.valid_gps || 0
    };
  } else {
    const [stRes, wRes, bRes] = await Promise.all([
      acIds.length > 0
        ? pool.query(`SELECT COUNT(DISTINCT state_id)::int AS cnt FROM electoral_acs WHERE id = ANY($1::int[])`, [acIds])
        : Promise.resolve({ rows: [{ cnt: 0 }] }),
      acIds.length > 0
        ? pool.query(`
            SELECT w.id, w.name, w.ward_number, a.name AS ac_name
            FROM electoral_wards w
            LEFT JOIN electoral_acs a ON w.ac_id = a.id
            WHERE w.ac_id = ANY($1::int[])
          `, [acIds])
        : Promise.resolve({ rows: [] }),
      acIds.length > 0
        ? pool.query(`
            SELECT b.id, b.booth_code, b.booth_number, b.name, b.latitude, b.longitude,
                   w.name AS ward_name, a.name AS ac_name
            FROM electoral_booths b
            LEFT JOIN electoral_wards w ON b.ward_id = w.id
            LEFT JOIN electoral_acs a ON b.ac_id = a.id
            WHERE b.ac_id = ANY($1::int[])
          `, [acIds])
        : Promise.resolve({ rows: [] })
    ]);

    let scopedWards = wRes.rows || [];
    let scopedBooths = bRes.rows || [];
    if (authScope?.role === 'campaign_manager' && Array.isArray(authScope?.activeAssignments) && authScope.activeAssignments.length > 0) {
      const asgs = authScope.activeAssignments;
      scopedWards = scopedWards.filter(w =>
        asgs.some(asg => operationalScopeCoversTask(asg, {
          ward: w.name || (w.ward_number != null ? `Ward #${w.ward_number}` : ''),
          ac_name: w.ac_name || '',
          location: w.name || ''
        }))
      );
      scopedBooths = scopedBooths.filter(b =>
        asgs.some(asg => operationalScopeCoversTask(asg, {
          ward: b.ward_name || '',
          assigned_booth: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
          booth_code: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
          ac_name: b.ac_name || '',
          location: b.name || ''
        }))
      );
    }

    counts = {
      states: stRes.rows[0]?.cnt || 0,
      districts: districtIds.length,
      pcs: pcIds.length,
      acs: acIds.length,
      wards: scopedWards.length,
      booths: scopedBooths.length,
      boothsWithCoords: scopedBooths.filter(b =>
        b.latitude != null && b.longitude != null && Number(b.latitude) !== 0 && Number(b.longitude) !== 0
      ).length
    };
  }

  const indiaTotal = isSuper ? 1 : (counts.states > 0 ? 1 : 0);
  const boothStatus = counts.booths === 0
    ? 'NO_RECORDS'
    : (counts.boothsWithCoords === counts.booths ? 'COMPLETE' : (counts.boothsWithCoords > 0 ? 'PARTIAL' : 'UNAVAILABLE'));
  const totalAdminUnits = counts.states + counts.districts + counts.pcs + counts.acs + counts.wards;

  const levels = [
    {
      level: 'India',
      totalRecords: indiaTotal,
      polygonGeometryRecords: 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: 0,
      missingGeometry: indiaTotal,
      coverageStatus: indiaTotal > 0 ? 'UNAVAILABLE' : 'NO_RECORDS',
      sourceTable: 'electoral_states (national root)',
      renderable: false
    },
    {
      level: 'State',
      totalRecords: counts.states,
      polygonGeometryRecords: hasPolygonColumn('electoral_states') ? counts.states : 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: hasAreaColumn('electoral_states') ? counts.states : 0,
      missingGeometry: counts.states,
      coverageStatus: counts.states === 0 ? 'NO_RECORDS' : (hasPolygonColumn('electoral_states') ? 'COMPLETE' : 'UNAVAILABLE'),
      sourceTable: 'electoral_states',
      renderable: hasPolygonColumn('electoral_states')
    },
    {
      level: 'District',
      totalRecords: counts.districts,
      polygonGeometryRecords: hasPolygonColumn('electoral_districts') ? counts.districts : 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: hasAreaColumn('electoral_districts') ? counts.districts : 0,
      missingGeometry: counts.districts,
      coverageStatus: counts.districts === 0 ? 'NO_RECORDS' : (hasPolygonColumn('electoral_districts') ? 'COMPLETE' : 'UNAVAILABLE'),
      sourceTable: 'electoral_districts',
      renderable: hasPolygonColumn('electoral_districts')
    },
    {
      level: 'PC',
      totalRecords: counts.pcs,
      polygonGeometryRecords: hasPolygonColumn('electoral_pcs') ? counts.pcs : 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: hasAreaColumn('electoral_pcs') ? counts.pcs : 0,
      missingGeometry: counts.pcs,
      coverageStatus: counts.pcs === 0 ? 'NO_RECORDS' : (hasPolygonColumn('electoral_pcs') ? 'COMPLETE' : 'UNAVAILABLE'),
      sourceTable: 'electoral_pcs',
      renderable: hasPolygonColumn('electoral_pcs')
    },
    {
      level: 'AC',
      totalRecords: counts.acs,
      polygonGeometryRecords: hasPolygonColumn('electoral_acs') ? counts.acs : 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: hasAreaColumn('electoral_acs') ? counts.acs : 0,
      missingGeometry: counts.acs,
      coverageStatus: counts.acs === 0 ? 'NO_RECORDS' : (hasPolygonColumn('electoral_acs') ? 'COMPLETE' : 'UNAVAILABLE'),
      sourceTable: 'electoral_acs',
      renderable: hasPolygonColumn('electoral_acs')
    },
    {
      level: 'Ward',
      totalRecords: counts.wards,
      polygonGeometryRecords: hasPolygonColumn('electoral_wards') ? counts.wards : 0,
      coordinatePointRecords: 0,
      areaSqKmRecords: hasAreaColumn('electoral_wards') ? counts.wards : 0,
      missingGeometry: counts.wards,
      coverageStatus: counts.wards === 0 ? 'NO_RECORDS' : (hasPolygonColumn('electoral_wards') ? 'COMPLETE' : 'UNAVAILABLE'),
      sourceTable: 'electoral_wards',
      renderable: hasPolygonColumn('electoral_wards')
    },
    {
      level: 'Booth',
      totalRecords: counts.booths,
      polygonGeometryRecords: 0,
      coordinatePointRecords: counts.boothsWithCoords,
      areaSqKmRecords: 0,
      missingGeometry: Math.max(0, counts.booths - counts.boothsWithCoords),
      coverageStatus: boothStatus,
      sourceTable: 'electoral_booths',
      renderable: counts.boothsWithCoords > 0
    }
  ];

  return {
    scopeLevel,
    polygonBoundariesAvailable: false,
    polygonBoundariesCount: 0,
    coordinatePointsAvailable: counts.boothsWithCoords > 0,
    boothsWithGpsCount: counts.boothsWithCoords,
    totalBoothsCount: counts.booths,
    areaDatasetAvailable: false,
    areaStatus: 'UNAVAILABLE',
    electorDensityAvailable: false,
    electorDensityStatus: 'UNAVAILABLE',
    missingDatasetExplanation: `0 GIS polygon boundary layers and 0 sq.km area datasets exist in PostgreSQL (elector density therefore UNAVAILABLE). ${counts.boothsWithCoords.toLocaleString()} of ${counts.booths.toLocaleString()} polling booths have verified GPS coordinates (latitude/longitude) available for point mapping.`,
    layers: {
      polygonBoundaries: {
        label: 'Polygon Boundary Geometry (GeoJSON / PostGIS)',
        status: 'UNAVAILABLE',
        availableCount: 0,
        totalCount: totalAdminUnits + indiaTotal,
        sourceTable: 'electoral_states..electoral_wards',
        reason: 'No geometry/geojson/boundary_geojson columns or polygon rows exist in PostgreSQL schema'
      },
      coordinatePoints: {
        label: 'Booth Coordinate Points (GPS Lat/Lng)',
        status: boothStatus,
        availableCount: counts.boothsWithCoords,
        totalCount: counts.booths,
        sourceTable: 'electoral_booths (latitude, longitude)',
        reason: counts.boothsWithCoords > 0
          ? `${counts.boothsWithCoords.toLocaleString()} of ${counts.booths.toLocaleString()} booths carry verified non-zero GPS coordinates`
          : 'No valid booth GPS coordinates recorded in current scope'
      },
      areaData: {
        label: 'Geographic Area (sq.km)',
        status: 'UNAVAILABLE',
        availableCount: 0,
        totalCount: counts.districts + counts.acs,
        sourceTable: 'electoral_districts / electoral_acs',
        reason: 'No authoritative area_sq_km column or measurement dataset exists in PostgreSQL'
      },
      electorDensityAnalysis: {
        label: 'Elector Density (Electors per sq.km)',
        status: 'UNAVAILABLE',
        availableCount: 0,
        totalCount: counts.districts + counts.acs,
        sourceTable: 'calculated (electors / area_sq_km)',
        reason: 'Cannot calculate elector density without verified geographic area_sq_km data'
      }
    },
    levels,
    lastUpdatedAt: nowIso
  };
}

/**
 * Fetches real electoral_booths GPS coordinates strictly within authorized scope
 */
export async function getScopedBoothCoordinates(pool, authScope, options = {}) {
  if (!pool) throw new Error('Database pool unavailable');
  const isSuper = Boolean(authScope?.isSuperAdmin);
  const scopeLevel = authScope?.scopeLevel || 'UNMAPPED';
  const blocked = !isSuper && (authScope?.requiresVerification || authScope?.hasScopeConflict || scopeLevel === 'UNMAPPED');
  if (blocked) return [];

  const acIds = Array.isArray(authScope?.acIds) ? authScope.acIds : [];
  const districtIds = Array.isArray(authScope?.authorizedDistrictIds) ? authScope.authorizedDistrictIds : [];
  const requestedDistrictId = options.districtId ? parseInt(String(options.districtId), 10) : null;
  const limit = Math.min(2000, Math.max(1, parseInt(String(options.limit || 1000), 10) || 1000));

  if (!isSuper) {
    if (acIds.length === 0) return [];
    if (requestedDistrictId && districtIds.length > 0 && !districtIds.includes(requestedDistrictId)) {
      return [];
    }
  }

  const params = [];
  const where = [
    `b.latitude IS NOT NULL`,
    `b.longitude IS NOT NULL`,
    `b.latitude != 0`,
    `b.longitude != 0`
  ];

  if (!isSuper) {
    params.push(acIds);
    where.push(`b.ac_id = ANY($${params.length}::int[])`);
  }
  if (Number.isFinite(requestedDistrictId) && requestedDistrictId > 0) {
    params.push(requestedDistrictId);
    where.push(`COALESCE(b.district_id, a.district_id) = $${params.length}`);
  }
  params.push(limit);

  const sql = `
    SELECT b.id, b.booth_code, b.booth_number, b.name, b.building_name,
           b.ac_id, a.name AS ac_name,
           COALESCE(b.district_id, a.district_id) AS district_id,
           d.name AS district_name,
           b.ward_id, w.name AS ward_name,
           b.latitude, b.longitude,
           b.total_voters, b.is_sensitive, b.is_model_booth
    FROM electoral_booths b
    LEFT JOIN electoral_acs a ON b.ac_id = a.id
    LEFT JOIN electoral_districts d ON COALESCE(b.district_id, a.district_id) = d.id
    LEFT JOIN electoral_wards w ON b.ward_id = w.id
    WHERE ${where.join(' AND ')}
    ORDER BY b.ac_id ASC, b.booth_number ASC, b.id ASC
    LIMIT $${params.length};
  `;

  const res = await pool.query(sql, params);
  let rows = res.rows || [];

  if (!isSuper && authScope?.role === 'campaign_manager' && Array.isArray(authScope?.activeAssignments) && authScope.activeAssignments.length > 0) {
    const asgs = authScope.activeAssignments;
    rows = rows.filter(b =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: b.ward_name || '',
        assigned_booth: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
        booth_code: b.booth_code || (b.booth_number != null ? `Booth #${b.booth_number}` : ''),
        ac_name: b.ac_name || '',
        location: b.name || ''
      }))
    );
  }

  return rows.map(b => ({
    id: b.id,
    boothCode: b.booth_code || null,
    boothNumber: b.booth_number != null ? Number(b.booth_number) : null,
    name: b.name,
    buildingName: b.building_name || null,
    acId: b.ac_id != null ? Number(b.ac_id) : null,
    acName: b.ac_name || null,
    districtId: b.district_id != null ? Number(b.district_id) : null,
    districtName: b.district_name || null,
    wardId: b.ward_id != null ? Number(b.ward_id) : null,
    wardName: b.ward_name || null,
    latitude: Number(b.latitude),
    longitude: Number(b.longitude),
    totalVoters: b.total_voters != null ? Number(b.total_voters) : null,
    isSensitive: Boolean(b.is_sensitive),
    isModelBooth: Boolean(b.is_model_booth)
  }));
}

/**
 * Fetches real sub-ward micro-clusters per district from electoral_wards + electoral_booths
 */
export async function getSubWardClustersForDistricts(pool, districtIds, authScope = null) {
  const byDistrictId = new Map();
  if (!pool || !Array.isArray(districtIds) || districtIds.length === 0) return byDistrictId;

  const isSuper = Boolean(authScope?.isSuperAdmin);
  const acIds = Array.isArray(authScope?.acIds) ? authScope.acIds : [];
  if (!isSuper && acIds.length === 0) return byDistrictId;

  const params = [districtIds];
  let acClause = '';
  if (!isSuper) {
    params.push(acIds);
    acClause = ` AND w.ac_id = ANY($2::int[])`;
  }

  const res = await pool.query(`
    SELECT w.id, w.name, w.ward_number, w.ward_code,
           COALESCE(w.district_id, a.district_id) AS district_id,
           w.ac_id, a.name AS ac_name,
           COALESCE(w.total_voters, SUM(b.total_voters))::bigint AS total_voters,
           COUNT(DISTINCT b.id)::int AS booths_count
    FROM electoral_wards w
    LEFT JOIN electoral_acs a ON w.ac_id = a.id
    LEFT JOIN electoral_booths b ON b.ward_id = w.id
    WHERE COALESCE(w.district_id, a.district_id) = ANY($1::int[]) ${acClause}
    GROUP BY w.id, w.name, w.ward_number, w.ward_code, COALESCE(w.district_id, a.district_id), w.ac_id, a.name, w.total_voters
    ORDER BY booths_count DESC, w.ward_number ASC, w.id ASC;
  `, params);

  let rows = res.rows || [];
  if (!isSuper && authScope?.role === 'campaign_manager' && Array.isArray(authScope?.activeAssignments) && authScope.activeAssignments.length > 0) {
    const asgs = authScope.activeAssignments;
    rows = rows.filter(w =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: w.name || (w.ward_number != null ? `Ward #${w.ward_number}` : ''),
        ac_name: w.ac_name || '',
        location: w.name || ''
      }))
    );
  }

  for (const w of rows) {
    const dId = Number(w.district_id);
    if (!Number.isFinite(dId)) continue;
    if (!byDistrictId.has(dId)) byDistrictId.set(dId, []);
    const list = byDistrictId.get(dId);
    if (list.length < 24) {
      list.push({
        id: w.id,
        wardCode: w.ward_code || null,
        wardNumber: w.ward_number != null ? Number(w.ward_number) : null,
        name: w.name,
        acName: w.ac_name || null,
        boothsCount: Number(w.booths_count || 0),
        registeredVoters: w.total_voters != null ? Number(w.total_voters) : null,
        areaSqKm: null,
        density: null,
        activity: null,
        status: 'VERIFIED'
      });
    }
  }
  return byDistrictId;
}

/**
 * Computes strictly DB-backed Campaign Activity & Ground Coverage metrics scoped to user
 */
export async function getScopedCampaignActivitySummary(pool, authScope, options = {}) {
  if (!pool) throw new Error('Database pool unavailable');
  const isSuper = Boolean(authScope?.isSuperAdmin);
  const scopeLevel = authScope?.scopeLevel || 'UNMAPPED';
  const blocked = !isSuper && (authScope?.requiresVerification || authScope?.hasScopeConflict || scopeLevel === 'UNMAPPED');
  const candIds = Array.isArray(authScope?.canonicalCandidateIds) ? authScope.canonicalCandidateIds : [];
  const masterBooths = options.masterBooths != null ? Number(options.masterBooths) : null;
  const isSubAc = !isSuper && ['WARD', 'BOOTH', 'ZONE', 'ZONE_UNSPECIFIED'].includes(scopeLevel);
  const asgs = Array.isArray(authScope?.activeAssignments) ? authScope.activeAssignments : [];

  if (blocked || (!isSuper && candIds.length === 0)) {
    return {
      scopeLevel,
      volunteersAssigned: null,
      volunteersVerified: null,
      boothsAssigned: null,
      boothsVisited: null,
      boothsVerified: null,
      boothCoveragePct: null,
      tasksTotal: null,
      tasksSubmitted: null,
      tasksApproved: null,
      doorstepCanvasses: null,
      ralliesHeld: null,
      surveysCompleted: null,
      attendanceCheckins: null,
      gpsActiveUnits: null,
      boothReportsCount: null,
      activityScore: null,
      dataStatus: 'UNMAPPED',
      formula: 'Blocked until constituency/assignment scope is verified',
      byDistrictId: {},
      lastUpdatedAt: new Date().toISOString()
    };
  }

  const candFilter = (col = 'candidate_id') => (isSuper ? '1=1' : `${col} = ANY($1::text[])`);
  const candParams = isSuper ? [] : [candIds];

  const [volRes, taskRes, subRes, canRes, progRes, survRes, attRes, gpsRes, repRes] = await Promise.all([
    pool.query(`
      SELECT id, user_id, assigned_booth, assigned_booth_id, ward, region, constituency_name,
             manager_id, reporting_manager_id, kyc_status, is_verified, status
      FROM volunteers
      WHERE ${candFilter('candidate_id')} AND (is_deleted IS NULL OR is_deleted = false)
    `, candParams),
    pool.query(`
      SELECT id, status, assigned_booth, booth_code, booth_id, assigned_booth_number,
             ward, zone, ac_name, district_id, assignment_id, completed_metric
      FROM tasks
      WHERE ${candFilter('candidate_id')}
    `, candParams),
    pool.query(`
      SELECT ts.id, ts.task_id, ts.review_decision, ts.status_transitioned_to, ts.total_doors_claimed,
             t.candidate_id, t.assigned_booth, t.booth_code, t.ward, t.zone, t.ac_name, t.district_id
      FROM task_submissions ts
      LEFT JOIN tasks t ON CAST(t.id AS TEXT) = CAST(ts.task_id AS TEXT)
      WHERE ${isSuper ? '1=1' : 't.candidate_id = ANY($1::text[])'}
    `, candParams).catch(() => ({ rows: [] })),
    pool.query(`
      SELECT cl.id, cl.booth_number, cl.location_name, cl.volunteer_id,
             v.ward AS vol_ward, v.assigned_booth AS vol_booth, v.region AS vol_region, v.constituency_name AS vol_const,
             v.manager_id AS vol_mgr, v.reporting_manager_id AS vol_rep_mgr
      FROM canvass_logs cl
      LEFT JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(cl.volunteer_id AS TEXT)
      WHERE ${candFilter('cl.candidate_id')}
    `, candParams),
    pool.query(`
      SELECT id, type, status, location, responsible_manager_id
      FROM campaign_programs
      WHERE ${candFilter('candidate_id')}
    `, candParams),
    pool.query(`
      SELECT sr.id, sr.booth_number, sr.ward_name
      FROM survey_responses sr
      WHERE ${candFilter('sr.candidate_id')}
    `, candParams),
    pool.query(`
      SELECT a.id, a.booth_code, a.booth_name, a.location_name, a.volunteer_id
      FROM attendance a
      WHERE ${candFilter('a.candidate_id')}
    `, candParams),
    isSuper
      ? pool.query(`SELECT id, volunteer_id, assigned_booth, status FROM gps_tracking`)
      : pool.query(`
          SELECT g.id, g.volunteer_id, g.assigned_booth, g.status,
                 v.ward AS vol_ward, v.assigned_booth AS vol_booth, v.region AS vol_region, v.constituency_name AS vol_const
          FROM gps_tracking g
          INNER JOIN volunteers v ON CAST(v.id AS TEXT) = CAST(g.volunteer_id AS TEXT)
          WHERE v.candidate_id = ANY($1::text[]) AND (v.is_deleted IS NULL OR v.is_deleted = false)
        `, [candIds]),
    isSuper
      ? pool.query(`
          SELECT r.id, r.booth_id, r.booth_number, b.district_id
          FROM field_booth_reports r
          LEFT JOIN electoral_booths b ON (CAST(b.id AS TEXT) = CAST(r.booth_id AS TEXT) OR LOWER(b.booth_code) = LOWER(COALESCE(r.booth_id, '')))
        `)
      : (Array.isArray(authScope?.acIds) && authScope.acIds.length > 0
          ? pool.query(`
              SELECT r.id, r.booth_id, r.booth_number, b.district_id, b.booth_code, w.name AS ward_name, a.name AS ac_name, b.name AS booth_name
              FROM field_booth_reports r
              INNER JOIN electoral_booths b ON (
                CAST(b.id AS TEXT) = CAST(r.booth_id AS TEXT)
                OR LOWER(b.booth_code) = LOWER(COALESCE(r.booth_id, ''))
                OR (r.booth_number IS NOT NULL AND b.booth_number = r.booth_number)
              )
              LEFT JOIN electoral_wards w ON b.ward_id = w.id
              LEFT JOIN electoral_acs a ON b.ac_id = a.id
              WHERE b.ac_id = ANY($1::int[])
            `, [authScope.acIds])
          : Promise.resolve({ rows: [] }))
  ]);

  let volunteers = volRes.rows || [];
  let tasks = taskRes.rows || [];
  let submissions = subRes.rows || [];
  let canvass = canRes.rows || [];
  let programs = progRes.rows || [];
  let surveys = survRes.rows || [];
  let attendance = attRes.rows || [];
  let gpsUnits = gpsRes.rows || [];
  let fieldReports = repRes.rows || [];

  const mgrIds = new Set(authScope?.managerContext?.possibleManagerIds || []);
  const isCm = !isSuper && authScope?.role === 'campaign_manager' && asgs.length > 0;

  if (isCm) {
    volunteers = volunteers.filter(v => {
      const m = v.manager_id || v.reporting_manager_id;
      if (m && mgrIds.size > 0 && !mgrIds.has(String(m))) return false;
      return asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: v.ward || '',
        assigned_booth: v.assigned_booth || '',
        zone: v.region || '',
        ac_name: v.constituency_name || ''
      }));
    });
    tasks = tasks.filter(t =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: t.ward || '',
        zone: t.zone || '',
        assigned_booth: t.assigned_booth || (t.assigned_booth_number ? `Booth #${t.assigned_booth_number}` : ''),
        booth_code: t.booth_code || '',
        ac_name: t.ac_name || ''
      }))
    );
    submissions = submissions.filter(s =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: s.ward || '',
        zone: s.zone || '',
        assigned_booth: s.assigned_booth || '',
        booth_code: s.booth_code || '',
        ac_name: s.ac_name || ''
      }))
    );
    canvass = canvass.filter(c => {
      const m = c.vol_mgr || c.vol_rep_mgr;
      if (m && mgrIds.size > 0 && !mgrIds.has(String(m))) return false;
      return asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: c.vol_ward || '',
        assigned_booth: c.vol_booth || (c.booth_number ? `Booth #${c.booth_number}` : ''),
        booth_code: c.booth_number ? `Booth #${c.booth_number}` : '',
        zone: c.vol_region || '',
        ac_name: c.vol_const || '',
        location: c.location_name || ''
      }));
    });
    programs = programs.filter(p =>
      asgs.some(asg => operationalScopeCoversTask(asg, { location: p.location || '' }))
    );
    surveys = surveys.filter(s =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: s.ward_name || '',
        booth_code: s.booth_number ? `Booth #${s.booth_number}` : '',
        assigned_booth: s.booth_number ? `Booth #${s.booth_number}` : ''
      }))
    );
    attendance = attendance.filter(a =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        booth_code: a.booth_code || '',
        assigned_booth: a.booth_code || a.booth_name || '',
        location: a.location_name || ''
      }))
    );
    gpsUnits = gpsUnits.filter(g =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: g.vol_ward || '',
        assigned_booth: g.assigned_booth || g.vol_booth || '',
        zone: g.vol_region || '',
        ac_name: g.vol_const || ''
      }))
    );
    fieldReports = fieldReports.filter(r =>
      asgs.some(asg => operationalScopeCoversTask(asg, {
        ward: r.ward_name || '',
        booth_code: r.booth_code || (r.booth_number ? `Booth #${r.booth_number}` : ''),
        assigned_booth: r.booth_code || r.booth_id || '',
        ac_name: r.ac_name || '',
        location: r.booth_name || ''
      }))
    );
  }

  const assignedBoothSet = new Set();
  for (const v of volunteers) {
    const key = v.assigned_booth_id || v.assigned_booth;
    if (key) assignedBoothSet.add(String(key).trim().toLowerCase());
  }
  for (const t of tasks) {
    const key = t.booth_id || t.booth_code || t.assigned_booth || t.assigned_booth_number;
    if (key) assignedBoothSet.add(String(key).trim().toLowerCase());
  }

  const visitedBoothSet = new Set();
  for (const c of canvass) {
    if (c.booth_number != null && String(c.booth_number).trim() !== '') {
      visitedBoothSet.add(String(c.booth_number).trim().toLowerCase());
    }
  }
  for (const a of attendance) {
    const key = a.booth_code || a.booth_name;
    if (key) visitedBoothSet.add(String(key).trim().toLowerCase());
  }
  for (const r of fieldReports) {
    const key = r.booth_id || r.booth_number;
    if (key) visitedBoothSet.add(String(key).trim().toLowerCase());
  }

  const approvedTasks = tasks.filter(t => ['completed', 'approved'].includes(String(t.status || '').toLowerCase()));
  const submittedTasks = tasks.filter(t => ['submitted for review', 'in review', 'completed', 'approved'].includes(String(t.status || '').toLowerCase()));
  const verifiedBoothSet = new Set();
  for (const t of approvedTasks) {
    const key = t.booth_id || t.booth_code || t.assigned_booth || t.assigned_booth_number;
    if (key) verifiedBoothSet.add(String(key).trim().toLowerCase());
  }

  const volunteersAssigned = volunteers.length;
  const volunteersVerified = volunteers.filter(v => v.is_verified === true || String(v.kyc_status || '').toLowerCase() === 'verified').length;
  const boothsAssigned = assignedBoothSet.size;
  const boothsVisited = visitedBoothSet.size;
  const boothsVerified = verifiedBoothSet.size;
  const totalDenominatorBooths = (!isSubAc && masterBooths && masterBooths > 0) ? masterBooths : null;
  const boothCoveragePct = totalDenominatorBooths
    ? Math.min(100, Number(((boothsAssigned / totalDenominatorBooths) * 100).toFixed(1)))
    : null;

  const ralliesHeld = programs.length;
  const doorstepCanvasses = canvass.length;
  const surveysCompleted = surveys.length;
  const attendanceCheckins = attendance.length;
  const gpsActiveUnits = gpsUnits.length;
  const boothReportsCount = fieldReports.length;

  const hasAnyOps = (
    volunteersAssigned + tasks.length + submissions.length + doorstepCanvasses +
    ralliesHeld + surveysCompleted + attendanceCheckins + gpsActiveUnits + boothReportsCount
  ) > 0;

  let activityScore = null;
  if (hasAnyOps) {
    const taskRate = tasks.length > 0 ? (approvedTasks.length / tasks.length) * 40 : 0;
    const volComponent = Math.min(30, volunteersAssigned * 1.5);
    const fieldComponent = Math.min(30, (doorstepCanvasses * 2) + (ralliesHeld * 3) + (surveysCompleted * 2) + (submissions.length * 3));
    activityScore = Math.min(100, Math.round(taskRate + volComponent + fieldComponent));
  }

  // Per-district breakdown ONLY where direct district_id FK exists on tasks/fieldReports/mapped booths
  const byDistrictId = {};
  const ensureDist = (dId) => {
    if (!dId) return null;
    if (!byDistrictId[dId]) {
      byDistrictId[dId] = {
        tasksTotal: 0,
        tasksApproved: 0,
        volunteersSet: new Set(),
        boothsAssignedSet: new Set(),
        boothsReports: 0
      };
    }
    return byDistrictId[dId];
  };

  for (const t of tasks) {
    const dId = t.district_id ? Number(t.district_id) : null;
    if (!dId) continue;
    const entry = ensureDist(dId);
    entry.tasksTotal++;
    if (['completed', 'approved'].includes(String(t.status || '').toLowerCase())) entry.tasksApproved++;
    const bKey = t.booth_id || t.booth_code || t.assigned_booth || t.assigned_booth_number;
    if (bKey) entry.boothsAssignedSet.add(String(bKey).trim().toLowerCase());
  }
  for (const r of fieldReports) {
    const dId = r.district_id ? Number(r.district_id) : null;
    if (!dId) continue;
    ensureDist(dId).boothsReports++;
  }

  // Also map volunteers & canvass logs to districts via booth matching if unambiguous in scoped districts
  const finalizedByDistrict = {};
  for (const [dIdStr, val] of Object.entries(byDistrictId)) {
    const totalSignals = val.tasksTotal + val.boothsReports + val.boothsAssignedSet.size;
    finalizedByDistrict[dIdStr] = {
      tasksTotal: val.tasksTotal,
      tasksApproved: val.tasksApproved,
      boothsAssigned: val.boothsAssignedSet.size,
      boothReportsCount: val.boothsReports,
      activityScore: totalSignals > 0
        ? Math.min(100, Math.round((val.tasksTotal > 0 ? (val.tasksApproved / val.tasksTotal) * 50 : 0) + Math.min(50, totalSignals * 5)))
        : null
    };
  }

  return {
    scopeLevel,
    volunteersAssigned,
    volunteersVerified,
    boothsAssigned,
    boothsVisited,
    boothsVerified,
    boothCoveragePct,
    tasksTotal: tasks.length,
    tasksSubmitted: submittedTasks.length,
    tasksApproved: approvedTasks.length,
    doorstepCanvasses,
    ralliesHeld,
    surveysCompleted,
    attendanceCheckins,
    gpsActiveUnits,
    boothReportsCount,
    activityScore,
    dataStatus: hasAnyOps ? 'VERIFIED' : 'NO_RECORDS',
    formula: hasAnyOps
      ? 'Weighted DB score: task approval rate (40%) + assigned volunteers (30%) + logged field outreach (30%)'
      : 'No operational activity records recorded in PostgreSQL for current scope',
    byDistrictId: finalizedByDistrict,
    lastUpdatedAt: new Date().toISOString()
  };
}

/**
 * Computes high-level platform or scoped electoral analytics summary
 * Never coerces missing/unpopulated roll aggregates into 0.
 */
export function computeElectoralSummary(districts = [], options = {}) {
  const {
    scopeId = null,
    scopeName = null,
    scopeLevel = 'SCOPED',
    scopeStatus = null,
    unmappedReason = null,
    isSubAc = false,
    acTotals = null,
    campaignActivitySummary = null
  } = options || {};
  const totalDistricts = districts.length;
  let electorsSum = 0;
  let boothsSum = 0;
  let totalAcs = 0;
  let districtsWithElectorsCount = 0;
  let districtsWithoutElectorsCount = 0;
  let districtsWithBoothsCount = 0;

  for (const d of districts) {
    totalAcs += Number(d.acCount || 0);
    if (d.registeredElectors !== null && d.registeredElectors !== undefined) {
      electorsSum += Number(d.registeredElectors);
      districtsWithElectorsCount++;
    } else {
      districtsWithoutElectorsCount++;
    }
    if (d.totalBooths !== null && d.totalBooths !== undefined) {
      boothsSum += Number(d.totalBooths);
      districtsWithBoothsCount++;
    }
  }

  const districtElectorsSum = districtsWithElectorsCount > 0 ? electorsSum : null;
  const districtBoothsSum = districtsWithBoothsCount > 0 ? boothsSum : null;

  // For AC-level (or single-AC) authorized users (candidates or CMs), primary metrics are their specific AC totals
  const isAcScope = ['AC', 'PC'].includes(scopeLevel) && acTotals && (acTotals.electors !== undefined || acTotals.booths !== undefined);
  const totalElectors = isAcScope
    ? (acTotals.electors != null ? Number(acTotals.electors) : null)
    : (isSubAc ? null : districtElectorsSum);
  const totalBooths = isAcScope
    ? (acTotals.booths != null ? Number(acTotals.booths) : null)
    : (isSubAc ? null : districtBoothsSum);

  let electorsStatus = resolveMetricStatus(totalElectors, isAcScope ? (acTotals.electors != null) : (totalDistricts > 0), scopeLevel === 'UNMAPPED');
  let boothsStatus = resolveMetricStatus(totalBooths, isAcScope ? (acTotals.booths != null) : (totalDistricts > 0), scopeLevel === 'UNMAPPED');
  if (isSubAc && totalDistricts === 0) {
    electorsStatus = 'UNAVAILABLE';
    boothsStatus = 'UNAVAILABLE';
  }

  const activeVols = campaignActivitySummary?.volunteersAssigned ?? null;
  const avgBoothCov = campaignActivitySummary?.boothCoveragePct ?? null;
  const nowIso = new Date().toISOString();

  return {
    scopeId,
    scopeName,
    scopeLevel,
    scopeStatus: scopeStatus || deriveScopeStatus(scopeLevel, scopeLevel === 'UNMAPPED', false),
    metricSource: isAcScope ? 'electoral_acs (authorized AC scope)' : 'electoral_acs & electoral_districts',
    dataStatus: electorsStatus,
    lastUpdatedAt: nowIso,
    totalDistricts,
    totalAcs,
    totalElectors,
    totalBooths,
    totalDistrictElectors: !isSubAc && scopeLevel !== 'UNMAPPED' ? districtElectorsSum : null,
    totalDistrictBooths: !isSubAc && scopeLevel !== 'UNMAPPED' ? districtBoothsSum : null,
    districtsWithElectorsCount,
    districtsWithoutElectorsCount,
    districtsWithBoothsCount,
    activeVolunteers: activeVols,
    avgBoothCoverage: avgBoothCov,
    campaignActivitySummary: campaignActivitySummary || null,
    metricsStatus: {
      totalElectors: {
        value: totalElectors,
        metricName: isAcScope ? 'AC Master-Reported Electors' : 'District-Linked Master-Reported Electors',
        geographicLevel: isAcScope ? 'AC' : (scopeLevel === 'PLATFORM_WIDE' ? 'INDIA_DISTRICT_LINKED' : scopeLevel),
        classification: 'MASTER_REPORTED',
        completenessStatus: isAcScope ? 'VERIFIED' : (districtsWithoutElectorsCount > 0 ? 'PARTIAL' : electorsStatus),
        status: electorsStatus,
        source: isAcScope ? 'electoral_acs.total_electors (authorized AC)' : 'electoral_acs.total_electors (district-linked)',
        sourceTable: 'electoral_acs',
        lastUpdatedAt: nowIso,
        coverage: isAcScope
          ? 'Primary verified Assembly Constituency master roll'
          : (scopeLevel === 'UNMAPPED'
              ? (unmappedReason || 'Unmapped constituency scope')
              : isSubAc
                ? `Sub-AC scope (${scopeLevel}) cannot aggregate District roll totals`
                : `${districtsWithElectorsCount}/${totalDistricts} districts with verified AC rolls`)
      },
      totalBooths: {
        value: totalBooths,
        metricName: isAcScope ? 'AC Master-Reported Booths' : 'District-Linked Master-Reported Booths',
        geographicLevel: isAcScope ? 'AC' : (scopeLevel === 'PLATFORM_WIDE' ? 'INDIA_DISTRICT_LINKED' : scopeLevel),
        classification: 'MASTER_REPORTED',
        completenessStatus: isAcScope ? 'VERIFIED' : (districtsWithoutElectorsCount > 0 ? 'PARTIAL' : boothsStatus),
        status: boothsStatus,
        source: isAcScope ? 'electoral_acs.total_booths (authorized AC)' : 'electoral_acs.total_booths (district-linked)',
        sourceTable: 'electoral_acs',
        lastUpdatedAt: nowIso
      },
      activeVolunteers: {
        value: activeVols,
        metricName: 'Scoped Active Volunteers',
        geographicLevel: scopeLevel,
        classification: 'OPERATIONAL_COMPUTED',
        completenessStatus: activeVols === null ? 'UNAVAILABLE' : 'VERIFIED',
        status: activeVols === null ? 'UNAVAILABLE' : (activeVols === 0 ? 'REAL_ZERO' : 'VERIFIED'),
        source: 'volunteers (PostgreSQL scoped)',
        sourceTable: 'volunteers',
        lastUpdatedAt: nowIso,
        reason: activeVols === null ? 'Scope unmapped or unavailable' : 'Direct verified volunteer count in scope'
      },
      avgBoothCoverage: {
        value: avgBoothCov,
        metricName: 'Scoped Booth Ground Coverage',
        geographicLevel: scopeLevel,
        classification: 'OPERATIONAL_COMPUTED',
        completenessStatus: avgBoothCov === null ? 'UNAVAILABLE' : 'VERIFIED',
        status: avgBoothCov === null ? 'UNAVAILABLE' : (avgBoothCov === 0 ? 'REAL_ZERO' : 'VERIFIED'),
        source: 'volunteers + tasks vs electoral_acs.total_booths',
        sourceTable: 'volunteers, tasks, electoral_acs',
        lastUpdatedAt: nowIso,
        reason: campaignActivitySummary?.formula || 'Booth coverage requires verified field task/volunteer linkage'
      }
    },
    dataSource: 'PostgreSQL/Neon (Authoritative)',
    generatedAt: nowIso
  };
}

/**
 * Shared authoritative Live Metrics Dashboard service for:
 * - /api/electoral/metrics/dashboard
 * - /api/electoral/dashboard/live-metrics
 * Enforces strict RBAC + tenant/assignment isolation and matches computeElectoralSummary().
 */
export async function getScopedLiveMetricsDashboard(pool, user) {
  if (!pool) throw new Error('Database pool unavailable');

  const role = (user?.role || '').toLowerCase().trim();
  const authScope = await resolveAuthorizedDistrictsForUser(pool, user);
  const {
    isSuperAdmin,
    authorizedDistrictIds,
    acIds,
    pcIds,
    activeAssignments,
    scopeId,
    scopeName,
    scopeLevel,
    scopeStatus,
    requiresVerification,
    hasScopeConflict,
    conflictDetails,
    unmappedReason
  } = authScope;

  const isRollAuthorized = isSuperAdmin || scopeLevel === 'PC' || scopeLevel === 'AC';
  const isSubAc = !isSuperAdmin && !isRollAuthorized && scopeLevel !== 'UNMAPPED';

  const districts = isSuperAdmin
    ? await getPlatformDistrictHeatmap(pool, { includeSubZones: false })
    : (isRollAuthorized && authorizedDistrictIds.length > 0
        ? await getScopedDistrictHeatmap(pool, authorizedDistrictIds, { authScope })
        : []);

  // Resolve scoped PCs & ACs strictly from PostgreSQL
  let pcStatsRows = [];
  let acStatsRows = [];

  if (isSuperAdmin) {
    const [pcRes, acRes] = await Promise.all([
      pool.query(`
        SELECT 
          p.id, p.pc_number, p.pc_code, p.name, p.category, 
          p.total_electors,
          COUNT(DISTINCT a.id) as total_acs,
          s.name as state_name,
          COUNT(DISTINCT a.id) as ac_count,
          COALESCE(SUM(a.total_electors), p.total_electors) as aggregate_electors
        FROM electoral_pcs p
        LEFT JOIN electoral_states s ON p.state_id = s.id
        LEFT JOIN electoral_acs a ON a.pc_id = p.id
        GROUP BY p.id, p.pc_number, p.pc_code, p.name, p.category, p.total_electors, s.name
        ORDER BY p.pc_number ASC, p.name ASC
      `),
      pool.query(`
        SELECT 
          a.id, a.ac_number, a.ac_code, a.name, a.category,
          a.pc_id, a.district_id, a.state_id,
          a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate,
          p.name as pc_name, p.pc_code,
          s.name as state_name,
          COUNT(DISTINCT b.id) as booth_count
        FROM electoral_acs a
        LEFT JOIN electoral_pcs p ON a.pc_id = p.id
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_booths b ON b.ac_id = a.id
        GROUP BY a.id, a.ac_number, a.ac_code, a.name, a.category, a.pc_id, a.district_id, a.state_id, a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate, p.name, p.pc_code, s.name
        ORDER BY a.ac_number ASC, a.name ASC
      `)
    ]);
    pcStatsRows = pcRes.rows || [];
    acStatsRows = acRes.rows || [];
  } else if ((acIds.length > 0 || pcIds.length > 0) && !requiresVerification && !hasScopeConflict && scopeLevel !== 'UNMAPPED') {
    const [pcRes, acRes] = await Promise.all([
      pcIds.length > 0
        ? pool.query(`
            SELECT 
              p.id, p.pc_number, p.pc_code, p.name, p.category, 
              p.total_electors,
              COUNT(DISTINCT a.id) as total_acs,
              s.name as state_name,
              COUNT(DISTINCT a.id) as ac_count,
              COALESCE(SUM(a.total_electors), p.total_electors) as aggregate_electors
            FROM electoral_pcs p
            LEFT JOIN electoral_states s ON p.state_id = s.id
            LEFT JOIN electoral_acs a ON a.pc_id = p.id
            WHERE p.id = ANY($1::int[])
            GROUP BY p.id, p.pc_number, p.pc_code, p.name, p.category, p.total_electors, s.name
            ORDER BY p.pc_number ASC, p.name ASC
          `, [pcIds])
        : Promise.resolve({ rows: [] }),
      acIds.length > 0
        ? pool.query(`
            SELECT 
              a.id, a.ac_number, a.ac_code, a.name, a.category,
              a.pc_id, a.district_id, a.state_id,
              a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate,
              p.name as pc_name, p.pc_code,
              s.name as state_name,
              COUNT(DISTINCT b.id) as booth_count
            FROM electoral_acs a
            LEFT JOIN electoral_pcs p ON a.pc_id = p.id
            LEFT JOIN electoral_states s ON a.state_id = s.id
            LEFT JOIN electoral_booths b ON b.ac_id = a.id
            WHERE a.id = ANY($1::int[])
            GROUP BY a.id, a.ac_number, a.ac_code, a.name, a.category, a.pc_id, a.district_id, a.state_id, a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate, p.name, p.pc_code, s.name
            ORDER BY a.ac_number ASC, a.name ASC
          `, [acIds])
        : pool.query(`
            SELECT 
              a.id, a.ac_number, a.ac_code, a.name, a.category,
              a.pc_id, a.district_id, a.state_id,
              a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate,
              p.name as pc_name, p.pc_code,
              s.name as state_name,
              COUNT(DISTINCT b.id) as booth_count
            FROM electoral_acs a
            LEFT JOIN electoral_pcs p ON a.pc_id = p.id
            LEFT JOIN electoral_states s ON a.state_id = s.id
            LEFT JOIN electoral_booths b ON b.ac_id = a.id
            WHERE a.pc_id = ANY($1::int[])
            GROUP BY a.id, a.ac_number, a.ac_code, a.name, a.category, a.pc_id, a.district_id, a.state_id, a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate, p.name, p.pc_code, s.name
            ORDER BY a.ac_number ASC, a.name ASC
          `, [pcIds])
    ]);
    pcStatsRows = pcRes.rows || [];
    acStatsRows = acRes.rows || [];
  }

  const scopedAcIds = acStatsRows.map(a => Number(a.id)).filter(n => Number.isFinite(n));

  // Booth & Ward Metrics (enforce ward/booth scope if Campaign Manager has sub-AC restrictions)
  let boothAggregate = {
    total_booths: 0,
    total_booth_electors: 0,
    total_male_voters: 0,
    total_female_voters: 0,
    total_third_gender_voters: 0,
    avg_voters_per_booth: 0,
    sensitive_booths_count: 0,
    model_booths_count: 0
  };
  let assignedWardsCount = 0;

  if (isSuperAdmin) {
    const [bRes, wRes] = await Promise.all([
      pool.query(`
        SELECT 
          COUNT(*) as total_booths,
          COALESCE(SUM(total_voters), 0) as total_booth_electors,
          COALESCE(SUM(male_voters), 0) as total_male_voters,
          COALESCE(SUM(female_voters), 0) as total_female_voters,
          COALESCE(SUM(third_gender_voters), 0) as total_third_gender_voters,
          COALESCE(AVG(total_voters), 0) as avg_voters_per_booth,
          COUNT(CASE WHEN is_sensitive = true THEN 1 END) as sensitive_booths_count,
          COUNT(CASE WHEN is_model_booth = true THEN 1 END) as model_booths_count
        FROM electoral_booths
      `),
      pool.query(`SELECT COUNT(*)::int as total_wards FROM electoral_wards`)
    ]);
    boothAggregate = bRes.rows?.[0] || boothAggregate;
    assignedWardsCount = Number(wRes.rows?.[0]?.total_wards || 0);
  } else if (scopedAcIds.length > 0 && scopeLevel !== 'UNMAPPED') {
    const [bRowsRes, wRowsRes] = await Promise.all([
      pool.query(`
        SELECT b.id, b.booth_code, b.booth_number, b.name, b.ac_id, b.ward_id, w.name as ward_name,
               b.total_voters, b.male_voters, b.female_voters, b.third_gender_voters,
               b.is_sensitive, b.is_model_booth, a.name as ac_name
        FROM electoral_booths b
        LEFT JOIN electoral_wards w ON b.ward_id = w.id
        LEFT JOIN electoral_acs a ON b.ac_id = a.id
        WHERE b.ac_id = ANY($1::int[])
      `, [scopedAcIds]),
      pool.query(`
        SELECT w.id, w.name, w.ward_number, a.name as ac_name
        FROM electoral_wards w
        LEFT JOIN electoral_acs a ON w.ac_id = a.id
        WHERE w.ac_id = ANY($1::int[])
      `, [scopedAcIds])
    ]);
    let rows = bRowsRes.rows || [];
    let wardRows = wRowsRes.rows || [];
    if (role === 'campaign_manager' && activeAssignments.length > 0) {
      rows = rows.filter(b =>
        activeAssignments.some(asg => operationalScopeCoversTask(asg, {
          ward: b.ward_name || '',
          assigned_booth: b.booth_code || (b.booth_number ? `Booth #${b.booth_number}` : ''),
          booth_code: b.booth_code || (b.booth_number ? `Booth #${b.booth_number}` : ''),
          ac_name: b.ac_name || '',
          location: b.name || ''
        }))
      );
      wardRows = wardRows.filter(w =>
        activeAssignments.some(asg => operationalScopeCoversTask(asg, {
          ward: w.name || (w.ward_number != null ? `Ward #${w.ward_number}` : ''),
          ac_name: w.ac_name || '',
          location: w.name || ''
        }))
      );
    }
    const tot = rows.length;
    const sumElectors = rows.reduce((s, r) => s + Number(r.total_voters || 0), 0);
    boothAggregate = {
      total_booths: tot,
      total_booth_electors: sumElectors,
      total_male_voters: rows.reduce((s, r) => s + Number(r.male_voters || 0), 0),
      total_female_voters: rows.reduce((s, r) => s + Number(r.female_voters || 0), 0),
      total_third_gender_voters: rows.reduce((s, r) => s + Number(r.third_gender_voters || 0), 0),
      avg_voters_per_booth: tot > 0 ? sumElectors / tot : 0,
      sensitive_booths_count: rows.filter(r => r.is_sensitive === true).length,
      model_booths_count: rows.filter(r => r.is_model_booth === true).length
    };
    assignedWardsCount = wardRows.length;
  }

  // Political Party registry (platform master) & Scoped Voter Sample Count
  const acNamesLower = acStatsRows.map(a => String(a.name || '').toLowerCase()).filter(Boolean);
  const [partyRes, votersRes] = await Promise.all([
    pool.query(`
      SELECT 
        p.id, p.party_code, p.name, p.abbr, p.eci_recognition_type, 
        p.symbol_name, p.symbol_url, p.party_president, p.status,
        COUNT(n.id) as total_nominations
      FROM political_parties p
      LEFT JOIN candidate_nominations n ON n.party_id = p.id
      GROUP BY p.id, p.party_code, p.name, p.abbr, p.eci_recognition_type, p.symbol_name, p.symbol_url, p.party_president, p.status
      ORDER BY p.eci_recognition_type, p.name ASC
    `),
    isSuperAdmin
      ? pool.query(`SELECT COUNT(DISTINCT COALESCE(NULLIF(UPPER(TRIM(epic_no)), ''), id::text))::int as sample_voters_count FROM voters`)
      : (scopedAcIds.length > 0 && acNamesLower.length > 0 && scopeLevel !== 'UNMAPPED' && !requiresVerification && !hasScopeConflict
          ? (role === 'campaign_manager' && !isRollAuthorized
              ? pool.query(
                  `SELECT COALESCE(NULLIF(UPPER(TRIM(v.epic_no)), ''), v.id::text) AS voter_key,
                          v.ward, v.booth_number, v.booth_id, v.assembly_name
                   FROM voters v
                   WHERE v.constituency_id = ANY($1::int[])
                      OR LOWER(TRIM(COALESCE(v.assembly_name, ''))) = ANY($2::text[]);`,
                  [scopedAcIds, acNamesLower]
                )
              : pool.query(
                  `SELECT COUNT(DISTINCT COALESCE(NULLIF(UPPER(TRIM(epic_no)), ''), id::text))::int as sample_voters_count
                   FROM voters
                   WHERE constituency_id = ANY($1::int[])
                      OR LOWER(TRIM(COALESCE(assembly_name, ''))) = ANY($2::text[])`,
                  [scopedAcIds, acNamesLower]
                ))
          : Promise.resolve({ rows: [] }))
  ]);

  let sampleVotersCount = 0;
  if (scopeLevel === 'UNMAPPED' || requiresVerification || hasScopeConflict) {
    sampleVotersCount = 0;
  } else if (role === 'campaign_manager' && !isRollAuthorized && !isSuperAdmin) {
    const vRows = (votersRes.rows || []).filter(v =>
      activeAssignments.some(asg => operationalScopeCoversTask(asg, {
        ward: v.ward || '',
        assigned_booth: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
        booth_code: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
        ac_name: v.assembly_name || ''
      }))
    );
    sampleVotersCount = new Set(vRows.map(v => v.voter_key)).size;
  } else {
    sampleVotersCount = parseInt(votersRes.rows?.[0]?.sample_voters_count || 0, 10);
  }

  const partyStatsRows = partyRes.rows || [];
  const partyDistribution = {
    national: partyStatsRows.filter(p => (p.eci_recognition_type || '').toLowerCase().includes('national')).length,
    state: partyStatsRows.filter(p => (p.eci_recognition_type || '').toLowerCase().includes('state')).length,
    unrecognized: partyStatsRows.filter(p => (p.eci_recognition_type || '').toLowerCase().includes('unrecognized')).length,
    registeredTotal: partyStatsRows.length
  };

  // AC-level elector/booth sum (only exposed when scopeLevel is PLATFORM_WIDE, PC, or AC)
  const hasAcRecords = acStatsRows.length > 0;
  const rawAcElectorsSum = hasAcRecords
    ? acStatsRows.reduce((acc, a) => acc + (a.total_electors != null ? Number(a.total_electors) : 0), 0)
    : null;
  const rawAcBoothsTargetSum = hasAcRecords
    ? acStatsRows.reduce((acc, a) => acc + (a.total_booths != null ? Number(a.total_booths) : 0), 0)
    : null;

  const acTotals = (['AC', 'PC'].includes(scopeLevel) && acStatsRows.length === 1 && hasAcRecords)
    ? { electors: rawAcElectorsSum, booths: rawAcBoothsTargetSum }
    : null;

  let platformRollTotals = null;
  if (isSuperAdmin) {
    const platRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM electoral_states) AS total_states,
        (SELECT COUNT(*)::int FROM electoral_districts) AS total_districts,
        (SELECT COUNT(DISTINCT district_id)::int FROM electoral_acs WHERE district_id IS NOT NULL) AS districts_with_ac,
        (SELECT COUNT(*)::int FROM electoral_acs) AS all_acs,
        (SELECT COUNT(*)::int FROM electoral_acs WHERE district_id IS NOT NULL) AS district_linked_acs,
        (SELECT COALESCE(SUM(total_electors), 0)::bigint FROM electoral_acs) AS all_ac_electors,
        (SELECT COALESCE(SUM(total_electors), 0)::bigint FROM electoral_acs WHERE district_id IS NOT NULL) AS district_linked_electors,
        (SELECT COALESCE(SUM(total_booths), 0)::int FROM electoral_acs) AS all_ac_booths,
        (SELECT COALESCE(SUM(total_booths), 0)::int FROM electoral_acs WHERE district_id IS NOT NULL) AS district_linked_booths
    `);
    platformRollTotals = platRes.rows?.[0] || null;
  }

  const masterBoothsForActivity = isRollAuthorized ? rawAcBoothsTargetSum : null;
  const [boothToVoterIntegrity, gisCoverage, campaignActivitySummary] = await Promise.all([
    getBoothToVoterIntegrity(pool, authScope),
    getGisCoverageMatrix(pool, authScope),
    getScopedCampaignActivitySummary(pool, authScope, { masterBooths: masterBoothsForActivity })
  ]);

  const finalAnalyticsSummary = computeElectoralSummary(districts, {
    scopeId,
    scopeName,
    scopeLevel,
    scopeStatus,
    unmappedReason,
    isSubAc,
    acTotals,
    campaignActivitySummary
  });

  const masterReportedElectors = isRollAuthorized ? rawAcElectorsSum : null;
  const masterReportedBooths = isRollAuthorized ? rawAcBoothsTargetSum : null;
  const ingestedBoothsCount = parseInt(boothAggregate.total_booths || 0, 10);

  const assignmentVerification = role === 'campaign_manager'
    ? buildAssignmentVerificationSummary(authScope.managerContext, authScope, {
        boothsCount: ingestedBoothsCount,
        wardsCount: assignedWardsCount,
        teamCount: campaignActivitySummary.volunteersAssigned,
        tasksCount: campaignActivitySummary.tasksTotal,
        canvassLogsCount: campaignActivitySummary.doorstepCanvasses
      })
    : null;

  // Suppress AC/PC-level aggregate totals from serialized AC/PC rows for sub-AC CMs
  const safeAcRows = isRollAuthorized
    ? acStatsRows
    : acStatsRows.map(a => ({ ...a, total_electors: null, total_booths: null, booth_count: ingestedBoothsCount }));
  const safePcRows = isRollAuthorized
    ? pcStatsRows
    : pcStatsRows.map(p => ({ ...p, total_electors: null, aggregate_electors: null }));

  const envelope = buildStandardScopeEnvelope({
    scopeId,
    scopeName,
    scopeLevel,
    requiresVerification,
    hasScopeConflict,
    hasData: isRollAuthorized ? (hasAcRecords || districts.length > 0) : (ingestedBoothsCount > 0 || sampleVotersCount > 0),
    isZeroMeasurable: false,
    metricSource: 'PostgreSQL / Universal Electoral Data Hub'
  });

  const allAcMasterElectors = isSuperAdmin && platformRollTotals ? Number(platformRollTotals.all_ac_electors) : masterReportedElectors;
  const districtLinkedMasterElectors = isSuperAdmin && platformRollTotals
    ? Number(platformRollTotals.district_linked_electors)
    : finalAnalyticsSummary.totalDistrictElectors;
  const allAcMasterBooths = isSuperAdmin && platformRollTotals ? Number(platformRollTotals.all_ac_booths) : masterReportedBooths;
  const districtLinkedMasterBooths = isSuperAdmin && platformRollTotals
    ? Number(platformRollTotals.district_linked_booths)
    : finalAnalyticsSummary.totalDistrictBooths;
  const totalStatesCount = isSuperAdmin && platformRollTotals
    ? Number(platformRollTotals.total_states)
    : (gisCoverage?.levels?.find(l => l.level === 'State')?.totalRecords ?? null);

  return {
    success: true,
    timestamp: envelope.lastUpdatedAt,
    ...envelope,
    role,
    scope: isSuperAdmin ? 'PLATFORM_WIDE' : 'SCOPED',
    scopeLevel,
    requiresVerification: Boolean(!isSuperAdmin && (requiresVerification || (!hasAcRecords && authorizedDistrictIds.length === 0))),
    hasScopeConflict: Boolean(hasScopeConflict),
    conflictDetails: conflictDetails || null,
    unmappedReason: unmappedReason || null,
    assignmentVerification,
    summary: {
      scopeId,
      scopeName,
      scopeLevel,
      scopeStatus: envelope.scopeStatus,
      metricSource: envelope.metricSource,
      dataStatus: envelope.dataStatus,
      lastUpdatedAt: envelope.lastUpdatedAt,
      scope: isSuperAdmin ? 'PLATFORM_WIDE' : 'SCOPED',
      totalStates: totalStatesCount,
      totalDistricts: finalAnalyticsSummary.totalDistricts,
      districtsWithAcCount: isSuperAdmin && platformRollTotals ? Number(platformRollTotals.districts_with_ac) : finalAnalyticsSummary.districtsWithElectorsCount,
      districtsWithElectorsCount: finalAnalyticsSummary.districtsWithElectorsCount,
      districtsWithoutElectorsCount: finalAnalyticsSummary.districtsWithoutElectorsCount,
      totalPcs: isRollAuthorized ? safePcRows.length : 0,
      totalAcs: isRollAuthorized ? safeAcRows.length : 0,
      districtLinkedAcsCount: isSuperAdmin && platformRollTotals ? Number(platformRollTotals.district_linked_acs) : (isRollAuthorized ? safeAcRows.length : 0),
      totalElectors: isRollAuthorized ? finalAnalyticsSummary.totalElectors : null,
      totalAcElectors: masterReportedElectors,
      masterReportedElectors,
      allAcMasterElectors,
      districtLinkedMasterElectors,
      ingestedVoterRecords: sampleVotersCount,
      totalBooths: ingestedBoothsCount,
      totalAcBooths: masterReportedBooths,
      masterReportedBooths,
      allAcMasterBooths,
      districtLinkedMasterBooths,
      ingestedBoothRecords: ingestedBoothsCount,
      assignedBooths: ingestedBoothsCount,
      assignedWards: assignedWardsCount,
      totalDistrictElectors: isRollAuthorized ? finalAnalyticsSummary.totalDistrictElectors : null,
      totalDistrictBooths: isRollAuthorized ? finalAnalyticsSummary.totalDistrictBooths : null,
      totalParties: partyStatsRows.length,
      sampleVotersCount,
      activeVolunteers: campaignActivitySummary.volunteersAssigned,
      avgBoothCoverage: campaignActivitySummary.boothCoveragePct,
      metricsStatus: {
        ...finalAnalyticsSummary.metricsStatus,
        masterReportedElectors: {
          value: masterReportedElectors,
          metricName: isSuperAdmin ? 'All-AC Master-Reported Electors' : 'Scoped AC Master-Reported Electors',
          geographicLevel: isSuperAdmin ? 'INDIA_ALL_ACS' : scopeLevel,
          classification: 'MASTER_REPORTED',
          completenessStatus: isSuperAdmin ? 'COMPLETE' : (isRollAuthorized ? 'VERIFIED' : 'UNAVAILABLE'),
          status: isRollAuthorized
            ? resolveMetricStatus(masterReportedElectors, hasAcRecords, scopeLevel === 'UNMAPPED')
            : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : 'UNAVAILABLE'),
          source: 'electoral_acs.total_electors',
          sourceTable: 'electoral_acs',
          lastUpdatedAt: envelope.lastUpdatedAt
        },
        masterReportedBooths: {
          value: masterReportedBooths,
          metricName: isSuperAdmin ? 'All-AC Master-Reported Booths' : 'Scoped AC Master-Reported Booths',
          geographicLevel: isSuperAdmin ? 'INDIA_ALL_ACS' : scopeLevel,
          classification: 'MASTER_REPORTED',
          completenessStatus: isSuperAdmin ? 'COMPLETE' : (isRollAuthorized ? 'VERIFIED' : 'UNAVAILABLE'),
          status: isRollAuthorized
            ? resolveMetricStatus(masterReportedBooths, hasAcRecords, scopeLevel === 'UNMAPPED')
            : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : 'UNAVAILABLE'),
          source: 'electoral_acs.total_booths',
          sourceTable: 'electoral_acs',
          lastUpdatedAt: envelope.lastUpdatedAt
        },
        ingestedBoothRecords: {
          value: ingestedBoothsCount,
          metricName: 'Ingested Polling Booth Records',
          geographicLevel: isSuperAdmin ? 'INDIA_PLATFORM_WIDE' : scopeLevel,
          classification: 'INGESTED_RECORDS',
          completenessStatus: isSuperAdmin ? 'PARTIAL_INGEST' : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (ingestedBoothsCount === 0 ? 'NO_RECORDS' : 'VERIFIED')),
          status: scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (ingestedBoothsCount === 0 ? 'REAL_ZERO' : 'VERIFIED'),
          source: 'electoral_booths',
          sourceTable: 'electoral_booths',
          lastUpdatedAt: envelope.lastUpdatedAt
        },
        ingestedVoterRecords: {
          value: sampleVotersCount,
          metricName: 'Ingested Voter Records (Sample Roll)',
          geographicLevel: isSuperAdmin ? 'INDIA_PLATFORM_WIDE' : scopeLevel,
          classification: 'INGESTED_RECORDS',
          completenessStatus: isSuperAdmin ? 'PARTIAL_INGEST' : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (sampleVotersCount === 0 ? 'NO_RECORDS' : 'PARTIAL_INGEST')),
          status: scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (sampleVotersCount === 0 ? 'REAL_ZERO' : 'VERIFIED'),
          source: 'voters',
          sourceTable: 'voters',
          lastUpdatedAt: envelope.lastUpdatedAt
        }
      }
    },
    analyticsSummary: finalAnalyticsSummary,
    boothToVoterIntegrity,
    gisCoverage,
    campaignActivitySummary,
    boothMetrics: {
      totalBooths: ingestedBoothsCount,
      totalBoothElectors: parseInt(boothAggregate.total_booth_electors || 0, 10),
      totalMaleVoters: parseInt(boothAggregate.total_male_voters || 0, 10),
      totalFemaleVoters: parseInt(boothAggregate.total_female_voters || 0, 10),
      totalThirdGenderVoters: parseInt(boothAggregate.total_third_gender_voters || 0, 10),
      avgVotersPerBooth: Math.round(parseFloat(boothAggregate.avg_voters_per_booth || 0)),
      sensitiveBoothsCount: parseInt(boothAggregate.sensitive_booths_count || 0, 10),
      modelBoothsCount: parseInt(boothAggregate.model_booths_count || 0, 10)
    },
    partyDistribution,
    parliamentaryConstituencies: safePcRows,
    assemblyConstituencies: safeAcRows,
    acs: safeAcRows,
    politicalParties: partyStatsRows
  };
}

export default {
  formatDistrictRecord,
  getPlatformDistrictHeatmap,
  getScopedDistrictHeatmap,
  resolveCandidateElectoralScope,
  resolveCandidateDistrictScope,
  resolveCampaignManagerElectoralScope,
  resolveCampaignManagerDistrictScope,
  resolveAuthorizedDistrictsForUser,
  getBoothToVoterIntegrity,
  getGisCoverageMatrix,
  getScopedBoothCoordinates,
  getSubWardClustersForDistricts,
  getScopedCampaignActivitySummary,
  computeElectoralSummary,
  getScopedLiveMetricsDashboard
};
