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
      aliases: ['booth_number', 'booth_no', 'boothnumber', 'booth_num', 'station_no', 'station_number', 'part_no', 'booth_code'],
      example: '101',
      hint: 'Positive integer identifying the polling station'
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
      key: 'ac_number',
      label: 'AC Number',
      required: true,
      aliases: ['ac_number', 'ac_no', 'ac_num', 'assembly_no', 'ac_code'],
      example: '388',
      hint: 'Official ECI Assembly Constituency number'
    },
    {
      key: 'name',
      label: 'Assembly Constituency Name',
      required: true,
      aliases: ['name', 'ac_name', 'assembly_name', 'constituency', 'constituency_name'],
      example: 'Varanasi Cantt',
      hint: 'Name of the Vidhan Sabha constituency'
    }
  ],
  pcs: [
    {
      key: 'pc_number',
      label: 'PC Number',
      required: true,
      aliases: ['pc_number', 'pc_no', 'pc_num', 'parliamentary_no', 'pc_code'],
      example: '77',
      hint: 'Official Lok Sabha Constituency number'
    },
    {
      key: 'name',
      label: 'Parliamentary Constituency Name',
      required: true,
      aliases: ['name', 'pc_name', 'pc_title', 'loksabha_name'],
      example: 'Varanasi',
      hint: 'Name of the Lok Sabha constituency'
    }
  ],
  parties: [
    {
      key: 'party_code',
      label: 'Party Code',
      required: true,
      aliases: ['party_code', 'party_abbr', 'code', 'party_id'],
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

  // 4. Normalized alias match
  const aliases = fieldDef.aliases || [];
  for (const alias of aliases) {
    const normAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
    const foundKey = rowKeys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === normAlias);
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
      return String(row[foundKey]).trim();
    }
  }

  return '';
}

/**
 * Validate a single row in an electoral dataset
 */
