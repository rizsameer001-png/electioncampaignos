/**
 * Campaign Programs Module — Dedicated REST API Routes (Batch 3 Fix + Batch 4 Operations)
 * PostgreSQL-backed persistence for Campaign Admin Dashboard -> Programs -> Campaign Programs:
 * Scheduling, Rescheduling, Manager & Volunteer Assignments, Progress, Start/Complete/Cancel Workflow, & Audit History
 */

import { Router } from 'express';
import {
  requireAuth,
  isSuperAdmin,
  isOwnCandidate,
  resolveCanonicalCandidateId,
  logSecurityAudit
} from './authMiddleware.js';

export const ALLOWED_PROGRAM_TYPES = [
  'Public Meeting',
  'Door-to-Door',
  'Booth Meeting',
  'Volunteer Meeting',
  'Rally',
  'Community Meeting',
  'Press Conference',
  'Social Media Campaign',
  'Issue Campaign'
];

export const ALLOWED_PROGRAM_STATUSES = [
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled'
];

export const ALLOWED_ATTENDANCE_STATUSES = ['Present', 'Absent', 'Excused'];

export const CAMPAIGN_PROGRAMS_DDL = `
  CREATE TABLE IF NOT EXISTS campaign_programs (
    id SERIAL PRIMARY KEY,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    program_date VARCHAR(100) NOT NULL,
    program_time VARCHAR(50) NOT NULL,
    location VARCHAR(255) NOT NULL,
    candidate_name VARCHAR(255),
    campaign_team VARCHAR(255) NOT NULL,
    responsible_manager_id VARCHAR(100),
    volunteers INTEGER CHECK (volunteers IS NULL OR volunteers >= 0),
    objective TEXT,
    expected_participants INTEGER CHECK (expected_participants IS NULL OR expected_participants >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Cancelled')),
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS responsible_manager_name VARCHAR(255);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS manager_assigned_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS manager_assigned_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS reschedule_count INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS last_rescheduled_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS last_rescheduled_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS reschedule_reason TEXT;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS status_changed_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS started_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS completed_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS completion_notes TEXT;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS completion_evidence JSONB NOT NULL DEFAULT '[]'::jsonb;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(100);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS actual_participants INTEGER CHECK (actual_participants IS NULL OR actual_participants >= 0);
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS progress_notes TEXT;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS activities_performed TEXT;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS last_progress_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE campaign_programs ADD COLUMN IF NOT EXISTS last_progress_by VARCHAR(100);

  CREATE INDEX IF NOT EXISTS idx_campaign_programs_candidate_id ON campaign_programs (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_campaign_programs_campaign_id ON campaign_programs (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_campaign_programs_status ON campaign_programs (status);

  CREATE TABLE IF NOT EXISTS campaign_program_volunteer_assignments (
    id SERIAL PRIMARY KEY,
    program_id INTEGER NOT NULL REFERENCES campaign_programs(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    volunteer_id VARCHAR(100) NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
    volunteer_name VARCHAR(255) NOT NULL,
    assigned_role VARCHAR(100),
    assigned_by VARCHAR(100) NOT NULL,
    assigned_by_email VARCHAR(255),
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'Assigned' CHECK (status IN ('Assigned', 'Checked In', 'Completed', 'Removed')),
    removed_by VARCHAR(100),
    removed_at TIMESTAMP WITH TIME ZONE,
    attendance_status VARCHAR(50) CHECK (attendance_status IS NULL OR attendance_status IN ('Present', 'Absent', 'Excused')),
    attendance_marked_at TIMESTAMP WITH TIME ZONE,
    attendance_marked_by VARCHAR(100)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS uq_program_volunteer_active
    ON campaign_program_volunteer_assignments (program_id, volunteer_id)
    WHERE status != 'Removed';
  CREATE INDEX IF NOT EXISTS idx_cpva_program_id ON campaign_program_volunteer_assignments (program_id);
  CREATE INDEX IF NOT EXISTS idx_cpva_candidate_id ON campaign_program_volunteer_assignments (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_cpva_campaign_id ON campaign_program_volunteer_assignments (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_cpva_volunteer_id ON campaign_program_volunteer_assignments (volunteer_id);

  CREATE TABLE IF NOT EXISTS campaign_program_progress_updates (
    id SERIAL PRIMARY KEY,
    program_id INTEGER NOT NULL REFERENCES campaign_programs(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    progress_notes TEXT NOT NULL,
    activities_performed TEXT,
    responsible_person_id VARCHAR(100),
    responsible_person_name VARCHAR(255),
    planned_participants INTEGER CHECK (planned_participants IS NULL OR planned_participants >= 0),
    actual_participants INTEGER CHECK (actual_participants IS NULL OR actual_participants >= 0),
    attendance_evidence_type VARCHAR(100),
    attendance_evidence_ref TEXT,
    evidence_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    recorded_by VARCHAR(100) NOT NULL,
    recorded_by_name VARCHAR(255),
    recorded_by_email VARCHAR(255),
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_cppu_program_id ON campaign_program_progress_updates (program_id);
  CREATE INDEX IF NOT EXISTS idx_cppu_candidate_id ON campaign_program_progress_updates (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_cppu_campaign_id ON campaign_program_progress_updates (campaign_id);
`;

const MONTH_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11
};

export function parseProgramDateParts(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const s = dateStr.trim();
  // 1. ISO YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const d = new Date(year, month, day);
    if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
      return { year, month, day };
    }
  }
  // 2. DD Month YYYY (e.g. "05 December 2026" or "15 Sept 2026")
  m = s.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (m) {
    const day = Number(m[1]);
    const month = MONTH_MAP[m[2].toLowerCase()];
    const year = Number(m[3]);
    if (month !== undefined) {
      const d = new Date(year, month, day);
      if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
        return { year, month, day };
      }
    }
  }
  // 3. Month DD, YYYY
  m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = Number(m[3]);
    if (month !== undefined) {
      const d = new Date(year, month, day);
      if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
        return { year, month, day };
      }
    }
  }
  // 4. DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = Number(m[3]);
    const d = new Date(year, month, day);
    if (d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
      return { year, month, day };
    }
  }
  return null;
}

export function parseTimeMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const s = timeStr.trim();
  const ampm = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let h = Number(ampm[1]);
    const min = Number(ampm[2]);
    const mer = ampm[3].toUpperCase();
    if (h < 1 || h > 12 || min < 0 || min > 59) return null;
    if (mer === 'AM' && h === 12) h = 0;
    if (mer === 'PM' && h < 12) h += 12;
    return h * 60 + min;
  }
  const h24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    const h = Number(h24[1]);
    const min = Number(h24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      return h * 60 + min;
    }
  }
  return null;
}

export function computeIsProgramOverdue(dateStr, timeStr, status, now = new Date()) {
  if (status === 'Completed' || status === 'Cancelled') return false;
  const parts = parseProgramDateParts(dateStr);
  if (!parts) return false;
  const nowY = now.getFullYear();
  const nowM = now.getMonth();
  const nowD = now.getDate();

  if (parts.year < nowY) return true;
  if (parts.year > nowY) return false;
  if (parts.month < nowM) return true;
  if (parts.month > nowM) return false;
  if (parts.day < nowD) return true;
  if (parts.day > nowD) return false;

  const mins = parseTimeMinutes(timeStr);
  if (mins === null) return false;
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return nowMins > mins;
}

export function serializeVolunteerAssignment(row) {
  if (!row) return null;
  return {
    id: row.id,
    programId: row.program_id,
    candidateId: row.candidate_id,
    campaignId: row.campaign_id,
    volunteerId: row.volunteer_id,
    volunteerName: row.live_volunteer_name || row.volunteer_name,
    phone: row.volunteer_phone || null,
    email: row.volunteer_email || null,
    assignedBooth: row.volunteer_booth || null,
    ward: row.volunteer_ward || null,
    designation: row.volunteer_designation || row.assigned_role || 'Volunteer',
    assignedRole: row.assigned_role || row.volunteer_designation || null,
    status: row.status,
    assignedBy: row.assigned_by,
    assignedByEmail: row.assigned_by_email || null,
    assignedAt: row.assigned_at,
    removedBy: row.removed_by || null,
    removedAt: row.removed_at || null,
    attendanceStatus: row.attendance_status || null,
    attendanceMarkedAt: row.attendance_marked_at || null,
    attendanceMarkedBy: row.attendance_marked_by || null
  };
}

export function serializeProgressUpdate(row) {
  if (!row) return null;
  return {
    id: row.id,
    programId: row.program_id,
    candidateId: row.candidate_id,
    campaignId: row.campaign_id,
    progressNotes: row.progress_notes,
    activitiesPerformed: row.activities_performed || '',
    responsiblePersonId: row.responsible_person_id || null,
    responsiblePersonName: row.responsible_person_name || null,
    plannedParticipants:
      row.planned_participants !== null && row.planned_participants !== undefined
        ? Number(row.planned_participants)
        : null,
    actualParticipants:
      row.actual_participants !== null && row.actual_participants !== undefined
        ? Number(row.actual_participants)
        : null,
    attendanceEvidenceType: row.attendance_evidence_type || null,
    attendanceEvidenceRef: row.attendance_evidence_ref || null,
    evidenceItems: Array.isArray(row.evidence_items) ? row.evidence_items : [],
    recordedBy: row.recorded_by,
    recordedByName: row.recorded_by_name || null,
    recordedByEmail: row.recorded_by_email || null,
    recordedAt: row.recorded_at
  };
}

