import * as XLSX from 'xlsx';
import {
  PARLIAMENTARY_CONSTITUENCIES,
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS
} from '../data/teamHierarchyMaster.js';

/**
 * Standard column aliases mapping to internal canonical fields
 */
const COLUMN_ALIASES = {
  name: [
    'full name', 'name', 'member name', 'fullname', 'person name', 
    'cadre name', 'first name', 'worker name', 'नाम', 'कार्यकर्ता नाम'
  ],
  memberId: [
    'member id', 'memberid', 'id', 'emp id', 'volunteer id', 
    'cadre id', 'voter id', 'worker id', 'आईडी', 'सदस्य आईडी'
  ],
  email: [
    'email address', 'email', 'email id', 'mail', 'e-mail', 'ईमेल'
  ],
  password: [
    'initial password', 'password', 'temp password', 'default password', 
    'temporary password', 'pass', 'पासवर्ड'
  ],
  phone: [
    'mobile phone', 'phone', 'mobile', 'contact', 'phone number', 
    'cell', 'contact number', 'मोबाइल', 'फोन'
  ],
  designation: [
    'designation', 'role title', 'title', 'post', 'designation / title', 
    'पद', 'पदनाम', 'responsibility'
  ],
  role: [
    'role', 'tier', 'hierarchy tier', 'role / tier', 'category', 'श्रेणी'
  ],
  constituency: [
    'constituency', 'parliamentary constituency', 'pc', 'campaign constituency', 
    'lok sabha', 'pc name', 'pc code', 'संसदीय क्षेत्र', 'लोकसभा'
  ],
  assemblyConstituency: [
    'assembly constituency', 'assembly segment', 'ac', 'vidhan sabha', 
    'ac name', 'ac code', 'segment', 'विधानसभा'
  ],
  scopeLevel: [
    'scope level', 'level', 'operational level', 'scope tier', 'स्तर'
  ],
  territory: [
    'territory / scope', 'territory', 'operational scope', 'scope', 
    'assigned territory', 'क्षेत्र', 'कार्यक्षेत्र'
  ],
  ward: [
    'ward', 'ward name', 'ward no', 'ward number', 'वार्ड'
  ],
  booth: [
    'booth', 'booth name', 'assigned booth', 'booth no', 'booth number', 'बूथ'
  ],
  panna: [
    'panna', 'panna no', 'panna number', 'voter roll page', 'पन्ना'
  ],
  mandal: [
    'mandal', 'mandal name', 'zone', 'sector', 'मंडल'
  ],
  reportingManager: [
    'reporting manager', 'reports to', 'superior', 'manager name', 
    'assigned manager', 'reporting head', 'रिपोर्टिंग प्रबंधक'
  ]
};

/**
 * Normalizes an arbitrary header string by removing symbols and trimming
 */
