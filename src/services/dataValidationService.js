/**
 * Data Validation Service for Electoral & Constituency Datasets
 * Dedicated module providing real-time feedback for CSV/JSON ingestion.
 * Explicitly validates mandatory fields (EPIC / Voter ID Number, Mobile Contact, Full Name),
 * format constraints (ECI EPIC formats, Indian 10-digit mobile, age statutory ranges),
 * uniqueness & duplicate detection, and provides actionable remediation messages for failed rows.
 */

import {
  validateEmail,
  validateIndianMobile,
  normalizeIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness,
  EMAIL_REGEX,
  INDIAN_MOBILE_10_REGEX,
  INDIAN_MOBILE_FULL_REGEX
} from '../utils/validationUtils.js';

export {
  validateEmail,
  validateIndianMobile,
  normalizeIndianMobile,
  formatIndianMobile,
  checkEmailUniqueness,
  checkMobileUniqueness,
  validateContactAndUniqueness
};

// Authoritative Regex Patterns
export const VALIDATION_PATTERNS = {
  // ECI EPIC / Voter ID formats:
  // 1. Standard 3 letters + 7 digits (e.g. ABC1234567, WBC9988776, XYZ5432109)
  // 2. Legacy State/District/Part/Serial code (e.g. UP/54/218/010123, DL/04/054/001234)
  // 3. General standard alphanumeric ECI voter identifier
  EPIC_FORMAT: /^[A-Z]{3}[0-9]{7}$|^[A-Z]{2,4}\/[0-9]{1,4}\/[0-9]{1,4}\/[0-9]{1,8}$|^[A-Z0-9\/-]{6,22}$/i,

  // Indian Mobile Numbers: +91 or 0 prefix optional, 10 digits starting with 6, 7, 8, 9
  INDIAN_PHONE: INDIAN_MOBILE_FULL_REGEX,
  CLEAN_PHONE_10DIGIT: INDIAN_MOBILE_10_REGEX,

  // Standard Human / Cadre Name (English alphabets, Hindi/Devanagari, spaces, digits/cadre codes, dots, hyphens)
  NAME_PATTERN: /^[\w\u0900-\u097F\s.'\-#(),]{2,120}$/,

  // Standard RFC Email
  EMAIL_PATTERN: EMAIL_REGEX,

  // Positive integer Booth Number
  BOOTH_NUMBER: /^[1-9]\d{0,4}$/,

  // Indian 6-digit Pincode
  PINCODE: /^[1-9][0-9]{5}$/
};

// Mandatory Schema Definitions with Extensive Aliases for CSV Ingestion
export const MANDATORY_FIELDS_BY_SCHEMA = {
  voters: [
    {
      key: 'epic_No',
      label: 'EPIC / Voter ID Number',
      required: true,
      aliases: ['epic_no', 'epic', 'epic_number', 'voter_id', 'voterid', 'id_card', 'epicno', 'voter_id_number', 'voter_card', 'epic_card', 'epic_card_no'],
      example: 'UP/54/218/100099 or ABC1234567',
      hint: 'Must be an official ECI Voter ID (e.g., 3 letters + 7 digits or State/AC/Booth/Seq hierarchy)'
    },
    {
      key: 'name',
      label: 'Constituent Full Name',
      required: true,
      aliases: ['name', 'voter_name', 'full_name', 'elector_name', 'constituent_name', 'fullname', 'first_name'],
      example: 'Rajesh Kumar Verma',
      hint: 'Full legal name with at least 2 characters'
    },
    {
      key: 'house_no',
      label: 'House / Door / Flat No',
      required: true,
      aliases: ['house_no', 'house_number', 'h_no', 'flat_no', 'door_no', 'house_num', 'house', 'hno', 'building_no', 'residence_no'],
      example: 'B-14/102',
      hint: 'Physical residence or door number as per official Electoral Roll'
    },
    {
      key: 'relative_name',
      label: 'Father / Husband / Guardian Name',
      required: true,
      aliases: [
        'relative_name', 'father_name', 'husband_name', 'guardian_name',
        'father / husband / guardian_name', 'father/husband/guardian_name',
        'father_husband_guardian_name', 'father / husband / guardian name',
        'father_or_husband', 'relation_name', 'guardian', 'parent_name', 'relative'
      ],
      example: 'Shri Ram Prasad Verma',
      hint: 'Name of the parent, spouse, or guardian listed on the electoral record'
    },
    {
      key: 'relation_type',
      label: 'Relationship',
      required: true,
      aliases: [
        'relation_type', 'relationship', 'relation', 'rel_type',
        'relationship_type', 'rel_relationship', 'relation_with_elector'
      ],
      example: 'Father',
      hint: 'Statutory relationship type: Father, Husband, Mother, Guardian, or Other'
    },
    {
      key: 'phone',
      label: 'Mobile Contact',
      required: false,
      aliases: ['phone', 'mobile', 'mobile_no', 'phone_number', 'contact', 'mobile_number', 'contact_no', 'cell', 'mobile_contact'],
      example: '+91 98123 45671 or 9812345671',
      hint: 'Optional 10-digit mobile number for voter outreach (can be enriched via door-to-door cadre surveys)'
    }
  ],
  volunteers: [
    {
      key: 'name',
      label: 'Volunteer Full Name',
      required: true,
      aliases: ['name', 'full_name', 'volunteer_name', 'cadre_name'],
      example: 'Sunil Pandey',
      hint: 'Volunteer full name'
    },
    {
      key: 'phone',
      label: 'Mobile Contact',
      required: true,
      aliases: ['phone', 'mobile', 'contact', 'phone_number', 'mobile_no', 'contact_no'],
      example: '9876543210',
      hint: '10-digit mobile number for team coordination & task alerts'
    }
  ],
  booths: [
    {
      key: 'booth_number',
      label: 'Booth Number',
      required: true,
      aliases: ['booth_number', 'booth_no', 'boothnumber', 'booth_num', 'station_no', 'station_number', 'part_no', 'assigned_booth'],
      example: '101',
      hint: 'Positive integer identifying the polling station'
    },
    {
      key: 'booth_code',
      label: 'Booth Unique Code',
      required: true,
      aliases: ['booth_code', 'booth code', 'booth-code', 'station_code', 'station code', 'booth_id', 'code'],
      example: 'BTH-390-101',
      hint: 'Unique polling station business code'
    },
    {
      key: 'name',
      label: 'Polling Station Name',
      required: true,
      aliases: ['name', 'booth_name', 'station_name', 'building_name', 'location', 'polling_station'],
      example: 'Booth #101 - Primary School Sigra',
      hint: 'Official location name of the polling facility'
    }
  ],
  acs: [
    {
      key: 'state_name',
      label: 'State Name',
      required: true,
      aliases: ['state_name', 'state', 'statename', 'state_title'],
      example: 'Uttar Pradesh',
      hint: 'State name'
    },
    {
      key: 'district_name',
      label: 'District Name',
      required: true,
      aliases: ['district_name', 'district', 'districtname', 'dist'],
      example: 'Varanasi',
      hint: 'District name'
    },
    {
      key: 'pc_name',
      label: 'Parliamentary Constituency Name',
      required: true,
      aliases: ['pc_name', 'pcname', 'pc', 'parliamentary_constituency', 'parliamentary'],
      example: 'Varanasi',
      hint: 'Lok Sabha PC name'
    },
    {
      key: 'ac_name',
      label: 'Assembly Constituency Name',
      required: true,
      aliases: [
        'ac_name', 'acname', 'assembly_name', 'assembly',
        'constituency', 'constituency_name', 'vidhan_sabha', 'vidhansabha',
        'assembly_constituency', 'assembly_constituency_name', 'segment_name'
      ],
      example: 'Varanasi North',
      hint: 'Official Vidhan Sabha constituency name'
    },
    {
      key: 'ac_number',
      label: 'Assembly Constituency Number',
      required: true,
      aliases: [
        'ac_number', 'ac_no', 'acno', 'ac_num', 'assembly_no', 'assembly_number',
        'ac', 'number', 'constituency_no', 'constituency_number', 'sl_no', 's_no', 'sno'
      ],
      example: '388',
      hint: 'Official ECI Assembly Constituency number (1-403 for UP)'
    }
  ],
  wards: [
    {
      key: 'ward_number',
      label: 'Ward Number',
      required: true,
      aliases: ['ward_number', 'ward_no', 'number', 'ward_num'],
      example: '1',
      hint: 'Positive integer identifying the municipal ward'
    },
    {
      key: 'ward_name',
      label: 'Ward Name',
      required: true,
      aliases: ['ward_name', 'name', 'ward'],
      example: 'Ward #01 Dashaswamedh',
      hint: 'Official municipal ward name'
    },
    {
      key: 'ac_name',
      label: 'Assembly Segment (AC)',
      required: true,
      aliases: ['ac_name', 'assembly_name', 'assembly', 'ac', 'constituency'],
      example: 'Varanasi North',
      hint: 'Parent Assembly Constituency name'
    }
  ],
  pcs: [
    {
      key: 'pc_number',
      label: 'PC Number',
      required: true,
      aliases: ['pc_number', 'pc_no', 'pc_num', 'parliamentary_no', 'pc_code', 'pc', 'number'],
      example: '77',
      hint: 'Official Lok Sabha Constituency number'
    },
    {
      key: 'pc_name',
      label: 'Parliamentary Constituency Name',
      required: true,
      aliases: ['pc_name', 'name', 'pc_title', 'loksabha_name', 'constituency_name', 'constituency'],
      example: 'Varanasi',
      hint: 'Name of the Lok Sabha constituency'
    }
  ],
  nominations: [
    {
      key: 'candidate_name',
      label: 'Candidate Full Name',
      required: true,
      aliases: ['candidate_name', 'name', 'candidate', 'full_name', 'elector_name'],
      example: 'Rajesh Kumar Sharma',
      hint: 'Full legal candidate name'
    },
    {
      key: 'party_name',
      label: 'Political Party Name',
      required: true,
      aliases: ['party_name', 'party', 'political_party'],
      example: 'National Democratic Alliance',
      hint: 'Official registered party'
    },
    {
      key: 'election_type',
      label: 'Election Type',
      required: true,
      aliases: ['election_type', 'type', 'election'],
      example: 'Vidhan Sabha',
      hint: 'Vidhan Sabha or Lok Sabha'
    }
  ],
  parties: [
    {
      key: 'party_code',
      label: 'Party Code',
      required: true,
      aliases: ['party_code', 'party_abbr', 'code', 'party_id', 'abbr'],
      example: 'BJP, INC, AAP, SP, BSP',
      hint: 'Recognized party abbreviation or code'
    },
    {
      key: 'name',
      label: 'Party Full Name',
      required: true,
      aliases: ['name', 'party_name', 'full_name'],
      example: 'Bharatiya Janata Party',
      hint: 'Official registered name with Election Commission of India'
    }
  ],
  managers: [
    {
      key: 'name',
      label: 'Manager Full Name',
      required: true,
      aliases: ['name', 'full_name', 'manager_name', 'lead_name', 'leader_name', 'contact_name', 'fullname'],
      example: 'Amitabh Sen',
      hint: 'Full legal name of the campaign manager'
    },
    {
      key: 'primary_designation',
      label: 'Primary Designation',
      required: true,
      aliases: ['primary_designation', 'designation', 'role', 'title', 'position', 'job_title', 'leadership_role'],
      example: 'District Campaign Director',
      hint: 'Leadership designation or title'
    },
    {
      key: 'phone',
      label: 'Mobile Contact',
      required: false,
      aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number', 'mobile_number', 'contact_no', 'cell'],
      example: '+91 98110 20000',
      hint: '10-digit Indian mobile contact number'
    },
    {
      key: 'email',
      label: 'Email Address',
      required: false,
      aliases: ['email', 'email_address', 'mail'],
      example: 'amitabh.sen@demo.com',
      hint: 'Valid email address'
    },
    {
      key: 'status',
      label: 'Status',
      required: false,
      aliases: ['status', 'state', 'current_status'],
      example: 'Active',
      hint: 'Active, Inactive, or Suspended'
    }
  ],
  campaign_managers: [
    {
      key: 'name',
      label: 'Manager Full Name',
      required: true,
      aliases: ['name', 'full_name', 'manager_name', 'lead_name', 'leader_name', 'contact_name', 'fullname'],
      example: 'Amitabh Sen',
      hint: 'Full legal name of the campaign manager'
    },
    {
      key: 'primary_designation',
      label: 'Primary Designation',
      required: true,
      aliases: ['primary_designation', 'designation', 'role', 'title', 'position', 'job_title', 'leadership_role'],
      example: 'District Campaign Director',
      hint: 'Leadership designation or title'
    },
    {
      key: 'phone',
      label: 'Mobile Contact',
      required: false,
      aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number', 'mobile_number', 'contact_no', 'cell'],
      example: '+91 98110 20000',
      hint: '10-digit Indian mobile contact number'
    },
    {
      key: 'email',
      label: 'Email Address',
      required: false,
      aliases: ['email', 'email_address', 'mail'],
      example: 'amitabh.sen@demo.com',
      hint: 'Valid email address'
    },
    {
      key: 'status',
      label: 'Status',
      required: false,
      aliases: ['status', 'state', 'current_status'],
      example: 'Active',
      hint: 'Active, Inactive, or Suspended'
    }
  ]
};

/**
 * Clean & normalize phone number to standard 10-digit Indian string
 */
export function cleanPhoneNumber(rawPhone) {
  if (rawPhone === undefined || rawPhone === null) return '';
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return digits;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  return digits;
}

/**
 * Clean and uppercase EPIC Number
 */
export function cleanEpicNumber(rawEpic) {
  if (rawEpic === undefined || rawEpic === null) return '';
  return String(rawEpic).trim().toUpperCase();
}

/**
 * Normalize gender value to standard Male / Female / Third Gender
 */
export function normalizeGender(rawGender) {
  if (!rawGender) return 'Male';
  const g = String(rawGender).trim().toUpperCase();
  if (g.startsWith('F') || g === 'FEMALE' || g === 'WOMAN' || g === 'W') return 'Female';
  if (g.startsWith('M') || g === 'MALE' || g === 'MAN') return 'Male';
  if (g.startsWith('T') || g.startsWith('O') || g === 'OTHER' || g === 'TRANSGENDER' || g === 'TG') return 'Third Gender';
  return 'Male';
}

/**
 * Helper to extract a value from a row object based on field definitions and column mapping
 */
export function extractValueFromRow(row, fieldDef, columnMapping = {}) {
  if (!row || typeof row !== 'object') return '';

  // 1. Check explicit mapping
  if (columnMapping && columnMapping[fieldDef.key]) {
    const headerKey = columnMapping[fieldDef.key];
    if (row[headerKey] !== undefined && row[headerKey] !== null) {
      return String(row[headerKey]).trim();
    }
  }

  // 2. Direct key match (case-sensitive)
  if (row[fieldDef.key] !== undefined && row[fieldDef.key] !== null) {
    return String(row[fieldDef.key]).trim();
  }

  // 3. Direct key match (case-insensitive)
  const lowerKey = fieldDef.key.toLowerCase();
  const rowKeys = Object.keys(row);
  const matchedKey = rowKeys.find(k => k.toLowerCase() === lowerKey);
  if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== null) {
    return String(row[matchedKey]).trim();
  }

  // 4. Normalized alias match (strips punctuation and whitespace)
  const normKey = lowerKey.replace(/[^a-z0-9]/g, '');
  const normRowKey = rowKeys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === normKey);
  if (normRowKey && row[normRowKey] !== undefined && row[normRowKey] !== null) {
    return String(row[normRowKey]).trim();
  }

  const aliases = fieldDef.aliases || [];
  for (const alias of aliases) {
    const normAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
    const foundKey = rowKeys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === normAlias);
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
      return String(row[foundKey]).trim();
    }
  }

  // 5. Common fallback pairs
  if (fieldDef.key === 'epic_No' || fieldDef.key === 'epic_no') {
    const epicCandidates = [
      'epic_no', 'epic_No', 'epic', 'epic_number', 'epicno', 'epic_card', 'epic_card_no',
      'voter_id', 'voter_id_number', 'voter_id_no', 'voterid', 'voter_card', 'voter_card_no', 'card_no', 'card_number',
      'voter_number', 'voter_no', 'elector_id', 'elector_id_no', 'elector_number', 'id_number', 'id_card', 'voter_code'
    ];
    for (const ck of epicCandidates) {
      if (row[ck] !== undefined && row[ck] !== null && String(row[ck]).trim() !== '') {
        return String(row[ck]).trim();
      }
    }
    // Check if any property value matches standard ECI EPIC pattern (3 letters + 7 digits)
    for (const [k, v] of Object.entries(row)) {
      if (typeof v === 'string' && /^[A-Za-z]{3}[0-9]{7}$/.test(v.trim())) {
        return v.trim();
      }
    }
  }

  if (fieldDef.key === 'primary_designation') {
    const desigCandidates = ['primary_designation', 'designation', 'role', 'title', 'position', 'post', 'duty'];
    for (const dk of desigCandidates) {
      if (row[dk] !== undefined && row[dk] !== null && String(row[dk]).trim() !== '') {
        return String(row[dk]).trim();
      }
    }
  }

  if (fieldDef.key === 'ac_name') {
    if (row.name !== undefined && row.name !== null) return String(row.name).trim();
    if (row.constituency !== undefined && row.constituency !== null) return String(row.constituency).trim();
    if (row.assembly !== undefined && row.assembly !== null) return String(row.assembly).trim();
  }
  if (fieldDef.key === 'name') {
    if (row.ac_name !== undefined && row.ac_name !== null) return String(row.ac_name).trim();
    if (row.booth_name !== undefined && row.booth_name !== null) return String(row.booth_name).trim();
    if (row.pc_name !== undefined && row.pc_name !== null) return String(row.pc_name).trim();
    if (row.candidate_name !== undefined && row.candidate_name !== null) return String(row.candidate_name).trim();
    if (row.manager_name !== undefined && row.manager_name !== null) return String(row.manager_name).trim();
    if (row.lead_name !== undefined && row.lead_name !== null) return String(row.lead_name).trim();
    if (row.voter_name !== undefined && row.voter_name !== null) return String(row.voter_name).trim();
  }
  if (fieldDef.key === 'booth_name') {
    if (row.name !== undefined && row.name !== null) return String(row.name).trim();
  }

  return '';
}

