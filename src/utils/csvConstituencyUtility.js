/**
 * Universal CSV Parser, Generator & Constituency Dataset Pipeline Utility
 * Provides RFC 4180 compliant parsing, header normalization, dataset generation,
 * template builders, and constituency-wise file download helpers.
 */

import { validateConstituencyDataset, autoFixDataset } from '../services/dataValidationService.js';

// Header dictionary mapping common variations/aliases to standard internal keys
export const CANONICAL_FIELD_MAP = {
  // EPIC / Voter ID aliases
  epic_no: ['epic_no', 'epic', 'epic_number', 'voter_id', 'voterid', 'id_card', 'epicno', 'epic_num', 'epic_id', 'voter_card_no'],
  // Full Name
  name: ['name', 'voter_name', 'full_name', 'elector_name', 'fullname', 'candidate_name', 'volunteer_name', 'person_name'],
  // Relative Name
  relative_name: [
    'relative_name', 'father_name', 'husband_name', 'guardian_name',
    'father / husband / guardian_name', 'father/husband/guardian_name',
    'father_husband_guardian_name', 'father / husband / guardian name',
    'relation_name', 'father_or_husband', 'guardian', 'parent_name', 'relative'
  ],
  // Relation Type
  relation_type: [
    'relation_type', 'relationship', 'relation', 'rel_type',
    'relationship_type', 'rel_relationship', 'relation_with_elector'
  ],
  // Phone / Mobile
  phone: ['phone', 'mobile', 'mobile_no', 'phone_number', 'contact', 'mobile_number', 'contact_no', 'cell', 'tel'],
  // Gender / Sex
  gender: ['gender', 'sex', 'gender_identity'],
  // Age
  age: ['age', 'voter_age', 'years'],
  // House / Address
  house_no: ['house_no', 'house_number', 'h_no', 'flat_no', 'door_no', 'house_num', 'house', 'hno', 'building_no', 'residence_no'],
  address: ['address', 'residence', 'locality', 'full_address', 'street_address', 'village'],
  // Polling Booth
  booth_number: ['booth_number', 'booth_no', 'boothnumber', 'booth_num', 'station_no', 'polling_station_no', 'part_no', 'part_number'],
  booth_name: ['booth_name', 'polling_station_name', 'station_name', 'building_name', 'booth_title'],
  booth_code: ['booth_code', 'station_code', 'bth_code'],
  // Assembly Constituency (AC)
  assembly_name: ['assembly_name', 'ac_name', 'assembly', 'constituency', 'vidhan_sabha', 'ac_title', 'assembly_constituency'],
  ac_number: ['ac_number', 'ac_no', 'ac_num', 'assembly_no', 'vidhan_sabha_no'],
  ac_code: ['ac_code', 'ac_identifier'],
  // Parliamentary Constituency (PC)
  pc_name: ['pc_name', 'parliamentary_name', 'pc_title', 'lok_sabha', 'parliament_constituency'],
  pc_number: ['pc_number', 'pc_no', 'pc_num', 'loksabha_no'],
  pc_code: ['pc_code', 'pc_identifier'],
  // District & State
  district_name: ['district_name', 'district', 'dist_name', 'dist'],
  state_name: ['state_name', 'state', 'st_name', 'province'],
  // Ward
  ward: ['ward', 'ward_name', 'ward_no', 'ward_number', 'local_body_ward'],
  // BLO (Booth Level Officer)
  blo_name: ['blo_name', 'officer_name', 'incharge_name'],
  blo_phone: ['blo_phone', 'officer_phone', 'incharge_phone']
};

/**
 * Detect delimiter from sample CSV text (comma, semicolon, tab, pipe)
 */
export function detectDelimiter(csvSampleText) {
  if (!csvSampleText) return ',';
  const firstLine = csvSampleText.split(/\r\n|\n|\r/)[0] || '';
  const counts = {
    ',': (firstLine.match(/,/g) || []).length,
    ';': (firstLine.match(/;/g) || []).length,
    '\t': (firstLine.match(/\t/g) || []).length,
    '|': (firstLine.match(/\|/g) || []).length
  };
  let bestDelimiter = ',';
  let maxCount = 0;
  for (const [delim, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      bestDelimiter = delim;
    }
  }
  return bestDelimiter;
}

