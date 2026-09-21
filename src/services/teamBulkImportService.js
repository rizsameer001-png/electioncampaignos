import * as XLSX from 'xlsx';
import {
  PARLIAMENTARY_CONSTITUENCIES,
  EXPANDED_DESIGNATION_MASTER,
  FIELD_SCOPE_LEVELS,
  getDesignationDetails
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
  const constituencyName = candidate?.constituencyName || candidate?.constituency || candidate?.pcName || 'Constituency';
  
  // Find matching PC from parliamentary master if available
  const pc = PARLIAMENTARY_CONSTITUENCIES.find(p => 
    (candidate?.pcId && p.id.toLowerCase() === String(candidate.pcId).toLowerCase()) ||
    (candidate?.pcCode && p.code === String(candidate.pcCode)) ||
    (constituencyName && p.name.toLowerCase().includes(constituencyName.toLowerCase())) ||
    (constituencyName && p.shortName.toLowerCase().includes(constituencyName.toLowerCase())) ||
    (constituencyName && constituencyName.toLowerCase().includes(p.shortName.toLowerCase()))
  );

  const pcId = candidate?.pcId || pc?.id || 'PC-01';
  const pcCode = candidate?.pcCode || pc?.code || '01';
  const pcName = candidate?.pcName || pc?.name || constituencyName;
  const pcShortName = candidate?.pcShortName || pc?.shortName || constituencyName;
  const state = candidate?.state || pc?.state || 'National';
  
  const acs = candidate?.acs || pc?.acs || [
    { id: 'AC-01', code: '01', name: candidate?.assemblyConstituency || `${pcShortName} Segment 1`, shortName: pcShortName }
  ];

  const allowedAcCodes = new Set(acs.map(a => String(a.code || a.id)));
  const allowedAcNames = acs.map(a => String(a.name || '').toLowerCase());
  const allowedAcShortNames = acs.map(a => String(a.shortName || a.name || '').toLowerCase());

  return {
    pcId,
    pcCode,
    pcName,
    pcShortName,
    state,
    acs,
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
    // Validate file extension
    if (fileObj && fileObj.name) {
      const ext = fileObj.name.split('.').pop().toLowerCase();
      if (!['xlsx', 'xls', 'csv'].includes(ext)) {
        return reject(new Error(`Unsupported file format (.${ext}). Please upload an Excel spreadsheet (.xlsx, .xls) or Comma-Separated Values (.csv) file.`));
      }
    }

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

        // Enforce required column headers: Name, Designation, and Contact (Phone or Email)
        const mappedCanonicalFields = new Set(Object.values(headerMapping));
        if (!mappedCanonicalFields.has('name')) {
          throw new Error('Spreadsheet is missing required "Full Name" column. Please ensure the file contains a column for member names.');
        }
        if (!mappedCanonicalFields.has('designation')) {
          throw new Error('Spreadsheet is missing required "Designation" column. Please ensure the file contains a column for cadre designations.');
        }
        if (!mappedCanonicalFields.has('phone') && !mappedCanonicalFields.has('email')) {
          throw new Error('Spreadsheet is missing mandatory contact columns. At least one "Mobile Phone" or "Email" column is required.');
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
        let tier1Count = 0;
        let tier2Count = 0;
        let tier3Count = 0;
        let tier4Count = 0;

        const evaluatedRows = normalizedRows.map(({ rowNumber, rawRow, row, email, memberId, cleanPhone }) => {
          const name = row.name || '';
          const phone = row.phone || '';
          const rawDesignation = row.designation || '';
          const scopeLevel = row.scopeLevel || 'Ward';
          const territory = row.territory || row.ward || row.booth || 'Campaign Operational Scope';
          const reportingManager = row.reportingManager || candidate?.name || 'Candidate Command';
          
          // Strict Designation Lookup against 24 Designation Master
          const desDetail = getDesignationDetails(rawDesignation);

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

          // Check 2: Mandatory Designation from 24 Canonical Master
          if (!rawDesignation) {
            issues.push({
              code: 'MISSING_DESIGNATION',
              type: 'error',
              message: 'Designation is required. Choose from the 24 official Campaign Cadre designations.'
            });
            status = 'error';
          } else if (!desDetail) {
            issues.push({
              code: 'INVALID_DESIGNATION',
              type: 'error',
              message: `Invalid designation: '${rawDesignation}'. Must be one of the 24 official Campaign Cadre designations.`
            });
            status = 'error';
          }

          // Derive canonical designation, role, and tier strictly from Master (Never trust uploaded tier/role)
          const designation = desDetail ? desDetail.title : (rawDesignation || 'Field Volunteer');
          const role = desDetail ? desDetail.defaultRole : 'volunteer';
          const tierLevel = desDetail ? desDetail.tierLevel : 4;
          const category = desDetail ? desDetail.category : 'General Field';
          const badgeColor = desDetail ? desDetail.badgeColor : 'bg-slate-100 text-slate-700 border-slate-200';

          // Count tier metrics
          if (tierLevel === 1) tier1Count++;
          else if (tierLevel === 2) tier2Count++;
          else if (tierLevel === 3) tier3Count++;
          else tier4Count++;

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
            tierLevel,
            tierName: `Tier ${tierLevel}`,
            category,
            badgeColor,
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
            isValid: status === 'valid',
            errors: issues.map(i => i.message || i.detail || i.code || String(i)),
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
          tier1Count,
          tier2Count,
          tier3Count,
          tier4Count,
          candidateContext
        };

        resolve({
          fileName: fileObj.name,
          fileSize: fileObj.size,
          sheetNames: workbook.SheetNames,
          activeSheet: firstSheetName,
          rows: evaluatedRows,
          summary,
          validCount,
          validRows: validCount,
          invalidCount: mismatchCount + errorCount + duplicateCount,
          totalCount: evaluatedRows.length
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
 * Generates an XLSX workbook template pre-configured for the candidate's constituency and all 24 designations
 */
export const generateSampleTeamXlsx = (candidate) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const wb = XLSX.utils.book_new();

  // Sheet 1: Template Data with representative sample members covering all 4 tiers within candidate constituency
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
    // Tier 1 Sample
    [
      'Rajeshwar Sharma',
      'CM-001',
      'rajeshwar.sharma@campaign.in',
      'Temp@123',
      '+91 98765 11001',
      'Ground Operations Manager',
      'Tier 1 (Executive Command)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'PC',
      'Constituency Central Command',
      '',
      '',
      candidate?.name || 'Campaign Leader'
    ],
    // Tier 2 Sample
    [
      'Aarav Sharma',
      'COORD-001',
      'aarav.sharma@campaign.in',
      'Temp@123',
      '+91 98765 11002',
      'Constituency Coordinator',
      'Tier 2 (Coordination)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'AC',
      'North Zone AC Command',
      'Ward #01',
      '',
      'Rajeshwar Sharma'
    ],
    // Tier 2 Sample (Ward Coordinator)
    [
      'Manoj Kumar',
      'WARD-012',
      'manoj.kumar@campaign.in',
      'Temp@123',
      '+91 98765 11003',
      'Ward Coordinator',
      'Tier 2 (Coordination)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Ward',
      'Ward #12 - Godowlia Cluster',
      'Ward #12',
      '',
      'Aarav Sharma'
    ],
    // Tier 3 Sample (Booth Pramukh)
    [
      'Suman Verma',
      'BP-101',
      'suman.verma@campaign.in',
      'Temp@123',
      '+91 98765 11004',
      'Booth Pramukh / Captain',
      'Tier 3 (Booth Command)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Booth',
      'Booth #101 Town Hall',
      'Ward #12',
      'Booth #101',
      'Manoj Kumar'
    ],
    // Tier 3 Sample (Specialized Wing Lead)
    [
      'Preeti Singh',
      'WMN-044',
      'preeti.singh@campaign.in',
      'Temp@123',
      '+91 98765 11005',
      'Women Outreach Coordinator / Women Volunteer',
      'Tier 3 (Specialized Wings)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'AC',
      'Women SHG Outreach Cell',
      'Ward #12',
      '',
      'Rajeshwar Sharma'
    ],
    // Tier 4 Sample (Panna Pramukh)
    [
      'Vikas Patel',
      'PANNA-012',
      'vikas.patel@campaign.in',
      'Temp@123',
      '+91 98765 11006',
      'Panna Pramukh / Karyakarta',
      'Tier 4 (Grassroots Cadre)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Panna',
      'Panna #01 (Voters 1-35)',
      'Ward #12',
      'Booth #101',
      'Suman Verma'
    ],
    // Tier 4 Sample (Ground Canvasser)
    [
      'Ramesh Yadav',
      'CANV-089',
      'ramesh.yadav@campaign.in',
      'Temp@123',
      '+91 98765 11007',
      'Ground Canvasser',
      'Tier 4 (Grassroots Cadre)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Booth',
      'Door to Door Literature Wing',
      'Ward #12',
      'Booth #101',
      'Suman Verma'
    ],
    // Tier 4 Sample (Survey & Telecalling)
    [
      'Sunita Devi',
      'CALL-022',
      'sunita.devi@campaign.in',
      'Temp@123',
      '+91 98765 11008',
      'Survey & Tele-calling Incharge / Agent',
      'Tier 4 (Specialized Wings)',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'AC',
      'Voter Intelligence Call Center',
      '',
      '',
      'Rajeshwar Sharma'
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
    { wch: 38 }, // Designation
    { wch: 26 }, // Role / Tier
    { wch: 30 }, // PC
    { wch: 28 }, // AC
    { wch: 18 }, // Scope Level
    { wch: 32 }, // Territory
    { wch: 22 }, // Ward
    { wch: 16 }, // Booth
    { wch: 24 }  // Reporting Manager
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Team Import Template');

  // Sheet 2: Official Cadre Designation Master (All 24 Designations)
  const desHeaders = [
    'Tier Level',
    'Hierarchy Category',
    'Canonical Designation Title',
    'Default System Role',
    'Suggested Scope Levels',
    'Description'
  ];

  const desRows = EXPANDED_DESIGNATION_MASTER.map(d => [
    `Tier ${d.tierLevel}`,
    d.category,
    d.title,
    d.defaultRole,
    d.suggestedScopeLevels ? d.suggestedScopeLevels.join(', ') : 'Ward, Booth',
    d.description
  ]);

  const desWs = XLSX.utils.aoa_to_sheet([desHeaders, ...desRows]);
  desWs['!cols'] = [
    { wch: 12 }, // Tier Level
    { wch: 28 }, // Category
    { wch: 44 }, // Title
    { wch: 20 }, // Default Role
    { wch: 28 }, // Suggested Scope Levels
    { wch: 60 }  // Description
  ];
  XLSX.utils.book_append_sheet(wb, desWs, 'Designation Master (24)');

  // Sheet 3: Allowed Constituency Reference Sheet for User Guidance
  const refHeaders = ['Constituency Hierarchy', 'Code', 'Valid Name / Scope', 'Allowed in Active Campaign?'];
  const refRows = [
    ['Parliamentary Constituency (PC)', candidateContext.pcCode, candidateContext.pcName, 'YES (Apex Campaign Scope)'],
    ...candidateContext.acs.map(ac => [
      'Assembly Constituency (AC)',
      ac.code,
      ac.name,
      'YES (Authorized Segment)'
    ]),
    ['Notice', '--', 'Personnel assigned to external PCs will be rejected by validation.', 'MANDATORY']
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
      'Aarav Sharma',
      'COORD-001',
      'aarav.sharma@campaign.in',
      'Temp@123',
      '+91 98765 11001',
      'Mandal / Ward Coordinator',
      'coordinator',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Mandal',
      'Central Zone',
      candidate?.name || 'Campaign Leader'
    ],
    [
      'Suman Verma',
      'BP-104',
      'suman.verma@campaign.in',
      'Temp@123',
      '+91 98765 11002',
      'Booth Pramukh / Captain',
      'booth_incharge',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Booth',
      'Booth #101 High School',
      'Aarav Sharma'
    ],
    [
      'Vikas Patel',
      'PANNA-012',
      'vikas.patel@campaign.in',
      'Temp@123',
      '+91 98765 11003',
      'Panna Pramukh / Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 1`,
      'Panna',
      'Panna #01 Segment',
      'Suman Verma'
    ],
    [
      'Preeti Singh',
      'VOL-044',
      'preeti.singh@campaign.in',
      'Temp@123',
      '+91 98765 11004',
      'Women Outreach Volunteer',
      'volunteer',
      candidateContext.pcName,
      candidateContext.acs[1]?.name || candidateContext.acs[0]?.name || `${candidateContext.pcShortName} Segment 2`,
      'Ward',
      'Ward #02',
      candidate?.name || 'Campaign Leader'
    ],
    [
      'Mohit Gupta',
      'VOL-089',
      'mohit.gupta@campaign.in',
      'Temp@123',
      '+91 98765 11005',
      'Social Media & Digital Karyakarta',
      'volunteer',
      candidateContext.pcName,
      candidateContext.pcName,
      'Constituency',
      'Digital Wing',
      candidate?.name || 'Campaign Leader'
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
 * Exports current campaign team roster to XLSX with full Tier and Designation metadata
 */
export const exportTeamToXlsx = (candidate, teamList = []) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const wb = XLSX.utils.book_new();

  const headers = [
    'Member ID',
    'Full Name',
    'Tier Level',
    'Hierarchy Tier',
    'Designation',
    'Role / Type',
    'Scope Level',
    'Operational Scope',
    'Ward',
    'Assigned Booth',
    'Panna Number',
    'Reporting Manager',
    'Email Address',
    'Mobile Phone',
    'Status',
    'Constituency',
    'Assigned Date'
  ];

  const rows = teamList.map(m => {
    const desInfo = getDesignationDetails(m.designation);
    const tierNum = m.tierLevel || m.tier_level || (desInfo ? desInfo.tierLevel : 4);
    const tierName = `Tier ${tierNum}`;

    return [
      m.id || m.memberId || '',
      m.name || '',
      tierNum,
      tierName,
      m.designation || (desInfo ? desInfo.title : 'Field Volunteer'),
      m.role || (desInfo ? desInfo.defaultRole : 'volunteer'),
      m.scopeLevel || 'Ward',
      m.assignedScope || m.scope || '',
      m.ward || '',
      m.assignedBooth || '',
      m.pannaNumber || m.panna || '',
      m.assignedManagerName || m.reportingManagerName || candidate?.name || 'Candidate Command',
      m.email || '',
      m.phone || '',
      m.status || 'Active',
      m.constituencyName || candidateContext.pcName,
      m.assignedDate || m.createdAt || '2026-02-15'
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 16 }, // ID
    { wch: 24 }, // Name
    { wch: 12 }, // Tier Level
    { wch: 16 }, // Tier Name
    { wch: 34 }, // Designation
    { wch: 18 }, // Role
    { wch: 16 }, // Scope Level
    { wch: 32 }, // Operational Scope
    { wch: 22 }, // Ward
    { wch: 22 }, // Booth
    { wch: 14 }, // Panna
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

/**
 * Exports current campaign team roster to CSV with full Tier and Designation metadata
 */
export const exportTeamToCsv = (candidate, teamList = []) => {
  const candidateContext = getCandidateConstituencyContext(candidate);
  const headers = [
    'Member ID',
    'Full Name',
    'Tier Level',
    'Hierarchy Tier',
    'Designation',
    'Role / Type',
    'Scope Level',
    'Operational Scope',
    'Ward',
    'Assigned Booth',
    'Panna Number',
    'Reporting Manager',
    'Email Address',
    'Mobile Phone',
    'Status',
    'Constituency'
  ];

  const rows = teamList.map(m => {
    const desInfo = getDesignationDetails(m.designation);
    const tierNum = m.tierLevel || m.tier_level || (desInfo ? desInfo.tierLevel : 4);
    const tierName = `Tier ${tierNum}`;

    return [
      m.id || m.memberId || '',
      m.name || '',
      tierNum,
      tierName,
      m.designation || (desInfo ? desInfo.title : 'Field Volunteer'),
      m.role || (desInfo ? desInfo.defaultRole : 'volunteer'),
      m.scopeLevel || 'Ward',
      m.assignedScope || m.scope || '',
      m.ward || '',
      m.assignedBooth || '',
      m.pannaNumber || m.panna || '',
      m.assignedManagerName || m.reportingManagerName || candidate?.name || 'Candidate Command',
      m.email || '',
      m.phone || '',
      m.status || 'Active',
      m.constituencyName || candidateContext.pcName
    ];
  });

  const csvContent = [
    headers.map(h => `"${h}"`).join(','),
    ...rows.map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Campaign_Team_Roster_${candidateContext.pcShortName}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const downloadXlsxTemplate = generateSampleTeamXlsx;
export const generateXlsxTemplate = generateSampleTeamXlsx;
export const downloadCsvTemplate = generateSampleTeamCsv;
export const exportTeamRosterToXLSX = exportTeamToXlsx;
export const exportTeamRosterToCSV = exportTeamToCsv;
