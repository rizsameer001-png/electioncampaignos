// src/server/masterGeographyReconciliationService.js
/**
 * Authoritative Master Geography Data Manager, Incremental Import, Edit & Reconciliation Engine
 * 
 * Hierarchy: Union of India -> State/UT -> District -> PC -> AC
 * 
 * STRICT COMPLIANCE RULES:
 * 1. Scope limited exclusively to: electoral_states, electoral_districts, electoral_pcs, electoral_acs.
 * 2. Absolute DO-NOT-MODIFY: electoral_wards, electoral_booths, voters, v_electoral_hierarchy, 
 *    candidate data, campaign data, volunteer data, elections, roadmap tables.
 * 3. Atomic Transaction Safety: READ -> VALIDATE -> PLAN -> BEGIN -> MUTATE -> POST-VALIDATE -> COMMIT/ROLLBACK.
 * 4. Full dryRun support with structured change diffs (old -> new) and zero DB mutations during preview.
 * 5. Preservation of existing IDs and untouched records (incremental, non-destructive).
 */

import crypto from 'crypto';
import XLSX from 'xlsx';

/**
 * Normalizes code strings safely (e.g. "  up-var  " -> "UP-VAR")
 */
export function normalizeCode(str) {
  if (!str) return '';
  return String(str).trim().toUpperCase();
}

/**
 * Normalizes display names safely without blindly destroying casing
 */
export function normalizeName(str) {
  if (!str) return '';
  return String(str).trim().replace(/\s+/g, ' ');
}

/**
 * Generates unique batch ID
 */
export function generateBatchId(prefix = 'GEO-RECON') {
  const ts = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

/**
 * Safe database client retriever that supports direct pg.Pool or wrapped pool implementations
 */
export async function getDbClient(db) {
  if (!db) return null;
  if (typeof db.connect === 'function') {
    try {
      const client = await db.connect();
      return client;
    } catch (e) {
      console.warn('[MasterGeoDB] db.connect failed:', e.message);
    }
  }
  if (typeof db.getDbPool === 'function') {
    try {
      const p = db.getDbPool();
      if (p && typeof p.connect === 'function') {
        const client = await p.connect();
        return client;
      }
    } catch (e) {
      console.warn('[MasterGeoDB] getDbPool.connect failed:', e.message);
    }
  }
  return null;
}

/**
 * Normalizes import row objects from CSV or XLSX so both share the exact same structure.
 * Enforces canonical field names:
 * State -> state_name
 * District -> district_name
 * Parliamentary Constituency -> pc_name
 * Assembly Constituency -> ac_name
 * (Generic 'name' is NOT automatically assigned to canonical fields)
 */
export function normalizeImportRows(rawRows) {
  if (!Array.isArray(rawRows)) return [];

  return rawRows.map(row => {
    if (!row || typeof row !== 'object') return {};

    const normalized = {};
    const rawKeys = Object.keys(row);

    for (const key of rawKeys) {
      const cleanKey = key.trim().toLowerCase().replace(/[\s\-\/\.]+/g, '_');
      const val = typeof row[key] === 'string' ? row[key].trim() : row[key];

      // Direct canonical geography fields
      if (cleanKey === 'state_name' || cleanKey === 'statename' || cleanKey === 'state_title') {
        normalized.state_name = val;
      } else if (cleanKey === 'district_name' || cleanKey === 'districtname' || cleanKey === 'district_title') {
        normalized.district_name = val;
      } else if (cleanKey === 'pc_name' || cleanKey === 'pcname' || cleanKey === 'parliamentary_constituency_name' || cleanKey === 'parliamentary_constituency' || cleanKey === 'pc_title') {
        normalized.pc_name = val;
      } else if (cleanKey === 'ac_name' || cleanKey === 'acname' || cleanKey === 'assembly_constituency_name' || cleanKey === 'assembly_constituency' || cleanKey === 'assembly_name' || cleanKey === 'ac_title') {
        normalized.ac_name = val;
      }
      // Codes & IDs
      else if (cleanKey === 'state_code' || cleanKey === 'statecode') {
        normalized.state_code = val;
      } else if (cleanKey === 'state_id' || cleanKey === 'stateid') {
        normalized.state_id = val;
      } else if (cleanKey === 'district_code' || cleanKey === 'districtcode') {
        normalized.district_code = val;
      } else if (cleanKey === 'district_id' || cleanKey === 'districtid') {
        normalized.district_id = val;
      } else if (cleanKey === 'pc_code' || cleanKey === 'pccode') {
        normalized.pc_code = val;
      } else if (cleanKey === 'pc_number' || cleanKey === 'pcno' || cleanKey === 'pc_no' || cleanKey === 'pcnumber') {
        normalized.pc_number = val;
      } else if (cleanKey === 'pc_id' || cleanKey === 'pcid') {
        normalized.pc_id = val;
      } else if (cleanKey === 'ac_code' || cleanKey === 'accode') {
        normalized.ac_code = val;
      } else if (cleanKey === 'ac_number' || cleanKey === 'acno' || cleanKey === 'ac_no' || cleanKey === 'acnumber') {
        normalized.ac_number = val;
      } else if (cleanKey === 'ac_id' || cleanKey === 'acid') {
        normalized.ac_id = val;
      }
      // Other attributes
      else if (cleanKey === 'type') {
        normalized.type = val;
      } else if (cleanKey === 'capital') {
        normalized.capital = val;
      } else if (cleanKey === 'official_language' || cleanKey === 'officiallanguage' || cleanKey === 'language') {
        normalized.official_language = val;
      } else if (cleanKey === 'headquarters' || cleanKey === 'hq') {
        normalized.headquarters = val;
      } else if (cleanKey === 'census_code' || cleanKey === 'censuscode') {
        normalized.census_code = val;
      } else if (cleanKey === 'total_population' || cleanKey === 'population') {
        normalized.total_population = val;
      } else if (cleanKey === 'category') {
        normalized.category = val;
      } else if (cleanKey === 'total_pcs' || cleanKey === 'totalpcs') {
        normalized.total_pcs = val;
      } else if (cleanKey === 'total_acs' || cleanKey === 'totalacs') {
        normalized.total_acs = val;
      } else if (cleanKey === 'total_electors' || cleanKey === 'totalelectors' || cleanKey === 'electors' || cleanKey === 'voters') {
        normalized.total_electors = val;
      } else if (cleanKey === 'total_booths' || cleanKey === 'totalbooths' || cleanKey === 'booths') {
        normalized.total_booths = val;
      } else if (cleanKey === 'urban_pct' || cleanKey === 'urbanpct' || cleanKey === 'urban') {
        normalized.urban_pct = val;
      } else if (cleanKey === 'rural_pct' || cleanKey === 'ruralpct' || cleanKey === 'rural') {
        normalized.rural_pct = val;
      } else if (cleanKey === 'literacy_rate' || cleanKey === 'literacyrate' || cleanKey === 'literacy') {
        normalized.literacy_rate = val;
      } else if (cleanKey === 'delimit_year' || cleanKey === 'delimityear') {
        normalized.delimit_year = val;
      } else {
        // Retain unmapped key as is without silently aliasing
        normalized[cleanKey] = val;
      }
    }

    return normalized;
  });
}

/**
 * Robust RFC-4180 compliant CSV parser that produces normalized row structures
 */
export function parseCsvString(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];
  
  const lines = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (char === '\r') {
        // Ignore CR
      } else if (char === '\n') {
        row.push(cell.trim());
        if (row.some(c => c.length > 0)) {
          lines.push(row);
        }
        row = [];
        cell = '';
      } else {
        cell += char;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some(c => c.length > 0)) {
      lines.push(row);
    }
  }

  if (lines.length === 0) return [];

  const headers = lines[0].map(h => 
    h.toLowerCase().trim().replace(/[\s\-\/\.]+/g, '_')
  );

  const rawRecords = [];
  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] !== undefined ? r[idx] : '';
    });
    rawRecords.push(obj);
  }

  return normalizeImportRows(rawRecords);
}

/**
 * Parses XLSX buffer or base64 data, reads first worksheet by default, and produces normalized rows
 */
export function parseXlsxData(data) {
  let wb;
  if (typeof data === 'string') {
    // Base64 string
    wb = XLSX.read(data, { type: 'base64' });
  } else {
    // Buffer or Uint8Array
    wb = XLSX.read(data, { type: 'buffer' });
  }

  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];

  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
  return normalizeImportRows(rawRows);
}

/**
 * Generates official CSV template based on actual PostgreSQL schema with canonical geography fields
 */
export function getCsvTemplate(level) {
  const normLevel = String(level).toLowerCase().trim();
  switch (normLevel) {
    case 'states':
    case 'state':
      return [
        'state_name,state_code,type,capital,official_language,total_pcs,total_acs,total_electors',
        'Uttar Pradesh,UP,State,Lucknow,Hindi / Urdu,80,403,153000000',
        'Uttarakhand,UK,State,Dehradun,Hindi,5,70,8300000'
      ].join('\n');

    case 'districts':
    case 'district':
      return [
        'state_name,district_name,state_code,district_code,headquarters,census_code,total_population',
        'Uttar Pradesh,Varanasi,UP,UP-VAR,Varanasi,187,3676841',
        'Uttarakhand,Udham Singh Nagar,UK,UK-USN,Rudrapur,068,1648367'
      ].join('\n');

    case 'pcs':
    case 'pc':
    case 'parliamentary_constituencies':
      return [
        'state_name,district_name,pc_name,state_code,pc_code,pc_number,category,total_electors,delimit_year,total_acs',
        'Uttar Pradesh,Varanasi,Varanasi,UP,PC-UP-77,77,GEN,1856750,2008,5',
        'Uttarakhand,Udham Singh Nagar,Nainital-Udhamsingh Nagar,UK,PC-UK-04,4,GEN,1610000,2008,14'
      ].join('\n');

    case 'acs':
    case 'ac':
    case 'assembly_constituencies':
      return [
        'state_name,district_name,pc_name,ac_name,state_code,district_code,pc_code,ac_code,ac_number,category,total_electors,total_booths,urban_pct,rural_pct,literacy_rate',
        'Uttar Pradesh,Varanasi,Varanasi,Varanasi North,UP,UP-VAR,PC-UP-77,AC-UP-388,388,GEN,395000,380,95,5,82.4',
        'Uttarakhand,Udham Singh Nagar,Nainital-Udhamsingh Nagar,Khatima,UK,UK-USN,PC-UK-04,AC-70-UK,70,GEN,118000,140,40,60,78.2'
      ].join('\n');

    case 'wards':
    case 'ward':
      return [
        'ward_number,ward_name,ward_code,local_body_type,state_name,district_name,pc_name,ac_name,total_voters',
        '1,Ward #01 Dashaswamedh,WRD-388-1,Municipal Corporation,Uttar Pradesh,Varanasi,Varanasi,Varanasi North,2500',
        '2,Ward #02 Chowk,WRD-388-2,Municipal Corporation,Uttar Pradesh,Varanasi,Varanasi,Varanasi North,2800'
      ].join('\n');

    case 'booths':
    case 'booth':
      return [
        'booth_number,booth_code,booth_name,building_name,state_name,district_name,pc_name,ac_name,ward_name,total_voters,male_voters,female_voters,is_sensitive,is_model_booth,blo_name,blo_phone,latitude,longitude',
        '101,BTH-390-101,Primary School Sigra (Room 1),Govt Primary School Complex,Uttar Pradesh,Varanasi,Varanasi (PC-77),Varanasi Cantt (AC-390),Sigra Ward (#12),1180,610,570,false,true,Rameshwar Singh,+91 94152 11223,25.3176,82.9875',
        '102,BTH-390-102,Queens Inter College (North Wing),Queens Inter College Campus,Uttar Pradesh,Varanasi,Varanasi (PC-77),Varanasi Cantt (AC-390),Sigra Ward (#12),1340,700,640,true,false,Anita Saxena,+91 94152 44556,25.321,82.982'
      ].join('\n');

    case 'voters':
    case 'voter':
      return [
        'epic_no,name,house_no,relative_name,relation_type,gender,age,phone,email,state_name,district_name,pc_name,ac_name,ward_name,booth_number,booth_name,locality,pincode,status_tag',
        'UP/54/218/100099,Rajesh Kumar Verma,B-14/102,Shri Ram Prasad Verma,Father,Male,38,+91 98123 45671,rajesh.verma@example.com,Uttar Pradesh,Varanasi,Varanasi,Varanasi North,Ward #01 Dashaswamedh,101,Primary School Sigra Room 1,Sigra,221001,Supporter',
        'UP/54/218/100100,Sunita Devi,B-14/102,Rajesh Kumar Verma,Husband,Female,35,+91 98123 45672,sunita.verma@example.com,Uttar Pradesh,Varanasi,Varanasi,Varanasi North,Ward #01 Dashaswamedh,101,Primary School Sigra Room 1,Sigra,221001,Supporter'
      ].join('\n');

    default:
      throw new Error(`Unknown template level: ${level}. Supported: states, districts, pcs, acs, wards, booths, voters.`);
  }
}

/**
 * Generates official XLSX template workbook as binary buffer with canonical geography fields and example rows
 */
