// src/server/cmScopeAuth.js
// Strict Campaign Manager Active-Assignment, Campaign, and Operational Scope Authorization
// Fail-closed shared helper for taskEvidenceRoutes, campaignGovernanceRoutes, coreTaskRoutes, and volunteerDashboardRoutes.

import { isSuperAdmin, isOwnCandidate, resolveCanonicalCandidateId } from './authMiddleware.js';
import { resolveCanonicalCandidate } from './canonicalCandidateResolver.js';

const ACTIVE_STATUS_SET = new Set(['active', 'approved']);
const APEX_SCOPE_TYPES = new Set([
  'pc_apex',
  'parliamentary_constituency',
  'constituency',
  'constituency scope',
  'pc',
  'ac',
  'assembly_segment'
]);

function cleanStr(val) {
  return val === null || val === undefined ? '' : String(val).trim();
}

export function isAssignmentRecordActive(asg) {
  if (!asg || typeof asg !== 'object') return false;
  if (asg.is_active !== true) return false;
  const st = cleanStr(asg.status).toLowerCase();
  return ACTIVE_STATUS_SET.has(st);
}

/**
 * Resolves verified canonical candidate aliases using deterministic rules + DB lookup (if available).
 */
export async function candidatesEquivalent(pool, candA, candB) {
  const a = cleanStr(candA);
  const b = cleanStr(candB);
  if (!a || !b) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;

  const canA = resolveCanonicalCandidateId(a);
  const canB = resolveCanonicalCandidateId(b);
  if (canA && canB && canA.toLowerCase() === canB.toLowerCase()) {
    return true;
  }

  // Handle canonical bare suffix equivalence across usr_cand_ / cand_ prefixes (e.g. cand_123 vs usr_cand_123 vs 123)
  const stripCandPrefix = (val) => val.toLowerCase().replace(/^(usr[-_])?cand[-_]/, '');
  const strippedA = stripCandPrefix(a);
  const strippedB = stripCandPrefix(b);
  if (strippedA && strippedB && strippedA === strippedB && a.toLowerCase().includes(strippedA) && (a.toLowerCase().includes('cand') || b.toLowerCase().includes('cand'))) {
    // Preserve strict separation between distinct IDs like usr-cand-101 vs cand-101 unless resolved in DB
    const isShortNumeric = /^\d{1,5}$/.test(strippedA);
    if (!isShortNumeric) {
      return true;
    }
  }

  if (pool && typeof pool.query === 'function') {
    try {
      const [resA, resB] = await Promise.all([
        resolveCanonicalCandidate(pool, a).catch(() => null),
        resolveCanonicalCandidate(pool, b).catch(() => null)
      ]);
      const setA = new Set([a.toLowerCase(), ...(resA?.allIdentifiers || []).map(x => String(x).toLowerCase())]);
      const setB = new Set([b.toLowerCase(), ...(resB?.allIdentifiers || []).map(x => String(x).toLowerCase())]);
      for (const id of setA) {
        if (setB.has(id)) return true;
      }
    } catch (_) {}
  }

  return false;
}

/**
 * Checks if an active assignment's campaign matches a task's campaign.
 */
