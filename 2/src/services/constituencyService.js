import * as XLSX from 'xlsx';

/**
 * Validates a single constituency record according to AD-C-005 and AD-C-006 criteria.
 *
 * Requirements:
 * - Population: Must be greater than 0.
 * - Literacy Rate: Must be between 0% and 100%.
 * - Gender Ratio: Must be between 800 and 1200 per 1000 males.
 * - Electoral Voters: Cannot exceed Total Population.
 * - Demographic percentages: Should be between 0 and 100%.
 */
export function validateConstituencyData(data) {
  const errors = [];
  const warnings = [];

  // Name validation
  if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
    errors.push('Constituency Name is required.');
  }

  // State validation
  if (!data.state || typeof data.state !== 'string' || !data.state.trim()) {
    errors.push('State / UT is required.');
  }

  // Population Validation (AD-C-005)
  const pop = parseInt(data.population || data.totalPopulation, 10);
  if (isNaN(pop) || pop <= 0) {
    errors.push('Validation Error (AD-C-005): Population must be greater than 0.');
  } else if (pop < 50000 || pop > 5000000) {
    warnings.push(`Population (${pop.toLocaleString()}) strays from normal ECI census bounds (50,000 to 5,000,000).`);
  }

  // Electoral Voters Validation
  const voters = parseInt(data.voterCount || data.electoralVoters, 10);
  if (!isNaN(pop) && !isNaN(voters) && voters > pop) {
    errors.push('Validation Error: Electoral Voters count cannot exceed Total Population.');
  }

  // Literacy Rate Validation (AD-C-005)
  const lit = parseFloat(data.literacyRate);
  if (isNaN(lit) || lit < 0 || lit > 100) {
    errors.push('Validation Error (AD-C-005): Literacy Rate must be between 0% and 100%.');
  }

  // Gender Ratio Validation (AD-C-005)
  const ratio = parseInt(data.genderRatio, 10);
  if (isNaN(ratio) || ratio < 800 || ratio > 1200) {
    errors.push('Validation Error (AD-C-005): Gender Ratio must be between 800 and 1200 per 1000 males.');
  }

  // Demographic Percentages Validation
  const urban = parseInt(data.urbanPct ?? data.urbanPercent ?? 50, 10);
  const rural = parseInt(data.ruralPct ?? data.ruralPercent ?? 50, 10);
  if (isNaN(urban) || urban < 0 || urban > 100) {
    errors.push('Validation Error: Urban percentage must be between 0% and 100%.');
  }
  if (isNaN(rural) || rural < 0 || rural > 100) {
    errors.push('Validation Error: Rural percentage must be between 0% and 100%.');
  }
  if (!isNaN(urban) && !isNaN(rural) && (urban + rural !== 100)) {
    warnings.push(`Urban (${urban}%) and Rural (${rural}%) percentages sum to ${urban + rural}%, expected 100%.`);
  }

  const youth = parseInt(data.youthPct ?? data.youthDensityPct ?? 35, 10);
  if (!isNaN(youth) && (youth < 0 || youth > 100)) {
    errors.push('Validation Error: Youth percentage must be between 0% and 100%.');
  }

  const agri = parseInt(data.agriculturePct ?? 25, 10);
  if (!isNaN(agri) && (agri < 0 || agri > 100)) {
    errors.push('Validation Error: Agriculture percentage must be between 0% and 100%.');
  }

  const working = parseInt(data.workingClassPct ?? 40, 10);
  if (!isNaN(working) && (working < 0 || working > 100)) {
    errors.push('Validation Error: Working Class percentage must be between 0% and 100%.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Normalizes an raw object into a complete 20-field constituency data structure.
 */
export function normalizeConstituencyRecord(raw, index = 1) {
  const name = String(raw.name || raw.Constituency || raw['Constituency Name'] || `Constituency ${index}`).trim();
  const state = String(raw.state || raw.State || 'Uttar Pradesh').trim();
  const id = String(raw.id || raw.ID || `c-${Date.now()}-${index}`);

  const constituencyMP = String(
    raw.constituencyMP || raw['Constituency MP'] || raw['Lok Sabha Segment'] || `${name} (Lok Sabha)`
  ).trim();
  const constituencyMLA = String(
    raw.constituencyMLA || raw['Constituency MLA'] || raw['Assembly Segment'] || `${name} (Assembly)`
  ).trim();

  const population = parseInt(raw.population || raw.totalPopulation || raw['Total Population'] || raw['Population'] || 400000, 10);
  const electoralVoters = parseInt(raw.electoralVoters || raw.voterCount || raw['Electoral Voters'] || raw['Voters'] || Math.round(population * 0.8), 10);
  const totalBooths = parseInt(raw.totalBooths || raw['Total Booths'] || raw['Booths'] || Math.round(electoralVoters / 1000), 10);

  const literacyRate = parseFloat(raw.literacyRate || raw['Literacy Rate'] || 80.0);
  const genderRatio = parseInt(raw.genderRatio || raw['Gender Ratio'] || 920, 10);

  const urbanPct = parseInt(raw.urbanPct ?? raw.urbanPercent ?? raw['Urban Pct'] ?? 60, 10);
  const ruralPct = parseInt(raw.ruralPct ?? raw.ruralPercent ?? raw['Rural Pct'] ?? (100 - urbanPct), 10);
  const youthPct = parseInt(raw.youthPct ?? raw.youthDensityPct ?? raw['Youth Pct'] ?? 35, 10);
  const agriculturePct = parseInt(raw.agriculturePct ?? raw['Agriculture Pct'] ?? 25, 10);
  const workingClassPct = parseInt(raw.workingClassPct ?? raw['Working Class Pct'] ?? 40, 10);

  const pastWinnerName = String(raw.pastWinnerName || raw.pastWinner || raw['Past Winner'] || raw['Winner Candidate'] || '').trim();
  const pastWinnerParty = String(raw.pastWinnerParty || raw['Winner Party'] || raw['Party'] || 'BJP').trim();
  const victoryMarginVotes = parseInt(raw.victoryMarginVotes || raw['Victory Margin Votes'] || raw['Margin'] || 10000, 10);
  const victoryMarginPct = parseFloat(raw.victoryMarginPct || raw['Victory Margin Pct'] || 5.0);

  let topKeyLocalIssues = [];
  const issuesRaw = raw.topKeyLocalIssues || raw['Top Key Local Issues'] || raw['Local Issues'] || raw['Key Issues'];
  if (Array.isArray(issuesRaw)) {
    topKeyLocalIssues = issuesRaw.map(s => String(s).trim()).filter(Boolean);
  } else if (typeof issuesRaw === 'string') {
    topKeyLocalIssues = issuesRaw.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (topKeyLocalIssues.length === 0) {
    topKeyLocalIssues = ['Road & Traffic Infrastructure', 'Youth Employment', 'Sanitation & Drainage'];
  }

  const normalized = {
    id,
    name,
    state,
    type: raw.type || raw.electionType || 'Assembly',
    constituencyMP,
    constituencyMLA,
    population,
    totalPopulation: population,
    voterCount: electoralVoters,
    electoralVoters,
    totalBooths,
    literacyRate,
    genderRatio,
    urbanPct,
    ruralPct,
    urbanRuralMix: { urbanPct, ruralPct },
    youthPct,
    youthDensityPct: youthPct,
    agriculturePct,
    workingClassPct,
    pastWinnerName,
    pastWinnerParty,
    victoryMarginVotes,
    victoryMarginPct,
    topKeyLocalIssues
  };

  const validation = validateConstituencyData(normalized);

  return {
    ...normalized,
    isValid: validation.isValid,
    validationErrors: validation.errors,
    validationWarnings: validation.warnings
  };
}

/**
 * Parses raw CSV text into validated constituency records.
 */
export function parseConstituencyCsvText(csvText) {
  if (!csvText || typeof csvText !== 'string') {
    throw new Error('Invalid or empty CSV content provided.');
  }

  const workbook = XLSX.read(csvText, { type: 'string' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  return jsonRows.map((row, index) => normalizeConstituencyRecord(row, index + 1));
}

/**
 * Parses an XLSX/CSV file buffer or File object using XLSX library.
 */
export async function parseConstituencyFile(fileOrBuffer) {
  let workbook;

  if (fileOrBuffer instanceof ArrayBuffer) {
    const data = new Uint8Array(fileOrBuffer);
    workbook = XLSX.read(data, { type: 'array' });
  } else if (typeof File !== 'undefined' && fileOrBuffer instanceof File) {
    const arrayBuffer = await fileOrBuffer.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);
    workbook = XLSX.read(data, { type: 'array' });
  } else {
    throw new Error('Unsupported file format. Please provide a valid File object or ArrayBuffer.');
  }

  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  return jsonRows.map((row, index) => normalizeConstituencyRecord(row, index + 1));
}

/**
 * Converts an array of constituency JSON objects into an RFC-4180 compliant CSV string
 * with comprehensive PC/AC level fields, demographics, margins, and local issues.
 */
export function convertConstituencyJsonToCsv(constituenciesList = [], filterMeta = {}) {
  if (!Array.isArray(constituenciesList) || constituenciesList.length === 0) {
    return '';
  }

  const columns = [
    { key: 'id', label: 'CONSTITUENCY_ID' },
    { key: 'name', label: 'CONSTITUENCY_NAME' },
    { key: 'state', label: 'STATE_UT' },
    { key: 'levelType', label: 'ELECTORAL_LEVEL' },
    { key: 'constituencyMP', label: 'PARLIAMENTARY_PC_SEGMENT' },
    { key: 'constituencyMLA', label: 'ASSEMBLY_AC_SEGMENT' },
    { key: 'population', label: 'TOTAL_POPULATION' },
    { key: 'voterCount', label: 'ELECTORAL_VOTERS' },
    { key: 'totalBooths', label: 'TOTAL_POLLING_BOOTHS' },
    { key: 'pastWinnerName', label: 'PAST_WINNER_CANDIDATE' },
    { key: 'pastWinnerParty', label: 'WINNER_PARTY' },
    { key: 'victoryMarginVotes', label: 'VICTORY_MARGIN_VOTES' },
    { key: 'victoryMarginPct', label: 'VICTORY_MARGIN_PCT' },
    { key: 'literacyRate', label: 'LITERACY_RATE_PCT' },
    { key: 'genderRatio', label: 'GENDER_RATIO_PER_1000_M' },
    { key: 'urbanPct', label: 'URBAN_POPULATION_PCT' },
    { key: 'ruralPct', label: 'RURAL_POPULATION_PCT' },
    { key: 'youthPct', label: 'YOUTH_DEMOGRAPHIC_PCT' },
    { key: 'agriculturePct', label: 'AGRICULTURE_DEMOGRAPHIC_PCT' },
    { key: 'workingClassPct', label: 'WORKING_CLASS_PCT' },
    { key: 'topKeyLocalIssues', label: 'TOP_KEY_LOCAL_ISSUES' },
    { key: 'filterScope', label: 'EXPORT_FILTER_SCOPE' },
    { key: 'exportedAt', label: 'EXPORTED_TIMESTAMP' }
  ];

  const nowIso = new Date().toISOString();
  const filterScopeStr = filterMeta.scope || (filterMeta.state ? `State: ${filterMeta.state}` : 'Filtered View');

  // Header row
  const headerRow = columns.map(col => `"${col.label.replace(/"/g, '""')}"`).join(',');
  const lines = [headerRow];

  // Data rows
  constituenciesList.forEach(item => {
    const levelType = item.type || (item.electionType === 'Parliamentary' || (item.constituencyMP && !item.constituencyMLA)
      ? 'Parliamentary (Lok Sabha / PC)'
      : 'Assembly (Vidhan Sabha / AC)');

    const issues = Array.isArray(item.topKeyLocalIssues)
      ? item.topKeyLocalIssues.join('; ')
      : (typeof item.topKeyLocalIssues === 'string' ? item.topKeyLocalIssues : '');

    const rowData = {
      id: item.id || item.customId || '',
      name: item.name || '',
      state: item.state || '',
      levelType,
      constituencyMP: item.constituencyMP || (item.name ? `${item.name} Lok Sabha` : ''),
      constituencyMLA: item.constituencyMLA || (item.name ? `${item.name} Assembly` : ''),
      population: item.population || item.totalPopulation || 0,
      voterCount: item.voterCount || item.electoralVoters || 0,
      totalBooths: item.totalBooths || 0,
      pastWinnerName: item.pastWinnerName || 'N/A',
      pastWinnerParty: item.pastWinnerParty || 'IND',
      victoryMarginVotes: item.victoryMarginVotes !== undefined ? item.victoryMarginVotes : 0,
      victoryMarginPct: item.victoryMarginPct !== undefined ? item.victoryMarginPct : 0,
      literacyRate: item.literacyRate !== undefined ? item.literacyRate : 0,
      genderRatio: item.genderRatio !== undefined ? item.genderRatio : 0,
      urbanPct: item.urbanPct !== undefined ? item.urbanPct : (item.urbanRuralMix?.urbanPct || 50),
      ruralPct: item.ruralPct !== undefined ? item.ruralPct : (item.urbanRuralMix?.ruralPct || 50),
      youthPct: item.youthPct !== undefined ? item.youthPct : (item.youthDensityPct || 0),
      agriculturePct: item.agriculturePct !== undefined ? item.agriculturePct : 0,
      workingClassPct: item.workingClassPct !== undefined ? item.workingClassPct : 0,
      topKeyLocalIssues: issues,
      filterScope: filterScopeStr,
      exportedAt: nowIso
    };

    const rowValues = columns.map(col => {
      const val = rowData[col.key];
      const strVal = String(val === null || val === undefined ? '' : val);
      return `"${strVal.replace(/"/g, '""')}"`;
    });

    lines.push(rowValues.join(','));
  });

  return lines.join('\r\n');
}

/**
 * Converts currently filtered constituency JSON records to CSV and triggers instant browser download
 * with UTF-8 BOM for offline analysis in Excel/spreadsheets.
 */
export function exportConstituenciesToCsv(constituenciesList = [], options = {}) {
  if (!constituenciesList || constituenciesList.length === 0) {
    throw new Error('No constituency records available in the current filtered view to export.');
  }

  const {
    state = 'All',
    electionType = 'All',
    searchQuery = '',
    customPrefix = 'constituency_report'
  } = options;

  const filterSummaryParts = [];
  if (electionType && electionType !== 'All') filterSummaryParts.push(electionType.toLowerCase().includes('parl') ? 'pc_level' : 'ac_level');
  if (state && state !== 'All') filterSummaryParts.push(state.replace(/\s+/g, '_').toLowerCase());
  if (searchQuery && searchQuery.trim()) filterSummaryParts.push(searchQuery.trim().slice(0, 15).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase());

  const dateStr = new Date().toISOString().slice(0, 10);
  const filterSuffix = filterSummaryParts.length > 0 ? `_${filterSummaryParts.join('_')}` : '_all';
  const filename = `${customPrefix}${filterSuffix}_${dateStr}.csv`;

  const filterScope = [
    electionType !== 'All' ? `Type: ${electionType}` : 'All PC/AC Levels',
    state !== 'All' ? `State: ${state}` : 'All States',
    searchQuery ? `Query: "${searchQuery}"` : null
  ].filter(Boolean).join(' | ');

  const csvString = convertConstituencyJsonToCsv(constituenciesList, { scope: filterScope, state });

  // Add UTF-8 BOM (\uFEFF) for Excel compatibility with regional scripts
  const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    recordCount: constituenciesList.length,
    byteSize: blob.size
  };
}

/**
 * Exports an array of constituency records to an XLSX spreadsheet download in the browser.
 */
export function exportConstituenciesToXlsx(constituenciesList, filename = 'Constituencies_Intelligence_Export.xlsx') {
  const exportData = constituenciesList.map(c => ({
    'ID': c.id,
    'Constituency Name': c.name,
    'State / UT': c.state,
    'Type': c.type || 'Assembly',
    'Constituency MP': c.constituencyMP || `${c.name} (Lok Sabha)`,
    'Constituency MLA': c.constituencyMLA || `${c.name} (Assembly)`,
    'Total Population': c.population || c.totalPopulation,
    'Electoral Voters': c.electoralVoters || c.voterCount,
    'Total Booths': c.totalBooths,
    'Literacy Rate (%)': c.literacyRate,
    'Gender Ratio': c.genderRatio,
    'Urban (%)': c.urbanPct,
    'Rural (%)': c.ruralPct,
    'Youth (%)': c.youthPct || c.youthDensityPct,
    'Agriculture (%)': c.agriculturePct,
    'Working Class (%)': c.workingClassPct,
    'Past Winner Candidate': c.pastWinnerName,
    'Winner Party': c.pastWinnerParty,
    'Victory Margin (Votes)': c.victoryMarginVotes,
    'Victory Margin (%)': c.victoryMarginPct,
    'Top Key Local Issues': Array.isArray(c.topKeyLocalIssues) ? c.topKeyLocalIssues.join(', ') : c.topKeyLocalIssues
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Constituencies');
  XLSX.writeFile(workbook, filename);
}

/**
 * Downloads a default sample template (CSV or XLSX) for Constituency Bulk Ingestion.
 */
export function downloadConstituencyTemplate(format = 'csv') {
  const sampleRows = [
    {
      'Constituency Name': 'Varanasi North',
      'State / UT': 'Uttar Pradesh',
      'Type': 'Assembly',
      'Constituency MP': 'Varanasi Lok Sabha (Narendra Modi)',
      'Constituency MLA': 'Varanasi North Assembly (Ravindra Jaiswal)',
      'Total Population': 485000,
      'Electoral Voters': 392000,
      'Total Booths': 342,
      'Literacy Rate (%)': 82.4,
      'Gender Ratio': 924,
      'Urban (%)': 78,
      'Rural (%)': 22,
      'Youth (%)': 38,
      'Agriculture (%)': 15,
      'Working Class (%)': 48,
      'Past Winner Candidate': 'Ravindra Jaiswal',
      'Winner Party': 'BJP',
      'Victory Margin (Votes)': 24890,
      'Victory Margin (%)': 11.2,
      'Top Key Local Issues': 'Ganga Ghat Cleanliness, Handloom Traders Welfare, Youth Employment'
    },
    {
      'Constituency Name': 'Kalyan West',
      'State / UT': 'Maharashtra',
      'Type': 'Assembly',
      'Constituency MP': 'Kalyan Lok Sabha (Shrikant Shinde)',
      'Constituency MLA': 'Kalyan West Assembly (Vishwanath Bhoir)',
      'Total Population': 610000,
      'Electoral Voters': 480000,
      'Total Booths': 410,
      'Literacy Rate (%)': 88.1,
      'Gender Ratio': 935,
      'Urban (%)': 90,
      'Rural (%)': 10,
      'Youth (%)': 42,
      'Agriculture (%)': 5,
      'Working Class (%)': 55,
      'Past Winner Candidate': 'Vishwanath Bhoir',
      'Winner Party': 'SHS',
      'Victory Margin (Votes)': 18200,
      'Victory Margin (%)': 8.5,
      'Top Key Local Issues': 'Traffic Congestion, Suburban Train Frequency, Water Supply'
    }
  ];

  if (format === 'xlsx') {
    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
    XLSX.writeFile(workbook, 'Constituency_Intelligence_Template.xlsx');
  } else {
    const headers = Object.keys(sampleRows[0]);
    const csvLines = [headers.join(',')];
    sampleRows.forEach(row => {
      const line = headers.map(h => {
        const val = row[h] !== undefined ? String(row[h]) : '';
        return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
      }).join(',');
      csvLines.push(line);
    });
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'Constituency_Intelligence_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

