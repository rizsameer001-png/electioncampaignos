// src/utils/masterGeographyUtils.js
/**
 * Universal Master Geography Synchronization & Hierarchy Utilities
 * Single Source of Truth: PostgreSQL Master Geography (electoral_states, electoral_districts, electoral_pcs, electoral_acs)
 * Canonical Hierarchy: State (state_id) -> District (district_id) -> PC (pc_id) -> AC (ac_id)
 */

export function normalizeCode(str) {
  if (!str) return '';
  return String(str).trim().toUpperCase();
}

export function normalizeName(str) {
  if (!str) return '';
  return String(str).trim().replace(/\s+/g, ' ');
}

export function cleanComparableName(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replace(/^\s*booth\s*#?\s*\d+\s*[-:\s]*/i, '')
    .replace(/\s*\(ac[-_\s]*\d+\)/i, '')
    .replace(/\s*\(pc[-_\s]*\d+\)/i, '')
    .replace(/\s*(vidhan sabha|assembly constituency|assembly segment|assembly)/i, '')
    .replace(/\s*(lok sabha|parliamentary constituency)/i, '')
    .replace(/[.,/\\#\-()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Builds high-performance lookup indexes for geography resolution from PostgreSQL mapping data
 */
export function buildGeographyIndex(mappingData) {
  const states = mappingData?.states || [];
  const districts = mappingData?.districts || [];
  const pcs = mappingData?.pcs || [];
  const acs = mappingData?.acs || [];
  const wards = mappingData?.wards || [];
  const booths = mappingData?.booths || [];

  const statesById = new Map();
  const statesByCode = new Map();
  const statesByName = new Map();

  for (const s of states) {
    statesById.set(s.id, s);
    if (s.state_code) statesByCode.set(normalizeCode(s.state_code), s);
    if (s.name) statesByName.set(normalizeName(s.name).toLowerCase(), s);
  }

  const districtsById = new Map();
  const districtsByState = new Map();
  const districtsByName = new Map();

  for (const d of districts) {
    districtsById.set(d.id, d);
    if (!districtsByState.has(d.state_id)) districtsByState.set(d.state_id, []);
    districtsByState.get(d.state_id).push(d);

    const normName = normalizeName(d.name).toLowerCase();
    if (!districtsByName.has(normName)) districtsByName.set(normName, []);
    districtsByName.get(normName).push(d);

    const cleanName = cleanComparableName(d.name);
    if (cleanName && cleanName !== normName) {
      if (!districtsByName.has(cleanName)) districtsByName.set(cleanName, []);
      districtsByName.get(cleanName).push(d);
    }
  }

  const pcsById = new Map();
  const pcsByState = new Map();
  const pcsByName = new Map();
  const districtsByPcId = new Map(); // Set of district_ids associated with a pc_id

  for (const p of pcs) {
    pcsById.set(p.id, p);
    if (!pcsByState.has(p.state_id)) pcsByState.set(p.state_id, []);
    pcsByState.get(p.state_id).push(p);

    const normName = normalizeName(p.name).toLowerCase();
    if (!pcsByName.has(normName)) pcsByName.set(normName, []);
    pcsByName.get(normName).push(p);

    const cleanName = cleanComparableName(p.name);
    if (cleanName && cleanName !== normName) {
      if (!pcsByName.has(cleanName)) pcsByName.set(cleanName, []);
      pcsByName.get(cleanName).push(p);
    }
  }

  const acsById = new Map();
  const acsByCode = new Map();
  const acsByNumberAndState = new Map();
  const acsByNameAndState = new Map();

  for (const a of acs) {
    acsById.set(a.id, a);
    if (a.ac_code) acsByCode.set(normalizeCode(a.ac_code), a);
    if (a.ac_number != null && a.state_id != null) {
      acsByNumberAndState.set(`${a.state_id}:${a.ac_number}`, a);
    }

    if (a.pc_id && a.district_id) {
      if (!districtsByPcId.has(a.pc_id)) districtsByPcId.set(a.pc_id, new Set());
      districtsByPcId.get(a.pc_id).add(a.district_id);
    }

    if (a.name && a.state_id != null) {
      const rawLower = normalizeName(a.name).toLowerCase();
      const cleanLower = cleanComparableName(a.name);
      
      const keyRaw = `${a.state_id}:${rawLower}`;
      if (!acsByNameAndState.has(keyRaw)) acsByNameAndState.set(keyRaw, []);
      acsByNameAndState.get(keyRaw).push(a);

      if (cleanLower && cleanLower !== rawLower) {
        const keyClean = `${a.state_id}:${cleanLower}`;
        if (!acsByNameAndState.has(keyClean)) acsByNameAndState.set(keyClean, []);
        if (!acsByNameAndState.get(keyClean).some(x => x.id === a.id)) {
          acsByNameAndState.get(keyClean).push(a);
        }
      }
    }
  }

  return {
    states,
    districts,
    pcs,
    acs,
    wards,
    booths,
    statesById,
    statesByCode,
    statesByName,
    districtsById,
    districtsByState,
    districtsByName,
    pcsById,
    pcsByState,
    pcsByName,
    districtsByPcId,
    acsById,
    acsByCode,
    acsByNumberAndState,
    acsByNameAndState
  };
}

/**
 * Resolves and validates complete geography hierarchy for any record against Master Geography
 * Canonical Rules:
 * - state_name/state_code -> state_id
 * - district_name/code -> district_id
 * - pc_name/code -> pc_id
 * - ac_name/code/number -> ac_id
 * - ward_name/code -> ward_id
 * - booth_number/code/name -> booth_id
 * - Never match AC by name alone when ac_code/ac_number is available
 * - Rejects:
 *   * unknown State
 *   * State/District mismatch
 *   * District/PC mismatch
 *   * PC/AC mismatch
 *   * duplicate/ambiguous AC code
 *   * duplicate/ambiguous AC number
 *   * unknown Ward
 *   * AC/Ward mismatch
 *   * unknown Booth
 *   * Ward/Booth mismatch
 */
export function resolveAndValidateGeography(record, indexOrMapping, options = {}) {
  if (!record || typeof record !== 'object') {
    return {
      isValid: false,
      isAmbiguous: false,
      error: 'Empty or invalid record',
      canonical: null
    };
  }

  const isAcImport = Boolean(options.isAcImport);
  const isBoothImport = Boolean(options.isBoothImport);
  const isVoterImport = Boolean(options.isVoterImport);
  const isWardImport = Boolean(options.isWardImport);
  const index = indexOrMapping.statesById ? indexOrMapping : buildGeographyIndex(indexOrMapping);

  // Extract raw input geography
  const rawStateId = record.state_id ? parseInt(record.state_id, 10) : null;
  const rawStateCode = record.state_code ? String(record.state_code).trim() : null;
  const rawStateName = (record.state_name || record.state || '').trim();

  const rawDistrictId = record.district_id ? parseInt(record.district_id, 10) : null;
  const rawDistrictCode = record.district_code ? String(record.district_code).trim() : null;
  const rawDistrictName = (record.district_name || record.district || '').trim();

  const rawPcId = record.pc_id ? parseInt(record.pc_id, 10) : null;
  const rawPcCode = record.pc_code ? String(record.pc_code).trim() : null;
  const rawPcNumber = record.pc_number != null && record.pc_number !== '' ? parseInt(record.pc_number, 10) : null;
  const rawPcName = (record.pc_name || record.pc || record.parliamentary_constituency || record.constituency_name || '').trim();

  const rawAcId = record.ac_id ? parseInt(record.ac_id, 10) : null;
  const rawAcCode = record.ac_code ? String(record.ac_code).trim() : null;
  const rawAcNumber = record.ac_number != null && record.ac_number !== '' ? parseInt(record.ac_number, 10) : null;
  const rawAcName = (record.ac_name || record.ac || record.assembly_name || record.assembly || '').trim();

  const rawWardId = record.ward_id ? parseInt(record.ward_id, 10) : null;
  const rawWardName = (record.ward_name || record.ward || '').trim();
  const rawWardCode = record.ward_code ? String(record.ward_code).trim() : null;

  const rawBoothId = record.booth_id ? parseInt(record.booth_id, 10) : null;
  const rawBoothCode = record.booth_code ? String(record.booth_code).trim() : null;
  const rawBoothNumber = record.booth_number != null && record.booth_number !== '' ? parseInt(record.booth_number, 10) : null;
  const rawBoothName = (record.booth_name || record.booth || '').trim();

  // 1. Resolve State
  let resolvedState = null;
  if (rawStateId) {
    resolvedState = index.statesById.get(rawStateId);
    if (!resolvedState) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_STATE',
        error: `Unknown geography: State ID ${rawStateId} not found in Master Geography`,
        details: { field: 'state_id', supplied: rawStateId, suggestion: 'Verify the state ID against Master Geography.' },
        canonical: null
      };
    }
  } else if (rawStateCode) {
    resolvedState = index.statesByCode.get(normalizeCode(rawStateCode));
    if (!resolvedState) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_STATE',
        error: `Unknown geography: State Code "${rawStateCode}" not found in Master Geography`,
        details: { field: 'state_code', supplied: rawStateCode, suggestion: 'Verify the state code (e.g. PB, UP).' },
        canonical: null
      };
    }
  } else if (rawStateName) {
    const sLower = normalizeName(rawStateName).toLowerCase();
    resolvedState = index.statesByName.get(sLower);
    if (!resolvedState) {
      const cleanS = cleanComparableName(rawStateName);
      resolvedState = index.statesByName.get(cleanS);
    }
    if (!resolvedState) {
      const matches = index.states.filter(s => {
        const sl = s.name.toLowerCase();
        return sl === sLower || sl.includes(sLower) || sLower.includes(sl);
      });
      if (matches.length === 1) resolvedState = matches[0];
      else if (matches.length > 1) {
        return {
          isValid: false,
          isAmbiguous: true,
          mismatchType: 'UNKNOWN_STATE',
          error: `Ambiguous geography: Multiple states match "${rawStateName}"`,
          details: { field: 'state_name', supplied: rawStateName, suggestion: 'Provide exact state name or state code.' },
          canonical: null
        };
      } else {
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_STATE',
          error: `Unknown geography: State "${rawStateName}" not found in Master Geography`,
          details: { field: 'state_name', supplied: rawStateName, suggestion: 'Verify the state name matches Master Geography.' },
          canonical: null
        };
      }
    }
  }

  // If state not provided directly, try to infer from ac_code, unique district or unique pc
  if (!resolvedState) {
    if (rawAcCode && index.acsByCode.has(normalizeCode(rawAcCode))) {
      const acObj = index.acsByCode.get(normalizeCode(rawAcCode));
      resolvedState = index.statesById.get(acObj.state_id);
    } else if (rawDistrictName) {
      const normDName = normalizeName(rawDistrictName).toLowerCase();
      const cleanDName = cleanComparableName(rawDistrictName);
      const distMatches = index.districtsByName.get(normDName) || index.districtsByName.get(cleanDName) || [];
      if (distMatches.length === 1) {
        resolvedState = index.statesById.get(distMatches[0].state_id);
      }
    } else if (rawPcName) {
      const normPName = normalizeName(rawPcName).toLowerCase();
      const cleanPName = cleanComparableName(rawPcName);
      const pcMatches = index.pcsByName.get(normPName) || index.pcsByName.get(cleanPName) || [];
      if (pcMatches.length === 1) {
        resolvedState = index.statesById.get(pcMatches[0].state_id);
      }
    }
  }

  if (!resolvedState) {
    return {
      isValid: false,
      isAmbiguous: false,
      mismatchType: 'UNKNOWN_STATE',
      error: 'Missing geography: State must be provided or uniquely identifiable from AC/District/PC',
      details: { field: 'state_name', supplied: null, suggestion: 'Provide state_name in the dataset (e.g., Punjab, Uttar Pradesh).' },
      canonical: null
    };
  }

  // 2. Resolve District
  let resolvedDistrict = null;
  const districtsInState = index.districtsByState.get(resolvedState.id) || [];

  if (rawDistrictId) {
    const d = index.districtsById.get(rawDistrictId);
    if (!d) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_DISTRICT',
        error: `Unknown geography: District ID ${rawDistrictId} not found in Master Geography`,
        details: { field: 'district_id', supplied: rawDistrictId, suggestion: 'Verify district ID in Master Geography.' },
        canonical: null
      };
    }
    if (d.state_id !== resolvedState.id) {
      const actualState = index.statesById.get(d.state_id);
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'STATE_DISTRICT_MISMATCH',
        error: `Wrong State + District: District "${d.name}" belongs to State "${actualState?.name || d.state_id}", not "${resolvedState.name}"`,
        details: { field: 'district_name', supplied: d.name, expected: actualState?.name, suggestion: `Update state_name to "${actualState?.name}" or choose a district in "${resolvedState.name}".` },
        canonical: null
      };
    }
    resolvedDistrict = d;
  } else if (rawDistrictCode) {
    const normCode = normalizeCode(rawDistrictCode);
    const d = districtsInState.find(x => normalizeCode(x.district_code) === normCode);
    if (d) {
      resolvedDistrict = d;
    } else {
      const other = index.districts.find(x => normalizeCode(x.district_code) === normCode);
      if (other) {
        const actualState = index.statesById.get(other.state_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'STATE_DISTRICT_MISMATCH',
          error: `Wrong State + District: District Code "${rawDistrictCode}" belongs to State "${actualState?.name || other.state_id}", not "${resolvedState.name}"`,
          details: { field: 'district_code', supplied: rawDistrictCode, expected: actualState?.name, suggestion: `District Code "${rawDistrictCode}" belongs to State "${actualState?.name}".` },
          canonical: null
        };
      }
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_DISTRICT',
        error: `Unknown geography: District Code "${rawDistrictCode}" not found in State "${resolvedState.name}"`,
        details: { field: 'district_code', supplied: rawDistrictCode, suggestion: 'Verify the district code against Master Geography.' },
        canonical: null
      };
    }
  } else if (rawDistrictName) {
    const normDName = normalizeName(rawDistrictName).toLowerCase();
    const cleanDName = cleanComparableName(rawDistrictName);

    // Stage 1: Exact normalized or cleaned match
    let d = districtsInState.find(x => {
      const xNorm = normalizeName(x.name).toLowerCase();
      const xClean = cleanComparableName(x.name);
      return xNorm === normDName || (cleanDName && xClean === cleanDName);
    });

    // Stage 2: Fallback matching only when NO exact match exists
    if (!d && cleanDName) {
      const candidates = districtsInState.filter(x => {
        const xNorm = normalizeName(x.name).toLowerCase();
        const xClean = cleanComparableName(x.name);
        return xNorm.includes(cleanDName) || cleanDName.includes(xNorm) ||
               (xClean && cleanDName && (xClean.includes(cleanDName) || cleanDName.includes(xClean)));
      });

      if (candidates.length === 1) {
        d = candidates[0];
      } else if (candidates.length > 1) {
        return {
          isValid: false,
          isAmbiguous: true,
          mismatchType: 'UNKNOWN_DISTRICT',
          error: `Ambiguous geography: Multiple districts match "${rawDistrictName}" in State "${resolvedState.name}"`,
          details: { field: 'district_name', supplied: rawDistrictName, suggestion: 'Provide district_code to disambiguate.' },
          canonical: null
        };
      }
    }

    if (d) {
      resolvedDistrict = d;
    } else {
      const otherMatches = index.districtsByName.get(normDName) || (cleanDName ? index.districtsByName.get(cleanDName) : null) || [];
      if (otherMatches.length > 0) {
        const actualState = index.statesById.get(otherMatches[0].state_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'STATE_DISTRICT_MISMATCH',
          error: `State/District mismatch: District "${rawDistrictName}" belongs to State "${actualState?.name || otherMatches[0].state_id}", not "${resolvedState.name}"`,
          details: { field: 'district_name', supplied: rawDistrictName, expected: actualState?.name, suggestion: `District "${rawDistrictName}" belongs to State "${actualState?.name}".` },
          canonical: null
        };
      }
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_DISTRICT',
        error: `Unknown geography: District "${rawDistrictName}" not found in State "${resolvedState.name}"`,
        details: { field: 'district_name', supplied: rawDistrictName, suggestion: `Verify district name exists in State "${resolvedState.name}".` },
        canonical: null
      };
    }
  }

  // 3. Resolve Parliamentary Constituency (PC)
  let resolvedPc = null;
  const pcsInState = index.pcsByState.get(resolvedState.id) || [];

  if (rawPcId) {
    const p = index.pcsById.get(rawPcId);
    if (!p) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_PC',
        error: `Unknown geography: PC ID ${rawPcId} not found in Master Geography`,
        details: { field: 'pc_id', supplied: rawPcId, suggestion: 'Verify PC ID in Master Geography.' },
        canonical: null
      };
    }
    if (p.state_id !== resolvedState.id) {
      const actualState = index.statesById.get(p.state_id);
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'DISTRICT_PC_MISMATCH',
        error: `Wrong State + PC: PC "${p.name}" (ID ${p.id}) belongs to State "${actualState?.name || p.state_id}", not "${resolvedState.name}"`,
        details: { field: 'pc_name', supplied: p.name, expected: actualState?.name, suggestion: `PC belongs to State "${actualState?.name}".` },
        canonical: null
      };
    }
    resolvedPc = p;
  } else if (rawPcCode) {
    const normCode = normalizeCode(rawPcCode);
    const p = pcsInState.find(x => normalizeCode(x.pc_code) === normCode);
    if (p) {
      resolvedPc = p;
    } else {
      const other = index.pcs.find(x => normalizeCode(x.pc_code) === normCode);
      if (other) {
        const actualState = index.statesById.get(other.state_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'DISTRICT_PC_MISMATCH',
          error: `Wrong State + PC: PC Code "${rawPcCode}" belongs to State "${actualState?.name || other.state_id}", not "${resolvedState.name}"`,
          details: { field: 'pc_code', supplied: rawPcCode, expected: actualState?.name, suggestion: `PC Code belongs to State "${actualState?.name}".` },
          canonical: null
        };
      }
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_PC',
        error: `Unknown geography: PC Code "${rawPcCode}" not found in State "${resolvedState.name}"`,
        details: { field: 'pc_code', supplied: rawPcCode, suggestion: `Verify PC Code in State "${resolvedState.name}".` },
        canonical: null
      };
    }
  } else if (rawPcNumber != null) {
    const p = pcsInState.find(x => x.pc_number === rawPcNumber);
    if (p) {
      resolvedPc = p;
    } else {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_PC',
        error: `Unknown geography: PC Number ${rawPcNumber} not found in State "${resolvedState.name}"`,
        details: { field: 'pc_number', supplied: rawPcNumber, suggestion: `Verify PC Number in State "${resolvedState.name}".` },
        canonical: null
      };
    }
  } else if (rawPcName) {
    const normPName = normalizeName(rawPcName).toLowerCase();
    const cleanPc = cleanComparableName(rawPcName);

    // Stage 1: Exact normalized or cleaned match
    let p = pcsInState.find(x => {
      const xNorm = normalizeName(x.name).toLowerCase();
      const xClean = cleanComparableName(x.name);
      return xNorm === normPName || (cleanPc && xClean === cleanPc);
    });

    // Stage 2: Fallback matching only when NO exact match exists
    if (!p && cleanPc) {
      const candidates = pcsInState.filter(x => {
        const xNorm = normalizeName(x.name).toLowerCase();
        const xClean = cleanComparableName(x.name);
        return xNorm.includes(cleanPc) || cleanPc.includes(xNorm) ||
               (xClean && cleanPc && (xClean.includes(cleanPc) || cleanPc.includes(xClean)));
      });

      if (candidates.length === 1) {
        p = candidates[0];
      } else if (candidates.length > 1) {
        return {
          isValid: false,
          isAmbiguous: true,
          mismatchType: 'UNKNOWN_PC',
          error: `Ambiguous geography: Multiple PCs match "${rawPcName}" in State "${resolvedState.name}"`,
          details: { field: 'pc_name', supplied: rawPcName, suggestion: 'Provide pc_code or pc_number to disambiguate.' },
          canonical: null
        };
      }
    }

    if (p) {
      resolvedPc = p;
    } else {
      const otherMatches = index.pcsByName.get(cleanPc) || (normPName ? index.pcsByName.get(normPName) : null) || [];
      if (otherMatches.length > 0) {
        const actualState = index.statesById.get(otherMatches[0].state_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'DISTRICT_PC_MISMATCH',
          error: `District/PC mismatch: PC "${rawPcName}" belongs to State "${actualState?.name || otherMatches[0].state_id}", not "${resolvedState.name}"`,
          details: { field: 'pc_name', supplied: rawPcName, expected: actualState?.name, suggestion: `PC "${rawPcName}" belongs to State "${actualState?.name}".` },
          canonical: null
        };
      }
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_PC',
        error: `Unknown geography: PC "${rawPcName}" not found in State "${resolvedState.name}"`,
        details: { field: 'pc_name', supplied: rawPcName, suggestion: `Verify PC name in State "${resolvedState.name}".` },
        canonical: null
      };
    }
  }

  // Cross check: District / PC mismatch
  if (resolvedDistrict && resolvedPc) {
    const associatedDistricts = index.districtsByPcId?.get(resolvedPc.id);
    if (associatedDistricts && associatedDistricts.size > 0 && !associatedDistricts.has(resolvedDistrict.id)) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'DISTRICT_PC_MISMATCH',
        error: `District/PC mismatch: PC "${resolvedPc.name}" is not associated with District "${resolvedDistrict.name}" in Master Geography`,
        details: {
          field: 'pc_name',
          supplied: resolvedPc.name,
          resolvedParent: resolvedDistrict.name,
          suggestion: `Select a PC associated with District "${resolvedDistrict.name}" or correct the district name.`
        },
        canonical: null
      };
    }
  }

  // 4. Resolve Assembly Constituency (AC)
  // RULE: Never match AC by name alone when ac_code / ac_number is available.
  let resolvedAc = null;

  if (rawAcId) {
    const a = index.acsById.get(rawAcId);
    if (!a) {
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_AC',
        error: `Unknown geography: AC ID ${rawAcId} not found in Master Geography`,
        details: { field: 'ac_id', supplied: rawAcId, suggestion: 'Verify AC ID against Master Geography.' },
        canonical: null
      };
    }
    resolvedAc = a;
  } else if (rawAcCode) {
    const a = index.acsByCode.get(normalizeCode(rawAcCode));
    if (!a) {
      if (isAcImport) {
        resolvedAc = null;
      } else {
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_AC',
          error: `Unknown geography: AC Code "${rawAcCode}" not found in Master Geography`,
          details: { field: 'ac_code', supplied: rawAcCode, suggestion: 'Verify the assembly constituency code.' },
          canonical: null
        };
      }
    } else {
      resolvedAc = a;
    }
  } else if (rawAcNumber != null) {
    const a = index.acsByNumberAndState.get(`${resolvedState.id}:${rawAcNumber}`);
    if (!a) {
      if (isAcImport) {
        resolvedAc = null;
      } else {
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_AC',
          error: `Unknown geography: AC Number ${rawAcNumber} not found in State "${resolvedState.name}"`,
          details: { field: 'ac_number', supplied: rawAcNumber, suggestion: `Verify AC Number in State "${resolvedState.name}".` },
          canonical: null
        };
      }
    } else {
      resolvedAc = a;
    }
  } else if (rawAcName) {
    const rawLower = normalizeName(rawAcName).toLowerCase();
    const cleanAc = cleanComparableName(rawAcName);
    
    let matches = index.acsByNameAndState.get(`${resolvedState.id}:${rawLower}`) || [];
    if (matches.length === 0 && cleanAc) {
      matches = index.acsByNameAndState.get(`${resolvedState.id}:${cleanAc}`) || [];
    }
    if (matches.length === 0 && cleanAc) {
      matches = index.acs.filter(x => {
        if (x.state_id !== resolvedState.id) return false;
        const xClean = cleanComparableName(x.name);
        return xClean === cleanAc || xClean.includes(cleanAc) || cleanAc.includes(xClean);
      });
    }

    if (matches.length === 1) {
      resolvedAc = matches[0];
    } else if (matches.length > 1) {
      return {
        isValid: false,
        isAmbiguous: true,
        mismatchType: 'UNKNOWN_AC',
        error: `Ambiguous geography: Multiple ACs match name "${rawAcName}" in State "${resolvedState.name}". Please provide ac_number or ac_code.`,
        details: { field: 'ac_name', supplied: rawAcName, suggestion: 'Provide ac_number or ac_code to disambiguate.' },
        canonical: null
      };
    } else {
      if (isAcImport) {
        resolvedAc = null;
      } else {
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_AC',
          error: `Unknown geography: AC "${rawAcName}" not found in State "${resolvedState.name}"`,
          details: { field: 'ac_name', supplied: rawAcName, suggestion: `Verify AC name in State "${resolvedState.name}".` },
          canonical: null
        };
      }
    }
  }

  // 5. Cross-Hierarchy Integrity Checks for AC
  if (resolvedAc) {
    if (resolvedAc.state_id !== resolvedState.id) {
      const actualState = index.statesById.get(resolvedAc.state_id);
      return {
        isValid: false,
        isAmbiguous: false,
        mismatchType: 'UNKNOWN_AC',
        error: `State/AC mismatch: AC "${resolvedAc.name}" belongs to State "${actualState?.name || resolvedAc.state_id}", not "${resolvedState.name}"`,
        details: { field: 'ac_name', supplied: resolvedAc.name, expected: actualState?.name, suggestion: `AC "${resolvedAc.name}" belongs to State "${actualState?.name}".` },
        canonical: null
      };
    }

    if (resolvedDistrict && resolvedAc.district_id) {
      if (resolvedAc.district_id !== resolvedDistrict.id) {
        const actualDist = index.districtsById.get(resolvedAc.district_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'DISTRICT_PC_MISMATCH',
          error: `District/AC mismatch: AC "${resolvedAc.name}" belongs to District "${actualDist?.name || resolvedAc.district_id}", not "${resolvedDistrict.name}"`,
          details: { field: 'ac_name', supplied: resolvedAc.name, expected: actualDist?.name, suggestion: `Update district_name to "${actualDist?.name}" to match AC "${resolvedAc.name}".` },
          canonical: null
        };
      }
    } else if (!resolvedDistrict && resolvedAc.district_id) {
      resolvedDistrict = index.districtsById.get(resolvedAc.district_id) || null;
    }

    if (resolvedPc && resolvedAc.pc_id) {
      if (resolvedAc.pc_id !== resolvedPc.id) {
        const actualPc = index.pcsById.get(resolvedAc.pc_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'PC_AC_MISMATCH',
          error: `PC/AC mismatch: AC "${resolvedAc.name}" belongs to PC "${actualPc?.name || resolvedAc.pc_id}", not "${resolvedPc.name}"`,
          details: {
            field: 'ac_name',
            supplied: resolvedAc.name,
            expected: actualPc?.name,
            suggestion: `Update pc_name to "${actualPc?.name || resolvedAc.pc_id}" to match AC "${resolvedAc.name}".`
          },
          canonical: null
        };
      }
    } else if (!resolvedPc && resolvedAc.pc_id) {
      resolvedPc = index.pcsById.get(resolvedAc.pc_id) || null;
    }
  }

  // 6. Ward Resolution & Hierarchy Check (State -> District -> PC -> AC -> Ward)
  let resolvedWard = null;
  if (rawWardId || rawWardCode || rawWardName) {
    if (isWardImport) {
      // Municipal Wards import pipeline:
      // 1. Parent AC is mandatory
      if (!resolvedAc) {
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_AC',
          error: 'Ward import requires a valid Assembly Constituency (AC). Please specify ac_name, ac_code, or ac_number.',
          details: {
            field: 'ac_name',
            supplied: rawAcName || rawAcCode || rawAcNumber || null,
            suggestion: 'Provide a valid parent Assembly Constituency (AC) for the municipal ward.'
          },
          canonical: null
        };
      }

      // 2. Validate Ward Code or ID
      if (rawWardId) {
        resolvedWard = (index.wards || []).find(w => w.id === rawWardId);
        if (!resolvedWard) {
          return {
            isValid: false,
            isAmbiguous: false,
            mismatchType: 'UNKNOWN_WARD_PARENT',
            error: `Unknown Ward: Ward ID ${rawWardId} not found in Master Geography`,
            details: { field: 'ward_id', supplied: rawWardId, suggestion: 'Verify the ward ID in Master Geography.' },
            canonical: null
          };
        }
      } else if (rawWardCode) {
        const existingWard = (index.wards || []).find(w => normalizeCode(w.ward_code) === normalizeCode(rawWardCode));
        if (existingWard) {
          if (existingWard.ac_id && existingWard.ac_id !== resolvedAc.id) {
            const actualAc = index.acsById.get(existingWard.ac_id);
            return {
              isValid: false,
              isAmbiguous: false,
              mismatchType: 'UNKNOWN_WARD_PARENT',
              error: `AC/Ward mismatch: Ward Code "${rawWardCode}" already belongs to AC "${actualAc?.name || existingWard.ac_id}", not "${resolvedAc.name}"`,
              details: {
                field: 'ward_code',
                supplied: rawWardCode,
                expected: actualAc?.name,
                suggestion: `Ward Code "${rawWardCode}" already belongs to AC "${actualAc?.name || existingWard.ac_id}". Assign a unique ward_code or match the parent AC.`
              },
              canonical: null
            };
          }
          resolvedWard = existingWard;
        } else {
          // Valid new ward insertion
          resolvedWard = {
            name: rawWardName || `Ward #${rawWardCode}`,
            ward_code: rawWardCode,
            ac_id: resolvedAc.id,
            district_id: resolvedDistrict?.id || resolvedAc.district_id,
            isNew: true
          };
        }
      } else if (rawWardName) {
        const normW = normalizeName(rawWardName).toLowerCase();
        const cleanW = cleanComparableName(rawWardName);
        const matchingWards = (index.wards || []).filter(w => {
          const wNorm = normalizeName(w.name || w.ward_name).toLowerCase();
          const wClean = cleanComparableName(w.name || w.ward_name);
          return wNorm === normW || (cleanW && wClean === cleanW);
        });

        const acWard = matchingWards.find(w => w.ac_id === resolvedAc.id);
        if (acWard) {
          resolvedWard = acWard;
        } else {
          // Valid new ward insertion
          resolvedWard = {
            name: rawWardName,
            ward_code: rawWardCode || null,
            ac_id: resolvedAc.id,
            district_id: resolvedDistrict?.id || resolvedAc.district_id,
            isNew: true
          };
        }
      }

      if (resolvedWard && resolvedWard.id && resolvedWard.ac_id && resolvedWard.ac_id !== resolvedAc.id) {
        const actualAc = index.acsById.get(resolvedWard.ac_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_WARD_PARENT',
          error: `AC/Ward mismatch: Ward "${resolvedWard.name}" belongs to AC "${actualAc?.name || resolvedWard.ac_id}", not "${resolvedAc.name}"`,
          details: {
            field: 'ward_name',
            supplied: resolvedWard.name,
            expected: actualAc?.name,
            suggestion: `Ward belongs to AC "${actualAc?.name || resolvedWard.ac_id}".`
          },
          canonical: null
        };
      }
    } else if (index.wards && index.wards.length > 0) {
      if (rawWardId) {
        resolvedWard = index.wards.find(w => w.id === rawWardId);
        if (!resolvedWard) {
          return {
            isValid: false,
            isAmbiguous: false,
            mismatchType: 'UNKNOWN_WARD_PARENT',
            error: `Unknown Ward: Ward ID ${rawWardId} not found in Master Geography`,
            details: { field: 'ward_id', supplied: rawWardId, suggestion: 'Verify ward ID.' },
            canonical: null
          };
        }
      } else if (rawWardCode) {
        resolvedWard = index.wards.find(w => normalizeCode(w.ward_code) === normalizeCode(rawWardCode));
        if (!resolvedWard && !isBoothImport && !isVoterImport) {
          return {
            isValid: false,
            isAmbiguous: false,
            mismatchType: 'UNKNOWN_WARD_PARENT',
            error: `Unknown Ward: Ward Code "${rawWardCode}" not found in Master Geography`,
            details: { field: 'ward_code', supplied: rawWardCode, suggestion: 'Verify ward code.' },
            canonical: null
          };
        } else if (!resolvedWard) {
          resolvedWard = { name: rawWardName || rawWardCode, ward_code: rawWardCode, ac_id: resolvedAc?.id || null };
        }
      } else if (rawWardName) {
        const normW = normalizeName(rawWardName).toLowerCase();
        const cleanW = cleanComparableName(rawWardName);
        const matchingWards = index.wards.filter(w => {
          const wNorm = normalizeName(w.name || w.ward_name).toLowerCase();
          const wClean = cleanComparableName(w.name || w.ward_name);
          return wNorm === normW || (cleanW && wClean === cleanW);
        });

        if (resolvedAc) {
          const acHasRegisteredWards = index.wards.some(w => w.ac_id === resolvedAc.id);
          const acWard = matchingWards.find(w => w.ac_id === resolvedAc.id);
          if (acWard) {
            resolvedWard = acWard;
          } else if (matchingWards.length > 0) {
            const actualAc = index.acsById.get(matchingWards[0].ac_id);
            return {
              isValid: false,
              isAmbiguous: false,
              mismatchType: 'UNKNOWN_WARD_PARENT',
              error: `AC/Ward mismatch: Ward "${rawWardName}" belongs to AC "${actualAc?.name || matchingWards[0].ac_id}", not "${resolvedAc.name}"`,
              details: { field: 'ward_name', supplied: rawWardName, expected: actualAc?.name, suggestion: `Ward belongs to AC "${actualAc?.name}".` },
              canonical: null
            };
          } else if (isBoothImport || isVoterImport || !acHasRegisteredWards) {
            // AC has no registered municipal wards or import explicitly permits descriptive ward strings
            resolvedWard = { name: rawWardName, ac_id: resolvedAc.id };
          } else {
            return {
              isValid: false,
              isAmbiguous: false,
              mismatchType: 'UNKNOWN_WARD_PARENT',
              error: `Unknown Ward: Ward "${rawWardName}" not found in AC "${resolvedAc.name}"`,
              details: { field: 'ward_name', supplied: rawWardName, suggestion: `Verify ward name in AC "${resolvedAc.name}".` },
              canonical: null
            };
          }
        } else if (matchingWards.length === 1) {
          resolvedWard = matchingWards[0];
        } else if (matchingWards.length > 1) {
          return {
            isValid: false,
            isAmbiguous: true,
            mismatchType: 'UNKNOWN_WARD_PARENT',
            error: `Ambiguous Ward: Multiple wards match "${rawWardName}". Please specify AC or Ward Code.`,
            details: { field: 'ward_name', supplied: rawWardName, suggestion: 'Disambiguate by providing AC or Ward Code.' },
            canonical: null
          };
        } else {
          if (isBoothImport || isVoterImport) {
            resolvedWard = { name: rawWardName, ac_id: null };
          } else {
            return {
              isValid: false,
              isAmbiguous: false,
              mismatchType: 'UNKNOWN_WARD_PARENT',
              error: `Unknown Ward: Ward "${rawWardName}" not found in Master Geography`,
              details: { field: 'ward_name', supplied: rawWardName, suggestion: 'Verify ward name.' },
              canonical: null
            };
          }
        }
      }

      if (resolvedWard && resolvedWard.id && resolvedAc && resolvedWard.ac_id && resolvedWard.ac_id !== resolvedAc.id) {
        const actualAc = index.acsById.get(resolvedWard.ac_id);
        return {
          isValid: false,
          isAmbiguous: false,
          mismatchType: 'UNKNOWN_WARD_PARENT',
          error: `AC/Ward mismatch: Ward "${resolvedWard.name}" belongs to AC "${actualAc?.name || resolvedWard.ac_id}", not "${resolvedAc.name}"`,
          details: { field: 'ward_name', supplied: resolvedWard.name, expected: actualAc?.name, suggestion: `Ward belongs to AC "${actualAc?.name}".` },
          canonical: null
        };
      }
    } else if (isBoothImport || isVoterImport) {
      resolvedWard = { name: rawWardName || rawWardCode || null, ward_code: rawWardCode || null, ac_id: resolvedAc?.id || null };
    }
  }

  // 7. Booth Resolution & Hierarchy Check (State -> District -> PC -> AC -> Ward -> Booth)
  let resolvedBooth = null;
  if (rawBoothId || rawBoothCode || rawBoothNumber || rawBoothName) {
    if (index.booths && index.booths.length > 0) {
      if (rawBoothId) {
        resolvedBooth = index.booths.find(b => b.id === rawBoothId);
        if (!resolvedBooth) {
          return { isValid: false, isAmbiguous: false, error: `Unknown Booth: Booth ID ${rawBoothId} not found in Master Geography`, canonical: null };
        }
      } else if (rawBoothCode) {
        resolvedBooth = index.booths.find(b => normalizeCode(b.booth_code) === normalizeCode(rawBoothCode));
        if (!resolvedBooth && !isBoothImport) {
          return { isValid: false, isAmbiguous: false, error: `Unknown Booth: Booth Code "${rawBoothCode}" not found in Master Geography`, canonical: null };
        }
      } else if (rawBoothNumber != null) {
        const matchingBooths = index.booths.filter(b => b.booth_number === rawBoothNumber);
        if (resolvedAc) {
          let acBooth = null;
          if (rawBoothName) {
            const normRawB = normalizeName(rawBoothName).toLowerCase();
            const cleanRawB = cleanComparableName(rawBoothName);
            if (resolvedWard && resolvedWard.id) {
              acBooth = matchingBooths.find(b => b.ac_id === resolvedAc.id && b.ward_id === resolvedWard.id && (normalizeName(b.name).toLowerCase() === normRawB || cleanComparableName(b.name) === cleanRawB));
            }
            if (!acBooth) {
              acBooth = matchingBooths.find(b => b.ac_id === resolvedAc.id && (normalizeName(b.name).toLowerCase() === normRawB || cleanComparableName(b.name) === cleanRawB));
            }
          }
          if (!acBooth && resolvedWard && resolvedWard.id) {
            acBooth = matchingBooths.find(b => b.ac_id === resolvedAc.id && b.ward_id === resolvedWard.id);
          }
          if (!acBooth) {
            acBooth = matchingBooths.find(b => b.ac_id === resolvedAc.id);
          }
          if (acBooth) resolvedBooth = acBooth;
        } else if (matchingBooths.length === 1) {
          resolvedBooth = matchingBooths[0];
        }
      } else if (rawBoothName) {
        const normB = normalizeName(rawBoothName).toLowerCase();
        const cleanB = cleanComparableName(rawBoothName);
        const matchingBooths = index.booths.filter(b => {
          const bNorm = normalizeName(b.name).toLowerCase();
          const bClean = cleanComparableName(b.name);
          return bNorm === normB || bClean === cleanB || bNorm.includes(cleanB) || cleanB.includes(bNorm);
        });
        if (resolvedAc) {
          const acBooth = matchingBooths.find(b => b.ac_id === resolvedAc.id);
          if (acBooth) resolvedBooth = acBooth;
        } else if (matchingBooths.length === 1) {
          resolvedBooth = matchingBooths[0];
        }
      }

      if (resolvedBooth && resolvedBooth.id) {
        if (resolvedAc && resolvedBooth.ac_id && resolvedBooth.ac_id !== resolvedAc.id) {
          const actualAc = index.acsById.get(resolvedBooth.ac_id);
          return {
            isValid: false,
            isAmbiguous: false,
            error: `AC/Booth mismatch: Booth "${resolvedBooth.name || resolvedBooth.booth_code}" belongs to AC "${actualAc?.name || resolvedBooth.ac_id}", not "${resolvedAc.name}"`,
            canonical: null
          };
        }
        if (resolvedWard && resolvedWard.id && resolvedBooth.ward_id && resolvedBooth.ward_id !== resolvedWard.id) {
          if (isVoterImport && rawWardName) {
            // Descriptive ward string in voter import: preserve descriptive ward string without synthetic ward_id
            resolvedWard = { name: rawWardName, ac_id: resolvedAc ? resolvedAc.id : null };
          } else {
            return {
              isValid: false,
              isAmbiguous: false,
              error: `Ward/Booth mismatch: Booth "${resolvedBooth.name || resolvedBooth.booth_code}" does not belong to Ward "${resolvedWard.name}"`,
              canonical: null
            };
          }
        }
        if (isVoterImport && resolvedBooth && resolvedBooth.ward_id == null && rawWardName) {
          // Rural / non-municipal booth: preserve descriptive ward string without synthetic ward_id
          resolvedWard = { name: rawWardName, ac_id: resolvedAc ? resolvedAc.id : null };
        }
      }
    }
  }

  return {
    isValid: true,
    isAmbiguous: false,
    mismatchType: null,
    details: null,
    isNew: Boolean(resolvedWard?.isNew || resolvedBooth?.isNew),
    error: null,
    canonical: {
      state_id: resolvedState ? resolvedState.id : null,
      state_name: resolvedState ? resolvedState.name : null,
      state_code: resolvedState ? resolvedState.state_code : null,
      district_id: resolvedDistrict ? resolvedDistrict.id : null,
      district_name: resolvedDistrict ? resolvedDistrict.name : null,
      district_code: resolvedDistrict ? resolvedDistrict.district_code : null,
      pc_id: resolvedPc ? resolvedPc.id : null,
      pc_name: resolvedPc ? resolvedPc.name : null,
      pc_code: resolvedPc ? resolvedPc.pc_code : null,
      pc_number: resolvedPc ? resolvedPc.pc_number : null,
      ac_id: resolvedAc ? resolvedAc.id : null,
      ac_name: resolvedAc ? resolvedAc.name : (isAcImport ? (rawAcName || null) : null),
      ac_code: resolvedAc ? resolvedAc.ac_code : (isAcImport ? (rawAcCode || null) : null),
      ac_number: resolvedAc ? resolvedAc.ac_number : (isAcImport ? (rawAcNumber || null) : null),
      ward_id: resolvedWard ? (resolvedWard.id || null) : null,
      ward_name: resolvedWard ? (resolvedWard.name || rawWardName || null) : (rawWardName || null),
      ward_code: resolvedWard ? (resolvedWard.ward_code || rawWardCode || null) : (rawWardCode || null),
      booth_id: resolvedBooth ? (resolvedBooth.id || null) : null,
      booth_name: resolvedBooth ? (resolvedBooth.name || rawBoothName || null) : (rawBoothName || null),
      booth_code: resolvedBooth ? (resolvedBooth.booth_code || rawBoothCode || null) : (rawBoothCode || null),
      booth_number: resolvedBooth ? (resolvedBooth.booth_number || rawBoothNumber || null) : (rawBoothNumber || null)
    }
  };
}

export default {
  normalizeCode,
  normalizeName,
  cleanComparableName,
  buildGeographyIndex,
  resolveAndValidateGeography
};