export async function campaignScopeMatches(pool, asg, taskCampRaw) {
  const asgCamp = cleanStr(asg?.campaign_id);
  const taskCamp = cleanStr(taskCampRaw);
  const asgCand = cleanStr(asg?.candidate_id);

  // If task has no campaign constraint, candidate + assignment + operational scope govern
  if (!taskCamp) return true;

  // Direct exact match
  if (asgCamp && asgCamp.toLowerCase() === taskCamp.toLowerCase()) {
    return true;
  }

  // Check campaigns table if available for numeric id <-> campaign_code mapping
  if (pool && typeof pool.query === 'function') {
    try {
      const campRes = await pool.query(
        `SELECT id, candidate_id, campaign_code FROM campaigns
         WHERE CAST(id AS TEXT) = $1 OR LOWER(COALESCE(campaign_code, '')) = LOWER($1)
            OR ($2 <> '' AND (CAST(id AS TEXT) = $2 OR LOWER(COALESCE(campaign_code, '')) = LOWER($2)));`,
        [taskCamp, asgCamp]
      );
      const rows = campRes?.rows || [];
      if (rows.length > 0) {
        if (asgCamp) {
          const taskCampRow = rows.find(r => String(r.id) === taskCamp || cleanStr(r.campaign_code).toLowerCase() === taskCamp.toLowerCase());
          const asgCampRow = rows.find(r => String(r.id) === asgCamp || cleanStr(r.campaign_code).toLowerCase() === asgCamp.toLowerCase());
          if (taskCampRow && asgCampRow) {
            return String(taskCampRow.id) === String(asgCampRow.id);
          }
          // Both set explicitly, did not resolve to same campaign
          return false;
        } else {
          // Legacy assignment without campaign_id: verify task's campaign belongs to assignment's candidate
          const taskCampRow = rows.find(r => String(r.id) === taskCamp || cleanStr(r.campaign_code).toLowerCase() === taskCamp.toLowerCase());
          if (taskCampRow && taskCampRow.candidate_id) {
            return await candidatesEquivalent(pool, asgCand, taskCampRow.candidate_id);
          }
        }
      }
    } catch (_) {}
  }

  // If assignment specifies an explicit campaign_id that didn't match taskCamp -> fail closed!
  if (asgCamp) {
    return false;
  }

  // Legacy assignment (asg.campaign_id IS NULL): accept canonical `camp-<candidate>` aliases belonging to the assignment's candidate
  const lowerTaskCamp = taskCamp.toLowerCase();
  if (lowerTaskCamp.startsWith('camp-') || lowerTaskCamp.startsWith('cmp-')) {
    const campCandPart = lowerTaskCamp.replace(/^(camp|cmp)-/, '');
    return await candidatesEquivalent(pool, asgCand, campCandPart);
  }

  return true;
}

/**
 * Extracts integer numbers (including ranges like "12-18" or "01 to 45") after a domain keyword.
 */
function extractScopedNumbers(text, keywordRe) {
  const nums = new Set();
  if (!text) return nums;
  const s = String(text);

  // Range pattern: e.g. "Wards 12-18" or "Booths 01 to 45"
  const rangeRe = new RegExp(`${keywordRe.source}\\s*#?\\s*0*(\\d+)\\s*(?:-|to|–)\\s*#?\\s*0*(\\d+)`, 'gi');
  let m;
  while ((m = rangeRe.exec(s)) !== null) {
    const start = parseInt(m[1], 10);
    const end = parseInt(m[2], 10);
    if (Number.isFinite(start) && Number.isFinite(end) && end >= start && end - start <= 500) {
      for (let i = start; i <= end; i++) nums.add(i);
    }
  }

  // List / single pattern: e.g. "Ward #01", "Ward 5", "Booths 1, 2, & 3"
  const listRe = new RegExp(`${keywordRe.source}\\s*#?\\s*([0-9,\\s&and]+)`, 'gi');
  while ((m = listRe.exec(s)) !== null) {
    const matches = m[1].match(/\d+/g) || [];
    for (const n of matches) {
      nums.add(parseInt(n, 10));
    }
  }

  return nums;
}

const NON_BOOTH_SCOPE_TOKENS = new Set([
  'PC_APEX',
  'ASSEMBLY_SEGMENT',
  'ZONE_CLUSTER',
  'CONSTITUENCY_SCOPE',
  'VIDHAN_SABHA',
  'LOK_SABHA',
  'GRAM_PANCHAYAT',
  'ZILLA_PARISHAD',
  'MUNICIPAL_WARD',
  'PLATFORM_WIDE'
]);

function extractBoothCodes(text) {
  const codes = new Set();
  if (!text) return codes;
  const s = String(text).toUpperCase();
  const codeRe = /\b(?:BTH|BOOTH)[-_][A-Z0-9]+(?:[-_][A-Z0-9]+)*\b/g;
  let m;
  while ((m = codeRe.exec(s)) !== null) {
    if (!NON_BOOTH_SCOPE_TOKENS.has(m[0])) {
      codes.add(m[0]);
    }
  }
  return codes;
}