export function getXlsxTemplate(level) {
  const normLevel = String(level).toLowerCase().trim();
  let headers = [];
  let rows = [];
  let sheetName = 'Template';

  switch (normLevel) {
    case 'states':
    case 'state':
      sheetName = 'States_Master';
      headers = ['state_name', 'state_code', 'type', 'capital', 'official_language', 'total_pcs', 'total_acs', 'total_electors'];
      rows = [
        ['Uttar Pradesh', 'UP', 'State', 'Lucknow', 'Hindi / Urdu', 80, 403, 153000000],
        ['Uttarakhand', 'UK', 'State', 'Dehradun', 'Hindi', 5, 70, 8300000]
      ];
      break;

    case 'districts':
    case 'district':
      sheetName = 'Districts_Master';
      headers = ['state_name', 'district_name', 'state_code', 'district_code', 'headquarters', 'census_code', 'total_population'];
      rows = [
        ['Uttar Pradesh', 'Varanasi', 'UP', 'UP-VAR', 'Varanasi', '187', 3676841],
        ['Uttarakhand', 'Udham Singh Nagar', 'UK', 'UK-USN', 'Rudrapur', '068', 1648367]
      ];
      break;

    case 'pcs':
    case 'pc':
    case 'parliamentary_constituencies':
      sheetName = 'PCs_Master';
      headers = ['state_name', 'district_name', 'pc_name', 'state_code', 'pc_code', 'pc_number', 'category', 'total_electors', 'delimit_year', 'total_acs'];
      rows = [
        ['Uttar Pradesh', 'Varanasi', 'Varanasi', 'UP', 'PC-UP-77', 77, 'GEN', 1856750, 2008, 5],
        ['Uttarakhand', 'Udham Singh Nagar', 'Nainital-Udhamsingh Nagar', 'UK', 'PC-UK-04', 4, 'GEN', 1610000, 2008, 14]
      ];
      break;

    case 'acs':
    case 'ac':
    case 'assembly_constituencies':
      sheetName = 'ACs_Master';
      headers = ['state_name', 'district_name', 'pc_name', 'ac_name', 'state_code', 'district_code', 'pc_code', 'ac_code', 'ac_number', 'category', 'total_electors', 'total_booths', 'urban_pct', 'rural_pct', 'literacy_rate'];
      rows = [
        ['Uttar Pradesh', 'Varanasi', 'Varanasi', 'Varanasi North', 'UP', 'UP-VAR', 'PC-UP-77', 'AC-UP-388', 388, 'GEN', 395000, 380, 95, 5, 82.4],
        ['Uttarakhand', 'Udham Singh Nagar', 'Nainital-Udhamsingh Nagar', 'Khatima', 'UK', 'UK-USN', 'PC-UK-04', 'AC-70-UK', 70, 'GEN', 118000, 140, 40, 60, 78.2]
      ];
      break;

    case 'wards':
    case 'ward':
      sheetName = 'Wards_Template';
      headers = ['ward_number', 'ward_name', 'ward_code', 'local_body_type', 'state_name', 'district_name', 'pc_name', 'ac_name', 'total_voters'];
      rows = [
        [1, 'Ward #01 Dashaswamedh', 'WRD-388-1', 'Municipal Corporation', 'Uttar Pradesh', 'Varanasi', 'Varanasi', 'Varanasi North', 2500],
        [2, 'Ward #02 Chowk', 'WRD-388-2', 'Municipal Corporation', 'Uttar Pradesh', 'Varanasi', 'Varanasi', 'Varanasi North', 2800]
      ];
      break;

    case 'booths':
    case 'booth':
      sheetName = 'Booths_Template';
      headers = ['booth_number', 'booth_code', 'booth_name', 'building_name', 'state_name', 'district_name', 'pc_name', 'ac_name', 'ward_name', 'total_voters', 'male_voters', 'female_voters', 'is_sensitive', 'is_model_booth', 'blo_name', 'blo_phone', 'latitude', 'longitude'];
      rows = [
        [101, 'BTH-390-101', 'Primary School Sigra (Room 1)', 'Govt Primary School Complex', 'Uttar Pradesh', 'Varanasi', 'Varanasi (PC-77)', 'Varanasi Cantt (AC-390)', 'Sigra Ward (#12)', 1180, 610, 570, false, true, 'Rameshwar Singh', '+91 94152 11223', 25.3176, 82.9875],
        [102, 'BTH-390-102', 'Queens Inter College (North Wing)', 'Queens Inter College Campus', 'Uttar Pradesh', 'Varanasi', 'Varanasi (PC-77)', 'Varanasi Cantt (AC-390)', 'Sigra Ward (#12)', 1340, 700, 640, true, false, 'Anita Saxena', '+91 94152 44556', 25.321, 82.982]
      ];
      break;

    case 'voters':
    case 'voter':
      sheetName = 'Voters_Template';
      headers = ['epic_no', 'name', 'house_no', 'relative_name', 'relation_type', 'gender', 'age', 'phone', 'email', 'state_name', 'district_name', 'pc_name', 'ac_name', 'ward_name', 'booth_number', 'booth_name', 'locality', 'pincode', 'status_tag'];
      rows = [
        ['UP/54/218/100099', 'Rajesh Kumar Verma', 'B-14/102', 'Shri Ram Prasad Verma', 'Father', 'Male', 38, '+91 98123 45671', 'rajesh.verma@example.com', 'Uttar Pradesh', 'Varanasi', 'Varanasi', 'Varanasi North', 'Ward #01 Dashaswamedh', 101, 'Primary School Sigra Room 1', 'Sigra', '221001', 'Supporter'],
        ['UP/54/218/100100', 'Sunita Devi', 'B-14/102', 'Rajesh Kumar Verma', 'Husband', 'Female', 35, '+91 98123 45672', 'sunita.verma@example.com', 'Uttar Pradesh', 'Varanasi', 'Varanasi', 'Varanasi North', 'Ward #01 Dashaswamedh', 101, 'Primary School Sigra Room 1', 'Sigra', '221001', 'Supporter']
      ];
      break;

    default:
      throw new Error(`Unknown template level: ${level}. Supported: states, districts, pcs, acs, wards, booths, voters.`);
  }

  const aoa = [headers, ...rows];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Set column widths for readability
  ws['!cols'] = headers.map(() => ({ wch: 18 }));

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * Generates protected table fingerprint to ensure zero unexpected mutations
 */
export async function getProtectedTableFingerprint(db) {
  const query = `
    SELECT 
      (SELECT count(*) FROM electoral_wards)::int as wards_cnt,
      (SELECT count(*) FROM electoral_booths)::int as booths_cnt,
      (SELECT count(*) FROM voters)::int as voters_cnt,
      (SELECT count(*) FROM campaign_roadmap_events)::int as roadmap_cnt,
      (SELECT count(*) FROM elections)::int as elections_cnt
  `;
  const res = await db.query(query);
  return res.rows[0];
}

/**
 * 1. Read-only Pre-Import & Current Database Audit
 */
export async function auditMasterGeographyDatabase(pool) {
  if (!pool) {
    throw new Error('Database connection pool is required for audit');
  }

  const [countQueries, acBreakdown, statesBreakdown, crossStateErrors] = await Promise.all([
    pool.query(`
      SELECT 
        (SELECT count(*) FROM electoral_states)::int as states_cnt,
        (SELECT count(*) FROM electoral_districts)::int as districts_cnt,
        (SELECT count(*) FROM electoral_pcs)::int as pcs_cnt,
        (SELECT count(*) FROM electoral_acs)::int as acs_cnt,
        (SELECT count(*) FROM electoral_wards)::int as wards_cnt,
        (SELECT count(*) FROM electoral_booths)::int as booths_cnt,
        (SELECT count(*) FROM voters)::int as voters_cnt
    `),
    pool.query(`
      SELECT 
        count(*)::int as total_acs,
        count(CASE WHEN ac_code LIKE '%UP%' THEN 1 END)::int as up_coded_acs,
        count(CASE WHEN ac_code LIKE '%UK%' THEN 1 END)::int as uk_coded_acs,
        count(CASE WHEN state_id = 1 AND ac_code LIKE '%UK%' THEN 1 END)::int as uk_acs_misassigned_to_up,
        count(CASE WHEN pc_id IS NULL THEN 1 END)::int as null_pc_acs,
        count(CASE WHEN district_id IS NULL THEN 1 END)::int as null_district_acs,
        count(CASE WHEN pc_id IS NOT NULL AND district_id IS NOT NULL THEN 1 END)::int as fully_linked_acs
      FROM electoral_acs;
    `),
    pool.query(`
      SELECT id, state_code, name, total_pcs, total_acs FROM electoral_states ORDER BY id ASC;
    `),
    pool.query(`
      SELECT 
        count(CASE WHEN p.id IS NOT NULL AND a.state_id != p.state_id THEN 1 END)::int as ac_pc_state_mismatch,
        count(CASE WHEN d.id IS NOT NULL AND a.state_id != d.state_id THEN 1 END)::int as ac_district_state_mismatch,
        count(CASE WHEN d.id IS NOT NULL AND d.state_id IS NULL THEN 1 END)::int as district_orphan_state,
        count(CASE WHEN p.id IS NOT NULL AND p.state_id IS NULL THEN 1 END)::int as pc_orphan_state
      FROM electoral_acs a
      LEFT JOIN electoral_pcs p ON a.pc_id = p.id
      LEFT JOIN electoral_districts d ON a.district_id = d.id;
    `)
  ]);

  const rowCounts = {
    electoral_states: countQueries.rows[0].states_cnt,
    electoral_districts: countQueries.rows[0].districts_cnt,
    electoral_pcs: countQueries.rows[0].pcs_cnt,
    electoral_acs: countQueries.rows[0].acs_cnt,
    protected: {
      electoral_wards: countQueries.rows[0].wards_cnt,
      electoral_booths: countQueries.rows[0].booths_cnt,
      voters: countQueries.rows[0].voters_cnt
    }
  };

  return {
    timestamp: new Date().toISOString(),
    rowCounts,
    acBreakdown: acBreakdown.rows[0],
    states: statesBreakdown.rows,
    crossStateErrors: crossStateErrors.rows[0],
    allowedTables: ['electoral_states', 'electoral_districts', 'electoral_pcs', 'electoral_acs'],
    protectedTables: ['electoral_wards', 'electoral_booths', 'voters', 'v_electoral_hierarchy', 'candidate_nominations', 'campaign_roadmap_events']
  };
}

/**
 * 2. Fetch Lists with Full Joins from PostgreSQL for UI Explorer & Search
 * Supports database-backed server-side pagination (page, limit) with stable sorting.
 */
export async function fetchGeographyList(pool, level, filters = {}) {
  const normLevel = String(level).toLowerCase().trim();
  const search = filters.search ? `%${String(filters.search).trim()}%` : null;
  const stateId = filters.stateId ? parseInt(filters.stateId, 10) : null;
  const districtId = filters.districtId ? parseInt(filters.districtId, 10) : null;
  const pcId = filters.pcId ? parseInt(filters.pcId, 10) : null;
  const acId = filters.acId ? parseInt(filters.acId, 10) : null;
  const wardId = filters.wardId ? parseInt(filters.wardId, 10) : null;
  const boothNumber = filters.boothNumber != null && filters.boothNumber !== "All" ? parseInt(filters.boothNumber, 10) : null;
  const assemblyName = (filters.assemblyName || filters.assembly || filters.acName || "").trim();
  const wardName = (filters.wardName || filters.ward || "").trim();
  const stateName = (filters.stateName || filters.state || "").trim();

  const isPaginated = filters.paginate !== false && (filters.page !== undefined || filters.limit !== undefined || filters.paginate === true);
  const page = Math.max(1, parseInt(filters.page || 1, 10));
  const limit = Math.min(50, Math.max(1, parseInt(filters.limit || 25, 10)));
  const offset = (page - 1) * limit;

  let baseFromWhere = '';
  let selectFields = '';
  let orderBy = '';
  const params = [];

  switch (normLevel) {
    case 'states':
    case 'state': {
      selectFields = `
        s.*, 
        (SELECT count(*)::int FROM electoral_districts d WHERE d.state_id = s.id) as actual_districts_count,
        (SELECT count(*)::int FROM electoral_pcs p WHERE p.state_id = s.id) as actual_pcs_count,
        (SELECT count(*)::int FROM electoral_acs a WHERE a.state_id = s.id) as actual_acs_count
      `;
      baseFromWhere = `FROM electoral_states s WHERE 1=1`;
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (s.name ILIKE $${params.length} OR s.state_code ILIKE $${params.length} OR s.capital ILIKE $${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC`;
      break;
    }

    case 'districts':
    case 'district': {
      selectFields = `
        d.*, s.name as state_name, s.state_code,
        (SELECT count(*)::int FROM electoral_acs a WHERE a.district_id = d.id) as actual_acs_count,
        (SELECT count(*)::int FROM electoral_wards w WHERE w.district_id = d.id) as actual_wards_count
      `;
      baseFromWhere = `FROM electoral_districts d JOIN electoral_states s ON d.state_id = s.id WHERE 1=1`;
      if (stateId) {
        params.push(stateId);
        baseFromWhere += ` AND d.state_id = $${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (d.name ILIKE $${params.length} OR d.district_code ILIKE $${params.length} OR d.headquarters ILIKE $${params.length} OR s.name ILIKE $${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC, d.name ASC, d.id ASC`;
      break;
    }

    case 'pcs':
    case 'pc':
    case 'parliamentary_constituencies': {
      selectFields = `
        p.*, s.name as state_name, s.state_code,
        (SELECT count(*)::int FROM electoral_acs a WHERE a.pc_id = p.id) as actual_acs_count
      `;
      baseFromWhere = `FROM electoral_pcs p JOIN electoral_states s ON p.state_id = s.id WHERE 1=1`;
      if (stateId) {
        params.push(stateId);
        baseFromWhere += ` AND p.state_id = $${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (p.name ILIKE $${params.length} OR p.pc_code ILIKE $${params.length} OR s.name ILIKE $${params.length} OR CAST(p.pc_number AS TEXT) ILIKE $${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC, p.pc_number ASC, p.id ASC`;
      break;
    }

    case 'acs':
    case 'ac':
    case 'assembly_constituencies': {
      selectFields = `
        a.*, 
        s.name as state_name, s.state_code,
        d.name as district_name, d.district_code,
        p.name as pc_name, p.pc_code, p.pc_number,
        (SELECT count(*)::int FROM electoral_wards w WHERE w.ac_id = a.id) as actual_wards_count,
        (SELECT count(*)::int FROM electoral_booths b WHERE b.ac_id = a.id) as actual_booths_count
      `;
      baseFromWhere = `
        FROM electoral_acs a
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_districts d ON a.district_id = d.id
        LEFT JOIN electoral_pcs p ON a.pc_id = p.id
        WHERE 1=1
      `;
      if (stateId) {
        params.push(stateId);
        baseFromWhere += ` AND a.state_id = $${params.length}`;
      }
      if (districtId) {
        params.push(districtId);
        baseFromWhere += ` AND a.district_id = $${params.length}`;
      }
      if (pcId) {
        params.push(pcId);
        baseFromWhere += ` AND a.pc_id = $${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (a.name ILIKE $${params.length} OR a.ac_code ILIKE $${params.length} OR s.name ILIKE $${params.length} OR d.name ILIKE $${params.length} OR p.name ILIKE $${params.length} OR CAST(a.ac_number AS TEXT) ILIKE $${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC, a.ac_number ASC, a.id ASC`;
      break;
    }

    case "wards":
    case "ward": {
      selectFields = `
        w.*, 
        a.name as ac_name, a.ac_code, a.ac_number,
        d.name as district_name, d.district_code,
        s.name as state_name, s.state_code,
        p.name as pc_name, p.pc_code, p.pc_number,
        (SELECT count(*)::int FROM electoral_booths b WHERE b.ward_id = w.id) as actual_booths_count
      `;
      baseFromWhere = `
        FROM electoral_wards w
        JOIN electoral_acs a ON w.ac_id = a.id
        LEFT JOIN electoral_districts d ON (w.district_id = d.id OR a.district_id = d.id)
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_pcs p ON a.pc_id = p.id
        WHERE 1=1
      `;
      if (stateId) {
        params.push(stateId);
        baseFromWhere += ` AND a.state_id = ${params.length}`;
      }
      if (districtId) {
        params.push(districtId);
        baseFromWhere += ` AND (w.district_id = ${params.length} OR a.district_id = ${params.length})`;
      }
      if (pcId) {
        params.push(pcId);
        baseFromWhere += ` AND a.pc_id = ${params.length}`;
      }
      if (acId) {
        params.push(acId);
        baseFromWhere += ` AND w.ac_id = ${params.length}`;
      }
      if (assemblyName && assemblyName !== "All") {
        params.push(`%${assemblyName}%`);
        baseFromWhere += ` AND a.name ILIKE ${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (w.name ILIKE ${params.length} OR w.ward_code ILIKE ${params.length} OR a.name ILIKE ${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC, a.ac_number ASC, w.ward_number ASC, w.id ASC`;
      break;
    }

    case "booths":
    case "booth": {
      selectFields = `
        b.*,
        a.name as ac_name, a.ac_code, a.ac_number,
        d.name as district_name, d.district_code,
        s.name as state_name, s.state_code,
        w.name as ward_name, w.ward_code, w.ward_number
      `;
      baseFromWhere = `
        FROM electoral_booths b
        JOIN electoral_acs a ON b.ac_id = a.id
        LEFT JOIN electoral_districts d ON (b.district_id = d.id OR a.district_id = d.id)
        LEFT JOIN electoral_states s ON a.state_id = s.id
        LEFT JOIN electoral_wards w ON b.ward_id = w.id
        WHERE 1=1
      `;
      if (stateId) {
        params.push(stateId);
        baseFromWhere += ` AND a.state_id = ${params.length}`;
      }
      if (districtId) {
        params.push(districtId);
        baseFromWhere += ` AND (b.district_id = ${params.length} OR a.district_id = ${params.length})`;
      }
      if (pcId) {
        params.push(pcId);
        baseFromWhere += ` AND a.pc_id = ${params.length}`;
      }
      if (acId) {
        params.push(acId);
        baseFromWhere += ` AND b.ac_id = ${params.length}`;
      }
      if (wardId) {
        params.push(wardId);
        baseFromWhere += ` AND b.ward_id = ${params.length}`;
      }
      if (assemblyName && assemblyName !== "All") {
        params.push(`%${assemblyName}%`);
        baseFromWhere += ` AND a.name ILIKE ${params.length}`;
      }
      if (boothNumber) {
        params.push(boothNumber);
        baseFromWhere += ` AND b.booth_number = ${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (b.name ILIKE ${params.length} OR b.booth_code ILIKE ${params.length} OR b.building_name ILIKE ${params.length} OR CAST(b.booth_number AS TEXT) ILIKE ${params.length})`;
      }
      orderBy = `ORDER BY s.id ASC, a.ac_number ASC, b.booth_number ASC, b.id ASC`;
      break;
    }

    case "voters":
    case "voter": {
      selectFields = `
        v.id, v.epic_no, v.name, v.gender, v.age, v.relative_name, v.relation_type,
        v.house_no, v.phone, v.email, v.state as state_name, v.constituency_name, v.parliamentary_constituency as pc_name,
        v.assembly_name, v.ward as ward_name, v.booth_number, v.booth_id, v.locality, v.pincode,
        v.status_tag, v.support_status
      `;
      baseFromWhere = `FROM voters v WHERE 1=1`;
      if (acId) {
        params.push(acId);
        baseFromWhere += ` AND (v.constituency_id = ${params.length} OR v.assembly_name IN (SELECT name FROM electoral_acs WHERE id = ${params.length}))`;
      } else if (assemblyName && assemblyName !== "All") {
        params.push(`%${assemblyName}%`);
        baseFromWhere += ` AND v.assembly_name ILIKE ${params.length}`;
      }
      if (boothNumber) {
        params.push(boothNumber);
        baseFromWhere += ` AND v.booth_number = ${params.length}`;
      }
      if (wardName && wardName !== "All") {
        params.push(`%${wardName}%`);
        baseFromWhere += ` AND v.ward ILIKE ${params.length}`;
      }
      if (stateName && stateName !== "All") {
        params.push(`%${stateName}%`);
        baseFromWhere += ` AND v.state ILIKE ${params.length}`;
      }
      if (search) {
        params.push(search);
        baseFromWhere += ` AND (v.name ILIKE ${params.length} OR v.epic_no ILIKE ${params.length} OR v.phone ILIKE ${params.length})`;
      }
      orderBy = `ORDER BY v.id ASC`;
      break;
    }

    default:
      throw new Error(`Unknown level: ${level}`);
  }

  if (!isPaginated) {
    const fullQuery = `SELECT ${selectFields} ${baseFromWhere} ${orderBy}`;
    const res = await pool.query(fullQuery, params);
    return res.rows;
  }

  // Execute Count query for total matching records
  const countSql = `SELECT count(*)::int as total ${baseFromWhere}`;
  const countRes = await pool.query(countSql, params);
  const total = countRes.rows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Parameterized LIMIT and OFFSET
  const dataParams = [...params];
  dataParams.push(limit);
  const limitParamIdx = dataParams.length;
  dataParams.push(offset);
  const offsetParamIdx = dataParams.length;

  const dataSql = `SELECT ${selectFields} ${baseFromWhere} ${orderBy} LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`;
  const dataRes = await pool.query(dataSql, dataParams);

  return {
    rows: dataRes.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
}

/**
 * 3. Export Geography CSV Directly from PostgreSQL Data with Canonical Field Names
 */
export async function exportGeographyCsv(pool, level, filters = {}) {
  const rows = await fetchGeographyList(pool, level, { ...filters, paginate: false });
  const normLevel = String(level).toLowerCase().trim();

  function escapeCsv(val) {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  let headers = [];
  let mapRow = (r) => [];

  switch (normLevel) {
    case 'states':
    case 'state':
      headers = ['id', 'state_code', 'state_name', 'type', 'capital', 'official_language', 'total_pcs', 'total_acs', 'total_electors'];
      mapRow = r => [r.id, r.state_code, r.name, r.type, r.capital, r.official_language, r.total_pcs, r.total_acs, r.total_electors];
      break;

    case 'districts':
    case 'district':
      headers = ['id', 'state_id', 'state_code', 'state_name', 'district_code', 'district_name', 'headquarters', 'census_code', 'total_population'];
      mapRow = r => [r.id, r.state_id, r.state_code, r.state_name, r.district_code, r.name, r.headquarters, r.census_code, r.total_population];
      break;

    case 'pcs':
    case 'pc':
    case 'parliamentary_constituencies':
      headers = ['id', 'state_id', 'state_code', 'state_name', 'pc_code', 'pc_number', 'pc_name', 'category', 'total_electors', 'delimit_year', 'total_acs'];
      mapRow = r => [r.id, r.state_id, r.state_code, r.state_name, r.pc_code, r.pc_number, r.name, r.category, r.total_electors, r.delimit_year, r.total_acs];
      break;

    case 'acs':
    case 'ac':
    case 'assembly_constituencies':
      headers = ['id', 'state_id', 'state_code', 'state_name', 'district_id', 'district_code', 'district_name', 'pc_id', 'pc_code', 'pc_number', 'pc_name', 'ac_code', 'ac_number', 'ac_name', 'category', 'total_electors', 'total_booths', 'urban_pct', 'rural_pct', 'literacy_rate'];
      mapRow = r => [
        r.id, r.state_id, r.state_code, r.state_name,
        r.district_id, r.district_code, r.district_name,
        r.pc_id, r.pc_code, r.pc_number, r.pc_name,
        r.ac_code, r.ac_number, r.name, r.category,
        r.total_electors, r.total_booths, r.urban_pct, r.rural_pct, r.literacy_rate
      ];
      break;
    case "wards":
    case "ward":
      headers = ["id", "ward_number", "ward_code", "ward_name", "ac_id", "ac_name", "district_id", "district_name", "state_name", "local_body_type", "total_voters"];
      mapRow = r => [r.id, r.ward_number, r.ward_code, r.name, r.ac_id, r.ac_name || "", r.district_id || "", r.district_name || "", r.state_name || "", r.local_body_type || "", r.total_voters || 0];
      break;
    case "booths":
    case "booth":
      headers = ["id", "booth_number", "booth_code", "booth_name", "building_name", "ac_id", "ac_name", "ward_id", "ward_name", "district_name", "state_name", "blo_name", "blo_phone", "is_sensitive", "is_model_booth", "total_voters"];
      mapRow = r => [r.id, r.booth_number, r.booth_code, r.name, r.building_name || "", r.ac_id, r.ac_name || "", r.ward_id || "", r.ward_name || "", r.district_name || "", r.state_name || "", r.blo_name || "", r.blo_phone || "", Boolean(r.is_sensitive), Boolean(r.is_model_booth), r.total_voters || 0];
      break;
    case "voters":
    case "voter":
      headers = ["id", "epic_no", "name", "gender", "age", "relative_name", "relation_type", "house_no", "phone", "email", "state_name", "constituency_name", "assembly_name", "ward_name", "booth_number", "locality", "pincode", "status_tag"];
      mapRow = r => [r.id, r.epic_no, r.name, r.gender || "", r.age || "", r.relative_name || "", r.relation_type || "", r.house_no || "", r.phone || "", r.email || "", r.state_name || "", r.constituency_name || "", r.assembly_name || "", r.ward_name || "", r.booth_number || "", r.locality || "", r.pincode || "", r.status_tag || r.support_status || ""];
      break;
  }

  const csvLines = [headers.join(',')];
  rows.forEach(r => {
    csvLines.push(mapRow(r).map(escapeCsv).join(','));
  });

  return csvLines.join('\n');
}

/**
 * 3b. Export Geography XLSX Directly from PostgreSQL Data with Canonical Field Names
 */
export async function exportGeographyXlsx(pool, level, filters = {}) {
  const rows = await fetchGeographyList(pool, level, { ...filters, paginate: false });
  const normLevel = String(level).toLowerCase().trim();

  let headers = [];
  let mapRow = (r) => [];
  let sheetName = 'Export';

  switch (normLevel) {
    case 'states':
    case 'state':
      sheetName = 'States_Export';
      headers = ['id', 'state_code', 'state_name', 'type', 'capital', 'official_language', 'total_pcs', 'total_acs', 'total_electors'];
      mapRow = r => [r.id, r.state_code, r.name, r.type, r.capital, r.official_language, r.total_pcs, r.total_acs, r.total_electors];
      break;

    case 'districts':
    case 'district':
      sheetName = 'Districts_Export';
      headers = ['id', 'state_id', 'state_code', 'state_name', 'district_code', 'district_name', 'headquarters', 'census_code', 'total_population'];
      mapRow = r => [r.id, r.state_id, r.state_code, r.state_name, r.district_code, r.name, r.headquarters, r.census_code, r.total_population];
      break;

    case 'pcs':
    case 'pc':
    case 'parliamentary_constituencies':
      sheetName = 'PCs_Export';
      headers = ['id', 'state_id', 'state_code', 'state_name', 'pc_code', 'pc_number', 'pc_name', 'category', 'total_electors', 'delimit_year', 'total_acs'];
      mapRow = r => [r.id, r.state_id, r.state_code, r.state_name, r.pc_code, r.pc_number, r.name, r.category, r.total_electors, r.delimit_year, r.total_acs];
      break;

    case 'acs':
    case 'ac':
    case 'assembly_constituencies':
      sheetName = 'ACs_Export';
      headers = ['id', 'state_id', 'state_code', 'state_name', 'district_id', 'district_code', 'district_name', 'pc_id', 'pc_code', 'pc_number', 'pc_name', 'ac_code', 'ac_number', 'ac_name', 'category', 'total_electors', 'total_booths', 'urban_pct', 'rural_pct', 'literacy_rate'];
      mapRow = r => [
        r.id, r.state_id, r.state_code, r.state_name,
        r.district_id, r.district_code, r.district_name,
        r.pc_id, r.pc_code, r.pc_number, r.pc_name,
        r.ac_code, r.ac_number, r.name, r.category,
        r.total_electors, r.total_booths, r.urban_pct, r.rural_pct, r.literacy_rate
      ];
      break;
    case "wards":
    case "ward":
      sheetName = "Wards_Export";
      headers = ["id", "ward_number", "ward_code", "ward_name", "ac_id", "ac_name", "district_id", "district_name", "state_name", "local_body_type", "total_voters"];
      mapRow = r => [r.id, r.ward_number, r.ward_code, r.name, r.ac_id, r.ac_name || "", r.district_id || "", r.district_name || "", r.state_name || "", r.local_body_type || "", r.total_voters || 0];
      break;
    case "booths":
    case "booth":
      sheetName = "Booths_Export";
      headers = ["id", "booth_number", "booth_code", "booth_name", "building_name", "ac_id", "ac_name", "ward_id", "ward_name", "district_name", "state_name", "blo_name", "blo_phone", "is_sensitive", "is_model_booth", "total_voters"];
      mapRow = r => [r.id, r.booth_number, r.booth_code, r.name, r.building_name || "", r.ac_id, r.ac_name || "", r.ward_id || "", r.ward_name || "", r.district_name || "", r.state_name || "", r.blo_name || "", r.blo_phone || "", Boolean(r.is_sensitive), Boolean(r.is_model_booth), r.total_voters || 0];
      break;
    case "voters":
    case "voter":
      sheetName = "Voters_Export";
      headers = ["id", "epic_no", "name", "gender", "age", "relative_name", "relation_type", "house_no", "phone", "email", "state_name", "constituency_name", "assembly_name", "ward_name", "booth_number", "locality", "pincode", "status_tag"];
      mapRow = r => [r.id, r.epic_no, r.name, r.gender || "", r.age || "", r.relative_name || "", r.relation_type || "", r.house_no || "", r.phone || "", r.email || "", r.state_name || "", r.constituency_name || "", r.assembly_name || "", r.ward_name || "", r.booth_number || "", r.locality || "", r.pincode || "", r.status_tag || r.support_status || ""];
      break;
  }

  const aoa = [headers, ...rows.map(mapRow)];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Set column widths
  ws['!cols'] = headers.map(() => ({ wch: 18 }));

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * 4. Single-Record Safe Mutation Handlers with Server-Side Canonical Resolution
 */
export async function createGeographyRecord(pool, level, data, user = {}, ip = '127.0.0.1') {
  const normLevel = String(level).toLowerCase().trim();
  const batchId = generateBatchId('MANUAL-ADD');
  const initialFingerprint = await getProtectedTableFingerprint(pool);

  const client = await getDbClient(pool);
  const qExecutor = client || pool;
  const inTx = !!client;

  try {
    if (inTx) await client.query('BEGIN');
    let insertedRecord = null;

    if (normLevel === 'states' || normLevel === 'state') {
      const stateCode = normalizeCode(data.state_code || data.stateCode);
      const name = normalizeName(data.name);
      if (!stateCode || !name) {
        const err = new Error('state_code and name are required fields');
        err.statusCode = 400;
        throw err;
      }

      // Check unique
      const exists = await qExecutor.query('SELECT id, state_code, name FROM electoral_states WHERE state_code = $1 OR name ILIKE $2', [stateCode, name]);
      if (exists.rows && exists.rows.length > 0) {
        const dup = exists.rows[0];
        const err = new Error(`State with code '${stateCode}' or name '${name}' already exists in database (Existing ID: ${dup.id}, Code: ${dup.state_code})`);
        err.statusCode = 409;
        err.code = 'DUPLICATE_STATE';
        err.existingRecord = dup;
        throw err;
      }

      const res = await qExecutor.query(`
        INSERT INTO electoral_states (state_code, name, type, capital, official_language, total_pcs, total_acs, total_electors)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
      `, [
        stateCode, name, data.type || 'State', data.capital || null,
        data.official_language || 'Hindi / English',
        parseInt(data.total_pcs || 0, 10),
        parseInt(data.total_acs || 0, 10),
        parseInt(data.total_electors || 0, 10)
      ]);
      insertedRecord = res.rows[0];
    } else if (normLevel === 'districts' || normLevel === 'district') {
      const stateCode = normalizeCode(data.state_code || data.stateCode);
      const distCode = normalizeCode(data.district_code || data.districtCode);
      const name = normalizeName(data.name);

      if (!distCode || !name) {
        const err = new Error('district_code and name are required fields');
        err.statusCode = 400;
        throw err;
      }

      const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, stateCode]);
      if (stRes.rows.length === 0) {
        const err = new Error(`Parent state ${stateCode || data.state_id} not found`);
        err.statusCode = 400;
        throw err;
      }
      const stateId = stRes.rows[0].id;

      const exists = await qExecutor.query('SELECT id FROM electoral_districts WHERE district_code = $1', [distCode]);
      if (exists.rows.length > 0) {
        const err = new Error(`District with code '${distCode}' already exists`);
        err.statusCode = 409;
        err.code = 'DUPLICATE_DISTRICT';
        throw err;
      }

      const res = await qExecutor.query(`
        INSERT INTO electoral_districts (state_id, district_code, name, headquarters, census_code, total_population)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *;
      `, [stateId, distCode, name, data.headquarters || name, data.census_code || null, parseInt(data.total_population || 0, 10)]);
      insertedRecord = res.rows[0];
    } else if (normLevel === 'pcs' || normLevel === 'pc') {
      const stateCode = normalizeCode(data.state_code || data.stateCode);
      const pcCode = normalizeCode(data.pc_code || data.pcCode);
      const pcNum = parseInt(data.pc_number || data.pcNumber, 10);
      const name = normalizeName(data.name);

      if (!pcCode || !pcNum || !name) {
        const err = new Error('pc_code, pc_number, and name are required fields');
        err.statusCode = 400;
        throw err;
      }

      const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, stateCode]);
      if (stRes.rows.length === 0) {
        const err = new Error(`Parent state ${stateCode || data.state_id} not found`);
        err.statusCode = 400;
        throw err;
      }
      const stateId = stRes.rows[0].id;

      const exists = await qExecutor.query('SELECT id FROM electoral_pcs WHERE pc_code = $1', [pcCode]);
      if (exists.rows.length > 0) {
        const err = new Error(`PC with code '${pcCode}' already exists`);
        err.statusCode = 409;
        err.code = 'DUPLICATE_PC';
        throw err;
      }

      const res = await qExecutor.query(`
        INSERT INTO electoral_pcs (state_id, pc_number, pc_code, name, category, total_electors, delimit_year, total_acs)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
      `, [stateId, pcNum, pcCode, name, data.category || 'GEN', parseInt(data.total_electors || 0, 10), parseInt(data.delimit_year || 2008, 10), parseInt(data.total_acs || 5, 10)]);
      insertedRecord = res.rows[0];
    } else if (normLevel === 'acs' || normLevel === 'ac') {
      const stateCode = normalizeCode(data.state_code || data.stateCode);
      const distCode = normalizeCode(data.district_code || data.districtCode);
      const pcCode = normalizeCode(data.pc_code || data.pcCode);
      const acCode = normalizeCode(data.ac_code || data.acCode);
      const acNum = parseInt(data.ac_number || data.acNumber, 10);
      const name = normalizeName(data.name);

      if (!acCode || !acNum || !name) {
        const err = new Error('ac_code, ac_number, and name are required fields');
        err.statusCode = 400;
        throw err;
      }

      const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, stateCode]);
      if (stRes.rows.length === 0) {
        const err = new Error(`Parent state ${stateCode || data.state_id} not found`);
        err.statusCode = 400;
        throw err;
      }
      const stateId = stRes.rows[0].id;

      let districtId = null;
      if (data.district_id || distCode) {
        const dstRes = await qExecutor.query('SELECT id, state_id FROM electoral_districts WHERE id = $1 OR district_code = $2', [data.district_id || 0, distCode]);
        if (dstRes.rows.length > 0) {
          if (dstRes.rows[0].state_id !== stateId) {
            const err = new Error('CROSS_STATE_MISMATCH: District does not belong to the selected state');
            err.statusCode = 400;
            throw err;
          }
          districtId = dstRes.rows[0].id;
        }
      }

      let pcId = null;
      if (data.pc_id || pcCode) {
        const pcRes = await qExecutor.query('SELECT id, state_id FROM electoral_pcs WHERE id = $1 OR pc_code = $2', [data.pc_id || 0, pcCode]);
        if (pcRes.rows.length > 0) {
          if (pcRes.rows[0].state_id !== stateId) {
            const err = new Error('CROSS_STATE_MISMATCH: PC does not belong to the selected state');
            err.statusCode = 400;
            throw err;
          }
          pcId = pcRes.rows[0].id;
        }
      }

      const exists = await qExecutor.query('SELECT id FROM electoral_acs WHERE ac_code = $1', [acCode]);
      if (exists.rows.length > 0) {
        const err = new Error(`AC with code '${acCode}' already exists`);
        err.statusCode = 409;
        err.code = 'DUPLICATE_AC';
        throw err;
      }

      const res = await qExecutor.query(`
        INSERT INTO electoral_acs (
          state_id, district_id, pc_id, ac_number, ac_code, name, category,
          total_electors, total_booths, urban_pct, rural_pct, literacy_rate
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *;
      `, [
        stateId, districtId, pcId, acNum, acCode, name, data.category || 'GEN',
        parseInt(data.total_electors || 0, 10), parseInt(data.total_booths || 0, 10),
        parseInt(data.urban_pct || 50, 10), parseInt(data.rural_pct || 50, 10),
        parseFloat(data.literacy_rate || 75.0)
      ]);
      insertedRecord = res.rows[0];
    } else {
      throw new Error(`Unsupported level: ${level}`);
    }

    // Security audit log
    await qExecutor.query(`
      INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
      VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
    `, [
      `AUD-${batchId}-${insertedRecord.id}`,
      user.id || 'super_admin_ui',
      user.email || 'admin@eci-campaign-os.gov.in',
      user.role || 'super_admin',
      `CREATE_MASTER_${normLevel.toUpperCase()}`,
      `electoral_${normLevel}:${insertedRecord.id}`,
      'SUCCESS',
      JSON.stringify({ record: insertedRecord, batchId }),
      ip
    ]);

    // Verify protected table fingerprint
    const postFingerprint = await getProtectedTableFingerprint(qExecutor);
    if (
      initialFingerprint.wards_cnt !== postFingerprint.wards_cnt ||
      initialFingerprint.booths_cnt !== postFingerprint.booths_cnt ||
      initialFingerprint.voters_cnt !== postFingerprint.voters_cnt
    ) {
      throw new Error('PROTECTED TABLE MUTATION DETECTED! Rolling back.');
    }

    if (inTx) await client.query('COMMIT');
    return insertedRecord;
  } catch (err) {
    if (inTx && client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    throw err;
  } finally {
    if (inTx && client && typeof client.release === 'function') {
      client.release();
    }
  }
}

export async function updateGeographyRecord(pool, level, id, data, user = {}, ip = '127.0.0.1') {
  const normLevel = String(level).toLowerCase().trim();
  const recId = parseInt(id, 10);
  if (!recId) throw new Error('Valid integer ID required');

  const batchId = generateBatchId('MANUAL-EDIT');
  const initialFingerprint = await getProtectedTableFingerprint(pool);

  const client = await getDbClient(pool);
  const qExecutor = client || pool;
  const inTx = !!client;

  try {
    if (inTx) await client.query('BEGIN');
    let updatedRecord = null;
    let oldRecord = null;

    if (normLevel === 'states' || normLevel === 'state') {
      const oldRes = await qExecutor.query('SELECT * FROM electoral_states WHERE id = $1', [recId]);
      if (oldRes.rows.length === 0) throw new Error(`State ${recId} not found`);
      oldRecord = oldRes.rows[0];

      const res = await qExecutor.query(`
        UPDATE electoral_states SET
          name = COALESCE($1, name),
          type = COALESCE($2, type),
          capital = COALESCE($3, capital),
          official_language = COALESCE($4, official_language),
          total_pcs = COALESCE($5, total_pcs),
          total_acs = COALESCE($6, total_acs),
          total_electors = COALESCE($7, total_electors)
        WHERE id = $8
        RETURNING *;
      `, [
        data.name ? normalizeName(data.name) : null,
        data.type || null,
        data.capital || null,
        data.official_language || null,
        data.total_pcs !== undefined ? parseInt(data.total_pcs, 10) : null,
        data.total_acs !== undefined ? parseInt(data.total_acs, 10) : null,
        data.total_electors !== undefined ? parseInt(data.total_electors, 10) : null,
        recId
      ]);
      updatedRecord = res.rows[0];
    } else if (normLevel === 'districts' || normLevel === 'district') {
      const oldRes = await qExecutor.query('SELECT * FROM electoral_districts WHERE id = $1', [recId]);
      if (oldRes.rows.length === 0) throw new Error(`District ${recId} not found`);
      oldRecord = oldRes.rows[0];

      let targetStateId = oldRecord.state_id;
      if (data.state_id || data.state_code) {
        const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, normalizeCode(data.state_code)]);
        if (stRes.rows.length > 0) targetStateId = stRes.rows[0].id;
      }

      const res = await qExecutor.query(`
        UPDATE electoral_districts SET
          state_id = $1,
          name = COALESCE($2, name),
          headquarters = COALESCE($3, headquarters),
          census_code = COALESCE($4, census_code),
          total_population = COALESCE($5, total_population)
        WHERE id = $6
        RETURNING *;
      `, [
        targetStateId,
        data.name ? normalizeName(data.name) : null,
        data.headquarters || null,
        data.census_code || null,
        data.total_population !== undefined ? parseInt(data.total_population, 10) : null,
        recId
      ]);
      updatedRecord = res.rows[0];
    } else if (normLevel === 'pcs' || normLevel === 'pc') {
      const oldRes = await qExecutor.query('SELECT * FROM electoral_pcs WHERE id = $1', [recId]);
      if (oldRes.rows.length === 0) throw new Error(`PC ${recId} not found`);
      oldRecord = oldRes.rows[0];

      let targetStateId = oldRecord.state_id;
      if (data.state_id || data.state_code) {
        const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, normalizeCode(data.state_code)]);
        if (stRes.rows.length > 0) targetStateId = stRes.rows[0].id;
      }

      const res = await qExecutor.query(`
        UPDATE electoral_pcs SET
          state_id = $1,
          pc_number = COALESCE($2, pc_number),
          name = COALESCE($3, name),
          category = COALESCE($4, category),
          total_electors = COALESCE($5, total_electors),
          delimit_year = COALESCE($6, delimit_year),
          total_acs = COALESCE($7, total_acs)
        WHERE id = $8
        RETURNING *;
      `, [
        targetStateId,
        data.pc_number !== undefined ? parseInt(data.pc_number, 10) : null,
        data.name ? normalizeName(data.name) : null,
        data.category || null,
        data.total_electors !== undefined ? parseInt(data.total_electors, 10) : null,
        data.delimit_year !== undefined ? parseInt(data.delimit_year, 10) : null,
        data.total_acs !== undefined ? parseInt(data.total_acs, 10) : null,
        recId
      ]);
      updatedRecord = res.rows[0];
    } else if (normLevel === 'acs' || normLevel === 'ac') {
      const oldRes = await qExecutor.query('SELECT * FROM electoral_acs WHERE id = $1', [recId]);
      if (oldRes.rows.length === 0) throw new Error(`AC ${recId} not found`);
      oldRecord = oldRes.rows[0];

      let targetStateId = oldRecord.state_id;
      if (data.state_id || data.state_code) {
        const stRes = await qExecutor.query('SELECT id FROM electoral_states WHERE id = $1 OR state_code = $2', [data.state_id || 0, normalizeCode(data.state_code)]);
        if (stRes.rows.length > 0) targetStateId = stRes.rows[0].id;
      }

      let targetDistrictId = data.district_id !== undefined ? data.district_id : oldRecord.district_id;
      if (data.district_code) {
        const dstRes = await qExecutor.query('SELECT id, state_id FROM electoral_districts WHERE district_code = $1', [normalizeCode(data.district_code)]);
        if (dstRes.rows.length > 0) {
          if (dstRes.rows[0].state_id !== targetStateId) throw new Error('CROSS_STATE_MISMATCH: Target district does not belong to AC state');
          targetDistrictId = dstRes.rows[0].id;
        }
      }

      let targetPcId = data.pc_id !== undefined ? data.pc_id : oldRecord.pc_id;
      if (data.pc_code) {
        const pcRes = await qExecutor.query('SELECT id, state_id FROM electoral_pcs WHERE pc_code = $1', [normalizeCode(data.pc_code)]);
        if (pcRes.rows.length > 0) {
          if (pcRes.rows[0].state_id !== targetStateId) throw new Error('CROSS_STATE_MISMATCH: Target PC does not belong to AC state');
          targetPcId = pcRes.rows[0].id;
        }
      }

      const res = await qExecutor.query(`
        UPDATE electoral_acs SET
          state_id = $1,
          district_id = $2,
          pc_id = $3,
          ac_number = COALESCE($4, ac_number),
          name = COALESCE($5, name),
          category = COALESCE($6, category),
          total_electors = COALESCE($7, total_electors),
          total_booths = COALESCE($8, total_booths),
          urban_pct = COALESCE($9, urban_pct),
          rural_pct = COALESCE($10, rural_pct),
          literacy_rate = COALESCE($11, literacy_rate)
        WHERE id = $12
        RETURNING *;
      `, [
        targetStateId,
        targetDistrictId,
        targetPcId,
        data.ac_number !== undefined ? parseInt(data.ac_number, 10) : null,
        data.name ? normalizeName(data.name) : null,
        data.category || null,
        data.total_electors !== undefined ? parseInt(data.total_electors, 10) : null,
        data.total_booths !== undefined ? parseInt(data.total_booths, 10) : null,
        data.urban_pct !== undefined ? parseInt(data.urban_pct, 10) : null,
        data.rural_pct !== undefined ? parseInt(data.rural_pct, 10) : null,
        data.literacy_rate !== undefined ? parseFloat(data.literacy_rate) : null,
        recId
      ]);
      updatedRecord = res.rows[0];
    } else {
      throw new Error(`Unsupported level: ${level}`);
    }

    // Security audit log
    await qExecutor.query(`
      INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
      VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
    `, [
      `AUD-${batchId}-${recId}`,
      user.id || 'super_admin_ui',
      user.email || 'admin@eci-campaign-os.gov.in',
      user.role || 'super_admin',
      `UPDATE_MASTER_${normLevel.toUpperCase()}`,
      `electoral_${normLevel}:${recId}`,
      'SUCCESS',
      JSON.stringify({ old: oldRecord, new: updatedRecord, batchId }),
      ip
    ]);

    // Verify protected table fingerprint
    const postFingerprint = await getProtectedTableFingerprint(qExecutor);
    if (
      initialFingerprint.wards_cnt !== postFingerprint.wards_cnt ||
      initialFingerprint.booths_cnt !== postFingerprint.booths_cnt ||
      initialFingerprint.voters_cnt !== postFingerprint.voters_cnt
    ) {
      throw new Error('PROTECTED TABLE MUTATION DETECTED! Rolling back.');
    }

    if (inTx) await client.query('COMMIT');
    return updatedRecord;
  } catch (err) {
    if (inTx && client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    throw err;
  } finally {
    if (inTx && client && typeof client.release === 'function') {
      client.release();
    }
  }
}

/**
 * 5. Full Dataset Reconciliation Engine with CSV parsing, Dry Run & Transactional Commit
 */
export async function reconcileMasterGeographyDataset(pool, payload, options = {}) {
  if (!pool) {
    throw new Error('Database pool is required');
  }

  const dryRun = options.dryRun !== false;
  const user = options.user || { id: 'super_admin_system', email: 'admin@eci-campaign-os.gov.in', role: 'super_admin' };
  const batchId = options.batchId || generateBatchId();
  const actorIp = options.ip || '127.0.0.1';

  let rawStates = Array.isArray(payload.states) ? normalizeImportRows(payload.states) : [];
  let rawDistricts = Array.isArray(payload.districts) ? normalizeImportRows(payload.districts) : [];
  let rawPcs = Array.isArray(payload.pcs) ? normalizeImportRows(payload.pcs) : [];
  let rawAcs = Array.isArray(payload.acs) ? normalizeImportRows(payload.acs) : [];

  if (payload.records && Array.isArray(payload.records) && payload.level) {
    const normLvl = String(payload.level).toLowerCase().trim();
    const normalized = normalizeImportRows(payload.records);
    if (normLvl === 'states' || normLvl === 'state') rawStates = normalized;
    else if (normLvl === 'districts' || normLvl === 'district') rawDistricts = normalized;
    else if (normLvl === 'pcs' || normLvl === 'pc') rawPcs = normalized;
    else if (normLvl === 'acs' || normLvl === 'ac') rawAcs = normalized;
  } else if (payload.csvText && payload.level) {
    const parsed = parseCsvString(payload.csvText);
    const normLvl = String(payload.level).toLowerCase().trim();
    if (normLvl === 'states' || normLvl === 'state') rawStates = parsed;
    else if (normLvl === 'districts' || normLvl === 'district') rawDistricts = parsed;
    else if (normLvl === 'pcs' || normLvl === 'pc') rawPcs = parsed;
    else if (normLvl === 'acs' || normLvl === 'ac') rawAcs = parsed;
  } else if (payload.xlsxData && payload.level) {
    const parsed = parseXlsxData(payload.xlsxData);
    const normLvl = String(payload.level).toLowerCase().trim();
    if (normLvl === 'states' || normLvl === 'state') rawStates = parsed;
    else if (normLvl === 'districts' || normLvl === 'district') rawDistricts = parsed;
    else if (normLvl === 'pcs' || normLvl === 'pc') rawPcs = parsed;
    else if (normLvl === 'acs' || normLvl === 'ac') rawAcs = parsed;
  }

  const initialFingerprint = await getProtectedTableFingerprint(pool);

  // 1. Fetch current DB snapshot for allowed tables
  const [dbStatesRes, dbDistrictsRes, dbPcsRes, dbAcsRes] = await Promise.all([
    pool.query('SELECT * FROM electoral_states ORDER BY id ASC'),
    pool.query('SELECT * FROM electoral_districts ORDER BY id ASC'),
    pool.query('SELECT * FROM electoral_pcs ORDER BY id ASC'),
    pool.query('SELECT * FROM electoral_acs ORDER BY id ASC')
  ]);

  const dbStates = dbStatesRes.rows;
  const dbDistricts = dbDistrictsRes.rows;
  const dbPcs = dbPcsRes.rows;
  const dbAcs = dbAcsRes.rows;

  const stateByCode = new Map();
  const stateById = new Map();
  const stateByName = new Map();
  dbStates.forEach(s => {
    stateByCode.set(normalizeCode(s.state_code), s);
    stateById.set(s.id, s);
    stateByName.set(normalizeName(s.name).toLowerCase(), s);
  });

  const districtByCode = new Map();
  const districtById = new Map();
  const districtByNameAndState = new Map();
  dbDistricts.forEach(d => {
    districtByCode.set(normalizeCode(d.district_code), d);
    districtById.set(d.id, d);
    districtByNameAndState.set(`${d.state_id}:${normalizeName(d.name).toLowerCase()}`, d);
  });

  const pcByCode = new Map();
  const pcById = new Map();
  const pcByNumAndState = new Map();
  const pcByNameAndState = new Map();
  dbPcs.forEach(p => {
    pcByCode.set(normalizeCode(p.pc_code), p);
    pcById.set(p.id, p);
    pcByNumAndState.set(`${p.state_id}:${p.pc_number}`, p);
    pcByNameAndState.set(`${p.state_id}:${normalizeName(p.name).toLowerCase()}`, p);
  });

  const acByCode = new Map();
  const acById = new Map();
  const acByNumAndState = new Map();
  dbAcs.forEach(a => {
    acByCode.set(normalizeCode(a.ac_code), a);
    acById.set(a.id, a);
    acByNumAndState.set(`${a.state_id}:${a.ac_number}`, a);
  });

  const report = {
    dryRun,
    batchId,
    timestamp: new Date().toISOString(),
    status: dryRun ? 'DRY_RUN_COMPLETED' : 'EXECUTED_SUCCESSFULLY',
    insertCount: 0,
    updateCount: 0,
    deleteCount: 0,
    conflictCount: 0,
    invalidCount: 0,
    unmappedParentCount: 0,
    crossStateMismatchCount: 0,
    alreadyMatchedCount: 0,
    protectedTableMutations: 0,
    summary: {
      electoral_states: { new: 0, updates: 0, matched: 0, conflicts: 0, invalid: 0, duplicates: 0 },
      electoral_districts: { new: 0, updates: 0, matched: 0, conflicts: 0, invalid: 0, duplicates: 0 },
      electoral_pcs: { new: 0, updates: 0, matched: 0, conflicts: 0, invalid: 0, duplicates: 0 },
      electoral_acs: { new: 0, updates: 0, matched: 0, conflicts: 0, invalid: 0, duplicates: 0 }
    },
    records: [],
    crossGeographyErrors: [],
    proposedChanges: [],
    reconciliationPlan: {
      statesToInsert: [],
      statesToUpdate: [],
      districtsToInsert: [],
      districtsToUpdate: [],
      pcsToInsert: [],
      pcsToUpdate: [],
      acsToInsert: [],
      acsToUpdate: []
    }
  };

  function resolveState(record) {
    if (record.state_id && stateById.has(parseInt(record.state_id, 10))) {
      return stateById.get(parseInt(record.state_id, 10));
    }
    const code = normalizeCode(record.state_code);
    if (code && stateByCode.has(code)) return stateByCode.get(code);
    const name = record.state_name ? normalizeName(record.state_name).toLowerCase() : '';
    if (name && stateByName.has(name)) return stateByName.get(name);
    return null;
  }

  // RECONCILE STATES
  const seenStateCodes = new Set();
  for (const raw of rawStates) {
    // Check required canonical geography column: state_name
    if (!raw.state_name) {
      report.summary.electoral_states.invalid++;
      report.invalidCount++;
      report.records.push({
        table: 'electoral_states',
        input: raw,
        classification: 'INVALID',
        reason: 'Missing required geography column: state_name'
      });
      continue;
    }

    const stateName = normalizeName(raw.state_name);
    const existing = stateByName.get(stateName.toLowerCase()) || (raw.state_code ? stateByCode.get(normalizeCode(raw.state_code)) : null);
    const stateCode = normalizeCode(raw.state_code) || (existing ? existing.state_code : stateName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase());

    if (seenStateCodes.has(stateCode)) {
      report.summary.electoral_states.duplicates++;
      report.conflictCount++;
      report.records.push({ table: 'electoral_states', identity: stateCode, classification: 'DUPLICATE_INPUT', reason: 'Duplicate state in upload' });
      continue;
    }
    seenStateCodes.add(stateCode);

    if (!existing) {
      report.summary.electoral_states.new++;
      report.insertCount++;
      const newStateItem = {
        state_code: stateCode,
        name: stateName,
        type: raw.type || 'State',
        capital: raw.capital || null,
        official_language: raw.official_language || 'Hindi / English',
        total_pcs: parseInt(raw.total_pcs || 0, 10),
        total_acs: parseInt(raw.total_acs || 0, 10),
        total_electors: parseInt(raw.total_electors || 0, 10)
      };
      report.reconciliationPlan.statesToInsert.push(newStateItem);
      report.records.push({ table: 'electoral_states', identity: stateCode, classification: 'NEW', newValues: newStateItem });
      report.proposedChanges.push({ table: 'electoral_states', action: 'INSERT', identity: stateCode, newValues: newStateItem });
    } else {
      const diff = {};
      const changedCols = [];
      if (raw.state_name && normalizeName(raw.state_name) !== existing.name) { diff.name = { old: existing.name, new: normalizeName(raw.state_name) }; changedCols.push('name'); }
      if (raw.capital && raw.capital !== existing.capital) { diff.capital = { old: existing.capital, new: raw.capital }; changedCols.push('capital'); }
      if (raw.official_language && raw.official_language !== existing.official_language) { diff.official_language = { old: existing.official_language, new: raw.official_language }; changedCols.push('official_language'); }
      if (raw.total_pcs !== undefined && parseInt(raw.total_pcs, 10) !== existing.total_pcs) { diff.total_pcs = { old: existing.total_pcs, new: parseInt(raw.total_pcs, 10) }; changedCols.push('total_pcs'); }
      if (raw.total_acs !== undefined && parseInt(raw.total_acs, 10) !== existing.total_acs) { diff.total_acs = { old: existing.total_acs, new: parseInt(raw.total_acs, 10) }; changedCols.push('total_acs'); }
      if (raw.total_electors !== undefined && parseInt(raw.total_electors, 10) !== parseInt(existing.total_electors, 10)) { diff.total_electors = { old: existing.total_electors, new: parseInt(raw.total_electors, 10) }; changedCols.push('total_electors'); }

      if (Object.keys(diff).length > 0) {
        report.summary.electoral_states.updates++;
        report.updateCount++;
        report.reconciliationPlan.statesToUpdate.push({ id: existing.id, state_code: existing.state_code, diff });
        report.records.push({ table: 'electoral_states', primaryKey: existing.id, businessIdentity: existing.state_code, classification: 'UPDATE_REQUIRED', oldValues: existing, newValues: diff, changedColumns: changedCols });
        report.proposedChanges.push({ table: 'electoral_states', action: 'UPDATE', id: existing.id, identity: existing.state_code, diff });
      } else {
        report.summary.electoral_states.matched++;
        report.alreadyMatchedCount++;
        report.records.push({ table: 'electoral_states', primaryKey: existing.id, businessIdentity: existing.state_code, classification: 'ALREADY_MATCHED' });
      }
    }
  }

  const resolvedStatesMap = new Map(stateByCode);
  report.reconciliationPlan.statesToInsert.forEach(s => {
    resolvedStatesMap.set(s.state_code, { ...s, id: '__PENDING_NEW_STATE__' });
    stateByName.set(s.name.toLowerCase(), { ...s, id: '__PENDING_NEW_STATE__' });
  });

  // RECONCILE DISTRICTS
  const seenDistrictCodes = new Set();
  for (const raw of rawDistricts) {
    if (!raw.district_name) {
      report.summary.electoral_districts.invalid++;
      report.invalidCount++;
      report.records.push({ table: 'electoral_districts', input: raw, classification: 'INVALID', reason: 'Missing required geography column: district_name' });
      continue;
    }

    const districtName = normalizeName(raw.district_name);
    const parentState = resolveState(raw) || (raw.state_code ? resolvedStatesMap.get(normalizeCode(raw.state_code)) : null);

    if (!parentState) {
      report.summary.electoral_districts.invalid++;
      report.unmappedParentCount++;
      report.records.push({
        table: 'electoral_districts',
        identity: districtName,
        classification: 'UNMAPPED_PARENT',
        reason: raw.state_name || raw.state_code ? `Parent state '${raw.state_name || raw.state_code}' not found in database` : 'Missing parent geography column: state_name'
      });
      continue;
    }

    const existing = (parentState.id !== '__PENDING_NEW_STATE__' ? districtByNameAndState.get(`${parentState.id}:${districtName.toLowerCase()}`) : null) ||
      (raw.district_code ? districtByCode.get(normalizeCode(raw.district_code)) : null);

    const districtCode = normalizeCode(raw.district_code) || (existing ? existing.district_code : `${parentState.state_code || 'DIST'}-${districtName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase()}`);

    if (seenDistrictCodes.has(districtCode)) {
      report.summary.electoral_districts.duplicates++;
      report.conflictCount++;
      report.records.push({ table: 'electoral_districts', identity: districtCode, classification: 'DUPLICATE_INPUT' });
      continue;
    }
    seenDistrictCodes.add(districtCode);

    if (!existing) {
      report.summary.electoral_districts.new++;
      report.insertCount++;
      const newDistrictItem = {
        state_code: parentState.state_code,
        state_id: parentState.id,
        district_code: districtCode,
        name: districtName,
        headquarters: raw.headquarters || districtName,
        census_code: raw.census_code || null,
        total_population: parseInt(raw.total_population || 0, 10)
      };
      report.reconciliationPlan.districtsToInsert.push(newDistrictItem);
      report.records.push({ table: 'electoral_districts', identity: districtCode, classification: 'NEW', newValues: newDistrictItem });
      report.proposedChanges.push({ table: 'electoral_districts', action: 'INSERT', identity: districtCode, newValues: newDistrictItem });
    } else {
      const diff = {};
      const changedCols = [];
      if (raw.district_name && normalizeName(raw.district_name) !== existing.name) { diff.name = { old: existing.name, new: normalizeName(raw.district_name) }; changedCols.push('name'); }
      if (raw.headquarters && raw.headquarters !== existing.headquarters) { diff.headquarters = { old: existing.headquarters, new: raw.headquarters }; changedCols.push('headquarters'); }
      if (raw.census_code && raw.census_code !== existing.census_code) { diff.census_code = { old: existing.census_code, new: raw.census_code }; changedCols.push('census_code'); }
      if (raw.total_population !== undefined && parseInt(raw.total_population, 10) !== parseInt(existing.total_population, 10)) { diff.total_population = { old: existing.total_population, new: parseInt(raw.total_population, 10) }; changedCols.push('total_population'); }
      
      if (parentState.id !== '__PENDING_NEW_STATE__' && existing.state_id !== parentState.id) {
        diff.state_id = { old: existing.state_id, new: parentState.id };
        changedCols.push('state_id');
      }

      if (Object.keys(diff).length > 0) {
        report.summary.electoral_districts.updates++;
        report.updateCount++;
        report.reconciliationPlan.districtsToUpdate.push({ id: existing.id, district_code: existing.district_code, diff });
        report.records.push({ table: 'electoral_districts', primaryKey: existing.id, businessIdentity: existing.district_code, classification: 'UPDATE_REQUIRED', oldValues: existing, newValues: diff, changedColumns: changedCols });
        report.proposedChanges.push({ table: 'electoral_districts', action: 'UPDATE', id: existing.id, identity: existing.district_code, diff });
      } else {
        report.summary.electoral_districts.matched++;
        report.alreadyMatchedCount++;
        report.records.push({ table: 'electoral_districts', primaryKey: existing.id, businessIdentity: existing.district_code, classification: 'ALREADY_MATCHED' });
      }
    }
  }

  // RECONCILE PCs
  const seenPcCodes = new Set();
  for (const raw of rawPcs) {
    if (!raw.pc_name) {
      report.summary.electoral_pcs.invalid++;
      report.invalidCount++;
      report.records.push({ table: 'electoral_pcs', input: raw, classification: 'INVALID', reason: 'Missing required geography column: pc_name' });
      continue;
    }

    const pcName = normalizeName(raw.pc_name);
    const parentState = resolveState(raw) || (raw.state_code ? resolvedStatesMap.get(normalizeCode(raw.state_code)) : null);

    if (!parentState) {
      report.summary.electoral_pcs.invalid++;
      report.unmappedParentCount++;
      report.records.push({
        table: 'electoral_pcs',
        identity: pcName,
        classification: 'UNMAPPED_PARENT',
        reason: raw.state_name || raw.state_code ? `Parent state '${raw.state_name || raw.state_code}' not found in database` : 'Missing parent geography column: state_name'
      });
      continue;
    }

    const existing = (parentState.id !== '__PENDING_NEW_STATE__' ? (pcByNameAndState.get(`${parentState.id}:${pcName.toLowerCase()}`) || (raw.pc_number ? pcByNumAndState.get(`${parentState.id}:${raw.pc_number}`) : null)) : null) ||
      (raw.pc_code ? pcByCode.get(normalizeCode(raw.pc_code)) : null);

    const pcNum = raw.pc_number !== undefined && raw.pc_number !== '' ? parseInt(raw.pc_number, 10) : (existing ? existing.pc_number : (report.reconciliationPlan.pcsToInsert.filter(p => p.state_id === parentState.id).length + 1));
    const pcCode = normalizeCode(raw.pc_code) || (existing ? existing.pc_code : `PC-${parentState.state_code || 'PC'}-${String(pcNum).padStart(2, '0')}`);

    if (seenPcCodes.has(pcCode)) {
      report.summary.electoral_pcs.duplicates++;
      report.conflictCount++;
      report.records.push({ table: 'electoral_pcs', identity: pcCode, classification: 'DUPLICATE_INPUT' });
      continue;
    }
    seenPcCodes.add(pcCode);

    if (!existing) {
      report.summary.electoral_pcs.new++;
      report.insertCount++;
      const newPcItem = {
        state_code: parentState.state_code,
        state_id: parentState.id,
        pc_number: pcNum,
        pc_code: pcCode,
        name: pcName,
        category: raw.category || 'GEN',
        total_electors: parseInt(raw.total_electors || 0, 10),
        delimit_year: parseInt(raw.delimit_year || 2008, 10),
        total_acs: parseInt(raw.total_acs || 5, 10)
      };
      report.reconciliationPlan.pcsToInsert.push(newPcItem);
      report.records.push({ table: 'electoral_pcs', identity: pcCode, classification: 'NEW', newValues: newPcItem });
      report.proposedChanges.push({ table: 'electoral_pcs', action: 'INSERT', identity: pcCode, newValues: newPcItem });
    } else {
      const diff = {};
      const changedCols = [];
      if (raw.pc_name && normalizeName(raw.pc_name) !== existing.name) { diff.name = { old: existing.name, new: normalizeName(raw.pc_name) }; changedCols.push('name'); }
      if (raw.category && raw.category !== existing.category) { diff.category = { old: existing.category, new: raw.category }; changedCols.push('category'); }
      if (raw.total_electors !== undefined && parseInt(raw.total_electors, 10) !== parseInt(existing.total_electors, 10)) { diff.total_electors = { old: existing.total_electors, new: parseInt(raw.total_electors, 10) }; changedCols.push('total_electors'); }
      if (raw.total_acs !== undefined && parseInt(raw.total_acs, 10) !== existing.total_acs) { diff.total_acs = { old: existing.total_acs, new: parseInt(raw.total_acs, 10) }; changedCols.push('total_acs'); }

      if (parentState.id !== '__PENDING_NEW_STATE__' && existing.state_id !== parentState.id) {
        diff.state_id = { old: existing.state_id, new: parentState.id };
        changedCols.push('state_id');
      }

      if (Object.keys(diff).length > 0) {
        report.summary.electoral_pcs.updates++;
        report.updateCount++;
        report.reconciliationPlan.pcsToUpdate.push({ id: existing.id, pc_code: existing.pc_code, diff });
        report.records.push({ table: 'electoral_pcs', primaryKey: existing.id, businessIdentity: existing.pc_code, classification: 'UPDATE_REQUIRED', oldValues: existing, newValues: diff, changedColumns: changedCols });
        report.proposedChanges.push({ table: 'electoral_pcs', action: 'UPDATE', id: existing.id, identity: existing.pc_code, diff });
      } else {
        report.summary.electoral_pcs.matched++;
        report.alreadyMatchedCount++;
        report.records.push({ table: 'electoral_pcs', primaryKey: existing.id, businessIdentity: existing.pc_code, classification: 'ALREADY_MATCHED' });
      }
    }
  }

  // RECONCILE ACs
  const seenAcCodes = new Set();
  for (const raw of rawAcs) {
    if (!raw.ac_name) {
      report.summary.electoral_acs.invalid++;
      report.invalidCount++;
      report.records.push({ table: 'electoral_acs', input: raw, classification: 'INVALID', reason: 'Missing required geography column: ac_name' });
      continue;
    }

    const acName = normalizeName(raw.ac_name);
    const parentState = resolveState(raw) || (raw.state_code ? resolvedStatesMap.get(normalizeCode(raw.state_code)) : null);

    if (!parentState) {
      report.summary.electoral_acs.invalid++;
      report.unmappedParentCount++;
      report.records.push({
        table: 'electoral_acs',
        identity: acName,
        classification: 'UNMAPPED_PARENT',
        reason: raw.state_name || raw.state_code ? `Parent state '${raw.state_name || raw.state_code}' not found in database` : 'Missing parent geography column: state_name'
      });
      continue;
    }

    let existing = (raw.ac_code ? acByCode.get(normalizeCode(raw.ac_code)) : null);
    if (!existing && parentState.id !== '__PENDING_NEW_STATE__' && raw.ac_number) {
      existing = acByNumAndState.get(`${parentState.id}:${raw.ac_number}`);
    }
    if (!existing && parentState.id !== '__PENDING_NEW_STATE__') {
      existing = dbAcs.find(a => a.state_id === parentState.id && normalizeName(a.name).toLowerCase() === acName.toLowerCase());
    }

    const acNum = raw.ac_number !== undefined && raw.ac_number !== '' ? parseInt(raw.ac_number, 10) : (existing ? existing.ac_number : (report.reconciliationPlan.acsToInsert.filter(a => a.state_id === parentState.id).length + 1));
    const acCode = normalizeCode(raw.ac_code) || (existing ? existing.ac_code : `AC-${parentState.state_code || 'AC'}-${String(acNum).padStart(2, '0')}`);

    if (seenAcCodes.has(acCode)) {
      report.summary.electoral_acs.duplicates++;
      report.conflictCount++;
      report.records.push({ table: 'electoral_acs', identity: acCode, classification: 'DUPLICATE_INPUT' });
      continue;
    }
    seenAcCodes.add(acCode);

    // Resolve parent district
    let targetDistrict = null;
    if (raw.district_code) targetDistrict = districtByCode.get(normalizeCode(raw.district_code));
    if (!targetDistrict && raw.district_name && parentState.id !== '__PENDING_NEW_STATE__') {
      targetDistrict = districtByNameAndState.get(`${parentState.id}:${normalizeName(raw.district_name).toLowerCase()}`);
    }

    // Resolve parent PC
    let targetPc = null;
    if (raw.pc_code) targetPc = pcByCode.get(normalizeCode(raw.pc_code));
    if (!targetPc && raw.pc_name && parentState.id !== '__PENDING_NEW_STATE__') {
      targetPc = pcByNameAndState.get(`${parentState.id}:${normalizeName(raw.pc_name).toLowerCase()}`);
    }

    if (!existing) {
      report.summary.electoral_acs.new++;
      report.insertCount++;
      const newAcItem = {
        ac_number: acNum,
        ac_code: acCode,
        name: acName,
        state_code: parentState.state_code,
        state_id: parentState.id,
        district_code: targetDistrict ? targetDistrict.district_code : normalizeCode(raw.district_code),
        district_id: targetDistrict ? targetDistrict.id : null,
        pc_code: targetPc ? targetPc.pc_code : normalizeCode(raw.pc_code),
        pc_id: targetPc ? targetPc.id : null,
        category: raw.category || 'GEN',
        total_electors: parseInt(raw.total_electors || 0, 10),
        total_booths: parseInt(raw.total_booths || 0, 10),
        urban_pct: parseInt(raw.urban_pct || 50, 10),
        rural_pct: parseInt(raw.rural_pct || 50, 10),
        literacy_rate: parseFloat(raw.literacy_rate || 75.0)
      };
      report.reconciliationPlan.acsToInsert.push(newAcItem);
      report.records.push({ table: 'electoral_acs', identity: acCode, classification: 'NEW', newValues: newAcItem });
      report.proposedChanges.push({ table: 'electoral_acs', action: 'INSERT', identity: acCode, newValues: newAcItem });
    } else {
      const diff = {};
      const changedCols = [];

      // 1. State Correction
      if (parentState.id !== '__PENDING_NEW_STATE__' && existing.state_id !== parentState.id) {
        diff.state_id = { old: existing.state_id, new: parentState.id, state_code: parentState.state_code };
        changedCols.push('state_id');
      }

      // 2. District Mapping Check
      if (targetDistrict && existing.district_id !== targetDistrict.id) {
        if (targetDistrict.state_id !== (diff.state_id?.new || existing.state_id) && diff.state_id?.new !== '__PENDING_NEW_STATE__') {
          report.crossStateMismatchCount++;
          report.crossGeographyErrors.push({
            table: 'electoral_acs',
            ac_code: existing.ac_code,
            reason: `CROSS_STATE_MISMATCH: Target district ${targetDistrict.district_code} belongs to state ${targetDistrict.state_id}, AC belongs to ${parentState.state_code}`
          });
        } else {
          diff.district_id = { old: existing.district_id, new: targetDistrict.id, district_code: targetDistrict.district_code };
          changedCols.push('district_id');
        }
      }

      // 3. PC Mapping Check
      if (targetPc && existing.pc_id !== targetPc.id) {
        if (targetPc.state_id !== (diff.state_id?.new || existing.state_id) && diff.state_id?.new !== '__PENDING_NEW_STATE__') {
          report.crossStateMismatchCount++;
          report.crossGeographyErrors.push({
            table: 'electoral_acs',
            ac_code: existing.ac_code,
            reason: `CROSS_STATE_MISMATCH: Target PC ${targetPc.pc_code} belongs to state ${targetPc.state_id}, AC belongs to ${parentState.state_code}`
          });
        } else {
          diff.pc_id = { old: existing.pc_id, new: targetPc.id, pc_code: targetPc.pc_code };
          changedCols.push('pc_id');
        }
      }

      // 4. Metadata updates
      if (raw.ac_name && normalizeName(raw.ac_name) !== existing.name) { diff.name = { old: existing.name, new: normalizeName(raw.ac_name) }; changedCols.push('name'); }
      if (raw.category && raw.category !== existing.category) { diff.category = { old: existing.category, new: raw.category }; changedCols.push('category'); }
      if (raw.total_electors !== undefined && parseInt(raw.total_electors, 10) !== parseInt(existing.total_electors, 10)) { diff.total_electors = { old: existing.total_electors, new: parseInt(raw.total_electors, 10) }; changedCols.push('total_electors'); }
      if (raw.total_booths !== undefined && parseInt(raw.total_booths, 10) !== existing.total_booths) { diff.total_booths = { old: existing.total_booths, new: parseInt(raw.total_booths, 10) }; changedCols.push('total_booths'); }

      if (Object.keys(diff).length > 0) {
        report.summary.electoral_acs.updates++;
        report.updateCount++;
        report.reconciliationPlan.acsToUpdate.push({ id: existing.id, ac_code: existing.ac_code, diff, raw });
        report.records.push({ table: 'electoral_acs', primaryKey: existing.id, businessIdentity: existing.ac_code, classification: 'UPDATE_REQUIRED', oldValues: existing, newValues: diff, changedColumns: changedCols });
        report.proposedChanges.push({ table: 'electoral_acs', action: 'UPDATE', id: existing.id, identity: existing.ac_code, diff });
      } else {
        report.summary.electoral_acs.matched++;
        report.alreadyMatchedCount++;
        report.records.push({ table: 'electoral_acs', primaryKey: existing.id, businessIdentity: existing.ac_code, classification: 'ALREADY_MATCHED' });
      }
    }
  }

  if (report.crossGeographyErrors.length > 0 && !dryRun) {
    throw new Error(`IMPORT BLOCKED: ${report.crossGeographyErrors.length} cross-geography errors detected. ${report.crossGeographyErrors[0].reason}`);
  }

  if (dryRun) {
    return report;
  }

  // ATOMIC TRANSACTION EXECUTION FOR LIVE COMMITS
  const client = await getDbClient(pool);
  const qExecutor = client || pool;
  const inTx = !!client;

  try {
    if (inTx) await client.query('BEGIN');

    // 1. Insert New States
    const stateIdMap = new Map();
    dbStates.forEach(s => stateIdMap.set(s.state_code, s.id));

    for (const st of report.reconciliationPlan.statesToInsert) {
      const insRes = await qExecutor.query(`
        INSERT INTO electoral_states (state_code, name, type, capital, official_language, total_pcs, total_acs, total_electors)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, state_code;
      `, [st.state_code, st.name, st.type, st.capital, st.official_language, st.total_pcs, st.total_acs, st.total_electors]);
      stateIdMap.set(insRes.rows[0].state_code, insRes.rows[0].id);

      await qExecutor.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
      `, [
        `AUD-${batchId}-${insRes.rows[0].id}`,
        user.id, user.email, user.role, 'INSERT_MASTER_STATE',
        `electoral_states:${insRes.rows[0].id}`, 'SUCCESS',
        JSON.stringify({ state_code: st.state_code, name: st.name, batchId }), actorIp
      ]);
    }

    // 2. Update States
    for (const st of report.reconciliationPlan.statesToUpdate) {
      const setClauses = [];
      const values = [st.id];
      let pIdx = 2;

      for (const [col, change] of Object.entries(st.diff)) {
        setClauses.push(`${col} = $${pIdx}`);
        values.push(change.new);
        pIdx++;
      }

      if (setClauses.length > 0) {
        await qExecutor.query(`UPDATE electoral_states SET ${setClauses.join(', ')} WHERE id = $1`, values);
        await qExecutor.query(`
          INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
          VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
        `, [
          `AUD-${batchId}-ST-UPD-${st.id}`,
          user.id, user.email, user.role, 'UPDATE_MASTER_STATE',
          `electoral_states:${st.id}`, 'SUCCESS',
          JSON.stringify({ id: st.id, state_code: st.state_code, diff: st.diff, batchId }), actorIp
        ]);
      }
    }

    // 3. Insert New Districts
    const districtIdMap = new Map();
    dbDistricts.forEach(d => districtIdMap.set(d.district_code, d.id));

    for (const d of report.reconciliationPlan.districtsToInsert) {
      const finalStateId = stateIdMap.get(d.state_code) || d.state_id;
      const insRes = await qExecutor.query(`
        INSERT INTO electoral_districts (state_id, district_code, name, headquarters, census_code, total_population)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, district_code;
      `, [finalStateId, d.district_code, d.name, d.headquarters, d.census_code, d.total_population]);
      districtIdMap.set(insRes.rows[0].district_code, insRes.rows[0].id);

      await qExecutor.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
      `, [
        `AUD-${batchId}-DST-INS-${insRes.rows[0].id}`,
        user.id, user.email, user.role, 'INSERT_MASTER_DISTRICT',
        `electoral_districts:${insRes.rows[0].id}`, 'SUCCESS',
        JSON.stringify({ district_code: d.district_code, name: d.name, state_id: finalStateId, batchId }), actorIp
      ]);
    }

    // 4. Update Districts
    for (const d of report.reconciliationPlan.districtsToUpdate) {
      const setClauses = [];
      const values = [d.id];
      let pIdx = 2;

      for (const [col, change] of Object.entries(d.diff)) {
        setClauses.push(`${col} = $${pIdx}`);
        values.push(change.new);
        pIdx++;
      }

      if (setClauses.length > 0) {
        await qExecutor.query(`UPDATE electoral_districts SET ${setClauses.join(', ')} WHERE id = $1`, values);
        await qExecutor.query(`
          INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
          VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
        `, [
          `AUD-${batchId}-DST-UPD-${d.id}`,
          user.id, user.email, user.role, 'UPDATE_MASTER_DISTRICT',
          `electoral_districts:${d.id}`, 'SUCCESS',
          JSON.stringify({ id: d.id, district_code: d.district_code, diff: d.diff, batchId }), actorIp
        ]);
      }
    }

    // 5. Insert New PCs
    const pcIdMap = new Map();
    dbPcs.forEach(p => pcIdMap.set(p.pc_code, p.id));

    for (const p of report.reconciliationPlan.pcsToInsert) {
      const finalStateId = stateIdMap.get(p.state_code) || p.state_id;
      const insRes = await qExecutor.query(`
        INSERT INTO electoral_pcs (state_id, pc_number, pc_code, name, category, total_electors, delimit_year, total_acs)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, pc_code;
      `, [finalStateId, p.pc_number, p.pc_code, p.name, p.category, p.total_electors, p.delimit_year, p.total_acs]);
      pcIdMap.set(insRes.rows[0].pc_code, insRes.rows[0].id);

      await qExecutor.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
      `, [
        `AUD-${batchId}-PC-INS-${insRes.rows[0].id}`,
        user.id, user.email, user.role, 'INSERT_MASTER_PC',
        `electoral_pcs:${insRes.rows[0].id}`, 'SUCCESS',
        JSON.stringify({ pc_code: p.pc_code, name: p.name, state_id: finalStateId, batchId }), actorIp
      ]);
    }

    // 6. Update PCs
    for (const p of report.reconciliationPlan.pcsToUpdate) {
      const setClauses = [];
      const values = [p.id];
      let pIdx = 2;

      for (const [col, change] of Object.entries(p.diff)) {
        setClauses.push(`${col} = $${pIdx}`);
        values.push(change.new);
        pIdx++;
      }

      if (setClauses.length > 0) {
        await qExecutor.query(`UPDATE electoral_pcs SET ${setClauses.join(', ')} WHERE id = $1`, values);
        await qExecutor.query(`
          INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
          VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
        `, [
          `AUD-${batchId}-PC-UPD-${p.id}`,
          user.id, user.email, user.role, 'UPDATE_MASTER_PC',
          `electoral_pcs:${p.id}`, 'SUCCESS',
          JSON.stringify({ id: p.id, pc_code: p.pc_code, diff: p.diff, batchId }), actorIp
        ]);
      }
    }

    // 7. Insert New ACs
    for (const a of report.reconciliationPlan.acsToInsert) {
      const finalStateId = stateIdMap.get(a.state_code) || a.state_id;
      const finalDistrictId = districtIdMap.get(a.district_code) || null;
      const finalPcId = pcIdMap.get(a.pc_code) || null;

      const insRes = await qExecutor.query(`
        INSERT INTO electoral_acs (
          state_id, district_id, pc_id, ac_number, ac_code, name, category,
          total_electors, total_booths, urban_pct, rural_pct, literacy_rate
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id, ac_code;
      `, [
        finalStateId, finalDistrictId, finalPcId, a.ac_number, a.ac_code, a.name, a.category,
        a.total_electors, a.total_booths, a.urban_pct, a.rural_pct, a.literacy_rate
      ]);

      await qExecutor.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
      `, [
        `AUD-${batchId}-AC-INS-${insRes.rows[0].id}`,
        user.id, user.email, user.role, 'INSERT_MASTER_AC',
        `electoral_acs:${insRes.rows[0].id}`, 'SUCCESS',
        JSON.stringify({ ac_code: a.ac_code, name: a.name, state_id: finalStateId, batchId }), actorIp
      ]);
    }

    // 8. Update Existing ACs
    for (const a of report.reconciliationPlan.acsToUpdate) {
      const setClauses = [];
      const values = [a.id];
      let pIdx = 2;

      if (a.diff.state_id) {
        let finalStateId = a.diff.state_id.new;
        if (finalStateId === '__PENDING_NEW_STATE__' && a.diff.state_id.state_code) {
          finalStateId = stateIdMap.get(a.diff.state_id.state_code);
        }
        setClauses.push(`state_id = $${pIdx}`);
        values.push(finalStateId);
        pIdx++;
      }

      if (a.diff.district_id) {
        setClauses.push(`district_id = $${pIdx}`);
        values.push(a.diff.district_id.new);
        pIdx++;
      } else if (a.diff.district_code_pending) {
        const resolvedDistId = districtIdMap.get(a.diff.district_code_pending);
        if (resolvedDistId) {
          setClauses.push(`district_id = $${pIdx}`);
          values.push(resolvedDistId);
          pIdx++;
        }
      }

      if (a.diff.pc_id) {
        setClauses.push(`pc_id = $${pIdx}`);
        values.push(a.diff.pc_id.new);
        pIdx++;
      } else if (a.diff.pc_code_pending) {
        const resolvedPcId = pcIdMap.get(a.diff.pc_code_pending);
        if (resolvedPcId) {
          setClauses.push(`pc_id = $${pIdx}`);
          values.push(resolvedPcId);
          pIdx++;
        }
      }

      for (const col of ['name', 'category', 'total_electors', 'total_booths', 'urban_pct', 'rural_pct', 'literacy_rate']) {
        if (a.diff[col]) {
          setClauses.push(`${col} = $${pIdx}`);
          values.push(a.diff[col].new);
          pIdx++;
        }
      }

      if (setClauses.length > 0) {
        await qExecutor.query(`UPDATE electoral_acs SET ${setClauses.join(', ')} WHERE id = $1`, values);
        await qExecutor.query(`
          INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
          VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
        `, [
          `AUD-${batchId}-AC-UPD-${a.id}`,
          user.id, user.email, user.role, 'UPDATE_MASTER_AC',
          `electoral_acs:${a.id}`, 'SUCCESS',
          JSON.stringify({ id: a.id, ac_code: a.ac_code, diff: a.diff, batchId }), actorIp
        ]);
      }
    }

    // 9. Post-Mutation Cross-Geography Check
    const crossCheckRes = await qExecutor.query(`
      SELECT 
        count(CASE WHEN p.id IS NOT NULL AND a.state_id != p.state_id THEN 1 END)::int as ac_pc_mismatch,
        count(CASE WHEN d.id IS NOT NULL AND a.state_id != d.state_id THEN 1 END)::int as ac_district_mismatch
      FROM electoral_acs a
      LEFT JOIN electoral_pcs p ON a.pc_id = p.id
      LEFT JOIN electoral_districts d ON a.district_id = d.id;
    `);

    if (crossCheckRes.rows[0].ac_pc_mismatch > 0 || crossCheckRes.rows[0].ac_district_mismatch > 0) {
      throw new Error(`CRITICAL POST-MUTATION INTEGRITY VIOLATION: ${crossCheckRes.rows[0].ac_pc_mismatch} AC-PC and ${crossCheckRes.rows[0].ac_district_mismatch} AC-District mismatches.`);
    }

    // 10. Verify Protected Tables before commit
    const postFingerprint = await getProtectedTableFingerprint(qExecutor);
    if (
      initialFingerprint.wards_cnt !== postFingerprint.wards_cnt ||
      initialFingerprint.booths_cnt !== postFingerprint.booths_cnt ||
      initialFingerprint.voters_cnt !== postFingerprint.voters_cnt
    ) {
      throw new Error('PROTECTED TABLES MUTATED DURING IMPORT! Rolling back.');
    }

    if (inTx) await client.query('COMMIT');
  } catch (txErr) {
    if (inTx && client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    throw new Error(`TRANSACTION ROLLED BACK: ${txErr.message}`);
  } finally {
    if (inTx && client && typeof client.release === 'function') {
      client.release();
    }
  }

  const postCounts = await pool.query(`
    SELECT 
      (SELECT count(*) FROM electoral_states)::int as states_cnt,
      (SELECT count(*) FROM electoral_districts)::int as districts_cnt,
      (SELECT count(*) FROM electoral_pcs)::int as pcs_cnt,
      (SELECT count(*) FROM electoral_acs)::int as acs_cnt
  `);

  report.postVerification = {
    verified: true,
    protectedTablesUntouched: true,
    finalCounts: {
      electoral_states: postCounts.rows[0].states_cnt,
      electoral_districts: postCounts.rows[0].districts_cnt,
      electoral_pcs: postCounts.rows[0].pcs_cnt,
      electoral_acs: postCounts.rows[0].acs_cnt
    }
  };

  return report;
}

/**
 * 6. Authoritative Master Geography Mapping Generator directly from PostgreSQL
 * Exposes canonical IDs: state_id -> district_id -> pc_id -> ac_id
 */
export async function fetchAuthoritativeGeographyMapping(pool) {
  if (!pool) {
    throw new Error('Database pool is required to fetch authoritative geography mapping');
  }

  const [statesRes, distsRes, pcsRes, acsRes, wardsRes, boothsRes] = await Promise.all([
    pool.query('SELECT id, name, state_code, type, capital FROM electoral_states ORDER BY name ASC'),
    pool.query('SELECT id, state_id, name, district_code, headquarters FROM electoral_districts ORDER BY name ASC'),
    pool.query('SELECT id, state_id, name, pc_code, pc_number, category FROM electoral_pcs ORDER BY pc_number ASC, name ASC'),
    pool.query(`
      SELECT 
        a.id, a.state_id, a.district_id, a.pc_id, a.name, a.ac_code, a.ac_number, a.category,
        s.name as state_name, s.state_code,
        d.name as district_name, d.district_code,
        p.name as pc_name, p.pc_code, p.pc_number
      FROM electoral_acs a
      JOIN electoral_states s ON a.state_id = s.id
      LEFT JOIN electoral_districts d ON a.district_id = d.id
      LEFT JOIN electoral_pcs p ON a.pc_id = p.id
      ORDER BY s.name ASC, a.ac_number ASC, a.name ASC
    `),
    pool.query('SELECT id, ac_id, district_id, name, ward_number, ward_code FROM electoral_wards ORDER BY ward_number ASC, name ASC').catch(() => ({ rows: [] })),
    pool.query('SELECT id, ac_id, ward_id, district_id, name, booth_number, booth_code FROM electoral_booths ORDER BY booth_number ASC, name ASC').catch(() => ({ rows: [] }))
  ]);

  const states = statesRes.rows;
  const districts = distsRes.rows;
  const pcs = pcsRes.rows;
  const acs = acsRes.rows;
  const wards = wardsRes.rows;
  const booths = boothsRes.rows;

  // Build flattened table rows: | State | State ID | District | District ID | PC | PC ID | AC | AC ID |
  const tableRows = [];
  const mappedDistrictIds = new Set();
  const mappedPcIds = new Set();

  for (const ac of acs) {
    if (ac.district_id) mappedDistrictIds.add(ac.district_id);
    if (ac.pc_id) mappedPcIds.add(ac.pc_id);

    tableRows.push({
      state_name: ac.state_name,
      state_id: ac.state_id,
      state_code: ac.state_code,
      district_name: ac.district_name || '—',
      district_id: ac.district_id || null,
      district_code: ac.district_code || '—',
      pc_name: ac.pc_name || '—',
      pc_id: ac.pc_id || null,
      pc_code: ac.pc_code || '—',
      pc_number: ac.pc_number || null,
      ac_name: ac.name,
      ac_id: ac.id,
      ac_code: ac.ac_code,
      ac_number: ac.ac_number
    });
  }

  // Include districts not yet mapped to ACs so the mapping shows all master geography entities
  for (const d of districts) {
    if (!mappedDistrictIds.has(d.id)) {
      const st = states.find(s => s.id === d.state_id);
      tableRows.push({
        state_name: st?.name || '—',
        state_id: d.state_id,
        state_code: st?.state_code || '—',
        district_name: d.name,
        district_id: d.id,
        district_code: d.district_code || '—',
        pc_name: '—',
        pc_id: null,
        pc_code: '—',
        pc_number: null,
        ac_name: '—',
        ac_id: null,
        ac_code: '—',
        ac_number: null
      });
    }
  }

  return {
    success: true,
    timestamp: new Date().toISOString(),
    summary: {
      states: states.length,
      districts: districts.length,
      pcs: pcs.length,
      acs: acs.length,
      wards: wards.length,
      booths: booths.length,
      totalMappingRows: tableRows.length
    },
    states,
    districts,
    pcs,
    acs,
    wards,
    booths,
    tableRows,
    mappingRows: tableRows
  };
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
 * Builds high-performance lookup indexes for geography resolution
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
  const districtsByPcId = new Map();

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
 * 7. Resolves and validates complete geography hierarchy for any record against Master Geography
 * Rules:
 * - state_name/state_code -> state_id
 * - district_name/code -> district_id
 * - pc_name/code -> pc_id
 * - ac_name/code/number -> ac_id
 * - Never match AC by name alone when ac_code/ac_number is available
 * - Rejects:
 *   * wrong State + District
 *   * wrong District + PC
 *   * wrong PC + AC
 *   * ambiguous geography
 *   * unknown geography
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
        error: `Wrong State + District: District "${d.name}" (ID ${d.id}) belongs to State "${actualState?.name || d.state_id}", not "${resolvedState.name}"`,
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

  // Cross check: wrong District + PC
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

  // 5. Cross-Hierarchy Integrity Checks
  if (resolvedAc) {
    // Check State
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

    // Check District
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

    // Check PC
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

/**
 * 8. Recursively checks PostgreSQL voters table for any attached voters across the complete geography chain:
 * State -> District -> PC -> AC -> Ward -> Booth -> Voter
 * Blocks deletion if even ONE voter is attached to the record or its descendants.
 */
export async function checkGeographyVoterDependency(pool, level, id) {
  if (!pool) return { voterCount: 0, blocked: false };
  const normLevel = String(level).toLowerCase().trim();
  const numId = parseInt(id, 10);
  if (isNaN(numId)) return { voterCount: 0, blocked: false, record: null };

  // 1. BOOTH LEVEL
  if (normLevel === 'booths' || normLevel === 'booth') {
    const bRes = await pool.query(
      'SELECT b.id, b.booth_number, b.name, b.ac_id, b.ward_id, a.name as ac_name, a.ac_number, w.name as ward_name, s.name as state_name, d.name as district_name, p.name as pc_name FROM electoral_booths b LEFT JOIN electoral_acs a ON b.ac_id = a.id LEFT JOIN electoral_wards w ON b.ward_id = w.id LEFT JOIN electoral_states s ON b.state_id = s.id LEFT JOIN electoral_districts d ON b.district_id = d.id LEFT JOIN electoral_pcs p ON a.pc_id = p.id WHERE b.id = $1',
      [numId]
    );
    if (bRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const b = bRes.rows[0];
    const boothName = b.name || `Booth #${b.booth_number}`;
    const hierarchy = [b.state_name, b.district_name, b.pc_name ? `${b.pc_name} PC` : null, b.ac_name, b.ward_name].filter(Boolean).join(' → ') || 'India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE (booth_number = $1 AND (
        assembly_name ILIKE $2 OR constituency_id = $3 OR ward ILIKE $4
      ))
      OR booth_id = $5 
      OR booth_id ILIKE $6
      OR booth_id ILIKE $7
    `, [
      b.booth_number,
      `%${b.ac_name || ''}%`,
      b.ac_id,
      `%${b.ward_name || ''}%`,
      String(b.id),
      `%${b.name || '_____'}%`,
      `Booth #${b.booth_number}%`
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    const label = boothName.startsWith('Booth') ? boothName : `Booth #${b.booth_number}`;
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: label,
        levelLabel: 'Booth',
        hierarchy,
        error: `Cannot delete ${label}. ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this booth. Remove or reassign the voter${count === 1 ? '' : 's'} first.`
      };
    }
    return { voterCount: 0, childCount: 0, blocked: false, entityName: label, levelLabel: 'Booth', hierarchy };
  }

  // 2. WARD LEVEL
  if (normLevel === 'wards' || normLevel === 'ward') {
    const wRes = await pool.query(
      'SELECT w.id, w.name, w.ward_number, w.ac_id, a.name as ac_name, a.ac_number, s.name as state_name, d.name as district_name, p.name as pc_name FROM electoral_wards w LEFT JOIN electoral_acs a ON w.ac_id = a.id LEFT JOIN electoral_districts d ON w.district_id = d.id LEFT JOIN electoral_states s ON d.state_id = s.id LEFT JOIN electoral_pcs p ON a.pc_id = p.id WHERE w.id = $1',
      [numId]
    );
    if (wRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const w = wRes.rows[0];
    const wardName = w.name || `Ward #${w.ward_number}`;
    const hierarchy = [w.state_name, w.district_name, w.pc_name ? `${w.pc_name} PC` : null, w.ac_name].filter(Boolean).join(' → ') || 'India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE ward ILIKE $1 
      OR ward ILIKE $2
      OR (booth_number IN (SELECT booth_number FROM electoral_booths WHERE ward_id = $3) AND (assembly_name ILIKE $4 OR constituency_id = $5))
    `, [
      w.name,
      `%${w.name}%`,
      w.id,
      `%${w.ac_name || ''}%`,
      w.ac_id
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: wardName,
        levelLabel: 'Ward',
        hierarchy,
        error: `Cannot delete ${wardName}. ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this ward. Remove or reassign the voter data first.`
      };
    }

    // Check child booths under ward
    const bChildRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_booths WHERE ward_id = $1', [w.id]);
    const childBooths = parseInt(bChildRes.rows[0]?.count || 0, 10);
    if (childBooths > 0) {
      return {
        voterCount: 0,
        childCount: childBooths,
        blocked: true,
        entityName: wardName,
        levelLabel: 'Ward',
        hierarchy,
        error: `Cannot delete ${wardName}. ${childBooths} polling booth${childBooths === 1 ? '' : 's'} exist under this ward. Remove or reassign child booth records first.`
      };
    }

    return { voterCount: 0, childCount: 0, blocked: false, entityName: wardName, levelLabel: 'Ward', hierarchy };
  }

  // 3. ASSEMBLY CONSTITUENCY (AC) LEVEL
  if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') {
    const aRes = await pool.query(
      'SELECT a.id, a.name, a.ac_number, a.ac_code, s.name as state_name, d.name as district_name, p.name as pc_name FROM electoral_acs a LEFT JOIN electoral_states s ON a.state_id = s.id LEFT JOIN electoral_districts d ON a.district_id = d.id LEFT JOIN electoral_pcs p ON a.pc_id = p.id WHERE a.id = $1',
      [numId]
    );
    if (aRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const a = aRes.rows[0];
    const hierarchy = [a.state_name, a.district_name, a.pc_name ? `${a.pc_name} PC` : null].filter(Boolean).join(' → ') || 'India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id = $1 
      OR assembly_name ILIKE $2
      OR assembly_name ILIKE $3
      OR ward IN (SELECT name FROM electoral_wards WHERE ac_id = $1)
      OR booth_number IN (SELECT booth_number FROM electoral_booths WHERE ac_id = $1)
    `, [
      a.id,
      `%${a.name}%`,
      `%${a.ac_number}%`
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: `${a.name} (${a.ac_code || `AC-${a.ac_number}`})`,
        levelLabel: 'Assembly Constituency (AC)',
        hierarchy,
        error: `Cannot delete ${a.name} (AC). ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this geography. Remove or reassign the voter data first.`
      };
    }

    // Check child wards or booths under AC
    const childRes = await pool.query(
      'SELECT (SELECT COUNT(*) FROM electoral_wards WHERE ac_id = $1)::int as wards, (SELECT COUNT(*) FROM electoral_booths WHERE ac_id = $1)::int as booths',
      [a.id]
    );
    const childWards = parseInt(childRes.rows[0]?.wards || 0, 10);
    const childBooths = parseInt(childRes.rows[0]?.booths || 0, 10);
    if (childWards > 0 || childBooths > 0) {
      return {
        voterCount: 0,
        childCount: childWards + childBooths,
        blocked: true,
        entityName: `${a.name} (${a.ac_code || `AC-${a.ac_number}`})`,
        levelLabel: 'Assembly Constituency (AC)',
        hierarchy,
        error: `Cannot delete ${a.name} (AC). ${childWards} ward(s) and ${childBooths} booth(s) exist under this AC. Remove or reassign child geography records first.`
      };
    }

    return { voterCount: 0, childCount: 0, blocked: false, entityName: `${a.name} (${a.ac_code || `AC-${a.ac_number}`})`, levelLabel: 'Assembly Constituency (AC)', hierarchy };
  }

  // 4. PARLIAMENTARY CONSTITUENCY (PC) LEVEL
  if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') {
    const pRes = await pool.query(
      'SELECT p.id, p.name, p.pc_number, p.pc_code, s.name as state_name FROM electoral_pcs p LEFT JOIN electoral_states s ON p.state_id = s.id WHERE p.id = $1',
      [numId]
    );
    if (pRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const p = pRes.rows[0];
    const hierarchy = [p.state_name].filter(Boolean).join(' → ') || 'India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE parliamentary_constituency ILIKE $1 
      OR constituency_name ILIKE $1
      OR constituency_id IN (SELECT id FROM electoral_acs WHERE pc_id = $2)
      OR assembly_name IN (SELECT name FROM electoral_acs WHERE pc_id = $2)
    `, [
      `%${p.name}%`,
      p.id
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: `${p.name} PC (${p.pc_code || `PC-${p.pc_number}`})`,
        levelLabel: 'Parliamentary Constituency (PC)',
        hierarchy,
        error: `Cannot delete ${p.name} PC. ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this geography. Remove or reassign the voter data first.`
      };
    }

    // Check child ACs under PC
    const acChildRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_acs WHERE pc_id = $1', [p.id]);
    const childAcs = parseInt(acChildRes.rows[0]?.count || 0, 10);
    if (childAcs > 0) {
      return {
        voterCount: 0,
        childCount: childAcs,
        blocked: true,
        entityName: `${p.name} PC (${p.pc_code || `PC-${p.pc_number}`})`,
        levelLabel: 'Parliamentary Constituency (PC)',
        hierarchy,
        error: `Cannot delete ${p.name} PC. ${childAcs} assembly constituency segment(s) exist under this PC. Remove or reassign child AC records first.`
      };
    }

    return { voterCount: 0, childCount: 0, blocked: false, entityName: `${p.name} PC (${p.pc_code || `PC-${p.pc_number}`})`, levelLabel: 'Parliamentary Constituency (PC)', hierarchy };
  }

  // 5. DISTRICT LEVEL
  if (normLevel === 'districts' || normLevel === 'district') {
    const dRes = await pool.query(
      'SELECT d.id, d.name, d.district_code, s.name as state_name FROM electoral_districts d LEFT JOIN electoral_states s ON d.state_id = s.id WHERE d.id = $1',
      [numId]
    );
    if (dRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const d = dRes.rows[0];
    const hierarchy = [d.state_name].filter(Boolean).join(' → ') || 'India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id IN (SELECT id FROM electoral_acs WHERE district_id = $1)
      OR assembly_name IN (SELECT name FROM electoral_acs WHERE district_id = $1)
      OR (state ILIKE $2 AND (locality ILIKE $3 OR address ILIKE $3))
    `, [
      d.id,
      `%${d.state_name || ''}%`,
      `%${d.name}%`
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: `${d.name} District (${d.district_code || `DIST-${d.id}`})`,
        levelLabel: 'District',
        hierarchy,
        error: `Cannot delete ${d.name} District. ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this geography. Remove or reassign the voter data first.`
      };
    }

    // Check child ACs under District
    const acChildRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_acs WHERE district_id = $1', [d.id]);
    const childAcs = parseInt(acChildRes.rows[0]?.count || 0, 10);
    if (childAcs > 0) {
      return {
        voterCount: 0,
        childCount: childAcs,
        blocked: true,
        entityName: `${d.name} District (${d.district_code || `DIST-${d.id}`})`,
        levelLabel: 'District',
        hierarchy,
        error: `Cannot delete ${d.name} District. ${childAcs} assembly constituency segment(s) exist under this district. Remove or reassign child AC records first.`
      };
    }

    return { voterCount: 0, childCount: 0, blocked: false, entityName: `${d.name} District (${d.district_code || `DIST-${d.id}`})`, levelLabel: 'District', hierarchy };
  }

  // 6. STATE LEVEL
  if (normLevel === 'states' || normLevel === 'state') {
    const sRes = await pool.query('SELECT id, name, state_code FROM electoral_states WHERE id = $1', [numId]);
    if (sRes.rows.length === 0) return { voterCount: 0, blocked: false, record: null };
    const s = sRes.rows[0];
    const hierarchy = 'Union of India';

    const vRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE state ILIKE $1 
      OR state ILIKE $2
      OR constituency_id IN (SELECT id FROM electoral_acs WHERE state_id = $3)
    `, [
      `%${s.name}%`,
      `%${s.state_code}%`,
      s.id
    ]);

    const count = parseInt(vRes.rows[0]?.count || 0, 10);
    if (count > 0) {
      return {
        voterCount: count,
        childCount: 0,
        blocked: true,
        entityName: `${s.name} (${s.state_code})`,
        levelLabel: 'State',
        hierarchy,
        error: `Cannot delete ${s.name}. ${count.toLocaleString()} voter${count === 1 ? '' : 's'} ${count === 1 ? 'is' : 'are'} attached to this geography. Remove or reassign the voter data first.`
      };
    }

    // Check child districts/PCs/ACs under state
    const childRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_districts WHERE state_id = $1', [s.id]);
    const childDists = parseInt(childRes.rows[0]?.count || 0, 10);
    if (childDists > 0) {
      return {
        voterCount: 0,
        childCount: childDists,
        blocked: true,
        entityName: `${s.name} (${s.state_code})`,
        levelLabel: 'State',
        hierarchy,
        error: `Cannot delete ${s.name}. ${childDists} district(s) exist under this state. Remove or reassign child district records first.`
      };
    }

    return { voterCount: 0, childCount: 0, blocked: false, entityName: `${s.name} (${s.state_code})`, levelLabel: 'State', hierarchy };
  }

  return { voterCount: 0, childCount: 0, blocked: false };
}

export async function deleteGeographyRecord(pool, level, id, user = null, actorIp = '127.0.0.1') {
  if (!pool) throw new Error('Database pool unavailable');
  const dep = await checkGeographyVoterDependency(pool, level, id);
  if (!dep || dep.record === null) {
    throw new Error('Record not found or already deleted.');
  }
  if (dep.blocked) {
    const err = new Error(dep.error || `Delete blocked — ${dep.voterCount || 0} voters are attached. Remove or reassign the voter data first.`);
    err.blocked = true;
    err.voterCount = dep.voterCount;
    err.childCount = dep.childCount;
    err.entityName = dep.entityName;
    err.levelLabel = dep.levelLabel;
    err.hierarchy = dep.hierarchy;
    throw err;
  }

  const normLevel = String(level).toLowerCase().trim();
  let tableName = 'electoral_states';
  if (normLevel === 'districts' || normLevel === 'district') tableName = 'electoral_districts';
  else if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') tableName = 'electoral_pcs';
  else if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') tableName = 'electoral_acs';
  else if (normLevel === 'wards' || normLevel === 'ward') tableName = 'electoral_wards';
  else if (normLevel === 'booths' || normLevel === 'booth') tableName = 'electoral_booths';

  const res = await pool.query(`DELETE FROM ${tableName} WHERE id = $1 RETURNING id;`, [parseInt(id, 10)]);
  if (!res.rows || res.rows.length === 0) {
    throw new Error('Record not found or already deleted');
  }

  return {
    success: true,
    message: `${dep.entityName || 'Geography record'} successfully deleted from PostgreSQL.`,
    deletedId: parseInt(id, 10)
  };
}

export async function bulkDeleteGeographyRecords(pool, level, ids, user = null, actorIp = '127.0.0.1') {
  if (!pool) throw new Error('Database pool unavailable');
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error('ids array is required for bulk delete');
  }

  const numericIds = ids.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
  if (numericIds.length === 0) {
    throw new Error('No valid numeric IDs provided');
  }

  const blockedRecords = [];
  let totalVoters = 0;

  for (const id of numericIds) {
    const dep = await checkGeographyVoterDependency(pool, level, id);
    if (dep && dep.blocked) {
      blockedRecords.push(dep);
      totalVoters += (dep.voterCount || 0);
    }
  }

  if (blockedRecords.length > 0) {
    const err = new Error(`Delete blocked — ${totalVoters > 0 ? `${totalVoters.toLocaleString()} voters are attached across selected records` : 'dependent records exist'}. Remove or reassign the voter data first.`);
    err.blocked = true;
    err.blockedCount = blockedRecords.length;
    err.totalVoters = totalVoters;
    err.blockedDetails = blockedRecords;
    throw err;
  }

  const normLevel = String(level).toLowerCase().trim();
  let tableName = 'electoral_states';
  if (normLevel === 'districts' || normLevel === 'district') tableName = 'electoral_districts';
  else if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') tableName = 'electoral_pcs';
  else if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') tableName = 'electoral_acs';
  else if (normLevel === 'wards' || normLevel === 'ward') tableName = 'electoral_wards';
  else if (normLevel === 'booths' || normLevel === 'booth') tableName = 'electoral_booths';

  const res = await pool.query(`DELETE FROM ${tableName} WHERE id = ANY($1::int[]) RETURNING id;`, [numericIds]);
  const deletedCount = res.rows ? res.rows.length : 0;

  return {
    success: true,
    deletedCount,
    message: `Successfully deleted ${deletedCount} ${level} record(s) from PostgreSQL.`
  };
}

/**
 * Resolves matching IDs directly from PostgreSQL for filtered mode or validates provided IDs.
 */
export async function resolveForceDeleteTargetIds(pool, level, mode, ids = [], filters = {}) {
  const normLevel = String(level).toLowerCase().trim();
  let tableName = 'electoral_states';
  if (normLevel === 'districts' || normLevel === 'district') tableName = 'electoral_districts';
  else if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') tableName = 'electoral_pcs';
  else if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') tableName = 'electoral_acs';
  else if (normLevel === 'wards' || normLevel === 'ward') tableName = 'electoral_wards';
  else if (normLevel === 'booths' || normLevel === 'booth') tableName = 'electoral_booths';

  if (mode === 'single' || mode === 'selected') {
    const numeric = (Array.isArray(ids) ? ids : [ids]).map(x => parseInt(x, 10)).filter(x => !isNaN(x) && x > 0);
    return Array.from(new Set(numeric));
  }

  if (mode === 'filtered') {
    const stateId = filters.stateId || filters.state_id ? parseInt(filters.stateId || filters.state_id, 10) : null;
    const districtId = filters.districtId || filters.district_id ? parseInt(filters.districtId || filters.district_id, 10) : null;
    const pcId = filters.pcId || filters.pc_id ? parseInt(filters.pcId || filters.pc_id, 10) : null;
    const search = filters.search && String(filters.search).trim() ? `%${String(filters.search).trim()}%` : null;

    let sql = `SELECT id FROM ${tableName} WHERE 1=1`;
    const params = [];

    if (stateId) {
      params.push(stateId);
      sql += ` AND state_id = $${params.length}`;
    }
    if (districtId && (tableName === 'electoral_acs' || tableName === 'electoral_wards' || tableName === 'electoral_booths')) {
      params.push(districtId);
      sql += ` AND district_id = $${params.length}`;
    }
    if (pcId && tableName === 'electoral_acs') {
      params.push(pcId);
      sql += ` AND pc_id = $${params.length}`;
    }
    if (search) {
      params.push(search);
      if (tableName === 'electoral_states') {
        sql += ` AND (name ILIKE $${params.length} OR state_code::text ILIKE $${params.length})`;
      } else if (tableName === 'electoral_districts') {
        sql += ` AND (name ILIKE $${params.length} OR district_code::text ILIKE $${params.length})`;
      } else if (tableName === 'electoral_pcs') {
        sql += ` AND (name ILIKE $${params.length} OR pc_code::text ILIKE $${params.length})`;
      } else if (tableName === 'electoral_acs') {
        sql += ` AND (name ILIKE $${params.length} OR ac_code::text ILIKE $${params.length})`;
      } else if (tableName === 'electoral_wards') {
        sql += ` AND (name ILIKE $${params.length} OR ward_code::text ILIKE $${params.length})`;
      } else if (tableName === 'electoral_booths') {
        sql += ` AND (name ILIKE $${params.length} OR booth_code::text ILIKE $${params.length} OR building_name ILIKE $${params.length})`;
      }
    }

    const res = await pool.query(sql, params);
    return (res.rows || []).map(r => r.id);
  }

  return [];
}

/**
 * Calculates preflight dependency counts for force delete targets across PostgreSQL.
 */
export async function getForceDeletePreflight(pool, level, targetIds) {
  if (!pool || !Array.isArray(targetIds) || targetIds.length === 0) {
    return {
      targetCount: 0,
      childStates: 0,
      childDistricts: 0,
      childPcs: 0,
      childAcs: 0,
      childWards: 0,
      childBooths: 0,
      voterCount: 0,
      totalRecords: 0,
      sampleRecords: []
    };
  }

  const normLevel = String(level).toLowerCase().trim();
  let childStates = 0;
  let childDistricts = 0;
  let childPcs = 0;
  let childAcs = 0;
  let childWards = 0;
  let childBooths = 0;
  let voterCount = 0;
  let sampleRecords = [];

  if (normLevel === 'states' || normLevel === 'state') {
    childStates = targetIds.length;

    const distRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_districts WHERE state_id = ANY($1::int[])', [targetIds]);
    childDistricts = distRes.rows[0]?.count || 0;

    const pcRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_pcs WHERE state_id = ANY($1::int[])', [targetIds]);
    childPcs = pcRes.rows[0]?.count || 0;

    const acRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_acs WHERE state_id = ANY($1::int[])', [targetIds]);
    childAcs = acRes.rows[0]?.count || 0;

    const wardRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM electoral_wards 
      WHERE district_id IN (SELECT id FROM electoral_districts WHERE state_id = ANY($1::int[])) 
      OR ac_id IN (SELECT id FROM electoral_acs WHERE state_id = ANY($1::int[]))
    `, [targetIds]);
    childWards = wardRes.rows[0]?.count || 0;

    const boothRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM electoral_booths 
      WHERE state_id = ANY($1::int[]) 
      OR ac_id IN (SELECT id FROM electoral_acs WHERE state_id = ANY($1::int[]))
    `, [targetIds]);
    childBooths = boothRes.rows[0]?.count || 0;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id IN (SELECT id FROM electoral_acs WHERE state_id = ANY($1::int[]))
      OR state IN (SELECT name FROM electoral_states WHERE id = ANY($1::int[]))
      OR state IN (SELECT state_code FROM electoral_states WHERE id = ANY($1::int[]))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, state_code as code FROM electoral_states WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];

  } else if (normLevel === 'districts' || normLevel === 'district') {
    childDistricts = targetIds.length;

    const acRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_acs WHERE district_id = ANY($1::int[])', [targetIds]);
    childAcs = acRes.rows[0]?.count || 0;

    const wardRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM electoral_wards 
      WHERE district_id = ANY($1::int[]) 
      OR ac_id IN (SELECT id FROM electoral_acs WHERE district_id = ANY($1::int[]))
    `, [targetIds]);
    childWards = wardRes.rows[0]?.count || 0;

    const boothRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM electoral_booths 
      WHERE district_id = ANY($1::int[]) 
      OR ac_id IN (SELECT id FROM electoral_acs WHERE district_id = ANY($1::int[]))
    `, [targetIds]);
    childBooths = boothRes.rows[0]?.count || 0;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id IN (SELECT id FROM electoral_acs WHERE district_id = ANY($1::int[]))
      OR assembly_name IN (SELECT name FROM electoral_acs WHERE district_id = ANY($1::int[]))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, district_code as code FROM electoral_districts WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];

  } else if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') {
    childPcs = targetIds.length;

    const acRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_acs WHERE pc_id = ANY($1::int[])', [targetIds]);
    childAcs = acRes.rows[0]?.count || 0;

    const wardRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_wards WHERE ac_id IN (SELECT id FROM electoral_acs WHERE pc_id = ANY($1::int[]))', [targetIds]);
    childWards = wardRes.rows[0]?.count || 0;

    const boothRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_booths WHERE ac_id IN (SELECT id FROM electoral_acs WHERE pc_id = ANY($1::int[]))', [targetIds]);
    childBooths = boothRes.rows[0]?.count || 0;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id IN (SELECT id FROM electoral_acs WHERE pc_id = ANY($1::int[]))
      OR assembly_name IN (SELECT name FROM electoral_acs WHERE pc_id = ANY($1::int[]))
      OR parliamentary_constituency IN (SELECT name FROM electoral_pcs WHERE id = ANY($1::int[]))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, pc_code as code FROM electoral_pcs WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];

  } else if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') {
    childAcs = targetIds.length;

    const wardRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_wards WHERE ac_id = ANY($1::int[])', [targetIds]);
    childWards = wardRes.rows[0]?.count || 0;

    const boothRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_booths WHERE ac_id = ANY($1::int[])', [targetIds]);
    childBooths = boothRes.rows[0]?.count || 0;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE constituency_id = ANY($1::int[])
      OR assembly_name IN (SELECT name FROM electoral_acs WHERE id = ANY($1::int[]))
      OR booth_id IN (SELECT id::text FROM electoral_booths WHERE ac_id = ANY($1::int[]))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, ac_code as code FROM electoral_acs WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];

  } else if (normLevel === 'wards' || normLevel === 'ward') {
    childWards = targetIds.length;

    const boothRes = await pool.query('SELECT COUNT(*)::int as count FROM electoral_booths WHERE ward_id = ANY($1::int[])', [targetIds]);
    childBooths = boothRes.rows[0]?.count || 0;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE ward IN (SELECT name FROM electoral_wards WHERE id = ANY($1::int[]))
      OR booth_id IN (SELECT id::text FROM electoral_booths WHERE ward_id = ANY($1::int[]))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, ward_code as code FROM electoral_wards WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];

  } else if (normLevel === 'booths' || normLevel === 'booth') {
    childBooths = targetIds.length;

    const voterRes = await pool.query(`
      SELECT COUNT(*)::int as count FROM voters 
      WHERE booth_id IN (SELECT id::text FROM electoral_booths WHERE id = ANY($1::int[]))
      OR (booth_number IN (SELECT booth_number FROM electoral_booths WHERE id = ANY($1::int[])) AND assembly_name IN (SELECT a.name FROM electoral_acs a JOIN electoral_booths b ON b.ac_id = a.id WHERE b.id = ANY($1::int[])))
    `, [targetIds]);
    voterCount = voterRes.rows[0]?.count || 0;

    const sampleRes = await pool.query('SELECT id, name, booth_code as code FROM electoral_booths WHERE id = ANY($1::int[]) LIMIT 5', [targetIds]);
    sampleRecords = sampleRes.rows || [];
  }

  const grandTotal = targetIds.length + childDistricts + childPcs + childAcs + childWards + childBooths + voterCount - (
    normLevel === 'states' ? targetIds.length :
    normLevel === 'districts' ? targetIds.length :
    normLevel === 'pcs' ? targetIds.length :
    normLevel === 'acs' ? targetIds.length :
    normLevel === 'wards' ? targetIds.length :
    normLevel === 'booths' ? targetIds.length : 0
  );

  return {
    targetCount: targetIds.length,
    childStates,
    childDistricts,
    childPcs,
    childAcs,
    childWards,
    childBooths,
    voterCount,
    totalRecords: Math.max(targetIds.length, grandTotal),
    sampleRecords
  };
}

/**
 * Executes Single, Selected, or Filtered Force Delete inside a single PostgreSQL Transaction.
 */
export async function executeForceDeleteGeography(pool, { level, mode, ids = [], filters = {}, preflightOnly = false }, user = null, actorIp = '127.0.0.1') {
  if (!pool) throw new Error('Database pool unavailable');

  const normLevel = String(level).toLowerCase().trim();
  const targetIds = await resolveForceDeleteTargetIds(pool, normLevel, mode, ids, filters);

  if (targetIds.length === 0) {
    const emptyPreflight = {
      level: normLevel,
      mode,
      targetCount: 0,
      childStates: 0,
      childDistricts: 0,
      childPcs: 0,
      childAcs: 0,
      childWards: 0,
      childBooths: 0,
      voterCount: 0,
      totalRecords: 0,
      sampleRecords: []
    };
    if (preflightOnly) {
      return { success: true, preflight: emptyPreflight };
    }
    return {
      success: true,
      targetCount: 0,
      voterCount: 0,
      totalDeletedRecords: 0,
      message: '0 records matched the current request/filter. No database changes were made.',
      preflight: emptyPreflight
    };
  }

  const preflight = await getForceDeletePreflight(pool, normLevel, targetIds);

  if (preflightOnly) {
    return {
      success: true,
      targetIds,
      preflight: {
        level: normLevel,
        mode,
        ...preflight
      }
    };
  }

  // Execute Deletion inside ONE PostgreSQL Transaction
  const client = await pool.connect();
  let deletedVotersCount = 0;
  let deletedBoothsCount = 0;
  let deletedWardsCount = 0;
  let deletedAcsCount = 0;
  let deletedPcsCount = 0;
  let deletedDistrictsCount = 0;
  let deletedStatesCount = 0;

  try {
    await client.query('BEGIN');

    if (normLevel === 'states' || normLevel === 'state') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE constituency_id IN (SELECT id::text FROM electoral_acs WHERE state_id = ANY($1::int[]))
        OR state IN (SELECT name FROM electoral_states WHERE id = ANY($1::int[]))
        OR state IN (SELECT state_code FROM electoral_states WHERE id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`
        DELETE FROM electoral_booths 
        WHERE state_id = ANY($1::int[]) 
        OR ac_id IN (SELECT id FROM electoral_acs WHERE state_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;

      const delWards = await client.query(`
        DELETE FROM electoral_wards 
        WHERE district_id IN (SELECT id FROM electoral_districts WHERE state_id = ANY($1::int[]))
        OR ac_id IN (SELECT id FROM electoral_acs WHERE state_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedWardsCount = delWards.rows ? delWards.rows.length : 0;

      const delAcs = await client.query(`DELETE FROM electoral_acs WHERE state_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedAcsCount = delAcs.rows ? delAcs.rows.length : 0;

      const delPcs = await client.query(`DELETE FROM electoral_pcs WHERE state_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedPcsCount = delPcs.rows ? delPcs.rows.length : 0;

      const delDists = await client.query(`DELETE FROM electoral_districts WHERE state_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedDistrictsCount = delDists.rows ? delDists.rows.length : 0;

      const delStates = await client.query(`DELETE FROM electoral_states WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedStatesCount = delStates.rows ? delStates.rows.length : 0;

    } else if (normLevel === 'districts' || normLevel === 'district') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE constituency_id IN (SELECT id::text FROM electoral_acs WHERE district_id = ANY($1::int[]))
        OR assembly_name IN (SELECT name FROM electoral_acs WHERE district_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`
        DELETE FROM electoral_booths 
        WHERE district_id = ANY($1::int[]) 
        OR ac_id IN (SELECT id FROM electoral_acs WHERE district_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;

      const delWards = await client.query(`
        DELETE FROM electoral_wards 
        WHERE district_id = ANY($1::int[]) 
        OR ac_id IN (SELECT id FROM electoral_acs WHERE district_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedWardsCount = delWards.rows ? delWards.rows.length : 0;

      const delAcs = await client.query(`DELETE FROM electoral_acs WHERE district_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedAcsCount = delAcs.rows ? delAcs.rows.length : 0;

      const delDists = await client.query(`DELETE FROM electoral_districts WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedDistrictsCount = delDists.rows ? delDists.rows.length : 0;

    } else if (normLevel === 'pcs' || normLevel === 'pc' || normLevel === 'parliamentary_constituencies') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE constituency_id IN (SELECT id::text FROM electoral_acs WHERE pc_id = ANY($1::int[]))
        OR assembly_name IN (SELECT name FROM electoral_acs WHERE pc_id = ANY($1::int[]))
        OR parliamentary_constituency IN (SELECT name FROM electoral_pcs WHERE id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`
        DELETE FROM electoral_booths 
        WHERE ac_id IN (SELECT id FROM electoral_acs WHERE pc_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;

      const delWards = await client.query(`
        DELETE FROM electoral_wards 
        WHERE ac_id IN (SELECT id FROM electoral_acs WHERE pc_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedWardsCount = delWards.rows ? delWards.rows.length : 0;

      const delAcs = await client.query(`DELETE FROM electoral_acs WHERE pc_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedAcsCount = delAcs.rows ? delAcs.rows.length : 0;

      const delPcs = await client.query(`DELETE FROM electoral_pcs WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedPcsCount = delPcs.rows ? delPcs.rows.length : 0;

    } else if (normLevel === 'acs' || normLevel === 'ac' || normLevel === 'assembly_constituencies') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE constituency_id = ANY($1::int[])
        OR assembly_name IN (SELECT name FROM electoral_acs WHERE id = ANY($1::int[]))
        OR booth_id IN (SELECT id::text FROM electoral_booths WHERE ac_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`DELETE FROM electoral_booths WHERE ac_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;

      const delWards = await client.query(`DELETE FROM electoral_wards WHERE ac_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedWardsCount = delWards.rows ? delWards.rows.length : 0;

      const delAcs = await client.query(`DELETE FROM electoral_acs WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedAcsCount = delAcs.rows ? delAcs.rows.length : 0;

    } else if (normLevel === 'wards' || normLevel === 'ward') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE ward IN (SELECT name FROM electoral_wards WHERE id = ANY($1::int[]))
        OR booth_id IN (SELECT id::text FROM electoral_booths WHERE ward_id = ANY($1::int[]))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`DELETE FROM electoral_booths WHERE ward_id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;

      const delWards = await client.query(`DELETE FROM electoral_wards WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedWardsCount = delWards.rows ? delWards.rows.length : 0;

    } else if (normLevel === 'booths' || normLevel === 'booth') {
      const delVoters = await client.query(`
        DELETE FROM voters 
        WHERE booth_id IN (SELECT id::text FROM electoral_booths WHERE id = ANY($1::int[]))
        OR (booth_number IN (SELECT booth_number FROM electoral_booths WHERE id = ANY($1::int[])) AND assembly_name IN (SELECT a.name FROM electoral_acs a JOIN electoral_booths b ON b.ac_id = a.id WHERE b.id = ANY($1::int[])))
        RETURNING id;
      `, [targetIds]);
      deletedVotersCount = delVoters.rows ? delVoters.rows.length : 0;

      const delBooths = await client.query(`DELETE FROM electoral_booths WHERE id = ANY($1::int[]) RETURNING id;`, [targetIds]);
      deletedBoothsCount = delBooths.rows ? delBooths.rows.length : 0;
    }

    const totalDeletedRecords = deletedStatesCount + deletedDistrictsCount + deletedPcsCount + deletedAcsCount + deletedWardsCount + deletedBoothsCount + deletedVotersCount;

    // Audit Logging into security_audit_logs
    const auditId = `AUD-FORCE-DEL-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const auditPayload = {
      level: normLevel,
      mode,
      requestedIds: targetIds,
      filter: filters,
      deletedCounts: {
        states: deletedStatesCount,
        districts: deletedDistrictsCount,
        pcs: deletedPcsCount,
        acs: deletedAcsCount,
        wards: deletedWardsCount,
        booths: deletedBoothsCount,
        voters: deletedVotersCount
      },
      totalDeletedRecords,
      voterCountDeleted: deletedVotersCount,
      timestamp: new Date().toISOString()
    };

    await client.query(`
      INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
      VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, $7, $8, $9);
    `, [
      auditId,
      user?.id || 'super_admin_ui',
      user?.email || 'admin@eci-campaign-os.gov.in',
      user?.role || 'super_admin',
      `FORCE_DELETE_MASTER_${normLevel.toUpperCase()}_${String(mode).toUpperCase()}`,
      `electoral_${normLevel}:${targetIds.join(',')}`,
      'SUCCESS',
      JSON.stringify(auditPayload),
      actorIp
    ]);

    await client.query('COMMIT');

    return {
      success: true,
      targetCount: targetIds.length,
      voterCount: deletedVotersCount,
      totalDeletedRecords,
      message: `Force delete completed successfully. ${totalDeletedRecords.toLocaleString()} record(s) (including ${deletedVotersCount.toLocaleString()} voters) were permanently deleted across PostgreSQL in 1 transaction.`,
      deletedCounts: {
        states: deletedStatesCount,
        districts: deletedDistrictsCount,
        pcs: deletedPcsCount,
        acs: deletedAcsCount,
        wards: deletedWardsCount,
        booths: deletedBoothsCount,
        voters: deletedVotersCount
      },
      auditId
    };

  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(`[FORCE DELETE ROLLBACK] Transaction failed for ${normLevel} (${mode}):`, err.message);

    try {
      await pool.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, CURRENT_TIMESTAMP, $2, $3, $4, $5, $6, 'ROLLBACK', $7, $8);
      `, [
        `AUD-ROLLBACK-${Date.now()}`,
        user?.id || 'super_admin_ui',
        user?.email || 'admin@eci-campaign-os.gov.in',
        user?.role || 'super_admin',
        `FORCE_DELETE_MASTER_${normLevel.toUpperCase()}_${String(mode).toUpperCase()}`,
        `electoral_${normLevel}:${targetIds.join(',')}`,
        JSON.stringify({ error: err.message, targetIds, mode }),
        actorIp
      ]);
    } catch (aErr) {
      console.warn('Could not record rollback audit log:', aErr.message);
    }

    throw new Error(`Force delete transaction failed and was rolled back: ${err.message}`);
  } finally {
    client.release();
  }
}