const normalizeHeader = (header) => {
  return String(header || '')
    .toLowerCase()
    .replace(/[_\-./\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Resolves canonical field name from an arbitrary header string
 */
const mapHeaderToField = (rawHeader) => {
  const normalized = normalizeHeader(rawHeader);
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.some(alias => normalized === alias || normalized.includes(alias))) {
      return field;
    }
  }
  return null;
};

/**
 * Resolves candidate's constituency context from profile
 */
export const getCandidateConstituencyContext = (candidate) => {
  const constituencyName = candidate?.constituencyName || 'Varanasi';
  
  // Find matching PC from parliamentary master
  const pc = PARLIAMENTARY_CONSTITUENCIES.find(p => 
    p.id.toLowerCase() === (candidate?.pcId || '').toLowerCase() ||
    p.code === (candidate?.pcCode || '') ||
    p.name.toLowerCase().includes(constituencyName.toLowerCase()) ||
    p.shortName.toLowerCase().includes(constituencyName.toLowerCase()) ||
    constituencyName.toLowerCase().includes(p.shortName.toLowerCase())
  ) || PARLIAMENTARY_CONSTITUENCIES[0]; // fallback to Varanasi PC-77

  const allowedAcCodes = new Set(pc.acs.map(a => a.code));
  const allowedAcNames = pc.acs.map(a => a.name.toLowerCase());
  const allowedAcShortNames = pc.acs.map(a => a.shortName.toLowerCase());

  return {
    pcId: pc.id,
    pcCode: pc.code,
    pcName: pc.name,
    pcShortName: pc.shortName,
    state: pc.state,
    acs: pc.acs,
    allowedAcCodes,
    allowedAcNames,
    allowedAcShortNames,
    rawName: constituencyName
  };
};

/**
 * Validates whether a row's specified constituency and assembly segment belong to candidate's campaign
 */
export const validateConstituencyAffiliation = (row, candidateContext) => {
  const rowConstituency = String(row.constituency || '').trim();
  const rowAc = String(row.assemblyConstituency || '').trim();
  const rowTerritory = String(row.territory || '').trim();

  // 1. If explicit PC / Constituency is specified, verify it matches
  if (rowConstituency) {
    const normRowConst = rowConstituency.toLowerCase();
    const matchesPcName = normRowConst.includes(candidateContext.pcShortName.toLowerCase()) ||
      normRowConst.includes(candidateContext.pcCode) ||
      normRowConst.includes(candidateContext.rawName.toLowerCase()) ||
      candidateContext.pcName.toLowerCase().includes(normRowConst);

    if (!matchesPcName) {
      // Check if it matches another known PC
      const otherPc = PARLIAMENTARY_CONSTITUENCIES.find(p => 
        normRowConst.includes(p.shortName.toLowerCase()) ||
        normRowConst.includes(p.code) ||
        p.name.toLowerCase().includes(normRowConst)
      );

      const otherName = otherPc ? otherPc.name : rowConstituency;
      return {
        isValid: false,
        reason: 'CONSTITUENCY_MISMATCH',
        errorType: 'constituency_mismatch',
        message: `Constituency Mismatch: Row specifies '${otherName}', but candidate's campaign is restricted to '${candidateContext.pcName}'. Members from outside constituencies cannot be onboarded.`
      };
    }
  }

  // 2. If Assembly Segment / AC is specified, verify it belongs to candidate's PC
  if (rowAc) {
    const normRowAc = rowAc.toLowerCase();
    
    // Extract AC number if present (e.g. "388", "AC-388", "388 - Varanasi City South")
    const acNumMatch = normRowAc.match(/\b(3[0-9]{2}|[0-9]{1,3})\b/);
    const acCode = acNumMatch ? acNumMatch[1] : null;

    const matchesAllowedAc = (acCode && candidateContext.allowedAcCodes.has(acCode)) ||
      candidateContext.allowedAcNames.some(name => normRowAc.includes(name) || name.includes(normRowAc)) ||
      candidateContext.allowedAcShortNames.some(name => normRowAc.includes(name));

    if (!matchesAllowedAc) {
      // Check if it belongs to another PC (e.g. Chandauli AC-380 Mughalsarai)
      let externalPc = null;
      for (const p of PARLIAMENTARY_CONSTITUENCIES) {
        if (p.id !== candidateContext.pcId) {
          const match = p.acs.find(a => 
            (acCode && a.code === acCode) || 
            normRowAc.includes(a.name.toLowerCase()) || 
            normRowAc.includes(a.shortName.toLowerCase())
          );
          if (match) {
            externalPc = { pc: p, ac: match };
            break;
          }
        }
      }

      const externalDetail = externalPc 
        ? `Segment '${externalPc.ac.name}' belongs to '${externalPc.pc.name}', not candidate's campaign constituency.` 
        : `Assembly segment '${rowAc}' does not exist in ${candidateContext.pcName}.`;

      return {
        isValid: false,
        reason: 'CONSTITUENCY_MISMATCH',
        errorType: 'constituency_mismatch',
        message: `Assembly Constituency Mismatch: ${externalDetail}`
      };
    }
  }

  // 3. Check Territory for mentions of known external constituencies (e.g., "Lucknow", "Gorakhpur", "Chandauli")
  if (rowTerritory) {
    const normTerritory = rowTerritory.toLowerCase();
    for (const p of PARLIAMENTARY_CONSTITUENCIES) {
      if (p.id !== candidateContext.pcId && normTerritory.includes(p.shortName.toLowerCase())) {
        return {
          isValid: false,
          reason: 'CONSTITUENCY_MISMATCH',
          errorType: 'constituency_mismatch',
          message: `Scope Mismatch: Territory '${rowTerritory}' references '${p.shortName}', which is outside candidate's constituency boundaries (${candidateContext.pcShortName}).`
        };
      }
    }
  }

  // All checks passed or default to candidate's constituency
  return {
    isValid: true,
    constituency: candidateContext.pcName,
    pcId: candidateContext.pcId,
    pcCode: candidateContext.pcCode
  };
};

/**
 * Parses an uploaded XLSX, XLS, or CSV File buffer and executes complete client-side validation
 */
export const parseAndValidateTeamRoster = async (fileObj, candidate, currentTeam = []) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const buffer = e.target.result;
        // Read with XLSX supporting both binary formats (XLSX, XLS) and text (CSV)
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
        
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('The spreadsheet contains no sheets or readable data.');
        }

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert sheet to JSON array of objects
        const rawJsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });

        if (!rawJsonRows || rawJsonRows.length === 0) {
          throw new Error('Spreadsheet is empty. No data rows found.');
        }

        // Map column headers to canonical fields
        const headerSample = rawJsonRows[0] || {};
        const headerMapping = {};
        for (const rawCol of Object.keys(headerSample)) {
          const mappedField = mapHeaderToField(rawCol);
          if (mappedField) {
            headerMapping[rawCol] = mappedField;
          }
        }

        const candidateContext = getCandidateConstituencyContext(candidate);

        // Prepare existing roster lookup sets
        const existingEmailsMap = new Map();
        const existingIdsMap = new Map();
        const existingPhonesMap = new Map();

        currentTeam.forEach((member) => {
          if (member.email) {
            existingEmailsMap.set(member.email.toLowerCase().trim(), member);
          }
          if (member.id) {
            existingIdsMap.set(String(member.id).toLowerCase().trim(), member);
          }
          if (member.memberId) {
            existingIdsMap.set(String(member.memberId).toLowerCase().trim(), member);
          }
          if (member.phone) {
            const clean = String(member.phone).replace(/\D/g, '');
            if (clean.length >= 10) {
              existingPhonesMap.set(clean.slice(-10), member);
            }
          }
        });

        // Track intra-file occurrences to detect duplicates within the upload itself
        const fileEmailsMap = new Map(); // email -> [rowNumber, ...]
        const fileIdsMap = new Map();    // memberId -> [rowNumber, ...]
        const filePhonesMap = new Map(); // phone -> [rowNumber, ...]

        // Pre-scan file to populate intra-file occurrences
        const normalizedRows = rawJsonRows.map((rawRow, idx) => {
          const rowNumber = idx + 2; // spreadsheet row (1 is header)
          const row = {};

          // Apply mapped fields
          for (const [colName, val] of Object.entries(rawRow)) {
            const field = headerMapping[colName] || colName;
            row[field] = typeof val === 'string' ? val.trim() : String(val || '').trim();
          }

          const email = (row.email || '').toLowerCase().trim();
          const memberId = (row.memberId || '').trim();
          const rawPhone = (row.phone || '').trim();
          const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);

          if (email) {
            const list = fileEmailsMap.get(email) || [];
            list.push(rowNumber);
            fileEmailsMap.set(email, list);
          }

          if (memberId) {
            const list = fileIdsMap.get(memberId.toLowerCase()) || [];
            list.push(rowNumber);
            fileIdsMap.set(memberId.toLowerCase(), list);
          }

          if (cleanPhone && cleanPhone.length === 10) {
            const list = filePhonesMap.get(cleanPhone) || [];
            list.push(rowNumber);
            filePhonesMap.set(cleanPhone, list);
          }

          return { rowNumber, rawRow, row, email, memberId, cleanPhone };
        });

        // Detailed row-by-row validation
        let validCount = 0;
        let duplicateCount = 0;
        let mismatchCount = 0;
        let errorCount = 0;

        const evaluatedRows = normalizedRows.map(({ rowNumber, rawRow, row, email, memberId, cleanPhone }) => {
          const name = row.name || '';
          const phone = row.phone || '';
          const designation = row.designation || 'Booth Field Volunteer & Canvasser';
          const scopeLevel = row.scopeLevel || 'Ward';
          const territory = row.territory || row.ward || row.booth || 'Campaign Operational Scope';
          const reportingManager = row.reportingManager || candidate?.name || 'Rahul Kumar';
          
          // Role mapping
          let role = (row.role || '').toLowerCase();
          if (!role) {
            const desLower = designation.toLowerCase();
            if (desLower.includes('manager') || desLower.includes('director')) role = 'campaign_manager';
            else if (desLower.includes('coordinator') || desLower.includes('incharge') && !desLower.includes('booth')) role = 'coordinator';
            else if (desLower.includes('booth') || desLower.includes('captain') || desLower.includes('pramukh')) role = 'booth_incharge';
            else role = 'volunteer';
          } else {
            if (role.includes('manager')) role = 'campaign_manager';
            else if (role.includes('coord')) role = 'coordinator';
            else if (role.includes('booth')) role = 'booth_incharge';
            else role = 'volunteer';
          }

          const issues = [];
          let status = 'valid'; // 'valid' | 'duplicate' | 'constituency_mismatch' | 'error'

          // Check 1: Mandatory Field: Name
          if (!name || name.length < 2) {
            issues.push({
              code: 'MISSING_NAME',
              type: 'error',
              message: 'Missing or invalid Full Name (required).'
            });
            status = 'error';
          }

          // Check 2: Mandatory Contact: At least Email or Phone
          if (!email && !cleanPhone) {
            issues.push({
              code: 'MISSING_CONTACT',
              type: 'error',
              message: 'At least one valid Email address or 10-digit Mobile Phone is required.'
            });
            status = 'error';
          }

          // Check 3: Email format
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            issues.push({
              code: 'INVALID_EMAIL',
              type: 'error',
              message: `Invalid email format: '${email}'`
            });
            status = 'error';
          }

          // Check 4: Constituency Validation (Crucial Constraint!)
          const constituencyCheck = validateConstituencyAffiliation(row, candidateContext);
          if (!constituencyCheck.isValid) {
            issues.push({
              code: constituencyCheck.reason,
              type: 'error',
              message: constituencyCheck.message
            });
            status = 'constituency_mismatch';
          }

          // Check 5: Duplicate Detection (Emails & Member IDs)
          // A. Duplicate within existing Roster
          let isDuplicateInRoster = false;
          let rosterDupDetail = '';

          if (email && existingEmailsMap.has(email)) {
            isDuplicateInRoster = true;
            const existing = existingEmailsMap.get(email);
            rosterDupDetail = `Email '${email}' already exists in candidate roster (${existing.name} - ${existing.designation})`;
            issues.push({
              code: 'DUPLICATE_EMAIL_IN_ROSTER',
              type: 'duplicate',
              message: rosterDupDetail
            });
          }

          if (memberId && (existingIdsMap.has(memberId.toLowerCase()) || existingIdsMap.has(memberId))) {
            isDuplicateInRoster = true;
            const existing = existingIdsMap.get(memberId.toLowerCase()) || existingIdsMap.get(memberId);
            const idDetail = `Member ID '${memberId}' already registered to ${existing.name}`;
            issues.push({
              code: 'DUPLICATE_ID_IN_ROSTER',
              type: 'duplicate',
              message: idDetail
            });
            if (!rosterDupDetail) rosterDupDetail = idDetail;
          }

          if (!isDuplicateInRoster && cleanPhone && existingPhonesMap.has(cleanPhone)) {
            const existing = existingPhonesMap.get(cleanPhone);
            // Non-blocking warning for shared campaign hotlines, but flag if specific volunteer
            if (cleanPhone !== '9876500000') {
              isDuplicateInRoster = true;
              rosterDupDetail = `Mobile '${phone}' already registered to ${existing.name}`;
              issues.push({
                code: 'DUPLICATE_PHONE_IN_ROSTER',
                type: 'duplicate',
                message: rosterDupDetail
              });
            }
          }

          // B. Duplicate within the uploaded file itself
          let isDuplicateInFile = false;
          let fileDupDetail = '';

          if (email && fileEmailsMap.has(email)) {
            const rowsWithEmail = fileEmailsMap.get(email);
            if (rowsWithEmail.length > 1) {
              const otherRows = rowsWithEmail.filter(r => r !== rowNumber);
              if (rowsWithEmail[0] !== rowNumber) {
                isDuplicateInFile = true;
                fileDupDetail = `Duplicate email '${email}' repeated in file (Row #${otherRows.join(', #')})`;
                issues.push({
                  code: 'DUPLICATE_EMAIL_IN_FILE',
                  type: 'duplicate',
                  message: fileDupDetail
                });
              }
            }
          }

          if (memberId && fileIdsMap.has(memberId.toLowerCase())) {
            const rowsWithId = fileIdsMap.get(memberId.toLowerCase());
            if (rowsWithId.length > 1) {
              const otherRows = rowsWithId.filter(r => r !== rowNumber);
              if (rowsWithId[0] !== rowNumber) {
                isDuplicateInFile = true;
                const idMsg = `Duplicate Member ID '${memberId}' repeated in file (Row #${otherRows.join(', #')})`;
                issues.push({
                  code: 'DUPLICATE_ID_IN_FILE',
                  type: 'duplicate',
                  message: idMsg
                });
                if (!fileDupDetail) fileDupDetail = idMsg;
              }
            }
          }

          const hasDuplicate = isDuplicateInRoster || isDuplicateInFile;

          // Priority assignment of status
          if (status === 'error') {
            errorCount++;
          } else if (status === 'constituency_mismatch') {
            mismatchCount++;
          } else if (hasDuplicate) {
            status = 'duplicate';
            duplicateCount++;
          } else {
            status = 'valid';
            validCount++;
          }

          return {
            rowNumber,
            name,
            email,
            phone,
            password: row.password || row.initialPassword || row.tempPassword || 'Temp@123',
            tempPassword: row.password || row.initialPassword || row.tempPassword || 'Temp@123',
            memberId: memberId || `gen-${Date.now()}-${rowNumber}`,
            designation,
            role,
            scopeLevel,
            territory,
            ward: row.ward || '',
            booth: row.booth || '',
            panna: row.panna || '',
            mandal: row.mandal || '',
            assemblyConstituency: row.assemblyConstituency || '',
            constituency: candidateContext.pcName,
            reportingManager,
            status, // 'valid' | 'duplicate' | 'constituency_mismatch' | 'error'
            issues,
            isDuplicateInRoster,
            isDuplicateInFile,
            rosterDupDetail,
            fileDupDetail,
            rawRow
          };
        });

        const summary = {
          totalRows: evaluatedRows.length,
          validRows: validCount,
          duplicateRows: duplicateCount,
          constituencyMismatchRows: mismatchCount,
          errorRows: errorCount,
          candidateContext
        };

        resolve({
          fileName: fileObj.name,
          fileSize: fileObj.size,
          sheetNames: workbook.SheetNames,
          activeSheet: firstSheetName,
          rows: evaluatedRows,
          summary
        });
      } catch (err) {
        reject(new Error(`Failed to parse spreadsheet: ${err.message}`));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file from disk.'));
    };

    reader.readAsArrayBuffer(fileObj);
  });
};