function extractZoneTokens(text) {
  const zones = new Set();
  if (!text) return zones;
  const s = String(text).toLowerCase();
  const dirRe = /\b(north|south|east|west|central|rural|urban)\s+(?:zone|sector|cluster)\b/gi;
  let m;
  while ((m = dirRe.exec(s)) !== null) {
    zones.add(`${m[1].toLowerCase()} zone`);
  }
  const numZoneRe = /\b(?:zone|sector)\s*#?\s*0*([a-z0-9]+)\b/gi;
  while ((m = numZoneRe.exec(s)) !== null) {
    zones.add(`zone ${m[1].toLowerCase()}`);
  }
  return zones;
}

function setsIntersect(setA, setB) {
  for (const v of setA) {
    if (setB.has(v)) return true;
  }
  return false;
}

/**
 * Classifies an active assignment's true operational granularity:
 * PC | AC | WARD | BOOTH | ZONE | ZONE_UNSPECIFIED
 */
export function classifyAssignmentScope(asg) {
  if (!asg || typeof asg !== 'object') return 'UNMAPPED';
  const rawScope = cleanStr(asg.operational_scope).toLowerCase();
  const rawLabel = cleanStr(asg.operational_scope_label).toLowerCase();
  const rawDetails = cleanStr(asg.operational_scope_details);
  const combined = [rawScope, rawLabel, rawDetails].filter(Boolean).join(' • ');

  const wards = extractScopedNumbers(combined, /\bwards?\b/);
  const booths = extractScopedNumbers(combined, /\bbooths?\b/);
  const boothCodes = extractBoothCodes(combined);
  const zones = extractZoneTokens(combined);

  if (booths.size > 0 || boothCodes.size > 0 || rawScope.includes('booth') || rawLabel.includes('booth')) {
    return 'BOOTH';
  }
  if (wards.size > 0 || rawScope.includes('ward') || rawLabel.includes('ward')) {
    return 'WARD';
  }
  if (zones.size > 0 || rawScope.includes('zone')) {
    return zones.size > 0 ? 'ZONE' : 'ZONE_UNSPECIFIED';
  }
  if (rawLabel.includes('zone') || rawScope.includes('zone')) {
    return 'ZONE_UNSPECIFIED';
  }
  if (rawScope === 'pc_apex' || rawScope === 'parliamentary_constituency' || rawScope === 'pc' || rawLabel === 'pc') {
    return 'PC';
  }
  if (
    rawScope === 'assembly_segment' ||
    rawScope === 'ac' ||
    rawScope === 'constituency' ||
    rawScope === 'constituency scope' ||
    rawLabel === 'ac' ||
    (!rawScope && !rawLabel && !rawDetails)
  ) {
    return 'AC';
  }
  return 'ZONE_UNSPECIFIED';
}

/**
 * Compares assignment operational scope vs task operational scope / ward / booth / zone / location.
 */
