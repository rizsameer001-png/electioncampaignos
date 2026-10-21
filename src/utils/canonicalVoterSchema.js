/**
 * CANONICAL VOTER SCHEMA & FIELD REGISTRY
 * 
 * Single authoritative source of truth for voter field definitions, types,
 * required rules, validation patterns, header aliases, and normalization.
 * 
 * Synchronized across:
 * - PostgreSQL 'voters' table & Electoral Data Hub geography
 * - Manual Voter Registration Form (VotersManagementModule.jsx)
 * - Bulk Spreadsheet Importer (VoterBulkUploadModal.jsx & UniversalDataImporter.jsx)
 * - Import schema dictionaries (csvConstituencyUtility.js & dataValidationService.js)
 * - Downloadable CSV & Excel templates
 * - Server-side dry-run validation (POST /api/voters/dry-run)
 * - Server-side transactional commit (POST /api/voters/bulk & POST /api/voters)
 */

export const CANONICAL_VOTER_FIELDS = [
  // 1. Mandatory Identity & Electoral Roll Keys
  {
    key: 'epic_no',
    label: 'EPIC / Voter ID No *',
    required: true,
    category: 'identity',
    type: 'string',
    aliases: [
      'epic_no', 'epic_No', 'epic', 'epic_number', 'voter_id', 'voterid',
      'id_card', 'epicno', 'voter_id_number', 'voter_card', 'epic_card',
      'epic_card_no', 'card_no', 'voter_code', 'voter_number', 'id'
    ],
    example: 'UP/54/218/100001',
    hint: 'Official ECI Voter Card Identifier (e.g., 3 letters + 7 digits or State/AC/Part/Seq)'
  },
  {
    key: 'name',
    label: 'Constituent Full Name *',
    required: true,
    category: 'identity',
    type: 'string',
    aliases: [
      'name', 'voter_name', 'full_name', 'elector_name', 'constituent_name',
      'fullname', 'first_name', 'person_name'
    ],
    example: 'Rajesh Kumar Verma',
    hint: 'Full legal name with at least 2 characters'
  },

  // 2. Mandatory Household & Family Relationship (The 3 Mandated Fields)
  {
    key: 'house_no',
    label: 'House / Door / Flat No *',
    required: true,
    category: 'household',
    type: 'string',
    aliases: [
      'house_no', 'house_number', 'h_no', 'flat_no', 'door_no',
      'house_num', 'house', 'hno', 'building_no', 'residence_no'
    ],
    example: 'B-42/3',
    hint: 'Physical residence or door number as per official Electoral Roll'
  },
  {
    key: 'relative_name',
    label: 'Father / Husband / Guardian Name *',
    required: true,
    category: 'household',
    type: 'string',
    aliases: [
      'relative_name', 'father_name', 'husband_name', 'guardian_name',
      'father / husband / guardian_name', 'father/husband/guardian_name',
      'father_husband_guardian_name', 'father / husband / guardian name',
      'father_or_husband', 'relation_name', 'guardian', 'parent_name',
      'relative', 'father', 'husband'
    ],
    example: 'Shri Ram Prasad Verma',
    hint: 'Name of the parent, spouse, or guardian listed on the electoral record'
  },
  {
    key: 'relation_type',
    label: 'Relationship *',
    required: true,
    category: 'household',
    type: 'enum',
    options: ['Father', 'Husband', 'Mother', 'Guardian', 'Other'],
    aliases: [
      'relation_type', 'relationship', 'relation', 'rel_type',
      'relationship_type', 'rel_relationship', 'relation_with_elector'
    ],
    example: 'Father',
    hint: 'Statutory relationship type: Father, Husband, Mother, Guardian, or Other'
  },

  // 3. Demographics & Contact
  {
    key: 'age',
    label: 'Age',
    required: false,
    category: 'demographics',
    type: 'number',
    aliases: ['age', 'voter_age', 'elector_age', 'years'],
    example: 38,
    hint: 'ECI statutory voting age: 18 to 125'
  },
  {
    key: 'gender',
    label: 'Gender',
    required: false,
    category: 'demographics',
    type: 'enum',
    options: ['Male', 'Female', 'Other'],
    aliases: ['gender', 'sex', 'gender_identity'],
    example: 'Male'
  },
  {
    key: 'phone',
    label: 'Mobile / Contact No',
    required: false,
    category: 'contact',
    type: 'string',
    aliases: [
      'phone', 'mobile', 'mobile_no', 'phone_number', 'contact',
      'mobile_number', 'contact_no', 'cell', 'mobile_contact', 'telephone'
    ],
    example: '+91 98123 45671'
  },
  {
    key: 'email',
    label: 'Email Address',
    required: false,
    category: 'contact',
    type: 'string',
    aliases: ['email', 'email_address', 'mail'],
    example: 'rajesh.verma@example.com'
  },

  // 4. Electoral Hierarchy (India -> State -> District -> PC -> AC -> Ward -> Booth)
  {
    key: 'state',
    label: 'State *',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: ['state', 'state_name', 'state_code', 'st_name', 'province'],
    example: 'Uttar Pradesh'
  },
  {
    key: 'district_name',
    label: 'District Name',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: ['district_name', 'district', 'dist_name', 'dist'],
    example: 'Varanasi'
  },
  {
    key: 'parliamentary_constituency',
    label: 'Parliamentary Constituency (PC) *',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: [
      'parliamentary_constituency', 'constituency_name', 'pc_name', 'pc',
      'constituency', 'parliamentary', 'parliament_constituency', 'lok_sabha'
    ],
    example: 'Varanasi Lok Sabha (PC-77)'
  },
  {
    key: 'assembly_name',
    label: 'Assembly Segment (AC) *',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: [
      'assembly_name', 'ac_name', 'assembly', 'ac', 'vidhan_sabha',
      'assembly_constituency', 'ac_title'
    ],
    example: 'Varanasi Cantt Assembly (AC-388)'
  },
  {
    key: 'ward',
    label: 'Municipal Ward / Zone',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: ['ward', 'ward_name', 'ward_no', 'assigned_ward', 'zone', 'local_body_ward'],
    example: 'Ward #14 Dashaswamedh'
  },
  {
    key: 'booth_number',
    label: 'Booth Number',
    required: false,
    category: 'geography',
    type: 'number',
    aliases: [
      'booth_number', 'booth_no', 'booth_num', 'part_no',
      'assigned_booth', 'booth', 'station_no', 'part_number'
    ],
    example: 42
  },
  {
    key: 'booth_id',
    label: 'Polling Station Name / ID',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: [
      'booth_id', 'booth_name', 'polling_station', 'booth_code',
      'station_name', 'building_name', 'building', 'polling_station_name'
    ],
    example: 'Booth #42 - Govt Inter College'
  },
  {
    key: 'locality',
    label: 'Locality / Address',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: [
      'locality', 'address', 'colony', 'mohalla', 'street',
      'residential_address', 'full_address', 'village'
    ],
    example: 'Dashaswamedh Ghat Main Market'
  },
  {
    key: 'pincode',
    label: 'Pincode',
    required: false,
    category: 'geography',
    type: 'string',
    aliases: ['pincode', 'pin', 'postal_code', 'zip'],
    example: '221001'
  },

  // 5. Campaign Engagement & Demographics
  {
    key: 'status_tag',
    label: 'Status Tag (Supporter / Undecided / Opposition)',
    required: false,
    category: 'engagement',
    type: 'enum',
    options: ['Supporter', 'Undecided', 'Opposition', 'First-Time Voter', 'Influencer'],
    aliases: ['status_tag', 'status', 'support_status', 'leaning', 'support_likelihood'],
    example: 'Supporter'
  },
  {
    key: 'caste_community_tag',
    label: 'Community / Demographics Tag',
    required: false,
    category: 'engagement',
    type: 'string',
    aliases: ['caste_community_tag', 'caste', 'community', 'profession', 'category'],
    example: 'Handloom Weaver / OBC'
  },
  {
    key: 'key_interests',
    label: 'Key Interests / Priority Issues',
    required: false,
    category: 'engagement',
    type: 'string',
    aliases: ['key_interests', 'interests', 'issues', 'priorities'],
    example: '🧵 Handloom & Small Business | ⚡ Power & Solar Subsidy'
  },
  {
    key: 'key_demands',
    label: 'Key Demands / Feedback Notes',
    required: false,
    category: 'engagement',
    type: 'string',
    aliases: ['key_demands', 'demands', 'feedback', 'notes', 'grievances'],
    example: 'Yarn subsidy scheme & subsidized solar loom power'
  }
];

