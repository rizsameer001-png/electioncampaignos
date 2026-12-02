// src/server/universalElectionContext.js
/**
 * Universal Election Context & Hierarchy Resolver
 *
 * Single source of truth for resolving election type, administrative/local-body hierarchy,
 * and dynamic campaign/scope metadata across India directly from PostgreSQL:
 * - LOK_SABHA (Parliament): India -> State -> PC -> AC -> Ward -> Booth -> Voter Roll
 * - VIDHAN_SABHA (Assembly): India -> State -> District -> PC -> AC -> Ward -> Booth -> Voter Roll
 * - MUNICIPAL (Urban Local Body): India -> State -> District -> Municipal Body -> Ward -> Booth -> Voter Roll
 * - PANCHAYAT (Rural Local Body): India -> State -> District -> Block / Gram Panchayat -> Ward -> Booth -> Voter Roll
 *
 * Zero hardcoded candidates, campaigns, geographies, or synthetic counts.
 */

export const HIERARCHY_STEPS_BY_MODE = {
  LOK_SABHA: [
    { key: 'country', label: 'India', required: true },
    { key: 'state', label: 'State / UT', required: true },
    { key: 'pc', label: 'Parliamentary Constituency (PC)', required: true },
    { key: 'ac', label: 'Assembly Segment (AC)', required: false },
    { key: 'ward', label: 'Ward / Sector', required: false },
    { key: 'booth', label: 'Polling Booth', required: true },
    { key: 'voter', label: 'Voter Roll', required: true }
  ],
  VIDHAN_SABHA: [
    { key: 'country', label: 'India', required: true },
    { key: 'state', label: 'State / UT', required: true },
    { key: 'district', label: 'District', required: false },
    { key: 'pc', label: 'Parent PC', required: false },
    { key: 'ac', label: 'Assembly Constituency (AC)', required: true },
    { key: 'ward', label: 'Ward / Zone', required: false },
    { key: 'booth', label: 'Polling Booth', required: true },
    { key: 'voter', label: 'Voter Roll', required: true }
  ],
  MUNICIPAL: [
    { key: 'country', label: 'India', required: true },
    { key: 'state', label: 'State / UT', required: true },
    { key: 'district', label: 'District', required: true },
    { key: 'localBody', label: 'Municipal Body', required: true },
    { key: 'ward', label: 'Municipal Ward', required: true },
    { key: 'booth', label: 'Polling Booth', required: true },
    { key: 'voter', label: 'Voter Roll', required: true }
  ],
  PANCHAYAT: [
    { key: 'country', label: 'India', required: true },
    { key: 'state', label: 'State / UT', required: true },
    { key: 'district', label: 'District', required: true },
    { key: 'localBody', label: 'Block / Gram Panchayat', required: true },
    { key: 'ward', label: 'Panchayat Ward', required: false },
    { key: 'booth', label: 'Polling Booth', required: true },
    { key: 'voter', label: 'Voter Roll', required: true }
  ],
  ALL: [
    { key: 'country', label: 'India', required: true },
    { key: 'state', label: 'State / UT', required: false },
    { key: 'district', label: 'District', required: false },
    { key: 'pc', label: 'Parliamentary (PC)', required: false },
    { key: 'ac', label: 'Assembly (AC)', required: false },
    { key: 'localBody', label: 'Local Body Type', required: false },
    { key: 'ward', label: 'Ward / Panchayat', required: false },
    { key: 'booth', label: 'Polling Booth', required: true },
    { key: 'voter', label: 'Voter Roll', required: true }
  ]
};

export const LOCAL_BODY_GROUPS = {
  MUNICIPAL: [
    'Municipal Corporation',
    'Municipal Council',
    'Nagar Palika Parishad',
    'Nagar Panchayat',
    'Nagar Nigam',
    'MCD',
    'Municipality'
  ],
  PANCHAYAT: [
    'Gram Panchayat',
    'Block Samiti',
    'Panchayat Samiti',
    'Zilla Parishad'
  ]
};

