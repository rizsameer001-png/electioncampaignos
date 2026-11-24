// src/server/electionCountdownService.js
/**
 * Generic, Cross-Role, Multi-Election, Multi-Phase Election Countdown Resolver
 *
 * Canonical Resolution Chain:
 *   Authenticated User -> Role -> Verified Active Assignment / Candidacy ->
 *   Active Campaign -> Owning Candidate -> Canonical Geography (State / District / PC / AC / Election Type) ->
 *   Matching Election (Lifecycle & Publication Policy) -> Covering Polling Phase / Statutory Milestone ->
 *   Next Upcoming Event in Asia/Kolkata (+05:30)
 *
 * Lifecycle & Publication Eligibility Policy (Database Schema Truth):
 *   Note: `elections` and `polling_phases` currently have `status` (no separate `is_published`,
 *   `approved_by`, `start_time`, `end_time`, or `timezone` columns unless present on optional extensions).
 *   1. Official Election Countdown (`GAZETTED_ECI`, `ACTIVE`, `PUBLISHED`, `NOTIFIED` with consistent dates & published):
 *      - `classification: 'OFFICIAL_ELECTION_COUNTDOWN'`, `isOfficialEci: true`, `allowEciMandatoryBadge: true`
 *   2. Election Planning Countdown — Internal Planning (`UNDER_PREPARATION`):
 *      - `classification: 'ELECTION_PLANNING_COUNTDOWN'`, `classificationLabel: 'Internal Planning Estimate'`
 *      - `isOfficialEci: false`, `allowEciMandatoryBadge: false`
 *   3. Election Planning Countdown — Proposed (`PROPOSED` with valid covered phase/schedule):
 *      - `classification: 'ELECTION_PLANNING_COUNTDOWN'`, `classificationLabel: 'Proposed — Awaiting Official Notification'`
 *      - `isOfficialEci: false`, `allowEciMandatoryBadge: false`
 *   4. Draft / Pending Approval / Unverified (`DRAFT`, `PENDING_APPROVAL`, `UNPUBLISHED`, unknown, or invalid dates):
 *      - Fails safe; never presented as an official verified ECI countdown.
 *   5. Concluded / Cancelled (`CONCLUDED`, `COMPLETED`, `CANCELLED`, `ARCHIVED`, `SUSPENDED`):
 *      - Excluded from active elections.
 */

import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';
import { isAssignmentRecordActive } from './cmScopeAuth.js';

export const CANONICAL_TIMEZONE = 'Asia/Kolkata';

const INACTIVE_USER_STATUSES = new Set(['deleted', 'suspended', 'banned', 'inactive', 'rejected', 'revoked']);
const INACTIVE_CANDIDATE_STATUSES = new Set(['deleted', 'suspended', 'inactive', 'rejected', 'revoked']);
const INACTIVE_CAMPAIGN_STATUSES = new Set(['deleted', 'suspended', 'cancelled', 'inactive', 'archived', 'rejected']);
const INACTIVE_TEAM_STATUSES = new Set(['inactive', 'revoked', 'suspended', 'rejected', 'deleted', 'banned', 'invited']);
const ACTIVE_TEAM_STATUSES = new Set(['active', 'approved', 'verified']);
const INACTIVE_PHASE_STATUSES = new Set(['cancelled', 'canceled', 'suspended', 'draft', 'deleted']);
const REVOKED_TASK_ASSIGNMENT_STATUSES = new Set(['reassigned', 'cancelled', 'canceled', 'revoked', 'deleted', 'inactive']);
const INACTIVE_PROGRAM_ASSIGNMENT_STATUSES = new Set(['removed', 'cancelled', 'canceled', 'revoked', 'deleted', 'inactive']);

const OFFICIAL_ELECTION_STATUSES = new Set(['GAZETTED_ECI', 'ACTIVE', 'PUBLISHED', 'NOTIFIED']);
const INTERNAL_PLANNING_STATUSES = new Set(['UNDER_PREPARATION']);
const PROPOSED_PLANNING_STATUSES = new Set(['PROPOSED']);
const UNPUBLISHED_DRAFT_STATUSES = new Set(['DRAFT', 'PENDING_APPROVAL', 'UNPUBLISHED']);
const CONCLUDED_ELECTION_STATUSES = new Set(['CONCLUDED', 'COMPLETED', 'CANCELLED', 'ARCHIVED', 'SUSPENDED']);

function cleanStr(val) {
  return val === null || val === undefined ? '' : String(val).trim();
}

function toIntOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? Math.trunc(val) : null;
  const s = String(val).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  return null;
}

function parseJsonIdArray(raw) {
  let arr = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch (_) {
      return [];
    }
  }
  const out = [];
  for (const item of arr) {
    const n = toIntOrNull(item);
    if (n !== null) out.push(n);
  }
  return Array.from(new Set(out));
}

function isMissingRelationError(err) {
  if (!err) return false;
  return err.code === '42P01' || String(err.message || '').toLowerCase().includes('does not exist');
}

/**
 * Format a Date/epoch ms as YYYY-MM-DD in Asia/Kolkata (+05:30).
 */
export function formatDateInIST(nowMs = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CANONICAL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(nowMs));
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Normalize a DB date value ('YYYY-MM-DD', ISO timestamp, or Date object) to YYYY-MM-DD in IST.
 */
export function normalizeDateStr(val) {
  if (!val) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return formatDateInIST(val.getTime());
  }
  const s = String(val).trim();
  if (!s) return null;
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const parsed = Date.parse(s);
  if (Number.isFinite(parsed)) return formatDateInIST(parsed);
  return null;
}

/**
 * Normalize an optional time-of-day string ('07:00', '07:00:00', '07:00 AM', '06:00 PM').
 * Never invents missing times; returns null when absent or invalid.
 */
export function normalizeTimeValue(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s) return null;

  // Match HH:MM[:SS] [AM|PM]
  const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;

  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const ss = m[3] ? parseInt(m[3], 10) : 0;
  const ampm = m[4] ? m[4].toUpperCase() : null;

  if (mm < 0 || mm > 59 || ss < 0 || ss > 59) return null;
  if (ampm) {
    if (hh < 1 || hh > 12) return null;
    if (ampm === 'AM' && hh === 12) hh = 0;
    if (ampm === 'PM' && hh < 12) hh += 12;
  } else {
    if (hh < 0 || hh > 23) return null;
  }

  const hhPad = String(hh).padStart(2, '0');
  const mmPad = String(mm).padStart(2, '0');
  const ssPad = String(ss).padStart(2, '0');
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  const period = hh >= 12 ? 'PM' : 'AM';

  return {
    time24: `${hhPad}:${mmPad}:${ssPad}`,
    short24: `${hhPad}:${mmPad}`,
    display12: `${String(hour12).padStart(2, '0')}:${mmPad} ${period}`
  };
}

/**
 * Compute UTC epoch milliseconds for a YYYY-MM-DD date + HH:MM:SS time in Asia/Kolkata (+05:30).
 */