/**
 * Clean string for insensitive, punctuation-stripped matching
 */
export function normalizeHeader(str) {
  return String(str || '')
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Match a raw spreadsheet header to the canonical field key
 */
export function matchHeaderToCanonical(headerStr) {
  const normH = normalizeHeader(headerStr);
  if (!normH) return null;

  for (const field of CANONICAL_VOTER_FIELDS) {
    if (normalizeHeader(field.key) === normH) return field.key;
    if (field.aliases && field.aliases.some(alias => normalizeHeader(alias) === normH)) {
      return field.key;
    }
  }
  return null;
}

/**
 * Build automatic column map from an array of spreadsheet headers
 */
export function buildAutoColumnMap(headers = []) {
  const map = {};
  for (const field of CANONICAL_VOTER_FIELDS) {
    const normKey = normalizeHeader(field.key);
    const matched = headers.find(h => {
      const normH = normalizeHeader(h);
      if (normH === normKey) return true;
      return field.aliases && field.aliases.some(alias => normalizeHeader(alias) === normH);
    });
    if (matched) {
      map[field.key] = matched;
    }
  }
  return map;
}

/**
 * Extract canonical value from row using column map or fallback
 */
export function extractCanonicalValue(row, canonicalKey, columnMap = {}) {
  if (!row) return '';
  const mappedCol = columnMap[canonicalKey];
  if (mappedCol && row[mappedCol] !== undefined && row[mappedCol] !== null) {
    return String(row[mappedCol]).trim();
  }

  // Direct key check
  if (row[canonicalKey] !== undefined && row[canonicalKey] !== null) {
    return String(row[canonicalKey]).trim();
  }

  // Search through aliases
  const field = CANONICAL_VOTER_FIELDS.find(f => f.key === canonicalKey);
  if (field && field.aliases) {
    const rowKeys = Object.keys(row);
    for (const alias of field.aliases) {
      const normAlias = normalizeHeader(alias);
      const foundKey = rowKeys.find(k => normalizeHeader(k) === normAlias);
      if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
        return String(row[foundKey]).trim();
      }
    }
  }
  return '';
}