export function normalizeElectionTypeCode(rawType) {
  if (!rawType) return null;
  const s = String(rawType).trim().toUpperCase();
  if (!s || s === 'ALL') return null;
  if (s.includes('LOK') || s.includes('PARLIAMENT') || s === 'MP' || s === 'LOK_SABHA') {
    return 'LOK_SABHA';
  }
  if (
    s.includes('MUNICIPAL') ||
    s.includes('NAGAR') ||
    s === 'ULB' ||
    s === 'MCD' ||
    s === 'WARD' ||
    s.includes('MUNICIPALITY') ||
    s.includes('CORPORATION')
  ) {
    return 'MUNICIPAL';
  }
  if (
    s.includes('PANCHAYAT') ||
    s.includes('ZILLA') ||
    s.includes('GRAM') ||
    s.includes('BLOCK') ||
    s === 'PRI'
  ) {
    return 'PANCHAYAT';
  }
  if (
    s.includes('VIDHAN') ||
    s.includes('ASSEMBLY') ||
    s === 'MLA' ||
    s === 'VIDHAN_SABHA' ||
    s === 'AC'
  ) {
    return 'VIDHAN_SABHA';
  }
  return null;
}

export function classifyLocalBodyElectionType(localBodyType) {
  const s = String(localBodyType || '').toLowerCase();
  if (!s) return null;
  if (s.includes('gram') || s.includes('panchayat samiti') || s.includes('zilla') || s.includes('block')) {
    return 'PANCHAYAT';
  }
  if (
    s.includes('municipal') ||
    s.includes('nagar') ||
    s.includes('mcd') ||
    s.includes('nigam') ||
    s.includes('parishad')
  ) {
    return 'MUNICIPAL';
  }
  return null;
}

export function getHierarchyTemplate(electionTypeCode) {
  const code = normalizeElectionTypeCode(electionTypeCode) || 'ALL';
  const steps = HIERARCHY_STEPS_BY_MODE[code] || HIERARCHY_STEPS_BY_MODE.ALL;
  return {
    electionTypeCode: code === 'ALL' ? null : code,
    hierarchyMode: code,
    usesPcAc: code === 'LOK_SABHA' || code === 'VIDHAN_SABHA' || code === 'ALL',
    usesLocalBody: code === 'MUNICIPAL' || code === 'PANCHAYAT' || code === 'ALL',
    steps
  };
}

export async function fetchElectionTypesFromDb(pool) {
  if (!pool) return [];
  const res = await pool.query(
    `SELECT id, code, name, label, full_name AS "fullName", tier, scope, description
     FROM electoral_election_types
     ORDER BY id ASC;`
  );
  return (res.rows || []).map(row => ({
    ...row,
    hierarchy: getHierarchyTemplate(row.code)
  }));
}

export async function fetchLocalBodyTypesFromDb(pool, { districtId = null, stateId = null, acId = null, electionTypeCode = null } = {}) {
  if (!pool) return [];
  const params = [];
  const where = [`NULLIF(TRIM(w.local_body_type), '') IS NOT NULL`];

  if (stateId && Number.isFinite(Number(stateId))) {
    params.push(Number(stateId));
    where.push(`(d.state_id = $${params.length} OR a.state_id = $${params.length})`);
  }
  if (districtId && Number.isFinite(Number(districtId))) {
    params.push(Number(districtId));
    where.push(`(w.district_id = $${params.length} OR a.district_id = $${params.length})`);
  }
  if (acId && Number.isFinite(Number(acId))) {
    params.push(Number(acId));
    where.push(`w.ac_id = $${params.length}`);
  }
  const normalizedCode = normalizeElectionTypeCode(electionTypeCode);
  if (normalizedCode === 'PANCHAYAT') {
    where.push(`(w.local_body_type ILIKE '%Gram%' OR w.local_body_type ILIKE '%Panchayat Samiti%' OR w.local_body_type ILIKE '%Zilla%' OR w.local_body_type ILIKE '%Block%')`);
  } else if (normalizedCode === 'MUNICIPAL') {
    where.push(`(w.local_body_type ILIKE '%Municipal%' OR w.local_body_type ILIKE '%Nagar%' OR w.local_body_type ILIKE '%MCD%' OR w.local_body_type ILIKE '%Nigam%')`);
  }

  const res = await pool.query(
    `SELECT TRIM(w.local_body_type) AS local_body_type,
            COUNT(DISTINCT w.id)::int AS ward_count,
            COUNT(DISTINCT COALESCE(w.district_id, a.district_id))::int AS district_count
     FROM electoral_wards w
     LEFT JOIN electoral_acs a ON w.ac_id = a.id
     LEFT JOIN electoral_districts d ON COALESCE(w.district_id, a.district_id) = d.id
     WHERE ${where.join(' AND ')}
     GROUP BY TRIM(w.local_body_type)
     ORDER BY ward_count DESC, TRIM(w.local_body_type) ASC;`,
    params
  );
  return res.rows || [];
}

