/**
 * Voters Management & Constituency Intelligence Engine Service
 * Provides local state persistence, duplicate identification (EPIC No + Name),
 * column mapping, template generation, and export utilities.
 */

export const INITIAL_VOTERS = [
  {
    id: 'VTR-1001',
    name: 'Rajesh Kumar Verma',
    epic_No: 'UP/54/218/100001',
    epic_card_no: 'CARD-UP-100001',
    age: 38,
    gender: 'Male',
    phone: '+91 98123 45671',
    email: 'rajesh.verma@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi Cantt Assembly 388',
    ward: 'Ward #14 Dashaswamedh',
    booth_id: 'Booth #42 - Govt Inter College',
    caste_community_tag: 'Handloom Artisan / OBC',
    support_likelihood: 'Strong Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-02',
    key_demands: 'Weaver yarn subsidy & subsidized solar loom power',
    created_at: '2026-07-15 10:30',
    updated_at: '2026-08-02 14:15'
  },
  {
    id: 'VTR-1002',
    name: 'Sunita Devi Vishwakarma',
    epic_No: 'UP/54/218/100002',
    epic_card_no: 'CARD-UP-100002',
    age: 42,
    gender: 'Female',
    phone: '+91 98765 12345',
    email: 'sunita.v@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi Cantt Assembly 388',
    ward: 'Ward #14 Dashaswamedh',
    booth_id: 'Booth #42 - Govt Inter College',
    caste_community_tag: 'Artisan / OBC',
    support_likelihood: 'Lean Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-04',
    key_demands: 'Clean drinking water supply & street lights',
    created_at: '2026-07-16 11:20',
    updated_at: '2026-08-04 16:30'
  },
  {
    id: 'VTR-1003',
    name: 'Amitabh Mishra',
    epic_No: 'UP/54/218/100003',
    epic_card_no: 'CARD-UP-100003',
    age: 51,
    gender: 'Male',
    phone: '+91 94152 88990',
    email: 'amitabh.mishra@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi South Assembly 389',
    ward: 'Ward #08 Godowlia',
    booth_id: 'Booth #18 - Bengali Tola School',
    caste_community_tag: 'Brahmin / General',
    support_likelihood: 'Strong Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-01',
    key_demands: 'Traffic decongestion & merchant parking space',
    created_at: '2026-07-18 09:15',
    updated_at: '2026-08-01 11:00'
  },
  {
    id: 'VTR-1004',
    name: 'Priya Sharma',
    epic_No: 'UP/54/218/100004',
    epic_card_no: 'CARD-UP-100004',
    age: 23,
    gender: 'Female',
    phone: '+91 91234 56789',
    email: 'priya.s@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi South Assembly 389',
    ward: 'Ward #08 Godowlia',
    booth_id: 'Booth #19 - Luxa Public Library',
    caste_community_tag: 'Youth Student / General',
    support_likelihood: 'Undecided',
    voter_status: 'New Registration',
    last_contacted_date: '2026-08-05',
    key_demands: 'Public Wi-Fi, skill training centers & library funding',
    created_at: '2026-07-20 14:00',
    updated_at: '2026-08-05 18:20'
  },
  {
    id: 'VTR-1005',
    name: 'Mohd Farooq Ansari',
    epic_No: 'UP/54/218/100005',
    epic_card_no: 'CARD-UP-100005',
    age: 46,
    gender: 'Male',
    phone: '+91 99351 22334',
    email: 'farooq.ansari@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi City North Assembly 387',
    ward: 'Ward #22 Madanpura',
    booth_id: 'Booth #55 - Primary Madrasa School',
    caste_community_tag: 'Muslim Weavers / Minority',
    support_likelihood: 'Lean Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-07-29',
    key_demands: 'Handloom export subsidy & municipal sewage line fix',
    created_at: '2026-07-22 16:45',
    updated_at: '2026-07-29 12:10'
  },
  {
    id: 'VTR-1006',
    name: 'Suresh Chandra Gupta',
    epic_No: 'UP/54/218/100006',
    epic_card_no: 'CARD-UP-100006',
    age: 62,
    gender: 'Male',
    phone: '+91 98390 11223',
    email: 'suresh.gupta@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi Cantt Assembly 388',
    ward: 'Ward #14 Dashaswamedh',
    booth_id: 'Booth #43 - St John College',
    caste_community_tag: 'Trader / Vaishya',
    support_likelihood: 'Strong Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-03',
    key_demands: 'GST simplification for small shopkeepers & police patrolling',
    created_at: '2026-07-25 08:30',
    updated_at: '2026-08-03 15:40'
  },
  {
    id: 'VTR-1007',
    name: 'Kavita Singh',
    epic_No: 'DL/02/014/200001',
    epic_card_no: 'CARD-DL-200001',
    age: 39,
    gender: 'Female',
    phone: '+91 98110 55443',
    email: 'kavita.singh@example.com',
    constituency_name: 'South Delhi',
    assembly_name: 'Kalka Ji Assembly 51',
    ward: 'Ward #67 Chittaranjan Park',
    booth_id: 'Booth #12 - CR Park Boys School',
    caste_community_tag: 'Middle Class Professional',
    support_likelihood: 'Undecided',
    voter_status: 'Active',
    last_contacted_date: '2026-08-02',
    key_demands: 'CCTV installation, park maintenance & water booster pump',
    created_at: '2026-07-28 12:00',
    updated_at: '2026-08-02 10:30'
  },
  {
    id: 'VTR-1008',
    name: 'Gurmeet Singh Dhillon',
    epic_No: 'DL/02/014/200002',
    epic_card_no: 'CARD-DL-200002',
    age: 55,
    gender: 'Male',
    phone: '+91 98100 77665',
    email: 'gurmeet.d@example.com',
    constituency_name: 'South Delhi',
    assembly_name: 'Kalka Ji Assembly 51',
    ward: 'Ward #68 Greater Kailash',
    booth_id: 'Booth #05 - GK Community Hall',
    caste_community_tag: 'Punjabi / Sikh',
    support_likelihood: 'Opposer',
    voter_status: 'Active',
    last_contacted_date: '2026-07-25',
    key_demands: 'Commercial parking fees reduction & road repaving',
    created_at: '2026-07-29 14:10',
    updated_at: '2026-07-25 11:20'
  },
  {
    id: 'VTR-1009',
    name: 'Aman Verma',
    epic_No: 'UP/54/218/142760',
    epic_card_no: 'CARD-UP-142760',
    age: 31,
    gender: 'Male',
    phone: '+91 98380 99881',
    email: 'aman.verma@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi South Assembly 389',
    ward: 'Ward #14 Assi',
    booth_id: 'Booth #42 - Govt Primary School, Assi Ghat',
    caste_community_tag: 'Youth / OBC',
    support_likelihood: 'Strong Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-08',
    key_demands: 'Riverfront cleaning & youth employment portal',
    created_at: '2026-08-01 09:00',
    updated_at: '2026-08-08 12:30'
  },
  {
    id: 'VTR-1010',
    name: 'Aman Kumar Sharma',
    epic_No: 'UP/54/218/142761',
    epic_card_no: 'CARD-UP-142761',
    age: 27,
    gender: 'Male',
    phone: '+91 94520 11223',
    email: 'aman.sharma@example.com',
    constituency_name: 'Varanasi',
    assembly_name: 'Varanasi Cantt Assembly 388',
    ward: 'Ward #22 Madanpura',
    booth_id: 'Booth #55 - Primary Madrasa School',
    caste_community_tag: 'General / Professional',
    support_likelihood: 'Lean Supporter',
    voter_status: 'Active',
    last_contacted_date: '2026-08-09',
    key_demands: 'Better drainage & street illumination',
    created_at: '2026-08-02 10:15',
    updated_at: '2026-08-09 15:45'
  }
];

