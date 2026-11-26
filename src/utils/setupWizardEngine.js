/**
 * Deterministic 10-Gate Campaign Setup Wizard Evaluation Engine
 * Shared by backend (/api/campaign-admin/data) and unit/regression tests.
 *
 * Canonical Gate Statuses:
 *  - COMPLETE       (legacy UI status: 'completed')
 *  - PARTIAL        (legacy UI status: 'in_progress')
 *  - INCOMPLETE     (legacy UI status: 'pending')
 *  - BLOCKED        (legacy UI status: 'blocked')
 *  - NOT_APPLICABLE (legacy UI status: 'not_applicable')
 */

export const GATE_STATUS = {
  COMPLETE: 'COMPLETE',
  PARTIAL: 'PARTIAL',
  INCOMPLETE: 'INCOMPLETE',
  BLOCKED: 'BLOCKED',
  NOT_APPLICABLE: 'NOT_APPLICABLE'
};

export const GATE_TO_LEGACY_STATUS = {
  [GATE_STATUS.COMPLETE]: 'completed',
  [GATE_STATUS.PARTIAL]: 'in_progress',
  [GATE_STATUS.INCOMPLETE]: 'pending',
  [GATE_STATUS.BLOCKED]: 'blocked',
  [GATE_STATUS.NOT_APPLICABLE]: 'not_applicable'
};

export function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '');
}

export function isPlaceholderPhone(phone) {
  const digits = normalizePhoneDigits(phone);
  if (!digits || digits.length < 10 || digits.length > 15) return true;
  const local10 = digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (
    digits === '919876500000' ||
    digits === '9876500000' ||
    local10 === '9876500000' ||
    local10 === '0000000000' ||
    local10 === '1234567890' ||
    local10 === '9999999999' ||
    /^(\d)\1{7,}$/.test(local10)
  ) {
    return true;
  }
  return false;
}

export function isTestVolunteerRecord({ name, email, phone } = {}) {
  const n = String(name || '').trim().toLowerCase();
  const e = String(email || '').trim().toLowerCase();
  const digits = normalizePhoneDigits(phone);
  const local10 = digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits;

  if (/\btest\s*reject\b|\btest\s*user\b|\bdummy\b|\bfake\b/.test(n)) return true;
  if (e && (e.endsWith('@example.com') || e.endsWith('@test.com') || e.includes('testreject'))) return true;
  if (/^90000000\d\d$/.test(local10)) return true;
  return false;
}

export function isPlaceholderEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  return !clean || clean.endsWith('@campaign.in') || clean.endsWith('@example.com') || !clean.includes('@');
}

export function getEciStatutoryLimit(electionType) {
  const raw = String(electionType || '').toLowerCase();
  if (raw.includes('lok') || raw.includes('parliament')) return 9500000;
  if (raw.includes('municipal') || raw.includes('panchayat') || raw.includes('local')) return 1500000;
  return 4000000; // Default Vidhan Sabha / Assembly limit in major states
}

export function isCommunicationConfigReady(cfg) {
  if (!cfg) return { ready: false, partial: false, smsReady: false, whatsappBusinessReady: false, missing: ['No configuration saved'] };
  const isActive = Boolean(cfg.isActive ?? cfg.is_active);
  const provider = String(cfg.providerName || cfg.smsProvider || cfg.provider_name || '').trim();
  const senderId = String(cfg.senderId || cfg.sender_id || '').trim();
  const dltEntityId = String(cfg.dltEntityId || cfg.dlt_entity_id || '').trim();
  const hasAuthKey = Boolean(cfg.hasAuthKey ?? cfg.has_auth_key ?? (cfg.authKey && String(cfg.authKey).trim() && !String(cfg.authKey).startsWith('****')));
  const whatsappMode = String(cfg.whatsappMode || cfg.whatsapp_mode || 'disabled').trim();

  const hasValidSender = /^[A-Za-z0-9_-]{3,16}$/.test(senderId);
  const smsReady = Boolean(isActive && provider && hasValidSender && (hasAuthKey || dltEntityId.length >= 4));
  const whatsappBusinessReady = Boolean(isActive && whatsappMode.toLowerCase().includes('business') && (hasAuthKey || hasValidSender));
  const ready = smsReady || whatsappBusinessReady;

  const missing = [];
  if (!provider) missing.push('SMS provider');
  if (!hasValidSender) missing.push('DLT Sender ID (3–16 chars)');
  if (!dltEntityId) missing.push('DLT Entity ID');
  if (!hasAuthKey) missing.push('Gateway API / Auth Key');
  if (!isActive) missing.push('Active gateway status');

  const partial = !ready && Boolean(provider || senderId || dltEntityId || hasAuthKey || (whatsappMode && whatsappMode.toLowerCase() !== 'disabled'));
  return { ready, partial, smsReady, whatsappBusinessReady, missing };
}

function buildGate({
  id,
  key,
  name,
  gateStatus,
  completionPct,
  description,
  reason,
  missingItems = [],
  warnings = [],
  evidence = {},
  actionTab = null
}) {
  return {
    id,
    key,
    name,
    gateStatus,
    status: GATE_TO_LEGACY_STATUS[gateStatus] || 'pending',
    completionPct: gateStatus === GATE_STATUS.NOT_APPLICABLE ? null : Math.max(0, Math.min(100, Math.round(completionPct))),
    description,
    reason,
    missingItems,
    warnings,
    evidence,
    actionTab
  };
}