export function computeIstEpochMs(dateStr, time24 = '00:00:00') {
  if (!dateStr) return null;
  const normalizedDate = normalizeDateStr(dateStr);
  if (!normalizedDate) return null;
  const t = time24 && /^\d{2}:\d{2}:\d{2}$/.test(time24) ? time24 : '00:00:00';
  const ms = Date.parse(`${normalizedDate}T${t}+05:30`);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Normalize any election_type / electoral_election_types representation into a canonical category.
 */
export function normalizeElectionTypeCategory(rawType, metaRow = null) {
  const combined = [
    rawType,
    metaRow?.code,
    metaRow?.id,
    metaRow?.name,
    metaRow?.label,
    metaRow?.tier,
    metaRow?.scope
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!combined) return null;
  if (
    combined.includes('lok_sabha') ||
    combined.includes('lok sabha') ||
    combined.includes('parliament') ||
    combined.includes('national')
  ) {
    return 'LOK_SABHA';
  }
  if (
    combined.includes('municipal') ||
    combined.includes('urban local') ||
    combined.includes('corporation') ||
    combined.includes('nagar') ||
    combined.includes('ward')
  ) {
    return 'MUNICIPAL';
  }
  if (
    combined.includes('panchayat') ||
    combined.includes('rural local') ||
    combined.includes('zilla') ||
    combined.includes('gram') ||
    combined.includes('block samiti')
  ) {
    return 'PANCHAYAT';
  }
  if (
    combined.includes('vidhan_sabha') ||
    combined.includes('vidhan sabha') ||
    combined.includes('state assembly') ||
    combined.includes('assembly') ||
    combined.includes('mla')
  ) {
    return 'VIDHAN_SABHA';
  }
  return null;
}

/**
 * Classify election lifecycle into:
 *  - OFFICIAL_ELECTION_COUNTDOWN (verified published/notified only)
 *  - ELECTION_PLANNING_COUNTDOWN ('Proposed — Awaiting Official Notification' or 'Internal Planning Estimate')
 *  - Unavailable/Concluded/Draft
 */
export function classifyElectionLifecycle(election) {
  const rawStatus = cleanStr(election?.status).toUpperCase() || 'UNKNOWN';
  const explicitPublished = election?.is_published;
  const explicitApproval = cleanStr(election?.approval_status).toUpperCase();

  if (CONCLUDED_ELECTION_STATUSES.has(rawStatus) || explicitApproval === 'REJECTED') {
    return {
      lifecycleStatus: rawStatus,
      classification: 'CONCLUDED',
      classificationLabel: 'Election Concluded',
      publicationStatus: 'CONCLUDED',
      scheduleTier: 'CONCLUDED',
      displayCategory: 'CONCLUDED',
      eligibleForCountdown: false,
      isOfficialEci: false,
      isProvisionalPlanning: false,
      allowEciMandatoryBadge: false,
      tierRank: 99,
      unavailableCode: 'ELECTION_CONCLUDED'
    };
  }

  // Respect explicit publication/approval blocks on supposedly official rows
  if (explicitPublished === false || explicitApproval === 'PENDING' || explicitApproval === 'DRAFT') {
    return {
      lifecycleStatus: rawStatus,
      classification: PROPOSED_PLANNING_STATUSES.has(rawStatus) ? 'ELECTION_PLANNING_COUNTDOWN' : 'UNPUBLISHED_DRAFT',
      classificationLabel: PROPOSED_PLANNING_STATUSES.has(rawStatus)
        ? 'Proposed — Awaiting Official Notification'
        : 'Schedule Pending Verification',
      publicationStatus: 'UNPUBLISHED_PROPOSED',
      scheduleTier: PROPOSED_PLANNING_STATUSES.has(rawStatus) ? 'PROPOSED_PLANNING' : 'UNVERIFIED',
      displayCategory: PROPOSED_PLANNING_STATUSES.has(rawStatus) ? 'PROPOSED_PLANNING' : 'PENDING_PUBLICATION',
      eligibleForCountdown: PROPOSED_PLANNING_STATUSES.has(rawStatus),
      isOfficialEci: false,
      isProvisionalPlanning: PROPOSED_PLANNING_STATUSES.has(rawStatus),
      allowEciMandatoryBadge: false,
      tierRank: PROPOSED_PLANNING_STATUSES.has(rawStatus) ? 3 : 4,
      unavailableCode: PROPOSED_PLANNING_STATUSES.has(rawStatus) ? null : 'ELECTION_PROPOSED_UNPUBLISHED'
    };
  }

  if (OFFICIAL_ELECTION_STATUSES.has(rawStatus)) {
    return {
      lifecycleStatus: rawStatus,
      classification: 'OFFICIAL_ELECTION_COUNTDOWN',
      classificationLabel: 'Official Election Countdown',
      publicationStatus: 'PUBLISHED',
      scheduleTier: 'OFFICIAL_ECI',
      displayCategory: 'OFFICIAL_ECI',
      eligibleForCountdown: true,
      isOfficialEci: true,
      isProvisionalPlanning: false,
      allowEciMandatoryBadge: true,
      tierRank: 1,
      unavailableCode: null
    };
  }

  if (INTERNAL_PLANNING_STATUSES.has(rawStatus)) {
    return {
      lifecycleStatus: rawStatus,
      classification: 'ELECTION_PLANNING_COUNTDOWN',
      classificationLabel: 'Internal Planning Estimate',
      publicationStatus: 'INTERNAL_PLANNING',
      scheduleTier: 'INTERNAL_PLANNING',
      displayCategory: 'INTERNAL_PLANNING',
      eligibleForCountdown: true,
      isOfficialEci: false,
      isProvisionalPlanning: true,
      allowEciMandatoryBadge: false,
      tierRank: 2,
      unavailableCode: null
    };
  }

  if (PROPOSED_PLANNING_STATUSES.has(rawStatus)) {
    return {
      lifecycleStatus: rawStatus,
      classification: 'ELECTION_PLANNING_COUNTDOWN',
      classificationLabel: 'Proposed — Awaiting Official Notification',
      publicationStatus: 'PROPOSED_AWAITING_NOTIFICATION',
      scheduleTier: 'PROPOSED_PLANNING',
      displayCategory: 'PROPOSED_PLANNING',
      eligibleForCountdown: true,
      isOfficialEci: false,
      isProvisionalPlanning: true,
      allowEciMandatoryBadge: false,
      tierRank: 3,
      unavailableCode: null
    };
  }

  if (UNPUBLISHED_DRAFT_STATUSES.has(rawStatus)) {
    return {
      lifecycleStatus: rawStatus,
      classification: 'UNPUBLISHED_DRAFT',
      classificationLabel: 'Draft — Not Published',
      publicationStatus: 'UNPUBLISHED_DRAFT',
      scheduleTier: 'UNPUBLISHED_DRAFT',
      displayCategory: 'PENDING_PUBLICATION',
      eligibleForCountdown: false,
      isOfficialEci: false,
      isProvisionalPlanning: false,
      allowEciMandatoryBadge: false,
      tierRank: 4,
      unavailableCode: 'ELECTION_DRAFT_UNPUBLISHED'
    };
  }

  // Unknown lifecycle status fails safe as unapproved/pending rather than inventing approval
  return {
    lifecycleStatus: rawStatus,
    classification: 'UNVERIFIED',
    classificationLabel: 'Schedule Status Unverified',
    publicationStatus: 'UNVERIFIED_UNPUBLISHED',
    scheduleTier: 'UNVERIFIED',
    displayCategory: 'PENDING_PUBLICATION',
    eligibleForCountdown: false,
    isOfficialEci: false,
    isProvisionalPlanning: false,
    allowEciMandatoryBadge: false,
    tierRank: 5,
    unavailableCode: 'ELECTION_STATUS_UNVERIFIED'
  };
}

function normalizeUserRole(rawRole) {
  const r = cleanStr(rawRole).toLowerCase();
  if (r === 'superadmin' || r === 'super_admin') return 'super_admin';
  if (r === 'admin' || r === 'party_admin' || r === 'party') return 'admin';
  if (r === 'candidate') return 'candidate';
  if (r === 'campaign_manager') return 'campaign_manager';
  if (
    r === 'volunteer' ||
    r === 'ground_canvasser' ||
    r === 'field_volunteer' ||
    r === 'panna_pramukh' ||
    r === 'coordinator' ||
    r === 'booth_incharge' ||
    r === 'booth_captain' ||
    r === 'booth_adhyaksh' ||
    r === 'survey' ||
    r === 'intelligence' ||
    r === 'survey_agent' ||
    r === 'telecalling_agent'
  ) {
    return 'volunteer';
  }
  return r || 'public';
}

function isCandidateRecordActive(cand) {
  if (!cand) return false;
  const profileStatus = cleanStr(cand.profile_status || 'active').toLowerCase();
  const approvalStatus = cleanStr(cand.approval_status || 'approved').toLowerCase();
  if (INACTIVE_CANDIDATE_STATUSES.has(profileStatus)) return false;
  if (INACTIVE_CANDIDATE_STATUSES.has(approvalStatus)) return false;
  return true;
}

function isCampaignRecordActive(camp) {
  if (!camp) return false;
  const st = cleanStr(camp.status || 'active').toLowerCase();
  const cst = cleanStr(camp.campaign_status || 'active').toLowerCase();
  if (INACTIVE_CAMPAIGN_STATUSES.has(st)) return false;
  if (INACTIVE_CAMPAIGN_STATUSES.has(cst)) return false;
  return true;
}

function isVolunteerRecordActive(vol) {
  if (!vol) return false;
  if (vol.is_deleted === true) return false;
  if (vol.is_active === false) return false;
  const st = cleanStr(vol.status || 'approved').toLowerCase();
  if (INACTIVE_TEAM_STATUSES.has(st)) return false;
  return ACTIVE_TEAM_STATUSES.has(st) || st === 'active' || st === 'approved';
}

function isScopedMemberRecordActive(tm) {
  if (!tm) return false;
  if (tm.is_deleted === true) return false;
  if (tm.is_active !== true) return false;
  const st = cleanStr(tm.status).toLowerCase();
  return ACTIVE_TEAM_STATUSES.has(st);
}

/**
 * Ensure an email-matched record does not actually belong to a different explicit user account.
 */
function recordMatchesByIdOrVerifiedEmail(row, idFieldNames, idKeysSet, dbUserEmail) {
  for (const field of idFieldNames) {
    const val = cleanStr(row?.[field]);
    if (val && idKeysSet.has(val.toLowerCase())) {
      return { matched: true, by: 'id' };
    }
  }
  const rowEmail = cleanStr(row?.email).toLowerCase();
  if (dbUserEmail && rowEmail && rowEmail === dbUserEmail) {
    return { matched: true, by: 'email' };
  }
  return { matched: false, by: null };
}

async function fetchCandidateByIdentifiers(db, identifiers) {
  const cleanIds = Array.from(new Set(identifiers.map(cleanStr).filter(Boolean)));
  if (cleanIds.length === 0) return null;

  const cRes = await db.query(
    `SELECT * FROM candidates
     WHERE id = ANY($1) OR user_id = ANY($1) OR candidate_code = ANY($1)
     ORDER BY CASE WHEN id = ANY($1) THEN 1 WHEN candidate_code = ANY($1) THEN 2 ELSE 3 END ASC
     LIMIT 5;`,
    [cleanIds]
  );

  if (cRes?.rows?.length > 0) {
    return cRes.rows.find(isCandidateRecordActive) || cRes.rows[0];
  }

  for (const idVal of cleanIds) {
    try {
      const canonical = await resolveCanonicalCandidate(db, idVal);
      if (canonical && canonical.allIdentifiers?.length > 0) {
        const c2 = await db.query(
          `SELECT * FROM candidates WHERE id = ANY($1) OR user_id = ANY($1) OR candidate_code = ANY($1) LIMIT 1;`,
          [canonical.allIdentifiers]
        );
        if (c2?.rows?.[0]) return c2.rows[0];
      }
    } catch (_) {}
  }

  return null;
}

async function resolveCandidateActiveCampaign(db, candidate, preferredCampaignIds = [], requestedCampaignId = null) {
  const candIds = Array.from(
    new Set([candidate?.id, candidate?.user_id, candidate?.candidate_code].map(cleanStr).filter(Boolean))
  );
  const campHintIds = Array.from(
    new Set([candidate?.campaign_id, ...preferredCampaignIds].map(cleanStr).filter(Boolean))
  );

  if (candIds.length === 0 && campHintIds.length === 0) {
    return { campaign: null, hasAnyCampaignRows: false, requestedMismatch: false };
  }

  const cRes = await db.query(
    `SELECT * FROM campaigns
     WHERE ($1::text[] <> '{}'::text[] AND candidate_id = ANY($1))
        OR ($2::text[] <> '{}'::text[] AND (CAST(id AS TEXT) = ANY($2) OR LOWER(COALESCE(campaign_code, '')) = ANY($3)))
     ORDER BY id ASC;`,
    [candIds, campHintIds, campHintIds.map(x => x.toLowerCase())]
  );

  const rows = cRes?.rows || [];
  if (rows.length === 0) {
    return { campaign: null, hasAnyCampaignRows: false, requestedMismatch: false };
  }

  // Verify any campaign matched via hint belongs to this candidate (if candidate_id is populated)
  const candIdSet = new Set(candIds.map(x => x.toLowerCase()));
  const ownedRows = rows.filter(r => !r.candidate_id || candIdSet.has(cleanStr(r.candidate_id).toLowerCase()));
  const activeOwned = ownedRows.filter(isCampaignRecordActive);

  if (requestedCampaignId) {
    const reqLower = cleanStr(requestedCampaignId).toLowerCase();
    const matched = activeOwned.find(
      c => cleanStr(c.id).toLowerCase() === reqLower || cleanStr(c.campaign_code).toLowerCase() === reqLower
    );
    if (!matched) {
      return {
        campaign: null,
        hasAnyCampaignRows: ownedRows.length > 0,
        requestedMismatch: true
      };
    }
    return { campaign: matched, hasAnyCampaignRows: true, requestedMismatch: false };
  }

  return {
    campaign: activeOwned[0] || null,
    hasAnyCampaignRows: ownedRows.length > 0,
    requestedMismatch: false
  };
}

/**
 * Resolve authoritative user + role + active assignment/candidacy + campaign + candidate scope.
 */
export async function resolveAuthorizedCountdownScope(db, authUser, options = {}) {
  if (!authUser || (!authUser.id && !authUser.dbId && !authUser.userId && !authUser.userCode && !authUser.email)) {
    return {
      authorized: false,
      httpStatus: 401,
      unavailableCode: 'UNAUTHORIZED',
      unavailableReason: 'Authentication required to resolve election countdown.'
    };
  }

  const idCandidates = Array.from(
    new Set([authUser.dbId, authUser.id, authUser.userId, authUser.userCode].map(cleanStr).filter(Boolean))
  );
  const authEmail = cleanStr(authUser.email).toLowerCase();

  let uRes;
  if (idCandidates.length > 0) {
    uRes = await db.query(
      `SELECT * FROM users WHERE CAST(id AS TEXT) = ANY($1) OR user_code = ANY($1) LIMIT 1;`,
      [idCandidates]
    );
  } else if (authEmail) {
    uRes = await db.query(
      `SELECT * FROM users WHERE email IS NOT NULL AND LOWER(TRIM(email)) = $1 LIMIT 1;`,
      [authEmail]
    );
  } else {
    uRes = { rows: [] };
  }

  const dbUser = uRes?.rows?.[0] || null;
  if (!dbUser) {
    return {
      authorized: false,
      httpStatus: 401,
      unavailableCode: 'USER_NOT_FOUND',
      unavailableReason: 'Authenticated user record could not be verified in database.'
    };
  }

  const userStatus = cleanStr(dbUser.status || 'active').toLowerCase();
  if (INACTIVE_USER_STATUSES.has(userStatus) || dbUser.is_active === false) {
    return {
      authorized: false,
      httpStatus: 403,
      unavailableCode: 'USER_ACCOUNT_INACTIVE',
      unavailableReason: 'User account is inactive, suspended, or deleted.'
    };
  }

  const role = normalizeUserRole(dbUser.role);
  const dbEmail = cleanStr(dbUser.email).toLowerCase();
  const userIdKeys = Array.from(new Set([String(dbUser.id), dbUser.user_code].map(cleanStr).filter(Boolean)));
  const requestedCampaignId = cleanStr(options.campaignId);
  const requestedAssignmentId = cleanStr(options.assignmentId);
  const requestedCandidateId = cleanStr(options.candidateId);

  // 1. SUPER_ADMIN (authorized global or explicitly filtered administrative access)
  if (role === 'super_admin') {
    let targetCandidate = null;
    let targetCampaign = null;
    if (requestedCandidateId) {
      targetCandidate = await fetchCandidateByIdentifiers(db, [requestedCandidateId]);
      if (targetCandidate) {
        const campRes = await resolveCandidateActiveCampaign(db, targetCandidate, [], requestedCampaignId || null);
        targetCampaign = campRes.campaign;
      }
    } else if (requestedCampaignId) {
      const cRes = await db.query(
        `SELECT * FROM campaigns WHERE CAST(id AS TEXT) = $1 OR LOWER(COALESCE(campaign_code,'')) = LOWER($1) LIMIT 1;`,
        [requestedCampaignId]
      );
      targetCampaign = cRes?.rows?.[0] || null;
      if (targetCampaign?.candidate_id) {
        targetCandidate = await fetchCandidateByIdentifiers(db, [targetCampaign.candidate_id]);
      }
    }

    return {
      authorized: true,
      isAdminOverview: !targetCandidate && !targetCampaign,
      role,
      dbUser,
      candidate: targetCandidate,
      campaign: targetCampaign,
      assignment: null,
      explicitFilter: {
        electionId: cleanStr(options.electionId) || null,
        stateId: toIntOrNull(options.stateId),
        pcId: toIntOrNull(options.pcId),
        acId: toIntOrNull(options.acId),
        electionType: cleanStr(options.electionType) || null
      }
    };
  }

  // 2. ADMIN / PARTY_ADMIN (candidate-scoped if assigned_candidate_id set, else administrative overview)
  if (role === 'admin') {
    const adminCandKey = cleanStr(dbUser.assigned_candidate_id);
    if (adminCandKey) {
      if (requestedCandidateId && requestedCandidateId !== adminCandKey) {
        const eqCand = await fetchCandidateByIdentifiers(db, [adminCandKey]);
        const eqIds = new Set([eqCand?.id, eqCand?.user_id, eqCand?.candidate_code, adminCandKey].map(cleanStr).filter(Boolean));
        if (!eqIds.has(requestedCandidateId)) {
          return {
            authorized: false,
            httpStatus: 403,
            unavailableCode: 'FORBIDDEN_CANDIDATE_ACCESS',
            unavailableReason: 'Admin is not authorized for another candidate scope.'
          };
        }
      }
      const cand = await fetchCandidateByIdentifiers(db, [adminCandKey]);
      if (!cand || !isCandidateRecordActive(cand)) {
        return {
          authorized: true,
          available: false,
          role,
          dbUser,
          unavailableCode: 'CANDIDACY_INACTIVE_OR_MISSING',
          unavailableReason: 'Assigned candidacy is inactive, suspended, or unavailable.'
        };
      }
      const campRes = await resolveCandidateActiveCampaign(db, cand, [dbUser.campaign_id], requestedCampaignId || null);
      if (campRes.requestedMismatch || (campRes.hasAnyCampaignRows && !campRes.campaign)) {
        return {
          authorized: !campRes.requestedMismatch,
          httpStatus: campRes.requestedMismatch ? 403 : 200,
          available: false,
          role,
          dbUser,
          unavailableCode: campRes.requestedMismatch ? 'FORBIDDEN_CAMPAIGN_ACCESS' : 'CAMPAIGN_INACTIVE',
          unavailableReason: campRes.requestedMismatch
            ? 'Requested campaign is outside your authorized candidate scope.'
            : 'No active campaign is currently available for this candidacy.'
        };
      }
      return { authorized: true, isAdminOverview: false, role, dbUser, candidate: cand, campaign: campRes.campaign, assignment: null };
    }

    return {
      authorized: true,
      isAdminOverview: true,
      role,
      dbUser,
      candidate: null,
      campaign: null,
      assignment: null,
      explicitFilter: {
        electionId: cleanStr(options.electionId) || null,
        stateId: toIntOrNull(options.stateId) || toIntOrNull(dbUser.state_id),
        pcId: toIntOrNull(options.pcId),
        acId: toIntOrNull(options.acId),
        electionType: cleanStr(options.electionType) || null
      }
    };
  }

  // Reject cross-candidate query spoofing for non-super-admin roles
  // 3. CANDIDATE
  if (role === 'candidate') {
    const candidateKeys = Array.from(
      new Set([String(dbUser.id), dbUser.user_code, dbUser.assigned_candidate_id].map(cleanStr).filter(Boolean))
    );
    const candidate = await fetchCandidateByIdentifiers(db, candidateKeys);
    if (!candidate) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'CANDIDACY_MISSING',
        unavailableReason: 'No verified candidacy record is linked to your account.'
      };
    }

    if (!isCandidateRecordActive(candidate)) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'CANDIDACY_INACTIVE',
        unavailableReason: 'Your candidacy profile is currently inactive or suspended.'
      };
    }

    if (requestedCandidateId) {
      const ownIds = new Set([candidate.id, candidate.user_id, candidate.candidate_code].map(cleanStr).filter(Boolean));
      if (!ownIds.has(requestedCandidateId)) {
        return {
          authorized: false,
          httpStatus: 403,
          unavailableCode: 'FORBIDDEN_CANDIDATE_ACCESS',
          unavailableReason: 'Forbidden: Cannot access another candidate election schedule.'
        };
      }
    }

    const campRes = await resolveCandidateActiveCampaign(db, candidate, [dbUser.campaign_id], requestedCampaignId || null);
    if (campRes.requestedMismatch) {
      return {
        authorized: false,
        httpStatus: 403,
        unavailableCode: 'FORBIDDEN_CAMPAIGN_ACCESS',
        unavailableReason: 'Forbidden: Requested campaign does not belong to your active candidacy.'
      };
    }
    if (!campRes.campaign) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: campRes.hasAnyCampaignRows ? 'CAMPAIGN_INACTIVE' : 'CAMPAIGN_MISSING',
        unavailableReason: campRes.hasAnyCampaignRows
          ? 'No active campaign is currently available for your candidacy.'
          : 'No verified active campaign ownership record exists for this candidacy.'
      };
    }

    return {
      authorized: true,
      isAdminOverview: false,
      role,
      dbUser,
      candidate,
      campaign: campRes.campaign,
      assignment: null
    };
  }

  // 4. CAMPAIGN MANAGER
  if (role === 'campaign_manager') {
    let cmRows = [];
    try {
      const cmRes = await db.query(
        `SELECT * FROM campaign_managers
         WHERE CAST(id AS TEXT) = ANY($1)
            OR ($2 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $2);`,
        [userIdKeys, dbEmail]
      );
      cmRows = cmRes?.rows || [];
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    const idMatchedCms = cmRows.filter(r => userIdKeys.some(k => k.toLowerCase() === cleanStr(r.id).toLowerCase()));
    const verifiedCms = idMatchedCms.length > 0 ? idMatchedCms : cmRows;
    const activeCms = verifiedCms.filter(r => r.is_active !== false && ACTIVE_TEAM_STATUSES.has(cleanStr(r.status || 'active').toLowerCase()));

    // Fail closed if manager record explicitly exists and is disabled/revoked/invited
    if (verifiedCms.length > 0 && activeCms.length === 0) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'MANAGER_ACCOUNT_INACTIVE',
        unavailableReason: 'Campaign Manager account is inactive, invited only, or suspended.'
      };
    }

    const mgrIds = Array.from(
      new Set([...userIdKeys, ...activeCms.map(r => cleanStr(r.id))].filter(Boolean))
    );

    let activeAssignments = [];
    if (mgrIds.length > 0) {
      const asgRes = await db.query(
        `SELECT * FROM campaign_manager_assignments
         WHERE manager_id = ANY($1)
         ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id ASC;`,
        [mgrIds]
      );
      activeAssignments = (asgRes?.rows || []).filter(isAssignmentRecordActive);
    }

    if (activeAssignments.length === 0) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'NO_ACTIVE_ASSIGNMENT',
        unavailableReason: 'No active verified campaign assignment exists for this Campaign Manager.'
      };
    }

    let selectedAssignment = null;
    if (requestedAssignmentId) {
      selectedAssignment = activeAssignments.find(a => cleanStr(a.id) === requestedAssignmentId) || null;
      if (!selectedAssignment) {
        return {
          authorized: false,
          httpStatus: 403,
          unavailableCode: 'FORBIDDEN_ASSIGNMENT_ACCESS',
          unavailableReason: 'Forbidden: Requested assignment is inactive or not owned by this Campaign Manager.'
        };
      }
    } else if (requestedCampaignId) {
      const reqLower = requestedCampaignId.toLowerCase();
      selectedAssignment =
        activeAssignments.find(a => cleanStr(a.campaign_id).toLowerCase() === reqLower) ||
        activeAssignments[0];
    } else {
      selectedAssignment = activeAssignments[0];
    }

    if (!cleanStr(selectedAssignment.candidate_id)) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'ASSIGNMENT_CANDIDATE_MISSING',
        unavailableReason: 'Active assignment does not reference a valid candidate.'
      };
    }

    const candidate = await fetchCandidateByIdentifiers(db, [selectedAssignment.candidate_id]);
    if (!candidate || !isCandidateRecordActive(candidate)) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'CANDIDACY_INACTIVE_OR_MISSING',
        unavailableReason: 'Assigned candidate is inactive, suspended, or unavailable.'
      };
    }

    if (requestedCandidateId) {
      const ownIds = new Set([candidate.id, candidate.user_id, candidate.candidate_code, selectedAssignment.candidate_id].map(cleanStr).filter(Boolean));
      if (!ownIds.has(requestedCandidateId)) {
        return {
          authorized: false,
          httpStatus: 403,
          unavailableCode: 'FORBIDDEN_CANDIDATE_ACCESS',
          unavailableReason: 'Forbidden: Cannot access election schedule for an unassigned candidate.'
        };
      }
    }

    if (selectedAssignment.campaign_id && requestedCampaignId) {
      if (cleanStr(selectedAssignment.campaign_id).toLowerCase() !== requestedCampaignId.toLowerCase()) {
        return {
          authorized: false,
          httpStatus: 403,
          unavailableCode: 'FORBIDDEN_CAMPAIGN_ACCESS',
          unavailableReason: 'Forbidden: Requested campaign does not match your active manager assignment.'
        };
      }
    }

    const campRes = await resolveCandidateActiveCampaign(
      db,
      candidate,
      [selectedAssignment.campaign_id].filter(Boolean),
      requestedCampaignId || (cleanStr(selectedAssignment.campaign_id) || null)
    );
    if (campRes.requestedMismatch) {
      return {
        authorized: false,
        httpStatus: 403,
        unavailableCode: 'FORBIDDEN_CAMPAIGN_ACCESS',
        unavailableReason: 'Forbidden: Requested campaign does not match your active manager assignment.'
      };
    }
    if (!campRes.campaign) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: campRes.hasAnyCampaignRows ? 'CAMPAIGN_INACTIVE' : 'CAMPAIGN_MISSING',
        unavailableReason: campRes.hasAnyCampaignRows
          ? 'Assigned campaign is inactive or suspended.'
          : 'No active owning campaign exists for your manager assignment.'
      };
    }

    return {
      authorized: true,
      isAdminOverview: false,
      role,
      dbUser,
      candidate,
      campaign: campRes.campaign,
      assignment: selectedAssignment
    };
  }

  // 5. VOLUNTEER / COORDINATOR / BOOTH INCHARGE / SURVEY
  //    Strictly requires BOTH a verified active volunteer assignment AND an active owning campaign.
  //    A volunteer master row alone is insufficient.
  if (role === 'volunteer') {
    const idKeysLower = new Set(userIdKeys.map(k => k.toLowerCase()));

    let volRows = [];
    try {
      const vRes = await db.query(
        `SELECT * FROM volunteers
         WHERE user_id = ANY($1) OR CAST(id AS TEXT) = ANY($1)
            OR ($2 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $2);`,
        [userIdKeys, dbEmail]
      );
      volRows = vRes?.rows || [];
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    let stmRows = [];
    try {
      const stmRes = await db.query(
        `SELECT * FROM scoped_team_members
         WHERE member_id = ANY($1) OR CAST(id AS TEXT) = ANY($1)
            OR ($2 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $2);`,
        [userIdKeys, dbEmail]
      );
      stmRows = stmRes?.rows || [];
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    // Build expanded keys from verified scoped_team_members & volunteers IDs (handles vol-tm-* / usr-tm-* aliases)
    const expandedKeysSet = new Set(userIdKeys);
    const expandedKeysLower = new Set(idKeysLower);
    const addAliasKey = (raw) => {
      const c = cleanStr(raw);
      if (!c) return;
      expandedKeysSet.add(c);
      expandedKeysLower.add(c.toLowerCase());
    };

    for (const tm of stmRows) {
      const m = recordMatchesByIdOrVerifiedEmail(tm, ['member_id', 'id'], idKeysLower, dbEmail);
      if (m.matched && tm.id) {
        addAliasKey(tm.id);
        addAliasKey(tm.member_id);
        addAliasKey(`vol-${cleanStr(tm.id)}`);
        addAliasKey(`usr-${cleanStr(tm.id)}`);
      }
    }
    for (const v of volRows) {
      const m = recordMatchesByIdOrVerifiedEmail(v, ['user_id', 'id', 'volunteer_code'], expandedKeysLower, dbEmail);
      if (m.matched) {
        addAliasKey(v.id);
        addAliasKey(v.user_id);
        addAliasKey(v.volunteer_code);
      }
    }

    const expandedKeys = Array.from(expandedKeysSet);

    let taskAsgRows = [];
    try {
      const dbUserIdNum = toIntOrNull(dbUser.id);
      const taRes = await db.query(
        `SELECT * FROM task_assignments
         WHERE volunteer_id = ANY($1)
            OR scoped_member_id = ANY($1)
            OR ($2::int IS NOT NULL AND volunteer_user_id = $2::int)
            OR ($3 <> '' AND volunteer_email IS NOT NULL AND LOWER(TRIM(volunteer_email)) = $3);`,
        [expandedKeys, dbUserIdNum, dbEmail]
      );
      taskAsgRows = taRes?.rows || [];
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    let progAsgRows = [];
    try {
      const cpRes = await db.query(
        `SELECT * FROM campaign_program_volunteer_assignments
         WHERE volunteer_id = ANY($1);`,
        [expandedKeys]
      );
      progAsgRows = cpRes?.rows || [];
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    // Prioritize ID matches over email fallback, and validate email matches agree with user candidate context when set
    const matchedVols = volRows.filter(v => {
      const m = recordMatchesByIdOrVerifiedEmail(v, ['user_id', 'id', 'volunteer_code'], expandedKeysLower, dbEmail);
      if (!m.matched) return false;
      if (m.by === 'email' && dbUser.assigned_candidate_id && v.candidate_id) {
        const dbCandLower = cleanStr(dbUser.assigned_candidate_id).toLowerCase();
        const vCandLower = cleanStr(v.candidate_id).toLowerCase();
        if (dbCandLower !== vCandLower) return false;
      }
      return true;
    });

    const activeVols = matchedVols.filter(isVolunteerRecordActive);
    const matchedStms = stmRows.filter(tm => recordMatchesByIdOrVerifiedEmail(tm, ['member_id', 'id'], expandedKeysLower, dbEmail).matched);
    const activeStms = matchedStms.filter(isScopedMemberRecordActive);

    const activeTaskAssignments = taskAsgRows.filter(
      ta => !REVOKED_TASK_ASSIGNMENT_STATUSES.has(cleanStr(ta.status).toLowerCase())
    );
    const activeProgramAssignments = progAsgRows.filter(
      pa => !pa.removed_at && !INACTIVE_PROGRAM_ASSIGNMENT_STATUSES.has(cleanStr(pa.status || 'active').toLowerCase())
    );

    // Fail closed if volunteer master rows exist and ALL are inactive/deleted/revoked
    if (matchedVols.length > 0 && activeVols.length === 0) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'VOLUNTEER_ASSIGNMENT_INACTIVE',
        unavailableReason: 'Your volunteer profile is currently inactive, revoked, or removed.'
      };
    }

    // Fail closed if scoped_team_members assignment exists and ALL matched team assignments are inactive/revoked/suspended
    if (matchedStms.length > 0 && activeStms.length === 0) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'VOLUNTEER_ASSIGNMENT_INACTIVE',
        unavailableReason: 'Your team assignment is currently inactive, suspended, or revoked.'
      };
    }

    // Require at least one verified active volunteer assignment (a volunteer master row alone is insufficient)
    const hasVerifiedActiveAssignment =
      activeStms.length > 0 || activeTaskAssignments.length > 0 || activeProgramAssignments.length > 0;

    if (!hasVerifiedActiveAssignment) {
      const hadRevokedTaskAsg = taskAsgRows.length > 0 && activeTaskAssignments.length === 0;
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: hadRevokedTaskAsg ? 'VOLUNTEER_ASSIGNMENT_INACTIVE' : 'VOLUNTEER_ASSIGNMENT_REQUIRED',
        unavailableReason: hadRevokedTaskAsg
          ? 'Your volunteer task assignment has been revoked or cancelled.'
          : 'A volunteer master record alone is insufficient; an active verified team or task assignment is required.'
      };
    }

    const activeMemberRecord = activeStms[0] || activeVols[0] || activeTaskAssignments[0] || activeProgramAssignments[0];
    const candKey = cleanStr(
      activeStms[0]?.candidate_id ||
      activeTaskAssignments[0]?.candidate_id ||
      activeProgramAssignments[0]?.candidate_id ||
      activeVols[0]?.candidate_id
    );
    if (!candKey) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'VOLUNTEER_CANDIDATE_MISSING',
        unavailableReason: 'Active volunteer assignment has no owning candidate.'
      };
    }

    const candidate = await fetchCandidateByIdentifiers(db, [candKey]);
    if (!candidate || !isCandidateRecordActive(candidate)) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: 'CANDIDACY_INACTIVE_OR_MISSING',
        unavailableReason: 'Assigned candidate is inactive, suspended, or unavailable.'
      };
    }

    if (requestedCandidateId) {
      const ownIds = new Set([candidate.id, candidate.user_id, candidate.candidate_code, candKey].map(cleanStr).filter(Boolean));
      if (!ownIds.has(requestedCandidateId)) {
        return {
          authorized: false,
          httpStatus: 403,
          unavailableCode: 'FORBIDDEN_CANDIDATE_ACCESS',
          unavailableReason: 'Forbidden: Volunteers cannot access another candidate election schedule.'
        };
      }
    }

    const campHints = [
      activeStms[0]?.campaign_id,
      activeTaskAssignments[0]?.campaign_id,
      activeProgramAssignments[0]?.campaign_id,
      activeVols[0]?.campaign_id
    ].filter(Boolean);

    const campRes = await resolveCandidateActiveCampaign(
      db,
      candidate,
      campHints,
      requestedCampaignId || null
    );
    if (campRes.requestedMismatch) {
      return {
        authorized: false,
        httpStatus: 403,
        unavailableCode: 'FORBIDDEN_CAMPAIGN_ACCESS',
        unavailableReason: 'Forbidden: Requested campaign is outside your assigned team scope.'
      };
    }
    if (!campRes.campaign) {
      return {
        authorized: true,
        available: false,
        role,
        dbUser,
        unavailableCode: campRes.hasAnyCampaignRows ? 'CAMPAIGN_INACTIVE' : 'CAMPAIGN_MISSING',
        unavailableReason: campRes.hasAnyCampaignRows
          ? 'Your assigned campaign is inactive or suspended.'
          : 'No active owning campaign is provisioned for your volunteer assignment.'
      };
    }

    return {
      authorized: true,
      isAdminOverview: false,
      role,
      dbUser,
      candidate,
      campaign: campRes.campaign,
      assignment: activeMemberRecord
    };
  }

  return {
    authorized: false,
    httpStatus: 403,
    unavailableCode: 'FORBIDDEN_ROLE',
    unavailableReason: 'Role is not authorized for election countdown resolution.'
  };
}