export function serializeCampaignProgram(row) {
  if (!row) return null;
  const isOverdue = computeIsProgramOverdue(row.program_date, row.program_time, row.status);
  return {
    id: row.id,
    candidateId: row.candidate_id,
    campaignId: row.campaign_id,
    campaignCode: row.campaign_code || null,
    campaignTitle: row.campaign_title || null,
    name: row.name,
    type: row.type,
    date: row.program_date,
    time: row.program_time,
    location: row.location,
    candidate: row.candidate_name || null,
    campaignTeam: row.campaign_team,
    responsibleManagerId: row.responsible_manager_id || null,
    responsibleManagerName: row.resolved_manager_name || row.responsible_manager_name || null,
    managerAssignedBy: row.manager_assigned_by || null,
    managerAssignedAt: row.manager_assigned_at || null,
    volunteers: row.volunteers !== null && row.volunteers !== undefined ? Number(row.volunteers) : null,
    assignedVolunteersCount:
      row.assigned_volunteers_count !== undefined && row.assigned_volunteers_count !== null
        ? Number(row.assigned_volunteers_count)
        : 0,
    presentVolunteersCount:
      row.present_volunteers_count !== undefined && row.present_volunteers_count !== null
        ? Number(row.present_volunteers_count)
        : 0,
    assignedVolunteers: Array.isArray(row.assigned_volunteers) ? row.assigned_volunteers : undefined,
    objective: row.objective || '',
    expectedParticipants:
      row.expected_participants !== null && row.expected_participants !== undefined
        ? Number(row.expected_participants)
        : null,
    actualParticipants:
      row.actual_participants !== null && row.actual_participants !== undefined
        ? Number(row.actual_participants)
        : null,
    status: row.status,
    isOverdue,
    rescheduleCount: Number(row.reschedule_count || 0),
    lastRescheduledAt: row.last_rescheduled_at || null,
    lastRescheduledBy: row.last_rescheduled_by || null,
    rescheduleReason: row.reschedule_reason || null,
    statusChangedAt: row.status_changed_at || null,
    statusChangedBy: row.status_changed_by || null,
    startedAt: row.started_at || null,
    startedBy: row.started_by || null,
    completedAt: row.completed_at || null,
    completedBy: row.completed_by || null,
    completionNotes: row.completion_notes || null,
    completionEvidence: Array.isArray(row.completion_evidence) ? row.completion_evidence : [],
    cancelledAt: row.cancelled_at || null,
    cancelledBy: row.cancelled_by || null,
    cancellationReason: row.cancellation_reason || null,
    progressNotes: row.progress_notes || null,
    activitiesPerformed: row.activities_performed || null,
    lastProgressAt: row.last_progress_at || null,
    lastProgressBy: row.last_progress_by || null,
    progressUpdatesCount:
      row.progress_updates_count !== undefined && row.progress_updates_count !== null
        ? Number(row.progress_updates_count)
        : 0,
    createdBy: row.created_by || null,
    updatedBy: row.updated_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function sanitizeEvidenceItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') {
        const clean = item.trim().slice(0, 500);
        return clean ? { label: clean, reference: clean } : null;
      }
      if (item && typeof item === 'object') {
        const label = String(item.label || item.title || item.reference || item.url || '').trim().slice(0, 200);
        const reference = String(item.reference || item.url || item.ref || item.label || '').trim().slice(0, 500);
        if (!label && !reference) return null;
        return { label: label || reference, reference };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 20);
}

