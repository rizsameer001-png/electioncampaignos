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

import { resolveStrictManagerContext, operationalScopeCoversTask, classifyAssignmentScope } from '../cmScopeAuth.js';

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
export async function getPlatformDistrictHeatmap(pool) {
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
  return (res.rows || []).map((r, idx) => formatDistrictRecord(r, idx));
}

/**
 * Fetch scoped district heatmap aggregates for authorized district IDs
 */
export async function getScopedDistrictHeatmap(pool, authorizedDistrictIds) {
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
  return (res.rows || []).map((r, idx) => formatDistrictRecord(r, idx));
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
      candidateRow: null,
      scopeLevel: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: 'Candidate identifier missing'
    };
  }

  const targetStr = String(targetCandidateId).trim();
  const candRes = await pool.query(
    `SELECT id, candidate_code, user_id, ac_id, pc_id, district_id, constituency_name, election_type, approval_status, profile_status
     FROM candidates 
     WHERE id = $1 OR candidate_code = $1 OR user_id = $1
     ORDER BY
       CASE WHEN LOWER(COALESCE(profile_status, '')) = 'active' AND LOWER(COALESCE(approval_status, '')) = 'approved' THEN 0 ELSE 1 END,
       CASE WHEN id = $1 THEN 0 ELSE 1 END,
       id ASC
     LIMIT 1;`,
    [targetStr]
  );

  const acIds = new Set();
  const pcIds = new Set();
  const districtIds = new Set();
  const cand = candRes.rows[0] || null;

  if (cand && (String(cand.profile_status || '').toLowerCase() === 'deleted' || String(cand.approval_status || '').toLowerCase() === 'rejected')) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      candidateRow: cand,
      scopeLevel: 'UNMAPPED',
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
      `SELECT id, ac_id, ac_name, pc_id, pc_name, election_type, status, is_primary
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

  // Resolve explicit ac_id / pc_id references strictly by ID/code (NO name fallback when ID is set)
  let candAcRow = null;
  let candidacyAcRow = null;
  let userAcRow = null;

  if (cand?.ac_id) {
    candAcRow = await resolveStrictAcRef(pool, cand.ac_id);
    if (!candAcRow) {
      // Check if cand.ac_id is actually a PC reference (e.g., pc-delhi-01) or completely invalid (e.g., ac-vns-390)
      const candPcFromAcCol = await resolveStrictPcRef(pool, cand.ac_id);
      if (!candPcFromAcCol) {
        return {
          acIds: [],
          pcIds: [],
          districtIds: [],
          candidateRow: cand,
          scopeLevel: 'UNMAPPED',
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

  // Detect cross-table AC conflict (e.g. candidates.ac_id=1790 Agra South vs candidate_candidacies/users=1029 Lucknow Central)
  if (candAcRow && candidacyAcRow && Number(candAcRow.id) !== Number(candidacyAcRow.id)) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      candidateRow: cand,
      scopeLevel: 'UNMAPPED',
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
      candidateRow: cand,
      scopeLevel: 'UNMAPPED',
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

  const resolvedAc = candAcRow || candidacyAcRow || userAcRow;
  if (resolvedAc) {
    acIds.add(Number(resolvedAc.id));
    if (resolvedAc.pc_id) pcIds.add(Number(resolvedAc.pc_id));
    if (resolvedAc.district_id) districtIds.add(Number(resolvedAc.district_id));
    scopeLevel = 'AC';
  }

  // 2. Resolve through pc_id if no AC resolved yet
  const rawPcId = cand?.pc_id || primaryCandidacy?.pc_id || linkedUser?.pc_id || null;
  if (acIds.size === 0 && rawPcId) {
    const pcRow = await resolveStrictPcRef(pool, rawPcId);
    if (!pcRow) {
      return {
        acIds: [],
        pcIds: [],
        districtIds: [],
        candidateRow: cand,
        scopeLevel: 'UNMAPPED',
        requiresVerification: true,
        hasScopeConflict: false,
        conflictDetails: null,
        unmappedReason: `Candidate pc_id "${rawPcId}" does not exist in electoral_pcs`
      };
    }
    pcIds.add(Number(pcRow.id));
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

  // 3. Direct district_id only if neither AC nor PC resolved
  if (cand?.district_id && districtIds.size === 0 && acIds.size === 0) {
    const distIdNum = /^\d+$/.test(String(cand.district_id).trim()) ? parseInt(String(cand.district_id).trim(), 10) : -1;
    const distRes = await pool.query(
      `SELECT id FROM electoral_districts WHERE id = $1 OR LOWER(district_code) = LOWER($2) LIMIT 1;`,
      [distIdNum, String(cand.district_id).trim()]
    );
    if (distRes.rows.length > 0) districtIds.add(Number(distRes.rows[0].id));
  }

  // 4. Unique exact constituency-name lookup ONLY when no FK ac_id/pc_id exists on cand, candidacy, or user
  const hasExplicitBrokenFk = Boolean(cand?.ac_id || cand?.pc_id || primaryCandidacy?.ac_id || linkedUser?.ac_id);
  const rawConstName = fallbackConstituency || cand?.constituency_name || '';
  const constName = cleanConstituencyNameForLookup(rawConstName);
  if (!hasExplicitBrokenFk && acIds.size === 0 && constName && constName.toLowerCase() !== 'constituency scope') {
    const acRes = await pool.query(
      `SELECT id, pc_id, district_id FROM electoral_acs 
       WHERE LOWER(name) = LOWER($1) OR LOWER(name) = LOWER($2);`,
      [rawConstName.trim(), constName]
    );
    if (acRes.rows.length === 1) {
      if (acRes.rows[0].id) acIds.add(Number(acRes.rows[0].id));
      if (acRes.rows[0].pc_id) pcIds.add(Number(acRes.rows[0].pc_id));
      if (acRes.rows[0].district_id) districtIds.add(Number(acRes.rows[0].district_id));
      scopeLevel = 'AC';
    } else if (acRes.rows.length > 1) {
      return {
        acIds: [],
        pcIds: [],
        districtIds: [],
        candidateRow: cand,
        scopeLevel: 'UNMAPPED',
        requiresVerification: true,
        hasScopeConflict: false,
        conflictDetails: null,
        unmappedReason: `Constituency name "${constName}" is ambiguous across ${acRes.rows.length} ACs`
      };
    }
  }

  return {
    acIds: Array.from(acIds),
    pcIds: Array.from(pcIds),
    districtIds: Array.from(districtIds),
    candidateRow: cand,
    scopeLevel,
    requiresVerification: scopeLevel === 'UNMAPPED',
    hasScopeConflict: false,
    conflictDetails: null,
    unmappedReason: scopeLevel === 'UNMAPPED' ? 'No verified electoral AC/PC mapping found' : null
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
      activeAssignments: [],
      managerContext: null,
      scopeLevel: 'UNMAPPED',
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
      activeAssignments: [],
      managerContext: mgrCtx,
      scopeLevel: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: mgrCtx.managerAccountDisabled ? 'Manager account disabled' : 'No active assignment found'
    };
  }

  const acIds = new Set();
  const pcIds = new Set();
  const districtIds = new Set();
  const assignmentScopeLevels = [];
  let hasScopeConflict = false;
  let conflictDetails = null;
  let unmappedReason = null;

  for (const asg of mgrCtx.activeAssignments) {
    const asgGranularity = classifyAssignmentScope(asg);
    assignmentScopeLevels.push(asgGranularity);

    let resolvedForAsg = false;
    let candScope = null;

    // Verify parent candidate scope first if candidate_id is attached
    if (asg.candidate_id) {
      candScope = await resolveCandidateElectoralScope(pool, asg.candidate_id, '');
      if (candScope.hasScopeConflict) {
        hasScopeConflict = true;
        conflictDetails = candScope.conflictDetails;
        unmappedReason = candScope.unmappedReason;
      }
      if (candScope.requiresVerification) {
        unmappedReason = unmappedReason || candScope.unmappedReason;
      }
    }

    if (asg.constituency_id) {
      const acRow = await resolveStrictAcRef(pool, asg.constituency_id);
      if (acRow) {
        if (acRow.id) acIds.add(Number(acRow.id));
        if (acRow.pc_id) pcIds.add(Number(acRow.pc_id));
        if (acRow.district_id) districtIds.add(Number(acRow.district_id));
        resolvedForAsg = true;
      } else {
        const pcRow = await resolveStrictPcRef(pool, asg.constituency_id);
        if (pcRow) {
          pcIds.add(Number(pcRow.id));
          const acPcRes = await pool.query(`SELECT id, district_id FROM electoral_acs WHERE pc_id = $1;`, [pcRow.id]);
          for (const r of acPcRes.rows) {
            if (r.id) acIds.add(Number(r.id));
            if (r.district_id) districtIds.add(Number(r.district_id));
          }
          resolvedForAsg = acPcRes.rows.length > 0;
        } else {
          unmappedReason = unmappedReason || `Assignment constituency_id "${asg.constituency_id}" does not exist in Universal Electoral Data Hub`;
        }
      }
    }

    if (!resolvedForAsg && candScope && !candScope.requiresVerification && candScope.acIds.length > 0) {
      candScope.acIds.forEach(id => acIds.add(id));
      candScope.pcIds.forEach(id => pcIds.add(id));
      candScope.districtIds.forEach(id => districtIds.add(id));
      resolvedForAsg = true;
    }

    if (!resolvedForAsg && !asg.constituency_id && !candScope?.requiresVerification && asg.constituency_name) {
      const rawName = asg.constituency_name.trim();
      const cleanedName = cleanConstituencyNameForLookup(rawName);
      if (cleanedName && cleanedName.toLowerCase() !== 'constituency scope') {
        const acRes = await pool.query(
          `SELECT id, pc_id, district_id FROM electoral_acs 
           WHERE LOWER(name) = LOWER($1) OR LOWER(name) = LOWER($2);`,
          [rawName, cleanedName]
        );
        if (acRes.rows.length === 1) {
          if (acRes.rows[0].id) acIds.add(Number(acRes.rows[0].id));
          if (acRes.rows[0].pc_id) pcIds.add(Number(acRes.rows[0].pc_id));
          if (acRes.rows[0].district_id) districtIds.add(Number(acRes.rows[0].district_id));
          resolvedForAsg = true;
        } else if (acRes.rows.length > 1) {
          unmappedReason = unmappedReason || `Ambiguous assignment constituency name "${cleanedName}"`;
        }
      }
    }
  }

  let scopeLevel = 'UNMAPPED';
  if (!unmappedReason && !hasScopeConflict && (acIds.size > 0 || pcIds.size > 0)) {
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
    } else {
      scopeLevel = assignmentScopeLevels[0] || 'UNMAPPED';
    }
  }

  if (scopeLevel === 'UNMAPPED' || hasScopeConflict) {
    return {
      acIds: [],
      pcIds: [],
      districtIds: [],
      activeAssignments: mgrCtx.activeAssignments,
      managerContext: mgrCtx,
      scopeLevel: 'UNMAPPED',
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
    activeAssignments: mgrCtx.activeAssignments,
    managerContext: mgrCtx,
    scopeLevel,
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
      authorizedDistrictIds: [],
      acIds: [],
      pcIds: [],
      activeAssignments: [],
      scopeLevel: 'UNMAPPED',
      requiresVerification: true,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: 'Unauthenticated'
    };
  }
  const role = (user.role || '').toLowerCase().trim();
  const isSuperAdmin = ['super_admin', 'superadmin', 'admin', 'party_admin'].includes(role);
  if (isSuperAdmin) {
    return {
      isSuperAdmin: true,
      authorizedDistrictIds: [],
      acIds: [],
      pcIds: [],
      activeAssignments: [],
      scopeLevel: 'PLATFORM_WIDE',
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
      authorizedDistrictIds: cmScope.districtIds,
      acIds: cmScope.acIds,
      pcIds: cmScope.pcIds,
      activeAssignments: cmScope.activeAssignments,
      scopeLevel: cmScope.scopeLevel,
      requiresVerification: cmScope.requiresVerification,
      hasScopeConflict: cmScope.hasScopeConflict,
      conflictDetails: cmScope.conflictDetails,
      unmappedReason: cmScope.unmappedReason
    };
  }

  const targetCandidateId = user.candidateId || user.userId || user.id || user.email;
  const candScope = await resolveCandidateElectoralScope(
    pool,
    targetCandidateId,
    user.constituencyName || ''
  );

  return {
    isSuperAdmin: false,
    authorizedDistrictIds: candScope.districtIds,
    acIds: candScope.acIds,
    pcIds: candScope.pcIds,
    activeAssignments: [],
    scopeLevel: candScope.scopeLevel,
    requiresVerification: candScope.requiresVerification,
    hasScopeConflict: candScope.hasScopeConflict,
    conflictDetails: candScope.conflictDetails,
    unmappedReason: candScope.unmappedReason
  };
}

/**
 * Computes high-level platform or scoped electoral analytics summary
 * Never coerces missing/unpopulated roll aggregates into 0.
 */
export function computeElectoralSummary(districts = [], options = {}) {
  const { scopeLevel = 'SCOPED', unmappedReason = null, isSubAc = false } = options || {};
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

  const totalElectors = districtsWithElectorsCount > 0 ? electorsSum : null;
  const totalBooths = districtsWithBoothsCount > 0 ? boothsSum : null;

  let electorsStatus = resolveMetricStatus(totalElectors, totalDistricts > 0, scopeLevel === 'UNMAPPED');
  let boothsStatus = resolveMetricStatus(totalBooths, totalDistricts > 0, scopeLevel === 'UNMAPPED');
  if (isSubAc && totalDistricts === 0) {
    electorsStatus = 'UNAVAILABLE';
    boothsStatus = 'UNAVAILABLE';
  }

  return {
    totalDistricts,
    totalAcs,
    totalElectors,
    districtsWithElectorsCount,
    districtsWithoutElectorsCount,
    districtsWithBoothsCount,
    totalBooths,
    activeVolunteers: null,
    avgBoothCoverage: null,
    metricsStatus: {
      totalElectors: {
        value: totalElectors,
        status: electorsStatus,
        source: 'electoral_acs.total_electors',
        coverage: scopeLevel === 'UNMAPPED'
          ? (unmappedReason || 'Unmapped constituency scope')
          : isSubAc
            ? `Sub-AC scope (${scopeLevel}) cannot aggregate District roll totals`
            : `${districtsWithElectorsCount}/${totalDistricts} districts with verified AC rolls`
      },
      totalBooths: {
        value: totalBooths,
        status: boothsStatus,
        source: 'electoral_acs.total_booths'
      },
      activeVolunteers: {
        value: null,
        status: 'UNAVAILABLE',
        reason: 'No direct foreign key relationship in volunteers table'
      },
      avgBoothCoverage: {
        value: null,
        status: 'UNAVAILABLE',
        reason: 'Booth coverage requires verified field task linkage'
      }
    },
    dataSource: 'PostgreSQL/Neon (Authoritative)',
    generatedAt: new Date().toISOString()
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
  const {
    isSuperAdmin,
    authorizedDistrictIds,
    acIds,
    pcIds,
    activeAssignments,
    scopeLevel,
    requiresVerification,
    hasScopeConflict,
    conflictDetails,
    unmappedReason
  } = await resolveAuthorizedDistrictsForUser(pool, user);

  const isRollAuthorized = isSuperAdmin || scopeLevel === 'PC' || scopeLevel === 'AC';
  const isSubAc = !isSuperAdmin && !isRollAuthorized && scopeLevel !== 'UNMAPPED';

  const districts = isSuperAdmin
    ? await getPlatformDistrictHeatmap(pool)
    : (isRollAuthorized && authorizedDistrictIds.length > 0
        ? await getScopedDistrictHeatmap(pool, authorizedDistrictIds)
        : []);
  const analyticsSummary = computeElectoralSummary(districts, {
    scopeLevel,
    unmappedReason,
    isSubAc
  });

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
  } else if (acIds.length > 0 || pcIds.length > 0) {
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
      ? pool.query(`SELECT COUNT(*)::int as sample_voters_count FROM voters`)
      : (scopedAcIds.length > 0 && acNamesLower.length > 0 && scopeLevel !== 'UNMAPPED'
          ? (role === 'campaign_manager' && !isRollAuthorized
              ? pool.query(
                  `SELECT v.ward, v.booth_number, v.booth_id, v.assembly_name
                   FROM voters v
                   WHERE LOWER(COALESCE(v.assembly_name, '')) = ANY($1::text[]);`,
                  [acNamesLower]
                )
              : pool.query(
                  `SELECT COUNT(*)::int as sample_voters_count FROM voters WHERE LOWER(COALESCE(assembly_name, '')) = ANY($1::text[])`,
                  [acNamesLower]
                ))
          : Promise.resolve({ rows: [{ sample_voters_count: 0 }] }))
  ]);

  let sampleVotersCount = 0;
  if (role === 'campaign_manager' && !isRollAuthorized && !isSuperAdmin) {
    const vRows = (votersRes.rows || []).filter(v =>
      activeAssignments.some(asg => operationalScopeCoversTask(asg, {
        ward: v.ward || '',
        assigned_booth: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
        booth_code: v.booth_id || (v.booth_number != null ? `Booth #${v.booth_number}` : ''),
        ac_name: v.assembly_name || ''
      }))
    );
    sampleVotersCount = vRows.length;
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

  const masterReportedElectors = isRollAuthorized ? rawAcElectorsSum : null;
  const masterReportedBooths = isRollAuthorized ? rawAcBoothsTargetSum : null;
  const ingestedBoothsCount = parseInt(boothAggregate.total_booths || 0, 10);

  // Suppress AC/PC-level aggregate totals from serialized AC/PC rows for sub-AC CMs
  const safeAcRows = isRollAuthorized
    ? acStatsRows
    : acStatsRows.map(a => ({ ...a, total_electors: null, total_booths: null, booth_count: ingestedBoothsCount }));
  const safePcRows = isRollAuthorized
    ? pcStatsRows
    : pcStatsRows.map(p => ({ ...p, total_electors: null, aggregate_electors: null }));

  return {
    success: true,
    timestamp: new Date().toISOString(),
    role,
    scope: isSuperAdmin ? 'PLATFORM_WIDE' : 'SCOPED',
    scopeLevel,
    requiresVerification: Boolean(!isSuperAdmin && (requiresVerification || (!hasAcRecords && authorizedDistrictIds.length === 0))),
    hasScopeConflict: Boolean(hasScopeConflict),
    conflictDetails: conflictDetails || null,
    unmappedReason: unmappedReason || null,
    summary: {
      scopeLevel,
      totalDistricts: analyticsSummary.totalDistricts,
      districtsWithElectorsCount: analyticsSummary.districtsWithElectorsCount,
      districtsWithoutElectorsCount: analyticsSummary.districtsWithoutElectorsCount,
      totalPcs: isRollAuthorized ? safePcRows.length : 0,
      totalAcs: isRollAuthorized ? safeAcRows.length : 0,
      totalElectors: isRollAuthorized ? analyticsSummary.totalElectors : null,
      totalAcElectors: masterReportedElectors,
      masterReportedElectors,
      ingestedVoterRecords: sampleVotersCount,
      totalBooths: ingestedBoothsCount,
      totalAcBooths: masterReportedBooths,
      masterReportedBooths,
      ingestedBoothRecords: ingestedBoothsCount,
      assignedBooths: ingestedBoothsCount,
      assignedWards: assignedWardsCount,
      totalDistrictBooths: isRollAuthorized ? analyticsSummary.totalBooths : null,
      totalParties: partyStatsRows.length,
      sampleVotersCount,
      metricsStatus: {
        ...analyticsSummary.metricsStatus,
        masterReportedElectors: {
          value: masterReportedElectors,
          status: isRollAuthorized
            ? resolveMetricStatus(masterReportedElectors, hasAcRecords, scopeLevel === 'UNMAPPED')
            : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : 'UNAVAILABLE'),
          source: 'electoral_acs.total_electors'
        },
        masterReportedBooths: {
          value: masterReportedBooths,
          status: isRollAuthorized
            ? resolveMetricStatus(masterReportedBooths, hasAcRecords, scopeLevel === 'UNMAPPED')
            : (scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : 'UNAVAILABLE'),
          source: 'electoral_acs.total_booths'
        },
        ingestedBoothRecords: {
          value: ingestedBoothsCount,
          status: scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (ingestedBoothsCount === 0 ? 'REAL_ZERO' : 'VERIFIED'),
          source: 'electoral_booths'
        },
        ingestedVoterRecords: {
          value: sampleVotersCount,
          status: scopeLevel === 'UNMAPPED' ? 'UNMAPPED' : (sampleVotersCount === 0 ? 'REAL_ZERO' : 'VERIFIED'),
          source: 'voters'
        }
      }
    },
    analyticsSummary,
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
  computeElectoralSummary,
  getScopedLiveMetricsDashboard
};