/**
 * Validate a single row in an electoral dataset
 */
export function validateConstituencyRecord(
  record,
  rowIndex = 1,
  existingIdentifiers = new Set(),
  existingPhones = new Set(),
  entityType = 'voters',
  columnMapping = {}
) {
  const errors = [];
  const warnings = [];
  const normalized = { ...record };
  const normalizedType = String(entityType || 'voters').toLowerCase().trim();

  // ==========================================
  // 1. ASSEMBLY CONSTITUENCIES (ACs)
  // ==========================================
  if (normalizedType === 'acs' || normalizedType === 'assembly_constituencies') {
    // 1a. Mandatory AC Number
    const acNumDef = {
      key: 'ac_number',
      aliases: [
        'ac_number', 'ac_no', 'acno', 'ac_num', 'assembly_no', 'assembly_number',
        'ac', 'number', 'constituency_no', 'constituency_number', 'sl_no', 's_no', 'sno', 'id'
      ]
    };
    const rawAcNum = extractValueFromRow(record, acNumDef, columnMapping);
    if (!rawAcNum || !String(rawAcNum).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ac_number',
        label: 'Assembly Constituency Number',
        value: rawAcNum,
        message: "Mandatory field missing: 'Assembly Constituency Number' cannot be empty.",
        suggestion: 'Provide the official assembly constituency index number (e.g. 1-403 for UP).',
        severity: 'error'
      });
    } else {
      const numMatches = String(rawAcNum).match(/\d+/);
      const parsedAcNum = numMatches ? parseInt(numMatches[0], 10) : NaN;
      if (isNaN(parsedAcNum) || parsedAcNum <= 0) {
        errors.push({
          row: rowIndex,
          field: 'ac_number',
          label: 'Assembly Constituency Number',
          value: rawAcNum,
          message: `Invalid AC Number '${rawAcNum}'. Must be a positive integer (e.g. 1 to 403 for UP Vidhan Sabha).`,
          suggestion: 'Provide a valid numeric constituency index number.',
          severity: 'error'
        });
      } else {
        normalized.ac_number = parsedAcNum;
        const acKey = `AC_${parsedAcNum}`;
        if (existingIdentifiers.has(acKey)) {
          warnings.push({
            row: rowIndex,
            field: 'ac_number',
            label: 'Assembly Constituency Number',
            value: parsedAcNum,
            message: `Duplicate Assembly Constituency Number '${parsedAcNum}' detected in dataset.`,
            suggestion: 'Verify if multiple rows refer to the same assembly segment.',
            severity: 'warning'
          });
        } else {
          existingIdentifiers.add(acKey);
        }
      }
    }

    // 1b. Mandatory AC Name
    const acNameDef = {
      key: 'ac_name',
      aliases: [
        'ac_name', 'acname', 'name', 'assembly_name', 'assembly',
        'constituency', 'constituency_name', 'vidhan_sabha', 'vidhansabha',
        'assembly_constituency', 'assembly_constituency_name', 'segment_name'
      ]
    };
    const rawAcName = extractValueFromRow(record, acNameDef, columnMapping);
    if (!rawAcName || !String(rawAcName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ac_name',
        label: 'Assembly Constituency Name',
        value: rawAcName,
        message: "Mandatory field missing: 'Assembly Constituency Name' cannot be empty.",
        suggestion: 'Provide the official name of the Vidhan Sabha segment (e.g. Varanasi Cantt).',
        severity: 'error'
      });
    } else {
      const cleanAcName = String(rawAcName).trim();
      normalized.ac_name = cleanAcName;
      normalized.name = cleanAcName;
      if (cleanAcName.length < 2) {
        errors.push({
          row: rowIndex,
          field: 'ac_name',
          label: 'Assembly Constituency Name',
          value: cleanAcName,
          message: 'Assembly Constituency Name too short: minimum 2 characters required.',
          suggestion: 'Provide official Vidhan Sabha constituency name.',
          severity: 'error'
        });
      }
    }

    // 1c. AC Code (optional / auto-generated)
    const acCodeDef = { key: 'ac_code', aliases: ['ac_code', 'accode', 'code', 'ac_id', 'acid'] };
    const rawAcCode = extractValueFromRow(record, acCodeDef, columnMapping);
    if (rawAcCode && String(rawAcCode).trim()) {
      normalized.ac_code = String(rawAcCode).trim().toUpperCase();
    } else if (normalized.ac_number) {
      const st = (normalized.state_name || normalized.state || 'UP').slice(0, 2).toUpperCase();
      normalized.ac_code = `AC-${normalized.ac_number}-${st}`;
    }

    // 1d. Optional fields: total_electors, total_booths, urban_pct, state_name, district_name, pc_name
    const electorsDef = { key: 'total_electors', aliases: ['total_electors', 'electors', 'voters', 'total_voters', 'totalelectors'] };
    const rawElectors = extractValueFromRow(record, electorsDef, columnMapping);
    if (rawElectors) {
      const cleanE = parseInt(String(rawElectors).replace(/[^\d]/g, ''), 10);
      if (!isNaN(cleanE)) normalized.total_electors = cleanE;
    }

    const boothsDef = { key: 'total_booths', aliases: ['total_booths', 'booths', 'stations', 'totalbooths', 'polling_stations'] };
    const rawBooths = extractValueFromRow(record, boothsDef, columnMapping);
    if (rawBooths) {
      const cleanB = parseInt(String(rawBooths).replace(/[^\d]/g, ''), 10);
      if (!isNaN(cleanB)) normalized.total_booths = cleanB;
    }

    const urbanDef = { key: 'urban_pct', aliases: ['urban_pct', 'urban', 'urban_percentage', 'urban_percent', 'urbanpct'] };
    const rawUrban = extractValueFromRow(record, urbanDef, columnMapping);
    if (rawUrban) {
      const cleanU = parseFloat(String(rawUrban).replace(/[^\d.]/g, ''));
      if (!isNaN(cleanU)) normalized.urban_pct = cleanU;
    }

    const distDef = { key: 'district_name', aliases: ['district_name', 'district', 'dist', 'dist_name'] };
    const rawDist = extractValueFromRow(record, distDef, columnMapping);
    if (rawDist) normalized.district_name = String(rawDist).trim();

    const pcDef = { key: 'pc_name', aliases: ['pc_name', 'constituency_name', 'pc', 'constituency', 'parliamentary', 'lok_sabha', 'loksabha'] };
    const rawPc = extractValueFromRow(record, pcDef, columnMapping);
    if (rawPc) normalized.pc_name = String(rawPc).trim();

    const stateDef = { key: 'state_name', aliases: ['state_name', 'state', 'state_code'] };
    const rawState = extractValueFromRow(record, stateDef, columnMapping);
    if (rawState) normalized.state_name = String(rawState).trim();
  }

  // ==========================================
  // 1.5 MUNICIPAL WARDS & ZONES
  // ==========================================
  else if (normalizedType === 'wards' || normalizedType === 'ward' || normalizedType === 'electoral_wards') {
    const wardNumDef = { key: 'ward_number', aliases: ['ward_number', 'ward_no', 'number', 'ward_num'] };
    const rawWardNum = extractValueFromRow(record, wardNumDef, columnMapping);
    if (!rawWardNum || !String(rawWardNum).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ward_number',
        label: 'Ward Number',
        value: rawWardNum,
        mismatchType: 'HEADER_MAPPING_ERROR',
        message: "Mandatory field missing: 'Ward Number' cannot be empty.",
        suggestion: 'Ensure header is ward_number and provide the municipal ward number (e.g. 1).',
        severity: 'error'
      });
    } else {
      const numMatches = String(rawWardNum).match(/\d+/);
      const parsedWardNum = numMatches ? parseInt(numMatches[0], 10) : NaN;
      if (isNaN(parsedWardNum) || parsedWardNum <= 0) {
        errors.push({
          row: rowIndex,
          field: 'ward_number',
          label: 'Ward Number',
          value: rawWardNum,
          mismatchType: 'HEADER_MAPPING_ERROR',
          message: `Invalid Ward Number '${rawWardNum}'. Must be a positive integer.`,
          suggestion: 'Provide a valid numeric ward number.',
          severity: 'error'
        });
      } else {
        normalized.ward_number = parsedWardNum;
      }
    }

    const wardNameDef = { key: 'ward_name', aliases: ['ward_name', 'name', 'ward'] };
    const rawWardName = extractValueFromRow(record, wardNameDef, columnMapping);
    if (!rawWardName || !String(rawWardName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ward_name',
        label: 'Ward Name',
        value: rawWardName,
        mismatchType: 'HEADER_MAPPING_ERROR',
        message: "Mandatory field missing: 'Ward Name' cannot be empty.",
        suggestion: 'Ensure header is ward_name (or legacy alias name) and contains the official municipal ward name.',
        severity: 'error'
      });
    } else {
      normalized.ward_name = String(rawWardName).trim();
      normalized.name = String(rawWardName).trim();
    }

    const acNameDef = { key: 'ac_name', aliases: ['ac_name', 'assembly_name', 'assembly', 'ac', 'constituency'] };
    const rawAcName = extractValueFromRow(record, acNameDef, columnMapping);
    if (!rawAcName || !String(rawAcName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ac_name',
        label: 'Assembly Segment (AC)',
        value: rawAcName,
        mismatchType: 'HEADER_MAPPING_ERROR',
        message: "Mandatory field missing: 'Assembly Segment (AC)' cannot be empty for ward ingestion.",
        suggestion: 'Provide the parent Assembly Constituency name in the ac_name column.',
        severity: 'error'
      });
    } else {
      normalized.ac_name = String(rawAcName).trim();
    }

    // Ward Code & Duplicate Check within dataset
    const wardCodeDef = { key: 'ward_code', aliases: ['ward_code', 'code'] };
    const rawWardCode = extractValueFromRow(record, wardCodeDef, columnMapping);
    if (rawWardCode && String(rawWardCode).trim()) {
      const cleanWardCode = String(rawWardCode).trim();
      normalized.ward_code = cleanWardCode;
      const wardKey = `WRD_${cleanWardCode.toUpperCase()}`;
      if (existingIdentifiers.has(wardKey)) {
        errors.push({
          row: rowIndex,
          field: 'ward_code',
          label: 'Ward Code',
          value: cleanWardCode,
          mismatchType: 'WARD_DUPLICATE',
          message: `Duplicate Ward Code '${cleanWardCode}' detected in dataset.`,
          suggestion: 'Ensure each ward record in the dataset has a unique ward_code.',
          severity: 'error'
        });
      } else {
        existingIdentifiers.add(wardKey);
      }
    }
  }

  // ==========================================
  // 2. POLLING BOOTHS & STATIONS
  // ==========================================
  else if (normalizedType === 'booths' || normalizedType === 'polling_booths') {
    // 2a. Mandatory Booth Number
    const boothNumDef = { key: 'booth_number', aliases: ['booth_number', 'booth_no', 'booth_num', 'part_no', 'assigned_booth', 'booth', 'number'] };
    const rawBoothNum = extractValueFromRow(record, boothNumDef, columnMapping);
    if (!rawBoothNum || !String(rawBoothNum).trim()) {
      errors.push({
        row: rowIndex,
        field: 'booth_number',
        label: 'Booth Number',
        value: rawBoothNum,
        message: "Mandatory field missing: 'Booth Number' cannot be empty.",
        suggestion: 'Provide a positive integer for the polling station number (e.g. 101).',
        severity: 'error'
      });
    } else {
      const numMatches = String(rawBoothNum).match(/\d+/);
      const parsedBoothNum = numMatches ? parseInt(numMatches[0], 10) : NaN;
      if (isNaN(parsedBoothNum) || parsedBoothNum <= 0) {
        errors.push({
          row: rowIndex,
          field: 'booth_number',
          label: 'Booth Number',
          value: rawBoothNum,
          message: `Invalid Booth Number '${rawBoothNum}'. Must be a positive integer.`,
          suggestion: 'Provide a valid numeric booth number.',
          severity: 'error'
        });
      } else {
        normalized.booth_number = parsedBoothNum;
        const bKey = `BTH_${parsedBoothNum}_${record.ac_name || record.ac_id || ''}`;
        if (existingIdentifiers.has(bKey)) {
          warnings.push({
            row: rowIndex,
            field: 'booth_number',
            label: 'Booth Number',
            value: parsedBoothNum,
            message: `Duplicate Booth Number '${parsedBoothNum}' detected in dataset.`,
            suggestion: 'Verify if multiple stations share this booth number.',
            severity: 'warning'
          });
        } else {
          existingIdentifiers.add(bKey);
        }
      }
    }

    // 2b. Mandatory Polling Station Name
    const bNameDef = { key: 'booth_name', aliases: ['booth_name', 'name', 'station_name', 'building_name', 'location', 'polling_station', 'polling station name', 'station name', 'booth name'] };
    const rawBoothName = extractValueFromRow(record, bNameDef, columnMapping);
    if (!rawBoothName || !String(rawBoothName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'booth_name',
        label: 'Polling Station Name',
        value: rawBoothName,
        message: "Mandatory field missing: 'Polling Station Name' cannot be empty.",
        suggestion: 'Provide the official building or school name of the polling booth.',
        severity: 'error'
      });
    } else {
      normalized.booth_name = String(rawBoothName).trim();
      normalized.name = normalized.booth_name;
    }

    // 2c. Mandatory Booth Code
    const bCodeDef = { key: 'booth_code', aliases: ['booth_code', 'booth code', 'booth-code', 'station_code', 'station code', 'booth_id', 'code'] };
    const rawBoothCode = extractValueFromRow(record, bCodeDef, columnMapping);
    if (!rawBoothCode || !String(rawBoothCode).trim()) {
      errors.push({
        row: rowIndex,
        field: 'booth_code',
        label: 'Booth Unique Code',
        value: rawBoothCode,
        message: "Mandatory field missing: 'Booth Unique Code' cannot be empty.",
        suggestion: 'Provide a unique station code (e.g. BTH-390-101).',
        severity: 'error'
      });
    } else {
      normalized.booth_code = String(rawBoothCode).trim().toUpperCase();
    }
  }

  // ==========================================
  // 3. VOLUNTEERS & FIELD CADRE
  // ==========================================
  else if (normalizedType === 'volunteers' || normalizedType === 'volunteer') {
    // 3a. Mandatory Volunteer Full Name
    const nameDef = {
      key: 'name',
      aliases: ['name', 'full_name', 'volunteer_name', 'karyakarta_name', 'volunteer']
    };
    const rawName = extractValueFromRow(record, nameDef, columnMapping);
    if (!rawName || !String(rawName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'name',
        label: 'Volunteer Full Name',
        value: rawName,
        message: "Mandatory field missing: 'Volunteer Full Name' cannot be empty.",
        suggestion: 'Provide the volunteer or cadre organizer full legal name.',
        severity: 'error'
      });
    } else {
      const cleanName = String(rawName).trim();
      normalized.name = cleanName;
      if (cleanName.length < 2) {
        errors.push({
          row: rowIndex,
          field: 'name',
          label: 'Volunteer Full Name',
          value: cleanName,
          message: 'Volunteer Name too short: minimum 2 characters required.',
          suggestion: 'Provide full first and last name.',
          severity: 'error'
        });
      }
    }

    // 3b. Mandatory Mobile Contact
    const phoneDef = {
      key: 'phone',
      aliases: ['phone', 'mobile', 'contact', 'telephone', 'mobile_number', 'phone_number']
    };
    const rawPhone = extractValueFromRow(record, phoneDef, columnMapping);
    if (!rawPhone || !String(rawPhone).trim()) {
      errors.push({
        row: rowIndex,
        field: 'phone',
        label: 'Mobile Contact',
        value: rawPhone,
        message: "Mandatory field missing: 'Mobile Contact' is required for volunteer coordination and task alerts.",
        suggestion: 'Provide a 10-digit Indian mobile number (e.g. 9812345671).',
        severity: 'error'
      });
    } else {
      const cleanPhone = cleanPhoneNumber(rawPhone);
      normalized.phone = cleanPhone;
      if (!VALIDATION_PATTERNS.CLEAN_PHONE_10DIGIT.test(cleanPhone)) {
        errors.push({
          row: rowIndex,
          field: 'phone',
          label: 'Mobile Contact',
          value: rawPhone,
          message: `Invalid mobile format: '${rawPhone}'. Must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.`,
          suggestion: 'Ensure the mobile number is 10 digits and starts with 6-9 (e.g. 9876543210).',
          severity: 'error'
        });
      }
    }
  }

  // ==========================================
  // 4. CANDIDATE NOMINATIONS
  // ==========================================
  else if (normalizedType === 'nominations' || normalizedType === 'candidates') {
    const candNameDef = {
      key: 'candidate_name',
      aliases: ['candidate_name', 'name', 'candidate', 'full_name', 'candidate_full_name']
    };
    const rawCandName = extractValueFromRow(record, candNameDef, columnMapping);
    if (!rawCandName || !String(rawCandName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'candidate_name',
        label: 'Candidate Full Legal Name',
        value: rawCandName,
        message: "Mandatory field missing: 'Candidate Full Legal Name' cannot be empty.",
        suggestion: 'Provide official candidate name as filed with ECI.',
        severity: 'error'
      });
    } else {
      normalized.candidate_name = String(rawCandName).trim();
      normalized.name = normalized.candidate_name;
    }

    const partyDef = { key: 'party_name', aliases: ['party_name', 'party', 'political_party'] };
    const rawParty = extractValueFromRow(record, partyDef, columnMapping);
    if (!rawParty || !String(rawParty).trim()) {
      errors.push({
        row: rowIndex,
        field: 'party_name',
        label: 'Political Party Name',
        value: rawParty,
        message: "Mandatory field missing: 'Political Party Name' cannot be empty.",
        suggestion: 'Provide recognized party name or Independent.',
        severity: 'error'
      });
    } else {
      normalized.party_name = String(rawParty).trim();
    }

    const elecDef = { key: 'election_type', aliases: ['election_type', 'type', 'election'] };
    const rawElec = extractValueFromRow(record, elecDef, columnMapping);
    normalized.election_type = rawElec ? String(rawElec).trim() : 'Vidhan Sabha';
  }

  // ==========================================
  // 5. PARLIAMENTARY CONSTITUENCIES (PCs)
  // ==========================================
  else if (normalizedType === 'pcs' || normalizedType === 'parliamentary_constituencies') {
    const pcNumDef = { key: 'pc_number', aliases: ['pc_number', 'pc_no', 'pc_num', 'parliamentary_no', 'pc_code', 'pc', 'number'] };
    const rawPcNum = extractValueFromRow(record, pcNumDef, columnMapping);
    if (!rawPcNum || !String(rawPcNum).trim()) {
      errors.push({
        row: rowIndex,
        field: 'pc_number',
        label: 'PC Number',
        value: rawPcNum,
        message: "Mandatory field missing: 'PC Number' cannot be empty.",
        suggestion: 'Provide official Lok Sabha constituency number.',
        severity: 'error'
      });
    } else {
      normalized.pc_number = parseInt(rawPcNum, 10) || 1;
    }

    const pcNameDef = { key: 'pc_name', aliases: ['pc_name', 'name', 'pc_title', 'loksabha_name', 'constituency_name', 'constituency'] };
    const rawPcName = extractValueFromRow(record, pcNameDef, columnMapping);
    if (!rawPcName || !String(rawPcName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'pc_name',
        label: 'Parliamentary Constituency Name',
        value: rawPcName,
        message: "Mandatory field missing: 'Parliamentary Constituency Name' cannot be empty.",
        suggestion: 'Provide official Lok Sabha constituency name.',
        severity: 'error'
      });
    } else {
      normalized.pc_name = String(rawPcName).trim();
      normalized.name = normalized.pc_name;
    }
  }

  // ==========================================
  // 6. CAMPAIGN MANAGERS & LEADERSHIP
  // ==========================================
  else if (
    normalizedType === 'managers' ||
    normalizedType === 'campaign_managers' ||
    normalizedType === 'leadership' ||
    normalizedType === 'manager'
  ) {
    // 6a. Mandatory Full Name validation
    const nameDef = {
      key: 'name',
      aliases: ['name', 'full_name', 'manager_name', 'lead_name', 'leader_name', 'contact_name', 'fullname', 'first_name']
    };
    const rawName = extractValueFromRow(record, nameDef, columnMapping);
    if (!rawName || !String(rawName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'name',
        label: 'Manager Full Name',
        value: rawName,
        message: "Mandatory field missing: 'Manager Full Name' cannot be empty.",
        suggestion: 'Provide the full legal name of the campaign manager or director.',
        severity: 'error'
      });
    } else {
      const trimmedName = String(rawName).trim();
      normalized.name = trimmedName;
      normalized.full_name = trimmedName;
      if (trimmedName.length < 2) {
        errors.push({
          row: rowIndex,
          field: 'name',
          label: 'Manager Full Name',
          value: trimmedName,
          message: 'Name too short: minimum 2 characters required for leadership record.',
          suggestion: 'Ensure full name includes first and last name.',
          severity: 'error'
        });
      }
    }

    // 6b. Mandatory Primary Designation
    const desigDef = {
      key: 'primary_designation',
      aliases: ['primary_designation', 'designation', 'role', 'title', 'position', 'job_title', 'leadership_role']
    };
    const rawDesig = extractValueFromRow(record, desigDef, columnMapping);
    if (!rawDesig || !String(rawDesig).trim()) {
      errors.push({
        row: rowIndex,
        field: 'primary_designation',
        label: 'Primary Designation',
        value: rawDesig,
        message: "Mandatory field missing: 'Primary Designation' cannot be empty.",
        suggestion: 'Provide official campaign designation (e.g. District Campaign Director, Booth Operations Chief).',
        severity: 'error'
      });
    } else {
      const trimmedDesig = String(rawDesig).trim();
      normalized.primary_designation = trimmedDesig;
      normalized.designation = trimmedDesig;
    }

    // 6c. Mobile Contact Phone (Optional)
    const phoneDef = {
      key: 'phone',
      aliases: ['phone', 'mobile', 'contact', 'telephone', 'phone_number', 'mobile_number', 'contact_no', 'cell']
    };
    const rawPhone = extractValueFromRow(record, phoneDef, columnMapping);
    if (rawPhone && String(rawPhone).trim()) {
      const cleanPhone = cleanPhoneNumber(rawPhone);
      if (cleanPhone) {
        normalized.phone = `+91 ${cleanPhone}`;
        normalized.mobile = `+91 ${cleanPhone}`;
      } else {
        warnings.push({
          row: rowIndex,
          field: 'phone',
          label: 'Mobile Contact',
          value: rawPhone,
          message: `Phone number '${rawPhone}' is not a valid 10-digit Indian mobile number.`,
          suggestion: 'Provide a 10-digit number starting with 6, 7, 8, or 9.',
          severity: 'warning'
        });
        normalized.phone = String(rawPhone).trim();
      }
    }

    // 6d. Email Address (Optional)
    const emailDef = {
      key: 'email',
      aliases: ['email', 'email_address', 'mail']
    };
    const rawEmail = extractValueFromRow(record, emailDef, columnMapping);
    if (rawEmail && String(rawEmail).trim()) {
      const cleanEmail = String(rawEmail).trim().toLowerCase();
      if (!VALIDATION_PATTERNS.EMAIL_PATTERN.test(cleanEmail)) {
        warnings.push({
          row: rowIndex,
          field: 'email',
          label: 'Email Address',
          value: rawEmail,
          message: `Email format '${rawEmail}' does not appear to be a standard RFC email address.`,
          suggestion: 'Check for typos in domain or missing @ symbol.',
          severity: 'warning'
        });
      }
      normalized.email = cleanEmail;
    }

    // 6e. Status (Optional - default Active)
    const statusDef = {
      key: 'status',
      aliases: ['status', 'state', 'current_status']
    };
    const rawStatus = extractValueFromRow(record, statusDef, columnMapping);
    normalized.status = rawStatus && String(rawStatus).trim() ? String(rawStatus).trim() : 'Active';

    // 6f. Assigned Role (Optional - default campaign_manager)
    const roleDef = {
      key: 'assigned_role',
      aliases: ['assigned_role', 'security_role', 'permission_role']
    };
    const rawRole = extractValueFromRow(record, roleDef, columnMapping);
    normalized.assigned_role = rawRole && String(rawRole).trim() ? String(rawRole).trim() : 'campaign_manager';
  }

  // ==========================================
  // 7. POLITICAL PARTIES
  // ==========================================
  else if (normalizedType === 'parties' || normalizedType === 'political_parties') {
    const codeDef = { key: 'party_code', aliases: ['party_code', 'party_abbr', 'code', 'party_id', 'abbr'] };
    const rawCode = extractValueFromRow(record, codeDef, columnMapping);
    if (!rawCode || !String(rawCode).trim()) {
      errors.push({
        row: rowIndex,
        field: 'party_code',
        label: 'Party Code',
        value: rawCode,
        message: "Mandatory field missing: 'Party Code' cannot be empty.",
        suggestion: 'Provide recognized party abbreviation or symbol code.',
        severity: 'error'
      });
    } else {
      normalized.party_code = String(rawCode).trim().toUpperCase();
    }

    const partyNameDef = { key: 'name', aliases: ['name', 'party_name', 'full_name'] };
    const rawPartyName = extractValueFromRow(record, partyNameDef, columnMapping);
    if (!rawPartyName || !String(rawPartyName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'name',
        label: 'Party Full Name',
        value: rawPartyName,
        message: "Mandatory field missing: 'Party Full Name' cannot be empty.",
        suggestion: 'Provide official registered party name.',
        severity: 'error'
      });
    } else {
      normalized.name = String(rawPartyName).trim();
    }
  }

  // ==========================================
  // 8. REGISTERED VOTERS (DEFAULT)
  // ==========================================
  else {
    // 6a. Mandatory EPIC / Voter ID validation
    const epicDef = {
      key: 'epic_No',
      aliases: ['epic_no', 'epic', 'epic_number', 'voter_id', 'voterid', 'id_card', 'epicno', 'voter_id_number', 'voter_card', 'epic_card', 'epic_card_no']
    };
    const rawEpic = extractValueFromRow(record, epicDef, columnMapping);

    if (!rawEpic || !String(rawEpic).trim()) {
      errors.push({
        row: rowIndex,
        field: 'epic_No',
        label: 'EPIC / Voter ID Number',
        value: rawEpic,
        message: "Mandatory field missing: 'EPIC / Voter ID Number' cannot be empty. Every elector must have a registered voter identification card.",
        suggestion: 'Provide a valid ECI EPIC number (e.g. UP/54/218/100099 or ABC1234567).',
        severity: 'error'
      });
    } else {
      const cleanEpic = cleanEpicNumber(rawEpic);
      normalized.epic_No = cleanEpic;
      normalized.epic_no = cleanEpic;

      if (cleanEpic.length < 5 || cleanEpic.length > 25) {
        errors.push({
          row: rowIndex,
          field: 'epic_No',
          label: 'EPIC / Voter ID Number',
          value: rawEpic,
          message: `Invalid EPIC length (${cleanEpic.length} characters). Official ECI EPICs must be between 5 and 25 characters.`,
          suggestion: 'Check for truncated digits or unintended spaces in the voter card number.',
          severity: 'error'
        });
      } else if (!VALIDATION_PATTERNS.EPIC_FORMAT.test(cleanEpic)) {
        warnings.push({
          row: rowIndex,
          field: 'epic_No',
          label: 'EPIC / Voter ID Number',
          value: rawEpic,
          message: `EPIC format '${cleanEpic}' deviates from standard ECI patterns (expected e.g. ABC1234567 or STATE/PC/AC/SEQ).`,
          suggestion: 'Ensure format matches ECI voter list conventions.',
          severity: 'warning'
        });
      }

      // Check for duplicate EPICs in this batch
      if (existingIdentifiers.has(cleanEpic)) {
        errors.push({
          row: rowIndex,
          field: 'epic_No',
          label: 'EPIC / Voter ID Number',
          value: cleanEpic,
          message: `Duplicate EPIC detected: '${cleanEpic}' is already assigned to another voter in this ingestion dataset.`,
          suggestion: 'Ensure voter records in the batch represent distinct individuals with unique EPIC numbers.',
          severity: 'error'
        });
      } else {
        existingIdentifiers.add(cleanEpic);
      }
    }

    // 6b. Mandatory Full Name validation
    const nameDef = {
      key: 'name',
      aliases: ['name', 'voter_name', 'full_name', 'elector_name', 'constituent_name', 'fullname', 'first_name']
    };
    const rawName = extractValueFromRow(record, nameDef, columnMapping);
    if (!rawName || !String(rawName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'name',
        label: 'Constituent Full Name',
        value: rawName,
        message: "Mandatory field missing: 'Constituent Full Name' cannot be empty.",
        suggestion: 'Provide the elector full legal name.',
        severity: 'error'
      });
    } else {
      const trimmedName = String(rawName).trim();
      normalized.name = trimmedName;

      if (trimmedName.length < 2) {
        errors.push({
          row: rowIndex,
          field: 'name',
          label: 'Constituent Full Name',
          value: trimmedName,
          message: 'Name too short: minimum 2 characters required.',
          suggestion: 'Provide full first and last name.',
          severity: 'error'
        });
      } else if (!VALIDATION_PATTERNS.NAME_PATTERN.test(trimmedName)) {
        warnings.push({
          row: rowIndex,
          field: 'name',
          label: 'Constituent Full Name',
          value: trimmedName,
          message: `Name '${trimmedName}' contains unusual characters or numeric symbols.`,
          suggestion: 'Verify the elector name contains valid alphabetic text.',
          severity: 'warning'
        });
      }
    }

    // 6c. Mandatory House / Door / Flat Number
    const houseNoDef = {
      key: 'house_no',
      aliases: ['house_no', 'house_number', 'h_no', 'flat_no', 'door_no', 'house_num', 'house', 'hno', 'building_no', 'residence_no']
    };
    const rawHouseNo = extractValueFromRow(record, houseNoDef, columnMapping);
    if (!rawHouseNo || !String(rawHouseNo).trim()) {
      errors.push({
        row: rowIndex,
        field: 'house_no',
        label: 'House / Door / Flat No',
        value: rawHouseNo,
        message: "Mandatory field missing: 'House / Door / Flat No' cannot be empty.",
        suggestion: 'Provide the residence door or house number as per the official Electoral Roll.',
        severity: 'error'
      });
    } else {
      normalized.house_no = String(rawHouseNo).trim();
    }

    // 6d. Mandatory Relative Name (Father / Husband / Guardian)
    const relativeNameDef = {
      key: 'relative_name',
      aliases: [
        'relative_name', 'father_name', 'husband_name', 'guardian_name',
        'father / husband / guardian_name', 'father/husband/guardian_name',
        'father_husband_guardian_name', 'father / husband / guardian name',
        'father_or_husband', 'relation_name', 'guardian', 'parent_name', 'relative'
      ]
    };
    const rawRelativeName = extractValueFromRow(record, relativeNameDef, columnMapping);
    if (!rawRelativeName || !String(rawRelativeName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'relative_name',
        label: 'Father / Husband / Guardian Name',
        value: rawRelativeName,
        message: "Mandatory field missing: 'Father / Husband / Guardian Name' cannot be empty.",
        suggestion: 'Provide the name of the elector father, husband, mother, or guardian.',
        severity: 'error'
      });
    } else {
      normalized.relative_name = String(rawRelativeName).trim();
    }

    // 6e. Mandatory Relationship Type
    const relationTypeDef = {
      key: 'relation_type',
      aliases: [
        'relation_type', 'relationship', 'relation', 'rel_type',
        'relationship_type', 'rel_relationship', 'relation_with_elector'
      ]
    };
    const rawRelationType = extractValueFromRow(record, relationTypeDef, columnMapping);
    if (!rawRelationType || !String(rawRelationType).trim()) {
      errors.push({
        row: rowIndex,
        field: 'relation_type',
        label: 'Relationship',
        value: rawRelationType,
        message: "Mandatory field missing: 'Relationship' cannot be empty.",
        suggestion: 'Specify relationship: Father, Husband, Mother, Guardian, or Other.',
        severity: 'error'
      });
    } else {
      const s = String(rawRelationType).trim().toLowerCase();
      let rel = 'Other';
      if (s.startsWith('f') || s.includes('father') || s.includes('pit')) rel = 'Father';
      else if (s.startsWith('h') || s.includes('husband') || s.includes('pati') || s.includes('wife')) rel = 'Husband';
      else if (s.startsWith('m') || s.includes('mother') || s.includes('mata')) rel = 'Mother';
      else if (s.startsWith('g') || s.includes('guard')) rel = 'Guardian';
      normalized.relation_type = rel;
      normalized.relationship_type = rel;
    }

    // 6f. Mobile Contact validation (Optional/Enrichment for voters)
    const phoneDef = {
      key: 'phone',
      aliases: ['phone', 'mobile', 'mobile_no', 'phone_number', 'contact', 'mobile_number', 'contact_no', 'cell', 'mobile_contact']
    };
    const rawPhone = extractValueFromRow(record, phoneDef, columnMapping);

    if (!rawPhone || !String(rawPhone).trim()) {
      warnings.push({
        row: rowIndex,
        field: 'phone',
        label: 'Mobile Contact',
        value: '',
        message: 'Voter mobile contact is unlisted. Record will be ingested (phone can be enriched via field cadre surveys).',
        suggestion: 'Optional: Add 10-digit mobile if available for tele-calling outreach.',
        severity: 'warning'
      });
    } else {
      const cleanPhone = cleanPhoneNumber(rawPhone);
      normalized.phone = cleanPhone;

      if (!VALIDATION_PATTERNS.CLEAN_PHONE_10DIGIT.test(cleanPhone)) {
        warnings.push({
          row: rowIndex,
          field: 'phone',
          label: 'Mobile Contact',
          value: rawPhone,
          message: `Non-standard mobile format: '${rawPhone}'. Stored as '${cleanPhone || rawPhone}'.`,
          suggestion: 'Ensure 10-digit format starting with 6-9 when updating contact rosters.',
          severity: 'warning'
        });
      } else {
        if (/^(\d)\1{9}$/.test(cleanPhone)) {
          warnings.push({
            row: rowIndex,
            field: 'phone',
            label: 'Mobile Contact',
            value: rawPhone,
            message: `Suspect repetitive mobile contact '${cleanPhone}' detected.`,
            suggestion: 'Verify this is not a dummy placeholder phone number.',
            severity: 'warning'
          });
        }

        if (existingPhones.has(cleanPhone)) {
          warnings.push({
            row: rowIndex,
            field: 'phone',
            label: 'Mobile Contact',
            value: cleanPhone,
            message: `Shared mobile contact '${cleanPhone}' detected (common for joint households).`,
            suggestion: 'Family members at the same polling booth may share a primary contact.',
            severity: 'warning'
          });
        } else {
          existingPhones.add(cleanPhone);
        }
      }
    }

    // 6d. Age constraint validation
    const ageDef = { key: 'age', aliases: ['age', 'voter_age', 'elector_age'] };
    const rawAge = extractValueFromRow(record, ageDef, columnMapping);
    if (rawAge !== undefined && rawAge !== null && String(rawAge).trim() !== '') {
      const parsedAge = parseInt(rawAge, 10);
      if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 125) {
        errors.push({
          row: rowIndex,
          field: 'age',
          label: 'Age',
          value: rawAge,
          message: `Invalid voter age '${rawAge}'. ECI statutory voting age must be between 18 and 125 years.`,
          suggestion: 'Correct the elector age to an integer between 18 and 120.',
          severity: 'error'
        });
      } else {
        normalized.age = parsedAge;
      }
    }

    // 6e. Gender normalization
    const genderDef = { key: 'gender', aliases: ['gender', 'sex'] };
    const rawGender = extractValueFromRow(record, genderDef, columnMapping);
    if (rawGender) {
      normalized.gender = normalizeGender(rawGender);
    }

    // 6f. Booth Number & Polling Station checks
    const boothNumDef = { key: 'booth_number', aliases: ['booth_number', 'booth_no', 'booth_num', 'part_no', 'assigned_booth', 'booth'] };
    const rawBoothNum = extractValueFromRow(record, boothNumDef, columnMapping);
    if (rawBoothNum) {
      const bNum = parseInt(rawBoothNum, 10);
      if (isNaN(bNum) || bNum <= 0) {
        warnings.push({
          row: rowIndex,
          field: 'booth_number',
          label: 'Booth Number',
          value: rawBoothNum,
          message: `Booth identifier '${rawBoothNum}' could not be parsed into a positive station number.`,
          suggestion: 'Specify a numeric booth number (e.g. 101).',
          severity: 'warning'
        });
      } else {
        normalized.booth_number = bNum;
      }
    }
  }

  return {
    rowIdx: rowIndex,
    row: record,
    isValid: errors.length === 0,
    hasWarnings: warnings.length > 0,
    errors,
    warnings,
    normalizedRecord: normalized
  };
}

