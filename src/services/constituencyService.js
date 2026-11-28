import * as XLSX from 'xlsx';

function toNullInt(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const n = parseInt(String(val).replace(/,/g, '').trim(), 10);
  return Number.isFinite(n) ? n : null;
}

function toNullFloat(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const n = parseFloat(String(val).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

function pickRaw(raw, keys) {
  for (const k of keys) {
    if (raw[k] !== undefined && raw[k] !== null && String(raw[k]).trim() !== '') {
      return raw[k];
    }
  }
  return undefined;
}

/**
 * Validates a single constituency record strictly without inventing missing values.
 */
export function validateConstituencyData(data) {
  const errors = [];
  const warnings = [];

  if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
    errors.push('Constituency Name is required.');
  }

  if (!data.state || typeof data.state !== 'string' || !data.state.trim()) {
    errors.push('State / UT is required.');
  }

  const pop = toNullInt(data.population ?? data.totalPopulation);
  if (pop === null || pop <= 0) {
    errors.push('Validation Error (AD-C-005): Population must be a number greater than 0.');
  } else if (pop < 50000 || pop > 5000000) {
    warnings.push(`Population (${pop.toLocaleString()}) strays from normal ECI census bounds (50,000 to 5,000,000).`);
  }

  const voters = toNullInt(data.voterCount ?? data.electoralVoters);
  if (voters !== null && voters < 0) {
    errors.push('Validation Error: Electoral Voters cannot be negative.');
  } else if (pop !== null && voters !== null && voters > pop) {
    errors.push('Validation Error: Electoral Voters count cannot exceed Total Population.');
  }

  const lit = toNullFloat(data.literacyRate);
  if (lit !== null && (lit < 0 || lit > 100)) {
    errors.push('Validation Error (AD-C-005): Literacy Rate must be between 0% and 100%.');
  }

  const ratio = toNullInt(data.genderRatio);
  if (ratio !== null && (ratio < 800 || ratio > 1200)) {
    errors.push('Validation Error (AD-C-005): Gender Ratio must be between 800 and 1200 per 1000 males.');
  }

  const urban = toNullInt(data.urbanPct ?? data.urbanPercent ?? data.urbanRuralMix?.urbanPct);
  const rural = toNullInt(data.ruralPct ?? data.ruralPercent ?? data.urbanRuralMix?.ruralPct);
  if (urban !== null && (urban < 0 || urban > 100)) {
    errors.push('Validation Error: Urban percentage must be between 0% and 100%.');
  }
  if (rural !== null && (rural < 0 || rural > 100)) {
    errors.push('Validation Error: Rural percentage must be between 0% and 100%.');
  }
  if (urban !== null && rural !== null && urban + rural !== 100) {
    warnings.push(`Urban (${urban}%) and Rural (${rural}%) percentages sum to ${urban + rural}%, expected 100%.`);
  }

  const youth = toNullInt(data.youthPct ?? data.youthDensityPct);
  if (youth !== null && (youth < 0 || youth > 100)) {
    errors.push('Validation Error: Youth percentage must be between 0% and 100%.');
  }

  const agri = toNullInt(data.agriculturePct);
  if (agri !== null && (agri < 0 || agri > 100)) {
    errors.push('Validation Error: Agriculture percentage must be between 0% and 100%.');
  }

  const working = toNullInt(data.workingClassPct);
  if (working !== null && (working < 0 || working > 100)) {
    errors.push('Validation Error: Working Class percentage must be between 0% and 100%.');
  }

  const marginPct = toNullFloat(data.victoryMarginPct);
  if (marginPct !== null && (marginPct < 0 || marginPct > 100)) {
    errors.push('Validation Error: Victory Margin (%) must be between 0% and 100%.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Normalizes a raw CSV/XLSX row into a constituency payload preserving null for unrecorded values.
 */
export function normalizeConstituencyRecord(raw, index = 1) {
  const nameRaw = pickRaw(raw, ['name', 'Constituency', 'Constituency Name', 'CONSTITUENCY_NAME']);
  const stateRaw = pickRaw(raw, ['state', 'State', 'State / UT', 'STATE_UT']);
  const name = nameRaw !== undefined ? String(nameRaw).trim() : '';
  const state = stateRaw !== undefined ? String(stateRaw).trim() : '';

  const constituencyMPRaw = pickRaw(raw, ['constituencyMP', 'Constituency MP', 'Lok Sabha Segment', 'PARLIAMENTARY_PC_SEGMENT']);
  const constituencyMLARaw = pickRaw(raw, ['constituencyMLA', 'Constituency MLA', 'Assembly Segment', 'ASSEMBLY_AC_SEGMENT']);

  const population = toNullInt(pickRaw(raw, ['population', 'totalPopulation', 'Total Population', 'Population', 'TOTAL_POPULATION']));
  const electoralVoters = toNullInt(pickRaw(raw, ['electoralVoters', 'voterCount', 'Electoral Voters', 'Voters', 'ELECTORAL_VOTERS']));
  const totalBooths = toNullInt(pickRaw(raw, ['totalBooths', 'Total Booths', 'Booths', 'TOTAL_POLLING_BOOTHS']));

  const literacyRate = toNullFloat(pickRaw(raw, ['literacyRate', 'Literacy Rate', 'Literacy Rate (%)', 'LITERACY_RATE_PCT']));
  const genderRatio = toNullInt(pickRaw(raw, ['genderRatio', 'Gender Ratio', 'GENDER_RATIO_PER_1000_M']));

  const urbanPct = toNullInt(pickRaw(raw, ['urbanPct', 'urbanPercent', 'Urban Pct', 'Urban (%)', 'URBAN_POPULATION_PCT']));
  const ruralRaw = toNullInt(pickRaw(raw, ['ruralPct', 'ruralPercent', 'Rural Pct', 'Rural (%)', 'RURAL_POPULATION_PCT']));
  const ruralPct = ruralRaw !== null ? ruralRaw : (urbanPct !== null && urbanPct >= 0 && urbanPct <= 100 ? 100 - urbanPct : null);
  const youthPct = toNullInt(pickRaw(raw, ['youthPct', 'youthDensityPct', 'Youth Pct', 'Youth (%)', 'YOUTH_DEMOGRAPHIC_PCT']));
  const agriculturePct = toNullInt(pickRaw(raw, ['agriculturePct', 'Agriculture Pct', 'Agriculture (%)', 'AGRICULTURE_DEMOGRAPHIC_PCT']));
  const workingClassPct = toNullInt(pickRaw(raw, ['workingClassPct', 'Working Class Pct', 'Working Class (%)', 'WORKING_CLASS_PCT']));

  const pastWinnerNameRaw = pickRaw(raw, ['pastWinnerName', 'pastWinner', 'Past Winner', 'Past Winner Candidate', 'Winner Candidate', 'PAST_WINNER_CANDIDATE']);
  const pastWinnerPartyRaw = pickRaw(raw, ['pastWinnerParty', 'Winner Party', 'Party', 'WINNER_PARTY']);
  const victoryMarginVotes = toNullInt(pickRaw(raw, ['victoryMarginVotes', 'Victory Margin Votes', 'Victory Margin (Votes)', 'Margin', 'VICTORY_MARGIN_VOTES']));
  const victoryMarginPct = toNullFloat(pickRaw(raw, ['victoryMarginPct', 'Victory Margin Pct', 'Victory Margin (%)', 'VICTORY_MARGIN_PCT']));
  const electionTypeRaw = pickRaw(raw, ['electionType', 'type', 'Type', 'Election Type', 'ELECTORAL_LEVEL']);
  const dataSourceRaw = pickRaw(raw, ['dataSource', 'Data Source', 'DATA_SOURCE']);

  let topKeyLocalIssues = [];
  const issuesRaw = pickRaw(raw, ['topKeyLocalIssues', 'Top Key Local Issues', 'Local Issues', 'Key Issues', 'TOP_KEY_LOCAL_ISSUES']);
  if (Array.isArray(issuesRaw)) {
    topKeyLocalIssues = issuesRaw.map(s => String(s).trim()).filter(Boolean);
  } else if (typeof issuesRaw === 'string') {
    topKeyLocalIssues = issuesRaw.split(/,|;/).map(s => s.trim()).filter(Boolean);
  }

  const normalized = {
    rowNumber: index,
    name,
    state,
    electionType: electionTypeRaw ? String(electionTypeRaw).trim() : null,
    constituencyMP: constituencyMPRaw ? String(constituencyMPRaw).trim() : null,
    constituencyMLA: constituencyMLARaw ? String(constituencyMLARaw).trim() : null,
    population,
    totalPopulation: population,
    voterCount: electoralVoters,
    electoralVoters,
    totalBooths,
    literacyRate,
    genderRatio,
    urbanPct,
    ruralPct,
    urbanRuralMix: (urbanPct !== null || ruralPct !== null) ? { urbanPct, ruralPct } : null,
    youthPct,
    youthDensityPct: youthPct,
    agriculturePct,
    workingClassPct,
    pastWinnerName: pastWinnerNameRaw ? String(pastWinnerNameRaw).trim() : null,
    pastWinnerParty: pastWinnerPartyRaw ? String(pastWinnerPartyRaw).trim() : null,
    victoryMarginVotes,
    victoryMarginPct,
    topKeyLocalIssues,
    dataSource: dataSourceRaw ? String(dataSourceRaw).trim() : null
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
 * preserving null/missing fields honestly as 'Unavailable'.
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
    { key: 'dataSource', label: 'DATA_SOURCE' },
    { key: 'filterScope', label: 'EXPORT_FILTER_SCOPE' },
    { key: 'exportedAt', label: 'EXPORTED_TIMESTAMP' }
  ];

  const nowIso = new Date().toISOString();
  const filterScopeStr = filterMeta.scope || (filterMeta.state ? `State: ${filterMeta.state}` : 'Filtered View');

  const headerRow = columns.map(col => `"${col.label.replace(/"/g, '""')}"`).join(',');
  const lines = [headerRow];

  constituenciesList.forEach(item => {
    const levelType = item.electionType || item.type || 'Unavailable';
    const issues = Array.isArray(item.topKeyLocalIssues) && item.topKeyLocalIssues.length > 0
      ? item.topKeyLocalIssues.join('; ')
      : (typeof item.topKeyLocalIssues === 'string' && item.topKeyLocalIssues.trim() ? item.topKeyLocalIssues : 'Unavailable');

    const rowData = {
      id: item.id ?? '',
      name: item.name ?? '',
      state: item.state ?? '',
      levelType,
      constituencyMP: item.constituencyMP ?? 'Unavailable',
      constituencyMLA: item.constituencyMLA ?? 'Unavailable',
      population: item.population ?? item.totalPopulation ?? 'Unavailable',
      voterCount: item.voterCount ?? item.electoralVoters ?? 'Unavailable',
      totalBooths: item.totalBooths ?? 'Unavailable',
      pastWinnerName: item.pastWinnerName ?? 'Unavailable',
      pastWinnerParty: item.pastWinnerParty ?? 'Unavailable',
      victoryMarginVotes: item.victoryMarginVotes ?? 'Unavailable',
      victoryMarginPct: item.victoryMarginPct ?? 'Unavailable',
      literacyRate: item.literacyRate ?? 'Unavailable',
      genderRatio: item.genderRatio ?? 'Unavailable',
      urbanPct: item.urbanPct ?? item.urbanRuralMix?.urbanPct ?? 'Unavailable',
      ruralPct: item.ruralPct ?? item.urbanRuralMix?.ruralPct ?? 'Unavailable',
      youthPct: item.youthPct ?? item.youthDensityPct ?? 'Unavailable',
      agriculturePct: item.agriculturePct ?? 'Unavailable',
      workingClassPct: item.workingClassPct ?? 'Unavailable',
      topKeyLocalIssues: issues,
      dataSource: item.dataSource || 'PostgreSQL Constituency Registry',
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
 * Converts currently filtered constituency JSON records to CSV and triggers instant browser download.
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
  if (!Array.isArray(constituenciesList) || constituenciesList.length === 0) {
    throw new Error('No constituency records available in the current filtered view to export.');
  }
  const exportData = constituenciesList.map(c => ({
    'ID': c.id,
    'Constituency Name': c.name,
    'State / UT': c.state,
    'Election Type': c.electionType || c.type || 'Unavailable',
    'Constituency MP': c.constituencyMP ?? 'Unavailable',
    'Constituency MLA': c.constituencyMLA ?? 'Unavailable',
    'Total Population': c.population ?? c.totalPopulation ?? 'Unavailable',
    'Electoral Voters': c.electoralVoters ?? c.voterCount ?? 'Unavailable',
    'Total Booths': c.totalBooths ?? 'Unavailable',
    'Literacy Rate (%)': c.literacyRate ?? 'Unavailable',
    'Gender Ratio': c.genderRatio ?? 'Unavailable',
    'Urban (%)': c.urbanPct ?? c.urbanRuralMix?.urbanPct ?? 'Unavailable',
    'Rural (%)': c.ruralPct ?? c.urbanRuralMix?.ruralPct ?? 'Unavailable',
    'Youth (%)': c.youthPct ?? c.youthDensityPct ?? 'Unavailable',
    'Agriculture (%)': c.agriculturePct ?? 'Unavailable',
    'Working Class (%)': c.workingClassPct ?? 'Unavailable',
    'Past Winner Candidate': c.pastWinnerName ?? 'Unavailable',
    'Winner Party': c.pastWinnerParty ?? 'Unavailable',
    'Victory Margin (Votes)': c.victoryMarginVotes ?? 'Unavailable',
    'Victory Margin (%)': c.victoryMarginPct ?? 'Unavailable',
    'Top Key Local Issues': Array.isArray(c.topKeyLocalIssues) && c.topKeyLocalIssues.length > 0 ? c.topKeyLocalIssues.join('; ') : 'Unavailable',
    'Data Source': c.dataSource || 'PostgreSQL Constituency Registry'
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Constituencies');
  XLSX.writeFile(workbook, filename);
}

/**
 * Downloads a clean blank schema template (CSV or XLSX) with zero fabricated sample data.
 */
export function downloadConstituencyTemplate(format = 'csv') {
  const headers = [
    'Constituency Name',
    'State / UT',
    'Type',
    'Constituency MP',
    'Constituency MLA',
    'Total Population',
    'Electoral Voters',
    'Total Booths',
    'Literacy Rate (%)',
    'Gender Ratio',
    'Urban (%)',
    'Rural (%)',
    'Youth (%)',
    'Agriculture (%)',
    'Working Class (%)',
    'Past Winner Candidate',
    'Winner Party',
    'Victory Margin (Votes)',
    'Victory Margin (%)',
    'Top Key Local Issues',
    'Data Source'
  ];

  if (format === 'xlsx') {
    const blankRow = {};
    headers.forEach(h => { blankRow[h] = ''; });
    const worksheet = XLSX.utils.json_to_sheet([blankRow], { header: headers });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Constituency_Template');
    XLSX.writeFile(workbook, 'Constituency_Intelligence_Template.xlsx');
  } else {
    const csvHeader = headers.map(h => `"${h}"`).join(',') + '\r\n';
    const blob = new Blob(['\uFEFF' + csvHeader], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Constituency_Intelligence_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

/**
 * Downloads rejected/failed rows from a bulk import batch as CSV for operator remediation.
 */
export function downloadFailedRowsCsv(failedRows = [], filename = 'Constituency_Import_Failed_Rows.csv') {
  if (!Array.isArray(failedRows) || failedRows.length === 0) return;
  const headers = ['ROW_NUMBER', 'FAILURE_REASON', 'CONSTITUENCY_NAME', 'STATE_UT', 'POPULATION', 'ELECTORAL_VOTERS', 'RAW_JSON'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];
  failedRows.forEach(fr => {
    const raw = fr.raw || {};
    lines.push([
      fr.rowNumber ?? '',
      fr.reason ?? '',
      raw.name ?? '',
      raw.state ?? '',
      raw.population ?? raw.totalPopulation ?? '',
      raw.voterCount ?? raw.electoralVoters ?? '',
      JSON.stringify(raw)
    ].map(esc).join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