/**
 * Resolve canonical geography from active campaign + candidate (+ assignment override if narrower).
 * NEVER lets stale `users.state` override verified candidate/campaign geography.
 */
export async function resolveCanonicalJurisdiction(db, scopeCtx) {
  const { candidate, campaign, assignment, isAdminOverview, explicitFilter, dbUser } = scopeCtx;

  if (isAdminOverview) {
    let stateRow = null;
    if (explicitFilter?.stateId) {
      const sRes = await db.query(`SELECT id, name, state_code FROM electoral_states WHERE id = $1 LIMIT 1;`, [explicitFilter.stateId]);
      stateRow = sRes?.rows?.[0] || null;
    }
    return {
      scopeLevel: explicitFilter?.acId ? 'AC' : explicitFilter?.pcId ? 'PC' : stateRow ? 'STATE' : 'PLATFORM',
      stateId: stateRow?.id || explicitFilter?.stateId || null,
      stateName: stateRow?.name || null,
      stateCode: stateRow?.state_code || null,
      districtId: null,
      pcId: explicitFilter?.pcId || null,
      pcName: null,
      acId: explicitFilter?.acId || null,
      acName: null,
      wardId: null,
      constituencyName: null,
      electionTypeRaw: explicitFilter?.electionType || null,
      electionTypeCategory: normalizeElectionTypeCategory(explicitFilter?.electionType)
    };
  }

  // Authoritative geography strictly prefers verified campaign -> candidate -> assignment
  let stateId = toIntOrNull(campaign?.state_id) ?? toIntOrNull(candidate?.state_id);
  let districtId = toIntOrNull(campaign?.district_id) ?? toIntOrNull(candidate?.district_id);
  let pcId = toIntOrNull(campaign?.pc_id) ?? toIntOrNull(candidate?.pc_id);
  let acId = toIntOrNull(campaign?.ac_id) ?? toIntOrNull(candidate?.ac_id);
  const wardId = cleanStr(candidate?.ward_id) || null;
  const rawStateName = cleanStr(campaign?.state_name) || cleanStr(candidate?.state);
  const electionTypeRaw =
    cleanStr(campaign?.election_type) ||
    cleanStr(candidate?.election_type) ||
    cleanStr(assignment?.election_type) ||
    cleanStr(dbUser?.election_type);

  const electionTypeCategory = normalizeElectionTypeCategory(electionTypeRaw);

  // Resolve state first if numeric stateId not yet set (using candidate/campaign state string, never volunteer dbUser.state)
  let stateRow = null;
  if (stateId) {
    const sRes = await db.query(`SELECT id, name, state_code FROM electoral_states WHERE id = $1 LIMIT 1;`, [stateId]);
    stateRow = sRes?.rows?.[0] || null;
  } else if (rawStateName) {
    const rawNumericState = toIntOrNull(rawStateName);
    const sRes = await db.query(
      `SELECT id, name, state_code FROM electoral_states
       WHERE ($1::int IS NOT NULL AND id = $1)
          OR LOWER(TRIM(name)) = LOWER(TRIM($2))
          OR LOWER(TRIM(state_code)) = LOWER(TRIM($2))
       LIMIT 1;`,
      [rawNumericState, rawStateName]
    );
    stateRow = sRes?.rows?.[0] || null;
    if (stateRow) stateId = stateRow.id;
  }

  // Resolve AC from campaign/candidate ac_id or assignment constituency override (strictly state-scoped if stateId known)
  let acRow = null;
  const rawAcParam = cleanStr(campaign?.ac_id || candidate?.ac_id);
  const asgConstParam = cleanStr(assignment?.constituency_id);
  const asgConstName = cleanStr(assignment?.constituency_name);

  if (rawAcParam) {
    const acRes = await db.query(
      `SELECT id, ac_number, ac_code, name, state_id, district_id, pc_id
       FROM electoral_acs
       WHERE ($2::int IS NULL OR state_id = $2)
         AND (CAST(id AS TEXT) = $1 OR LOWER(COALESCE(ac_code,'')) = LOWER($1) OR CAST(ac_number AS TEXT) = $1)
       LIMIT 1;`,
      [rawAcParam, stateId]
    );
    acRow = acRes?.rows?.[0] || null;
  }

  // If assignment specifies a narrower constituency (e.g. Lok Sabha CM scoped to one AC), resolve within state
  if (assignment && (asgConstParam || asgConstName)) {
    const constScope = cleanStr(assignment.operational_scope).toLowerCase();
    const constLabel = cleanStr(assignment.operational_scope_label);
    const acMatchFromLabel = constLabel.match(/AC\s*\d+\s*:\s*([^•(]+)/i);
    const searchName = acMatchFromLabel ? acMatchFromLabel[1].trim() : asgConstName;

    if (constScope === 'assembly_segment' && (asgConstParam || searchName)) {
      const asgAcRes = await db.query(
        `SELECT id, ac_number, ac_code, name, state_id, district_id, pc_id
         FROM electoral_acs
         WHERE ($3::int IS NULL OR state_id = $3)
           AND (
             ($1 <> '' AND (CAST(id AS TEXT) = $1 OR LOWER(COALESCE(ac_code,'')) = LOWER($1)))
             OR ($2 <> '' AND LOWER(TRIM(name)) = LOWER(TRIM($2)))
           )
         LIMIT 1;`,
        [asgConstParam, searchName, stateId]
      );
      if (asgAcRes?.rows?.[0]) {
        acRow = asgAcRes.rows[0];
      }
    }
  }

  if (acRow) {
    acId = acRow.id;
    if (!stateId && acRow.state_id) stateId = acRow.state_id;
    if (!districtId && acRow.district_id) districtId = acRow.district_id;
    if (!pcId && acRow.pc_id) pcId = acRow.pc_id;
  }

  // Resolve PC (strictly state-scoped if stateId known)
  let pcRow = null;
  const rawPcParam = cleanStr(pcId || campaign?.pc_id || candidate?.pc_id);
  if (rawPcParam) {
    const pcRes = await db.query(
      `SELECT id, pc_number, pc_code, name, state_id
       FROM electoral_pcs
       WHERE ($2::int IS NULL OR state_id = $2)
         AND (CAST(id AS TEXT) = $1 OR LOWER(COALESCE(pc_code,'')) = LOWER($1) OR CAST(pc_number AS TEXT) = $1)
       LIMIT 1;`,
      [rawPcParam, stateId]
    );
    pcRow = pcRes?.rows?.[0] || null;
    if (pcRow) {
      pcId = pcRow.id;
      if (!stateId && pcRow.state_id) stateId = pcRow.state_id;
    }
  }

  // Backfill stateRow if stateId was discovered from AC/PC
  if (stateId && !stateRow) {
    const sRes = await db.query(`SELECT id, name, state_code FROM electoral_states WHERE id = $1 LIMIT 1;`, [stateId]);
    stateRow = sRes?.rows?.[0] || null;
  }

  const constituencyName =
    acRow?.name ||
    pcRow?.name ||
    cleanStr(assignment?.constituency_name) ||
    cleanStr(candidate?.assembly_constituency) ||
    cleanStr(candidate?.parliamentary_constituency) ||
    cleanStr(candidate?.constituency_name) ||
    null;

  const scopeLevel =
    electionTypeCategory === 'MUNICIPAL' || electionTypeCategory === 'PANCHAYAT'
      ? electionTypeCategory
      : electionTypeCategory === 'LOK_SABHA'
        ? (pcId ? 'PC' : acId ? 'AC' : 'NATIONAL')
        : (acId ? 'AC' : pcId ? 'PC' : stateId ? 'STATE' : 'UNRESOLVED');

  return {
    scopeLevel,
    stateId: stateId || null,
    stateName: stateRow?.name || (rawStateName && !/^\d+$/.test(rawStateName) ? rawStateName : null),
    stateCode: stateRow?.state_code || null,
    districtId: districtId || null,
    pcId: pcId || null,
    pcName: pcRow?.name || cleanStr(candidate?.parliamentary_constituency) || null,
    pcCode: pcRow?.pc_code || null,
    acId: acId || null,
    acName: acRow?.name || cleanStr(candidate?.assembly_constituency) || null,
    acCode: acRow?.ac_code || null,
    wardId,
    constituencyName,
    electionTypeRaw: electionTypeRaw || null,
    electionTypeCategory
  };
}

/**
 * Fetch and select the best authorized election for the resolved jurisdiction & lifecycle policy.
 */
async function selectMatchingElection(db, jurisdiction, scopeCtx) {
  const { isAdminOverview, explicitFilter } = scopeCtx;

  const elRes = await db.query(
    `SELECT e.*,
            t.code as et_code, t.name as et_name, t.label as et_label, t.tier as et_tier, t.scope as et_scope,
            s.name as state_name, s.state_code as state_code
     FROM elections e
     LEFT JOIN electoral_election_types t ON (
       LOWER(COALESCE(e.election_type_id, '')) = LOWER(COALESCE(t.id, ''))
       OR LOWER(COALESCE(e.election_type_id, '')) = LOWER(COALESCE(t.code, ''))
       OR LOWER(COALESCE(e.election_type_id, '')) = LOWER(COALESCE(t.label, ''))
       OR LOWER(COALESCE(e.election_type_id, '')) = LOWER(COALESCE(t.name, ''))
     )
     LEFT JOIN electoral_states s ON e.state_id = s.id
     ORDER BY e.election_year ASC, e.polling_start_date ASC NULLS LAST, e.id ASC;`
  );

  const allElections = elRes?.rows || [];
  if (allElections.length === 0) {
    return { selected: null, lifecycle: null, reason: 'NO_ELECTIONS_CONFIGURED' };
  }

  let candidatesList = allElections;

  if (isAdminOverview) {
    if (explicitFilter?.electionId) {
      candidatesList = candidatesList.filter(e => cleanStr(e.id) === explicitFilter.electionId);
    }
    if (explicitFilter?.stateId) {
      candidatesList = candidatesList.filter(e => Number(e.state_id) === Number(explicitFilter.stateId));
    }
    if (explicitFilter?.electionType) {
      const cat = normalizeElectionTypeCategory(explicitFilter.electionType);
      if (cat) {
        candidatesList = candidatesList.filter(
          e => normalizeElectionTypeCategory(e.election_type_id, { code: e.et_code, name: e.et_name, label: e.et_label, tier: e.et_tier, scope: e.et_scope }) === cat
        );
      }
    }
  } else {
    const targetCategory = jurisdiction.electionTypeCategory;

    // Must have either National/Lok Sabha scope OR a resolved stateId (no cross-state leaks!)
    if (targetCategory !== 'LOK_SABHA' && !jurisdiction.stateId) {
      return { selected: null, lifecycle: null, reason: 'JURISDICTION_STATE_UNRESOLVED' };
    }

    candidatesList = candidatesList.filter(e => {
      const eCat = normalizeElectionTypeCategory(e.election_type_id, {
        code: e.et_code,
        name: e.et_name,
        label: e.et_label,
        tier: e.et_tier,
        scope: e.et_scope
      });

      if (targetCategory && eCat && targetCategory !== eCat) {
        return false;
      }

      if (targetCategory === 'LOK_SABHA') {
        // Lok Sabha matches national elections (state_id IS NULL) OR matching state_id
        return e.state_id === null || e.state_id === undefined || (jurisdiction.stateId && Number(e.state_id) === Number(jurisdiction.stateId));
      }

      // State / Municipal / Panchayat elections strictly require matching state_id
      return jurisdiction.stateId !== null && Number(e.state_id) === Number(jurisdiction.stateId);
    });
  }

  const annotated = candidatesList
    .map(e => ({ election: e, lifecycle: classifyElectionLifecycle(e) }))
    .filter(item => item.lifecycle.scheduleTier !== 'CONCLUDED');

  if (annotated.length === 0) {
    return { selected: null, lifecycle: null, reason: 'NO_ACTIVE_ELECTION_FOR_SCOPE' };
  }

  // Sort strictly by lifecycle tier:
  //   1: OFFICIAL_ECI (GAZETTED_ECI / ACTIVE)
  //   2: INTERNAL_PLANNING (UNDER_PREPARATION)
  //   3: PROPOSED_UNPUBLISHED (PROPOSED / DRAFT)
  //   4: UNVERIFIED
  annotated.sort((a, b) => {
    if (a.lifecycle.tierRank !== b.lifecycle.tierRank) {
      return a.lifecycle.tierRank - b.lifecycle.tierRank;
    }
    const ya = Number(a.election.election_year || 9999);
    const yb = Number(b.election.election_year || 9999);
    if (ya !== yb) return ya - yb;
    const da = normalizeDateStr(a.election.polling_start_date) || '9999-12-31';
    const dbDate = normalizeDateStr(b.election.polling_start_date) || '9999-12-31';
    if (da !== dbDate) return da.localeCompare(dbDate);
    return cleanStr(a.election.id).localeCompare(cleanStr(b.election.id));
  });

  return {
    selected: annotated[0].election,
    lifecycle: annotated[0].lifecycle,
    reason: null
  };
}

/**
 * Resolve covering polling phase(s) and next chronological event in Asia/Kolkata.
 */
async function resolvePhaseAndNextEvent(db, election, jurisdiction, nowMs) {
  const todayIST = formatDateInIST(nowMs);

  const phRes = await db.query(
    `SELECT * FROM polling_phases
     WHERE election_id = $1
     ORDER BY phase_number ASC, poll_date ASC NULLS LAST, id ASC;`,
    [election.id]
  );

  const rawPhases = (phRes?.rows || []).filter(
    ph => !INACTIVE_PHASE_STATUSES.has(cleanStr(ph.status).toLowerCase())
  );

  const phaseIds = rawPhases.map(p => p.id).filter(Boolean);
  const junctionAcsByPhase = new Map();
  const junctionPcsByPhase = new Map();

  if (phaseIds.length > 0) {
    try {
      const paRes = await db.query(
        `SELECT phase_id, ac_id FROM polling_phase_acs WHERE phase_id = ANY($1);`,
        [phaseIds]
      );
      for (const row of (paRes?.rows || [])) {
        if (!junctionAcsByPhase.has(row.phase_id)) junctionAcsByPhase.set(row.phase_id, new Set());
        const n = toIntOrNull(row.ac_id);
        if (n !== null) junctionAcsByPhase.get(row.phase_id).add(n);
      }
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }

    try {
      const ppRes = await db.query(
        `SELECT phase_id, pc_id FROM polling_phase_pcs WHERE phase_id = ANY($1);`,
        [phaseIds]
      );
      for (const row of (ppRes?.rows || [])) {
        if (!junctionPcsByPhase.has(row.phase_id)) junctionPcsByPhase.set(row.phase_id, new Set());
        const n = toIntOrNull(row.pc_id);
        if (n !== null) junctionPcsByPhase.get(row.phase_id).add(n);
      }
    } catch (err) {
      if (!isMissingRelationError(err)) throw err;
    }
  }

  const enrichedPhases = rawPhases.map(ph => {
    const acSet = new Set([
      ...parseJsonIdArray(ph.assigned_acs),
      ...(junctionAcsByPhase.get(ph.id) || [])
    ]);
    const pcSet = new Set([
      ...parseJsonIdArray(ph.assigned_pcs),
      ...(junctionPcsByPhase.get(ph.id) || [])
    ]);
    return {
      phase: ph,
      acSet,
      pcSet,
      hasRestrictions: acSet.size > 0 || pcSet.size > 0
    };
  });

  const anyPhaseRestricted = enrichedPhases.some(ep => ep.hasRestrictions);
  const hasConstituencyKey = Boolean(jurisdiction.acId || jurisdiction.pcId);

  let matchedPhases = [];
  if (enrichedPhases.length > 0) {
    if (anyPhaseRestricted && hasConstituencyKey) {
      matchedPhases = enrichedPhases.filter(ep => {
        if (!ep.hasRestrictions) return false;
        if (jurisdiction.acId && ep.acSet.has(Number(jurisdiction.acId))) return true;
        // PC fallback matches when AC-level list wasn't specified or election is Lok Sabha
        if (
          jurisdiction.pcId &&
          ep.pcSet.has(Number(jurisdiction.pcId)) &&
          (ep.acSet.size === 0 || jurisdiction.electionTypeCategory === 'LOK_SABHA')
        ) {
          return true;
        }
        return false;
      });

      // Strictly do NOT fall back to an unrelated constituency's phase!
      if (matchedPhases.length === 0) {
        return {
          constituencyNotCovered: true,
          phase: null,
          milestoneType: null,
          milestoneDate: null,
          startTime: null,
          endTime: null,
          timesAvailable: false,
          remainingSeconds: null,
          eventStatus: 'UNSCHEDULED_FOR_CONSTITUENCY',
          nextEvent: null
        };
      }
    } else if (!anyPhaseRestricted) {
      matchedPhases = enrichedPhases;
    } else {
      // Election phases are constituency-partitioned, but caller scope has no AC/PC key (e.g. admin state-wide overview)
      matchedPhases = enrichedPhases;
    }
  }

  // Evaluate chronological events across matched phases in Asia/Kolkata
  const candidateEvents = [];
  for (const { phase } of matchedPhases) {
    const pollDate = normalizeDateStr(phase.poll_date);
    if (pollDate) {
      const startTimeObj = normalizeTimeValue(phase.start_time || phase.poll_start_time || phase.polling_start_time);
      const endTimeObj = normalizeTimeValue(phase.end_time || phase.poll_end_time || phase.polling_end_time);
      const timesAvailable = Boolean(startTimeObj && endTimeObj);
      const startEpoch = computeIstEpochMs(pollDate, startTimeObj ? startTimeObj.time24 : '00:00:00');
      const endEpoch = computeIstEpochMs(pollDate, endTimeObj ? endTimeObj.time24 : '23:59:59');
      const isUpcomingOrOngoing = endEpoch !== null ? nowMs <= endEpoch : pollDate >= todayIST;

      candidateEvents.push({
        kind: 'PHASE_POLL',
        phase,
        milestoneType: `Phase ${phase.phase_number} Poll Day`,
        milestoneDate: pollDate,
        startTimeObj,
        endTimeObj,
        timesAvailable,
        startEpoch,
        endEpoch,
        isUpcomingOrOngoing,
        eventStatus: cleanStr(phase.status) || 'Scheduled'
      });
    }
  }

  // Choose earliest upcoming/ongoing phase poll for this constituency/scope
  const upcomingPolls = candidateEvents
    .filter(ev => ev.isUpcomingOrOngoing)
    .sort((a, b) => (a.startEpoch ?? 0) - (b.startEpoch ?? 0) || (a.phase.phase_number - b.phase.phase_number));

  if (upcomingPolls.length > 0) {
    const ev = upcomingPolls[0];
    const targetMs = ev.startEpoch ?? computeIstEpochMs(ev.milestoneDate, '00:00:00');
    const remainingSeconds = targetMs !== null ? Math.max(0, Math.floor((targetMs - nowMs) / 1000)) : 0;

      return {
        constituencyNotCovered: false,
        invalidSchedule: false,
        matchedPhases,
        phase: ev.phase,
        milestoneType: ev.milestoneType,
        milestoneDate: ev.milestoneDate,
        startTime: ev.startTimeObj ? ev.startTimeObj.display12 : null,
        endTime: ev.endTimeObj ? ev.endTimeObj.display12 : null,
        timesAvailable: ev.timesAvailable,
        remainingSeconds,
        eventStatus: ev.eventStatus,
        nextEvent: {
          type: ev.milestoneType,
          date: ev.milestoneDate,
          startTime: ev.startTimeObj ? ev.startTimeObj.display12 : null,
          endTime: ev.endTimeObj ? ev.endTimeObj.display12 : null,
          timesAvailable: ev.timesAvailable,
          timezone: CANONICAL_TIMEZONE,
          phaseId: ev.phase.id,
          phaseNumber: ev.phase.phase_number,
          phaseName: cleanStr(ev.phase.phase_name) || `Phase ${ev.phase.phase_number}`
        }
      };
  }

  // If matched constituency phase(s) already polled, evaluate post-poll phase/election statutory milestones
  const lastMatchedPhase = matchedPhases.length > 0 ? matchedPhases[matchedPhases.length - 1].phase : null;
  const statutoryMilestones = [];

  if (matchedPhases.length === 0) {
    // Election without phases: evaluate full statutory sequence
    const elMilestones = [
      { type: 'Model Code of Conduct', date: normalizeDateStr(election.code_of_conduct_date) },
      { type: 'Nomination Opening', date: normalizeDateStr(election.nomination_start_date) },
      { type: 'Nomination Deadline', date: normalizeDateStr(election.nomination_end_date) },
      { type: 'Nomination Scrutiny', date: normalizeDateStr(election.scrutiny_date) },
      { type: 'Withdrawal Deadline', date: normalizeDateStr(election.withdrawal_end_date) },
      { type: 'Polling Start', date: normalizeDateStr(election.polling_start_date) },
      { type: 'Vote Counting', date: normalizeDateStr(election.counting_date) },
      { type: 'Result Declaration', date: normalizeDateStr(election.result_declaration_date) }
    ];
    statutoryMilestones.push(...elMilestones.filter(m => Boolean(m.date)));
  } else {
    // Constituency phase polling already ended -> check phase/election counting and result milestones
    const countingDate = normalizeDateStr(lastMatchedPhase?.counting_date) || normalizeDateStr(election.counting_date);
    const resultDate = normalizeDateStr(election.result_declaration_date);
    if (countingDate) statutoryMilestones.push({ type: 'Vote Counting', date: countingDate });
    if (resultDate) statutoryMilestones.push({ type: 'Result Declaration', date: resultDate });
  }

  const upcomingMilestone = statutoryMilestones
    .filter(m => {
      if (m.type === 'Polling Start') {
        const endT = normalizeTimeValue(election.end_time || election.poll_end_time || election.polling_end_time);
        const endEp = computeIstEpochMs(m.date, endT ? endT.time24 : '23:59:59');
        return endEp !== null ? nowMs <= endEp : m.date >= todayIST;
      }
      return m.date >= todayIST;
    })
    .sort((a, b) => a.date.localeCompare(b.date))[0] || null;

  if (upcomingMilestone) {
    const isPollingMilestone = upcomingMilestone.type === 'Polling Start';
    const startTimeObj = isPollingMilestone
      ? normalizeTimeValue(election.start_time || election.poll_start_time || election.polling_start_time)
      : null;
    const endTimeObj = isPollingMilestone
      ? normalizeTimeValue(election.end_time || election.poll_end_time || election.polling_end_time)
      : null;
    const timesAvailable = Boolean(startTimeObj && endTimeObj);
    const targetMs = computeIstEpochMs(upcomingMilestone.date, startTimeObj ? startTimeObj.time24 : '00:00:00');
    const remainingSeconds = targetMs !== null ? Math.max(0, Math.floor((targetMs - nowMs) / 1000)) : 0;

    return {
      constituencyNotCovered: false,
      invalidSchedule: false,
      matchedPhases,
      phase: lastMatchedPhase,
      milestoneType: upcomingMilestone.type,
      milestoneDate: upcomingMilestone.date,
      startTime: startTimeObj ? startTimeObj.display12 : null,
      endTime: endTimeObj ? endTimeObj.display12 : null,
      timesAvailable,
      remainingSeconds,
      eventStatus: lastMatchedPhase?.status || election.status || 'Scheduled',
      nextEvent: {
        type: upcomingMilestone.type,
        date: upcomingMilestone.date,
        startTime: startTimeObj ? startTimeObj.display12 : null,
        endTime: endTimeObj ? endTimeObj.display12 : null,
        timesAvailable,
        timezone: CANONICAL_TIMEZONE,
        phaseId: lastMatchedPhase?.id || null,
        phaseNumber: lastMatchedPhase?.phase_number ?? null,
        phaseName: cleanStr(lastMatchedPhase?.phase_name) || null
      }
    };
  }

  // All milestones in the past
  const lastDate =
    normalizeDateStr(election.result_declaration_date) ||
    normalizeDateStr(lastMatchedPhase?.counting_date) ||
    normalizeDateStr(election.counting_date) ||
    normalizeDateStr(lastMatchedPhase?.poll_date) ||
    normalizeDateStr(election.polling_start_date);

  return {
    constituencyNotCovered: false,
    invalidSchedule: false,
    matchedPhases,
    phase: lastMatchedPhase,
    milestoneType: 'Election Completed',
    milestoneDate: lastDate,
    startTime: null,
    endTime: null,
    timesAvailable: false,
    remainingSeconds: 0,
    eventStatus: 'COMPLETED',
    nextEvent: lastDate
      ? {
          type: 'Election Completed',
          date: lastDate,
          startTime: null,
          endTime: null,
          timesAvailable: false,
          timezone: CANONICAL_TIMEZONE,
          phaseId: lastMatchedPhase?.id || null,
          phaseNumber: lastMatchedPhase?.phase_number ?? null,
          phaseName: cleanStr(lastMatchedPhase?.phase_name) || null
        }
      : null
  };
}

/**
 * Analyze internal parent dates, phase dates, and parent-vs-phase divergence generically.
 * Never auto-corrects production dates or hardcodes specific election IDs.
 */
export function analyzeScheduleConsistency(election, matchedPhases, eventRes, lifecycle) {
  const warnings = [];
  let hasParentInternalError = false;
  let hasParentPhaseDivergence = false;
  let hasSelectedPhaseInvalidDates = false;

  const pPollStart = normalizeDateStr(election?.polling_start_date);
  const pPollEnd = normalizeDateStr(election?.polling_end_date);
  const pCounting = normalizeDateStr(election?.counting_date);
  const pResult = normalizeDateStr(election?.result_declaration_date);
  const pNomStart = normalizeDateStr(election?.nomination_start_date);
  const pNomEnd = normalizeDateStr(election?.nomination_end_date);
  const pScrutiny = normalizeDateStr(election?.scrutiny_date);
  const pWithdrawal = normalizeDateStr(election?.withdrawal_end_date);

  if (pNomStart && pNomEnd && pNomEnd < pNomStart) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_NOMINATION_RANGE_INVALID',
      message: `Parent election nomination_end_date (${pNomEnd}) precedes nomination_start_date (${pNomStart}).`
    });
  }
  if (pNomEnd && pScrutiny && pScrutiny < pNomEnd) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_SCRUTINY_BEFORE_NOMINATION_END',
      message: `Parent election scrutiny_date (${pScrutiny}) precedes nomination_end_date (${pNomEnd}).`
    });
  }
  if (pScrutiny && pWithdrawal && pWithdrawal < pScrutiny) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_WITHDRAWAL_BEFORE_SCRUTINY',
      message: `Parent election withdrawal_end_date (${pWithdrawal}) precedes scrutiny_date (${pScrutiny}).`
    });
  }
  if (pPollStart && pPollEnd && pPollEnd < pPollStart) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_POLLING_RANGE_INVALID',
      message: `Parent election polling_end_date (${pPollEnd}) precedes polling_start_date (${pPollStart}).`
    });
  }
  if (pPollStart && pCounting && pCounting < pPollStart) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_COUNTING_BEFORE_POLLING',
      message: `Parent election counting_date (${pCounting}) precedes polling_start_date (${pPollStart}).`
    });
  }
  if (pCounting && pResult && pResult < pCounting) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_RESULT_BEFORE_COUNTING',
      message: `Parent election result_declaration_date (${pResult}) precedes counting_date (${pCounting}).`
    });
  }
  if (pPollStart && pResult && pResult < pPollStart) {
    hasParentInternalError = true;
    warnings.push({
      code: 'PARENT_RESULT_BEFORE_POLLING',
      message: `Parent election result_declaration_date (${pResult}) precedes polling_start_date (${pPollStart}).`
    });
  }

  const selectedPhaseId = eventRes?.phase?.id || null;
  for (const ep of (matchedPhases || [])) {
    const ph = ep.phase || ep;
    const isSel = selectedPhaseId && ph.id === selectedPhaseId;
    const phNotif = normalizeDateStr(ph.notification_date);
    const phNomLast = normalizeDateStr(ph.nomination_last_date);
    const phScrutiny = normalizeDateStr(ph.scrutiny_date);
    const phWithdraw = normalizeDateStr(ph.withdrawal_last_date);
    const phPoll = normalizeDateStr(ph.poll_date);
    const phCount = normalizeDateStr(ph.counting_date);

    if (ph.poll_date && !phPoll) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_POLL_DATE_INVALID',
        message: `Phase ${ph.phase_number} poll_date (${ph.poll_date}) is not a valid date.`
      });
    }
    if (phNotif && phNomLast && phNomLast < phNotif) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_NOMINATION_BEFORE_NOTIFICATION',
        message: `Phase ${ph.phase_number} nomination_last_date (${phNomLast}) precedes notification_date (${phNotif}).`
      });
    }
    if (phNomLast && phScrutiny && phScrutiny < phNomLast) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_SCRUTINY_BEFORE_NOMINATION',
        message: `Phase ${ph.phase_number} scrutiny_date (${phScrutiny}) precedes nomination_last_date (${phNomLast}).`
      });
    }
    if (phScrutiny && phWithdraw && phWithdraw < phScrutiny) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_WITHDRAWAL_BEFORE_SCRUTINY',
        message: `Phase ${ph.phase_number} withdrawal_last_date (${phWithdraw}) precedes scrutiny_date (${phScrutiny}).`
      });
    }
    if (phWithdraw && phPoll && phPoll < phWithdraw) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_POLL_BEFORE_WITHDRAWAL',
        message: `Phase ${ph.phase_number} poll_date (${phPoll}) precedes withdrawal_last_date (${phWithdraw}).`
      });
    }
    if (phPoll && phCount && phCount < phPoll) {
      if (isSel) hasSelectedPhaseInvalidDates = true;
      warnings.push({
        code: 'PHASE_COUNTING_BEFORE_POLL',
        message: `Phase ${ph.phase_number} counting_date (${phCount}) precedes poll_date (${phPoll}).`
      });
    }

    // Parent vs Phase divergence
    if (pPollStart && phPoll && phPoll < pPollStart) {
      hasParentPhaseDivergence = true;
      warnings.push({
        code: 'PHASE_POLL_BEFORE_PARENT_START',
        message: `Phase ${ph.phase_number} poll_date (${phPoll}) precedes parent polling_start_date (${pPollStart}).`
      });
    }
    if (pPollEnd && phPoll && phPoll > pPollEnd) {
      hasParentPhaseDivergence = true;
      warnings.push({
        code: 'PHASE_POLL_AFTER_PARENT_END',
        message: `Phase ${ph.phase_number} poll_date (${phPoll}) is after parent polling_end_date (${pPollEnd}).`
      });
    }
    if (pCounting && phCount && phCount !== pCounting) {
      hasParentPhaseDivergence = true;
      warnings.push({
        code: 'PHASE_COUNTING_DIFFERS_FROM_PARENT',
        message: `Phase ${ph.phase_number} counting_date (${phCount}) differs from parent counting_date (${pCounting}).`
      });
    }

    const phStatus = cleanStr(ph.status).toLowerCase();
    if (
      (lifecycle?.lifecycleStatus === 'PROPOSED' || lifecycle?.lifecycleStatus === 'DRAFT') &&
      (phStatus === 'active' || phStatus === 'completed')
    ) {
      hasParentPhaseDivergence = true;
      warnings.push({
        code: 'PHASE_STATUS_AHEAD_OF_PROPOSED_PARENT',
        message: `Phase ${ph.phase_number} status is "${ph.status}" while parent election lifecycle is "${lifecycle.lifecycleStatus}".`
      });
    }
  }

  return {
    consistent: warnings.length === 0,
    hasParentInternalError,
    hasParentPhaseDivergence,
    hasSelectedPhaseInvalidDates,
    warnings,
    summary: warnings.length > 0 ? warnings.map(w => w.message).join(' ') : null
  };
}