/**
 * Canonical Relation Type normalizer
 */
export function normalizeRelationType(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s.startsWith('f') || s.includes('father') || s.includes('pit')) return 'Father';
  if (s.startsWith('h') || s.includes('husband') || s.includes('pati')) return 'Husband';
  if (s.startsWith('m') || s.includes('mother') || s.includes('mata')) return 'Mother';
  if (s.startsWith('g') || s.includes('guard')) return 'Guardian';
  if (s.includes('wife')) return 'Husband'; // Relationship of elector is Husband
  return 'Other';
}

/**
 * Default CSV Template Headers
 */
export const CANONICAL_CSV_HEADERS = [
  'epic_no',
  'name',
  'house_no',
  'relative_name',
  'relation_type',
  'age',
  'gender',
  'phone',
  'email',
  'state',
  'district_name',
  'parliamentary_constituency',
  'assembly_name',
  'ward',
  'booth_number',
  'booth_id',
  'locality',
  'pincode',
  'status_tag',
  'caste_community_tag',
  'key_interests',
  'key_demands'
];

/**
 * Sample rows derived strictly from valid database records
 */
export const CANONICAL_SAMPLE_ROWS = [
  {
    epic_no: 'UP/54/218/100001',
    name: 'Rajesh Kumar Verma',
    house_no: 'B-14/102',
    relative_name: 'Shri Ram Prasad Verma',
    relation_type: 'Father',
    age: 38,
    gender: 'Male',
    phone: '+91 98123 45671',
    email: 'rajesh.verma@example.com',
    state: 'Uttar Pradesh',
    district_name: 'Varanasi',
    parliamentary_constituency: 'Varanasi Lok Sabha (PC-77)',
    assembly_name: 'Varanasi Cantt Assembly (AC-388)',
    ward: 'Ward #14 Dashaswamedh',
    booth_number: 42,
    booth_id: 'Booth #42 - Govt Inter College',
    locality: 'Dashaswamedh Ghat Main Market',
    pincode: '221001',
    status_tag: 'Supporter',
    caste_community_tag: 'Handloom Weaver / OBC',
    key_interests: '🧵 Handloom & Small Business | ⚡ Power & Solar Subsidy',
    key_demands: 'Yarn subsidy scheme & subsidized solar loom power'
  },
  {
    epic_no: 'UP/54/218/100002',
    name: 'Pooja Devi Sharma',
    house_no: 'C-08/45',
    relative_name: 'Dinesh Kumar Sharma',
    relation_type: 'Husband',
    age: 31,
    gender: 'Female',
    phone: '+91 98123 45672',
    email: 'pooja.sharma@example.com',
    state: 'Uttar Pradesh',
    district_name: 'Varanasi',
    parliamentary_constituency: 'Varanasi Lok Sabha (PC-77)',
    assembly_name: 'Varanasi Cantt Assembly (AC-388)',
    ward: 'Ward #14 Dashaswamedh',
    booth_number: 42,
    booth_id: 'Booth #42 - Govt Inter College',
    locality: 'Madanpura Weavers Lane',
    pincode: '221001',
    status_tag: 'Undecided',
    caste_community_tag: 'General / Resident',
    key_interests: '🚰 Clean Water & Ganga Cleanliness | 🛡️ Women Safety & Streetlights',
    key_demands: 'Clean tap water pipelines and CCTV on street corner'
  }
];

export default {
  CANONICAL_VOTER_FIELDS,
  normalizeHeader,
  matchHeaderToCanonical,
  buildAutoColumnMap,
  extractCanonicalValue,
  normalizeRelationType,
  CANONICAL_CSV_HEADERS,
  CANONICAL_SAMPLE_ROWS
};