const STORAGE_KEY = 'voters_management_db_v1';

/**
 * Loads voter records from localStorage or defaults to INITIAL_VOTERS
 */
/**
 * Retrieves voters array from localStorage cache or initial seed
 */
export function getStoredVoters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_VOTERS));
      // Trigger async sync to Neon DB
      syncVotersFromDb();
      return INITIAL_VOTERS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_VOTERS;
  } catch (err) {
    console.error('Failed to load voters from storage:', err);
    return INITIAL_VOTERS;
  }
}

/**
 * Async fetch voters directly from Neon PostgreSQL and update local storage cache
 */
export async function fetchVotersAsync() {
  try {
    const res = await fetch('/api/voters');
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(json.data));
        return json.data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch voters from Neon DB, using cache:', err.message);
  }
  return getStoredVoters();
}

/**
 * Background sync helper
 */
function syncVotersFromDb() {
  fetch('/api/voters')
    .then(r => r.ok ? r.json() : null)
    .then(json => {
      if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(json.data));
      }
    })
    .catch(() => {});
}

/**
 * Saves entire voters array to localStorage
 */
export function saveStoredVoters(voters) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(voters));
  } catch (err) {
    console.error('Failed to persist voters:', err);
  }
}

/**
 * Helper to normalize string for comparison
 */
