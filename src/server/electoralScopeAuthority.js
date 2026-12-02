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

import { normalizeElectionTypeCode, resolveStrictGeographyRef } from './universalElectionContext.js';

export async function resolveAuthoritativeCandidateElectoralScope(db, candidateId) {
  if (!db || !candidateId) {
    return { success: false, error: 'Database connection or Candidate ID missing.' };
  }

  try {
    // 1. Fetch Candidate Record safely (never cast non-numeric code strings to INTEGER)
    const candRes = await db.query(
      `SELECT c.*
       FROM candidates c
       WHERE c.id = $1 OR c.candidate_code = $1 OR c.user_id = $1
       ORDER BY
         CASE WHEN LOWER(COALESCE(c.profile_status, '')) = 'active' AND LOWER(COALESCE(c.approval_status, '')) = 'approved' THEN 0 ELSE 1 END,
         c.id ASC
       LIMIT 1;`,
      [String(candidateId)]
    );

    if (candRes.rows.length === 0) {
      return { success: false, error: `Candidate not found in database for ID: ${candidateId}` };
    }

    const cand = candRes.rows[0];

    // 2. Fetch Master Election Type
    const normalizedCode = normalizeElectionTypeCode(cand.election_type) || 'VIDHAN_SABHA';
    const etRes = await db.query(
      `SELECT * FROM electoral_election_types WHERE code = $1 OR UPPER(name) = $1 LIMIT 1;`,
      [normalizedCode]
    );
    const electionTypeMeta = etRes.rows.length > 0 ? etRes.rows[0] : {
      code: normalizedCode,
      name: normalizedCode
    };

    // 3. Resolve Geography Nodes dynamically based on Election Type & Candidate Relationship
    let validWards = [];
    let validBooths = [];
    let parentScopeName = cand.constituency_name || null;

    if (normalizedCode === 'LOK_SABHA' && cand.pc_id) {
      const pcRow = await resolveStrictGeographyRef(db, 'electoral_pcs', cand.pc_id);
      if (pcRow) {
        parentScopeName = pcRow.name || parentScopeName;
        const acsRes = await db.query(
          `SELECT id, name, ac_code FROM electoral_acs WHERE pc_id = $1;`,
          [pcRow.id]
        );
        const acIds = acsRes.rows.map(a => a.id);

        if (acIds.length > 0) {
          const [wardRes, boothRes] = await Promise.all([
            db.query(`SELECT id, name, ward_code, ac_id, local_body_type FROM electoral_wards WHERE ac_id = ANY($1::int[]);`, [acIds]),
            db.query(`SELECT id, name, booth_code, booth_number, building_name, ac_id, ward_id FROM electoral_booths WHERE ac_id = ANY($1::int[]);`, [acIds])
          ]);
          validWards = wardRes.rows;
          validBooths = boothRes.rows;
        }
      }
    } else if ((normalizedCode === 'MUNICIPAL' || normalizedCode === 'PANCHAYAT') && (cand.ward_id || cand.district_id)) {
      const wardRow = cand.ward_id ? await resolveStrictGeographyRef(db, 'electoral_wards', cand.ward_id) : null;
      if (wardRow) {
        parentScopeName = wardRow.name || parentScopeName;
        validWards = [wardRow];
        const boothRes = await db.query(
          `SELECT id, name, booth_code, booth_number, building_name, ac_id, ward_id FROM electoral_booths WHERE ward_id = $1;`,
          [wardRow.id]
        );
        validBooths = boothRes.rows;
      } else if (cand.district_id && /^\d+$/.test(String(cand.district_id))) {
        const distIdNum = parseInt(String(cand.district_id), 10);
        const [wardRes, boothRes] = await Promise.all([
          db.query(`SELECT id, name, ward_code, ac_id, local_body_type FROM electoral_wards WHERE district_id = $1;`, [distIdNum]),
          db.query(`SELECT id, name, booth_code, booth_number, building_name, ac_id, ward_id FROM electoral_booths WHERE district_id = $1;`, [distIdNum])
        ]);
        validWards = wardRes.rows;
        validBooths = boothRes.rows;
      }
    } else {
      let acRow = null;
      if (cand.ac_id) {
        acRow = await resolveStrictGeographyRef(db, 'electoral_acs', cand.ac_id);
      } else if (cand.constituency_name && cand.constituency_name.trim().toLowerCase() !== 'constituency scope') {
        const acCheck = await db.query(
          `SELECT id, name FROM electoral_acs WHERE LOWER(name) = LOWER($1);`,
          [cand.constituency_name.trim()]
        );
        if (acCheck.rows.length === 1) {
          acRow = acCheck.rows[0];
        }
      }

      if (acRow) {
        parentScopeName = acRow.name || parentScopeName;
        const [wardRes, boothRes] = await Promise.all([
          db.query(`SELECT id, name, ward_code, ac_id, local_body_type FROM electoral_wards WHERE ac_id = $1;`, [acRow.id]),
          db.query(`SELECT id, name, booth_code, booth_number, building_name, ac_id, ward_id FROM electoral_booths WHERE ac_id = $1;`, [acRow.id])
        ]);
        validWards = wardRes.rows;
        validBooths = boothRes.rows;
      }
    }

    // Fail-closed: Never fall back to arbitrary global wards/booths when candidate's scope has none mapped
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