export function operationalScopeCoversTask(asg, task) {
  const rawScope = cleanStr(asg?.operational_scope);
  const rawLabel = cleanStr(asg?.operational_scope_label);
  const rawDetails = cleanStr(asg?.operational_scope_details);
  const asgConst = cleanStr(asg?.constituency_name);

  const combinedAsgText = [rawScope, rawLabel, rawDetails].filter(Boolean).join(' • ');
  const asgWards = extractScopedNumbers(combinedAsgText, /\bwards?\b/);
  const asgBooths = extractScopedNumbers(combinedAsgText, /\bbooths?\b/);
  const asgBoothCodes = extractBoothCodes(combinedAsgText);
  const asgZones = extractZoneTokens(combinedAsgText);

  const lowerScope = rawScope.toLowerCase();
  const lowerLabel = rawLabel.toLowerCase();
  const scopeClass = classifyAssignmentScope(asg);

  const hasSubRestrictions =
    asgWards.size > 0 ||
    asgBooths.size > 0 ||
    asgBoothCodes.size > 0 ||
    asgZones.size > 0 ||
    lowerScope.includes('ward') ||
    lowerScope.includes('booth') ||
    lowerScope.includes('zone') ||
    lowerLabel.includes('ward') ||
    lowerLabel.includes('booth') ||
    lowerLabel.includes('zone');

  const isPureApex =
    (!rawScope && !rawLabel && !rawDetails) ||
    (APEX_SCOPE_TYPES.has(lowerScope) && !hasSubRestrictions);

  const taskScopeText = [
    cleanStr(task?.operational_scope),
    cleanStr(task?.ward),
    cleanStr(task?.zone),
    cleanStr(task?.assigned_booth),
    cleanStr(task?.booth_code),
    cleanStr(task?.ac_name),
    cleanStr(task?.location)
  ].filter(Boolean).join(' • ');

  // Constituency / AC contradiction check even for apex managers
  if (asgConst && task?.ac_name) {
    const cleanAc = cleanStr(task.ac_name).toLowerCase().replace(/\s*\(.*?\)/g, '').trim();
    const cleanConst = asgConst.toLowerCase().replace(/\s*\(.*?\)/g, '').trim();
    if (cleanAc.length > 3 && cleanConst.length > 3 && !cleanConst.includes(cleanAc) && !cleanAc.includes(cleanConst)) {
      return false;
    }
  }

  if (isPureApex) {
    return true;
  }

  if (scopeClass === 'ZONE_UNSPECIFIED') {
    return false;
  }

  // Narrow / AC-bounded / Ward / Booth / Zone assignment
  if (!taskScopeText) {
    if (lowerScope === 'assembly_segment' && !hasSubRestrictions) {
      return true;
    }
    return false;
  }

  const taskWards = extractScopedNumbers(taskScopeText, /\bwards?\b/);
  const taskBooths = extractScopedNumbers(taskScopeText, /\bbooths?\b/);
  const taskBoothCodes = extractBoothCodes(taskScopeText);
  const taskZones = extractZoneTokens(taskScopeText);

  // 1. Booth code / booth number restriction enforcement (most granular)
  if (asgBoothCodes.size > 0) {
    if (taskBoothCodes.size > 0) {
      if (!setsIntersect(asgBoothCodes, taskBoothCodes)) return false;
    } else if (asgBooths.size > 0 && taskBooths.size > 0) {
      if (!setsIntersect(asgBooths, taskBooths)) return false;
    } else {
      return false;
    }
  }

  // 2. Ward restriction enforcement
  if (asgWards.size > 0) {
    if (taskWards.size > 0) {
      if (!setsIntersect(asgWards, taskWards)) return false;
    } else if ((asgBooths.size > 0 && taskBooths.size > 0) || (asgBoothCodes.size > 0 && taskBoothCodes.size > 0)) {
      if (asgBoothCodes.size > 0 && taskBoothCodes.size > 0 && !setsIntersect(asgBoothCodes, taskBoothCodes)) return false;
      if (asgBooths.size > 0 && taskBooths.size > 0 && !setsIntersect(asgBooths, taskBooths)) return false;
    } else {
      return false;
    }
  }

  // 3. Numeric booth restriction enforcement
  if (asgBooths.size > 0 && taskBooths.size > 0) {
    if (!setsIntersect(asgBooths, taskBooths)) return false;
  } else if (asgBooths.size > 0 && asgWards.size === 0 && asgBoothCodes.size === 0 && lowerScope.includes('booth') && taskBooths.size === 0) {
    return false;
  }

  // 4. Zone restriction enforcement
  if (asgZones.size > 0 && taskZones.size > 0) {
    if (!setsIntersect(asgZones, taskZones)) return false;
  } else if (asgZones.size > 0 && taskZones.size === 0 && asgWards.size === 0) {
    return false;
  }

  // 5. Explicit custom non-standard scope string comparison (e.g. "sector_alpha" vs "sector_beta")
  if (
    rawScope &&
    !APEX_SCOPE_TYPES.has(lowerScope) &&
    asgWards.size === 0 &&
    asgBooths.size === 0 &&
    asgBoothCodes.size === 0 &&
    asgZones.size === 0
  ) {
    const taskLower = taskScopeText.toLowerCase();
    const labelTarget = (rawLabel || rawScope).toLowerCase().trim();
    if (labelTarget && !taskLower.includes(labelTarget) && !taskLower.includes(lowerScope)) {
      return false;
    }
  }

  return true;
}