function buildJurisdictionSummary(jurisdiction) {
  const parts = [];
  if (jurisdiction.stateName) parts.push(jurisdiction.stateName);
  if (jurisdiction.acName) parts.push(jurisdiction.acName);
  else if (jurisdiction.pcName) parts.push(jurisdiction.pcName);
  else if (jurisdiction.constituencyName) parts.push(jurisdiction.constituencyName);

  return {
    scopeLevel: jurisdiction.scopeLevel,
    label: parts.join(' • ') || 'Authorized Scope',
    stateId: jurisdiction.stateId,
    stateName: jurisdiction.stateName,
    stateCode: jurisdiction.stateCode,
    districtId: jurisdiction.districtId,
    pcId: jurisdiction.pcId,
    pcName: jurisdiction.pcName,
    pcCode: jurisdiction.pcCode,
    acId: jurisdiction.acId,
    acName: jurisdiction.acName,
    acCode: jurisdiction.acCode,
    wardId: jurisdiction.wardId,
    constituencyName: jurisdiction.constituencyName
  };
}

function buildUnavailablePayload({
  unavailableCode,
  unavailableReason,
  election = null,
  lifecycle = null,
  jurisdiction = null,
  scheduleConsistency = null
}) {
  const stateName = election?.state_name || jurisdiction?.stateName || null;
  const stateId = election?.state_id ?? jurisdiction?.stateId ?? null;
  const electionType = election?.et_name || election?.election_type_id || jurisdiction?.electionTypeRaw || null;
  const scopeLabel = stateName
    ? `${stateName}${electionType ? ` (${electionType})` : ''}`
    : jurisdiction?.constituencyName || 'Authorized Scope';

  return {
    available: false,
    unavailableCode: unavailableCode || 'NO_ACTIVE_ELECTION',
    unavailableReason: unavailableReason || 'No authorized election schedule is currently available for your user scope.',
    electionId: election?.id || null,
    electionName: election?.title || null,
    electionType,
    electionYear: election?.election_year ?? null,
    state: stateName,
    stateId,
    scope: scopeLabel,
    jurisdiction: jurisdiction ? buildJurisdictionSummary(jurisdiction) : null,
    phaseId: null,
    phaseName: null,
    phaseNumber: null,
    milestoneType: null,
    milestoneDate: null,
    startTime: null,
    endTime: null,
    timesAvailable: false,
    timezone: CANONICAL_TIMEZONE,
    eventStatus: lifecycle?.publicationStatus === 'UNPUBLISHED_PROPOSED' ? 'PENDING_PUBLICATION' : 'UNAVAILABLE',
    classification: lifecycle?.classification || 'UNAVAILABLE',
    classificationLabel: lifecycle?.classificationLabel || 'Unavailable',
    lifecycleStatus: lifecycle?.lifecycleStatus || null,
    publicationStatus: lifecycle?.publicationStatus || 'UNAVAILABLE',
    scheduleTier: lifecycle?.scheduleTier || 'UNAVAILABLE',
    isOfficialEci: false,
    isProvisionalPlanning: false,
    allowEciMandatoryBadge: false,
    scheduleConsistency: scheduleConsistency || null,
    remainingSeconds: null,
    nextEvent: null
  };
}

