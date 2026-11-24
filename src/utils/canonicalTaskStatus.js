/**
 * VOTERISE — Canonical Task Status Model, Overdue Detection & Role-Aware Transition Utility
 * Authoritative single source of truth for the 9 official canonical task statuses across backend and frontend.
 */

export const CANONICAL_TASK_STATUSES = [
  'Pending',
  'Assigned',
  'Accepted',
  'In Progress',
  'Submitted for Review',
  'Correction Required',
  'Resubmitted',
  'Approved',
  'Completed',
  'Rejected',
  'Cancelled'
];

export const ACTIVE_VOLUNTEER_STATUSES = new Set([
  'Pending',
  'Assigned',
  'Accepted',
  'In Progress',
  'Submitted for Review',
  'Correction Required',
  'Resubmitted'
]);

export const ACTIVE_EXECUTION_STATUSES = new Set([
  'Accepted',
  'In Progress',
  'Submitted for Review',
  'Correction Required',
  'Resubmitted'
]);

export const TERMINAL_STATUSES = new Set([
  'Completed',
  'Approved',
  'Rejected',
  'Cancelled'
]);

export const FINAL_IMMUTABLE_STATUSES = new Set([
  'Completed',
  'Rejected',
  'Cancelled'
]);

export const NON_OVERDUE_STATUSES = new Set([
  'Completed',
  'Approved',
  'Rejected',
  'Cancelled'
]);

export const VOLUNTEER_STATUS_MAPPING = {
  pending: 'Pending',
  assigned: 'Assigned',
  accepted: 'Accepted',
  acknowledged: 'Accepted',
  in_progress: 'In Progress',
  inprogress: 'In Progress',
  submitted: 'Submitted for Review',
  submitted_for_review: 'Submitted for Review',
  under_review: 'Submitted for Review',
  in_review: 'Submitted for Review',
  correction_required: 'Correction Required',
  correction_requested: 'Correction Required',
  resubmitted: 'Resubmitted',
  resubmit: 'Resubmitted',
  completed: 'Completed',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  canceled: 'Cancelled'
};

export function normalizeTaskStatus(rawStatus) {
  if (rawStatus === null || rawStatus === undefined) return null;
  if (typeof rawStatus !== 'string') return null;
  const trimmed = rawStatus.trim();
  if (!trimmed) return null;
  const normalizedKey = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
  if (VOLUNTEER_STATUS_MAPPING[normalizedKey]) {
    return VOLUNTEER_STATUS_MAPPING[normalizedKey];
  }
  const match = CANONICAL_TASK_STATUSES.find(s => s.toLowerCase() === trimmed.toLowerCase());
  return match || trimmed;
}

export function isValidTaskStatus(status) {
  const normalized = normalizeTaskStatus(status);
  return Boolean(normalized && CANONICAL_TASK_STATUSES.includes(normalized));
}

export function isTaskOverdue(task, referenceDate = new Date()) {
  if (!task || typeof task !== 'object') return false;
  const status = normalizeTaskStatus(task.status);
  if (status && NON_OVERDUE_STATUSES.has(status)) return false;

  const rawDate = task.dueDate ?? task.due_date ?? task.deadline ?? null;
  if (!rawDate) return false;

  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) return false;

  if (rawDate instanceof Date) {
    if (Number.isNaN(rawDate.getTime())) return false;
    return rawDate.getTime() < ref.getTime();
  }

  const str = String(rawDate).trim();
  if (!str || str.toLowerCase() === 'pending' || str.toLowerCase() === 'tbd') return false;

  // Date-only ISO value (e.g. '2026-10-01') is overdue once calendar date < today
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const todayStr = ref.toISOString().split('T')[0];
    return str < todayStr;
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < ref.getTime();
}