/**
 * Generates an XLSX workbook template pre-configured for the candidate's constituency
 */
export const generateSampleTeamXlsx = (candidate) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const wb = XLSX.utils.book_new();

  // Sheet 1: Template Data with sample members within the candidate's actual constituency
  const templateHeaders = [
    'Full Name',
    'Member ID',
    'Email Address',
    'Initial Password',
    'Mobile Phone',
    'Designation',
    'Role / Tier',
    'Parliamentary Constituency',
    'Assembly Segment',
    'Scope Level',
    'Territory / Scope',
    'Ward',
    'Booth',
    'Reporting Manager'
  ];

  const sampleRows = [
    [
      'Kailash Nath Tripathi',
      'COORD-001',
      'kailash.tripathi@campaign.in',
      'Temp@123',
      '+91 98765 11001',
      'Mandal / Ward Coordinator',
      'coordinator',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Mandal',
      'Godowlia - Chowk Mandal',
      'Ward #12 - Godowlia',
      '',
      candidate?.name || 'Dr. Ananya Verma'
    ],
    [
      'Suman Devi Sharma',
      'BP-104',
      'suman.sharma@campaign.in',
      'Temp@123',
      '+91 98765 11002',
      'Booth Pramukh / Captain',
      'booth_incharge',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Booth',
      'Booth #104 - Godowlia Girls High School',
      'Ward #12 - Godowlia',
      'Booth #104',
      'Kailash Nath Tripathi'
    ],
    [
      'Vikas Kumar Patel',
      'PANNA-012',
      'vikas.patel@campaign.in',
      'Temp@123',
      '+91 98765 11003',
      'Panna Pramukh / Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Panna',
      'Panna #01 - Town Hall Segment',
      'Ward #12 - Godowlia',
      'Booth #104',
      'Suman Devi Sharma'
    ],
    [
      'Preeti Srivastava',
      'VOL-044',
      'preeti.srivastava@campaign.in',
      'Temp@123',
      '+91 98765 11004',
      'Women Outreach Coordinator',
      'coordinator',
      candidateContext.pcName,
      candidateContext.acs[1]?.name || '387 - Varanasi Cantt',
      'Assembly Constituency',
      'Varanasi Cantt Women Wing',
      'Ward #01 - Assi',
      '',
      candidate?.name || 'Dr. Ananya Verma'
    ],
    [
      'Mohit Saxena',
      'VOL-089',
      'mohit.saxena@campaign.in',
      'Temp@123',
      '+91 98765 11005',
      'Social Media & Digital Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.pcName,
      'Constituency',
      'Varanasi Central Social Wing',
      '',
      '',
      candidate?.name || 'Dr. Ananya Verma'
    ]
  ];

  const wsData = [templateHeaders, ...sampleRows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths for aesthetic readability
  ws['!cols'] = [
    { wch: 24 }, // Full Name
    { wch: 14 }, // Member ID
    { wch: 30 }, // Email
    { wch: 18 }, // Initial Password
    { wch: 18 }, // Phone
    { wch: 32 }, // Designation
    { wch: 16 }, // Role / Tier
    { wch: 30 }, // PC
    { wch: 28 }, // AC
    { wch: 18 }, // Scope Level
    { wch: 32 }, // Territory
    { wch: 22 }, // Ward
    { wch: 16 }, // Booth
    { wch: 24 }  // Reporting Manager
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Team Import Template');

  // Sheet 2: Allowed Constituency Reference Sheet for User Guidance
  const refHeaders = ['Constituency Hierarchy', 'Code', 'Valid Name / Scope', 'Allowed in Active Campaign?'];
  const refRows = [
    ['Parliamentary Constituency (PC)', candidateContext.pcCode, candidateContext.pcName, 'YES (Apex Campaign Scope)'],
    ...candidateContext.acs.map(ac => [
      'Assembly Constituency (AC)',
      ac.code,
      ac.name,
      'YES (Authorized Segment)'
    ]),
    ['Notice', '--', 'Personnel assigned to external PCs (e.g. Chandauli, Lucknow) will be rejected by validation.', 'MANDATORY']
  ];

  const refWs = XLSX.utils.aoa_to_sheet([refHeaders, ...refRows]);
  refWs['!cols'] = [{ wch: 30 }, { wch: 12 }, { wch: 40 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, refWs, 'Constituency Reference');

  // Generate buffer and trigger download
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Campaign_Team_Import_Template_${candidateContext.pcShortName}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Generates CSV template fallback
 */
export const generateSampleTeamCsv = (candidate) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const headers = [
    'Full Name',
    'Member ID',
    'Email Address',
    'Initial Password',
    'Mobile Phone',
    'Designation',
    'Role / Tier',
    'Parliamentary Constituency',
    'Assembly Segment',
    'Scope Level',
    'Territory / Scope',
    'Reporting Manager'
  ];

  const rows = [
    [
      'Kailash Nath Tripathi',
      'COORD-001',
      'kailash.tripathi@campaign.in',
      'Temp@123',
      '+91 98765 11001',
      'Mandal / Ward Coordinator',
      'coordinator',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Mandal',
      'Godowlia - Chowk Mandal',
      candidate?.name || 'Dr. Ananya Verma'
    ],
    [
      'Suman Devi Sharma',
      'BP-104',
      'suman.sharma@campaign.in',
      'Temp@123',
      '+91 98765 11002',
      'Booth Pramukh / Captain',
      'booth_incharge',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Booth',
      'Booth #104 - Godowlia Girls High School',
      'Kailash Nath Tripathi'
    ],
    [
      'Vikas Kumar Patel',
      'PANNA-012',
      'vikas.patel@campaign.in',
      'Temp@123',
      '+91 98765 11003',
      'Panna Pramukh / Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || '388 - Varanasi City South',
      'Panna',
      'Panna #01 - Town Hall Segment',
      'Suman Devi Sharma'
    ],
    [
      'Preeti Srivastava',
      'VOL-044',
      'preeti.srivastava@campaign.in',
      'Temp@123',
      '+91 98765 11004',
      'Women Outreach Volunteer',
      'volunteer',
      candidateContext.pcName,
      candidateContext.acs[1]?.name || '387 - Varanasi Cantt',
      'Ward',
      'Ward #01 - Assi',
      candidate?.name || 'Dr. Ananya Verma'
    ],
    [
      'Mohit Saxena',
      'VOL-089',
      'mohit.saxena@campaign.in',
      'Temp@123',
      '+91 98765 11005',
      'Social Media & Digital Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.pcName,
      'Constituency',
      'Varanasi Central Social Wing',
      candidate?.name || 'Dr. Ananya Verma'
    ]
  ];

  const csvContent = [
    headers.map(h => `"${h}"`).join(','),
    ...rows.map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Campaign_Team_Import_Template_${candidateContext.pcShortName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Exports current campaign team roster to XLSX
 */
export const exportTeamToXlsx = (candidate, teamList = []) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const wb = XLSX.utils.book_new();

  const headers = [
    'Member ID',
    'Full Name',
    'Role / Tier',
    'Designation',
    'Scope Level',
    'Operational Scope',
    'Ward',
    'Assigned Booth',
    'Reporting Manager',
    'Email Address',
    'Mobile Phone',
    'Status',
    'Constituency',
    'Assigned Date'
  ];

  const rows = teamList.map(m => [
    m.id || m.memberId || '',
    m.name || '',
    m.role || '',
    m.designation || '',
    m.scopeLevel || 'Ward',
    m.assignedScope || m.scope || '',
    m.ward || '',
    m.assignedBooth || '',
    m.assignedManagerName || m.reportingManagerName || candidate?.name || 'Candidate Command',
    m.email || '',
    m.phone || '',
    m.status || 'Active',
    m.constituencyName || candidateContext.pcName,
    m.assignedDate || '2026-02-15'
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 16 }, // ID
    { wch: 24 }, // Name
    { wch: 18 }, // Role
    { wch: 30 }, // Designation
    { wch: 16 }, // Scope Level
    { wch: 32 }, // Operational Scope
    { wch: 22 }, // Ward
    { wch: 22 }, // Booth
    { wch: 24 }, // Reporting Manager
    { wch: 28 }, // Email
    { wch: 18 }, // Phone
    { wch: 12 }, // Status
    { wch: 28 }, // Constituency
    { wch: 14 }  // Date
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Campaign Team Roster');

  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Campaign_Team_Roster_${candidateContext.pcShortName}_${Date.now()}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