/**
 * Resolve complete user-scoped election countdown payload.
 * Returns { httpStatus, success, data } — callers return HTTP 401/403 on auth failures
 * and HTTP 200 `{ success: true, available, data, message }` on authorized/unavailable states.
 */
export async function resolveUserActiveElectionCountdown(db, authUser, options = {}) {
  const nowMs = typeof options.nowMs === 'number' ? options.nowMs : Date.now();

  const scopeCtx = await resolveAuthorizedCountdownScope(db, authUser, options);
  if (!scopeCtx.authorized) {
    return {
      httpStatus: scopeCtx.httpStatus || 403,
      success: false,
      error: scopeCtx.unavailableReason,
      code: scopeCtx.unavailableCode,
      data: buildUnavailablePayload({
        unavailableCode: scopeCtx.unavailableCode,
        unavailableReason: scopeCtx.unavailableReason
      })
    };
  }

  if (scopeCtx.available === false) {
    return {
      httpStatus: 200,
      success: true,
      data: buildUnavailablePayload({
        unavailableCode: scopeCtx.unavailableCode,
        unavailableReason: scopeCtx.unavailableReason
      })
    };
  }

  const jurisdiction = await resolveCanonicalJurisdiction(db, scopeCtx);
  const { selected: election, lifecycle, reason } = await selectMatchingElection(db, jurisdiction, scopeCtx);

  if (!election || !lifecycle) {
    return {
      httpStatus: 200,
      success: true,
      data: buildUnavailablePayload({
        unavailableCode: reason || 'NO_ACTIVE_ELECTION',
        unavailableReason: 'No active election schedule is currently matched to your authorized jurisdiction.',
        jurisdiction
      })
    };
  }

  // Enforce publication/approval policy for drafts/unverified statuses
  if (!lifecycle.eligibleForCountdown) {
    return {
      httpStatus: 200,
      success: true,
      data: buildUnavailablePayload({
        unavailableCode: lifecycle.unavailableCode || 'ELECTION_DRAFT_UNPUBLISHED',
        unavailableReason:
          `Election "${election.title}" (${lifecycle.lifecycleStatus}) is not eligible or approved for countdown display.`,
        election,
        lifecycle,
        jurisdiction
      })
    };
  }

  const eventRes = await resolvePhaseAndNextEvent(db, election, jurisdiction, nowMs);
  if (eventRes.constituencyNotCovered) {
    return {
      httpStatus: 200,
      success: true,
      data: buildUnavailablePayload({
        unavailableCode: 'CONSTITUENCY_NOT_IN_PHASE',
        unavailableReason: `Your constituency (${jurisdiction.acName || jurisdiction.pcName || 'assigned seat'}) is not mapped to any polling phase in "${election.title}".`,
        election,
        lifecycle,
        jurisdiction
      })
    };
  }

  const consistency = analyzeScheduleConsistency(election, eventRes.matchedPhases, eventRes, lifecycle);

  // If the selected phase's own chronology is broken, or an unphased election has invalid parent chronology for the event,
  // refuse to present an invalid schedule as a verified countdown.
  if (
    consistency.hasSelectedPhaseInvalidDates ||
    ((!eventRes.matchedPhases || eventRes.matchedPhases.length === 0) && consistency.hasParentInternalError)
  ) {
    return {
      httpStatus: 200,
      success: true,
      data: buildUnavailablePayload({
        unavailableCode: 'INVALID_ELECTION_SCHEDULE',
        unavailableReason: `Schedule dates for "${election.title}" contain chronological inconsistencies and cannot be verified (${consistency.summary}).`,
        election,
        lifecycle: {
          ...lifecycle,
          isOfficialEci: false,
          allowEciMandatoryBadge: false
        },
        jurisdiction,
        scheduleConsistency: consistency
      })
    };
  }

  // Requirement I: Invalid or inconsistent schedules MUST NEVER be presented as verified official events
  let effectiveLifecycle = { ...lifecycle };
  if (!consistency.consistent && effectiveLifecycle.isOfficialEci) {
    effectiveLifecycle = {
      ...effectiveLifecycle,
      classification: 'ELECTION_PLANNING_COUNTDOWN',
      classificationLabel: 'Provisional — Schedule Verification Pending',
      publicationStatus: 'INCONSISTENT_SCHEDULE_UNVERIFIED',
      scheduleTier: 'UNVERIFIED_PLANNING',
      displayCategory: 'PROPOSED_PLANNING',
      isOfficialEci: false,
      isProvisionalPlanning: true,
      allowEciMandatoryBadge: false
    };
  }

  const electionTypeDisplay = election.et_name || election.election_type_id || jurisdiction.electionTypeRaw || 'Election';
  const stateDisplay = election.state_name || jurisdiction.stateName || (jurisdiction.electionTypeCategory === 'LOK_SABHA' ? 'National' : null);
  const scopeLabel = stateDisplay ? `${stateDisplay} (${electionTypeDisplay})` : 'National Scope';

  return {
    httpStatus: 200,
    success: true,
    data: {
      available: true,
      unavailableReason: null,
      unavailableCode: null,
      electionId: election.id,
      electionName: election.title,
      electionType: electionTypeDisplay,
      electionYear: election.election_year ?? null,
      state: stateDisplay,
      stateId: election.state_id ?? jurisdiction.stateId ?? null,
      scope: scopeLabel,
      jurisdiction: buildJurisdictionSummary(jurisdiction),
      phaseId: eventRes.phase?.id || null,
      phaseName: eventRes.phase ? (cleanStr(eventRes.phase.phase_name) || `Phase ${eventRes.phase.phase_number}`) : null,
      phaseNumber: eventRes.phase?.phase_number ?? null,
      milestoneType: eventRes.milestoneType,
      milestoneDate: eventRes.milestoneDate,
      startTime: eventRes.startTime,
      endTime: eventRes.endTime,
      timesAvailable: eventRes.timesAvailable,
      timezone: CANONICAL_TIMEZONE,
      eventStatus: eventRes.eventStatus,
      classification: effectiveLifecycle.classification,
      classificationLabel: effectiveLifecycle.classificationLabel,
      lifecycleStatus: effectiveLifecycle.lifecycleStatus,
      publicationStatus: effectiveLifecycle.publicationStatus,
      scheduleTier: effectiveLifecycle.scheduleTier,
      isOfficialEci: effectiveLifecycle.isOfficialEci,
      isProvisionalPlanning: effectiveLifecycle.isProvisionalPlanning,
      allowEciMandatoryBadge: effectiveLifecycle.allowEciMandatoryBadge,
      scheduleConsistency: consistency,
      remainingSeconds: eventRes.remainingSeconds,
      nextEvent: eventRes.nextEvent,
      // Backward compatibility alias
      status: effectiveLifecycle.lifecycleStatus
    }
  };
}