/**
 * Resolves strict Campaign Manager identities and ONLY verified active assignments
 * from PostgreSQL. Propagates SQL errors cleanly (never turns SQL failures into 403).
 */
export async function resolveStrictManagerContext(pool, user) {
  const sessionEmail = cleanStr(user?.email).toLowerCase();
  const candidateIds = Array.from(new Set([
    user?.dbId,
    user?.id,
    user?.userId,
    user?.userCode,
    user?.managerId
  ].filter(v => v !== null && v !== undefined && String(v).trim() !== '').map(v => String(v).trim())));

  let dbUser = null;
  if (candidateIds.length > 0 || sessionEmail) {
    const uRes = await pool.query(
      `SELECT id, name, email, phone, role, status, user_code, assigned_candidate_id, assigned_candidate_name, constituency_name
       FROM users
       WHERE (CAST(id AS TEXT) = ANY($1) OR COALESCE(user_code, '') = ANY($1) OR ($2 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $2))
       LIMIT 1;`,
      [candidateIds, sessionEmail]
    );
    dbUser = uRes?.rows?.[0] || null;
  }

  const expandedIds = Array.from(new Set([
    ...candidateIds,
    dbUser?.id !== undefined && dbUser?.id !== null ? String(dbUser.id) : null,
    dbUser?.user_code ? String(dbUser.user_code) : null
  ].filter(Boolean)));

  const scalarId1 = cleanStr(dbUser?.id ?? user?.dbId ?? user?.id ?? user?.userId ?? '');
  const scalarId2 = cleanStr(dbUser?.user_code ?? user?.userCode ?? user?.userId ?? '');
  const cmRes = await pool.query(
    `SELECT id, name, email, primary_designation, status, is_active, candidate_id, campaign_id
     FROM campaign_managers
     WHERE CAST(id AS TEXT) = $1
        OR ($2 <> '' AND CAST(id AS TEXT) = $2)
        OR ($3 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $3);`,
    [scalarId1, scalarId2, sessionEmail]
  );
  const cmRows = cmRes?.rows || [];

  // Filter out explicitly inactive/revoked/invited/suspended campaign_manager records
  const activeCmRows = cmRows.filter(r => {
    if (r.is_active === false) return false;
    const st = cleanStr(r.status || 'active').toLowerCase();
    return ACTIVE_STATUS_SET.has(st);
  });

  if (cmRows.length > 0 && activeCmRows.length === 0) {
    return {
      dbUser,
      cmRows,
      cmRecord: cmRows[0],
      managerAccountDisabled: true,
      possibleManagerIds: [],
      activeAssignments: [],
      ownedAssignmentIds: [],
      ownedCandidateIds: []
    };
  }

  // Also include scoped_team_members identity (tm-*.id / member_id) for subordinates linked via team member row ID
  let tmIds = [];
  try {
    const cmIdList = activeCmRows.map(r => cleanStr(r.id)).filter(Boolean);
    const tmRes = await pool.query(
      `SELECT id, member_id
       FROM scoped_team_members
       WHERE ($1 <> '' AND email IS NOT NULL AND LOWER(TRIM(email)) = $1)
          OR member_id = ANY($2::text[])
          OR CAST(id AS TEXT) = ANY($2::text[]);`,
      [sessionEmail, Array.from(new Set([...expandedIds, ...cmIdList]))]
    );
    for (const r of (tmRes?.rows || [])) {
      if (r.id) tmIds.push(cleanStr(r.id));
      if (r.member_id) tmIds.push(cleanStr(r.member_id));
    }
  } catch (_) {}

  const mgrIds = Array.from(new Set([
    ...expandedIds,
    ...activeCmRows.map(r => cleanStr(r.id)).filter(Boolean),
    ...tmIds
  ]));

  // Query ONLY valid columns on campaign_manager_assignments (NEVER reference email column!)
  // Require BOTH is_active = true AND status IN ('active', 'approved')
  let activeAssignments = [];
  if (mgrIds.length > 0) {
    const asgRes = await pool.query(
      `SELECT *
       FROM campaign_manager_assignments
       WHERE manager_id = ANY($1)
         AND is_active = true
         AND LOWER(COALESCE(status, '')) IN ('active', 'approved')
       ORDER BY created_at DESC;`,
      [mgrIds]
    );
    activeAssignments = (asgRes?.rows || []).filter(isAssignmentRecordActive);
  }

  const ownedAssignmentIds = Array.from(new Set(activeAssignments.map(a => String(a.id)).filter(Boolean)));
  const ownedCandidateIds = Array.from(new Set(activeAssignments.map(a => cleanStr(a.candidate_id)).filter(Boolean)));

  return {
    dbUser,
    cmRows,
    cmRecord: activeCmRows[0] || cmRows[0] || null,
    managerAccountDisabled: false,
    possibleManagerIds: mgrIds,
    activeAssignments,
    ownedAssignmentIds,
    ownedCandidateIds
  };
}