/**
 * Evaluate all 10 Setup Wizard Gates deterministically from authoritative PostgreSQL aggregates.
 */
export function evaluateCampaignSetupGates({
  campaign = null,
  candidate = null,
  candidateUser = null,
  electoralContext = null,
  constituencyMetrics = {},
  teamSummary = {},
  managersList = [],
  boothMetrics = {},
  volunteerMetrics = {},
  objectives = [],
  milestonesCount = 0,
  budgetMetrics = {},
  programMetrics = {},
  communicationConfig = null,
  dispatchesCount = 0,
  now = new Date()
} = {}) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const todayIso = nowDate.toISOString().slice(0, 10);

  // --------------------------------------------------------------------------
  // GATE 1: CAMPAIGN
  // --------------------------------------------------------------------------
  const campTitle = String(campaign?.title || campaign?.campaign_name || campaign?.campaignName || '').trim();
  const campStatusRaw = String(campaign?.campaign_status || campaign?.status || '').trim().toLowerCase();
  const electionTypeRaw = String(campaign?.election_type || campaign?.electionType || candidate?.election_type || '').trim();
  const electionYearNum = Number(campaign?.election_year ?? campaign?.electionYear);
  const hasValidYear = Number.isInteger(electionYearNum) && electionYearNum >= 1950 && electionYearNum <= 2100;
  const targetVotesNum = Number(campaign?.target_voters ?? campaign?.targetVotes ?? 0);
  const hasTargetVotes = Number.isFinite(targetVotesNum) && targetVotesNum > 0;
  const sloganStr = String(campaign?.slogan || '').trim();

  let g1Status = GATE_STATUS.INCOMPLETE;
  let g1Pct = 0;
  const g1Missing = [];
  const g1Warnings = [];

  if (!campaign) {
    g1Missing.push('Campaign record in PostgreSQL');
  } else if (['suspended', 'cancelled', 'deleted', 'archived'].includes(campStatusRaw)) {
    g1Status = GATE_STATUS.BLOCKED;
    g1Pct = 0;
    g1Missing.push(`Campaign status is "${campStatusRaw}"`);
  } else {
    if (!campTitle) g1Missing.push('Campaign title');
    if (!electionTypeRaw) g1Missing.push('Election type');
    if (!hasValidYear) g1Missing.push('Valid election year');
    if (!hasTargetVotes) g1Missing.push('Target winning votes (> 0)');
    if (!sloganStr) g1Warnings.push('Campaign slogan is not set');

    const titleYearMatch = campTitle.match(/\b(20\d{2})\b/);
    if (titleYearMatch && hasValidYear && Number(titleYearMatch[1]) !== electionYearNum) {
      g1Warnings.push(`Campaign title mentions ${titleYearMatch[1]} while election_year is ${electionYearNum}`);
    }

    const checks = [Boolean(campTitle), Boolean(electionTypeRaw), hasValidYear, hasTargetVotes];
    const met = checks.filter(Boolean).length;
    g1Pct = Math.round((met / checks.length) * 100);
    g1Status = met === checks.length ? GATE_STATUS.COMPLETE : (met > 0 ? GATE_STATUS.PARTIAL : GATE_STATUS.INCOMPLETE);
  }

  const gate1 = buildGate({
    id: 1,
    key: 'campaign',
    name: 'Campaign',
    gateStatus: g1Status,
    completionPct: g1Pct,
    description: campTitle ? `${campTitle} (${hasValidYear ? electionYearNum : 'Year pending'})` : 'Campaign identity & win target pending',
    reason: g1Status === GATE_STATUS.COMPLETE
      ? `Active ${electionTypeRaw || 'election'} campaign with ${targetVotesNum.toLocaleString('en-IN')} target votes.`
      : (g1Missing.length ? `Missing: ${g1Missing.join(', ')}` : 'Campaign setup incomplete.'),
    missingItems: g1Missing,
    warnings: g1Warnings,
    evidence: {
      campaignId: campaign?.id ?? null,
      campaignCode: campaign?.campaign_code ?? null,
      status: campStatusRaw || 'unknown',
      electionType: electionTypeRaw || null,
      electionYear: hasValidYear ? electionYearNum : null,
      targetVotes: targetVotesNum
    },
    actionTab: 'setup'
  });

  // --------------------------------------------------------------------------
  // GATE 2: CANDIDATE
  // --------------------------------------------------------------------------
  const candName = String(candidate?.candidate_name || candidate?.name || '').trim();
  const candParty = String(candidate?.party_name || candidate?.party || '').trim();
  const isIndependent = Boolean(candidate?.is_independent);
  const symbolName = String(candidate?.symbol_name || candidate?.symbol || '').trim();
  const approvalStatus = String(candidate?.approval_status || candidate?.nominationStatus || '').trim().toLowerCase();
  const profileStatus = String(candidate?.profile_status || '').trim().toLowerCase();
  const candPhone = String(candidateUser?.phone || candidate?.phone || '').trim();
  const candEmail = String(candidateUser?.email || candidate?.email || '').trim();
  const hasVerifiedPhone = Boolean(candPhone && !isPlaceholderPhone(candPhone));
  const hasVerifiedEmail = Boolean(candEmail && !isPlaceholderEmail(candEmail));
  const hasUserLink = Boolean(candidate?.user_id || candidateUser?.id || candidateUser?.user_code);

  let g2Status = GATE_STATUS.INCOMPLETE;
  let g2Pct = 0;
  const g2Missing = [];
  const g2Warnings = [];

  if (!candidate || !candName) {
    g2Missing.push('Candidate master record');
  } else if (['suspended', 'deleted'].includes(profileStatus) || approvalStatus === 'rejected') {
    g2Status = GATE_STATUS.BLOCKED;
    g2Pct = 0;
    g2Missing.push(`Candidate status is blocked (${approvalStatus || profileStatus})`);
  } else {
    if (!hasUserLink) g2Missing.push('Verified user account linkage');
    if (!hasVerifiedPhone) g2Missing.push('Verified candidate phone number');
    if (!hasVerifiedEmail) g2Missing.push('Verified candidate email');
    if (!candParty && !isIndependent) g2Missing.push('Party affiliation or Independent flag');
    if (!symbolName) g2Warnings.push('Election symbol not assigned');
    if (approvalStatus && approvalStatus !== 'approved') g2Missing.push(`Approval status is "${approvalStatus}" (requires approved)`);
    if (!approvalStatus) g2Missing.push('Nomination / approval status');

    const checks = [
      Boolean(candName),
      hasUserLink,
      hasVerifiedPhone || hasVerifiedEmail,
      Boolean(candParty || isIndependent),
      approvalStatus === 'approved'
    ];
    const met = checks.filter(Boolean).length;
    g2Pct = Math.round((met / checks.length) * 100);
    if (met === checks.length && hasVerifiedPhone && hasVerifiedEmail) {
      g2Status = GATE_STATUS.COMPLETE;
    } else if (met > 0) {
      g2Status = GATE_STATUS.PARTIAL;
    }
  }

  const gate2 = buildGate({
    id: 2,
    key: 'candidate',
    name: 'Candidate',
    gateStatus: g2Status,
    completionPct: g2Pct,
    description: candName ? `${candName}${candParty ? ` • ${candParty}` : ''}${symbolName ? ` (${symbolName})` : ''}` : 'Candidate verification pending',
    reason: g2Status === GATE_STATUS.COMPLETE
      ? `Verified candidate profile (${candParty || 'Independent'}${symbolName ? `, Symbol: ${symbolName}` : ''}) with approved status and user contact.`
      : `Needs attention: ${g2Missing.join(', ')}`,
    missingItems: g2Missing,
    warnings: g2Warnings,
    evidence: {
      candidateId: candidate?.id ?? null,
      userId: candidate?.user_id || candidateUser?.user_code || null,
      hasVerifiedPhone,
      hasVerifiedEmail,
      party: candParty || (isIndependent ? 'Independent' : null),
      symbol: symbolName || null,
      approvalStatus: approvalStatus || null
    },
    actionTab: 'setup'
  });

  // --------------------------------------------------------------------------
  // GATE 3: CONSTITUENCY
  // --------------------------------------------------------------------------
  const acId = electoralContext?.acId ? Number(electoralContext.acId) : null;
  const acName = String(electoralContext?.acName || candidate?.constituency_name || '').trim();
  const hasFullHierarchy = Boolean(acId && electoralContext?.pcId && electoralContext?.districtId && electoralContext?.stateId);
  const totalWards = Number(constituencyMetrics?.totalWards ?? 0);
  const totalBooths = Number(boothMetrics?.totalBooths ?? constituencyMetrics?.totalBooths ?? 0);
  const boothElectorsTotal = Number(constituencyMetrics?.boothElectorsTotal ?? 0);
  const ingestedVotersCount = Number(constituencyMetrics?.ingestedVotersCount ?? 0);

  let g3Status = GATE_STATUS.INCOMPLETE;
  let g3Pct = 0;
  const g3Missing = [];
  const g3Warnings = [];

  if (!acName && !acId) {
    g3Missing.push('Assigned Assembly Constituency');
  } else {
    if (!acId) g3Missing.push('Authoritative electoral_acs ID');
    if (!hasFullHierarchy) g3Missing.push('Complete State → District → PC → AC hierarchy');
    if (totalWards <= 0) g3Missing.push('Mapped wards in electoral_wards');
    if (totalBooths <= 0) g3Missing.push('Mapped polling booths in electoral_booths');
    if (boothElectorsTotal <= 0) g3Warnings.push('Booth elector roll total is 0');
    if (ingestedVotersCount === 0) {
      g3Warnings.push('No individual voter records ingested into voters table for this AC');
    } else if (boothElectorsTotal > 0 && ingestedVotersCount < boothElectorsTotal * 0.1) {
      g3Warnings.push(`Voter list sample (${ingestedVotersCount} ingested rows vs ${boothElectorsTotal.toLocaleString('en-IN')} booth roll electors)`);
    }

    const checks = [Boolean(acId), hasFullHierarchy, totalWards > 0, totalBooths > 0];
    const met = checks.filter(Boolean).length;
    g3Pct = Math.round((met / checks.length) * 100);
    g3Status = met === checks.length ? GATE_STATUS.COMPLETE : (met > 0 ? GATE_STATUS.PARTIAL : GATE_STATUS.INCOMPLETE);
  }

  const gate3 = buildGate({
    id: 3,
    key: 'constituency',
    name: 'Constituency',
    gateStatus: g3Status,
    completionPct: g3Pct,
    description: acName
      ? `${acName}${electoralContext?.acNumber ? ` (AC-${electoralContext.acNumber})` : ''} • ${totalWards} Wards, ${totalBooths} Booths`
      : 'Constituency linkage pending',
    reason: g3Status === GATE_STATUS.COMPLETE
      ? `Linked to ${electoralContext.stateName} → ${electoralContext.districtName} → ${electoralContext.pcName} → ${acName} with ${totalWards} wards, ${totalBooths} booths, and ${boothElectorsTotal.toLocaleString('en-IN')} roll electors.`
      : `Missing: ${g3Missing.join(', ')}`,
    missingItems: g3Missing,
    warnings: g3Warnings,
    evidence: {
      acId,
      acCode: electoralContext?.acCode || null,
      pcId: electoralContext?.pcId || null,
      districtId: electoralContext?.districtId || null,
      stateId: electoralContext?.stateId || null,
      totalWards,
      totalBooths,
      boothElectorsTotal,
      ingestedVotersCount
    },
    actionTab: 'booths'
  });

  // --------------------------------------------------------------------------
  // GATE 4: CAMPAIGN TEAM
  // --------------------------------------------------------------------------
  const totalManagers = Number(teamSummary?.totalLinkedManagers ?? managersList.length);
  const activeManagersCount = Number(teamSummary?.activeManagersCount ?? 0);
  const activeAssignmentsCount = Number(teamSummary?.activeAssignmentsCount ?? 0);
  const validConstituencyScopeCount = Number(teamSummary?.validConstituencyScopeCount ?? 0);
  const crossAcMismatchCount = Number(teamSummary?.crossAcMismatchCount ?? 0);
  const nullConstituencyIdCount = Number(teamSummary?.nullConstituencyIdCount ?? 0);
  const missingAssignmentRowCount = Number(teamSummary?.missingAssignmentRowCount ?? 0);
  const pendingOrInactiveCount = Number(teamSummary?.pendingOrInactiveCount ?? 0);

  let g4Status = GATE_STATUS.INCOMPLETE;
  let g4Pct = 0;
  const g4Missing = [];
  const g4Warnings = [];

  if (activeManagersCount <= 0) {
    g4Missing.push(pendingOrInactiveCount > 0
      ? `No active managers (${pendingOrInactiveCount} pending/inactive)`
      : 'At least 1 active campaign manager assignment');
  } else {
    if (activeAssignmentsCount <= 0) g4Missing.push('Active assignment in campaign_manager_assignments');
    if (validConstituencyScopeCount < activeManagersCount) g4Missing.push('Verified constituency scope for all active managers');
    if (crossAcMismatchCount > 0) g4Warnings.push(`${crossAcMismatchCount} manager record(s) carry cross-AC geo metadata (outside ${acName || 'AC'})`);
    if (nullConstituencyIdCount > 0) g4Warnings.push(`${nullConstituencyIdCount} manager assignment(s) have NULL constituency_id`);
    if (missingAssignmentRowCount > 0) g4Warnings.push(`${missingAssignmentRowCount} team manager(s) lack a campaign_manager_assignments row`);
    if (pendingOrInactiveCount > 0) g4Warnings.push(`${pendingOrInactiveCount} manager(s) are pending or inactive`);

    const hasCleanScope =
      activeAssignmentsCount >= 1 &&
      validConstituencyScopeCount === activeManagersCount &&
      crossAcMismatchCount === 0 &&
      missingAssignmentRowCount === 0 &&
      nullConstituencyIdCount === 0;

    if (hasCleanScope) {
      g4Status = GATE_STATUS.COMPLETE;
      g4Pct = 100;
    } else {
      const checks = [
        activeManagersCount > 0,
        activeAssignmentsCount > 0,
        validConstituencyScopeCount > 0,
        crossAcMismatchCount === 0,
        nullConstituencyIdCount === 0
      ];
      g4Pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
      g4Status = GATE_STATUS.PARTIAL;
    }
  }

  const gate4 = buildGate({
    id: 4,
    key: 'team',
    name: 'Campaign Team',
    gateStatus: g4Status,
    completionPct: g4Pct,
    description: `${activeManagersCount} Active Managers (${activeAssignmentsCount} Assignments${g4Warnings.length ? ` • ${g4Warnings.length} Scope Notes` : ''})`,
    reason: g4Status === GATE_STATUS.COMPLETE
      ? `${activeManagersCount} active campaign manager(s) verified with clean constituency scope.`
      : g4Status === GATE_STATUS.PARTIAL
        ? `${activeManagersCount} active managers linked, with scope/metadata issues: ${[...g4Missing, ...g4Warnings].join('; ')}`
        : g4Missing.join('; '),
    missingItems: g4Missing,
    warnings: g4Warnings,
    evidence: {
      totalManagers,
      activeManagersCount,
      activeAssignmentsCount,
      validConstituencyScopeCount,
      crossAcMismatchCount,
      nullConstituencyIdCount,
      pendingOrInactiveCount
    },
    actionTab: 'team'
  });

  // --------------------------------------------------------------------------
  // GATE 5: BOOTHS
  // --------------------------------------------------------------------------
  const mappedBoothsCount = Number(boothMetrics?.mappedBoothsCount ?? totalBooths);
  const coveredBooths = Number(boothMetrics?.coveredBooths ?? 0);
  const activeBooths = Number(boothMetrics?.activeBooths ?? 0);
  const weakBooths = Number(boothMetrics?.weakBooths ?? 0);
  const uncoveredBooths = Number(boothMetrics?.inactiveBooths ?? Math.max(0, totalBooths - coveredBooths));
  const bloMappedCount = Number(boothMetrics?.bloMappedCount ?? 0);
  const wardMappedCount = Number(boothMetrics?.wardMappedCount ?? 0);

  let g5Status = GATE_STATUS.INCOMPLETE;
  let g5Pct = 0;
  const g5Missing = [];
  const g5Warnings = [];

  if (totalBooths <= 0) {
    g5Missing.push('Polling booths in electoral_booths for this AC');
  } else {
    if (wardMappedCount < totalBooths) g5Missing.push(`${totalBooths - wardMappedCount} booth(s) missing ward mapping`);
    if (uncoveredBooths > 0) g5Missing.push(`${uncoveredBooths} of ${totalBooths} booth(s) lack verified ground coverage`);
    if (weakBooths > 0) g5Warnings.push(`${weakBooths} booth(s) have single-person coverage only`);
    if (bloMappedCount < totalBooths) g5Warnings.push(`${totalBooths - bloMappedCount} booth(s) missing BLO details`);

    if (coveredBooths >= totalBooths && wardMappedCount >= totalBooths) {
      g5Status = GATE_STATUS.COMPLETE;
      g5Pct = 100;
    } else {
      g5Status = GATE_STATUS.PARTIAL;
      const structureScore = wardMappedCount / totalBooths; // 0..1 (30% weight)
      const coverageScore = coveredBooths / totalBooths;   // 0..1 (70% weight)
      g5Pct = Math.max(15, Math.min(95, Math.round(structureScore * 30 + coverageScore * 70)));
    }
  }

  const gate5 = buildGate({
    id: 5,
    key: 'booths',
    name: 'Booths',
    gateStatus: g5Status,
    completionPct: g5Pct,
    description: totalBooths > 0
      ? `${coveredBooths}/${totalBooths} Covered (${activeBooths} Strong, ${weakBooths} Weak, ${uncoveredBooths} Uncovered)`
      : 'No polling booths mapped',
    reason: g5Status === GATE_STATUS.COMPLETE
      ? `All ${totalBooths} polling booths mapped to wards with verified field coverage.`
      : g5Status === GATE_STATUS.PARTIAL
        ? `${totalBooths} canonical booths mapped (${wardMappedCount} with wards), but only ${coveredBooths}/${totalBooths} have verified non-test Bathinda assignments.`
        : g5Missing.join('; '),
    missingItems: g5Missing,
    warnings: g5Warnings,
    evidence: {
      totalBooths,
      mappedBoothsCount,
      wardMappedCount,
      bloMappedCount,
      coveredBooths,
      activeBooths,
      weakBooths,
      uncoveredBooths
    },
    actionTab: 'booths'
  });

  // --------------------------------------------------------------------------
  // GATE 6: VOLUNTEERS
  // --------------------------------------------------------------------------
  const totalVolunteerRows = Number(volunteerMetrics?.totalRows ?? volunteerMetrics?.volunteersCount ?? 0);
  const verifiedVolunteersCount = Number(volunteerMetrics?.verifiedCount ?? 0);
  const placeholderPhoneCount = Number(volunteerMetrics?.placeholderPhoneCount ?? 0);
  const testRecordsCount = Number(volunteerMetrics?.testRecordsCount ?? 0);
  const foreignScopeCount = Number(volunteerMetrics?.foreignScopeCount ?? 0);
  const pendingVolunteerCount = Number(volunteerMetrics?.pendingOrInactiveCount ?? 0);

  let g6Status = GATE_STATUS.INCOMPLETE;
  let g6Pct = 0;
  const g6Missing = [];
  const g6Warnings = [];

  if (placeholderPhoneCount > 0) g6Warnings.push(`${placeholderPhoneCount} row(s) use placeholder phone (+91 98765 00000)`);
  if (testRecordsCount > 0) g6Warnings.push(`${testRecordsCount} test record(s) (e.g. Test Reject) excluded from verified count`);
  if (foreignScopeCount > 0) g6Warnings.push(`${foreignScopeCount} row(s) reference foreign-AC wards/booths`);
  if (pendingVolunteerCount > 0) g6Warnings.push(`${pendingVolunteerCount} volunteer(s) are pending or inactive`);

  if (verifiedVolunteersCount <= 0) {
    g6Status = GATE_STATUS.INCOMPLETE;
    g6Pct = 0;
    g6Missing.push(totalVolunteerRows > 0
      ? `0 verified volunteers (${totalVolunteerRows} raw rows failed phone/test/scope checks)`
      : 'At least 1 verified active volunteer with valid phone and AC scope');
  } else if (placeholderPhoneCount === 0 && testRecordsCount === 0 && foreignScopeCount === 0) {
    g6Status = GATE_STATUS.COMPLETE;
    g6Pct = 100;
  } else {
    g6Status = GATE_STATUS.PARTIAL;
    g6Pct = Math.max(25, Math.min(80, Math.round(25 + (verifiedVolunteersCount / Math.max(1, totalVolunteerRows)) * 75)));
    g6Missing.push('Clean up placeholder phones, test rows, and out-of-scope volunteer assignments');
  }

  const gate6 = buildGate({
    id: 6,
    key: 'volunteers',
    name: 'Volunteers',
    gateStatus: g6Status,
    completionPct: g6Pct,
    description: `${verifiedVolunteersCount} Verified Active (${totalVolunteerRows} Total Rows${g6Warnings.length ? ` • ${placeholderPhoneCount + testRecordsCount} Flagged` : ''})`,
    reason: g6Status === GATE_STATUS.COMPLETE
      ? `${verifiedVolunteersCount} active volunteer(s) verified with valid contact and constituency scope.`
      : g6Status === GATE_STATUS.PARTIAL
        ? `${verifiedVolunteersCount} verified active volunteer(s); ${g6Warnings.join('; ')}.`
        : g6Missing.join('; '),
    missingItems: g6Missing,
    warnings: g6Warnings,
    evidence: {
      totalVolunteerRows,
      verifiedVolunteersCount,
      placeholderPhoneCount,
      testRecordsCount,
      foreignScopeCount,
      pendingVolunteerCount
    },
    actionTab: 'team'
  });

  // --------------------------------------------------------------------------
  // GATE 7: OBJECTIVES
  // --------------------------------------------------------------------------
  const objList = Array.isArray(objectives) ? objectives : [];
  const totalObjectives = objList.length;
  let g7Status = GATE_STATUS.INCOMPLETE;
  let g7Pct = 0;
  const g7Missing = [];
  const g7Warnings = [];

  if (totalObjectives === 0) {
    g7Missing.push('At least 1 measurable campaign objective with target, deadline & owner');
  } else {
    const validTargetCount = objList.filter(o => String(o.target || o.measurableTarget || '').trim().length > 0).length;
    const withDeadlineCount = objList.filter(o => String(o.deadline || o.targetDate || '').trim().length > 0).length;
    const withOwnerCount = objList.filter(o => String(o.owner || o.responsibleName || '').trim().length > 0).length;
    const activeOrCompletedCount = objList.filter(o => {
      const st = String(o.status || '').toLowerCase();
      return st.includes('progress') || st.includes('active') || st.includes('complet') || st.includes('achieved');
    }).length;
    const overdueUncompletedCount = objList.filter(o => {
      const st = String(o.status || '').toLowerCase();
      const d = String(o.deadline || o.targetDate || '').slice(0, 10);
      return d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < todayIso && !st.includes('complet') && !st.includes('achieved');
    }).length;

    if (validTargetCount < totalObjectives) g7Missing.push('Measurable target on all objectives');
    if (withDeadlineCount < totalObjectives) g7Missing.push('Target deadline on all objectives');
    if (withOwnerCount < totalObjectives) g7Missing.push('Responsible owner on all objectives');
    if (activeOrCompletedCount === 0) g7Missing.push('At least 1 objective actively started or completed (currently Not Started)');
    if (overdueUncompletedCount > 0) g7Warnings.push(`${overdueUncompletedCount} objective(s) are past target deadline`);
    if (milestonesCount === 0) g7Warnings.push('No strategic milestones linked');

    const checks = [
      validTargetCount === totalObjectives,
      withDeadlineCount === totalObjectives,
      withOwnerCount === totalObjectives,
      activeOrCompletedCount > 0 && overdueUncompletedCount < totalObjectives
    ];
    const met = checks.filter(Boolean).length;
    g7Pct = Math.max(25, Math.round((met / checks.length) * 100));
    g7Status = met === checks.length ? GATE_STATUS.COMPLETE : GATE_STATUS.PARTIAL;
  }

  const gate7 = buildGate({
    id: 7,
    key: 'objectives',
    name: 'Objectives',
    gateStatus: g7Status,
    completionPct: g7Pct,
    description: totalObjectives > 0
      ? `${totalObjectives} Objective(s) Configured${g7Warnings.length ? ` • ${g7Warnings[0]}` : ''}`
      : 'No measurable campaign objectives configured',
    reason: g7Status === GATE_STATUS.COMPLETE
      ? `${totalObjectives} objective(s) defined with measurable targets, deadlines, owners, and active progress.`
      : g7Status === GATE_STATUS.PARTIAL
        ? `${totalObjectives} objective(s) found, but requires attention: ${[...g7Missing, ...g7Warnings].join('; ')}.`
        : g7Missing.join('; '),
    missingItems: g7Missing,
    warnings: g7Warnings,
    evidence: {
      totalObjectives,
      milestonesCount
    },
    actionTab: 'plan'
  });

  // --------------------------------------------------------------------------
  // GATE 8: BUDGET
  // --------------------------------------------------------------------------
  const budgetTotal = Number(budgetMetrics?.budgetTotal ?? 0);
  const budgetStatusRaw = String(budgetMetrics?.budgetStatus || '').trim();
  const hasMasterBudgetRow = Boolean(budgetMetrics?.hasMasterBudgetRow);
  const allocationsCount = Number(budgetMetrics?.allocationsCount ?? 0);
  const totalAllocated = Number(budgetMetrics?.totalAllocated ?? 0);
  const approvedSpent = Number(budgetMetrics?.approvedSpent ?? budgetMetrics?.budgetSpent ?? 0);
  const pendingSpent = Number(budgetMetrics?.pendingSpent ?? 0);
  const eciLimit = Number(budgetMetrics?.eciStatutoryLimit ?? getEciStatutoryLimit(electionTypeRaw));

  let g8Status = GATE_STATUS.INCOMPLETE;
  let g8Pct = 0;
  const g8Missing = [];
  const g8Warnings = [];

  if (budgetTotal <= 0) {
    g8Missing.push('Active campaign budget in campaign_budgets (> ₹0)');
  } else if (budgetTotal > eciLimit) {
    g8Status = GATE_STATUS.BLOCKED;
    g8Pct = 0;
    g8Missing.push(`Budget ₹${budgetTotal.toLocaleString('en-IN')} exceeds ECI statutory limit ₹${eciLimit.toLocaleString('en-IN')}`);
  } else if (totalAllocated > budgetTotal) {
    g8Status = GATE_STATUS.BLOCKED;
    g8Pct = 0;
    g8Missing.push(`Category allocations (₹${totalAllocated.toLocaleString('en-IN')}) exceed total budget (₹${budgetTotal.toLocaleString('en-IN')})`);
  } else {
    if (!hasMasterBudgetRow) g8Missing.push('Master budget record in campaign_budgets');
    if (hasMasterBudgetRow && !['Active', 'Revised'].includes(budgetStatusRaw)) {
      g8Missing.push(`Budget status is "${budgetStatusRaw || 'Draft'}" (requires Active)`);
    }
    if (allocationsCount <= 0) g8Missing.push('At least 1 category allocation in campaign_budget_allocations');
    if (pendingSpent > 0) g8Warnings.push(`₹${pendingSpent.toLocaleString('en-IN')} in expenses awaiting candidate approval`);
    if (totalAllocated < budgetTotal) {
      g8Warnings.push(`₹${(budgetTotal - totalAllocated).toLocaleString('en-IN')} of budget remains unallocated across categories`);
    }

    const checks = [
      budgetTotal > 0 && budgetTotal <= eciLimit,
      hasMasterBudgetRow && ['Active', 'Revised'].includes(budgetStatusRaw),
      allocationsCount > 0
    ];
    const met = checks.filter(Boolean).length;
    g8Pct = Math.round((met / checks.length) * 100);
    g8Status = met === checks.length ? GATE_STATUS.COMPLETE : GATE_STATUS.PARTIAL;
  }

  const gate8 = buildGate({
    id: 8,
    key: 'budget',
    name: 'Budget',
    gateStatus: g8Status,
    completionPct: g8Pct,
    description: budgetTotal > 0
      ? `₹${budgetTotal.toLocaleString('en-IN')} Budget (${allocationsCount} Categories • ECI Cap ₹${eciLimit.toLocaleString('en-IN')})`
      : 'Campaign budget not configured',
    reason: g8Status === GATE_STATUS.COMPLETE
      ? `Active budget ₹${budgetTotal.toLocaleString('en-IN')} within ECI cap ₹${eciLimit.toLocaleString('en-IN')}, ${allocationsCount} allocation(s), ₹${approvedSpent.toLocaleString('en-IN')} approved spend.`
      : g8Missing.join('; '),
    missingItems: g8Missing,
    warnings: g8Warnings,
    evidence: {
      budgetTotal,
      budgetStatus: budgetStatusRaw || null,
      hasMasterBudgetRow,
      allocationsCount,
      totalAllocated,
      approvedSpent,
      pendingSpent,
      eciStatutoryLimit: eciLimit
    },
    actionTab: 'budget'
  });

  // --------------------------------------------------------------------------
  // GATE 9: PROGRAMS
  // --------------------------------------------------------------------------
  const programsTotal = Number(programMetrics?.programsTotal ?? 0);
  const programsCompleted = Number(programMetrics?.programsCompleted ?? 0);
  const programsInProgress = Number(programMetrics?.programsInProgress ?? 0);
  const programsScheduled = Number(programMetrics?.programsScheduled ?? programMetrics?.programsUpcoming ?? 0);
  const programsCancelled = Number(programMetrics?.programsCancelled ?? 0);
  const programsOverdue = Number(programMetrics?.programsOverdue ?? 0);
  const programsWithVolunteers = Number(programMetrics?.programsWithVolunteers ?? 0);
  const programsWithUpdates = Number(programMetrics?.programsWithUpdates ?? 0);
  const activeProgramsCount = Math.max(0, programsTotal - programsCancelled);

  let g9Status = GATE_STATUS.INCOMPLETE;
  let g9Pct = 0;
  const g9Missing = [];
  const g9Warnings = [];

  if (activeProgramsCount <= 0) {
    g9Missing.push('At least 1 active campaign program scheduled');
  } else {
    if (programsCompleted === 0 && programsInProgress === 0) {
      g9Missing.push('At least 1 program executed (Completed or In Progress)');
    }
    if (programsWithVolunteers === 0) {
      g9Missing.push('Volunteer / team assignments linked to programs');
    }
    if (programsOverdue > 0) {
      g9Warnings.push(`${programsOverdue} scheduled program(s) are past date`);
    }
    if (programsWithUpdates === 0) {
      g9Warnings.push('No program field progress updates logged yet');
    }

    if (programsCompleted >= 1 || (programsInProgress >= 1 && programsWithVolunteers >= 1)) {
      g9Status = GATE_STATUS.COMPLETE;
      g9Pct = 100;
    } else {
      g9Status = GATE_STATUS.PARTIAL;
      const checks = [
        activeProgramsCount > 0,
        programsWithVolunteers > 0,
        programsInProgress > 0 || programsCompleted > 0
      ];
      g9Pct = Math.max(30, Math.round((checks.filter(Boolean).length / checks.length) * 100));
    }
  }

  const gate9 = buildGate({
    id: 9,
    key: 'programs',
    name: 'Programs',
    gateStatus: g9Status,
    completionPct: g9Pct,
    description: activeProgramsCount > 0
      ? `${activeProgramsCount} Planned (${programsCompleted} Completed, ${programsInProgress} In Progress${programsOverdue ? `, ${programsOverdue} Overdue` : ''})`
      : 'No campaign programs scheduled',
    reason: g9Status === GATE_STATUS.COMPLETE
      ? `${programsCompleted} completed and ${programsInProgress} in-progress program(s) out of ${activeProgramsCount} active events.`
      : g9Status === GATE_STATUS.PARTIAL
        ? `${activeProgramsCount} program(s) scheduled, but ${g9Missing.join(' & ')}.`
        : g9Missing.join('; '),
    missingItems: g9Missing,
    warnings: g9Warnings,
    evidence: {
      programsTotal,
      activeProgramsCount,
      programsCompleted,
      programsInProgress,
      programsScheduled,
      programsCancelled,
      programsOverdue,
      programsWithVolunteers,
      programsWithUpdates
    },
    actionTab: 'programs'
  });

  // --------------------------------------------------------------------------
  // GATE 10: COMMUNICATION
  // --------------------------------------------------------------------------
  const commCheck = isCommunicationConfigReady(communicationConfig);
  let g10Status = GATE_STATUS.INCOMPLETE;
  let g10Pct = 0;
  const g10Missing = [];
  const g10Warnings = [];

  if (!communicationConfig) {
    g10Missing.push('Candidate/campaign configuration in campaign_communication_configs');
  } else if (commCheck.ready) {
    g10Status = GATE_STATUS.COMPLETE;
    g10Pct = 100;
    if (dispatchesCount === 0) g10Warnings.push('Gateway active; 0 dispatches sent yet');
  } else if (commCheck.partial) {
    g10Status = GATE_STATUS.PARTIAL;
    g10Pct = 50;
    g10Missing.push(...commCheck.missing);
  } else {
    g10Status = GATE_STATUS.INCOMPLETE;
    g10Pct = 0;
    g10Missing.push(...commCheck.missing);
  }

  const providerLabel = communicationConfig?.providerName || communicationConfig?.smsProvider || communicationConfig?.provider_name || 'Not Set';
  const senderLabel = communicationConfig?.senderId || communicationConfig?.sender_id || '';
  const waLabel = communicationConfig?.whatsappMode || communicationConfig?.whatsapp_mode || 'disabled';

  const gate10 = buildGate({
    id: 10,
    key: 'communication',
    name: 'Communication',
    gateStatus: g10Status,
    completionPct: g10Pct,
    description: g10Status === GATE_STATUS.COMPLETE
      ? `${providerLabel} active${senderLabel ? ` (${senderLabel})` : ''} • WhatsApp: ${waLabel}`
      : g10Status === GATE_STATUS.PARTIAL
        ? `${providerLabel} saved — incomplete (${commCheck.missing.slice(0, 2).join(', ')})`
        : 'Voter broadcast channel not configured',
    reason: g10Status === GATE_STATUS.COMPLETE
      ? `Verified candidate communication config active in PostgreSQL (${providerLabel}${senderLabel ? `, Sender: ${senderLabel}` : ''}).`
      : `Missing: ${g10Missing.join(', ')}`,
    missingItems: g10Missing,
    warnings: g10Warnings,
    evidence: {
      hasConfigRow: Boolean(communicationConfig),
      isActive: Boolean(communicationConfig?.isActive ?? communicationConfig?.is_active),
      providerName: communicationConfig ? providerLabel : null,
      senderId: senderLabel || null,
      dltEntityId: communicationConfig?.dltEntityId || communicationConfig?.dlt_entity_id || null,
      hasAuthKey: Boolean(communicationConfig?.hasAuthKey ?? communicationConfig?.has_auth_key),
      whatsappMode: communicationConfig ? waLabel : null,
      dispatchesCount: Number(dispatchesCount || 0)
    },
    actionTab: 'communication'
  });

  const setupSteps = [gate1, gate2, gate3, gate4, gate5, gate6, gate7, gate8, gate9, gate10];
  const applicableGates = setupSteps.filter(g => g.gateStatus !== GATE_STATUS.NOT_APPLICABLE);
  const setupProgress = applicableGates.length > 0
    ? Math.round(applicableGates.reduce((sum, g) => sum + (Number(g.completionPct) || 0), 0) / applicableGates.length)
    : 0;

  const summary = {
    totalGates: setupSteps.length,
    applicableGates: applicableGates.length,
    completeCount: setupSteps.filter(g => g.gateStatus === GATE_STATUS.COMPLETE).length,
    partialCount: setupSteps.filter(g => g.gateStatus === GATE_STATUS.PARTIAL).length,
    incompleteCount: setupSteps.filter(g => g.gateStatus === GATE_STATUS.INCOMPLETE).length,
    blockedCount: setupSteps.filter(g => g.gateStatus === GATE_STATUS.BLOCKED).length,
    notApplicableCount: setupSteps.filter(g => g.gateStatus === GATE_STATUS.NOT_APPLICABLE).length
  };

  return {
    setupProgress,
    setupSteps,
    summary
  };
}