const ALLOWED_TRANSITIONS = {
  Pending: {
    volunteer: new Set(['Pending', 'Accepted', 'In Progress']),
    survey: new Set(['Pending', 'Accepted', 'In Progress']),
    coordinator: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress']),
    booth_incharge: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress']),
    booth_captain: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress']),
    campaign_manager: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress', 'Submitted for Review']),
    candidate: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress', 'Cancelled']),
    admin: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress', 'Cancelled']),
    super_admin: new Set(['Pending', 'Assigned', 'Accepted', 'In Progress', 'Cancelled'])
  },
  Assigned: {
    volunteer: new Set(['Assigned', 'Accepted', 'In Progress']),
    survey: new Set(['Assigned', 'Accepted', 'In Progress']),
    coordinator: new Set(['Assigned', 'Accepted', 'In Progress']),
    booth_incharge: new Set(['Assigned', 'Accepted', 'In Progress']),
    booth_captain: new Set(['Assigned', 'Accepted', 'In Progress']),
    campaign_manager: new Set(['Assigned', 'Accepted', 'In Progress', 'Submitted for Review', 'Correction Required']),
    candidate: new Set(['Assigned', 'Accepted', 'In Progress', 'Submitted for Review', 'Cancelled']),
    admin: new Set(['Assigned', 'Accepted', 'In Progress', 'Submitted for Review', 'Cancelled']),
    super_admin: new Set(['Assigned', 'Accepted', 'In Progress', 'Submitted for Review', 'Cancelled'])
  },
  Accepted: {
    volunteer: new Set(['Accepted', 'In Progress', 'Submitted for Review']),
    survey: new Set(['Accepted', 'In Progress', 'Submitted for Review']),
    coordinator: new Set(['Accepted', 'In Progress', 'Submitted for Review']),
    booth_incharge: new Set(['Accepted', 'In Progress', 'Submitted for Review']),
    booth_captain: new Set(['Accepted', 'In Progress', 'Submitted for Review']),
    campaign_manager: new Set(['Accepted', 'In Progress', 'Submitted for Review', 'Correction Required']),
    candidate: new Set(['Accepted', 'In Progress', 'Submitted for Review', 'Cancelled']),
    admin: new Set(['Accepted', 'In Progress', 'Submitted for Review', 'Cancelled']),
    super_admin: new Set(['Accepted', 'In Progress', 'Submitted for Review', 'Cancelled'])
  },
  'In Progress': {
    volunteer: new Set(['In Progress', 'Submitted for Review']),
    survey: new Set(['In Progress', 'Submitted for Review']),
    coordinator: new Set(['In Progress', 'Submitted for Review']),
    booth_incharge: new Set(['In Progress', 'Submitted for Review']),
    booth_captain: new Set(['In Progress', 'Submitted for Review']),
    campaign_manager: new Set(['In Progress', 'Submitted for Review', 'Correction Required']),
    candidate: new Set(['In Progress', 'Submitted for Review', 'Correction Required', 'Cancelled']),
    admin: new Set(['In Progress', 'Submitted for Review', 'Correction Required', 'Cancelled']),
    super_admin: new Set(['In Progress', 'Submitted for Review', 'Correction Required', 'Cancelled'])
  },
  'Submitted for Review': {
    volunteer: new Set([]),
    survey: new Set([]),
    coordinator: new Set(['Submitted for Review', 'In Progress', 'Correction Required']),
    booth_incharge: new Set(['Submitted for Review', 'In Progress', 'Correction Required']),
    booth_captain: new Set(['Submitted for Review', 'In Progress', 'Correction Required']),
    campaign_manager: new Set(['Submitted for Review', 'In Progress', 'Correction Required']),
    candidate: new Set(['Submitted for Review', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled']),
    admin: new Set(['Submitted for Review', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled']),
    super_admin: new Set(['Submitted for Review', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled'])
  },
  'Correction Required': {
    volunteer: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    survey: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    coordinator: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    booth_incharge: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    booth_captain: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    campaign_manager: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted']),
    candidate: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted', 'Cancelled']),
    admin: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted', 'Cancelled']),
    super_admin: new Set(['Correction Required', 'In Progress', 'Submitted for Review', 'Resubmitted', 'Cancelled'])
  },
  Resubmitted: {
    volunteer: new Set(['Resubmitted']),
    survey: new Set(['Resubmitted']),
    coordinator: new Set(['Resubmitted', 'In Progress', 'Correction Required']),
    booth_incharge: new Set(['Resubmitted', 'In Progress', 'Correction Required']),
    booth_captain: new Set(['Resubmitted', 'In Progress', 'Correction Required']),
    campaign_manager: new Set(['Resubmitted', 'In Progress', 'Correction Required', 'Submitted for Review']),
    candidate: new Set(['Resubmitted', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled']),
    admin: new Set(['Resubmitted', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled']),
    super_admin: new Set(['Resubmitted', 'In Progress', 'Correction Required', 'Approved', 'Completed', 'Rejected', 'Cancelled'])
  },
  Approved: {
    volunteer: new Set([]),
    survey: new Set([]),
    coordinator: new Set([]),
    booth_incharge: new Set([]),
    booth_captain: new Set([]),
    campaign_manager: new Set([]),
    candidate: new Set(['Approved', 'Completed', 'Cancelled']),
    admin: new Set(['Approved', 'Completed', 'Cancelled']),
    super_admin: new Set(['Approved', 'Completed', 'Cancelled'])
  },
  Completed: {
    volunteer: new Set([]),
    survey: new Set([]),
    coordinator: new Set([]),
    booth_incharge: new Set([]),
    booth_captain: new Set([]),
    campaign_manager: new Set([]),
    candidate: new Set(['Completed']),
    admin: new Set(['Completed']),
    super_admin: new Set(['Completed'])
  },
  Rejected: {
    volunteer: new Set([]),
    survey: new Set([]),
    coordinator: new Set([]),
    booth_incharge: new Set([]),
    booth_captain: new Set([]),
    campaign_manager: new Set([]),
    candidate: new Set(['Rejected']),
    admin: new Set(['Rejected']),
    super_admin: new Set(['Rejected'])
  },
  Cancelled: {
    volunteer: new Set([]),
    survey: new Set([]),
    coordinator: new Set([]),
    booth_incharge: new Set([]),
    booth_captain: new Set([]),
    campaign_manager: new Set([]),
    candidate: new Set(['Cancelled']),
    admin: new Set(['Cancelled']),
    super_admin: new Set(['Cancelled'])
  }
};

export function normalizeActorRole(actorRole) {
  const r = String(actorRole || '').toLowerCase().trim();
  if (r === 'superadmin' || r === 'super-admin' || r === 'super_admin') return 'super_admin';
  if (r === 'party_admin' || r === 'party-admin' || r === 'party') return 'admin';
  if (r === 'campaign-manager' || r === 'manager') return 'campaign_manager';
  return r;
}

export function getAllowedNextStatuses(currentStatus, actorRole) {
  const cur = normalizeTaskStatus(currentStatus) || 'Pending';
  const role = normalizeActorRole(actorRole);
  const roleMap = ALLOWED_TRANSITIONS[cur];
  if (!roleMap) return [];
  const allowedSet = roleMap[role];
  if (!allowedSet) return [];
  return Array.from(allowedSet).filter(s => s !== cur);
}

export function validateTaskTransition(currentStatus, nextStatus, actorRole) {
  if (!isValidTaskStatus(nextStatus)) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_TASK_STATUS',
      error: `Invalid task status '${nextStatus || ''}'. Allowed statuses: ${CANONICAL_TASK_STATUSES.join(', ')}`
    };
  }

  const next = normalizeTaskStatus(nextStatus);
  const role = normalizeActorRole(actorRole);
  const isCandidateOrSuper = role === 'candidate' || role === 'super_admin' || role === 'admin';

  if (TERMINAL_STATUSES.has(next) && !isCandidateOrSuper) {
    return {
      valid: false,
      statusCode: 403,
      code: 'FORBIDDEN_FINAL_STATUS_CHANGE',
      error: `Forbidden: Role '${role || 'unknown'}' cannot set final or terminal status '${next}'. Candidate review is required.`
    };
  }

  const cur = normalizeTaskStatus(currentStatus) || 'Pending';
  if (!CANONICAL_TASK_STATUSES.includes(cur)) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_CURRENT_STATUS',
      error: `Current task status '${currentStatus}' is non-canonical.`
    };
  }

  if (cur === next) {
    return { valid: true, currentStatus: cur, nextStatus: next };
  }

  if (FINAL_IMMUTABLE_STATUSES.has(cur)) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_TASK_TRANSITION',
      error: `Invalid status transition: terminal status '${cur}' cannot transition to '${next}'.`
    };
  }

  const roleMap = ALLOWED_TRANSITIONS[cur];
  const allowedSet = roleMap?.[role];
  if (!allowedSet || !allowedSet.has(next)) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_TASK_TRANSITION',
      error: `Invalid status transition from '${cur}' to '${next}' for role '${role || 'unknown'}'.`
    };
  }

  return { valid: true, currentStatus: cur, nextStatus: next };
}

export function canTransitionTaskStatus(currentStatus, nextStatus, actorRole) {
  return validateTaskTransition(currentStatus, nextStatus, actorRole).valid;
}