/**
 * Authorizes a Campaign Manager against a specific task row (from `tasks` or `scoped_tasks`).
 * Enforces:
 * 1. Active manager account & non-empty active assignment list
 * 2. Matching candidate_id on task vs active assignment
 * 3. Matching campaign_id (when present)
 * 4. Operational scope containment (ward / zone / booth / AC / PC)
 * 5. Assignment / manager ownership binding (no manager_id shortcut without active scoped assignment)
 */
export async function authorizeCampaignManagerForTask(pool, user, taskEntry, options = {}) {
  const { requireExplicitTaskBinding = (taskEntry?.source === 'scoped_tasks') } = options;
  const task = taskEntry?.row || taskEntry;

  if (!task) {
    return { authorized: false, status: 404, code: 'TASK_NOT_FOUND', reason: 'Task not found' };
  }

  const taskCandId = cleanStr(task.candidate_id || task.candidateId);
  if (!taskCandId) {
    return { authorized: false, status: 403, code: 'FORBIDDEN_CANDIDATE_ACCESS', reason: 'Task has no candidate scope attached' };
  }

  const mgrCtx = await resolveStrictManagerContext(pool, user);
  if (mgrCtx.managerAccountDisabled) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_MANAGER_INACTIVE',
      reason: 'Campaign Manager account is inactive or suspended'
    };
  }

  if (mgrCtx.activeAssignments.length === 0) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_NO_ACTIVE_ASSIGNMENT',
      reason: 'Campaign Manager has no active verified assignment'
    };
  }

  const taskAsgId = cleanStr(task.assignment_id || task.assignmentId);
  const taskMgrId = cleanStr(task.manager_id || task.assigned_manager_id || task.managerId);
  const taskCampId = cleanStr(task.campaign_id_str || task.campaign_id || task.campaignId);

  // If task specifies a manager_id, it must belong to this authenticated manager
  if (taskMgrId && !mgrCtx.possibleManagerIds.includes(taskMgrId)) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_TASK_ACCESS',
      reason: 'Task is assigned to another Campaign Manager'
    };
  }

  // On scoped_tasks (or when required), tasks without both assignment_id and manager_id cannot be claimed by CMs
  if (requireExplicitTaskBinding && !taskAsgId && !taskMgrId) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_TASK_ACCESS',
      reason: 'Scoped task has no active manager or assignment binding'
    };
  }

  let failureReason = 'Campaign Manager is not actively assigned to this task\'s candidate, campaign, or operational scope';

  for (const asg of mgrCtx.activeAssignments) {
    if (!isAssignmentRecordActive(asg)) continue;

    // 1. Candidate check via assignment
    const candOk = await candidatesEquivalent(pool, asg.candidate_id, taskCandId);
    if (!candOk) continue;

    // 2. Assignment ID binding (when task has assignment_id, must match THIS active assignment)
    if (taskAsgId && String(asg.id).trim() !== taskAsgId) {
      failureReason = 'Campaign Manager is not assigned to this task assignment';
      continue;
    }

    // 3. Campaign check
    const campOk = await campaignScopeMatches(pool, asg, taskCampId);
    if (!campOk) {
      failureReason = 'Task is outside Campaign Manager\'s assigned campaign scope';
      continue;
    }

    // 4. Operational scope check
    if (!operationalScopeCoversTask(asg, task)) {
      failureReason = 'Task is outside Campaign Manager\'s assigned operational scope';
      continue;
    }

    // 5. For `tasks` without explicit assignment_id/manager_id, ensure task isn't assigned to a volunteer under a different manager
    if (taskEntry?.source === 'tasks' && !taskAsgId && !taskMgrId) {
      const volKey = cleanStr(task.volunteer_id || task.assigned_to_id);
      if (volKey && pool && typeof pool.query === 'function') {
        try {
          const vRes = await pool.query(
            `SELECT manager_id, reporting_manager_id FROM volunteers WHERE CAST(id AS TEXT) = $1 OR volunteer_code = $1 OR user_id = $1 LIMIT 1;`,
            [volKey]
          );
          const vr = vRes?.rows?.[0];
          const vMgr = cleanStr(vr?.manager_id || vr?.reporting_manager_id);
          if (vMgr && !mgrCtx.possibleManagerIds.includes(vMgr)) {
            failureReason = 'Volunteer assignee reports to a different Campaign Manager';
            continue;
          }
        } catch (_) {}
      }
    }

    return { authorized: true, assignment: asg, mgrCtx };
  }

  return {
    authorized: false,
    status: 403,
    code: 'FORBIDDEN_TASK_ACCESS',
    reason: failureReason
  };
}

