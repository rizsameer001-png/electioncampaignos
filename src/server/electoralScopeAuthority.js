/**
 * Authoritative Electoral Scope & Dynamic Geography Service
 * 
 * Determines candidate's electoral scope dynamically from:
 * - candidates table
 * - candidate_nominations table
 * - electoral_election_types table
 * - electoral_pcs, electoral_acs, electoral_wards, electoral_booths tables
 * 
 * Enforces server-side scope validation for all volunteer assignments.
 */

export async function resolveAuthoritativeCandidateElectoralScope(db, candidateId) {
  if (!db || !candidateId) {
    return { success: false, error: 'Database connection or Candidate ID missing.' };
  }

  try {
    // 1. Fetch Candidate Record
    const candRes = await db.query(
      `SELECT c.*, 
              st.name as state_name,
              d.name as district_name,
              pc.name as pc_name, pc.pc_code,
              ac.name as ac_name, ac.ac_code,
              w.name as ward_name, w.ward_code
       FROM candidates c
       LEFT JOIN electoral_states st ON (CAST(st.id AS TEXT) = c.state_id OR st.state_code = c.state_id)
       LEFT JOIN electoral_districts d ON (CAST(d.id AS TEXT) = c.district_id OR d.district_code = c.district_id)
       LEFT JOIN electoral_pcs pc ON (CAST(pc.id AS TEXT) = c.pc_id OR pc.pc_code = c.pc_id)
       LEFT JOIN electoral_acs ac ON (CAST(ac.id AS TEXT) = c.ac_id OR ac.ac_code = c.ac_id)
       LEFT JOIN electoral_wards w ON (CAST(w.id AS TEXT) = c.ward_id OR w.ward_code = c.ward_id)
       WHERE c.id = $1 OR c.candidate_code = $1 OR c.user_id = $1
       LIMIT 1;`,
      [String(candidateId)]
    );

    if (candRes.rows.length === 0) {
      return { success: false, error: `Candidate not found in database for ID: ${candidateId}` };
    }

    const cand = candRes.rows[0];

    // 2. Fetch Master Election Type
    const rawElectionType = (cand.election_type || 'VIDHAN_SABHA').toUpperCase();
    let normalizedCode = 'VIDHAN_SABHA';
    if (rawElectionType.includes('LOK') || rawElectionType.includes('PARLIAMENT') || rawElectionType === 'LOK_SABHA') {
      normalizedCode = 'LOK_SABHA';
    } else if (rawElectionType.includes('MUNICIPAL') || rawElectionType.includes('WARD') || rawElectionType === 'MUNICIPAL') {
      normalizedCode = 'MUNICIPAL';
    } else if (rawElectionType.includes('PANCHAYAT') || rawElectionType.includes('ZILLA') || rawElectionType === 'PANCHAYAT') {
      normalizedCode = 'PANCHAYAT';
    }

    const etRes = await db.query(
      `SELECT * FROM electoral_election_types WHERE code = $1 OR UPPER(name) = $1 LIMIT 1;`,
      [normalizedCode]
    );
    const electionTypeMeta = etRes.rows.length > 0 ? etRes.rows[0] : {
      code: normalizedCode,
      name: normalizedCode === 'LOK_SABHA' ? 'Lok Sabha' : (normalizedCode === 'MUNICIPAL' ? 'Municipal' : 'Vidhan Sabha'),
      tier: normalizedCode === 'LOK_SABHA' ? 'Parliamentary' : (normalizedCode === 'MUNICIPAL' ? 'Urban Local Body' : 'State Assembly')
    };

    // 3. Resolve Geography Nodes based on Election Type & Candidate Relationship
    let validWards = [];
    let validBooths = [];
    let parentScopeName = cand.constituency_name || cand.ac_name || cand.pc_name || cand.ward_name || 'Electoral Constituency';

    if (normalizedCode === 'LOK_SABHA' && cand.pc_id) {
      // Fetch all ACs under PC, and all Wards/Booths under those ACs
      const acsRes = await db.query(
        `SELECT id, name, ac_code FROM electoral_acs WHERE pc_id = $1 OR CAST(pc_id AS TEXT) = $2;`,
        [cand.pc_id, String(cand.pc_id)]
      );
      const acIds = acsRes.rows.map(a => a.id);

      if (acIds.length > 0) {
        const wardRes = await db.query(
          `SELECT id, name, ward_code, ac_id FROM electoral_wards WHERE ac_id = ANY($1::int[]);`,
          [acIds]
        );
        validWards = wardRes.rows;

        const boothRes = await db.query(
          `SELECT id, name, booth_code, building_name, ac_id, ward_id FROM electoral_booths WHERE ac_id = ANY($1::int[]);`,
          [acIds]
        );
        validBooths = boothRes.rows;
      }
    } else {
      // Vidhan Sabha / Municipal / Assembly / Panchayat
      let acId = null;
      if (cand.ac_id) {
        const acIdNum = /^\d+$/.test(String(cand.ac_id).trim()) ? parseInt(String(cand.ac_id).trim(), 10) : -1;
        const acCheck = await db.query(
          `SELECT id, name FROM electoral_acs WHERE id = $1 OR LOWER(ac_code) = LOWER($2) LIMIT 1;`,
          [acIdNum, String(cand.ac_id).trim()]
        );
        if (acCheck.rows.length > 0) {
          acId = acCheck.rows[0].id;
        }
      } else if (cand.constituency_name && cand.constituency_name.trim().toLowerCase() !== 'constituency scope') {
        const acCheck = await db.query(
          `SELECT id, name FROM electoral_acs WHERE LOWER(name) = LOWER($1);`,
          [cand.constituency_name.trim()]
        );
        if (acCheck.rows.length === 1) {
          acId = acCheck.rows[0].id;
        }
      }

      if (acId) {
        const wardRes = await db.query(
          `SELECT id, name, ward_code, ac_id FROM electoral_wards WHERE ac_id = $1;`,
          [acId]
        );
        validWards = wardRes.rows;

        const boothRes = await db.query(
          `SELECT id, name, booth_code, building_name, ac_id, ward_id FROM electoral_booths WHERE ac_id = $1;`,
          [acId]
        );
        validBooths = boothRes.rows;
      }
    }

    // Fail-closed: Never fall back to arbitrary global wards/booths when candidate's AC/PC has none mapped
    return {
      success: true,
      candidateId: cand.id,
      candidateName: cand.candidate_name,
      electionType: electionTypeMeta,
      parentScopeName,
      constituencyName: cand.constituency_name || parentScopeName,
      validWards,
      validBooths
    };
  } catch (err) {
    console.error('[resolveAuthoritativeCandidateElectoralScope] Error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Validate requested ward/booth against candidate's authoritative scope.
 * Throws error if explicitly out of scope.
 */
export function validateGeographyInCandidateScope(electoralScope, requestedWard, requestedBooth) {
  if (!electoralScope || !electoralScope.success) {
    return {
      valid: false,
      error: electoralScope?.error || 'Invalid or unresolvable candidate electoral scope.'
    };
  }

  const { validWards, validBooths, parentScopeName } = electoralScope;

  let resolvedWard = requestedWard ? String(requestedWard).trim() : null;
  let resolvedBooth = requestedBooth ? String(requestedBooth).trim() : null;

  // 1. Validate Ward against Candidate Scope
  if (resolvedWard && validWards && validWards.length > 0) {
    const matchedWard = validWards.find(
      w => w.name.toLowerCase() === resolvedWard.toLowerCase() ||
           w.ward_code?.toLowerCase() === resolvedWard.toLowerCase() ||
           resolvedWard.toLowerCase().includes(w.name.toLowerCase()) ||
           w.name.toLowerCase().includes(resolvedWard.toLowerCase())
    );

    if (matchedWard) {
      resolvedWard = matchedWard.name;
    } else {
      return {
        valid: false,
        error: `Requested ward "${requestedWard}" is outside candidate scope (${parentScopeName}). Valid wards: ${validWards.map(w => w.name).join(', ')}`
      };
    }
  } else if (!resolvedWard) {
    resolvedWard = null;
  }

  // 2. Validate Booth against Candidate Scope
  if (resolvedBooth && validBooths && validBooths.length > 0) {
    const matchedBooth = validBooths.find(
      b => b.name.toLowerCase() === resolvedBooth.toLowerCase() ||
           b.booth_code?.toLowerCase() === resolvedBooth.toLowerCase() ||
           resolvedBooth.toLowerCase().includes(b.name.toLowerCase()) ||
           b.building_name?.toLowerCase().includes(resolvedBooth.toLowerCase())
    );

    if (matchedBooth) {
      resolvedBooth = matchedBooth.name || matchedBooth.building_name;
    } else {
      return {
        valid: false,
        error: `Requested booth "${requestedBooth}" is outside candidate scope (${parentScopeName}).`
      };
    }
  }

  return {
    valid: true,
    ward: resolvedWard,
    assignedBooth: resolvedBooth || null,
    constituencyName: electoralScope.constituencyName
  };
}