export function registerCampaignProgramsRoutes(app, dbBridge) {
  const router = Router();
  let tableReadyPromise = null;

  const getPool = () => {
    if (!dbBridge) return null;
    if (typeof dbBridge.getDbPool === 'function') return dbBridge.getDbPool();
    if (typeof dbBridge.connect === 'function' && typeof dbBridge.query === 'function') return dbBridge;
    return dbBridge;
  };

  const ensureTableReady = async () => {
    const pool = getPool();
    if (!pool) return false;
    if (!tableReadyPromise) {
      tableReadyPromise = pool.query(CAMPAIGN_PROGRAMS_DDL).catch((err) => {
        tableReadyPromise = null;
        throw err;
      });
    }
    await tableReadyPromise;
    return true;
  };

  const resolveCandidateAndCampaignScope = async (clientOrPool, rawCandidateId, explicitCampaignId = null) => {
    const rawId = rawCandidateId ? String(rawCandidateId).trim() : '';
    if (!rawId) return null;

    const canonicalId = resolveCanonicalCandidateId(rawId) || rawId;
    const lookupIds = Array.from(new Set([rawId, canonicalId].filter(Boolean)));

    const candRes = await clientOrPool.query(
      `SELECT id, user_id, candidate_code, candidate_name, campaign_id
       FROM candidates
       WHERE id = ANY($1::text[])
          OR user_id = ANY($1::text[])
          OR candidate_code = ANY($1::text[])
       ORDER BY CASE WHEN id = $2 THEN 0 WHEN user_id = $2 THEN 1 ELSE 2 END ASC
       LIMIT 1;`,
      [lookupIds, canonicalId]
    );

    const candRow = candRes.rows?.[0] || null;
    const ownerIdsSet = new Set(lookupIds);
    if (candRow) {
      if (candRow.id) ownerIdsSet.add(String(candRow.id));
      if (candRow.user_id) ownerIdsSet.add(String(candRow.user_id));
      if (candRow.candidate_code) ownerIdsSet.add(String(candRow.candidate_code));
    }

    const ownerIds = Array.from(ownerIdsSet);

    const campRes = await clientOrPool.query(
      `SELECT id, candidate_id, campaign_code, title, campaign_name, candidate_name
       FROM campaigns
       WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
         AND candidate_id = ANY($1::text[])
       ORDER BY created_at DESC, id DESC;`,
      [ownerIds]
    );

    let campaigns = campRes.rows || [];

    if (campaigns.length === 0 && candRow?.campaign_id) {
      const byCampRef = await clientOrPool.query(
        `SELECT id, candidate_id, campaign_code, title, campaign_name, candidate_name
         FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND (CAST(id AS TEXT) = $1 OR campaign_code = $1)
         ORDER BY created_at DESC, id DESC;`,
        [String(candRow.campaign_id)]
      );
      campaigns = byCampRef.rows || [];
    }

    for (const c of campaigns) {
      if (c.candidate_id) ownerIdsSet.add(String(c.candidate_id));
    }

    let matchedCampaign = campaigns[0] || null;
    let campaignMismatch = false;

    if (explicitCampaignId !== null && explicitCampaignId !== undefined && explicitCampaignId !== '') {
      const expStr = String(explicitCampaignId).trim();
      const found = campaigns.find(
        (c) => String(c.id) === expStr || (c.campaign_code && c.campaign_code === expStr)
      );
      if (!found) {
        campaignMismatch = true;
      } else {
        matchedCampaign = found;
      }
    }

    return {
      candRow,
      canonicalCandidateId: candRow?.id || matchedCampaign?.candidate_id || canonicalId,
      candidateName: candRow?.candidate_name || matchedCampaign?.candidate_name || null,
      ownershipIds: Array.from(ownerIdsSet),
      campaigns,
      campaign: matchedCampaign,
      campaignMismatch
    };
  };

  const authorizeCandidateAccess = async (clientOrPool, user, targetCandidateId, scope) => {
    if (!user || user.role === 'public') {
      return { allowed: false, status: 401, code: 'AUTH_REQUIRED', error: 'Authentication required.' };
    }
    if (isSuperAdmin(user)) {
      return { allowed: true };
    }

    const allowedRoles = ['candidate', 'admin', 'party_admin', 'campaign_manager'];
    if (!allowedRoles.includes(user.role)) {
      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_ROLE_ACCESS',
        error: `Forbidden: Role '${user.role}' is not authorized to access campaign programs.`
      };
    }

    if (user.role === 'candidate') {
      const ownerMatches =
        isOwnCandidate(user, targetCandidateId) ||
        (scope?.ownershipIds || []).some((id) => isOwnCandidate(user, id));
      if (!ownerMatches) {
        return {
          allowed: false,
          status: 403,
          code: 'FORBIDDEN_CANDIDATE_ACCESS',
          error: `Forbidden: Candidate cannot access or modify another candidate's programs (${targetCandidateId}).`
        };
      }
      return { allowed: true };
    }

    if (user.role === 'admin' || user.role === 'party_admin') {
      const assignedCandId = user.assignedCandidateId || user.candidateId;
      if (assignedCandId) {
        const ownerMatches =
          isOwnCandidate(user, targetCandidateId) ||
          (scope?.ownershipIds || []).some((id) => isOwnCandidate(user, id));
        if (!ownerMatches) {
          return {
            allowed: false,
            status: 403,
            code: 'FORBIDDEN_CANDIDATE_ACCESS',
            error: `Forbidden: Admin is scoped to candidate (${assignedCandId}). Access denied to (${targetCandidateId}).`
          };
        }
      }
      return { allowed: true };
    }

    if (user.role === 'campaign_manager') {
      const ownerMatches =
        (user.assignedCandidateId || user.candidateId) &&
        (isOwnCandidate(user, targetCandidateId) ||
          (scope?.ownershipIds || []).some((id) => isOwnCandidate(user, id)));

      if (ownerMatches) {
        return { allowed: true };
      }

      const userRefs = [user.userId, user.userCode, user.id ? String(user.id) : null, user.email ? String(user.email).toLowerCase() : null].filter(Boolean);
      const ownershipIds = scope?.ownershipIds || [targetCandidateId];
      if (userRefs.length > 0 && ownershipIds.length > 0) {
        const mgrCheck = await clientOrPool.query(
          `SELECT cma.id
           FROM campaign_manager_assignments cma
           LEFT JOIN campaign_managers cm ON cma.manager_id = cm.id
           WHERE cma.candidate_id = ANY($1::text[])
             AND (cma.is_active IS TRUE OR LOWER(COALESCE(cma.status, '')) = 'active')
             AND (
               cma.manager_id = ANY($2::text[])
               OR LOWER(COALESCE(cm.email, '')) = ANY($2::text[])
               OR cm.id = ANY($2::text[])
             )
           LIMIT 1;`,
          [ownershipIds, userRefs]
        );
        if (mgrCheck.rows.length > 0) {
          return { allowed: true };
        }
      }

      return {
        allowed: false,
        status: 403,
        code: 'FORBIDDEN_MANAGER_ACCESS',
        error: `Forbidden: Campaign Manager is not assigned to candidate (${targetCandidateId}).`
      };
    }

    return { allowed: false, status: 403, code: 'FORBIDDEN', error: 'Forbidden.' };
  };

  const resolveNumericUserId = async (clientOrPool, user) => {
    const raw = user?.dbId ?? user?.id;
    if (raw !== undefined && raw !== null && /^\d+$/.test(String(raw))) {
      return Number(raw);
    }
    if (user?.email) {
      const r = await clientOrPool.query(
        `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
        [String(user.email).trim()]
      );
      if (r.rows?.[0]?.id) return Number(r.rows[0].id);
    }
    return null;
  };

  const parseOptionalNonNegativeInt = (val, fieldLabel) => {
    if (val === undefined || val === null || String(val).trim() === '') {
      return { valid: true, value: null };
    }
    const num = Number(val);
    if (!Number.isInteger(num) || num < 0 || num > 100000000) {
      return { valid: false, error: `${fieldLabel} must be a valid non-negative integer.` };
    }
    return { valid: true, value: num };
  };

  const getActorRef = (req) => String(req.user?.userId || req.user?.userCode || req.user?.id || '');

  const insertProgramAudit = async (client, req, action, programId, details) => {
    const numericUserId = await resolveNumericUserId(client, req.user);
    await client.query(
      `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, CURRENT_TIMESTAMP);`,
      [
        numericUserId,
        req.user?.email || null,
        action,
        'campaign_program',
        String(programId),
        JSON.stringify(details || {}),
        req.ip || null
      ]
    );
  };

  // Validate and resolve an eligible manager strictly inside this candidate's campaign scope
  const resolveEligibleManagerForScope = async (clientOrPool, ownershipIds, rawManagerId) => {
    const cleanManagerId = rawManagerId ? String(rawManagerId).trim() : '';
    if (!cleanManagerId) return null;

    const mgrRes = await clientOrPool.query(
      `SELECT
         cma.manager_id,
         cma.id AS assignment_id,
         COALESCE(cm.name, stm.name, 'Campaign Manager') AS name,
         COALESCE(cma.designation, cm.primary_designation, 'Campaign Manager') AS role,
         COALESCE(cm.email, stm.email) AS email
       FROM campaign_manager_assignments cma
       LEFT JOIN campaign_managers cm ON cm.id = cma.manager_id
       LEFT JOIN scoped_team_members stm ON (stm.member_id = cma.manager_id OR stm.manager_id = cma.manager_id OR stm.id = cma.manager_id)
         AND (stm.is_deleted IS NULL OR stm.is_deleted = false)
       WHERE cma.candidate_id = ANY($1::text[])
         AND (cma.is_active IS TRUE OR LOWER(COALESCE(cma.status, '')) = 'active')
         AND (cma.manager_id = $2 OR cma.id = $2 OR stm.id = $2 OR stm.member_id = $2)
       LIMIT 1;`,
      [ownershipIds, cleanManagerId]
    );

    if (mgrRes.rows.length > 0) {
      const r = mgrRes.rows[0];
      return {
        managerId: r.manager_id || r.assignment_id,
        name: r.name,
        role: r.role,
        email: r.email || null,
        source: 'campaign_manager_assignments'
      };
    }

    const stmRes = await clientOrPool.query(
      `SELECT id, member_id, manager_id, name, COALESCE(designation, role) AS role, email
       FROM scoped_team_members
       WHERE candidate_id = ANY($1::text[])
         AND (is_deleted IS NULL OR is_deleted = false)
         AND LOWER(COALESCE(status, 'active')) = 'active'
         AND LOWER(COALESCE(role, '')) IN ('campaign_manager', 'manager', 'coordinator', 'booth_incharge')
         AND (id = $2 OR member_id = $2 OR manager_id = $2)
       LIMIT 1;`,
      [ownershipIds, cleanManagerId]
    );

    if (stmRes.rows.length > 0) {
      const s = stmRes.rows[0];
      return {
        managerId: s.manager_id || s.member_id || s.id,
        name: s.name,
        role: s.role || 'Campaign Team Lead',
        email: s.email || null,
        source: 'scoped_team_members'
      };
    }

    return false;
  };

  // Fetch all eligible managers & eligible volunteers for a candidate scope (strictly read-only DB query)
  const fetchEligibleAssignees = async (clientOrPool, scope) => {
    const ownershipIds = scope.ownershipIds;

    const mgrRowsRes = await clientOrPool.query(
      `SELECT DISTINCT ON (COALESCE(cma.manager_id, cma.id))
         COALESCE(cma.manager_id, cma.id) AS manager_id,
         cma.id AS assignment_id,
         COALESCE(cm.name, stm.name) AS name,
         COALESCE(cma.designation, cm.primary_designation, 'Campaign Manager') AS role,
         COALESCE(cm.email, stm.email) AS email,
         COALESCE(cm.phone, stm.phone) AS phone,
         cma.constituency_name,
         cma.status AS assignment_status,
         cma.is_active
       FROM campaign_manager_assignments cma
       LEFT JOIN campaign_managers cm ON cm.id = cma.manager_id
       LEFT JOIN scoped_team_members stm ON (stm.member_id = cma.manager_id OR stm.id = cma.manager_id)
         AND (stm.is_deleted IS NULL OR stm.is_deleted = false)
       WHERE cma.candidate_id = ANY($1::text[])
         AND (cma.is_active IS TRUE OR LOWER(COALESCE(cma.status, '')) = 'active')
       ORDER BY COALESCE(cma.manager_id, cma.id), cma.created_at DESC;`,
      [ownershipIds]
    );

    const stmMgrRes = await clientOrPool.query(
      `SELECT DISTINCT ON (COALESCE(manager_id, member_id, id))
         COALESCE(manager_id, member_id, id) AS manager_id,
         id AS team_member_id,
         name,
         COALESCE(designation, role, 'Coordinator') AS role,
         email,
         phone,
         assigned_area,
         ward,
         assigned_booth
       FROM scoped_team_members
       WHERE candidate_id = ANY($1::text[])
         AND (is_deleted IS NULL OR is_deleted = false)
         AND LOWER(COALESCE(status, 'active')) = 'active'
         AND LOWER(COALESCE(role, '')) IN ('campaign_manager', 'manager')
       ORDER BY COALESCE(manager_id, member_id, id), created_at DESC;`,
      [ownershipIds]
    );

    const managerMap = new Map();
    const seenEmails = new Set();
    for (const m of mgrRowsRes.rows || []) {
      if (!m.manager_id || !m.name) continue;
      if (m.email) seenEmails.add(String(m.email).trim().toLowerCase());
      managerMap.set(m.manager_id, {
        id: m.manager_id,
        managerId: m.manager_id,
        assignmentId: m.assignment_id,
        name: m.name,
        role: m.role,
        email: m.email || null,
        phone: m.phone || null,
        constituencyName: m.constituency_name || null,
        source: 'campaign_manager_assignments'
      });
    }
    for (const s of stmMgrRes.rows || []) {
      if (!s.manager_id || !s.name || managerMap.has(s.manager_id)) continue;
      const emailKey = s.email ? String(s.email).trim().toLowerCase() : '';
      if (emailKey && seenEmails.has(emailKey)) continue;
      if (emailKey) seenEmails.add(emailKey);
      managerMap.set(s.manager_id, {
        id: s.manager_id,
        managerId: s.manager_id,
        teamMemberId: s.team_member_id,
        name: s.name,
        role: s.role,
        email: s.email || null,
        phone: s.phone || null,
        area: s.assigned_area || s.ward || s.assigned_booth || null,
        source: 'scoped_team_members'
      });
    }

    const volRes = await clientOrPool.query(
      `SELECT DISTINCT ON (id)
         id,
         user_id,
         candidate_id,
         campaign_id,
         name,
         phone,
         email,
         assigned_booth,
         ward,
         role,
         designation,
         status
       FROM volunteers
       WHERE candidate_id = ANY($1::text[])
         AND (is_deleted IS NULL OR is_deleted = false)
         AND (is_active IS NULL OR is_active = true)
         AND LOWER(COALESCE(status, 'active')) NOT IN ('deleted', 'rejected', 'suspended', 'inactive')
       ORDER BY id, created_at DESC;`,
      [ownershipIds]
    );

    const volunteers = (volRes.rows || [])
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .map((v) => ({
        id: v.id,
        userId: v.user_id || null,
        candidateId: v.candidate_id,
        campaignId: v.campaign_id || null,
        name: v.name,
        phone: v.phone || null,
        email: v.email || null,
        assignedBooth: v.assigned_booth || null,
        ward: v.ward || null,
        role: v.designation || v.role || 'Volunteer',
        status: v.status || 'Active'
      }));

    return {
      managers: Array.from(managerMap.values()),
      volunteers
    };
  };

  // Validate whether actualParticipants has valid attendance evidence
  const validateActualParticipantsEvidence = async (
    client,
    programId,
    scope,
    actualParticipants,
    attendanceEvidenceType,
    attendanceEvidenceRef
  ) => {
    if (actualParticipants === null || actualParticipants === undefined) {
      return { valid: true };
    }

    // Count verified Present volunteer assignments for this program
    const presentRes = await client.query(
      `SELECT COUNT(*)::int AS present_count
       FROM campaign_program_volunteer_assignments
       WHERE program_id = $1 AND status != 'Removed' AND attendance_status = 'Present';`,
      [programId]
    );
    const verifiedPresentVolunteers = Number(presentRes.rows[0]?.present_count || 0);

    // Check existing volunteer_attendance / rally_reports for this campaign/candidate
    let verifiedAttendanceLogs = 0;
    try {
      const vaRes = await client.query(
        `SELECT COUNT(*)::int AS c
         FROM rally_reports
         WHERE campaign_id = $1;`,
        [scope.campaign.id]
      );
      verifiedAttendanceLogs = Number(vaRes.rows[0]?.c || 0);
    } catch {}

    const cleanType = attendanceEvidenceType ? String(attendanceEvidenceType).trim() : '';
    const cleanRef = attendanceEvidenceRef ? String(attendanceEvidenceRef).trim() : '';

    if (cleanType && cleanRef) {
      return {
        valid: true,
        evidenceType: cleanType,
        evidenceRef: cleanRef,
        verifiedPresentVolunteers
      };
    }

    if (verifiedPresentVolunteers > 0 && actualParticipants <= verifiedPresentVolunteers && !cleanRef) {
      return {
        valid: true,
        evidenceType: 'program_volunteer_attendance',
        evidenceRef: `${verifiedPresentVolunteers} verified Present volunteer check-in(s) on program #${programId}`,
        verifiedPresentVolunteers
      };
    }

    if (verifiedPresentVolunteers > 0 && cleanRef) {
      return {
        valid: true,
        evidenceType: cleanType || 'program_volunteer_attendance',
        evidenceRef: cleanRef,
        verifiedPresentVolunteers
      };
    }

    if (verifiedAttendanceLogs > 0 && cleanRef) {
      return {
        valid: true,
        evidenceType: cleanType || 'rally_report',
        evidenceRef: cleanRef,
        verifiedPresentVolunteers
      };
    }

    return {
      valid: false,
      error:
        'Actual participants cannot be recorded without valid attendance evidence (either verified Present volunteer attendance records on this program matching the count, or an explicit attendance evidence type and reference).'
    };
  };

  // Load program row with lock + candidate scope + ownership check
  const loadAuthorizedProgramForWrite = async (client, req, programId) => {
    const existingRes = await client.query(
      `SELECT p.*, c.campaign_code, c.title AS campaign_title, c.campaign_status
       FROM campaign_programs p
       JOIN campaigns c ON p.campaign_id = c.id
       WHERE p.id = $1
       FOR UPDATE OF p;`,
      [programId]
    );

    if (existingRes.rows.length === 0 || existingRes.rows[0].campaign_status === 'deleted') {
      return { errorStatus: 404, errorBody: { success: false, error: 'Campaign program not found.', code: 'PROGRAM_NOT_FOUND' } };
    }

    const existingRow = existingRes.rows[0];
    const scope = await resolveCandidateAndCampaignScope(client, existingRow.candidate_id);
    const authz = await authorizeCandidateAccess(client, req.user, existingRow.candidate_id, scope);

    if (!authz.allowed) {
      logSecurityAudit(getPool(), {
        userId: req.user?.userId,
        userEmail: req.user?.email,
        role: req.user?.role,
        action: 'CAMPAIGN_PROGRAMS_WRITE_DENIED',
        resource: req.originalUrl,
        outcome: 'BLOCKED',
        details: { programId, ownerCandidateId: existingRow.candidate_id, code: authz.code },
        ip: req.ip
      });
      return { errorStatus: authz.status, errorBody: { success: false, error: authz.error, code: authz.code } };
    }

    return { existingRow, scope };
  };

  // Fetch enriched program row (without lock, includes manager name, volunteer counts, progress count)
  const fetchSerializedProgramById = async (clientOrPool, programId) => {
    const pRes = await clientOrPool.query(
      `SELECT p.*,
              c.campaign_code,
              c.title AS campaign_title,
              COALESCE(cm.name, p.responsible_manager_name) AS resolved_manager_name,
              COALESCE(va_stats.assigned_count, 0) AS assigned_volunteers_count,
              COALESCE(va_stats.present_count, 0) AS present_volunteers_count,
              COALESCE(pu_stats.updates_count, 0) AS progress_updates_count
       FROM campaign_programs p
       JOIN campaigns c ON p.campaign_id = c.id
       LEFT JOIN campaign_managers cm ON cm.id = p.responsible_manager_id
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE status != 'Removed')::int AS assigned_count,
                COUNT(*) FILTER (WHERE status != 'Removed' AND attendance_status = 'Present')::int AS present_count
         FROM campaign_program_volunteer_assignments
         WHERE program_id = p.id
       ) va_stats ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS updates_count
         FROM campaign_program_progress_updates
         WHERE program_id = p.id
       ) pu_stats ON true
       WHERE p.id = $1;`,
      [programId]
    );
    if (pRes.rows.length === 0) return null;

    const assignedVolsRes = await clientOrPool.query(
      `SELECT cpva.*,
              v.name AS live_volunteer_name,
              v.phone AS volunteer_phone,
              v.email AS volunteer_email,
              v.assigned_booth AS volunteer_booth,
              v.ward AS volunteer_ward,
              v.designation AS volunteer_designation
       FROM campaign_program_volunteer_assignments cpva
       JOIN volunteers v ON v.id = cpva.volunteer_id
       WHERE cpva.program_id = $1 AND cpva.status != 'Removed'
       ORDER BY cpva.assigned_at DESC, cpva.id DESC;`,
      [programId]
    );

    const row = pRes.rows[0];
    row.assigned_volunteers = (assignedVolsRes.rows || []).map(serializeVolunteerAssignment);
    return serializeCampaignProgram(row);
  };

  // GET /api/campaigns/:candidateId/programs/eligible-assignees — Real DB eligible managers & volunteers
  router.get('/api/campaigns/:candidateId/programs/eligible-assignees', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });
    }

    try {
      await ensureTableReady();
      const { candidateId } = req.params;
      const scope = await resolveCandidateAndCampaignScope(pool, candidateId);
      const authz = await authorizeCandidateAccess(pool, req.user, candidateId, scope);

      if (!authz.allowed) {
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }
      if (!scope || !scope.candRow) {
        return res.status(404).json({ success: false, error: 'Candidate not found.', code: 'CANDIDATE_NOT_FOUND' });
      }
      if (!scope.campaign) {
        return res.status(409).json({ success: false, error: 'No active campaign exists for this candidate.', code: 'CAMPAIGN_NOT_FOUND' });
      }

      const assignees = await fetchEligibleAssignees(pool, scope);
      return res.json({
        success: true,
        candidateId: scope.canonicalCandidateId,
        campaignId: scope.campaign.id,
        managers: assignees.managers,
        volunteers: assignees.volunteers
      });
    } catch (err) {
      console.error('[CampaignPrograms Eligible Assignees GET Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'ELIGIBLE_ASSIGNEES_FAILED' });
    }
  });

  // GET /api/campaigns/:candidateId/programs — Read-only fetch from PostgreSQL (with assignment & progress counts)
  router.get('/api/campaigns/:candidateId/programs', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });
    }

    try {
      await ensureTableReady();
      const { candidateId } = req.params;
      const scope = await resolveCandidateAndCampaignScope(pool, candidateId);
      const authz = await authorizeCandidateAccess(pool, req.user, candidateId, scope);

      if (!authz.allowed) {
        logSecurityAudit(pool, {
          userId: req.user?.userId,
          userEmail: req.user?.email,
          role: req.user?.role,
          action: 'CAMPAIGN_PROGRAMS_READ_DENIED',
          resource: req.originalUrl,
          outcome: 'BLOCKED',
          details: { candidateId, code: authz.code },
          ip: req.ip
        });
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }

      if (!scope || !scope.candRow) {
        return res.status(404).json({ success: false, error: 'Candidate not found.', code: 'CANDIDATE_NOT_FOUND' });
      }

      if (!scope.campaign) {
        return res.status(409).json({
          success: false,
          error: 'No active campaign exists for this candidate.',
          code: 'CAMPAIGN_NOT_FOUND'
        });
      }

      const campaignIds = scope.campaigns.map((c) => c.id);
      const pRes = await pool.query(
        `SELECT p.*,
                c.campaign_code,
                c.title AS campaign_title,
                COALESCE(cm.name, p.responsible_manager_name) AS resolved_manager_name,
                COALESCE(va_stats.assigned_count, 0) AS assigned_volunteers_count,
                COALESCE(va_stats.present_count, 0) AS present_volunteers_count,
                COALESCE(pu_stats.updates_count, 0) AS progress_updates_count
         FROM campaign_programs p
         JOIN campaigns c ON p.campaign_id = c.id
         LEFT JOIN campaign_managers cm ON cm.id = p.responsible_manager_id
         LEFT JOIN LATERAL (
           SELECT COUNT(*) FILTER (WHERE status != 'Removed')::int AS assigned_count,
                  COUNT(*) FILTER (WHERE status != 'Removed' AND attendance_status = 'Present')::int AS present_count
           FROM campaign_program_volunteer_assignments
           WHERE program_id = p.id
         ) va_stats ON true
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS updates_count
           FROM campaign_program_progress_updates
           WHERE program_id = p.id
         ) pu_stats ON true
         WHERE (p.candidate_id = ANY($1::text[]) OR p.campaign_id = ANY($2::int[]))
           AND (c.campaign_status IS NULL OR c.campaign_status != 'deleted')
         ORDER BY p.created_at DESC, p.id DESC;`,
        [scope.ownershipIds, campaignIds]
      );

      // Attach assigned volunteers in a single read-only batch query
      const progIds = (pRes.rows || []).map((r) => r.id);
      const volMap = new Map();
      if (progIds.length > 0) {
        const avRes = await pool.query(
          `SELECT cpva.*,
                  v.name AS live_volunteer_name,
                  v.phone AS volunteer_phone,
                  v.email AS volunteer_email,
                  v.assigned_booth AS volunteer_booth,
                  v.ward AS volunteer_ward,
                  v.designation AS volunteer_designation
           FROM campaign_program_volunteer_assignments cpva
           JOIN volunteers v ON v.id = cpva.volunteer_id
           WHERE cpva.program_id = ANY($1::int[]) AND cpva.status != 'Removed'
           ORDER BY cpva.assigned_at DESC, cpva.id DESC;`,
          [progIds]
        );
        for (const r of avRes.rows || []) {
          if (!volMap.has(r.program_id)) volMap.set(r.program_id, []);
          volMap.get(r.program_id).push(serializeVolunteerAssignment(r));
        }
      }

      const programs = (pRes.rows || []).map((row) =>
        serializeCampaignProgram({
          ...row,
          assigned_volunteers: volMap.get(row.id) || []
        })
      );

      return res.json({
        success: true,
        candidateId: scope.canonicalCandidateId,
        campaignId: scope.campaign.id,
        programs
      });
    } catch (err) {
      console.error('[CampaignPrograms GET Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAMS_READ_FAILED' });
    }
  });

  // POST /api/campaigns/:candidateId/programs — Validated transactional INSERT into PostgreSQL
  router.post('/api/campaigns/:candidateId/programs', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });
    }

    let client;
    try {
      await ensureTableReady();
      const { candidateId } = req.params;
      const body = req.body || {};
      const {
        name,
        type,
        date,
        time,
        location,
        candidate,
        campaignTeam,
        responsibleManagerId,
        volunteers,
        objective,
        expectedParticipants,
        status,
        campaignId
      } = body;

      const cleanName = typeof name === 'string' ? name.trim() : '';
      const cleanType = typeof type === 'string' ? type.trim() : '';
      const cleanDate = typeof date === 'string' ? date.trim() : '';
      const cleanTime = typeof time === 'string' ? time.trim() : '';
      const cleanLocation = typeof location === 'string' ? location.trim() : '';
      const cleanTeam = typeof campaignTeam === 'string' ? campaignTeam.trim() : '';
      const cleanObjective = typeof objective === 'string' ? objective.trim() : '';
      const cleanStatus = status ? String(status).trim() : 'Scheduled';

      if (!cleanName || cleanName.length > 255) {
        return res.status(400).json({ success: false, error: 'Program Name is required (max 255 characters).', code: 'VALIDATION_ERROR' });
      }
      if (!ALLOWED_PROGRAM_TYPES.includes(cleanType)) {
        return res.status(400).json({ success: false, error: `Invalid Program Type. Allowed values: ${ALLOWED_PROGRAM_TYPES.join(', ')}.`, code: 'VALIDATION_ERROR' });
      }
      if (!cleanDate || cleanDate.length > 100) {
        return res.status(400).json({ success: false, error: 'Program Date is required.', code: 'VALIDATION_ERROR' });
      }
      if (!cleanTime || cleanTime.length > 50) {
        return res.status(400).json({ success: false, error: 'Program Time is required.', code: 'VALIDATION_ERROR' });
      }
      if (!cleanLocation || cleanLocation.length > 255) {
        return res.status(400).json({ success: false, error: 'Venue / Location is required (max 255 characters).', code: 'VALIDATION_ERROR' });
      }
      if (!cleanTeam || cleanTeam.length > 255) {
        return res.status(400).json({ success: false, error: 'Assigned Team is required (max 255 characters).', code: 'VALIDATION_ERROR' });
      }
      if (!ALLOWED_PROGRAM_STATUSES.includes(cleanStatus)) {
        return res.status(400).json({ success: false, error: `Invalid status. Allowed values: ${ALLOWED_PROGRAM_STATUSES.join(', ')}.`, code: 'VALIDATION_ERROR' });
      }

      const parsedVols = parseOptionalNonNegativeInt(volunteers, 'Assigned Volunteers');
      if (!parsedVols.valid) {
        return res.status(400).json({ success: false, error: parsedVols.error, code: 'VALIDATION_ERROR' });
      }
      const parsedExpected = parseOptionalNonNegativeInt(expectedParticipants, 'Expected Attendees');
      if (!parsedExpected.valid) {
        return res.status(400).json({ success: false, error: parsedExpected.error, code: 'VALIDATION_ERROR' });
      }

      client = await pool.connect();
      await client.query('BEGIN');

      const scope = await resolveCandidateAndCampaignScope(client, candidateId, campaignId);
      const authz = await authorizeCandidateAccess(client, req.user, candidateId, scope);
      if (!authz.allowed) {
        await client.query('ROLLBACK');
        logSecurityAudit(pool, {
          userId: req.user?.userId,
          userEmail: req.user?.email,
          role: req.user?.role,
          action: 'CAMPAIGN_PROGRAMS_CREATE_DENIED',
          resource: req.originalUrl,
          outcome: 'BLOCKED',
          details: { candidateId, code: authz.code },
          ip: req.ip
        });
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }

      if (!scope || !scope.candRow) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Candidate not found.', code: 'CANDIDATE_NOT_FOUND' });
      }
      if (scope.campaignMismatch) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          error: `Forbidden: Campaign "${campaignId}" does not belong to candidate ${scope.canonicalCandidateId}.`,
          code: 'CAMPAIGN_TARGET_MISMATCH'
        });
      }
      if (!scope.campaign) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'No active campaign exists for this candidate. Provision a campaign first.',
          code: 'CAMPAIGN_NOT_FOUND'
        });
      }

      const actorRef = getActorRef(req);
      let resolvedMgr = null;
      if (responsibleManagerId && String(responsibleManagerId).trim()) {
        resolvedMgr = await resolveEligibleManagerForScope(client, scope.ownershipIds, responsibleManagerId);
        if (resolvedMgr === false) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            error: `Responsible manager or team member "${String(responsibleManagerId).trim()}" is not eligible or does not belong to this candidate's campaign.`,
            code: 'INVALID_TEAM_REFERENCE'
          });
        }
      }

      const cleanCandidateName = typeof candidate === 'string' && candidate.trim()
        ? candidate.trim()
        : scope.candidateName;

      const insRes = await client.query(
        `INSERT INTO campaign_programs (
           candidate_id, campaign_id, name, type, program_date, program_time,
           location, candidate_name, campaign_team, responsible_manager_id,
           responsible_manager_name, manager_assigned_by, manager_assigned_at,
           volunteers, objective, expected_participants, status,
           status_changed_at, status_changed_by, created_by, updated_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, CURRENT_TIMESTAMP, $18, $19, $20)
         RETURNING *;`,
        [
          scope.canonicalCandidateId,
          scope.campaign.id,
          cleanName,
          cleanType,
          cleanDate,
          cleanTime,
          cleanLocation,
          cleanCandidateName,
          cleanTeam,
          resolvedMgr ? resolvedMgr.managerId : null,
          resolvedMgr ? resolvedMgr.name : null,
          resolvedMgr ? actorRef || null : null,
          resolvedMgr ? new Date() : null,
          parsedVols.value,
          cleanObjective || null,
          parsedExpected.value,
          cleanStatus,
          actorRef || null,
          actorRef || null,
          actorRef || null
        ]
      );

      if (insRes.rowCount !== 1 || !insRes.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(500).json({
          success: false,
          error: 'Expected 1 inserted campaign program row. Transaction rolled back.',
          code: 'UNEXPECTED_ROW_COUNT'
        });
      }

      const insertedRow = insRes.rows[0];
      await insertProgramAudit(client, req, 'CREATE_CAMPAIGN_PROGRAM', insertedRow.id, {
        candidate_id: insertedRow.candidate_id,
        campaign_id: insertedRow.campaign_id,
        name: insertedRow.name,
        type: insertedRow.type,
        program_date: insertedRow.program_date,
        program_time: insertedRow.program_time,
        location: insertedRow.location,
        campaign_team: insertedRow.campaign_team,
        responsible_manager_id: insertedRow.responsible_manager_id,
        responsible_manager_name: insertedRow.responsible_manager_name,
        volunteers: insertedRow.volunteers,
        expected_participants: insertedRow.expected_participants,
        status: insertedRow.status
      });

      await client.query('COMMIT');

      const serialized = await fetchSerializedProgramById(client, insertedRow.id);
      return res.status(201).json({
        success: true,
        message: 'Campaign program saved to PostgreSQL.',
        program: serialized
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms POST Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_CREATE_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // PUT /api/campaigns/programs/:id — Validated transactional UPDATE with rescheduling & manager validation
  router.put('/api/campaigns/programs/:id', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) {
      return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });
    }

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }

      const { existingRow, scope } = loaded;

      const body = req.body || {};
      const {
        name,
        type,
        date,
        time,
        location,
        campaignTeam,
        responsibleManagerId,
        volunteers,
        objective,
        expectedParticipants,
        status,
        rescheduleReason
      } = body;

      if (body.candidateId && scope && !scope.ownershipIds.includes(resolveCanonicalCandidateId(body.candidateId) || String(body.candidateId)) && !scope.ownershipIds.includes(String(body.candidateId))) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Target candidateId does not match program owner.',
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
      }

      if (type !== undefined && !ALLOWED_PROGRAM_TYPES.includes(String(type).trim())) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: `Invalid Program Type. Allowed values: ${ALLOWED_PROGRAM_TYPES.join(', ')}.`, code: 'VALIDATION_ERROR' });
      }
      if (status !== undefined && !ALLOWED_PROGRAM_STATUSES.includes(String(status).trim())) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: `Invalid status. Allowed values: ${ALLOWED_PROGRAM_STATUSES.join(', ')}.`, code: 'VALIDATION_ERROR' });
      }
      if (name !== undefined && (!String(name).trim() || String(name).trim().length > 255)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Program Name cannot be empty (max 255 characters).', code: 'VALIDATION_ERROR' });
      }
      if (location !== undefined && (!String(location).trim() || String(location).trim().length > 255)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Venue / Location cannot be empty (max 255 characters).', code: 'VALIDATION_ERROR' });
      }
      if (date !== undefined && (!String(date).trim() || String(date).trim().length > 100)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Program Date cannot be empty.', code: 'VALIDATION_ERROR' });
      }
      if (time !== undefined && (!String(time).trim() || String(time).trim().length > 50)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Program Time cannot be empty.', code: 'VALIDATION_ERROR' });
      }
      if (campaignTeam !== undefined && (!String(campaignTeam).trim() || String(campaignTeam).trim().length > 255)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Assigned Team cannot be empty.', code: 'VALIDATION_ERROR' });
      }

      const hasVols = Object.prototype.hasOwnProperty.call(body, 'volunteers');
      const parsedVols = hasVols ? parseOptionalNonNegativeInt(volunteers, 'Assigned Volunteers') : { valid: true };
      if (!parsedVols.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedVols.error, code: 'VALIDATION_ERROR' });
      }

      const hasExpected = Object.prototype.hasOwnProperty.call(body, 'expectedParticipants');
      const parsedExpected = hasExpected ? parseOptionalNonNegativeInt(expectedParticipants, 'Expected Attendees') : { valid: true };
      if (!parsedExpected.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedExpected.error, code: 'VALIDATION_ERROR' });
      }

      const actorRef = getActorRef(req);
      const updates = [];
      const params = [];
      let idx = 1;

      if (name !== undefined) {
        updates.push(`name = $${idx++}`);
        params.push(String(name).trim());
      }
      if (type !== undefined) {
        updates.push(`type = $${idx++}`);
        params.push(String(type).trim());
      }

      const nextDate = date !== undefined ? String(date).trim() : existingRow.program_date;
      const nextTime = time !== undefined ? String(time).trim() : existingRow.program_time;
      const nextLocation = location !== undefined ? String(location).trim() : existingRow.location;
      const scheduleChanged =
        (date !== undefined && nextDate !== existingRow.program_date) ||
        (time !== undefined && nextTime !== existingRow.program_time) ||
        (location !== undefined && nextLocation !== existingRow.location);

      if (date !== undefined) {
        updates.push(`program_date = $${idx++}`);
        params.push(nextDate);
      }
      if (time !== undefined) {
        updates.push(`program_time = $${idx++}`);
        params.push(nextTime);
      }
      if (location !== undefined) {
        updates.push(`location = $${idx++}`);
        params.push(nextLocation);
      }
      if (scheduleChanged) {
        updates.push(`reschedule_count = COALESCE(reschedule_count, 0) + 1`);
        updates.push(`last_rescheduled_at = CURRENT_TIMESTAMP`);
        updates.push(`last_rescheduled_by = $${idx++}`);
        params.push(actorRef || null);
        if (rescheduleReason !== undefined) {
          updates.push(`reschedule_reason = $${idx++}`);
          params.push(String(rescheduleReason).trim() || null);
        }
      }

      if (campaignTeam !== undefined) {
        updates.push(`campaign_team = $${idx++}`);
        params.push(String(campaignTeam).trim());
      }

      let managerChangeInfo = null;
      if (responsibleManagerId !== undefined) {
        const cleanMgrInput = responsibleManagerId ? String(responsibleManagerId).trim() : '';
        if (cleanMgrInput) {
          const resolvedMgr = await resolveEligibleManagerForScope(client, scope.ownershipIds, cleanMgrInput);
          if (resolvedMgr === false) {
            await client.query('ROLLBACK');
            return res.status(400).json({
              success: false,
              error: `Responsible manager "${cleanMgrInput}" is not eligible or does not belong to this candidate's campaign.`,
              code: 'INVALID_TEAM_REFERENCE'
            });
          }
          if (resolvedMgr.managerId !== existingRow.responsible_manager_id) {
            managerChangeInfo = {
              type: 'ASSIGN_PROGRAM_MANAGER',
              previousManagerId: existingRow.responsible_manager_id || null,
              previousManagerName: existingRow.responsible_manager_name || null,
              newManagerId: resolvedMgr.managerId,
              newManagerName: resolvedMgr.name
            };
            updates.push(`manager_assigned_by = $${idx++}`);
            params.push(actorRef || null);
            updates.push(`manager_assigned_at = CURRENT_TIMESTAMP`);
          }
          updates.push(`responsible_manager_id = $${idx++}`);
          params.push(resolvedMgr.managerId);
          updates.push(`responsible_manager_name = $${idx++}`);
          params.push(resolvedMgr.name);
        } else {
          if (existingRow.responsible_manager_id) {
            managerChangeInfo = {
              type: 'REMOVE_PROGRAM_MANAGER',
              previousManagerId: existingRow.responsible_manager_id,
              previousManagerName: existingRow.responsible_manager_name || null,
              newManagerId: null,
              newManagerName: null
            };
          }
          updates.push(`responsible_manager_id = NULL`);
          updates.push(`responsible_manager_name = NULL`);
          updates.push(`manager_assigned_by = $${idx++}`);
          params.push(actorRef || null);
          updates.push(`manager_assigned_at = CURRENT_TIMESTAMP`);
        }
      }

      if (hasVols) {
        updates.push(`volunteers = $${idx++}`);
        params.push(parsedVols.value);
      }
      if (objective !== undefined) {
        updates.push(`objective = $${idx++}`);
        params.push(String(objective).trim() || null);
      }
      if (hasExpected) {
        updates.push(`expected_participants = $${idx++}`);
        params.push(parsedExpected.value);
      }
      if (status !== undefined) {
        const cleanStatus = String(status).trim();
        if (existingRow.status === 'Cancelled' && cleanStatus === 'Completed') {
          await client.query('ROLLBACK');
          return res.status(409).json({
            success: false,
            error: 'Cancelled programs cannot be marked completed.',
            code: 'INVALID_STATUS_TRANSITION'
          });
        }
        updates.push(`status = $${idx++}`);
        params.push(cleanStatus);
        if (cleanStatus !== existingRow.status) {
          updates.push(`status_changed_at = CURRENT_TIMESTAMP`);
          updates.push(`status_changed_by = $${idx++}`);
          params.push(actorRef || null);
          if (cleanStatus === 'In Progress' && !existingRow.started_at) {
            updates.push(`started_at = CURRENT_TIMESTAMP`);
            updates.push(`started_by = $${idx++}`);
            params.push(actorRef || null);
          } else if (cleanStatus === 'Completed') {
            updates.push(`completed_at = CURRENT_TIMESTAMP`);
            updates.push(`completed_by = $${idx++}`);
            params.push(actorRef || null);
          } else if (cleanStatus === 'Cancelled') {
            updates.push(`cancelled_at = CURRENT_TIMESTAMP`);
            updates.push(`cancelled_by = $${idx++}`);
            params.push(actorRef || null);
          }
        }
      }

      if (updates.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'No updatable program fields provided.', code: 'NO_UPDATABLE_FIELDS' });
      }

      updates.push(`updated_by = $${idx++}`);
      params.push(actorRef || null);
      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      params.push(programId);

      const updRes = await client.query(
        `UPDATE campaign_programs
         SET ${updates.join(', ')}
         WHERE id = $${idx}
         RETURNING *;`,
        params
      );

      if (updRes.rowCount !== 1 || !updRes.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(500).json({
          success: false,
          error: 'Expected 1 updated campaign program row. Transaction rolled back.',
          code: 'UNEXPECTED_ROW_COUNT'
        });
      }

      const updatedRow = updRes.rows[0];
      await insertProgramAudit(client, req, 'UPDATE_CAMPAIGN_PROGRAM', updatedRow.id, {
        candidate_id: updatedRow.candidate_id,
        campaign_id: updatedRow.campaign_id,
        previous: {
          name: existingRow.name,
          type: existingRow.type,
          program_date: existingRow.program_date,
          program_time: existingRow.program_time,
          location: existingRow.location,
          campaign_team: existingRow.campaign_team,
          responsible_manager_id: existingRow.responsible_manager_id,
          volunteers: existingRow.volunteers,
          expected_participants: existingRow.expected_participants,
          status: existingRow.status
        },
        updated: {
          name: updatedRow.name,
          type: updatedRow.type,
          program_date: updatedRow.program_date,
          program_time: updatedRow.program_time,
          location: updatedRow.location,
          campaign_team: updatedRow.campaign_team,
          responsible_manager_id: updatedRow.responsible_manager_id,
          volunteers: updatedRow.volunteers,
          expected_participants: updatedRow.expected_participants,
          status: updatedRow.status
        }
      });

      if (scheduleChanged) {
        await insertProgramAudit(client, req, 'RESCHEDULE_CAMPAIGN_PROGRAM', updatedRow.id, {
          candidate_id: updatedRow.candidate_id,
          campaign_id: updatedRow.campaign_id,
          previous_schedule: {
            program_date: existingRow.program_date,
            program_time: existingRow.program_time,
            location: existingRow.location
          },
          new_schedule: {
            program_date: updatedRow.program_date,
            program_time: updatedRow.program_time,
            location: updatedRow.location
          },
          reason: updatedRow.reschedule_reason || null,
          reschedule_count: updatedRow.reschedule_count
        });
      }

      if (managerChangeInfo) {
        await insertProgramAudit(client, req, managerChangeInfo.type, updatedRow.id, {
          candidate_id: updatedRow.candidate_id,
          campaign_id: updatedRow.campaign_id,
          ...managerChangeInfo
        });
      }

      await client.query('COMMIT');

      const serialized = await fetchSerializedProgramById(client, updatedRow.id);
      return res.json({
        success: true,
        message: 'Campaign program updated in PostgreSQL.',
        program: serialized
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms PUT Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_UPDATE_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // POST /api/campaigns/programs/:id/reschedule — Dedicated rescheduling workflow with audit trail
  router.post('/api/campaigns/programs/:id/reschedule', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const { date, time, location, reason } = req.body || {};
    const cleanDate = typeof date === 'string' ? date.trim() : '';
    const cleanTime = typeof time === 'string' ? time.trim() : '';
    const cleanLocation = typeof location === 'string' ? location.trim() : '';
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow } = loaded;

      if (!cleanDate || cleanDate.length > 100) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'New Program Date is required.', code: 'VALIDATION_ERROR' });
      }
      if (!cleanTime || cleanTime.length > 50) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'New Program Time is required.', code: 'VALIDATION_ERROR' });
      }
      if (!cleanLocation || cleanLocation.length > 255) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Venue / Location is required (max 255 characters).', code: 'VALIDATION_ERROR' });
      }

      if (existingRow.status === 'Completed' || existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: `Cannot reschedule a program that is already ${existingRow.status}.`,
          code: 'INVALID_STATUS_TRANSITION'
        });
      }

      if (
        cleanDate === existingRow.program_date &&
        cleanTime === existingRow.program_time &&
        cleanLocation === existingRow.location
      ) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: 'Provide an updated date, time, or location to reschedule this program.',
          code: 'NO_SCHEDULE_CHANGE'
        });
      }

      const actorRef = getActorRef(req);
      const updRes = await client.query(
        `UPDATE campaign_programs
         SET program_date = $1,
             program_time = $2,
             location = $3,
             reschedule_count = COALESCE(reschedule_count, 0) + 1,
             last_rescheduled_at = CURRENT_TIMESTAMP,
             last_rescheduled_by = $4,
             reschedule_reason = $5,
             updated_by = $4,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6
         RETURNING *;`,
        [cleanDate, cleanTime, cleanLocation, actorRef || null, cleanReason || null, programId]
      );

      const updatedRow = updRes.rows[0];
      await insertProgramAudit(client, req, 'RESCHEDULE_CAMPAIGN_PROGRAM', programId, {
        candidate_id: updatedRow.candidate_id,
        campaign_id: updatedRow.campaign_id,
        previous_schedule: {
          program_date: existingRow.program_date,
          program_time: existingRow.program_time,
          location: existingRow.location
        },
        new_schedule: {
          program_date: updatedRow.program_date,
          program_time: updatedRow.program_time,
          location: updatedRow.location
        },
        reason: cleanReason || null,
        reschedule_count: updatedRow.reschedule_count
      });

      await client.query('COMMIT');
      const serialized = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: 'Program schedule updated and recorded in audit history.',
        program: serialized
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Reschedule Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_RESCHEDULE_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // PUT /api/campaigns/programs/:id/manager — Eligible manager assignment / removal
  router.put('/api/campaigns/programs/:id/manager', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const { responsibleManagerId } = req.body || {};

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow, scope } = loaded;

      const actorRef = getActorRef(req);
      const cleanMgrId = responsibleManagerId ? String(responsibleManagerId).trim() : '';
      let resolvedMgr = null;

      if (cleanMgrId) {
        resolvedMgr = await resolveEligibleManagerForScope(client, scope.ownershipIds, cleanMgrId);
        if (resolvedMgr === false) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            error: `Manager "${cleanMgrId}" is not eligible or does not belong to this candidate's campaign.`,
            code: 'INVALID_TEAM_REFERENCE'
          });
        }
      }

      const nextMgrId = resolvedMgr ? resolvedMgr.managerId : null;
      const nextMgrName = resolvedMgr ? resolvedMgr.name : null;

      await client.query(
        `UPDATE campaign_programs
         SET responsible_manager_id = $1,
             responsible_manager_name = $2,
             manager_assigned_by = $3,
             manager_assigned_at = CURRENT_TIMESTAMP,
             updated_by = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4;`,
        [nextMgrId, nextMgrName, actorRef || null, programId]
      );

      const actionName = nextMgrId ? 'ASSIGN_PROGRAM_MANAGER' : 'REMOVE_PROGRAM_MANAGER';
      await insertProgramAudit(client, req, actionName, programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        previous_manager_id: existingRow.responsible_manager_id || null,
        previous_manager_name: existingRow.responsible_manager_name || null,
        new_manager_id: nextMgrId,
        new_manager_name: nextMgrName,
        source: resolvedMgr?.source || null
      });

      await client.query('COMMIT');
      const serialized = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: nextMgrId ? `Manager "${nextMgrName}" assigned to program.` : 'Responsible manager removed from program.',
        program: serialized
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Assign Manager Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'MANAGER_ASSIGNMENT_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // GET /api/campaigns/programs/:id/volunteers — List volunteer assignments for program
  router.get('/api/campaigns/programs/:id/volunteers', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    try {
      await ensureTableReady();
      const progRes = await pool.query(`SELECT id, candidate_id, campaign_id FROM campaign_programs WHERE id = $1;`, [programId]);
      if (progRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign program not found.', code: 'PROGRAM_NOT_FOUND' });
      }
      const prog = progRes.rows[0];
      const scope = await resolveCandidateAndCampaignScope(pool, prog.candidate_id);
      const authz = await authorizeCandidateAccess(pool, req.user, prog.candidate_id, scope);
      if (!authz.allowed) {
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }

      const avRes = await pool.query(
        `SELECT cpva.*,
                v.name AS live_volunteer_name,
                v.phone AS volunteer_phone,
                v.email AS volunteer_email,
                v.assigned_booth AS volunteer_booth,
                v.ward AS volunteer_ward,
                v.designation AS volunteer_designation
         FROM campaign_program_volunteer_assignments cpva
         JOIN volunteers v ON v.id = cpva.volunteer_id
         WHERE cpva.program_id = $1 AND cpva.status != 'Removed'
         ORDER BY cpva.assigned_at DESC, cpva.id DESC;`,
        [programId]
      );

      return res.json({
        success: true,
        programId,
        assignments: (avRes.rows || []).map(serializeVolunteerAssignment)
      });
    } catch (err) {
      console.error('[CampaignPrograms Volunteers GET Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_VOLUNTEERS_READ_FAILED' });
    }
  });

  // POST /api/campaigns/programs/:id/volunteers — Assign existing eligible volunteer (duplicate-safe)
  router.post('/api/campaigns/programs/:id/volunteers', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const { volunteerId, assignedRole } = req.body || {};
    const cleanVolId = volunteerId ? String(volunteerId).trim() : '';

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow, scope } = loaded;

      if (!cleanVolId) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Valid volunteerId is required.', code: 'VALIDATION_ERROR' });
      }

      if (existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Cannot assign volunteers to a cancelled program.',
          code: 'PROGRAM_CANCELLED'
        });
      }

      // Verify volunteer exists, is active/non-deleted, and belongs to THIS candidate's scope
      const volRes = await client.query(
        `SELECT id, user_id, candidate_id, campaign_id, name, phone, email, assigned_booth, ward, role, designation, status, is_active, is_deleted
         FROM volunteers
         WHERE id = $1
         LIMIT 1;`,
        [cleanVolId]
      );

      if (volRes.rows.length === 0 || volRes.rows[0].is_deleted === true) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: `Volunteer "${cleanVolId}" does not exist.`,
          code: 'VOLUNTEER_NOT_FOUND'
        });
      }

      const vol = volRes.rows[0];
      if (!scope.ownershipIds.includes(String(vol.candidate_id))) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          error: `Forbidden: Volunteer "${vol.name}" (${cleanVolId}) belongs to another candidate/campaign scope.`,
          code: 'FORBIDDEN_VOLUNTEER_SCOPE'
        });
      }

      if (vol.is_active === false || ['deleted', 'rejected', 'suspended', 'inactive'].includes(String(vol.status || '').toLowerCase())) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: `Volunteer "${vol.name}" is not currently active for assignment (status: ${vol.status}).`,
          code: 'VOLUNTEER_INELIGIBLE'
        });
      }

      // Prevent duplicate active assignment
      const dupRes = await client.query(
        `SELECT id FROM campaign_program_volunteer_assignments
         WHERE program_id = $1 AND volunteer_id = $2 AND status != 'Removed'
         LIMIT 1;`,
        [programId, cleanVolId]
      );
      if (dupRes.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: `Volunteer "${vol.name}" is already assigned to this program.`,
          code: 'DUPLICATE_VOLUNTEER_ASSIGNMENT'
        });
      }

      const actorRef = getActorRef(req);
      const cleanRole = typeof assignedRole === 'string' && assignedRole.trim()
        ? assignedRole.trim().slice(0, 100)
        : (vol.designation || vol.role || 'Field Volunteer');

      const insRes = await client.query(
        `INSERT INTO campaign_program_volunteer_assignments (
           program_id, candidate_id, campaign_id, volunteer_id, volunteer_name,
           assigned_role, assigned_by, assigned_by_email, assigned_at, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, 'Assigned')
         RETURNING *;`,
        [
          programId,
          existingRow.candidate_id,
          existingRow.campaign_id,
          vol.id,
          vol.name,
          cleanRole,
          actorRef || 'unknown',
          req.user?.email || null
        ]
      );

      await insertProgramAudit(client, req, 'ASSIGN_PROGRAM_VOLUNTEER', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        assignment_id: insRes.rows[0].id,
        volunteer_id: vol.id,
        volunteer_name: vol.name,
        assigned_role: cleanRole
      });

      await client.query('COMMIT');

      const serializedProg = await fetchSerializedProgramById(client, programId);
      const assignment = serializeVolunteerAssignment({
        ...insRes.rows[0],
        live_volunteer_name: vol.name,
        volunteer_phone: vol.phone,
        volunteer_email: vol.email,
        volunteer_booth: vol.assigned_booth,
        volunteer_ward: vol.ward,
        volunteer_designation: vol.designation
      });

      return res.status(201).json({
        success: true,
        message: `Volunteer "${vol.name}" assigned to program.`,
        assignment,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      if (err?.code === '23505') {
        return res.status(409).json({
          success: false,
          error: 'Volunteer is already assigned to this program.',
          code: 'DUPLICATE_VOLUNTEER_ASSIGNMENT'
        });
      }
      console.error('[CampaignPrograms Assign Volunteer Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'VOLUNTEER_ASSIGNMENT_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // DELETE /api/campaigns/programs/:id/volunteers/:volunteerId — Remove volunteer assignment (preserves audit trail)
  router.delete('/api/campaigns/programs/:id/volunteers/:volunteerId', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    const volunteerId = req.params.volunteerId ? String(req.params.volunteerId).trim() : '';
    if (!Number.isInteger(programId) || programId <= 0 || !volunteerId) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID and volunteerId are required.', code: 'VALIDATION_ERROR' });
    }

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow } = loaded;

      const actorRef = getActorRef(req);
      const updRes = await client.query(
        `UPDATE campaign_program_volunteer_assignments
         SET status = 'Removed',
             removed_by = $1,
             removed_at = CURRENT_TIMESTAMP
         WHERE program_id = $2 AND volunteer_id = $3 AND status != 'Removed'
         RETURNING *;`,
        [actorRef || 'unknown', programId, volunteerId]
      );

      if (updRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: 'Active volunteer assignment not found for this program.',
          code: 'ASSIGNMENT_NOT_FOUND'
        });
      }

      const removedRow = updRes.rows[0];
      await insertProgramAudit(client, req, 'REMOVE_PROGRAM_VOLUNTEER', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        assignment_id: removedRow.id,
        volunteer_id: removedRow.volunteer_id,
        volunteer_name: removedRow.volunteer_name
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: `Volunteer "${removedRow.volunteer_name}" removed from program.`,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Remove Volunteer Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'VOLUNTEER_REMOVAL_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // PATCH /api/campaigns/programs/:id/volunteers/:volunteerId/attendance — Genuine volunteer attendance marking
  router.patch('/api/campaigns/programs/:id/volunteers/:volunteerId/attendance', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    const volunteerId = req.params.volunteerId ? String(req.params.volunteerId).trim() : '';
    const { attendanceStatus } = req.body || {};
    const cleanAttendance = typeof attendanceStatus === 'string' ? attendanceStatus.trim() : '';

    if (!Number.isInteger(programId) || programId <= 0 || !volunteerId) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID and volunteerId are required.', code: 'VALIDATION_ERROR' });
    }

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow } = loaded;

      if (!ALLOWED_ATTENDANCE_STATUSES.includes(cleanAttendance)) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: `Invalid attendanceStatus. Allowed values: ${ALLOWED_ATTENDANCE_STATUSES.join(', ')}.`,
          code: 'VALIDATION_ERROR'
        });
      }

      if (existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Cannot mark attendance on a cancelled program.',
          code: 'PROGRAM_CANCELLED'
        });
      }

      const actorRef = getActorRef(req);
      const nextAssignmentStatus = cleanAttendance === 'Present' ? 'Checked In' : 'Assigned';

      const updRes = await client.query(
        `UPDATE campaign_program_volunteer_assignments
         SET attendance_status = $1,
             status = $2,
             attendance_marked_at = CURRENT_TIMESTAMP,
             attendance_marked_by = $3
         WHERE program_id = $4 AND volunteer_id = $5 AND status != 'Removed'
         RETURNING *;`,
        [cleanAttendance, nextAssignmentStatus, actorRef || 'unknown', programId, volunteerId]
      );

      if (updRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: 'Active volunteer assignment not found for this program.',
          code: 'ASSIGNMENT_NOT_FOUND'
        });
      }

      const row = updRes.rows[0];
      await insertProgramAudit(client, req, 'MARK_PROGRAM_VOLUNTEER_ATTENDANCE', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        volunteer_id: row.volunteer_id,
        volunteer_name: row.volunteer_name,
        attendance_status: cleanAttendance
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: `Attendance recorded as ${cleanAttendance} for "${row.volunteer_name}".`,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Attendance Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'ATTENDANCE_UPDATE_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // GET /api/campaigns/programs/:id/progress — Read-only progress log & verified attendance summary
  router.get('/api/campaigns/programs/:id/progress', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    try {
      await ensureTableReady();
      const progRes = await pool.query(`SELECT id, candidate_id, campaign_id FROM campaign_programs WHERE id = $1;`, [programId]);
      if (progRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign program not found.', code: 'PROGRAM_NOT_FOUND' });
      }
      const prog = progRes.rows[0];
      const scope = await resolveCandidateAndCampaignScope(pool, prog.candidate_id);
      const authz = await authorizeCandidateAccess(pool, req.user, prog.candidate_id, scope);
      if (!authz.allowed) {
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }

      const puRes = await pool.query(
        `SELECT * FROM campaign_program_progress_updates
         WHERE program_id = $1
         ORDER BY recorded_at DESC, id DESC;`,
        [programId]
      );

      return res.json({
        success: true,
        programId,
        updates: (puRes.rows || []).map(serializeProgressUpdate)
      });
    } catch (err) {
      console.error('[CampaignPrograms Progress GET Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_PROGRESS_READ_FAILED' });
    }
  });

  // POST /api/campaigns/programs/:id/progress — Record database-backed progress update (no fabricated attendance)
  router.post('/api/campaigns/programs/:id/progress', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const {
      progressNotes,
      activitiesPerformed,
      responsiblePersonId,
      responsiblePersonName,
      plannedParticipants,
      actualParticipants,
      attendanceEvidenceType,
      attendanceEvidenceRef,
      evidenceItems
    } = req.body || {};

    const cleanNotes = typeof progressNotes === 'string' ? progressNotes.trim() : '';
    const cleanActivities = typeof activitiesPerformed === 'string' ? activitiesPerformed.trim() : '';

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow, scope } = loaded;

      if (!cleanNotes) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Progress notes are required.', code: 'VALIDATION_ERROR' });
      }

      const parsedPlanned = parseOptionalNonNegativeInt(plannedParticipants, 'Planned Participants');
      if (!parsedPlanned.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedPlanned.error, code: 'VALIDATION_ERROR' });
      }
      const parsedActual = parseOptionalNonNegativeInt(actualParticipants, 'Actual Participants');
      if (!parsedActual.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedActual.error, code: 'VALIDATION_ERROR' });
      }

      if (existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Cannot record progress updates on a cancelled program.',
          code: 'PROGRAM_CANCELLED'
        });
      }

      const evidenceCheck = await validateActualParticipantsEvidence(
        client,
        programId,
        scope,
        parsedActual.value,
        attendanceEvidenceType,
        attendanceEvidenceRef
      );
      if (!evidenceCheck.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: evidenceCheck.error,
          code: 'ATTENDANCE_EVIDENCE_REQUIRED'
        });
      }

      const actorRef = getActorRef(req);
      const cleanEvidenceItems = sanitizeEvidenceItems(evidenceItems);
      const respPersonId = responsiblePersonId ? String(responsiblePersonId).trim() : (existingRow.responsible_manager_id || null);
      const respPersonName =
        (typeof responsiblePersonName === 'string' && responsiblePersonName.trim())
          ? responsiblePersonName.trim()
          : (existingRow.responsible_manager_name || req.user?.name || req.user?.email || null);
      const effectivePlanned = parsedPlanned.value !== null ? parsedPlanned.value : existingRow.expected_participants;

      const insRes = await client.query(
        `INSERT INTO campaign_program_progress_updates (
           program_id, candidate_id, campaign_id, progress_notes, activities_performed,
           responsible_person_id, responsible_person_name, planned_participants,
           actual_participants, attendance_evidence_type, attendance_evidence_ref,
           evidence_items, recorded_by, recorded_by_name, recorded_by_email, recorded_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14, $15, CURRENT_TIMESTAMP)
         RETURNING *;`,
        [
          programId,
          existingRow.candidate_id,
          existingRow.campaign_id,
          cleanNotes,
          cleanActivities || null,
          respPersonId,
          respPersonName,
          effectivePlanned,
          parsedActual.value,
          evidenceCheck.evidenceType || null,
          evidenceCheck.evidenceRef || null,
          JSON.stringify(cleanEvidenceItems),
          actorRef || 'unknown',
          req.user?.name || null,
          req.user?.email || null
        ]
      );

      // Update latest progress summary on campaign_programs without overwriting actual_participants with null
      await client.query(
        `UPDATE campaign_programs
         SET progress_notes = $1,
             activities_performed = COALESCE($2, activities_performed),
             actual_participants = COALESCE($3, actual_participants),
             expected_participants = COALESCE($4, expected_participants),
             last_progress_at = CURRENT_TIMESTAMP,
             last_progress_by = $5,
             updated_by = $5,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6;`,
        [
          cleanNotes,
          cleanActivities || null,
          parsedActual.value,
          parsedPlanned.value,
          actorRef || null,
          programId
        ]
      );

      await insertProgramAudit(client, req, 'PROGRAM_PROGRESS_UPDATE', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        progress_update_id: insRes.rows[0].id,
        progress_notes: cleanNotes,
        activities_performed: cleanActivities || null,
        responsible_person_name: respPersonName,
        planned_participants: effectivePlanned,
        actual_participants: parsedActual.value,
        attendance_evidence_type: evidenceCheck.evidenceType || null,
        attendance_evidence_ref: evidenceCheck.evidenceRef || null
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.status(201).json({
        success: true,
        message: 'Program progress update recorded in PostgreSQL.',
        update: serializeProgressUpdate(insRes.rows[0]),
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Progress POST Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_PROGRESS_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // POST /api/campaigns/programs/:id/start — Transition Scheduled -> In Progress
  router.post('/api/campaigns/programs/:id/start', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow } = loaded;

      if (existingRow.status === 'Cancelled' || existingRow.status === 'Completed') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: `Cannot start a program with status "${existingRow.status}".`,
          code: 'INVALID_STATUS_TRANSITION'
        });
      }
      if (existingRow.status === 'In Progress') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Program is already In Progress.',
          code: 'ALREADY_IN_PROGRESS'
        });
      }

      const actorRef = getActorRef(req);
      await client.query(
        `UPDATE campaign_programs
         SET status = 'In Progress',
             status_changed_at = CURRENT_TIMESTAMP,
             status_changed_by = $1,
             started_at = CURRENT_TIMESTAMP,
             started_by = $1,
             updated_by = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2;`,
        [actorRef || null, programId]
      );

      await insertProgramAudit(client, req, 'START_CAMPAIGN_PROGRAM', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        previous_status: existingRow.status,
        new_status: 'In Progress'
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: `Program "${existingRow.name}" started (In Progress).`,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Start Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_START_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // POST /api/campaigns/programs/:id/complete — Transition Scheduled/In Progress -> Completed
  router.post('/api/campaigns/programs/:id/complete', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const {
      completionNotes,
      completionEvidence,
      actualParticipants,
      attendanceEvidenceType,
      attendanceEvidenceRef
    } = req.body || {};

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow, scope } = loaded;

      const parsedActual = parseOptionalNonNegativeInt(actualParticipants, 'Actual Participants');
      if (!parsedActual.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedActual.error, code: 'VALIDATION_ERROR' });
      }

      if (existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Cancelled programs cannot be marked completed.',
          code: 'INVALID_STATUS_TRANSITION'
        });
      }
      if (existingRow.status === 'Completed') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Program is already Completed.',
          code: 'ALREADY_COMPLETED'
        });
      }

      if (parsedActual.value !== null) {
        const evidenceCheck = await validateActualParticipantsEvidence(
          client,
          programId,
          scope,
          parsedActual.value,
          attendanceEvidenceType,
          attendanceEvidenceRef
        );
        if (!evidenceCheck.valid) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            error: evidenceCheck.error,
            code: 'ATTENDANCE_EVIDENCE_REQUIRED'
          });
        }
      }

      const actorRef = getActorRef(req);
      const cleanNotes = typeof completionNotes === 'string' ? completionNotes.trim() : '';
      const cleanEvidence = sanitizeEvidenceItems(completionEvidence);

      await client.query(
        `UPDATE campaign_programs
         SET status = 'Completed',
             status_changed_at = CURRENT_TIMESTAMP,
             status_changed_by = $1,
             completed_at = CURRENT_TIMESTAMP,
             completed_by = $1,
             completion_notes = COALESCE($2, completion_notes),
             completion_evidence = CASE WHEN jsonb_array_length($3::jsonb) > 0 THEN $3::jsonb ELSE completion_evidence END,
             actual_participants = COALESCE($4, actual_participants),
             updated_by = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5;`,
        [
          actorRef || null,
          cleanNotes || null,
          JSON.stringify(cleanEvidence),
          parsedActual.value,
          programId
        ]
      );

      await insertProgramAudit(client, req, 'COMPLETE_CAMPAIGN_PROGRAM', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        previous_status: existingRow.status,
        new_status: 'Completed',
        completion_notes: cleanNotes || null,
        completion_evidence: cleanEvidence,
        actual_participants: parsedActual.value ?? existingRow.actual_participants ?? null
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: `Program "${existingRow.name}" marked Completed.`,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Complete Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_COMPLETE_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // POST /api/campaigns/programs/:id/cancel — Transition Scheduled/In Progress -> Cancelled (requires reason)
  router.post('/api/campaigns/programs/:id/cancel', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    const { cancellationReason } = req.body || {};
    const cleanReason = typeof cancellationReason === 'string' ? cancellationReason.trim() : '';

    let client;
    try {
      await ensureTableReady();
      client = await pool.connect();
      await client.query('BEGIN');

      const loaded = await loadAuthorizedProgramForWrite(client, req, programId);
      if (loaded.errorStatus) {
        await client.query('ROLLBACK');
        return res.status(loaded.errorStatus).json(loaded.errorBody);
      }
      const { existingRow } = loaded;

      if (!cleanReason) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: 'Cancellation reason is required to cancel a program.',
          code: 'VALIDATION_ERROR'
        });
      }

      if (existingRow.status === 'Completed') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Completed programs cannot be cancelled.',
          code: 'INVALID_STATUS_TRANSITION'
        });
      }
      if (existingRow.status === 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Program is already Cancelled.',
          code: 'ALREADY_CANCELLED'
        });
      }

      const actorRef = getActorRef(req);
      await client.query(
        `UPDATE campaign_programs
         SET status = 'Cancelled',
             status_changed_at = CURRENT_TIMESTAMP,
             status_changed_by = $1,
             cancelled_at = CURRENT_TIMESTAMP,
             cancelled_by = $1,
             cancellation_reason = $2,
             updated_by = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3;`,
        [actorRef || null, cleanReason, programId]
      );

      await insertProgramAudit(client, req, 'CANCEL_CAMPAIGN_PROGRAM', programId, {
        candidate_id: existingRow.candidate_id,
        campaign_id: existingRow.campaign_id,
        previous_status: existingRow.status,
        new_status: 'Cancelled',
        cancellation_reason: cleanReason
      });

      await client.query('COMMIT');
      const serializedProg = await fetchSerializedProgramById(client, programId);
      return res.json({
        success: true,
        message: `Program "${existingRow.name}" cancelled.`,
        program: serializedProg
      });
    } catch (err) {
      if (client) await client.query('ROLLBACK').catch(() => {});
      console.error('[CampaignPrograms Cancel Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_CANCEL_FAILED' });
    } finally {
      if (client) client.release();
    }
  });

  // GET /api/campaigns/programs/:id/audit — Read-only audit history for program from platform audit_logs
  router.get('/api/campaigns/programs/:id/audit', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'PostgreSQL connection pool is unavailable.', code: 'DATABASE_UNAVAILABLE' });

    const programId = Number(req.params.id);
    if (!Number.isInteger(programId) || programId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid numeric program ID is required.', code: 'INVALID_PROGRAM_ID' });
    }

    try {
      await ensureTableReady();
      const progRes = await pool.query(`SELECT id, candidate_id, campaign_id FROM campaign_programs WHERE id = $1;`, [programId]);
      if (progRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Campaign program not found.', code: 'PROGRAM_NOT_FOUND' });
      }
      const prog = progRes.rows[0];
      const scope = await resolveCandidateAndCampaignScope(pool, prog.candidate_id);
      const authz = await authorizeCandidateAccess(pool, req.user, prog.candidate_id, scope);
      if (!authz.allowed) {
        return res.status(authz.status).json({ success: false, error: authz.error, code: authz.code });
      }

      const auditRes = await pool.query(
        `SELECT a.id, a.user_id, a.user_email, a.action, a.entity_type, a.entity_id, a.details, a.created_at, u.name AS user_name, u.user_code
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         WHERE a.entity_type = 'campaign_program' AND a.entity_id = $1
         ORDER BY a.created_at DESC, a.id DESC;`,
        [String(programId)]
      );

      return res.json({
        success: true,
        programId,
        auditLogs: (auditRes.rows || []).map((r) => ({
          id: r.id,
          userId: r.user_id,
          userCode: r.user_code || null,
          userName: r.user_name || r.user_email || (r.user_id ? `User #${r.user_id}` : 'System'),
          userEmail: r.user_email || null,
          action: r.action,
          entityType: r.entity_type,
          entityId: r.entity_id,
          details: r.details || {},
          createdAt: r.created_at
        }))
      });
    } catch (err) {
      console.error('[CampaignPrograms Audit GET Error]', err);
      return res.status(500).json({ success: false, error: err.message, code: 'PROGRAM_AUDIT_READ_FAILED' });
    }
  });

  ensureTableReady().catch((err) => {
    console.warn('[CampaignPrograms Table Init Warning]', err.message);
  });

  app.use(router);
  console.log('✅ [ROUTER] Campaign Programs REST APIs successfully mounted.');
}