/**
 * Authorizes an Admin (`role === 'admin'` or `'party_admin'`) against a candidate/task boundary.
 * Admins do NOT have Super Admin global bypass; they must have an explicit candidate scope
 * and match the target task's candidate_id.
 */
export async function authorizeAdminForTask(pool, user, task) {
  if (!user) {
    return { authorized: false, status: 401, code: 'UNAUTHORIZED', reason: 'Authentication required' };
  }
  if (isSuperAdmin(user)) {
    return { authorized: true };
  }
  const taskCandId = cleanStr(task?.candidate_id || task?.candidateId);
  const adminCandId = cleanStr(user.candidateId || user.assignedCandidateId);
  if (!adminCandId) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_CANDIDATE_CONTEXT',
      reason: 'Admin lacks an authorized candidate scope'
    };
  }
  if (!taskCandId) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_CANDIDATE_ACCESS',
      reason: 'Task has no candidate scope attached'
    };
  }
  const candOk = isOwnCandidate(user, taskCandId) || await candidatesEquivalent(pool, adminCandId, taskCandId);
  if (!candOk) {
    return {
      authorized: false,
      status: 403,
      code: 'FORBIDDEN_CANDIDATE_ACCESS',
      reason: 'Admin is not authorized for another candidate\'s task'
    };
  }
  return { authorized: true };
}

/**
 * Builds transparent 4-stage Campaign Manager assignment & scope verification breakdown.
 */