export function validateConstituencyRecord(
  record,
  rowIndex = 1,
  existingEpics = new Set(),
  existingPhones = new Set(),
  entityType = 'voters',
  columnMapping = {}
) {
  const errors = [];
  const warnings = [];
  const normalized = { ...record };

  // 1. Mandatory EPIC / Voter ID validation (for voters)
  if (entityType === 'voters') {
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
      if (existingEpics.has(cleanEpic)) {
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
        existingEpics.add(cleanEpic);
      }
    }
  }

  // 2. Mandatory Full Name validation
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
      suggestion: 'Provide the elector or volunteer full legal name.',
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

  // 3. Mobile Contact validation (Mandatory for volunteers, Optional/Enrichment for voters)
  if (entityType === 'voters' || entityType === 'volunteers') {
    const phoneDef = {
      key: 'phone',
      aliases: ['phone', 'mobile', 'mobile_no', 'phone_number', 'contact', 'mobile_number', 'contact_no', 'cell', 'mobile_contact']
    };
    const rawPhone = extractValueFromRow(record, phoneDef, columnMapping);

    if (!rawPhone || !String(rawPhone).trim()) {
      if (entityType === 'volunteers') {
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
        // For voters, missing phone is an optional field advisory, not a fatal blocking error
        warnings.push({
          row: rowIndex,
          field: 'phone',
          label: 'Mobile Contact',
          value: '',
          message: 'Voter mobile contact is unlisted. Record will be ingested (phone can be enriched via field cadre surveys).',
          suggestion: 'Optional: Add 10-digit mobile if available for tele-calling outreach.',
          severity: 'warning'
        });
      }
    } else {
      const cleanPhone = cleanPhoneNumber(rawPhone);
      normalized.phone = cleanPhone;

      if (!VALIDATION_PATTERNS.CLEAN_PHONE_10DIGIT.test(cleanPhone)) {
        if (entityType === 'volunteers') {
          errors.push({
            row: rowIndex,
            field: 'phone',
            label: 'Mobile Contact',
            value: rawPhone,
            message: `Invalid mobile format: '${rawPhone}'. Must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.`,
            suggestion: 'Ensure the mobile number is 10 digits and starts with 6-9 (e.g. 9876543210).',
            severity: 'error'
          });
        } else {
          warnings.push({
            row: rowIndex,
            field: 'phone',
            label: 'Mobile Contact',
            value: rawPhone,
            message: `Non-standard mobile format: '${rawPhone}'. Stored as '${cleanPhone || rawPhone}'.`,
            suggestion: 'Ensure 10-digit format starting with 6-9 when updating contact rosters.',
            severity: 'warning'
          });
        }
      } else {
        // Check repetitive dummy numbers like 9999999999 or 0000000000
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
  }

  // 4. Age constraint validation (if voter)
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

  // 5. Gender normalization
  const genderDef = { key: 'gender', aliases: ['gender', 'sex'] };
  const rawGender = extractValueFromRow(record, genderDef, columnMapping);
  if (rawGender) {
    normalized.gender = normalizeGender(rawGender);
  }

  // 6. Booth Number & Polling Station checks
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

  // 7. Booth validation for 'booths' entity
  if (entityType === 'booths') {
    const bNameDef = { key: 'name', aliases: ['name', 'booth_name', 'station_name', 'building_name', 'location'] };
    const rawBoothName = extractValueFromRow(record, bNameDef, columnMapping);
    if (!rawBoothName || !String(rawBoothName).trim()) {
      errors.push({
        row: rowIndex,
        field: 'name',
        label: 'Polling Station Name',
        value: rawBoothName,
        message: "Mandatory field missing: 'Polling Station Name' cannot be empty.",
        suggestion: 'Provide the official building/school name of the polling booth.',
        severity: 'error'
      });
    }
  }

  // 8. AC validation for 'acs' entity
  if (entityType === 'acs') {
    const acNumDef = { key: 'ac_number', aliases: ['ac_number', 'ac_no', 'ac_num', 'assembly_no'] };
    const rawAcNum = extractValueFromRow(record, acNumDef, columnMapping);
    if (!rawAcNum || !String(rawAcNum).trim()) {
      errors.push({
        row: rowIndex,
        field: 'ac_number',
        label: 'AC Number',
        value: rawAcNum,
        message: "Mandatory field missing: 'AC Number' cannot be empty.",
        suggestion: 'Provide the official assembly constituency index number.',
        severity: 'error'
      });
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

  const existingEpics = new Set();
  const existingPhones = new Set();

  const allErrors = [];
  const allWarnings = [];
  const rowDetails = [];
  const validatedRecords = [];
  let validCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let warningCount = 0;

  const fieldStats = {
    epic_No: { valid: 0, missing: 0, invalid: 0 },
    name: { valid: 0, missing: 0, invalid: 0 },
    phone: { valid: 0, missing: 0, invalid: 0 },
    age: { valid: 0, invalid: 0 },
    gender: { valid: 0, invalid: 0 },
    booth_number: { valid: 0, invalid: 0 }
  };

  // Inspect headers for completely missing mandatory fields
  const firstRow = records[0] || {};
  const mandatoryDefinitions = MANDATORY_FIELDS_BY_SCHEMA[entityType] || MANDATORY_FIELDS_BY_SCHEMA.voters;
  const missingHeaders = [];

  for (const field of mandatoryDefinitions) {
    if (!field.required) continue;
    const hasMapped = columnMapping && columnMapping[field.key];
    const hasHeader = hasMapped || Object.keys(firstRow).some(k =>
      (field.aliases || []).some(alias => alias.toLowerCase() === k.trim().toLowerCase()) ||
      k.trim().toLowerCase() === field.key.toLowerCase()
    );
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
      existingEpics,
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

    // Field-level metrics
    const epicVal = extractValueFromRow(row, { key: 'epic_No', aliases: ['epic_no', 'epic', 'voter_id'] }, columnMapping);
    if (!epicVal) fieldStats.epic_No.missing++;
    else if (res.errors.some(e => e.field === 'epic_No')) fieldStats.epic_No.invalid++;
    else fieldStats.epic_No.valid++;

    const nameVal = extractValueFromRow(row, { key: 'name', aliases: ['name', 'voter_name', 'full_name', 'volunteer_name', 'cadre_name'] }, columnMapping);
    if (!nameVal) fieldStats.name.missing++;
    else if (res.errors.some(e => e.field === 'name')) fieldStats.name.invalid++;
    else fieldStats.name.valid++;

    const phoneVal = extractValueFromRow(row, { key: 'phone', aliases: ['phone', 'mobile', 'contact'] }, columnMapping);
    if (!phoneVal) fieldStats.phone.missing++;
    else if (res.errors.some(e => e.field === 'phone')) fieldStats.phone.invalid++;
    else fieldStats.phone.valid++;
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
    duplicateEpicsCount: duplicateCount,
    duplicatePhonesCount: duplicateCount,
    qualityScorePct,
    uniqueEpicsFound: existingEpics.size,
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
 * Auto-correct trivial format issues (e.g. trim strings, capitalize EPICs, strip phone non-digits)
 */
export function autoFixDataset(records = [], entityType = 'voters', columnMapping = {}) {
  let fixedEpics = 0;
  let fixedPhones = 0;
  let fixedNames = 0;
  let totalChanges = 0;

  const fixedDataset = records.map(r => {
    const fixed = { ...r };
    if (fixed.epic_No || fixed.epic_no || fixed.epic) {
      const orig = fixed.epic_No || fixed.epic_no || fixed.epic;
      const cleaned = cleanEpicNumber(orig);
      if (orig !== cleaned) {
        fixedEpics++;
        totalChanges++;
      }
      if (fixed.epic_No !== undefined) fixed.epic_No = cleaned;
      if (fixed.epic_no !== undefined) fixed.epic_no = cleaned;
      if (fixed.epic !== undefined) fixed.epic = cleaned;
    }
    if (fixed.name) {
      const orig = fixed.name;
      const cleaned = String(orig).trim();
      if (orig !== cleaned) {
        fixedNames++;
        totalChanges++;
      }
      fixed.name = cleaned;
    }
    if (fixed.phone || fixed.mobile) {
      const orig = fixed.phone || fixed.mobile;
      const cleaned = cleanPhoneNumber(orig);
      if (orig !== cleaned) {
        fixedPhones++;
        totalChanges++;
      }
      if (fixed.phone !== undefined) fixed.phone = cleaned;
      if (fixed.mobile !== undefined) fixed.mobile = cleaned;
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
