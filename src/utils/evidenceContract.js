// src/utils/evidenceContract.js
// Canonical Evidence & Submission Payload Contract and Trusted URL Safety Helpers
// Shared across backend Express routes and frontend React components.

const TRUSTED_CLOUDINARY_HOST_RE = /^([a-z0-9-]+\.)?cloudinary\.com$/;
const TRUSTED_RES_HOST_RE = /^res(?:-[a-z0-9-]+)?\.cloudinary\.com$/;

/**
 * Strictly validates that an evidence or attachment URL is an HTTPS URL
 * served from a trusted Cloudinary CDN host (rejects http:, javascript:, data:,
 * userinfo@, custom ports, and arbitrary external hosts).
 */
export function isTrustedCloudinaryUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch (_) {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port) return false;

  const host = parsed.hostname.toLowerCase();
  if (!host || !TRUSTED_CLOUDINARY_HOST_RE.test(host)) return false;
  if (host === 'api.cloudinary.com') return false;

  // Accept res.cloudinary.com / res-*.cloudinary.com and *.cloudinary.com CDN subdomains
  return TRUSTED_RES_HOST_RE.test(host) || host.endsWith('.cloudinary.com');
}

/**
 * Normalizes a Cloudinary public_id into a single canonical path format
 * without leading/trailing slashes.
 */
export function normalizeCloudinaryPublicId(publicId) {
  if (typeof publicId !== 'string') return '';
  return publicId.trim().replace(/^\/+|\/+$/g, '');
}

/**
 * Builds the canonical full folder-prefixed Cloudinary public_id.
 */
export function buildCanonicalPublicId(folder, assetId) {
  const cleanFolder = normalizeCloudinaryPublicId(folder);
  const cleanAsset = normalizeCloudinaryPublicId(assetId);
  if (!cleanFolder) return cleanAsset;
  if (!cleanAsset) return cleanFolder;
  if (cleanAsset.startsWith(`${cleanFolder}/`)) return cleanAsset;
  return `${cleanFolder}/${cleanAsset}`;
}

/**
 * Canonical camelCase shape for every task_evidence record across all endpoints.
 */
export function formatEvidenceRow(row) {
  if (!row || typeof row !== 'object') return row;
  return {
    id: row.id ?? null,
    taskSource: row.task_source ?? row.taskSource ?? 'tasks',
    taskId: row.task_id !== undefined && row.task_id !== null
      ? String(row.task_id)
      : (row.taskId !== undefined && row.taskId !== null ? String(row.taskId) : ''),
    submissionId: row.submission_id ?? row.submissionId ?? null,
    assignmentId: row.assignment_id ?? row.assignmentId ?? null,
    publicId: row.public_id ?? row.publicId ?? '',
    secureUrl: row.secure_url ?? row.secureUrl ?? '',
    resourceType: row.resource_type ?? row.resourceType ?? 'image',
    format: row.format ?? null,
    bytes: Number(row.bytes ?? 0),
    originalFilename: row.original_filename ?? row.originalFilename ?? null,
    uploadedByUserId: row.uploaded_by_user_id ?? row.uploadedByUserId ?? null,
    createdAt: row.created_at ?? row.createdAt ?? null
  };
}

/**
 * Canonical normalized shape for task_submissions records across endpoints.
 * Preserves legacy snake_case aliases alongside normalized camelCase fields.
 */
export function formatSubmissionRow(row) {
  if (!row || typeof row !== 'object') return row;
  const taskSource = row.task_source ?? row.taskSource ?? 'tasks';
  const taskId = row.task_id !== undefined && row.task_id !== null
    ? String(row.task_id)
    : (row.taskId !== undefined && row.taskId !== null ? String(row.taskId) : '');
  const assignmentId = row.assignment_id ?? row.assignmentId ?? null;
  const submittedByUserId = row.submitted_by_user_id ?? row.submittedByUserId ?? null;
  const completionNotes = row.completion_notes ?? row.completionNotes ?? null;
  const totalDoorsClaimed = Number(row.total_doors_claimed ?? row.totalDoorsClaimed ?? 0);
  const statusTransitionedTo = row.status_transitioned_to ?? row.statusTransitionedTo ?? 'Submitted for Review';
  const createdAt = row.created_at ?? row.createdAt ?? null;
  const campaignId = row.campaign_id ?? row.campaignId ?? null;
  const parentTaskId = row.parent_task_id ?? row.parentTaskId ?? null;
  const attendanceId = row.attendance_id ?? row.attendanceId ?? null;
  const fieldActivityId = row.field_activity_id ?? row.fieldActivityId ?? null;
  const submissionVersion = Number(row.submission_version ?? row.submissionVersion ?? 1);
  const reviewDecision = row.review_decision ?? row.reviewDecision ?? null;
  const reviewedById = row.reviewed_by_id ?? row.reviewedById ?? null;
  const reviewedByRole = row.reviewed_by_role ?? row.reviewedByRole ?? null;
  const reviewComments = row.review_comments ?? row.reviewComments ?? null;
  const reviewedAt = row.reviewed_at ?? row.reviewedAt ?? null;

  return {
    id: row.id ?? null,
    taskSource,
    taskId,
    assignmentId,
    submittedByUserId,
    completionNotes,
    totalDoorsClaimed,
    statusTransitionedTo,
    createdAt,
    campaignId,
    parentTaskId,
    attendanceId,
    fieldActivityId,
    submissionVersion,
    reviewDecision,
    reviewedById,
    reviewedByRole,
    reviewComments,
    reviewedAt,
    task_source: taskSource,
    task_id: taskId,
    assignment_id: assignmentId,
    submitted_by_user_id: submittedByUserId,
    completion_notes: completionNotes,
    total_doors_claimed: totalDoorsClaimed,
    status_transitioned_to: statusTransitionedTo,
    created_at: createdAt,
    submission_version: submissionVersion,
    review_decision: reviewDecision,
    review_comments: reviewComments
  };
}