export function buildAssignmentVerificationSummary(mgrCtx, authScope, counts = {}) {
  const activeAsgs = Array.isArray(mgrCtx?.activeAssignments) ? mgrCtx.activeAssignments : (Array.isArray(authScope?.activeAssignments) ? authScope.activeAssignments : []);
  const primaryAsg = activeAsgs[0] || null;
  const managerDisabled = Boolean(mgrCtx?.managerAccountDisabled);
  const assignmentIdentityVerified = !managerDisabled && activeAsgs.length > 0;
  const scopeLevel = authScope?.scopeLevel || (primaryAsg ? classifyAssignmentScope(primaryAsg) : 'UNMAPPED');
  const requiresVerification = Boolean(authScope?.requiresVerification);
  const hasScopeConflict = Boolean(authScope?.hasScopeConflict);
  const assignmentScopeVerified = assignmentIdentityVerified && !requiresVerification && !hasScopeConflict && scopeLevel !== 'UNMAPPED';

  const boothsCount = counts.boothsCount !== undefined && counts.boothsCount !== null ? Number(counts.boothsCount) : null;
  const wardsCount = counts.wardsCount !== undefined && counts.wardsCount !== null ? Number(counts.wardsCount) : null;
  const teamCount = counts.teamCount !== undefined && counts.teamCount !== null ? Number(counts.teamCount) : null;
  const tasksCount = counts.tasksCount !== undefined && counts.tasksCount !== null ? Number(counts.tasksCount) : null;
  const canvassLogsCount = counts.canvassLogsCount !== undefined && counts.canvassLogsCount !== null ? Number(counts.canvassLogsCount) : null;

  const operationalDataAvailable = Boolean(
    (boothsCount || 0) > 0 ||
    (wardsCount || 0) > 0 ||
    (teamCount || 0) > 0 ||
    (tasksCount || 0) > 0 ||
    (canvassLogsCount || 0) > 0
  );

  let status = 'VERIFIED';
  let reason = 'Active assignment identity, constituency scope, and operational granularity verified.';
  if (managerDisabled) {
    status = 'INACTIVE';
    reason = 'Campaign Manager account is inactive or disabled.';
  } else if (!assignmentIdentityVerified) {
    status = 'NO_ACTIVE_ASSIGNMENT';
    reason = 'No active verified record found in campaign_manager_assignments.';
  } else if (hasScopeConflict) {
    status = 'CONFLICT';
    reason = authScope?.unmappedReason || 'Cross-table constituency conflict detected on assigned candidate.';
  } else if (!assignmentScopeVerified) {
    status = 'UNMAPPED';
    reason = authScope?.unmappedReason || 'Assigned constituency or candidate lacks verified Universal Electoral Data Hub foreign key.';
  } else if (scopeLevel === 'ZONE_UNSPECIFIED') {
    status = 'ZONE_UNSPECIFIED';
    reason = `Assignment identity and candidate constituency (${authScope?.scopeName || primaryAsg?.constituency_name || 'AC'}) verified, but Zone sub-scope ("${primaryAsg?.operational_scope_details || primaryAsg?.operational_scope_label || 'unspecified'}") specifies no explicit ward/booth/zone geography. Fail-closed: 0 booths/wards exposed.`;
  } else if (!operationalDataAvailable) {
    status = 'NO_SCOPED_RECORDS';
    reason = `Assignment and geographic scope (${scopeLevel}) verified, with 0 operational booth/ward/team records found inside this scope.`;
  }

  return {
    assignmentIdentityVerified,
    assignmentScopeVerified,
    geographicSubScopeSpecified: !['UNMAPPED', 'ZONE_UNSPECIFIED'].includes(scopeLevel),
    scopeGranularity: scopeLevel,
    assignmentId: primaryAsg?.id || null,
    managerId: primaryAsg?.manager_id || mgrCtx?.cmRecord?.id || null,
    operationalScopeRaw: primaryAsg?.operational_scope || null,
    operationalScopeLabel: primaryAsg?.operational_scope_label || null,
    operationalScopeDetails: primaryAsg?.operational_scope_details || null,
    scopedBoothRecordsFound: assignmentScopeVerified ? boothsCount : null,
    scopedWardRecordsFound: assignmentScopeVerified ? wardsCount : null,
    scopedTeamRecordsFound: assignmentScopeVerified ? teamCount : null,
    operationalDataAvailable,
    status,
    reason
  };
}