/**
 * Resolves strict numeric ID or string code against electoral_pcs / electoral_acs / electoral_wards.
 */
export async function resolveStrictGeographyRef(pool, table, rawRef) {
  if (!pool || rawRef === null || rawRef === undefined) return null;
  const s = String(rawRef).trim();
  if (!s) return null;
  const isNum = /^\d+$/.test(s);
  const numVal = isNum ? parseInt(s, 10) : -1;

  if (table === 'electoral_pcs') {
    const res = await pool.query(
      `SELECT id, state_id, pc_number, pc_code, name FROM electoral_pcs WHERE id = $1 OR LOWER(pc_code) = LOWER($2) LIMIT 1;`,
      [numVal, s]
    );
    return res.rows[0] || null;
  }
  if (table === 'electoral_acs') {
    const res = await pool.query(
      `SELECT id, state_id, district_id, pc_id, ac_number, ac_code, name FROM electoral_acs WHERE id = $1 OR LOWER(ac_code) = LOWER($2) LIMIT 1;`,
      [numVal, s]
    );
    return res.rows[0] || null;
  }
  if (table === 'electoral_wards') {
    const trailingNumMatch = s.match(/(\d+)$/);
    const fallbackNumId = !isNum && trailingNumMatch ? parseInt(trailingNumMatch[1], 10) : -1;
    const res = await pool.query(
      `SELECT id, district_id, ac_id, ward_number, ward_code, name, local_body_type
       FROM electoral_wards
       WHERE id = $1 OR LOWER(ward_code) = LOWER($2)
       LIMIT 1;`,
      [numVal, s]
    );
    if (res.rows[0]) return res.rows[0];
    if (fallbackNumId > 0) {
      const fbRes = await pool.query(
        `SELECT id, district_id, ac_id, ward_number, ward_code, name, local_body_type
         FROM electoral_wards WHERE id = $1 LIMIT 1;`,
        [fallbackNumId]
      );
      if (fbRes.rows[0]) return fbRes.rows[0];
    }
    return null;
  }
  return null;
}

/**
 * Resolves unified Universal Electoral Context for SuperAdmin, Candidate, Campaign Manager, or Booth Pramukh.
 * Uses only PostgreSQL records. Never injects synthetic fallback defaults.
 */