/**
 * RFC 4180 compliant CSV parser that supports multiline fields, quotes, and escaped characters
 */
export function parseCsvTextToRows(csvText, customDelimiter = null) {
  if (!csvText || typeof csvText !== 'string') return [];

  // Strip UTF-8 Byte Order Mark (BOM)
  let cleanText = csvText.charCodeAt(0) === 0xFEFF ? csvText.slice(1) : csvText;
  cleanText = cleanText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const delimiter = customDelimiter || detectDelimiter(cleanText.slice(0, 1000));
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // Escaped quote ("")
        currentCell += '"';
        i++;
      } else {
        // Toggle quote state
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      // Cell boundary
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\n' && !insideQuotes) {
      // Row boundary
      currentRow.push(currentCell.trim());
      if (currentRow.some(cell => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  // Push trailing cell & row if exists
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some(cell => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Map raw header strings to normalized canonical keys
 */
export function mapHeadersToCanonical(rawHeaders) {
  return rawHeaders.map(rawHeader => {
    if (!rawHeader) return 'unknown_col';
    const cleaned = String(rawHeader).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    for (const [canonicalKey, aliasList] of Object.entries(CANONICAL_FIELD_MAP)) {
      if (aliasList.some(alias => alias === cleaned || alias === String(rawHeader).trim().toLowerCase())) {
        return canonicalKey;
      }
    }
    return cleaned;
  });
}

/**
 * High-level parser that converts CSV text into an array of structured objects
 */
export function parseConstituencyCsv(csvText, options = {}) {
  const rows = parseCsvTextToRows(csvText, options.delimiter);
  if (!rows || rows.length < 2) {
    return { success: false, headers: [], records: [], rawRowCount: 0, error: 'CSV file is empty or missing data rows.' };
  }

  const rawHeaders = rows[0];
  const canonicalHeaders = mapHeadersToCanonical(rawHeaders);
  const dataRows = rows.slice(1);

  const records = [];
  dataRows.forEach((row) => {
    // Skip empty lines
    if (!row || row.every(cell => !cell || cell.trim() === '')) return;

    const record = {};
    canonicalHeaders.forEach((key, index) => {
      record[key] = row[index] !== undefined ? row[index] : '';
    });
    records.push(record);
  });

  return {
    success: true,
    rawHeaders,
    canonicalHeaders,
    records,
    rawRowCount: records.length
  };
}

/**
 * Read and parse a browser File object (CSV/TXT)
 */
export function readAndParseCsvFile(file, options = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided for parsing'));
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const result = parseConstituencyCsv(text, options);
        resolve(result);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsText(file);
  });
}

/**
 * RFC 4180 compliant CSV string generator from JSON objects array
 */
export function generateCsvString(data = [], columns = null) {
  if (!data || data.length === 0) return '';

  const cols = columns || Object.keys(data[0]);
  const lines = [];

  // 1. Header Line
  const headerLine = cols.map(c => {
    const val = typeof c === 'object' ? c.label || c.key : c;
    return `"${String(val).replace(/"/g, '""')}"`;
  }).join(',');
  lines.push(headerLine);

  // 2. Data Lines
  data.forEach(item => {
    const rowValues = cols.map(c => {
      const key = typeof c === 'object' ? c.key : c;
      const rawVal = item[key] !== undefined && item[key] !== null ? item[key] : '';
      const strVal = String(rawVal);
      // Escape if contains comma, quote, or newline
      if (strVal.includes(',') || strVal.includes('"') || strVal.includes('\n') || strVal.includes('\r')) {
        return `"${strVal.replace(/"/g, '""')}"`;
      }
      return `"${strVal}"`;
    });
    lines.push(rowValues.join(','));
  });

  return lines.join('\r\n');
}

/**
 * Download CSV file in browser with UTF-8 BOM
 */
export function triggerCsvDownload(fileName, csvContent) {
  if (typeof window === 'undefined') return;

  // Prepend UTF-8 BOM for Microsoft Excel compatibility with regional scripts (Devanagari, etc.)
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName.endsWith('.csv') ? fileName : `${fileName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Build Sample Constituency-Wise Dataset Templates
 */
export function getConstituencyTemplate(templateType = 'voters', acContext = { acNumber: 388, acName: 'Varanasi Cantt', pcName: 'Varanasi' }) {
  if (templateType === 'voters') {
    const sampleVoters = [
      {
        epic_no: 'UP/54/218/010101',
        name: 'Rajesh Kumar Sharma',
        relative_name: 'Harish Chandra Sharma',
        relation_type: 'Father',
        gender: 'Male',
        age: 42,
        phone: '9876543210',
        house_no: 'B-14/82',
        address: 'Sigra Ward, Near Vidyapeeth',
        booth_number: 101,
        booth_name: 'Primary School Sigra Room 1',
        ward: 'Sigra Ward',
        assembly_name: acContext.acName,
        pc_name: acContext.pcName
      },
      {
        epic_no: 'UP/54/218/010102',
        name: 'Sunita Devi',
        relative_name: 'Rajesh Kumar Sharma',
        relation_type: 'Husband',
        gender: 'Female',
        age: 38,
        phone: '9876543211',
        house_no: 'B-14/82',
        address: 'Sigra Ward, Near Vidyapeeth',
        booth_number: 101,
        booth_name: 'Primary School Sigra Room 1',
        ward: 'Sigra Ward',
        assembly_name: acContext.acName,
        pc_name: acContext.pcName
      },
      {
        epic_no: 'ABC1982734',
        name: 'Amit Patel',
        relative_name: 'Dinesh Patel',
        relation_type: 'Father',
        gender: 'Male',
        age: 26,
        phone: '9811223344',
        house_no: 'K-22/10',
        address: 'Mahuabagh, Cantt Road',
        booth_number: 102,
        booth_name: 'Inter College Cantt East Wing',
        ward: 'Cantonment Ward',
        assembly_name: acContext.acName,
        pc_name: acContext.pcName
      },
      {
        epic_no: 'ABC1982735',
        name: 'Pooja Verma',
        relative_name: 'Manoj Verma',
        relation_type: 'Husband',
        gender: 'Female',
        age: 29,
        phone: '9415289900',
        house_no: 'D-33/19',
        address: 'Godowlia Chowk',
        booth_number: 103,
        booth_name: 'Nagar Nigam Hall Godowlia',
        ward: 'Godowlia Ward',
        assembly_name: acContext.acName,
        pc_name: acContext.pcName
      }
    ];

    const columns = [
      { key: 'epic_no', label: 'EPIC_NO' },
      { key: 'name', label: 'NAME' },
      { key: 'relative_name', label: 'RELATIVE_NAME' },
      { key: 'relation_type', label: 'RELATION_TYPE' },
      { key: 'gender', label: 'GENDER' },
      { key: 'age', label: 'AGE' },
      { key: 'phone', label: 'PHONE' },
      { key: 'house_no', label: 'HOUSE_NO' },
      { key: 'address', label: 'ADDRESS' },
      { key: 'booth_number', label: 'BOOTH_NUMBER' },
      { key: 'booth_name', label: 'BOOTH_NAME' },
      { key: 'ward', label: 'WARD' },
      { key: 'assembly_name', label: 'ASSEMBLY_NAME' },
      { key: 'pc_name', label: 'PC_NAME' }
    ];

    return {
      fileName: `${acContext.acName.toLowerCase().replace(/\s+/g, '_')}_voters_template.csv`,
      csvContent: generateCsvString(sampleVoters, columns),
      columns,
      sampleRows: sampleVoters
    };
  }

  if (templateType === 'booths') {
    const sampleBooths = [
      {
        booth_number: 101,
        booth_code: `BTH-${acContext.acNumber}-101`,
        name: 'Primary School Sigra Room 1',
        building_name: 'Sigra Govt Primary School',
        assembly_name: acContext.acName,
        ward: 'Sigra Ward',
        total_voters: 980,
        male_voters: 510,
        female_voters: 470,
        third_gender_voters: 0,
        is_sensitive: 'false',
        is_model_booth: 'true',
        blo_name: 'Rakesh Verma (BLO)',
        blo_phone: '9415201122',
        latitude: '',
        longitude: ''
      },
      {
        booth_number: 102,
        booth_code: `BTH-${acContext.acNumber}-102`,
        name: 'Inter College Cantt East Wing',
        building_name: 'Cantonment Inter College',
        assembly_name: acContext.acName,
        ward: 'Cantonment Ward',
        total_voters: 1120,
        male_voters: 590,
        female_voters: 530,
        third_gender_voters: 0,
        is_sensitive: 'true',
        is_model_booth: 'false',
        blo_name: 'Sunil Pandey (BLO)',
        blo_phone: '9415201133',
        latitude: '25.3245',
        longitude: '82.9712'
      }
    ];

    return {
      fileName: `${acContext.acName.toLowerCase().replace(/\s+/g, '_')}_booths_template.csv`,
      csvContent: generateCsvString(sampleBooths),
      sampleRows: sampleBooths
    };
  }

  if (templateType === 'acs') {
    const sampleAcs = [
      {
        ac_number: 388,
        ac_code: 'AC-388',
        name: 'Varanasi Cantt',
        pc_name: 'Varanasi',
        district_name: 'Varanasi',
        state_name: 'Uttar Pradesh',
        category: 'GEN',
        total_electors: 432000,
        total_booths: 395,
        urban_pct: 82,
        rural_pct: 18,
        literacy_rate: 84.5
      },
      {
        ac_number: 389,
        ac_code: 'AC-389',
        name: 'Varanasi South',
        pc_name: 'Varanasi',
        district_name: 'Varanasi',
        state_name: 'Uttar Pradesh',
        category: 'GEN',
        total_electors: 310000,
        total_booths: 285,
        urban_pct: 95,
        rural_pct: 5,
        literacy_rate: 86.2
      }
    ];

    return {
      fileName: 'assembly_constituencies_template.csv',
      csvContent: generateCsvString(sampleAcs),
      sampleRows: sampleAcs
    };
  }

  return {
    fileName: 'dataset_template.csv',
    csvContent: '',
    sampleRows: []
  };
}

/**
 * Unified Pipeline: Parse CSV text/file and run comprehensive validation
 */
export async function parseAndValidateConstituencyDataset(csvTextOrFile, entityType = 'voters', options = {}) {
  let parsedResult = null;

  if (typeof csvTextOrFile === 'string') {
    parsedResult = parseConstituencyCsv(csvTextOrFile, options);
  } else if (csvTextOrFile && typeof csvTextOrFile === 'object') {
    parsedResult = await readAndParseCsvFile(csvTextOrFile, options);
  } else {
    throw new Error('Invalid input: Expected CSV text string or File object');
  }

  if (!parsedResult.success) {
    return {
      success: false,
      error: parsedResult.error,
      parsedResult,
      validation: null
    };
  }

  const validation = validateConstituencyDataset(parsedResult.records, {
    entityType,
    maxDetailedErrors: options.maxDetailedErrors || 150
  });

  return {
    success: true,
    rawRowCount: parsedResult.rawRowCount,
    rawHeaders: parsedResult.rawHeaders,
    canonicalHeaders: parsedResult.canonicalHeaders,
    records: parsedResult.records,
    validation
  };
}

export default {
  CANONICAL_FIELD_MAP,
  detectDelimiter,
  parseCsvTextToRows,
  mapHeadersToCanonical,
  parseConstituencyCsv,
  readAndParseCsvFile,
  generateCsvString,
  triggerCsvDownload,
  getConstituencyTemplate,
  parseAndValidateConstituencyDataset
};