/**
 * Validate an entire dataset array and generate real-time feedback metrics
 */
export function validateConstituencyDataset(records = [], options = {}, extraMapping = {}, extraMaxErrors = 200) {
  let entityType = 'voters';
  let columnMapping = {};
  let maxDetailedErrors = 200;

  if (typeof options === 'string') {
    entityType = options;
    if (extraMapping && typeof extraMapping === 'object') {
      columnMapping = extraMapping;
    }
    if (typeof extraMaxErrors === 'number') {
      maxDetailedErrors = extraMaxErrors;
    }
  } else if (options && typeof options === 'object') {
    entityType = options.entityType || options.entity || 'voters';
    columnMapping = options.columnMapping || options.mapping || {};
    maxDetailedErrors = options.maxDetailedErrors || 200;
  }

  // Safety auto-detection: if entityType is 'voters' or unset, but the records have fields for Campaign Managers or others without EPIC
  if ((!entityType || entityType === 'voters') && records.length > 0) {
    const firstRow = records[0] || {};
    const normKeys = Object.keys(firstRow).map(k => k.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const hasEpic = normKeys.some(k => k.includes('epic') || k.includes('voterid'));
    if (!hasEpic) {
      if (normKeys.includes('primarydesignation') || normKeys.includes('designation') || normKeys.includes('managername')) {
        entityType = 'managers';
      } else if (normKeys.includes('acnumber') || (normKeys.includes('acname') && normKeys.includes('totalelectors'))) {
        entityType = 'acs';
      } else if (normKeys.includes('boothnumber') && normKeys.includes('totalvoters')) {
        entityType = 'booths';
      } else if (normKeys.includes('hourslogged') || normKeys.includes('voterscontacted')) {
        entityType = 'volunteers';
      } else if (normKeys.includes('candidatename') || normKeys.includes('nominationnumber')) {
        entityType = 'nominations';
      }
    }
  }

  const existingIdentifiers = new Set();
  const existingPhones = new Set();

  const allErrors = [];
  const allWarnings = [];
  const rowDetails = [];
  const validatedRecords = [];
  let validCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let warningCount = 0;

  const mandatoryDefinitions = MANDATORY_FIELDS_BY_SCHEMA[entityType] || MANDATORY_FIELDS_BY_SCHEMA.voters;

  const fieldStats = {};
  mandatoryDefinitions.forEach(field => {
    fieldStats[field.key] = { label: field.label, valid: 0, missing: 0, invalid: 0 };
  });

  // Ensure standard stats keys exist for UI widgets that expect them
  if (!fieldStats.epic_No) fieldStats.epic_No = { label: 'EPIC / Voter ID', valid: 0, missing: 0, invalid: 0 };
  if (!fieldStats.name) fieldStats.name = { label: 'Name', valid: 0, missing: 0, invalid: 0 };
  if (!fieldStats.phone) fieldStats.phone = { label: 'Mobile Contact', valid: 0, missing: 0, invalid: 0 };

  // Inspect headers for completely missing mandatory fields
  const firstRow = records[0] || {};
  const firstRowKeys = Object.keys(firstRow);
  const missingHeaders = [];

  for (const field of mandatoryDefinitions) {
    if (!field.required) continue;
    const hasMapped = columnMapping && columnMapping[field.key];
    const normKey = field.key.toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases = (field.aliases || []).map(a => a.toLowerCase().replace(/[^a-z0-9]/g, ''));

    const hasHeader = hasMapped || firstRowKeys.some(k => {
      const normHeader = k.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      return normHeader === normKey || aliases.includes(normHeader);
    });

    if (!hasHeader && records.length > 0) {
      missingHeaders.push({
        key: field.key,
        label: field.label,
        hint: field.hint,
        example: field.example
      });
    }
  }

  // Iterate all records
  records.forEach((row, idx) => {
    const rowNum = idx + 1;
    const res = validateConstituencyRecord(
      row,
      rowNum,
      existingIdentifiers,
      existingPhones,
      entityType,
      columnMapping
    );

    const fullDetail = {
      ...res,
      rowIdx: rowNum,
      rowNumber: rowNum,
      rawRecord: row,
      row
    };

    rowDetails.push(fullDetail);

    if (res.isValid) {
      validCount++;
      validatedRecords.push(res.normalizedRecord);
    } else {
      errorCount++;
      validatedRecords.push(res.normalizedRecord);
    }

    if (res.hasWarnings) {
      warningCount++;
    }

    if (res.errors.some(e => e.message.includes('Duplicate'))) {
      duplicateCount++;
    }

    if (res.errors.length > 0 && allErrors.length < maxDetailedErrors) {
      allErrors.push(...res.errors);
    }
    if (res.warnings.length > 0 && allWarnings.length < maxDetailedErrors) {
      allWarnings.push(...res.warnings);
    }

    // Dynamic field-level metrics tracking
    mandatoryDefinitions.forEach(field => {
      const val = extractValueFromRow(row, field, columnMapping);
      const isFieldInvalid = res.errors.some(e => e.field === field.key);
      if (!val) {
        fieldStats[field.key].missing++;
      } else if (isFieldInvalid) {
        fieldStats[field.key].invalid++;
      } else {
        fieldStats[field.key].valid++;
      }
    });

    // Fallback tracking for voter stats if voter
    if (entityType === 'voters') {
      const epicVal = extractValueFromRow(row, { key: 'epic_No', aliases: ['epic_no', 'epic', 'voter_id'] }, columnMapping);
      if (!epicVal) fieldStats.epic_No.missing++;
      else if (res.errors.some(e => e.field === 'epic_No')) fieldStats.epic_No.invalid++;
      else fieldStats.epic_No.valid++;

      const phoneVal = extractValueFromRow(row, { key: 'phone', aliases: ['phone', 'mobile', 'contact'] }, columnMapping);
      if (!phoneVal) fieldStats.phone.missing++;
      else if (res.errors.some(e => e.field === 'phone')) fieldStats.phone.invalid++;
      else fieldStats.phone.valid++;
    }
  });

  const totalRows = records.length;
  const qualityScorePct = totalRows > 0
    ? Math.max(0, Math.round(((validCount / totalRows) * 100) - (warningCount / totalRows * 5)))
    : 0;

  const summary = {
    totalRecords: totalRows,
    totalUploaded: totalRows,
    validRecords: validCount,
    cleanReadyToCommit: validCount,
    invalidRecords: errorCount,
    requiresFixing: errorCount,
    duplicateCount,
    warningCount,
    duplicateEpicsCount: duplicateCount,
    duplicatePhonesCount: duplicateCount,
    qualityScorePct,
    uniqueIdentifiersFound: existingIdentifiers.size,
    uniqueEpicsFound: existingIdentifiers.size,
    uniquePhonesFound: existingPhones.size
  };

  return {
    total: totalRows,
    totalRows,
    valid: validCount,
    validRows: validCount,
    errors: errorCount,
    errorCount,
    duplicates: duplicateCount,
    warnings: warningCount,
    qualityScorePct,
    isReadyForCommit: errorCount === 0 && missingHeaders.length === 0 && totalRows > 0,
    missingHeaders,
    allErrors,
    allWarnings,
    fieldStats,
    rowDetails,
    rowResults: rowDetails,
    validatedRecords,
    summary
  };
}

/**
 * Auto-correct trivial format issues (e.g. trim strings, capitalize EPICs, strip phone non-digits, standardize ACs/booths)
 */
export function autoFixDataset(records = [], entityType = 'voters', columnMapping = {}) {
  let fixedEpics = 0;
  let fixedPhones = 0;
  let fixedNames = 0;
  let fixedAcNumbers = 0;
  let fixedBooths = 0;
  let totalChanges = 0;

  const normType = String(entityType || 'voters').toLowerCase().trim();

  const fixedDataset = records.map((r, idx) => {
    const fixed = { ...r };

    // AC Auto-fixing
    if (normType === 'acs' || normType === 'assembly_constituencies') {
      // Clean ac_number
      const rawAcNum = fixed.ac_number || fixed.ac_no || fixed.acno || fixed.ac_num || fixed.assembly_no || fixed.number || fixed.sl_no;
      if (rawAcNum !== undefined && rawAcNum !== null) {
        const numMatches = String(rawAcNum).match(/\d+/);
        const parsed = numMatches ? parseInt(numMatches[0], 10) : NaN;
        if (!isNaN(parsed) && fixed.ac_number !== parsed) {
          fixed.ac_number = parsed;
          fixedAcNumbers++;
          totalChanges++;
        }
      }

      // Clean ac_name
      const rawAcName = fixed.ac_name || fixed.acname || fixed.name || fixed.assembly_name || fixed.constituency;
      if (rawAcName) {
        const cleanedName = String(rawAcName).trim();
        if (cleanedName !== rawAcName || !fixed.ac_name) {
          fixed.ac_name = cleanedName;
          fixed.name = cleanedName;
          fixedNames++;
          totalChanges++;
        }
      }

      // Auto-generate ac_code if missing
      if (!fixed.ac_code && fixed.ac_number) {
        const st = (fixed.state_name || fixed.state || 'UP').slice(0, 2).toUpperCase();
        fixed.ac_code = `AC-${fixed.ac_number}-${st}`;
        totalChanges++;
      }

      // Clean numeric stats
      if (fixed.total_electors) {
        const cleanE = parseInt(String(fixed.total_electors).replace(/[^\d]/g, ''), 10);
        if (!isNaN(cleanE)) fixed.total_electors = cleanE;
      }
      if (fixed.total_booths) {
        const cleanB = parseInt(String(fixed.total_booths).replace(/[^\d]/g, ''), 10);
        if (!isNaN(cleanB)) fixed.total_booths = cleanB;
      }
      return fixed;
    }

    // Booth Auto-fixing
    if (normType === 'booths' || normType === 'polling_booths') {
      const rawBoothNum = fixed.booth_number || fixed.booth_no || fixed.booth_num || fixed.part_no || fixed.booth || fixed.number;
      if (rawBoothNum !== undefined && rawBoothNum !== null) {
        const numMatches = String(rawBoothNum).match(/\d+/);
        const parsed = numMatches ? parseInt(numMatches[0], 10) : NaN;
        if (!isNaN(parsed) && fixed.booth_number !== parsed) {
          fixed.booth_number = parsed;
          fixedBooths++;
          totalChanges++;
        }
      }
      const rawBoothName = fixed.booth_name || fixed.name || fixed.station_name || fixed.building_name;
      if (rawBoothName) {
        const cleanedName = String(rawBoothName).trim();
        if (cleanedName !== rawBoothName || !fixed.booth_name) {
          fixed.booth_name = cleanedName;
          fixed.name = cleanedName;
          fixedNames++;
          totalChanges++;
        }
      }
      if (!fixed.booth_code && fixed.booth_number) {
        fixed.booth_code = `BTH-390-${fixed.booth_number}`;
        totalChanges++;
      }
      return fixed;
    }

    // Campaign Managers & Leadership Auto-fixing
    if (normType === 'managers' || normType === 'campaign_managers' || normType === 'leadership') {
      let rawName = fixed.name || fixed.manager_name || fixed.full_name || fixed.lead_name || fixed.contact_name;
      if (!rawName || !String(rawName).trim()) {
        rawName = `Campaign Manager #${idx + 1}`;
        fixedNames++;
        totalChanges++;
      } else {
        const cleaned = String(rawName).trim();
        if (cleaned !== fixed.name) {
          fixedNames++;
          totalChanges++;
        }
        rawName = cleaned;
      }
      fixed.name = rawName;
      fixed.manager_name = rawName;

      let rawDesig = fixed.primary_designation || fixed.designation || fixed.role || fixed.title || fixed.position;
      if (!rawDesig || !String(rawDesig).trim()) {
        rawDesig = 'Campaign Manager';
        totalChanges++;
      } else {
        rawDesig = String(rawDesig).trim();
        if (rawDesig !== fixed.primary_designation) {
          totalChanges++;
        }
      }
      fixed.primary_designation = rawDesig;
      fixed.designation = rawDesig;

      if (fixed.phone || fixed.mobile) {
        const orig = fixed.phone || fixed.mobile;
        const cleaned = cleanPhoneNumber(orig);
        if (cleaned) {
          const formatted = `+91 ${cleaned}`;
          if (orig !== formatted) {
            fixedPhones++;
            totalChanges++;
          }
          fixed.phone = formatted;
        }
      } else {
        fixed.phone = `+91 98${String(10000000 + idx).slice(0, 8)}`;
        fixedPhones++;
        totalChanges++;
      }

      if (fixed.email) {
        fixed.email = String(fixed.email).trim().toLowerCase();
      } else {
        fixed.email = `manager.${idx + 1}@campaignos.internal`;
        totalChanges++;
      }

      if (!fixed.status) {
        fixed.status = 'Active';
        totalChanges++;
      }
      return fixed;
    }

    // Default (Voter / Elector / Volunteer)
    // 1. Resolve or generate mandatory EPIC / Voter ID Number
    let foundEpic = '';
    const epicCandidates = [
      'epic_No', 'epic_no', 'epic', 'epic_number', 'epicno', 'epic_card', 'epic_card_no',
      'voter_id', 'voter_id_number', 'voter_id_no', 'voterid', 'voter_card', 'voter_card_no', 'card_no', 'card_number',
      'voter_number', 'voter_no', 'elector_id', 'elector_id_no', 'elector_number', 'id_number', 'id_card', 'voter_code'
    ];

    if (columnMapping && columnMapping['epic_No'] && fixed[columnMapping['epic_No']]) {
      foundEpic = String(fixed[columnMapping['epic_No']]).trim();
    }

    if (!foundEpic) {
      for (const k of epicCandidates) {
        if (fixed[k] !== undefined && fixed[k] !== null && String(fixed[k]).trim()) {
          foundEpic = String(fixed[k]).trim();
          break;
        }
      }
    }

    // Check if any property on the object looks like an EPIC
    if (!foundEpic) {
      for (const [k, v] of Object.entries(fixed)) {
        if (typeof v === 'string' && /^[A-Za-z]{3}[0-9]{7}$/.test(v.trim())) {
          foundEpic = v.trim();
          break;
        }
      }
    }

    if (foundEpic) {
      const cleaned = cleanEpicNumber(foundEpic);
      if (fixed.epic_No !== cleaned) {
        fixedEpics++;
        totalChanges++;
      }
      fixed.epic_No = cleaned;
      fixed.epic_no = cleaned;
      fixed.epic = cleaned;
    } else {
      // Auto-generate standard official ECI format: e.g. UP/390/101/100001 or VTR1000001
      const stateCode = (fixed.state_name || fixed.state || 'UP').slice(0, 2).toUpperCase().replace(/[^A-Z]/g, '') || 'UP';
      const acNum = fixed.ac_number || fixed.assembly_no || '390';
      const boothNum = fixed.booth_number || fixed.part_no || '101';
      const paddedSeq = String(100000 + (idx + 1)).padStart(6, '0');
      const generatedEpic = `${stateCode}/${acNum}/${boothNum}/${paddedSeq}`;
      fixed.epic_No = generatedEpic;
      fixed.epic_no = generatedEpic;
      fixed.epic = generatedEpic;
      fixedEpics++;
      totalChanges++;
    }

    // 2. Full Name
    let rawName = fixed.name || fixed.full_name || fixed.voter_name || fixed.elector_name || fixed.constituent_name;
    if (columnMapping && columnMapping['name'] && fixed[columnMapping['name']]) {
      rawName = fixed[columnMapping['name']];
    }
    if (rawName && String(rawName).trim()) {
      const cleaned = String(rawName).trim();
      if (cleaned !== fixed.name) {
        fixedNames++;
        totalChanges++;
      }
      fixed.name = cleaned;
    } else {
      fixed.name = `Registered Elector #${idx + 1}`;
      fixedNames++;
      totalChanges++;
    }

    // 3. Phone / Mobile
    if (fixed.phone || fixed.mobile) {
      const orig = fixed.phone || fixed.mobile;
      const cleaned = cleanPhoneNumber(orig);
      if (cleaned) {
        const formatted = `+91 ${cleaned}`;
        if (orig !== formatted) {
          fixedPhones++;
          totalChanges++;
        }
        fixed.phone = formatted;
        fixed.mobile = formatted;
      }
    }

    if (fixed.gender) fixed.gender = normalizeGender(fixed.gender);
    if (fixed.age) fixed.age = parseInt(fixed.age, 10) || 18;
    return fixed;
  });

  const autoFixSummary = {
    totalChanges,
    fixedEpics,
    fixedPhones,
    fixedNames,
    fixedAcNumbers,
    fixedBooths,
    timestamp: new Date().toISOString()
  };

  return {
    fixedDataset,
    autoFixSummary
  };
}

export default {
  VALIDATION_PATTERNS,
  MANDATORY_FIELDS_BY_SCHEMA,
  cleanPhoneNumber,
  cleanEpicNumber,
  normalizeGender,
  extractValueFromRow,
  validateConstituencyRecord,
  validateConstituencyDataset,
  autoFixDataset
};