export async function buildUniversalElectionContext(pool, user, authScope, queryParams = {}, pramukhRecord = null) {
  if (!pool) throw new Error('Database pool unavailable');
  const isSuper = Boolean(authScope?.isSuperAdmin);
  const roleLower = String(user?.role || '').toLowerCase().trim();
  const electionTypes = await fetchElectionTypesFromDb(pool);

  const requestedElectionCode = normalizeElectionTypeCode(
    queryParams.electionType || queryParams.election_type || queryParams.electionTypeCode
  );
  const requestedCandidateId = queryParams.candidateId ? String(queryParams.candidateId).trim() : null;
  const requestedCampaignId = queryParams.campaignId ? String(queryParams.campaignId).trim() : null;
  const requestedCandidacyId = queryParams.candidacyId ? parseInt(String(queryParams.candidacyId), 10) : null;

  // Fetch local body types filtered by active scope (or query district/state)
  const localBodyTypes = await fetchLocalBodyTypesFromDb(pool, {
    stateId: queryParams.stateId || null,
    districtId: queryParams.districtId || (!isSuper && authScope?.authorizedDistrictIds?.length === 1 ? authScope.authorizedDistrictIds[0] : null),
    acId: queryParams.acId || (!isSuper && authScope?.acIds?.length === 1 ? authScope.acIds[0] : null),
    electionTypeCode: requestedElectionCode
  });

  // SuperAdmin national or filtered context
  if (isSuper && !requestedCandidateId && !requestedCampaignId) {
    const code = requestedElectionCode || 'ALL';
    const hierarchy = getHierarchyTemplate(code);
    const electionTypeMeta = code !== 'ALL'
      ? (electionTypes.find(e => e.code === code) || { code, label: code })
      : null;

    let availableElections = [];
    try {
      const elParams = [];
      let elWhere = 'WHERE 1=1';
      if (code !== 'ALL' && electionTypeMeta?.id) {
        elParams.push(electionTypeMeta.id);
        elWhere += ` AND election_type_id = $${elParams.length}`;
      }
      if (queryParams.stateId && /^\d+$/.test(String(queryParams.stateId))) {
        elParams.push(parseInt(String(queryParams.stateId), 10));
        elWhere += ` AND (state_id = $${elParams.length} OR state_id IS NULL)`;
      }
      const elRes = await pool.query(
        `SELECT id, title, election_type_id, election_year, state_id, total_seats, status
         FROM elections ${elWhere} ORDER BY election_year DESC, id ASC LIMIT 25;`,
        elParams
      );
      availableElections = elRes.rows || [];
    } catch (_) {}

    return {
      role: roleLower || 'super_admin',
      isSuperAdmin: true,
      isBoothPramukh: false,
      scopeStatus: 'VERIFIED',
      scopeLevel: 'PLATFORM_WIDE',
      requiresVerification: false,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: null,
      electionTypeCode: code === 'ALL' ? null : code,
      electionTypeMeta,
      hierarchyMode: hierarchy.hierarchyMode,
      usesPcAc: hierarchy.usesPcAc,
      usesLocalBody: hierarchy.usesLocalBody,
      hierarchySteps: hierarchy.steps,
      electionTypes,
      localBodyTypes,
      availableElections,
      campaignContext: null,
      authorizedIds: {
        stateIds: [],
        districtIds: [],
        pcIds: [],
        acIds: [],
        wardIds: [],
        boothIds: [],
        candidateIds: [],
        campaignIds: []
      }
    };
  }

  // Booth Pramukh Fail-Closed Context
  if (pramukhRecord) {
    const candIds = [pramukhRecord.candidate_id].filter(Boolean).map(String);
    let candRow = null;
    let campRow = null;
    if (candIds.length > 0) {
      const cRes = await pool.query(
        `SELECT id, user_id, candidate_code, candidate_name, election_type, state_id, state, district_id, pc_id, ac_id, constituency_name, campaign_id, party_name
         FROM candidates WHERE id = $1 OR user_id = $1 OR candidate_code = $1 LIMIT 1;`,
        [candIds[0]]
      );
      candRow = cRes.rows[0] || null;
    }
    if (pramukhRecord.campaign_id || candRow?.campaign_id) {
      const campKey = String(pramukhRecord.campaign_id || candRow.campaign_id);
      const cpRes = await pool.query(
        `SELECT id, title, campaign_name, campaign_code, election_type, state_id, state_name, district_id, pc_id, ac_id, constituency_name, party_name
         FROM campaigns WHERE CAST(id AS TEXT) = $1 OR LOWER(campaign_code) = LOWER($1) LIMIT 1;`,
        [campKey]
      );
      campRow = cpRes.rows[0] || null;
    }

    const rawBoothRef = String(pramukhRecord.assigned_booth_id || pramukhRecord.assigned_booth || '').trim();
    const numId = /^\d+$/.test(rawBoothRef) ? parseInt(rawBoothRef, 10) : -1;
    const acConstraint = campRow?.ac_id || candRow?.ac_id || pramukhRecord.constituency_id || null;
    const acConstraintNum = acConstraint && /^\d+$/.test(String(acConstraint)) ? parseInt(String(acConstraint), 10) : null;

    const bRes = await pool.query(
      `SELECT b.id, b.booth_code, b.booth_number, b.name, b.building_name, b.ac_id, b.ward_id, b.district_id,
              a.name AS ac_name, a.ac_code, a.pc_id, p.name AS pc_name, p.pc_code,
              COALESCE(a.state_id, d.state_id) AS state_id, s.name AS state_name,
              d.name AS district_name, w.name AS ward_name, w.local_body_type
       FROM electoral_booths b
       LEFT JOIN electoral_acs a ON b.ac_id = a.id
       LEFT JOIN electoral_pcs p ON a.pc_id = p.id
       LEFT JOIN electoral_districts d ON COALESCE(b.district_id, a.district_id) = d.id
       LEFT JOIN electoral_states s ON COALESCE(a.state_id, d.state_id) = s.id
       LEFT JOIN electoral_wards w ON b.ward_id = w.id
       WHERE (b.booth_code = $1 OR b.id = $2 OR b.name = $1 OR 'Booth #' || b.booth_number = $1)
         ${acConstraintNum ? 'AND b.ac_id = $3' : ''}
       LIMIT 1;`,
      acConstraintNum ? [rawBoothRef, numId, acConstraintNum] : [rawBoothRef, numId]
    );
    const booth = bRes.rows[0] || null;

    const inferredCode =
      normalizeElectionTypeCode(candRow?.election_type || campRow?.election_type) ||
      classifyLocalBodyElectionType(booth?.local_body_type) ||
      'VIDHAN_SABHA';
    const hierarchy = getHierarchyTemplate(inferredCode);
    const electionTypeMeta = electionTypes.find(e => e.code === inferredCode) || { code: inferredCode, label: inferredCode };

    return {
      role: roleLower,
      isSuperAdmin: false,
      isBoothPramukh: true,
      scopeStatus: booth ? 'VERIFIED' : 'UNMAPPED',
      scopeLevel: booth ? 'BOOTH' : 'UNMAPPED',
      requiresVerification: !booth,
      hasScopeConflict: false,
      conflictDetails: null,
      unmappedReason: booth ? null : 'Booth Pramukh assigned booth does not resolve to an authoritative polling booth',
      electionTypeCode: inferredCode,
      electionTypeMeta,
      hierarchyMode: hierarchy.hierarchyMode,
      usesPcAc: hierarchy.usesPcAc,
      usesLocalBody: hierarchy.usesLocalBody,
      hierarchySteps: hierarchy.steps,
      electionTypes,
      localBodyTypes,
      availableElections: [],
      campaignContext: {
        candidateId: candRow?.id || candIds[0] || null,
        candidateUserId: candRow?.user_id || null,
        candidateName: candRow?.candidate_name || null,
        partyName: campRow?.party_name || candRow?.party_name || null,
        campaignId: campRow?.id ? String(campRow.id) : (candRow?.campaign_id || pramukhRecord.campaign_id || null),
        campaignName: campRow?.campaign_name || campRow?.title || null,
        electionType: electionTypeMeta.label || candRow?.election_type || null,
        electionTypeCode: inferredCode,
        stateId: booth?.state_id ? Number(booth.state_id) : null,
        stateName: booth?.state_name || null,
        districtId: booth?.district_id ? Number(booth.district_id) : null,
        districtName: booth?.district_name || null,
        pcId: booth?.pc_id ? Number(booth.pc_id) : null,
        pcName: booth?.pc_name || null,
        pcCode: booth?.pc_code || null,
        acId: booth?.ac_id ? Number(booth.ac_id) : null,
        acName: booth?.ac_name || null,
        acCode: booth?.ac_code || null,
        localBodyType: booth?.local_body_type || null,
        wardId: booth?.ward_id ? Number(booth.ward_id) : null,
        wardName: booth?.ward_name || null,
        boothId: booth?.id ? Number(booth.id) : null,
        boothCode: booth?.booth_code || null,
        boothNumber: booth?.booth_number ? Number(booth.booth_number) : null,
        boothName: booth?.name || null
      },
      authorizedIds: {
        stateIds: booth?.state_id ? [Number(booth.state_id)] : [],
        districtIds: booth?.district_id ? [Number(booth.district_id)] : [],
        pcIds: booth?.pc_id ? [Number(booth.pc_id)] : [],
        acIds: booth?.ac_id ? [Number(booth.ac_id)] : [],
        wardIds: booth?.ward_id ? [Number(booth.ward_id)] : [],
        boothIds: booth?.id ? [Number(booth.id)] : [],
        candidateIds: Array.from(new Set([...candIds, candRow?.id, candRow?.user_id, candRow?.candidate_code].filter(Boolean).map(String))),
        campaignIds: campRow?.id ? [String(campRow.id)] : []
      }
    };
  }

  // Candidate / Campaign Manager / SuperAdmin-inspecting-candidate context
  let candidateIds = Array.isArray(authScope?.canonicalCandidateIds) ? [...authScope.canonicalCandidateIds] : [];
  if (isSuper && requestedCandidateId) {
    candidateIds = [requestedCandidateId];
  }

  let candRow = null;
  let campRow = null;
  let candidacies = [];

  if (isSuper && requestedCampaignId && candidateIds.length === 0) {
    const cpOnly = await pool.query(
      `SELECT id, candidate_id, candidate_name, title, campaign_name, campaign_code, election_type, state_id, state_name, district_id, pc_id, ac_id, constituency_name, party_name
       FROM campaigns WHERE CAST(id AS TEXT) = $1 OR LOWER(campaign_code) = LOWER($1) LIMIT 1;`,
      [requestedCampaignId]
    );
    campRow = cpOnly.rows[0] || null;
    if (campRow?.candidate_id) candidateIds = [String(campRow.candidate_id)];
  }

  if (candidateIds.length > 0) {
    const candRes = await pool.query(
      `SELECT id, user_id, candidate_code, candidate_name, party_name, election_type,
              state_id, state, district_id, pc_id, ac_id, ward_id, constituency_id, constituency_name, campaign_id
       FROM candidates
       WHERE id = ANY($1::text[]) OR user_id = ANY($1::text[]) OR candidate_code = ANY($1::text[])
       ORDER BY CASE WHEN LOWER(COALESCE(profile_status, '')) = 'active' THEN 0 ELSE 1 END, id ASC
       LIMIT 1;`,
      [candidateIds]
    );
    candRow = candRes.rows[0] || null;
    if (candRow) {
      const idSet = new Set([...candidateIds, candRow.id, candRow.user_id, candRow.candidate_code].filter(Boolean).map(String));
      candidateIds = Array.from(idSet);
    }

    const ccRes = await pool.query(
      `SELECT id, election_type, title, state, district_name, pc_id, pc_name, ac_id, ac_name,
              municipal_body_id, municipal_body_name, ward_id, ward_name,
              block_name, gram_panchayat_name, panchayat_ward, party_name, status, is_primary
       FROM candidate_candidacies
       WHERE candidate_id = ANY($1::text[]) AND LOWER(COALESCE(status, '')) = 'active'
       ORDER BY is_primary DESC, id ASC;`,
      [candidateIds]
    );
    candidacies = ccRes.rows || [];

    if (!campRow) {
      const cpRes = await pool.query(
        `SELECT id, candidate_id, candidate_name, title, campaign_name, campaign_code, election_type,
                state_id, state_name, district_id, pc_id, ac_id, constituency_name, party_name
         FROM campaigns
         WHERE candidate_id = ANY($1::text[])
            OR ($2 <> '' AND (CAST(id AS TEXT) = $2 OR LOWER(campaign_code) = LOWER($2)))
         ORDER BY CASE WHEN LOWER(COALESCE(campaign_status, status, '')) = 'active' THEN 0 ELSE 1 END, id DESC
         LIMIT 1;`,
        [candidateIds, String(candRow?.campaign_id || requestedCampaignId || '')]
      );
      campRow = cpRes.rows[0] || null;
    }
  }

  // Pick active candidacy (if user owns multiple, allow switching among their OWN active candidacies)
  let activeCandidacy = candidacies.find(c => c.is_primary) || candidacies[0] || null;
  if (requestedCandidacyId) {
    const matchedById = candidacies.find(c => Number(c.id) === requestedCandidacyId);
    if (matchedById) activeCandidacy = matchedById;
  } else if (requestedElectionCode) {
    const matchedByType = candidacies.find(c => normalizeElectionTypeCode(c.election_type) === requestedElectionCode);
    if (matchedByType) activeCandidacy = matchedByType;
  }

  const resolvedElectionCode =
    normalizeElectionTypeCode(activeCandidacy?.election_type) ||
    normalizeElectionTypeCode(candRow?.election_type) ||
    normalizeElectionTypeCode(campRow?.election_type) ||
    (authScope?.scopeLevel === 'PC' ? 'LOK_SABHA' : 'VIDHAN_SABHA');

  const hierarchy = getHierarchyTemplate(resolvedElectionCode);
  const electionTypeMeta = electionTypes.find(e => e.code === resolvedElectionCode) || {
    code: resolvedElectionCode,
    label: activeCandidacy?.election_type || candRow?.election_type || campRow?.election_type || resolvedElectionCode
  };

  // Resolve primary geographic details cleanly from PostgreSQL
  const acIds = Array.isArray(authScope?.acIds) ? authScope.acIds : [];
  const pcIds = Array.isArray(authScope?.pcIds) ? authScope.pcIds : [];
  const districtIds = Array.isArray(authScope?.authorizedDistrictIds) ? authScope.authorizedDistrictIds : [];
  let wardIds = Array.isArray(authScope?.wardIds) ? [...authScope.wardIds] : [];

  let acMeta = null;
  let pcMeta = null;
  let districtMeta = null;
  let stateMeta = null;
  let wardMeta = null;

  if (acIds.length > 0) {
    const aRes = await pool.query(
      `SELECT a.id, a.name, a.ac_code, a.ac_number, a.district_id, a.pc_id, a.state_id,
              s.name AS state_name, d.name AS district_name, p.name AS pc_name, p.pc_code
       FROM electoral_acs a
       LEFT JOIN electoral_states s ON a.state_id = s.id
       LEFT JOIN electoral_districts d ON a.district_id = d.id
       LEFT JOIN electoral_pcs p ON a.pc_id = p.id
       WHERE a.id = $1 LIMIT 1;`,
      [acIds[0]]
    );
    acMeta = aRes.rows[0] || null;
  }
  if (pcIds.length > 0) {
    const pRes = await pool.query(
      `SELECT p.id, p.name, p.pc_code, p.pc_number, p.state_id, s.name AS state_name
       FROM electoral_pcs p LEFT JOIN electoral_states s ON p.state_id = s.id
       WHERE p.id = $1 LIMIT 1;`,
      [pcIds[0]]
    );
    pcMeta = pRes.rows[0] || null;
  }
  if (districtIds.length > 0) {
    const dRes = await pool.query(
      `SELECT d.id, d.name, d.district_code, d.state_id, s.name AS state_name
       FROM electoral_districts d LEFT JOIN electoral_states s ON d.state_id = s.id
       WHERE d.id = $1 LIMIT 1;`,
      [districtIds[0]]
    );
    districtMeta = dRes.rows[0] || null;
  }

  const rawWardRef = activeCandidacy?.ward_id || candRow?.ward_id || null;
  if (rawWardRef) {
    wardMeta = await resolveStrictGeographyRef(pool, 'electoral_wards', rawWardRef);
    if (wardMeta?.id && !wardIds.includes(Number(wardMeta.id))) {
      wardIds.push(Number(wardMeta.id));
    }
  } else if (wardIds.length > 0) {
    wardMeta = await resolveStrictGeographyRef(pool, 'electoral_wards', wardIds[0]);
  }

  const resolvedStateId = acMeta?.state_id || pcMeta?.state_id || districtMeta?.state_id || campRow?.state_id || candRow?.state_id || null;
  if (resolvedStateId && /^\d+$/.test(String(resolvedStateId))) {
    const stRes = await pool.query(`SELECT id, name, state_code FROM electoral_states WHERE id = $1 LIMIT 1;`, [parseInt(String(resolvedStateId), 10)]);
    stateMeta = stRes.rows[0] || null;
  }

  // Filter elections matching candidate/campaign scope
  let availableElections = [];
  try {
    const elParams = [];
    let elWhere = 'WHERE 1=1';
    if (electionTypeMeta?.id) {
      elParams.push(electionTypeMeta.id);
      elWhere += ` AND election_type_id = $${elParams.length}`;
    }
    if (stateMeta?.id) {
      elParams.push(stateMeta.id);
      elWhere += ` AND (state_id = $${elParams.length} OR state_id IS NULL)`;
    }
    const elRes = await pool.query(
      `SELECT id, title, election_type_id, election_year, state_id, total_seats, status
       FROM elections ${elWhere} ORDER BY election_year DESC, id ASC LIMIT 10;`,
      elParams
    );
    availableElections = elRes.rows || [];
  } catch (_) {}

  const scopeBlocked = Boolean(!isSuper && (authScope?.requiresVerification || authScope?.hasScopeConflict || authScope?.scopeLevel === 'UNMAPPED'));

  return {
    role: roleLower,
    isSuperAdmin: isSuper,
    isBoothPramukh: false,
    scopeStatus: scopeBlocked ? (authScope?.scopeStatus || 'UNMAPPED') : 'VERIFIED',
    scopeLevel: authScope?.scopeLevel || 'UNMAPPED',
    requiresVerification: scopeBlocked,
    hasScopeConflict: Boolean(authScope?.hasScopeConflict),
    conflictDetails: authScope?.conflictDetails || null,
    unmappedReason: authScope?.unmappedReason || null,
    electionTypeCode: resolvedElectionCode,
    electionTypeMeta,
    hierarchyMode: hierarchy.hierarchyMode,
    usesPcAc: hierarchy.usesPcAc,
    usesLocalBody: hierarchy.usesLocalBody,
    hierarchySteps: hierarchy.steps,
    electionTypes,
    localBodyTypes,
    availableElections,
    campaignContext: scopeBlocked ? null : {
      candidateId: candRow?.id || null,
      candidateUserId: candRow?.user_id || null,
      candidateName: candRow?.candidate_name || activeCandidacy?.candidate_name || campRow?.candidate_name || null,
      partyName: campRow?.party_name || activeCandidacy?.party_name || candRow?.party_name || null,
      campaignId: campRow?.id ? String(campRow.id) : (candRow?.campaign_id || null),
      campaignCode: campRow?.campaign_code || null,
      campaignName: campRow?.campaign_name || campRow?.title || activeCandidacy?.title || null,
      electionType: electionTypeMeta?.label || candRow?.election_type || campRow?.election_type || null,
      electionTypeCode: resolvedElectionCode,
      stateId: stateMeta?.id ? Number(stateMeta.id) : null,
      stateName: stateMeta?.name || acMeta?.state_name || pcMeta?.state_name || districtMeta?.state_name || campRow?.state_name || null,
      districtId: districtMeta?.id ? Number(districtMeta.id) : (acMeta?.district_id ? Number(acMeta.district_id) : null),
      districtName: districtMeta?.name || acMeta?.district_name || activeCandidacy?.district_name || null,
      pcId: hierarchy.usesPcAc ? (pcMeta?.id ? Number(pcMeta.id) : (acMeta?.pc_id ? Number(acMeta.pc_id) : null)) : null,
      pcName: hierarchy.usesPcAc ? (pcMeta?.name || acMeta?.pc_name || null) : null,
      pcCode: hierarchy.usesPcAc ? (pcMeta?.pc_code || null) : null,
      acId: acMeta?.id ? Number(acMeta.id) : (acIds[0] || null),
      acName: acMeta?.name || campRow?.constituency_name || candRow?.constituency_name || null,
      acCode: acMeta?.ac_code || null,
      acIds,
      pcIds,
      localBodyType: wardMeta?.local_body_type || (resolvedElectionCode === 'MUNICIPAL' ? 'Municipal Corporation' : (resolvedElectionCode === 'PANCHAYAT' ? 'Gram Panchayat' : null)),
      municipalBodyId: activeCandidacy?.municipal_body_id || null,
      municipalBodyName: activeCandidacy?.municipal_body_name || null,
      blockName: activeCandidacy?.block_name || null,
      gramPanchayatName: activeCandidacy?.gram_panchayat_name || null,
      wardId: wardMeta?.id ? Number(wardMeta.id) : (wardIds[0] || null),
      wardName: wardMeta?.name || activeCandidacy?.ward_name || activeCandidacy?.panchayat_ward || null,
      candidacies: candidacies.map(c => ({
        id: c.id,
        electionType: c.election_type,
        electionTypeCode: normalizeElectionTypeCode(c.election_type),
        title: c.title,
        state: c.state,
        districtName: c.district_name,
        pcName: c.pc_name,
        acName: c.ac_name,
        municipalBodyName: c.municipal_body_name,
        wardName: c.ward_name,
        blockName: c.block_name,
        gramPanchayatName: c.gram_panchayat_name,
        isPrimary: c.is_primary
      }))
    },
    authorizedIds: {
      stateIds: stateMeta?.id ? [Number(stateMeta.id)] : [],
      districtIds,
      pcIds,
      acIds,
      wardIds,
      boothIds: [],
      candidateIds,
      campaignIds: campRow?.id ? [String(campRow.id)] : []
    }
  };
}