function normalizeStr(str) {
  return String(str || '').trim().toLowerCase();
}

/**
 * Save / Update a single voter. Automatically saves to Neon PostgreSQL database and updates cache.
 */
export function saveVoterRecord(voterInput) {
  const voters = getStoredVoters();
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const inputEpic = normalizeStr(voterInput.epic_No);
  const inputName = normalizeStr(voterInput.name);

  // Find index by exact ID (if editing existing record by ID) or by EPIC No + Name
  let existingIndex = -1;
  
  if (voterInput.id) {
    existingIndex = voters.findIndex(v => v.id === voterInput.id);
  }

  if (existingIndex === -1 && inputEpic) {
    existingIndex = voters.findIndex(v => {
      const vEpic = normalizeStr(v.epic_No);
      const vName = normalizeStr(v.name);
      return vEpic === inputEpic && (!inputName || vName === inputName || vEpic.length > 5);
    });
  }

  let finalRecord;
  let isUpdate = false;

  if (existingIndex >= 0) {
    // UPDATE existing voter record
    const existing = voters[existingIndex];
    finalRecord = {
      ...existing,
      name: voterInput.name || existing.name,
      epic_No: voterInput.epic_No || existing.epic_No,
      epic_card_no: voterInput.epic_card_no !== undefined ? voterInput.epic_card_no : existing.epic_card_no,
      age: voterInput.age ? Number(voterInput.age) : existing.age,
      gender: voterInput.gender || existing.gender,
      phone: voterInput.phone || existing.phone,
      email: voterInput.email || existing.email,
      constituency_name: voterInput.constituency_name || existing.constituency_name,
      assembly_name: voterInput.assembly_name || existing.assembly_name,
      ward: voterInput.ward || existing.ward,
      booth_id: voterInput.booth_id || existing.booth_id,
      caste_community_tag: voterInput.caste_community_tag || existing.caste_community_tag,
      support_likelihood: voterInput.support_likelihood || existing.support_likelihood,
      voter_status: voterInput.voter_status || existing.voter_status,
      last_contacted_date: voterInput.last_contacted_date || existing.last_contacted_date,
      key_demands: voterInput.key_demands || existing.key_demands,
      updated_at: nowStr
    };

    voters[existingIndex] = finalRecord;
    isUpdate = true;
  } else {
    // CREATE new voter record
    finalRecord = {
      id: `VTR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: voterInput.name || 'Unnamed Voter',
      epic_No: voterInput.epic_No || `EPIC-${Date.now()}`,
      epic_card_no: voterInput.epic_card_no || '',
      age: voterInput.age ? Number(voterInput.age) : 18,
      gender: voterInput.gender || 'Male',
      phone: voterInput.phone || '',
      email: voterInput.email || '',
      constituency_name: voterInput.constituency_name || 'Varanasi',
      assembly_name: voterInput.assembly_name || 'Assembly 1',
      ward: voterInput.ward || 'Ward 1',
      booth_id: voterInput.booth_id || 'Booth 1',
      caste_community_tag: voterInput.caste_community_tag || 'General',
      support_likelihood: voterInput.support_likelihood || 'Undecided',
      voter_status: voterInput.voter_status || 'Active',
      last_contacted_date: voterInput.last_contacted_date || new Date().toISOString().slice(0, 10),
      key_demands: voterInput.key_demands || '',
      created_at: nowStr,
      updated_at: nowStr
    };

    voters.unshift(finalRecord);
  }

  saveStoredVoters(voters);

  // PERSIST DIRECTLY TO NEON POSTGRESQL DATABASE
  fetch('/api/voters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(finalRecord)
  }).then(r => r.json()).then(res => {
    if (res.success && res.data) {
      console.log('Saved voter to Neon PostgreSQL:', res.data.name);
    }
  }).catch(err => {
    console.error('Failed async save to Neon DB:', err);
  });

  return { record: finalRecord, isUpdate, index: isUpdate ? existingIndex : 0 };
}

/**
 * Delete a single voter by ID from both local cache and Neon PostgreSQL
 */
export function deleteVoterRecord(voterId) {
  const voters = getStoredVoters();
  const filtered = voters.filter(v => v.id !== voterId);
  saveStoredVoters(filtered);

  // Delete from Neon PostgreSQL
  fetch(`/api/voters/${encodeURIComponent(voterId)}`, {
    method: 'DELETE'
  }).catch(err => console.error('Failed to delete voter from Neon DB:', err));

  return filtered;
}

/**
 * Delete multiple voters by array of IDs from Neon PostgreSQL
 */
export function bulkDeleteVoterRecords(voterIds = []) {
  const voters = getStoredVoters();
  const idSet = new Set(voterIds);
  const filtered = voters.filter(v => !idSet.has(v.id));
  saveStoredVoters(filtered);

  // Bulk Delete from Neon PostgreSQL
  fetch('/api/voters/bulk-delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: voterIds })
  }).catch(err => console.error('Failed bulk delete from Neon DB:', err));

  return filtered;
}

/**
 * Reset voters data back to default INITIAL_VOTERS
 */
export function resetVotersData() {
  saveStoredVoters(INITIAL_VOTERS);
  return INITIAL_VOTERS;
}

/**
 * Process Bulk Import with column mapping and deduplication logic
 */
export function processBulkImport(rawRows, columnMap = {}) {
  const currentVoters = getStoredVoters();
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const errors = [];

  // Clone current voters array
  const updatedVotersList = [...currentVoters];

  rawRows.forEach((row, rowIndex) => {
    try {
      // Extract mapped values
      const getValue = (fieldKey) => {
        const colHeader = columnMap[fieldKey];
        if (!colHeader) return '';
        return row[colHeader] !== undefined ? String(row[colHeader]).trim() : '';
      };

      const epic_No = getValue('epic_No') || getValue('epic_no') || getValue('epic');
      const name = getValue('name') || getValue('voter_name');

      if (!epic_No && !name) {
        skippedCount++;
        errors.push(`Row ${rowIndex + 1}: Missing both EPIC No. and Voter Name.`);
        return;
      }

      const inputEpicNorm = normalizeStr(epic_No);
      const inputNameNorm = normalizeStr(name);

      // Match check: EPIC No + Name
      let matchIdx = -1;
      if (inputEpicNorm) {
        matchIdx = updatedVotersList.findIndex(v => {
          const vEpic = normalizeStr(v.epic_No);
          const vName = normalizeStr(v.name);
          return vEpic === inputEpicNorm && (!inputNameNorm || vName === inputNameNorm || vEpic.length > 5);
        });
      }

      const voterPayload = {
        name: name || (matchIdx >= 0 ? updatedVotersList[matchIdx].name : 'Unknown Voter'),
        epic_No: epic_No || (matchIdx >= 0 ? updatedVotersList[matchIdx].epic_No : `EPIC-IMP-${rowIndex + 1}`),
        epic_card_no: getValue('epic_card_no'),
        age: parseInt(getValue('age'), 10) || (matchIdx >= 0 ? updatedVotersList[matchIdx].age : 30),
        gender: getValue('gender') || (matchIdx >= 0 ? updatedVotersList[matchIdx].gender : 'Male'),
        phone: getValue('phone') || (matchIdx >= 0 ? updatedVotersList[matchIdx].phone : ''),
        email: getValue('email') || (matchIdx >= 0 ? updatedVotersList[matchIdx].email : ''),
        constituency_name: getValue('constituency_name') || (matchIdx >= 0 ? updatedVotersList[matchIdx].constituency_name : 'Varanasi'),
        assembly_name: getValue('assembly_name') || (matchIdx >= 0 ? updatedVotersList[matchIdx].assembly_name : 'General Assembly'),
        ward: getValue('ward') || (matchIdx >= 0 ? updatedVotersList[matchIdx].ward : 'Ward 1'),
        booth_id: getValue('booth_id') || (matchIdx >= 0 ? updatedVotersList[matchIdx].booth_id : 'Booth 1'),
        caste_community_tag: getValue('caste_community_tag') || (matchIdx >= 0 ? updatedVotersList[matchIdx].caste_community_tag : 'General'),
        support_likelihood: getValue('support_likelihood') || (matchIdx >= 0 ? updatedVotersList[matchIdx].support_likelihood : 'Undecided'),
        voter_status: getValue('voter_status') || (matchIdx >= 0 ? updatedVotersList[matchIdx].voter_status : 'Active'),
        last_contacted_date: getValue('last_contacted_date') || new Date().toISOString().slice(0, 10),
        key_demands: getValue('key_demands') || (matchIdx >= 0 ? updatedVotersList[matchIdx].key_demands : '')
      };

      if (matchIdx >= 0) {
        // Update existing matching record
        updatedVotersList[matchIdx] = {
          ...updatedVotersList[matchIdx],
          ...voterPayload,
          updated_at: nowStr
        };
        updatedCount++;
      } else {
        // Create new record
        const newVoter = {
          id: `VTR-${Date.now()}-${rowIndex}`,
          ...voterPayload,
          created_at: nowStr,
          updated_at: nowStr
        };
        updatedVotersList.unshift(newVoter);
        createdCount++;
      }
    } catch (err) {
      skippedCount++;
      errors.push(`Row ${rowIndex + 1}: ${err.message}`);
    }
  });

  saveStoredVoters(updatedVotersList);

  // Sync bulk imported voters directly into Neon PostgreSQL database
  fetch('/api/voters/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voters: updatedVotersList })
  }).then(r => r.json()).then(res => {
    if (res.success) {
      console.log('Bulk voters saved to Neon PostgreSQL successfully.');
    }
  }).catch(err => console.error('Failed to sync bulk voters to Neon DB:', err));

  return {
    success: true,
    totalProcessed: rawRows.length,
    createdCount,
    updatedCount,
    skippedCount,
    errors,
    voters: updatedVotersList
  };
}

/**
 * Generate sample CSV template for voter import download
 */
export function getVoterImportTemplateCsv() {
  const headers = [
    'EPIC No',
    'Voter Name',
    'EPIC Card No',
    'Age',
    'Gender',
    'Phone',
    'Email',
    'Constituency Name',
    'Assembly Name',
    'Ward',
    'Booth ID',
    'Caste Community Tag',
    'Support Likelihood',
    'Voter Status',
    'Last Contacted Date',
    'Key Demands'
  ];

  const sampleRows = [
    [
      'UP/54/218/100099',
      'Ramesh Pal',
      'CARD-UP-100099',
      '45',
      'Male',
      '+91 98765 99887',
      'ramesh.pal@example.com',
      'Varanasi',
      'Varanasi Cantt Assembly 388',
      'Ward #14 Dashaswamedh',
      'Booth #42 - Govt Inter College',
      'OBC / Farmer',
      'Strong Supporter',
      'Active',
      '2026-08-08',
      'Subsidized fertilizer & road lighting'
    ],
    [
      'UP/54/218/100100',
      'Geeta Tripathi',
      'CARD-UP-100100',
      '38',
      'Female',
      '+91 94150 11223',
      'geeta.t@example.com',
      'Varanasi',
      'Varanasi South Assembly 389',
      'Ward #08 Godowlia',
      'Booth #18 - Bengali Tola School',
      'Brahmin / Homemaker',
      'Lean Supporter',
      'Active',
      '2026-08-07',
      'Safe street lighting & regular sanitation'
    ]
  ];

  return [
    headers.join(','),
    ...sampleRows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
  ].join('\n');
}

/**
 * Convert voters array into downloadable CSV
 */
export function exportVotersToCsv(votersList = []) {
  const headers = [
    'id',
    'name',
    'epic_No',
    'epic_card_no',
    'age',
    'gender',
    'phone',
    'email',
    'constituency_name',
    'assembly_name',
    'ward',
    'booth_id',
    'caste_community_tag',
    'support_likelihood',
    'voter_status',
    'last_contacted_date',
    'key_demands',
    'created_at',
    'updated_at'
  ];

  const csvRows = votersList.map(v => [
    v.id || '',
    v.name || '',
    v.epic_No || '',
    v.epic_card_no || '',
    v.age || '',
    v.gender || '',
    v.phone || '',
    v.email || '',
    v.constituency_name || '',
    v.assembly_name || '',
    v.ward || '',
    v.booth_id || '',
    v.caste_community_tag || '',
    v.support_likelihood || '',
    v.voter_status || '',
    v.last_contacted_date || '',
    v.key_demands || '',
    v.created_at || '',
    v.updated_at || ''
  ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(','));

  return [headers.join(','), ...csvRows].join('\n');
}
