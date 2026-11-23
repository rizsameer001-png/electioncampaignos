/**
 * Campaign Opinion Surveys, Polling & Real-Time Critical Alerts (Batch 6)
 * PostgreSQL-backed persistence with strict candidate isolation,
 * privacy-safe anonymous vs identified survey response handling,
 * SQL-derived polling aggregation, and deduplicated event-driven critical alerts.
 */

import crypto from 'crypto';
import {
  requireAuth,
  isSuperAdmin,
  isOwnCandidate,
  resolveCanonicalCandidateId,
  logSecurityAudit
} from './authMiddleware.js';
import { realtimeHub, EVENT_TYPES } from './realtimeHub.js';

const DEV_EPHEMERAL_DEDUP_SECRET =
  process.env.NODE_ENV !== 'production' ? crypto.randomBytes(32).toString('hex') : null;

export function getDedupHmacSecret() {
  const configured = process.env.SURVEY_DEDUP_SECRET;
  if (configured && String(configured).trim()) {
    return String(configured).trim();
  }
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  const devJwt = process.env.JWT_SECRET;
  if (devJwt && String(devJwt).trim()) {
    return String(devJwt).trim();
  }
  return DEV_EPHEMERAL_DEDUP_SECRET;
}

export const ALLOWED_SURVEY_STATUSES = ['Draft', 'Published', 'Paused', 'Closed'];
export const ALLOWED_SURVEY_TYPES = [
  'Public Opinion',
  'Issue Priority Poll',
  'Constituency Sentiment',
  'Volunteer Pulse',
  'Booth Readiness',
  'Other'
];
export const ALLOWED_QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'yes_no',
  'rating_scale',
  'short_text',
  'long_text'
];
export const ALLOWED_ALERT_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const ALLOWED_ALERT_STATUSES = ['Open', 'Acknowledged', 'Resolved'];
export const ALLOWED_ALERT_CATEGORIES = [
  'Program',
  'Task',
  'Survey',
  'Budget',
  'Expense',
  'Booth',
  'Compliance',
  'Grievance',
  'System'
];

export const SURVEYS_ALERTS_SCHEMA_DDL = `
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS survey_type VARCHAR(80) NOT NULL DEFAULT 'Public Opinion';
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS purpose TEXT;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS start_date DATE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS end_date DATE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT true;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS allow_multiple_submissions BOOLEAN NOT NULL DEFAULT false;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS parent_survey_id VARCHAR(255);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS published_by VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS paused_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS paused_by VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS closed_by VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(255);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100);
  ALTER TABLE surveys ADD COLUMN IF NOT EXISTS updated_by_name VARCHAR(255);

  CREATE INDEX IF NOT EXISTS idx_surveys_candidate_id ON surveys (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_surveys_campaign_id ON surveys (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_surveys_status ON surveys (status);

  CREATE TABLE IF NOT EXISTS survey_questions (
    id VARCHAR(100) PRIMARY KEY,
    survey_id VARCHAR(255) NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(40) NOT NULL CHECK (question_type IN ('single_choice', 'multiple_choice', 'yes_no', 'rating_scale', 'short_text', 'long_text')),
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    rating_min INTEGER NOT NULL DEFAULT 1,
    rating_max INTEGER NOT NULL DEFAULT 5,
    is_required BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    survey_version INTEGER NOT NULL DEFAULT 1,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_sq_survey_id ON survey_questions (survey_id);
  CREATE INDEX IF NOT EXISTS idx_sq_campaign_id ON survey_questions (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_sq_sort_order ON survey_questions (survey_id, sort_order);

  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS survey_version INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT true;
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS submission_token_hash VARCHAR(128);
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS submitted_by_user_id VARCHAR(100);
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS submitted_by_role VARCHAR(50);
  ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS source_channel VARCHAR(60) NOT NULL DEFAULT 'campaign_admin';

  CREATE INDEX IF NOT EXISTS idx_sr_survey_id ON survey_responses (survey_id);
  CREATE INDEX IF NOT EXISTS idx_sr_candidate_id ON survey_responses (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_sr_campaign_id ON survey_responses (campaign_id);
  CREATE UNIQUE INDEX IF NOT EXISTS uq_survey_resp_dedup
    ON survey_responses (survey_id, submission_token_hash)
    WHERE submission_token_hash IS NOT NULL;

  CREATE TABLE IF NOT EXISTS survey_question_answers (
    id SERIAL PRIMARY KEY,
    response_id VARCHAR(255) NOT NULL REFERENCES survey_responses(id) ON DELETE CASCADE,
    survey_id VARCHAR(255) NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    question_id VARCHAR(100) NOT NULL REFERENCES survey_questions(id) ON DELETE RESTRICT,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    answer_value JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (response_id, question_id)
  );
  CREATE INDEX IF NOT EXISTS idx_sqa_survey_id ON survey_question_answers (survey_id);
  CREATE INDEX IF NOT EXISTS idx_sqa_question_id ON survey_question_answers (question_id);
  CREATE INDEX IF NOT EXISTS idx_sqa_response_id ON survey_question_answers (response_id);

  CREATE TABLE IF NOT EXISTS survey_history (
    id SERIAL PRIMARY KEY,
    survey_id VARCHAR(255) NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    action VARCHAR(60) NOT NULL,
    previous_status VARCHAR(40),
    new_status VARCHAR(40),
    previous_values JSONB,
    new_values JSONB,
    remarks TEXT,
    actor_id VARCHAR(100) NOT NULL,
    actor_name VARCHAR(255),
    actor_email VARCHAR(255),
    actor_role VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_sh_survey_id ON survey_history (survey_id);
  CREATE INDEX IF NOT EXISTS idx_sh_campaign_id ON survey_history (campaign_id);

  CREATE TABLE IF NOT EXISTS campaign_alerts (
    id SERIAL PRIMARY KEY,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
    category VARCHAR(60) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Acknowledged', 'Resolved')),
    source_event_type VARCHAR(80) NOT NULL,
    source_entity_type VARCHAR(60) NOT NULL,
    source_entity_id VARCHAR(150) NOT NULL,
    source_event_key VARCHAR(255) NOT NULL,
    source_state_hash VARCHAR(128),
    link_tab VARCHAR(60) NOT NULL DEFAULT 'alerts',
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    read_by VARCHAR(100),
    read_by_name VARCHAR(255),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by VARCHAR(100),
    acknowledged_by_name VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by VARCHAR(100),
    resolved_by_name VARCHAR(255),
    resolution_note TEXT,
    can_resolve BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurrence_count INTEGER NOT NULL DEFAULT 1,
    last_triggered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_alerts_active_key
    ON campaign_alerts (campaign_id, source_event_key)
    WHERE status IN ('Open', 'Acknowledged');
  CREATE INDEX IF NOT EXISTS idx_ca_campaign_id ON campaign_alerts (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_ca_candidate_id ON campaign_alerts (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_ca_status ON campaign_alerts (status);
  CREATE INDEX IF NOT EXISTS idx_ca_severity ON campaign_alerts (severity);

  CREATE TABLE IF NOT EXISTS campaign_alert_history (
    id SERIAL PRIMARY KEY,
    alert_id INTEGER NOT NULL REFERENCES campaign_alerts(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    action VARCHAR(60) NOT NULL,
    previous_status VARCHAR(30),
    new_status VARCHAR(30),
    notes TEXT,
    actor_id VARCHAR(100) NOT NULL,
    actor_name VARCHAR(255),
    actor_email VARCHAR(255),
    actor_role VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_cah_alert_id ON campaign_alert_history (alert_id);
  CREATE INDEX IF NOT EXISTS idx_cah_campaign_id ON campaign_alert_history (campaign_id);
`;

function parseIsoDateOnly(val, label = 'Date', { required = false } = {}) {
  if (val === undefined || val === null || String(val).trim() === '') {
    if (required) return { valid: false, error: `${label} is required (YYYY-MM-DD).` };
    return { valid: true, value: null };
  }
  const s = String(val).trim().slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { valid: false, error: `${label} must be formatted as YYYY-MM-DD.` };
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo || dt.getUTCDate() !== d) {
    return { valid: false, error: `${label} is not a valid calendar date.` };
  }
  return { valid: true, value: s };
}

function getTodayIsoUtc() {
  return new Date().toISOString().slice(0, 10);
}

function computeDeduplicationHash(surveyId, actorKey) {
  const secret = getDedupHmacSecret();
  if (!secret) {
    const err = new Error('SURVEY_DEDUP_SECRET is required in production for anonymous response deduplication.');
    err.code = 'SURVEY_DEDUP_SECRET_MISSING';
    throw err;
  }
  return crypto
    .createHmac('sha256', secret)
    .update(`${String(surveyId)}::${String(actorKey)}`)
    .digest('hex');
}

function computeStateHash(obj) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(obj))
    .digest('hex')
    .slice(0, 32);
}

function parseProgramDateQuick(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const s = dateStr.trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d) {
      return dt;
    }
  }
  return null;
}

function validateQuestionInput(raw, sortOrderFallback = 0) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Question payload must be an object.' };
  }
  const rawText = raw.questionText !== undefined ? raw.questionText : raw.text;
  if (rawText !== undefined && rawText !== null && typeof rawText !== 'string') {
    return { valid: false, error: 'Question prompt must be a string.' };
  }
  const questionText = String(rawText ?? '').trim();
  if (!questionText) {
    return { valid: false, error: 'Question prompt is required and cannot be empty.' };
  }
  if (questionText.length > 500) {
    return { valid: false, error: 'Question prompt must not exceed 500 characters.' };
  }

  let questionType = String(raw.questionType || raw.type || '').trim().toLowerCase();
  if (questionType === 'rating') questionType = 'rating_scale';
  if (!ALLOWED_QUESTION_TYPES.includes(questionType)) {
    return {
      valid: false,
      error: `Invalid questionType '${questionType}'. Allowed: ${ALLOWED_QUESTION_TYPES.join(', ')}.`
    };
  }

  let options = [];
  let ratingMin = 1;
  let ratingMax = 5;

  if (questionType === 'single_choice' || questionType === 'multiple_choice') {
    if (!Array.isArray(raw.options)) {
      return {
        valid: false,
        error: `Question '${questionText.slice(0, 40)}' requires an array of at least 2 distinct answer options.`
      };
    }
    const seen = new Set();
    for (const o of raw.options) {
      if (o === null || o === undefined) continue;
      if (typeof o === 'object') {
        return { valid: false, error: 'Each answer option must be a text string.' };
      }
      const trimmed = String(o).trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        options.push(trimmed);
      }
    }
    if (options.length < 2) {
      return {
        valid: false,
        error: `Question '${questionText.slice(0, 40)}' requires at least 2 distinct non-empty answer options.`
      };
    }
    if (options.length > 20) {
      return { valid: false, error: 'A question cannot exceed 20 options.' };
    }
  } else if (questionType === 'yes_no') {
    options = ['Yes', 'No'];
  } else if (questionType === 'rating_scale') {
    const rawMin = raw.ratingMin !== undefined ? raw.ratingMin : raw.min;
    const rawMax = raw.ratingMax !== undefined ? raw.ratingMax : raw.max;
    ratingMin = rawMin !== undefined && rawMin !== null && String(rawMin).trim() !== '' ? Number(rawMin) : 1;
    ratingMax = rawMax !== undefined && rawMax !== null && String(rawMax).trim() !== '' ? Number(rawMax) : 5;
    if (!Number.isInteger(ratingMin) || !Number.isInteger(ratingMax) || ratingMin < 0 || ratingMax > 10 || ratingMin >= ratingMax) {
      return { valid: false, error: 'Rating scale requires integer ratingMin < ratingMax within 0..10.' };
    }
  }

  const rawRequired = raw.isRequired !== undefined ? raw.isRequired : raw.required;
  let isRequired = true;
  if (rawRequired !== undefined) {
    if (typeof rawRequired === 'boolean') {
      isRequired = rawRequired;
    } else if (rawRequired === 'true' || rawRequired === 1) {
      isRequired = true;
    } else if (rawRequired === 'false' || rawRequired === 0) {
      isRequired = false;
    } else {
      return { valid: false, error: 'isRequired must be a boolean.' };
    }
  }

  const sortOrder =
    raw.sortOrder !== undefined && Number.isInteger(Number(raw.sortOrder))
      ? Number(raw.sortOrder)
      : sortOrderFallback;

  return {
    valid: true,
    value: {
      questionText,
      questionType,
      options,
      ratingMin,
      ratingMax,
      isRequired,
      sortOrder
    }
  };
}

function serializeQuestion(row) {
  let opts = [];
  try {
    opts = Array.isArray(row.options) ? row.options : JSON.parse(row.options || '[]');
  } catch (_) {
    opts = [];
  }
  return {
    id: row.id,
    surveyId: row.survey_id,
    questionText: row.question_text,
    questionType: row.question_type,
    options: opts,
    ratingMin: Number(row.rating_min ?? 1),
    ratingMax: Number(row.rating_max ?? 5),
    isRequired: Boolean(row.is_required),
    sortOrder: Number(row.sort_order ?? 0),
    answerCount: row.answer_count !== undefined ? Number(row.answer_count) : 0,
    surveyVersion: Number(row.survey_version ?? 1),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function serializeSurvey(row, questionsList = null) {
  const responseCount = Number(row.actual_response_count ?? row.responses_count ?? 0);
  const questionCount = questionsList
    ? questionsList.length
    : Number(row.question_count ?? (Array.isArray(row.questions) ? row.questions.length : 0));
  const sampleSize = row.sample_size !== null && row.sample_size !== undefined ? Number(row.sample_size) : 0;
  return {
    id: row.id,
    candidateId: row.candidate_id || null,
    campaignId: row.campaign_id !== null && row.campaign_id !== undefined ? Number(row.campaign_id) : null,
    title: row.title,
    description: row.description || '',
    purpose: row.purpose || '',
    category: row.category || 'Public Opinion',
    surveyType: row.survey_type || 'Public Opinion',
    targetAudience: row.target_audience || '',
    sampleSize,
    startDate: row.start_date ? String(row.start_date).slice(0, 10) : null,
    endDate: row.end_date ? String(row.end_date).slice(0, 10) : null,
    status: row.status || 'Draft',
    isAnonymous: row.is_anonymous !== false,
    collectionMode: row.is_anonymous !== false ? 'Anonymous' : 'Identified',
    allowMultipleSubmissions: Boolean(row.allow_multiple_submissions),
    version: Number(row.version ?? 1),
    parentSurveyId: row.parent_survey_id || null,
    questionCount,
    responseCount,
    targetCompletionPct:
      sampleSize > 0 && responseCount > 0
        ? Number(((responseCount * 100) / sampleSize).toFixed(1))
        : null,
    publishedAt: row.published_at || null,
    publishedBy: row.published_by || null,
    pausedAt: row.paused_at || null,
    pausedBy: row.paused_by || null,
    closedAt: row.closed_at || null,
    closedBy: row.closed_by || null,
    createdBy: row.created_by || null,
    createdByName: row.created_by_name || null,
    updatedBy: row.updated_by || null,
    updatedByName: row.updated_by_name || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    questions: questionsList || undefined
  };
}

function serializeAlert(row) {
  return {
    id: Number(row.id),
    candidateId: row.candidate_id,
    campaignId: Number(row.campaign_id),
    title: row.title,
    text: row.title,
    description: row.description,
    severity: row.severity,
    category: row.category,
    status: row.status,
    sourceEventType: row.source_event_type,
    sourceEntityType: row.source_entity_type,
    sourceEntityId: row.source_entity_id,
    sourceEventKey: row.source_event_key,
    linkTab: row.link_tab || 'alerts',
    isRead: Boolean(row.is_read),
    readAt: row.read_at || null,
    readBy: row.read_by || null,
    readByName: row.read_by_name || null,
    acknowledgedAt: row.acknowledged_at || null,
    acknowledgedBy: row.acknowledged_by || null,
    acknowledgedByName: row.acknowledged_by_name || null,
    resolvedAt: row.resolved_at || null,
    resolvedBy: row.resolved_by || null,
    resolvedByName: row.resolved_by_name || null,
    resolutionNote: row.resolution_note || null,
    canResolve: row.can_resolve !== false,
    occurrenceCount: Number(row.occurrence_count ?? 1),
    lastTriggeredAt: row.last_triggered_at || row.created_at,
    metadata: row.metadata || {},
    createdBy: row.created_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

let _schemaReadyPromise = null;
export async function ensureSurveysAlertsSchema(poolOrQuery) {
  if (!_schemaReadyPromise) {
    _schemaReadyPromise = (async () => {
      await poolOrQuery.query(SURVEYS_ALERTS_SCHEMA_DDL);
    })().catch((err) => {
      _schemaReadyPromise = null;
      throw err;
    });
  }
  return _schemaReadyPromise;
}

/**
 * Raise or deduplicate an operational campaign alert inside an existing DB client/pool.
 * Guarantees idempotency on (campaign_id, source_event_key) while Open/Acknowledged,
 * and skips recreating a previously Resolved alert unless sourceStateHash changed.
 */
export async function upsertDeduplicatedCampaignAlert(db, {
  candidateId,
  campaignId,
  title,
  description,
  severity = 'Medium',
  category = 'System',
  sourceEventType,
  sourceEntityType,
  sourceEntityId,
  sourceEventKey,
  sourceStateHash = null,
  linkTab = 'alerts',
  metadata = {},
  actor = { id: 'system', name: 'Campaign OS Engine', email: null, role: 'system' },
  broadcast = true
}) {
  if (!candidateId || !campaignId || !sourceEventKey || !sourceEventType) return null;

  const safeSeverity = ALLOWED_ALERT_SEVERITIES.includes(severity) ? severity : 'Medium';
  const stateHash = sourceStateHash || computeStateHash({ title, description, safeSeverity, sourceEntityId });

  // 1. Check if an active (Open or Acknowledged) alert already exists with this key
  const activeRes = await db.query(
    `SELECT * FROM campaign_alerts
     WHERE campaign_id = $1 AND source_event_key = $2 AND status IN ('Open', 'Acknowledged')
     LIMIT 1;`,
    [Number(campaignId), String(sourceEventKey)]
  );

  if (activeRes.rows.length > 0) {
    const existing = activeRes.rows[0];
    const updRes = await db.query(
      `UPDATE campaign_alerts
       SET occurrence_count = occurrence_count + 1,
           last_triggered_at = CURRENT_TIMESTAMP,
           title = $1,
           description = $2,
           severity = $3,
           source_state_hash = $4,
           metadata = $5::jsonb,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *;`,
      [
        title,
        description,
        safeSeverity,
        stateHash,
        JSON.stringify({ ...(existing.metadata || {}), ...(metadata || {}), sourceStateHash: stateHash }),
        existing.id
      ]
    );
    return { created: false, deduplicated: true, alert: serializeAlert(updRes.rows[0]) };
  }

  // 2. Check if already Resolved for the exact same unchanged source_state_hash
  const resolvedSameRes = await db.query(
    `SELECT id FROM campaign_alerts
     WHERE campaign_id = $1
       AND source_event_key = $2
       AND status = 'Resolved'
       AND source_state_hash = $3
     LIMIT 1;`,
    [Number(campaignId), String(sourceEventKey), stateHash]
  );

  if (resolvedSameRes.rows.length > 0) {
    return { created: false, deduplicated: true, alreadyResolvedForState: true, alert: null };
  }

  // 3. Insert new genuine alert
  const insRes = await db.query(
    `INSERT INTO campaign_alerts (
       candidate_id, campaign_id, title, description, severity, category, status,
       source_event_type, source_entity_type, source_entity_id, source_event_key, source_state_hash,
       link_tab, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, 'Open', $7, $8, $9, $10, $11, $12, $13::jsonb, $14)
     ON CONFLICT (campaign_id, source_event_key) WHERE status IN ('Open', 'Acknowledged')
     DO UPDATE SET
       occurrence_count = campaign_alerts.occurrence_count + 1,
       last_triggered_at = CURRENT_TIMESTAMP,
       updated_at = CURRENT_TIMESTAMP
     RETURNING *, (xmax = 0) AS was_inserted;`,
    [
      String(candidateId),
      Number(campaignId),
      String(title).slice(0, 255),
      String(description),
      safeSeverity,
      category,
      sourceEventType,
      sourceEntityType,
      String(sourceEntityId),
      String(sourceEventKey),
      stateHash,
      linkTab,
      JSON.stringify({ ...(metadata || {}), sourceStateHash: stateHash }),
      actor.id || 'system'
    ]
  );

  const row = insRes.rows[0];
  const wasInserted = row.was_inserted === true;
  const serialized = serializeAlert(row);

  if (wasInserted) {
    await db.query(
      `INSERT INTO campaign_alert_history (
         alert_id, candidate_id, campaign_id, action, previous_status, new_status,
         notes, actor_id, actor_name, actor_email, actor_role
       )
       VALUES ($1, $2, $3, 'CREATED', NULL, 'Open', $4, $5, $6, $7, $8);`,
      [
        row.id,
        String(candidateId),
        Number(campaignId),
        `Alert raised from ${sourceEventType}`,
        String(actor.id || 'system'),
        actor.name || 'Campaign OS Engine',
        actor.email || null,
        actor.role || 'system'
      ]
    );

    if (broadcast) {
      try {
        realtimeHub.publishToCandidate(String(candidateId), EVENT_TYPES.CAMPAIGN_ALERT, {
          action: 'CREATED',
          alert: serialized
        });
        realtimeHub.publishToCampaign(String(campaignId), EVENT_TYPES.CAMPAIGN_ALERT, {
          action: 'CREATED',
          alert: serialized
        });
      } catch (_) {}
    }
  }

  return { created: wasInserted, deduplicated: !wasInserted, alert: serialized };
}

/**
 * Evaluate genuine PostgreSQL campaign operational entities and idempotently
 * raise/deduplicate critical alerts without fabricating synthetic rows.
 */
export async function syncCampaignOperationalAlerts(db, {
  canonicalCandidateId,
  ownershipIds = [],
  campaignId,
  actor = { id: 'system', name: 'Campaign OS Engine', email: null, role: 'system' }
}) {
  if (!canonicalCandidateId || !campaignId) return { createdCount: 0, deduplicatedCount: 0 };

  await ensureSurveysAlertsSchema(db);
  const ownerList = Array.from(new Set([canonicalCandidateId, ...(ownershipIds || [])].filter(Boolean)));
  let createdCount = 0;
  let deduplicatedCount = 0;
  const todayStr = getTodayIsoUtc();

  const recordOutcome = (res) => {
    if (!res) return;
    if (res.created) createdCount += 1;
    else if (res.deduplicated) deduplicatedCount += 1;
  };

  // 1. Overdue Campaign Programs (Scheduled or In Progress with past program_date)
  try {
    const progRes = await db.query(
      `SELECT id, name, program_date, program_time, location, status, updated_at
       FROM campaign_programs
       WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2)
         AND status IN ('Scheduled', 'In Progress');`,
      [ownerList, Number(campaignId)]
    );
    const todayDate = new Date(`${todayStr}T00:00:00`);
    for (const p of progRes.rows || []) {
      const dt = parseProgramDateQuick(p.program_date);
      if (dt && dt < todayDate) {
        const res = await upsertDeduplicatedCampaignAlert(db, {
          candidateId: canonicalCandidateId,
          campaignId,
          title: `Overdue campaign program: ${p.name}`,
          description: `Program "${p.name}" scheduled for ${p.program_date} at ${p.location || 'venue'} remains in ${p.status} status.`,
          severity: 'High',
          category: 'Program',
          sourceEventType: 'PROGRAM_OVERDUE',
          sourceEntityType: 'campaign_program',
          sourceEntityId: String(p.id),
          sourceEventKey: `PROGRAM_OVERDUE:program:${p.id}`,
          sourceStateHash: computeStateHash({ status: p.status, date: p.program_date, updatedAt: p.updated_at }),
          linkTab: 'programs',
          metadata: { programId: p.id, programDate: p.program_date, programStatus: p.status },
          actor
        });
        recordOutcome(res);
      }
    }
  } catch (err) {
    console.warn('[syncCampaignOperationalAlerts] Program alert sync warning:', err.message);
  }

  // 2. Pending Expense Approvals (Submitted expenses awaiting authorization)
  try {
    const expRes = await db.query(
      `SELECT id, description, category_name AS category, amount, expense_date, updated_at
       FROM expenses
       WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2)
         AND approval_status = 'Submitted'
       ORDER BY created_at DESC;`,
      [ownerList, Number(campaignId)]
    );
    for (const e of expRes.rows || []) {
      const amtNum = Number(e.amount || 0);
      const sev = amtNum >= 50000 ? 'High' : 'Medium';
      const res = await upsertDeduplicatedCampaignAlert(db, {
        candidateId: canonicalCandidateId,
        campaignId,
        title: `Expense pending approval: ₹${amtNum.toLocaleString('en-IN')} (${e.category || 'Expense'})`,
        description: `Submitted expenditure "${e.description}" dated ${String(e.expense_date || '').slice(0, 10)} requires candidate authorization.`,
        severity: sev,
        category: 'Budget',
        sourceEventType: 'EXPENSE_PENDING_APPROVAL',
        sourceEntityType: 'expense',
        sourceEntityId: String(e.id),
        sourceEventKey: `EXPENSE_PENDING_APPROVAL:expense:${e.id}`,
        sourceStateHash: computeStateHash({ amount: e.amount, updatedAt: e.updated_at }),
        linkTab: 'budget',
        metadata: { expenseId: e.id, amount: amtNum, category: e.category || 'Expense' },
        actor
      });
      recordOutcome(res);
    }
  } catch (err) {
    console.warn('[syncCampaignOperationalAlerts] Pending expense alert sync warning:', err.message);
  }

  // 3. Budget Utilization Threshold (>= 85% or > 100% approved spend vs active budget)
  try {
    const budRes = await db.query(
      `SELECT b.id, b.title, b.total_budget,
              COALESCE((
                SELECT SUM(e.amount)
                FROM expenses e
                WHERE (e.campaign_id = b.campaign_id OR e.candidate_id = b.candidate_id)
                  AND e.approval_status = 'Approved'
              ), 0) AS approved_spent
       FROM campaign_budgets b
       WHERE b.campaign_id = $1 AND b.total_budget > 0
       LIMIT 1;`,
      [Number(campaignId)]
    );
    if (budRes.rows.length > 0) {
      const b = budRes.rows[0];
      const total = Number(b.total_budget);
      const spent = Number(b.approved_spent || 0);
      const pct = total > 0 ? Math.round((spent * 100) / total) : 0;
      if (pct >= 85) {
        const isExceeded = spent > total;
        const res = await upsertDeduplicatedCampaignAlert(db, {
          candidateId: canonicalCandidateId,
          campaignId,
          title: isExceeded
            ? `Critical: Campaign budget exceeded (${pct}% utilized)`
            : `High budget utilization warning (${pct}% utilized)`,
          description: `Approved expenditure of ₹${spent.toLocaleString('en-IN')} against budget of ₹${total.toLocaleString('en-IN')} (${b.title}).`,
          severity: isExceeded ? 'Critical' : 'High',
          category: 'Budget',
          sourceEventType: isExceeded ? 'BUDGET_EXCEEDED' : 'BUDGET_HIGH_UTILIZATION',
          sourceEntityType: 'campaign_budget',
          sourceEntityId: String(b.id),
          sourceEventKey: `BUDGET_THRESHOLD:budget:${b.id}:${isExceeded ? 'EXCEEDED' : 'HIGH'}`,
          sourceStateHash: computeStateHash({ total, spent, isExceeded }),
          linkTab: 'budget',
          metadata: { budgetId: b.id, totalBudget: total, approvedSpent: spent, utilizationPct: pct },
          actor
        });
        recordOutcome(res);
      }
    }
  } catch (err) {
    console.warn('[syncCampaignOperationalAlerts] Budget threshold alert sync warning:', err.message);
  }

  // 4. Overdue Tasks
  try {
    const taskRes = await db.query(
      `SELECT id, title, priority, status, deadline, due_date, updated_at
       FROM tasks
       WHERE (candidate_id = ANY($1::text[]) OR campaign_id = $2)
         AND LOWER(COALESCE(status, 'pending')) NOT IN ('completed', 'approved', 'done', 'cancelled')
         AND (
           is_overdue = true
           OR (deadline IS NOT NULL AND deadline < CURRENT_TIMESTAMP)
         );`,
      [ownerList, Number(campaignId)]
    );
    for (const t of taskRes.rows || []) {
      const sev = String(t.priority || '').toLowerCase() === 'critical' ? 'Critical' : 'High';
      const res = await upsertDeduplicatedCampaignAlert(db, {
        candidateId: canonicalCandidateId,
        campaignId,
        title: `Overdue operational task: ${t.title}`,
        description: `Task #${t.id} ("${t.title}", priority ${t.priority}) is past deadline and still ${t.status}.`,
        severity: sev,
        category: 'Task',
        sourceEventType: 'TASK_OVERDUE',
        sourceEntityType: 'task',
        sourceEntityId: String(t.id),
        sourceEventKey: `TASK_OVERDUE:task:${t.id}`,
        sourceStateHash: computeStateHash({ status: t.status, deadline: t.deadline, updatedAt: t.updated_at }),
        linkTab: 'tasks',
        metadata: { taskId: t.id, priority: t.priority, status: t.status },
        actor
      });
      recordOutcome(res);
    }
  } catch (err) {
    console.warn('[syncCampaignOperationalAlerts] Task alert sync warning:', err.message);
  }

  // 5. Critical / High Ward Grievances
  try {
    const grRes = await db.query(
      `SELECT id, title, category, severity, status, ward AS ward_name, updated_at
       FROM ward_grievances
       WHERE candidate_id = ANY($1::text[])
         AND LOWER(COALESCE(status, 'open')) NOT IN ('resolved', 'closed')
         AND LOWER(COALESCE(severity, '')) IN ('critical', 'high');`,
      [ownerList]
    );
    for (const g of grRes.rows || []) {
      const sev = String(g.severity || '').toLowerCase() === 'critical' ? 'Critical' : 'High';
      const res = await upsertDeduplicatedCampaignAlert(db, {
        candidateId: canonicalCandidateId,
        campaignId,
        title: `Unresolved ${sev.toLowerCase()} ward grievance: ${g.title}`,
        description: `Grievance in ${g.ward_name || 'ward'} (${g.category || 'General'}) requires campaign attention.`,
        severity: sev,
        category: 'Grievance',
        sourceEventType: 'GRIEVANCE_CRITICAL',
        sourceEntityType: 'ward_grievance',
        sourceEntityId: String(g.id),
        sourceEventKey: `GRIEVANCE_CRITICAL:grievance:${g.id}`,
        sourceStateHash: computeStateHash({ status: g.status, severity: g.severity, updatedAt: g.updated_at }),
        linkTab: 'issues',
        metadata: { grievanceId: g.id, wardName: g.ward_name },
        actor
      });
      recordOutcome(res);
    }
  } catch (err) {
    console.warn('[syncCampaignOperationalAlerts] Grievance alert sync warning:', err.message);
  }

  return { createdCount, deduplicatedCount };
}

export function registerCampaignSurveysAlertsRoutes(app, dbBridge) {
  const getPool = () => {
    if (!dbBridge) return null;
    if (typeof dbBridge.getDbPool === 'function') return dbBridge.getDbPool();
    if (typeof dbBridge.connect === 'function' && typeof dbBridge.query === 'function') return dbBridge;
    return dbBridge;
  };

  const safeQuery = async (sql, params = []) => {
    const pool = getPool();
    if (pool && typeof pool.query === 'function') return pool.query(sql, params);
    if (typeof dbBridge?.query === 'function') return dbBridge.query(sql, params);
    throw new Error('PostgreSQL database pool unavailable.');
  };

  setImmediate(() => {
    ensureSurveysAlertsSchema({ query: safeQuery }).catch((err) => {
      console.warn('[CampaignSurveysAlerts] Deferred schema init note:', err.message);
    });
  });

  const resolveNumericUserId = async (db, user) => {
    const raw = user?.dbId ?? user?.id;
    if (raw !== undefined && raw !== null && /^\d+$/.test(String(raw))) {
      return Number(raw);
    }
    if (user?.email) {
      const r = await db.query(
        `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
        [String(user.email).trim()]
      );
      if (r.rows?.[0]?.id) return Number(r.rows[0].id);
    }
    return null;
  };

  const writeAuditLog = async (db, req, action, entityType, entityId, details, { anonymizeActor = false } = {}) => {
    const user = req.user || {};
    const numericUserId = anonymizeActor ? null : await resolveNumericUserId(db, user);
    await db.query(
      `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7);`,
      [
        numericUserId,
        anonymizeActor ? null : (user.email || null),
        action,
        entityType,
        String(entityId),
        JSON.stringify(details || {}),
        anonymizeActor ? null : (req.ip || req.connection?.remoteAddress || '127.0.0.1')
      ]
    );
  };

  const logSecurityDenied = (req, action, resource, details) => {
    try {
      const user = req.user || {};
      logSecurityAudit(null, {
        userId: user.userId || user.userCode || String(user.id || 'anonymous'),
        userEmail: user.email || 'anonymous',
        role: user.role || 'public',
        action,
        resource: resource || req.originalUrl,
        outcome: 'BLOCKED',
        details: details || {},
        ip: req.ip || req.connection?.remoteAddress || '127.0.0.1'
      });
    } catch (_) {}
  };

  /**
   * Resolve candidate + campaign scope strictly by database IDs / assignments.
   * Supports super_admin, candidate, scoped admin/party_admin, and assigned campaign_manager
   * (plus volunteer/field staff ONLY when allowFieldRespondent=true for response submission).
   */
  const resolveScope = async (req, res, clientOrPool = null, { allowFieldRespondent = false, requireManageRole = true } = {}) => {
    const user = req.user;
    if (!user || user.role === 'public') {
      res.status(401).json({ success: false, code: 'AUTH_REQUIRED', error: 'Authentication required.' });
      return null;
    }

    const db = clientOrPool || { query: safeQuery };
    const isSuper = isSuperAdmin(user);
    const isCand = user.role === 'candidate';
    const isAdmin = user.role === 'admin' || user.role === 'party_admin';
    const isManager = user.role === 'campaign_manager';
    const isFieldStaff = ['volunteer', 'booth_incharge', 'coordinator', 'survey'].includes(user.role);

    if (!isSuper && !isCand && !isAdmin && !isManager && !(allowFieldRespondent && isFieldStaff)) {
      logSecurityDenied(req, 'SURVEY_ALERT_ROLE_DENIED', req.originalUrl, { role: user.role });
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_ROLE_ACCESS',
        error: `Forbidden: Role '${user.role}' is not authorized for this campaign operation.`
      });
      return null;
    }

    if (requireManageRole && isFieldStaff) {
      logSecurityDenied(req, 'SURVEY_ALERT_MANAGE_DENIED', req.originalUrl, { role: user.role });
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_ROLE_ACCESS',
        error: `Forbidden: Role '${user.role}' cannot manage surveys or alerts.`
      });
      return null;
    }

    if (isAdmin && !isSuper && !user.assignedCandidateId && !user.candidateId) {
      logSecurityDenied(req, 'UNSCOPED_ADMIN_DENIED', req.originalUrl, { role: user.role });
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_CANDIDATE_CONTEXT',
        error: 'Forbidden: Admin account lacks an authorized candidate scope.'
      });
      return null;
    }

    const reqCandId = req.query.candidateId || req.query.candidate_id || req.body?.candidateId || req.body?.candidate_id || null;
    const reqCampId = req.query.campaignId || req.query.campaign_id || req.body?.campaignId || req.body?.campaign_id || null;

    if (!isSuper && reqCandId && !isOwnCandidate(user, reqCandId)) {
      logSecurityDenied(req, 'CROSS_CANDIDATE_ACCESS_DENIED', req.originalUrl, {
        requestedCandidateId: reqCandId,
        userCandidateId: user.candidateId || user.assignedCandidateId
      });
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_CANDIDATE_ACCESS',
        error: 'Forbidden: Cross-candidate access is denied.'
      });
      return null;
    }

    const rawLookupCand = reqCandId
      ? String(reqCandId).trim()
      : (isSuper ? null : (user.candidateId || user.assignedCandidateId || user.userCode || (user.id ? String(user.id) : null)));

    const canonicalInput = rawLookupCand ? (resolveCanonicalCandidateId(rawLookupCand) || rawLookupCand) : null;
    const lookupIds = Array.from(new Set([rawLookupCand, canonicalInput].filter(Boolean)));

    let candidate = null;
    if (lookupIds.length > 0) {
      const cRes = await db.query(
        `SELECT * FROM candidates
         WHERE id = ANY($1::text[])
            OR user_id = ANY($1::text[])
            OR candidate_code = ANY($1::text[])
         ORDER BY CASE WHEN id = $2 THEN 0 WHEN user_id = $2 THEN 1 ELSE 2 END ASC
         LIMIT 1;`,
        [lookupIds, canonicalInput || lookupIds[0]]
      );
      candidate = cRes.rows[0] || null;
    }

    const ownerIdsSet = new Set(lookupIds);
    if (candidate) {
      if (candidate.id) ownerIdsSet.add(String(candidate.id));
      if (candidate.user_id) ownerIdsSet.add(String(candidate.user_id));
      if (candidate.candidate_code) ownerIdsSet.add(String(candidate.candidate_code));
    }
    const ownershipIds = Array.from(ownerIdsSet);

    let campaign = null;
    if (reqCampId !== null && reqCampId !== undefined && String(reqCampId).trim() !== '') {
      const campRes = await db.query(
        `SELECT * FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND (CAST(id AS TEXT) = $1 OR campaign_code = $1)
         LIMIT 1;`,
        [String(reqCampId).trim()]
      );
      campaign = campRes.rows[0] || null;
      if (!campaign) {
        res.status(404).json({ success: false, code: 'CAMPAIGN_NOT_FOUND', error: 'Campaign not found.' });
        return null;
      }
      if (!isSuper) {
        const campCand = campaign.candidate_id ? String(campaign.candidate_id) : null;
        const ownsCamp =
          (campCand && (isOwnCandidate(user, campCand) || ownershipIds.includes(campCand))) ||
          (user.campaignId && (String(campaign.id) === String(user.campaignId) || campaign.campaign_code === String(user.campaignId)));
        if (!ownsCamp) {
          logSecurityDenied(req, 'CROSS_CAMPAIGN_ACCESS_DENIED', req.originalUrl, { requestedCampaignId: reqCampId });
          res.status(403).json({
            success: false,
            code: 'FORBIDDEN_CAMPAIGN_ACCESS',
            error: 'Forbidden: Requested campaign does not belong to your authorized scope.'
          });
          return null;
        }
      }
    }

    if (!campaign && ownershipIds.length > 0) {
      const campRes = await db.query(
        `SELECT * FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND candidate_id = ANY($1::text[])
         ORDER BY created_at DESC, id DESC
         LIMIT 1;`,
        [ownershipIds]
      );
      campaign = campRes.rows[0] || null;
    }

    if (!campaign && candidate?.campaign_id) {
      const campRes = await db.query(
        `SELECT * FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND (CAST(id AS TEXT) = $1 OR campaign_code = $1)
         LIMIT 1;`,
        [String(candidate.campaign_id)]
      );
      campaign = campRes.rows[0] || null;
    }

    if (!campaign) {
      res.status(409).json({
        success: false,
        code: 'CAMPAIGN_MISSING',
        error: 'No active campaign found for this candidate scope.'
      });
      return null;
    }

    if (campaign.candidate_id) ownerIdsSet.add(String(campaign.candidate_id));
    const canonicalCandidateId = candidate?.id || campaign.candidate_id || canonicalInput;

    // Verify campaign_manager is actually actively assigned to this candidate/campaign
    if (isManager && !isSuper) {
      const mgrIds = Array.from(new Set([
        user.userId, user.userCode, user.id ? String(user.id) : null, user.email
      ].filter(Boolean)));
      const mgrCheck = await db.query(
        `SELECT 1 FROM campaign_manager_assignments cma
         LEFT JOIN campaign_managers cm ON cm.id = cma.manager_id
         WHERE cma.candidate_id = ANY($1::text[])
           AND LOWER(COALESCE(cma.status, 'active')) IN ('active', 'approved')
           AND (cma.manager_id = ANY($2::text[]) OR LOWER(COALESCE(cm.email, '')) = LOWER($3))
         LIMIT 1;`,
        [Array.from(ownerIdsSet), mgrIds, String(user.email || '')]
      );
      const stmCheck = mgrCheck.rows.length === 0
        ? await db.query(
            `SELECT 1 FROM scoped_team_members
             WHERE candidate_id = ANY($1::text[])
               AND (is_deleted IS NULL OR is_deleted = false)
               AND (id = ANY($2::text[]) OR LOWER(COALESCE(email, '')) = LOWER($3))
             LIMIT 1;`,
            [Array.from(ownerIdsSet), mgrIds, String(user.email || '')]
          )
        : { rows: [1] };

      const assignedDirect = isOwnCandidate(user, canonicalCandidateId);
      if (mgrCheck.rows.length === 0 && stmCheck.rows.length === 0 && !assignedDirect) {
        logSecurityDenied(req, 'MANAGER_SCOPE_UNVERIFIED', req.originalUrl, { canonicalCandidateId });
        res.status(403).json({
          success: false,
          code: 'FORBIDDEN_CANDIDATE_ACCESS',
          error: 'Forbidden: Campaign manager assignment to this campaign is not verified.'
        });
        return null;
      }
    }

    return {
      user,
      isSuper,
      isCand,
      isAdmin,
      isManager,
      isFieldStaff,
      candidate,
      campaign,
      canonicalCandidateId,
      ownershipIds: Array.from(ownerIdsSet),
      actor: {
        id: String(user.userId || user.userCode || user.id || user.email || 'user'),
        name: user.name || user.email || 'Authorized User',
        email: user.email || null,
        role: user.role
      }
    };
  };

  const verifySurveyOwnership = async (db, surveyId, scope, res) => {
    const sRes = await db.query(
      `SELECT s.*,
              (SELECT COUNT(*)::int FROM survey_responses sr WHERE sr.survey_id = s.id) AS actual_response_count
       FROM surveys s
       WHERE s.id = $1
       LIMIT 1;`,
      [String(surveyId)]
    );
    if (sRes.rows.length === 0) {
      res.status(404).json({ success: false, code: 'SURVEY_NOT_FOUND', error: 'Survey not found.' });
      return null;
    }
    const survey = sRes.rows[0];
    // Legacy unowned srv-2026-01 has candidate_id = NULL and campaign_id = NULL:
    // Candidate-scoped actors MUST NOT access unowned or other candidates' surveys.
    const owns =
      (survey.campaign_id && Number(survey.campaign_id) === Number(scope.campaign.id)) ||
      (survey.candidate_id && scope.ownershipIds.includes(String(survey.candidate_id)));

    if (!owns) {
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_SURVEY_ACCESS',
        error: 'Forbidden: This survey does not belong to your candidate campaign.'
      });
      return null;
    }
    return survey;
  };

  const syncQuestionsJsonColumn = async (db, surveyId) => {
    const qRes = await db.query(
      `SELECT id, question_text, question_type, options, rating_min, rating_max, is_required, sort_order
       FROM survey_questions
       WHERE survey_id = $1
       ORDER BY sort_order ASC, created_at ASC;`,
      [surveyId]
    );
    const jsonArr = (qRes.rows || []).map((q) => ({
      id: q.id,
      text: q.question_text,
      type: q.question_type,
      options: Array.isArray(q.options) ? q.options : [],
      min: q.rating_min,
      max: q.rating_max,
      required: q.is_required
    }));
    await db.query(
      `UPDATE surveys SET questions = $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE id = $2;`,
      [JSON.stringify(jsonArr), surveyId]
    );
  };

  // ============================================================================
  // 1. SURVEY MANAGEMENT ROUTES
  // ============================================================================

  // GET /api/campaign-surveys
  app.get('/api/campaign-surveys', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: true, requireManageRole: false });
      if (!scope) return;

      const { status, surveyType, startDate, endDate, search } = req.query;
      const conds = [`(s.campaign_id = $1 OR s.candidate_id = ANY($2::text[]))`];
      const params = [Number(scope.campaign.id), scope.ownershipIds];
      let idx = 3;

      // Field staff (volunteers/booths) only see Published surveys unless privileged
      if (scope.isFieldStaff) {
        conds.push(`s.status = 'Published'`);
      } else if (status && status !== 'All') {
        conds.push(`s.status = $${idx++}`);
        params.push(String(status));
      }

      if (surveyType && surveyType !== 'All') {
        conds.push(`s.survey_type = $${idx++}`);
        params.push(String(surveyType));
      }
      if (startDate) {
        const d = parseIsoDateOnly(startDate, 'startDate');
        if (!d.valid) return res.status(400).json({ success: false, error: d.error });
        conds.push(`(s.end_date IS NULL OR s.end_date >= $${idx++}::date)`);
        params.push(d.value);
      }
      if (endDate) {
        const d = parseIsoDateOnly(endDate, 'endDate');
        if (!d.valid) return res.status(400).json({ success: false, error: d.error });
        conds.push(`(s.start_date IS NULL OR s.start_date <= $${idx++}::date)`);
        params.push(d.value);
      }
      if (search && String(search).trim()) {
        conds.push(`(s.title ILIKE $${idx} OR COALESCE(s.description, '') ILIKE $${idx} OR COALESCE(s.purpose, '') ILIKE $${idx})`);
        params.push(`%${String(search).trim()}%`);
        idx++;
      }

      const sql = `
        SELECT s.*,
               (SELECT COUNT(*)::int FROM survey_responses sr WHERE sr.survey_id = s.id) AS actual_response_count,
               (SELECT COUNT(*)::int FROM survey_questions sq WHERE sq.survey_id = s.id) AS question_count
        FROM surveys s
        WHERE ${conds.join(' AND ')}
        ORDER BY s.created_at DESC, s.id DESC;
      `;
      const result = await safeQuery(sql, params);
      const surveys = (result.rows || []).map((row) => serializeSurvey(row));

      const summary = {
        totalSurveys: surveys.length,
        draftCount: surveys.filter((s) => s.status === 'Draft').length,
        publishedCount: surveys.filter((s) => s.status === 'Published').length,
        pausedCount: surveys.filter((s) => s.status === 'Paused').length,
        closedCount: surveys.filter((s) => s.status === 'Closed').length,
        totalCollectedResponses: surveys.reduce((sum, s) => sum + s.responseCount, 0),
        totalConfiguredTarget: surveys.reduce((sum, s) => sum + s.sampleSize, 0)
      };

      res.json({ success: true, surveys, summary });
    } catch (err) {
      console.error('[GET /api/campaign-surveys] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load campaign surveys.' });
    }
  });

  // GET /api/campaign-surveys/:id
  app.get('/api/campaign-surveys/:id', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: true, requireManageRole: false });
      if (!scope) return;

      const surveyRow = await verifySurveyOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!surveyRow) return;

      if (scope.isFieldStaff && surveyRow.status !== 'Published') {
        return res.status(403).json({
          success: false,
          code: 'SURVEY_NOT_PUBLISHED',
          error: 'Draft, paused, or closed surveys are not accessible to field staff.'
        });
      }

      const qRes = await safeQuery(
        `SELECT sq.*,
                (SELECT COUNT(*)::int FROM survey_question_answers sqa WHERE sqa.question_id = sq.id) AS answer_count
         FROM survey_questions sq
         WHERE sq.survey_id = $1
         ORDER BY sq.sort_order ASC, sq.created_at ASC;`,
        [surveyRow.id]
      );
      const questions = (qRes.rows || []).map(serializeQuestion);

      // Check whether current actor already submitted (for UI UX without revealing identity in anonymous surveys).
      // Survey detail GET must not fail when response deduplication configuration is absent or survey is not Published.
      let actorHasSubmitted = false;
      if (!surveyRow.allow_multiple_submissions && surveyRow.status === 'Published' && getDedupHmacSecret()) {
        const actorHash = computeDeduplicationHash(surveyRow.id, `actor:${scope.actor.id}`);
        const dupRes = await safeQuery(
          `SELECT 1 FROM survey_responses WHERE survey_id = $1 AND submission_token_hash = $2 LIMIT 1;`,
          [surveyRow.id, actorHash]
        );
        actorHasSubmitted = dupRes.rows.length > 0;
      }

      res.json({
        success: true,
        survey: {
          ...serializeSurvey(surveyRow, questions),
          actorHasSubmitted
        }
      });
    } catch (err) {
      console.error('[GET /api/campaign-surveys/:id] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load survey details.' });
    }
  });

  // POST /api/campaign-surveys (Always starts as Draft — never auto-published)
  app.post('/api/campaign-surveys', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const {
        title,
        description,
        purpose,
        surveyType,
        category,
        targetAudience,
        sampleSize,
        startDate,
        endDate,
        isAnonymous,
        allowMultipleSubmissions,
        status,
        questions
      } = req.body || {};

      if (status !== undefined && status !== null && String(status).trim() !== '' && String(status).trim() !== 'Draft') {
        return res.status(400).json({
          success: false,
          code: 'AUTO_PUBLISH_FORBIDDEN',
          error: 'Surveys must be created as Draft and published explicitly after review.'
        });
      }

      const cleanTitle = String(title || '').trim();
      if (cleanTitle.length < 3 || cleanTitle.length > 250) {
        return res.status(400).json({ success: false, error: 'Survey title must be between 3 and 250 characters.' });
      }

      const startCheck = parseIsoDateOnly(startDate, 'Start date');
      if (!startCheck.valid) return res.status(400).json({ success: false, error: startCheck.error });
      const endCheck = parseIsoDateOnly(endDate, 'End date');
      if (!endCheck.valid) return res.status(400).json({ success: false, error: endCheck.error });
      if (startCheck.value && endCheck.value && endCheck.value < startCheck.value) {
        return res.status(400).json({ success: false, error: 'End date cannot be earlier than start date.' });
      }

      let parsedSampleSize = 0;
      if (sampleSize !== undefined && sampleSize !== null && String(sampleSize).trim() !== '') {
        parsedSampleSize = Number(sampleSize);
        if (!Number.isInteger(parsedSampleSize) || parsedSampleSize < 0 || parsedSampleSize > 10000000) {
          return res.status(400).json({ success: false, error: 'Target sample size must be a non-negative integer.' });
        }
      }

      const cleanType = surveyType ? String(surveyType).trim() : 'Public Opinion';
      if (!ALLOWED_SURVEY_TYPES.includes(cleanType)) {
        return res.status(400).json({
          success: false,
          error: `Invalid surveyType. Allowed: ${ALLOWED_SURVEY_TYPES.join(', ')}.`
        });
      }

      const validatedQuestions = [];
      if (Array.isArray(questions)) {
        for (let i = 0; i < questions.length; i++) {
          const v = validateQuestionInput(questions[i], i + 1);
          if (!v.valid) return res.status(400).json({ success: false, error: v.error });
          validatedQuestions.push(v.value);
        }
      }

      const surveyId = `srv-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const anonFlag = isAnonymous === undefined ? true : Boolean(isAnonymous);
      const multiFlag = allowMultipleSubmissions === undefined ? false : Boolean(allowMultipleSubmissions);

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const insRes = await client.query(
          `INSERT INTO surveys (
             id, candidate_id, campaign_id, title, category, survey_type, description, purpose,
             target_audience, sample_size, responses_count, status, start_date, end_date,
             is_anonymous, allow_multiple_submissions, version, questions, summary_metrics,
             created_by, created_by_name, updated_by, updated_by_name
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, 'Draft', $11, $12, $13, $14, 1, '[]'::jsonb, '{}'::jsonb, $15, $16, $15, $16)
           RETURNING *;`,
          [
            surveyId,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            cleanTitle,
            category ? String(category).trim() : cleanType,
            cleanType,
            description ? String(description).trim() : '',
            purpose ? String(purpose).trim() : '',
            targetAudience ? String(targetAudience).trim() : 'Constituency Electors',
            parsedSampleSize,
            startCheck.value,
            endCheck.value,
            anonFlag,
            multiFlag,
            scope.actor.id,
            scope.actor.name
          ]
        );

        const insertedQuestions = [];
        for (let i = 0; i < validatedQuestions.length; i++) {
          const q = validatedQuestions[i];
          const qId = `sq-${Date.now()}-${i + 1}-${crypto.randomBytes(2).toString('hex')}`;
          const qRes = await client.query(
            `INSERT INTO survey_questions (
               id, survey_id, candidate_id, campaign_id, question_text, question_type,
               options, rating_min, rating_max, is_required, sort_order, survey_version,
               created_by, updated_by
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, 1, $12, $12)
             RETURNING *;`,
            [
              qId,
              surveyId,
              scope.canonicalCandidateId,
              Number(scope.campaign.id),
              q.questionText,
              q.questionType,
              JSON.stringify(q.options),
              q.ratingMin,
              q.ratingMax,
              q.isRequired,
              q.sortOrder,
              scope.actor.id
            ]
          );
          insertedQuestions.push(serializeQuestion(qRes.rows[0]));
        }

        await syncQuestionsJsonColumn(client, surveyId);

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             new_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'CREATED', NULL, 'Draft', $4::jsonb, $5, $6, $7, $8, $9);`,
          [
            surveyId,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            JSON.stringify({
              title: cleanTitle,
              surveyType: cleanType,
              isAnonymous: anonFlag,
              allowMultipleSubmissions: multiFlag,
              questionCount: insertedQuestions.length
            }),
            'Survey created in Draft status',
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_CREATED', 'survey', surveyId, {
          candidateId: scope.canonicalCandidateId,
          campaignId: Number(scope.campaign.id),
          title: cleanTitle,
          status: 'Draft',
          isAnonymous: anonFlag
        });

        await client.query('COMMIT');
        res.status(201).json({
          success: true,
          message: 'Survey created in Draft status.',
          survey: serializeSurvey(insRes.rows[0], insertedQuestions)
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to create survey.' });
    }
  });

  // PATCH /api/campaign-surveys/:id
  app.patch('/api/campaign-surveys/:id', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      if (existing.status === 'Closed') {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_CLOSED',
          error: 'Closed surveys are immutable. Create a new version to modify.'
        });
      }

      const {
        title,
        description,
        purpose,
        surveyType,
        category,
        targetAudience,
        sampleSize,
        startDate,
        endDate,
        isAnonymous,
        allowMultipleSubmissions
      } = req.body || {};

      const responseCount = Number(existing.actual_response_count || 0);
      if (responseCount > 0 && isAnonymous !== undefined && Boolean(isAnonymous) !== Boolean(existing.is_anonymous)) {
        return res.status(409).json({
          success: false,
          code: 'PRIVACY_MODE_LOCKED',
          error: 'Cannot change anonymity policy after responses have already been collected.'
        });
      }

      const nextTitle = title !== undefined ? String(title).trim() : existing.title;
      if (nextTitle.length < 3 || nextTitle.length > 250) {
        return res.status(400).json({ success: false, error: 'Survey title must be between 3 and 250 characters.' });
      }

      const startCheck = startDate !== undefined
        ? parseIsoDateOnly(startDate, 'Start date')
        : { valid: true, value: existing.start_date ? String(existing.start_date).slice(0, 10) : null };
      if (!startCheck.valid) return res.status(400).json({ success: false, error: startCheck.error });

      const endCheck = endDate !== undefined
        ? parseIsoDateOnly(endDate, 'End date')
        : { valid: true, value: existing.end_date ? String(existing.end_date).slice(0, 10) : null };
      if (!endCheck.valid) return res.status(400).json({ success: false, error: endCheck.error });

      if (startCheck.value && endCheck.value && endCheck.value < startCheck.value) {
        return res.status(400).json({ success: false, error: 'End date cannot be earlier than start date.' });
      }

      let nextSampleSize = Number(existing.sample_size || 0);
      if (sampleSize !== undefined && sampleSize !== null && String(sampleSize).trim() !== '') {
        nextSampleSize = Number(sampleSize);
        if (!Number.isInteger(nextSampleSize) || nextSampleSize < 0) {
          return res.status(400).json({ success: false, error: 'Sample size must be a non-negative integer.' });
        }
      }

      const nextType = surveyType !== undefined ? String(surveyType).trim() : existing.survey_type;
      if (!ALLOWED_SURVEY_TYPES.includes(nextType)) {
        return res.status(400).json({ success: false, error: `Invalid surveyType.` });
      }

      const nextAnon = isAnonymous !== undefined ? Boolean(isAnonymous) : Boolean(existing.is_anonymous);
      const nextMulti = allowMultipleSubmissions !== undefined ? Boolean(allowMultipleSubmissions) : Boolean(existing.allow_multiple_submissions);

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE surveys
           SET title = $1,
               description = $2,
               purpose = $3,
               survey_type = $4,
               category = $5,
               target_audience = $6,
               sample_size = $7,
               start_date = $8,
               end_date = $9,
               is_anonymous = $10,
               allow_multiple_submissions = $11,
               updated_by = $12,
               updated_by_name = $13,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $14
           RETURNING *;`,
          [
            nextTitle,
            description !== undefined ? String(description).trim() : (existing.description || ''),
            purpose !== undefined ? String(purpose).trim() : (existing.purpose || ''),
            nextType,
            category !== undefined ? String(category).trim() : (existing.category || nextType),
            targetAudience !== undefined ? String(targetAudience).trim() : (existing.target_audience || ''),
            nextSampleSize,
            startCheck.value,
            endCheck.value,
            nextAnon,
            nextMulti,
            scope.actor.id,
            scope.actor.name,
            existing.id
          ]
        );

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'UPDATED', $4, $4, $5::jsonb, $6::jsonb, 'Survey details updated', $7, $8, $9, $10);`,
          [
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existing.status,
            JSON.stringify({ title: existing.title, sampleSize: existing.sample_size, startDate: existing.start_date, endDate: existing.end_date }),
            JSON.stringify({ title: nextTitle, sampleSize: nextSampleSize, startDate: startCheck.value, endDate: endCheck.value }),
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_UPDATED', 'survey', existing.id, {
          candidateId: scope.canonicalCandidateId,
          campaignId: Number(scope.campaign.id),
          title: nextTitle
        });

        await client.query('COMMIT');
        res.json({
          success: true,
          survey: serializeSurvey({ ...updRes.rows[0], actual_response_count: responseCount })
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[PATCH /api/campaign-surveys/:id] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to update survey.' });
    }
  });

  // POST /api/campaign-surveys/:id/publish
  app.post('/api/campaign-surveys/:id/publish', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      if (!['Draft', 'Paused'].includes(existing.status)) {
        return res.status(409).json({
          success: false,
          code: 'INVALID_STATUS_TRANSITION',
          error: `Survey in status '${existing.status}' cannot be published.`
        });
      }

      const qCountRes = await pool.query(
        `SELECT COUNT(*)::int AS c FROM survey_questions WHERE survey_id = $1;`,
        [existing.id]
      );
      if (Number(qCountRes.rows[0]?.c || 0) === 0) {
        return res.status(400).json({
          success: false,
          code: 'NO_QUESTIONS',
          error: 'Add at least one valid question before publishing this survey.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE surveys
           SET status = 'Published',
               published_at = COALESCE(published_at, CURRENT_TIMESTAMP),
               published_by = COALESCE(published_by, $1),
               updated_by = $1,
               updated_by_name = $2,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, existing.id]
        );

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, $4, $5, 'Published', $6, $7, $8, $9, $10);`,
          [
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existing.status === 'Paused' ? 'RESUMED' : 'PUBLISHED',
            existing.status,
            existing.status === 'Paused' ? 'Survey resumed from Paused to Published' : 'Survey published for response collection',
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_PUBLISHED', 'survey', existing.id, {
          previousStatus: existing.status,
          newStatus: 'Published',
          candidateId: scope.canonicalCandidateId
        });

        await client.query('COMMIT');
        res.json({
          success: true,
          message: 'Survey is now Published.',
          survey: serializeSurvey({ ...updRes.rows[0], actual_response_count: existing.actual_response_count })
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/publish] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to publish survey.' });
    }
  });

  // POST /api/campaign-surveys/:id/pause
  app.post('/api/campaign-surveys/:id/pause', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      if (existing.status !== 'Published') {
        return res.status(409).json({
          success: false,
          code: 'INVALID_STATUS_TRANSITION',
          error: `Only Published surveys can be paused (current status: '${existing.status}').`
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE surveys
           SET status = 'Paused',
               paused_at = CURRENT_TIMESTAMP,
               paused_by = $1,
               updated_by = $1,
               updated_by_name = $2,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, existing.id]
        );

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'PAUSED', 'Published', 'Paused', 'Survey paused by campaign admin', $4, $5, $6, $7);`,
          [
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_PAUSED', 'survey', existing.id, {
          previousStatus: 'Published',
          newStatus: 'Paused'
        });

        await client.query('COMMIT');
        res.json({
          success: true,
          message: 'Survey paused.',
          survey: serializeSurvey({ ...updRes.rows[0], actual_response_count: existing.actual_response_count })
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/pause] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to pause survey.' });
    }
  });

  // POST /api/campaign-surveys/:id/close
  app.post('/api/campaign-surveys/:id/close', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      if (existing.status === 'Closed') {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_ALREADY_CLOSED',
          error: 'Survey is already closed.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE surveys
           SET status = 'Closed',
               closed_at = CURRENT_TIMESTAMP,
               closed_by = $1,
               updated_by = $1,
               updated_by_name = $2,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, existing.id]
        );

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'CLOSED', $4, 'Closed', 'Survey permanently closed for submissions', $5, $6, $7, $8);`,
          [
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existing.status,
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_CLOSED', 'survey', existing.id, {
          previousStatus: existing.status,
          newStatus: 'Closed'
        });

        await client.query('COMMIT');
        res.json({
          success: true,
          message: 'Survey closed.',
          survey: serializeSurvey({ ...updRes.rows[0], actual_response_count: existing.actual_response_count })
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/close] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to close survey.' });
    }
  });

  // POST /api/campaign-surveys/:id/new-version (Safe versioning when published survey has responses)
  app.post('/api/campaign-surveys/:id/new-version', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      const qRes = await pool.query(
        `SELECT * FROM survey_questions WHERE survey_id = $1 ORDER BY sort_order ASC, created_at ASC;`,
        [existing.id]
      );

      const newSurveyId = `srv-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const nextVer = Number(existing.version || 1) + 1;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const insRes = await client.query(
          `INSERT INTO surveys (
             id, candidate_id, campaign_id, title, category, survey_type, description, purpose,
             target_audience, sample_size, responses_count, status, start_date, end_date,
             is_anonymous, allow_multiple_submissions, version, parent_survey_id, questions, summary_metrics,
             created_by, created_by_name, updated_by, updated_by_name
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, 'Draft', $11, $12, $13, $14, $15, $16, '[]'::jsonb, '{}'::jsonb, $17, $18, $17, $18)
           RETURNING *;`,
          [
            newSurveyId,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existing.title.includes(`(v${nextVer})`) ? existing.title : `${existing.title} (v${nextVer})`,
            existing.category,
            existing.survey_type,
            existing.description,
            existing.purpose,
            existing.target_audience,
            existing.sample_size,
            existing.start_date,
            existing.end_date,
            existing.is_anonymous,
            existing.allow_multiple_submissions,
            nextVer,
            existing.id,
            scope.actor.id,
            scope.actor.name
          ]
        );

        const clonedQuestions = [];
        for (let i = 0; i < (qRes.rows || []).length; i++) {
          const q = qRes.rows[i];
          const nqId = `sq-${Date.now()}-${i + 1}-${crypto.randomBytes(2).toString('hex')}`;
          const nq = await client.query(
            `INSERT INTO survey_questions (
               id, survey_id, candidate_id, campaign_id, question_text, question_type,
               options, rating_min, rating_max, is_required, sort_order, survey_version,
               created_by, updated_by
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $13)
             RETURNING *;`,
            [
              nqId,
              newSurveyId,
              scope.canonicalCandidateId,
              Number(scope.campaign.id),
              q.question_text,
              q.question_type,
              JSON.stringify(q.options || []),
              q.rating_min,
              q.rating_max,
              q.is_required,
              q.sort_order,
              nextVer,
              scope.actor.id
            ]
          );
          clonedQuestions.push(serializeQuestion(nq.rows[0]));
        }
        await syncQuestionsJsonColumn(client, newSurveyId);

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'NEW_VERSION_CREATED', NULL, 'Draft', $4, $5, $6, $7, $8);`,
          [
            newSurveyId,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            `Created v${nextVer} Draft cloned from ${existing.id}`,
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_VERSION_CREATED', 'survey', newSurveyId, {
          parentSurveyId: existing.id,
          version: nextVer
        });

        await client.query('COMMIT');
        res.status(201).json({
          success: true,
          survey: serializeSurvey(insRes.rows[0], clonedQuestions)
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/new-version] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to create new survey version.' });
    }
  });

  // ============================================================================
  // 2. SURVEY QUESTION MANAGEMENT ROUTES
  // ============================================================================

  // GET /api/campaign-surveys/:id/questions
  app.get('/api/campaign-surveys/:id/questions', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: true, requireManageRole: false });
      if (!scope) return;

      const existing = await verifySurveyOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!existing) return;

      if (scope.isFieldStaff && existing.status !== 'Published') {
        return res.status(403).json({
          success: false,
          code: 'SURVEY_NOT_PUBLISHED',
          error: 'Draft, paused, or closed surveys are not accessible to field staff.'
        });
      }

      const qRes = await safeQuery(
        `SELECT sq.*,
                (SELECT COUNT(*)::int FROM survey_question_answers sqa WHERE sqa.question_id = sq.id) AS answer_count
         FROM survey_questions sq
         WHERE sq.survey_id = $1
         ORDER BY sq.sort_order ASC, sq.created_at ASC;`,
        [existing.id]
      );

      res.json({
        success: true,
        surveyId: existing.id,
        questions: (qRes.rows || []).map(serializeQuestion)
      });
    } catch (err) {
      console.error('[GET /api/campaign-surveys/:id/questions] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load survey questions.' });
    }
  });

  // POST /api/campaign-surveys/:id/questions
  app.post('/api/campaign-surveys/:id/questions', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existing = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existing) return;

      if (existing.status === 'Closed') {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_CLOSED',
          error: 'Cannot modify questions of a Closed survey.'
        });
      }

      if (existing.status === 'Published' && Number(existing.actual_response_count || 0) > 0) {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_HAS_RESPONSES',
          error: 'This Published survey already has collected responses. Create a new version to modify questions safely.'
        });
      }

      const v = validateQuestionInput(req.body, 0);
      if (!v.valid) return res.status(400).json({ success: false, error: v.error });

      const rawIdemKey = req.body?.idempotencyKey || req.headers['idempotency-key'] || null;
      const idemKeyStr = rawIdemKey ? String(rawIdemKey).trim().slice(0, 120) : null;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Lock survey row so concurrent/rapid additions serialize sort_order and idempotency checks cleanly
        await client.query(`SELECT id FROM surveys WHERE id = $1 FOR UPDATE;`, [existing.id]);

        if (idemKeyStr) {
          const dupHist = await client.query(
            `SELECT new_values->>'questionId' AS question_id
             FROM survey_history
             WHERE survey_id = $1
               AND action = 'QUESTION_ADDED'
               AND new_values->>'idempotencyKey' = $2
             ORDER BY id DESC
             LIMIT 1;`,
            [existing.id, idemKeyStr]
          );
          const existingQId = dupHist.rows?.[0]?.question_id;
          if (existingQId) {
            const existingQRes = await client.query(
              `SELECT sq.*,
                      (SELECT COUNT(*)::int FROM survey_question_answers sqa WHERE sqa.question_id = sq.id) AS answer_count
               FROM survey_questions sq
               WHERE sq.id = $1 AND sq.survey_id = $2
               LIMIT 1;`,
              [existingQId, existing.id]
            );
            if (existingQRes.rows.length > 0) {
              await client.query('ROLLBACK');
              return res.status(200).json({
                success: true,
                deduplicated: true,
                question: serializeQuestion(existingQRes.rows[0])
              });
            }
          }
        }

        const maxRes = await client.query(
          `SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM survey_questions WHERE survey_id = $1;`,
          [existing.id]
        );
        const nextSortOrder =
          req.body?.sortOrder !== undefined && Number.isInteger(Number(req.body.sortOrder))
            ? Number(req.body.sortOrder)
            : Number(maxRes.rows[0]?.m || 0) + 1;

        const qId = `sq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const qRes = await client.query(
          `INSERT INTO survey_questions (
             id, survey_id, candidate_id, campaign_id, question_text, question_type,
             options, rating_min, rating_max, is_required, sort_order, survey_version,
             created_by, updated_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $13)
           RETURNING *;`,
          [
            qId,
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            v.value.questionText,
            v.value.questionType,
            JSON.stringify(v.value.options),
            v.value.ratingMin,
            v.value.ratingMax,
            v.value.isRequired,
            nextSortOrder,
            Number(existing.version || 1),
            scope.actor.id
          ]
        );
        await syncQuestionsJsonColumn(client, existing.id);

        const histPayload = {
          questionId: qId,
          questionText: v.value.questionText,
          questionType: v.value.questionType,
          ...(idemKeyStr ? { idempotencyKey: idemKeyStr } : {})
        };

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             new_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'QUESTION_ADDED', $4, $4, $5::jsonb, $6, $7, $8, $9, $10);`,
          [
            existing.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existing.status,
            JSON.stringify(histPayload),
            `Added question "${v.value.questionText.slice(0, 80)}"`,
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_QUESTION_ADDED', 'survey_question', qId, {
          surveyId: existing.id,
          questionType: v.value.questionType
        });

        await client.query('COMMIT');
        res.status(201).json({ success: true, question: serializeQuestion(qRes.rows[0]) });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/questions] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to add survey question.' });
    }
  });

  // PATCH /api/campaign-surveys/:id/questions/:questionId
  app.patch('/api/campaign-surveys/:id/questions/:questionId', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existingSurvey = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existingSurvey) return;

      if (existingSurvey.status === 'Closed') {
        return res.status(409).json({ success: false, code: 'SURVEY_CLOSED', error: 'Closed surveys cannot be modified.' });
      }

      const qRes = await pool.query(
        `SELECT sq.*, (SELECT COUNT(*)::int FROM survey_question_answers sqa WHERE sqa.question_id = sq.id) AS answer_count
         FROM survey_questions sq
         WHERE sq.id = $1 AND sq.survey_id = $2
         LIMIT 1;`,
        [String(req.params.questionId), existingSurvey.id]
      );
      if (qRes.rows.length === 0) {
        return res.status(404).json({ success: false, code: 'QUESTION_NOT_FOUND', error: 'Question not found.' });
      }
      const qRow = qRes.rows[0];
      if (Number(qRow.answer_count || 0) > 0 || (existingSurvey.status === 'Published' && Number(existingSurvey.actual_response_count || 0) > 0)) {
        return res.status(409).json({
          success: false,
          code: 'QUESTION_HAS_RESPONSES',
          error: 'Cannot destructively modify a question after responses have been collected. Create a new survey version instead.'
        });
      }

      const merged = {
        questionText: req.body.questionText ?? req.body.text ?? qRow.question_text,
        questionType: req.body.questionType ?? req.body.type ?? qRow.question_type,
        options: req.body.options !== undefined ? req.body.options : qRow.options,
        ratingMin: req.body.ratingMin ?? qRow.rating_min,
        ratingMax: req.body.ratingMax ?? qRow.rating_max,
        isRequired: req.body.isRequired !== undefined ? req.body.isRequired : qRow.is_required,
        sortOrder: req.body.sortOrder !== undefined ? req.body.sortOrder : qRow.sort_order
      };
      const v = validateQuestionInput(merged, qRow.sort_order);
      if (!v.valid) return res.status(400).json({ success: false, error: v.error });

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE survey_questions
           SET question_text = $1,
               question_type = $2,
               options = $3::jsonb,
               rating_min = $4,
               rating_max = $5,
               is_required = $6,
               sort_order = $7,
               updated_by = $8,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $9 AND survey_id = $10
           RETURNING *;`,
          [
            v.value.questionText,
            v.value.questionType,
            JSON.stringify(v.value.options),
            v.value.ratingMin,
            v.value.ratingMax,
            v.value.isRequired,
            v.value.sortOrder,
            scope.actor.id,
            qRow.id,
            existingSurvey.id
          ]
        );
        await syncQuestionsJsonColumn(client, existingSurvey.id);

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'QUESTION_UPDATED', $4, $4, $5::jsonb, $6::jsonb, 'Question updated', $7, $8, $9, $10);`,
          [
            existingSurvey.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existingSurvey.status,
            JSON.stringify({ questionId: qRow.id, questionText: qRow.question_text }),
            JSON.stringify({ questionId: qRow.id, questionText: v.value.questionText }),
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'SURVEY_QUESTION_UPDATED', 'survey_question', qRow.id, {
          surveyId: existingSurvey.id
        });

        await client.query('COMMIT');
        res.json({ success: true, question: serializeQuestion(updRes.rows[0]) });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[PATCH /api/campaign-surveys/:id/questions/:questionId] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to update survey question.' });
    }
  });

  // PUT /api/campaign-surveys/:id/questions/reorder
  app.put('/api/campaign-surveys/:id/questions/reorder', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existingSurvey = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existingSurvey) return;

      if (existingSurvey.status === 'Closed') {
        return res.status(409).json({ success: false, code: 'SURVEY_CLOSED', error: 'Closed surveys cannot be reordered.' });
      }

      const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds.map(String) : [];
      const curRes = await pool.query(`SELECT id FROM survey_questions WHERE survey_id = $1 ORDER BY sort_order ASC;`, [existingSurvey.id]);
      const currentIds = (curRes.rows || []).map((r) => String(r.id));

      if (
        orderedIds.length !== currentIds.length ||
        orderedIds.some((id) => !currentIds.includes(id)) ||
        new Set(orderedIds).size !== currentIds.length
      ) {
        return res.status(400).json({
          success: false,
          error: 'orderedIds must contain an exact permutation of all question IDs in this survey.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (let i = 0; i < orderedIds.length; i++) {
          await client.query(
            `UPDATE survey_questions SET sort_order = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND survey_id = $4;`,
            [i + 1, scope.actor.id, orderedIds[i], existingSurvey.id]
          );
        }
        await syncQuestionsJsonColumn(client, existingSurvey.id);
        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             new_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'QUESTIONS_REORDERED', $4, $4, $5::jsonb, 'Survey questions reordered', $6, $7, $8, $9);`,
          [
            existingSurvey.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existingSurvey.status,
            JSON.stringify({ orderedIds }),
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );
        await client.query('COMMIT');
        res.json({ success: true, orderedIds });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[PUT /api/campaign-surveys/:id/questions/reorder] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to reorder survey questions.' });
    }
  });

  // DELETE /api/campaign-surveys/:id/questions/:questionId (Blocked if answers exist!)
  app.delete('/api/campaign-surveys/:id/questions/:questionId', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const existingSurvey = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!existingSurvey) return;

      if (existingSurvey.status === 'Closed') {
        return res.status(409).json({ success: false, code: 'SURVEY_CLOSED', error: 'Closed surveys cannot be modified.' });
      }

      const qRes = await pool.query(
        `SELECT sq.*, (SELECT COUNT(*)::int FROM survey_question_answers sqa WHERE sqa.question_id = sq.id) AS answer_count
         FROM survey_questions sq
         WHERE sq.id = $1 AND sq.survey_id = $2
         LIMIT 1;`,
        [String(req.params.questionId), existingSurvey.id]
      );
      if (qRes.rows.length === 0) {
        return res.status(404).json({ success: false, code: 'QUESTION_NOT_FOUND', error: 'Question not found.' });
      }

      const qRow = qRes.rows[0];
      if (Number(qRow.answer_count || 0) > 0 || Number(existingSurvey.actual_response_count || 0) > 0) {
        return res.status(409).json({
          success: false,
          code: 'QUESTION_HAS_RESPONSES',
          error: 'Cannot delete a question from a survey with existing responses.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(`DELETE FROM survey_questions WHERE id = $1 AND survey_id = $2;`, [qRow.id, existingSurvey.id]);
        const remRes = await client.query(
          `SELECT id FROM survey_questions WHERE survey_id = $1 ORDER BY sort_order ASC, created_at ASC;`,
          [existingSurvey.id]
        );
        for (let i = 0; i < (remRes.rows || []).length; i++) {
          await client.query(
            `UPDATE survey_questions SET sort_order = $1 WHERE id = $2 AND survey_id = $3;`,
            [i + 1, remRes.rows[i].id, existingSurvey.id]
          );
        }
        await syncQuestionsJsonColumn(client, existingSurvey.id);

        await client.query(
          `INSERT INTO survey_history (
             survey_id, candidate_id, campaign_id, action, previous_status, new_status,
             previous_values, remarks, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'QUESTION_REMOVED', $4, $4, $5::jsonb, 'Question removed before responses', $6, $7, $8, $9);`,
          [
            existingSurvey.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            existingSurvey.status,
            JSON.stringify({ questionId: qRow.id, questionText: qRow.question_text }),
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );
        await writeAuditLog(client, req, 'SURVEY_QUESTION_REMOVED', 'survey_question', qRow.id, {
          surveyId: existingSurvey.id
        });
        await client.query('COMMIT');
        res.json({ success: true, deletedQuestionId: qRow.id });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[DELETE /api/campaign-surveys/:id/questions/:questionId] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to delete survey question.' });
    }
  });

  // ============================================================================
  // 3. SURVEY RESPONSE COLLECTION & PRIVACY
  // ============================================================================

  // POST /api/campaign-surveys/:id/responses
  app.post('/api/campaign-surveys/:id/responses', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: true, requireManageRole: false });
      if (!scope) return;

      const survey = await verifySurveyOwnership(pool, req.params.id, scope, res);
      if (!survey) return;

      // 1. Enforce Published status
      if (survey.status !== 'Published') {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_NOT_OPEN',
          error: `Survey is currently '${survey.status}'. Responses are only accepted for Published surveys.`
        });
      }

      // 2. Enforce optional date window
      const today = getTodayIsoUtc();
      const sDate = survey.start_date ? String(survey.start_date).slice(0, 10) : null;
      const eDate = survey.end_date ? String(survey.end_date).slice(0, 10) : null;
      if (sDate && today < sDate) {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_NOT_STARTED',
          error: `Survey response window opens on ${sDate}.`
        });
      }
      if (eDate && today > eDate) {
        return res.status(409).json({
          success: false,
          code: 'SURVEY_WINDOW_EXPIRED',
          error: `Survey response window ended on ${eDate}.`
        });
      }

      // 3. Load authoritative questions
      const qRes = await pool.query(
        `SELECT * FROM survey_questions WHERE survey_id = $1 ORDER BY sort_order ASC, created_at ASC;`,
        [survey.id]
      );
      const questions = qRes.rows || [];
      if (questions.length === 0) {
        return res.status(409).json({
          success: false,
          code: 'NO_QUESTIONS',
          error: 'Survey has no configured questions.'
        });
      }

      const rawAnswers = req.body?.answers;
      if (!rawAnswers || typeof rawAnswers !== 'object' || Array.isArray(rawAnswers)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_ANSWERS_PAYLOAD',
          error: 'Answers must be an object keyed by questionId.'
        });
      }

      const qMap = new Map(questions.map((q) => [String(q.id), q]));
      for (const key of Object.keys(rawAnswers)) {
        if (!qMap.has(String(key))) {
          return res.status(400).json({
            success: false,
            code: 'INVALID_QUESTION_ID',
            error: `Unknown questionId '${key}' for this survey.`
          });
        }
      }

      // 4. Strictly validate each question answer
      const normalizedAnswers = {};
      const answerRows = [];

      for (const q of questions) {
        const qId = String(q.id);
        const val = rawAnswers[qId];
        const isEmpty =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '') ||
          (Array.isArray(val) && val.length === 0);

        if (isEmpty) {
          if (q.is_required) {
            return res.status(400).json({
              success: false,
              code: 'MISSING_REQUIRED_ANSWER',
              error: `Question "${q.question_text}" is required.`
            });
          }
          continue;
        }

        const opts = Array.isArray(q.options) ? q.options : [];
        let cleanedVal = null;

        if (q.question_type === 'single_choice') {
          if (typeof val !== 'string' || !opts.includes(val)) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_OPTION',
              error: `Invalid option selected for question "${q.question_text}".`
            });
          }
          cleanedVal = val;
        } else if (q.question_type === 'multiple_choice') {
          if (!Array.isArray(val) || val.length === 0) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_OPTION',
              error: `Select at least one valid option for question "${q.question_text}".`
            });
          }
          const uniqueSelected = Array.from(new Set(val.map(String)));
          for (const item of uniqueSelected) {
            if (!opts.includes(item)) {
              return res.status(400).json({
                success: false,
                code: 'INVALID_OPTION',
                error: `Invalid option '${item}' for question "${q.question_text}".`
              });
            }
          }
          cleanedVal = uniqueSelected;
        } else if (q.question_type === 'yes_no') {
          if (val !== 'Yes' && val !== 'No') {
            return res.status(400).json({
              success: false,
              code: 'INVALID_YES_NO',
              error: `Answer for "${q.question_text}" must be 'Yes' or 'No'.`
            });
          }
          cleanedVal = val;
        } else if (q.question_type === 'rating_scale') {
          const num = Number(val);
          const minR = Number(q.rating_min ?? 1);
          const maxR = Number(q.rating_max ?? 5);
          if (!Number.isInteger(num) || num < minR || num > maxR) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_RATING',
              error: `Rating for "${q.question_text}" must be an integer between ${minR} and ${maxR}.`
            });
          }
          cleanedVal = num;
        } else if (q.question_type === 'short_text' || q.question_type === 'long_text') {
          if (typeof val !== 'string') {
            return res.status(400).json({
              success: false,
              code: 'INVALID_TEXT_ANSWER',
              error: `Answer for "${q.question_text}" must be text.`
            });
          }
          const maxLen = q.question_type === 'short_text' ? 300 : 2000;
          const trimmed = val.trim();
          if (!trimmed) {
            if (q.is_required) {
              return res.status(400).json({
                success: false,
                code: 'MISSING_REQUIRED_ANSWER',
                error: `Question "${q.question_text}" is required.`
              });
            }
            continue;
          }
          if (trimmed.length > maxLen) {
            return res.status(400).json({
              success: false,
              code: 'TEXT_TOO_LONG',
              error: `Answer for "${q.question_text}" cannot exceed ${maxLen} characters.`
            });
          }
          cleanedVal = trimmed;
        }

        normalizedAnswers[qId] = cleanedVal;
        answerRows.push({ questionId: qId, answerValue: cleanedVal });
      }

      if (answerRows.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one answer must be submitted.' });
      }

      // 5. Duplicate policy enforcement (uses one-way HMAC hash — zero PII stored when anonymous)
      let submissionTokenHash = null;
      if (!survey.allow_multiple_submissions) {
        if (!getDedupHmacSecret()) {
          return res.status(503).json({
            success: false,
            code: 'SURVEY_DEDUP_SECRET_MISSING',
            error: 'Survey response deduplication is unavailable because SURVEY_DEDUP_SECRET is not configured.'
          });
        }
        const dedupSubject = `actor:${scope.actor.id}`;
        submissionTokenHash = computeDeduplicationHash(survey.id, dedupSubject);
      }

      const isAnonymousSurvey = survey.is_anonymous !== false;
      const responseId = `sr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const boothNumber =
        !isAnonymousSurvey && req.body?.boothNumber !== undefined && req.body?.boothNumber !== null && req.body?.boothNumber !== ''
          ? Number(req.body.boothNumber)
          : null;
      const wardName = req.body?.wardName ? String(req.body.wardName).trim().slice(0, 120) : null;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        if (submissionTokenHash) {
          const dupCheck = await client.query(
            `SELECT id FROM survey_responses WHERE survey_id = $1 AND submission_token_hash = $2 LIMIT 1;`,
            [survey.id, submissionTokenHash]
          );
          if (dupCheck.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              success: false,
              code: 'DUPLICATE_SUBMISSION',
              error: 'A response has already been recorded for this survey under its single-submission policy.'
            });
          }
        }

        const respIns = await client.query(
          `INSERT INTO survey_responses (
             id, survey_id, candidate_id, campaign_id, survey_version,
             booth_number, ward_name, voter_id, respondent_age, respondent_gender,
             answers, sentiment_score, recorded_by,
             is_anonymous, submission_token_hash, submitted_by_user_id, submitted_by_role, source_channel
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, NULL, NULL, $8::jsonb, 0, $9, $10, $11, $12, $13, 'campaign_admin')
           RETURNING id, survey_id, recorded_at, is_anonymous;`,
          [
            responseId,
            survey.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            Number(survey.version || 1),
            Number.isInteger(boothNumber) ? boothNumber : null,
            wardName,
            JSON.stringify(normalizedAnswers),
            isAnonymousSurvey ? 'Anonymous' : scope.actor.name,
            isAnonymousSurvey,
            submissionTokenHash,
            isAnonymousSurvey ? null : scope.actor.id,
            isAnonymousSurvey ? null : scope.actor.role
          ]
        );

        for (const ar of answerRows) {
          await client.query(
            `INSERT INTO survey_question_answers (
               response_id, survey_id, question_id, candidate_id, campaign_id, answer_value
             )
             VALUES ($1, $2, $3, $4, $5, $6::jsonb);`,
            [
              responseId,
              survey.id,
              ar.questionId,
              scope.canonicalCandidateId,
              Number(scope.campaign.id),
              JSON.stringify(ar.answerValue)
            ]
          );
        }

        const cntRes = await client.query(
          `UPDATE surveys
           SET responses_count = (SELECT COUNT(*)::int FROM survey_responses WHERE survey_id = $1),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING responses_count;`,
          [survey.id]
        );

        await writeAuditLog(
          client,
          req,
          'SURVEY_RESPONSE_RECORDED',
          'survey_response',
          responseId,
          {
            surveyId: survey.id,
            candidateId: scope.canonicalCandidateId,
            campaignId: Number(scope.campaign.id),
            isAnonymous: isAnonymousSurvey,
            answeredQuestionsCount: answerRows.length
          },
          { anonymizeActor: isAnonymousSurvey }
        );

        await client.query('COMMIT');
        res.status(201).json({
          success: true,
          message: isAnonymousSurvey
            ? 'Anonymous survey response recorded.'
            : 'Survey response recorded.',
          response: {
            id: respIns.rows[0].id,
            surveyId: respIns.rows[0].survey_id,
            isAnonymous: Boolean(respIns.rows[0].is_anonymous),
            recordedAt: respIns.rows[0].recorded_at,
            answeredQuestionsCount: answerRows.length
          },
          surveyResponseCount: Number(cntRes.rows[0]?.responses_count || 0)
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        if (txErr.code === '23505') {
          return res.status(409).json({
            success: false,
            code: 'DUPLICATE_SUBMISSION',
            error: 'Duplicate survey submission rejected.'
          });
        }
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-surveys/:id/responses] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to submit survey response.' });
    }
  });

  // ============================================================================
  // 4. POLLING ANALYTICS, PRIVACY-SAFE RESPONSES & AUDIT HISTORY
  // ============================================================================

  // GET /api/campaign-surveys/:id/analytics
  app.get('/api/campaign-surveys/:id/analytics', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const surveyRow = await verifySurveyOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!surveyRow) return;

      const [qRes, ansRes, respCntRes] = await Promise.all([
        safeQuery(
          `SELECT * FROM survey_questions WHERE survey_id = $1 ORDER BY sort_order ASC, created_at ASC;`,
          [surveyRow.id]
        ),
        safeQuery(
          `SELECT question_id, answer_value, created_at
           FROM survey_question_answers
           WHERE survey_id = $1
           ORDER BY created_at DESC;`,
          [surveyRow.id]
        ),
        safeQuery(
          `SELECT COUNT(*)::int AS total_responses,
                  MIN(recorded_at) AS first_response_at,
                  MAX(recorded_at) AS last_response_at
           FROM survey_responses
           WHERE survey_id = $1;`,
          [surveyRow.id]
        )
      ]);

      const totalResponses = Number(respCntRes.rows[0]?.total_responses || 0);
      const sampleSize = Number(surveyRow.sample_size || 0);
      const answersByQuestion = new Map();
      for (const a of ansRes.rows || []) {
        const key = String(a.question_id);
        if (!answersByQuestion.has(key)) answersByQuestion.set(key, []);
        answersByQuestion.get(key).push(a.answer_value);
      }

      const questionAnalytics = (qRes.rows || []).map((q) => {
        const qId = String(q.id);
        const vals = answersByQuestion.get(qId) || [];
        const qRespCount = vals.length;
        const opts = Array.isArray(q.options) ? q.options : [];

        if (q.question_type === 'single_choice' || q.question_type === 'yes_no') {
          const validOpts = q.question_type === 'yes_no' ? ['Yes', 'No'] : opts;
          const counts = {};
          for (const o of validOpts) counts[o] = 0;
          for (const v of vals) {
            const str = typeof v === 'string' ? v : String(v);
            counts[str] = (counts[str] || 0) + 1;
          }
          return {
            questionId: qId,
            questionText: q.question_text,
            questionType: q.question_type,
            responsesCount: qRespCount,
            breakdown: validOpts.map((opt) => ({
              option: opt,
              count: counts[opt] || 0,
              percentage: qRespCount > 0 ? Number((((counts[opt] || 0) * 100) / qRespCount).toFixed(1)) : null
            }))
          };
        }

        if (q.question_type === 'multiple_choice') {
          const counts = {};
          for (const o of opts) counts[o] = 0;
          for (const arr of vals) {
            if (Array.isArray(arr)) {
              for (const item of arr) {
                counts[String(item)] = (counts[String(item)] || 0) + 1;
              }
            }
          }
          return {
            questionId: qId,
            questionText: q.question_text,
            questionType: q.question_type,
            responsesCount: qRespCount,
            breakdown: opts.map((opt) => ({
              option: opt,
              count: counts[opt] || 0,
              percentageOfRespondents: qRespCount > 0 ? Number((((counts[opt] || 0) * 100) / qRespCount).toFixed(1)) : null
            }))
          };
        }

        if (q.question_type === 'rating_scale') {
          const minR = Number(q.rating_min ?? 1);
          const maxR = Number(q.rating_max ?? 5);
          const dist = {};
          for (let r = minR; r <= maxR; r++) dist[r] = 0;
          let sum = 0;
          let validCount = 0;
          for (const v of vals) {
            const n = Number(v);
            if (Number.isInteger(n) && n >= minR && n <= maxR) {
              dist[n] = (dist[n] || 0) + 1;
              sum += n;
              validCount += 1;
            }
          }
          return {
            questionId: qId,
            questionText: q.question_text,
            questionType: q.question_type,
            responsesCount: validCount,
            ratingMin: minR,
            ratingMax: maxR,
            averageRating: validCount > 0 ? Number((sum / validCount).toFixed(2)) : null,
            distribution: Object.keys(dist).map((scoreKey) => ({
              score: Number(scoreKey),
              count: dist[scoreKey],
              percentage: validCount > 0 ? Number(((dist[scoreKey] * 100) / validCount).toFixed(1)) : null
            }))
          };
        }

        // short_text / long_text (strictly anonymized entries only)
        return {
          questionId: qId,
          questionText: q.question_text,
          questionType: q.question_type,
          responsesCount: qRespCount,
          recentTextResponses: vals.slice(0, 25).map((v) => String(v))
        };
      });

      const caveats = [
        'Results reflect collected survey responses only and do not represent constituency-wide population opinion or election outcome predictions.'
      ];
      if (totalResponses === 0) {
        caveats.push('No responses have been collected yet; percentages are omitted.');
      } else if (totalResponses < 30) {
        caveats.push(`Small collected sample (${totalResponses} response${totalResponses === 1 ? '' : 's'}); interpret percentages with caution.`);
      }

      res.json({
        success: true,
        analytics: {
          surveyId: surveyRow.id,
          title: surveyRow.title,
          status: surveyRow.status,
          collectionMode: surveyRow.is_anonymous !== false ? 'Anonymous' : 'Identified',
          totalResponses,
          sampleSize,
          targetCompletionPct:
            sampleSize > 0 && totalResponses > 0
              ? Number(((totalResponses * 100) / sampleSize).toFixed(1))
              : null,
          firstResponseAt: respCntRes.rows[0]?.first_response_at || null,
          lastResponseAt: respCntRes.rows[0]?.last_response_at || null,
          caveats,
          questions: questionAnalytics
        }
      });
    } catch (err) {
      console.error('[GET /api/campaign-surveys/:id/analytics] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to compute survey polling analytics.' });
    }
  });

  // GET /api/campaign-surveys/:id/responses (Strictly restricted to Candidate / Admin / SuperAdmin)
  app.get('/api/campaign-surveys/:id/responses', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      if (!scope.isCand && !scope.isAdmin && !scope.isSuper) {
        logSecurityDenied(req, 'INDIVIDUAL_RESPONSES_ROLE_DENIED', req.originalUrl, { role: scope.user.role });
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_INDIVIDUAL_RESPONSES',
          error: 'Forbidden: Only candidate command or authorized admin can inspect individual survey submissions.'
        });
      }

      const surveyRow = await verifySurveyOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!surveyRow) return;

      const isAnon = surveyRow.is_anonymous !== false;
      const rRes = await safeQuery(
        `SELECT id, survey_id, answers, ward_name, is_anonymous, recorded_by, recorded_at
         FROM survey_responses
         WHERE survey_id = $1
         ORDER BY recorded_at DESC
         LIMIT 200;`,
        [surveyRow.id]
      );

      // Strictly redact any identity column when survey is anonymous
      const responses = (rRes.rows || []).map((r) => ({
        id: r.id,
        surveyId: r.survey_id,
        isAnonymous: isAnon || Boolean(r.is_anonymous),
        recordedBy: isAnon ? 'Anonymous' : (r.recorded_by || 'Recorded'),
        wardName: r.ward_name || null,
        answers: r.answers || {},
        recordedAt: r.recorded_at
      }));

      res.json({ success: true, isAnonymous: isAnon, responses });
    } catch (err) {
      console.error('[GET /api/campaign-surveys/:id/responses] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load survey responses.' });
    }
  });

  // GET /api/campaign-surveys/:id/history
  app.get('/api/campaign-surveys/:id/history', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const surveyRow = await verifySurveyOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!surveyRow) return;

      const hRes = await safeQuery(
        `SELECT * FROM survey_history WHERE survey_id = $1 ORDER BY created_at DESC, id DESC;`,
        [surveyRow.id]
      );

      res.json({
        success: true,
        history: (hRes.rows || []).map((h) => ({
          id: h.id,
          surveyId: h.survey_id,
          action: h.action,
          previousStatus: h.previous_status,
          newStatus: h.new_status,
          previousValues: h.previous_values,
          newValues: h.new_values,
          remarks: h.remarks,
          actorId: h.actor_id,
          actorName: h.actor_name,
          actorEmail: h.actor_email,
          actorRole: h.actor_role,
          createdAt: h.created_at
        }))
      });
    } catch (err) {
      console.error('[GET /api/campaign-surveys/:id/history] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load survey history.' });
    }
  });

  // ============================================================================
  // 5. REAL-TIME CRITICAL ALERTS ROUTES
  // ============================================================================

  const canAccessFinancialAlerts = (scope) => Boolean(scope && (scope.isCand || scope.isAdmin || scope.isSuper));

  const verifyAlertOwnership = async (db, alertId, scope, res) => {
    const idNum = Number(alertId);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      res.status(400).json({ success: false, error: 'Invalid alert ID.' });
      return null;
    }
    const aRes = await db.query(`SELECT * FROM campaign_alerts WHERE id = $1 LIMIT 1;`, [idNum]);
    if (aRes.rows.length === 0) {
      res.status(404).json({ success: false, code: 'ALERT_NOT_FOUND', error: 'Alert not found.' });
      return null;
    }
    const alert = aRes.rows[0];
    const owns =
      Number(alert.campaign_id) === Number(scope.campaign.id) ||
      scope.ownershipIds.includes(String(alert.candidate_id));
    if (!owns) {
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN_ALERT_ACCESS',
        error: 'Forbidden: Alert does not belong to your candidate campaign.'
      });
      return null;
    }
    if ((alert.category === 'Budget' || alert.category === 'Expense') && !canAccessFinancialAlerts(scope)) {
      res.status(403).json({
        success: false,
        code: 'FINANCIAL_AUTHORITY_REQUIRED',
        error: 'Forbidden: Financial and budget alerts require candidate or authorized admin authority.'
      });
      return null;
    }
    return alert;
  };

  // GET /api/campaign-alerts
  app.get('/api/campaign-alerts', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      if (String(req.query.sync || '').toLowerCase() !== 'false') {
        await syncCampaignOperationalAlerts({ query: safeQuery }, {
          canonicalCandidateId: scope.canonicalCandidateId,
          ownershipIds: scope.ownershipIds,
          campaignId: Number(scope.campaign.id),
          actor: scope.actor
        });
      }

      const { severity, status, category, unreadOnly, search } = req.query;
      const conds = [`(campaign_id = $1 OR candidate_id = ANY($2::text[]))`];
      const summaryConds = [`(campaign_id = $1 OR candidate_id = ANY($2::text[]))`];
      if (!canAccessFinancialAlerts(scope)) {
        conds.push(`category NOT IN ('Budget', 'Expense')`);
        summaryConds.push(`category NOT IN ('Budget', 'Expense')`);
      }
      const params = [Number(scope.campaign.id), scope.ownershipIds];
      let idx = 3;

      if (severity && severity !== 'All') {
        conds.push(`severity = $${idx++}`);
        params.push(String(severity));
      }
      if (status && status !== 'All') {
        conds.push(`status = $${idx++}`);
        params.push(String(status));
      }
      if (category && category !== 'All') {
        conds.push(`category = $${idx++}`);
        params.push(String(category));
      }
      if (String(unreadOnly) === 'true') {
        conds.push(`is_read = false`);
      }
      if (search && String(search).trim()) {
        conds.push(`(title ILIKE $${idx} OR description ILIKE $${idx})`);
        params.push(`%${String(search).trim()}%`);
        idx++;
      }

      const [alertsRes, summaryRes] = await Promise.all([
        safeQuery(
          `SELECT * FROM campaign_alerts
           WHERE ${conds.join(' AND ')}
           ORDER BY
             CASE status WHEN 'Open' THEN 0 WHEN 'Acknowledged' THEN 1 ELSE 2 END ASC,
             CASE severity WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC,
             last_triggered_at DESC,
             id DESC;`,
          params
        ),
        safeQuery(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status = 'Open')::int AS open_count,
             COUNT(*) FILTER (WHERE status = 'Acknowledged')::int AS acknowledged_count,
             COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved_count,
             COUNT(*) FILTER (WHERE is_read = false AND status != 'Resolved')::int AS unread_count,
             COUNT(*) FILTER (WHERE severity = 'Critical' AND status IN ('Open', 'Acknowledged'))::int AS critical_active_count
           FROM campaign_alerts
           WHERE ${summaryConds.join(' AND ')};`,
          [Number(scope.campaign.id), scope.ownershipIds]
        )
      ]);

      const s = summaryRes.rows[0] || {};
      res.json({
        success: true,
        alerts: (alertsRes.rows || []).map(serializeAlert),
        summary: {
          total: Number(s.total || 0),
          openCount: Number(s.open_count || 0),
          acknowledgedCount: Number(s.acknowledged_count || 0),
          resolvedCount: Number(s.resolved_count || 0),
          unreadCount: Number(s.unread_count || 0),
          criticalActiveCount: Number(s.critical_active_count || 0)
        }
      });
    } catch (err) {
      console.error('[GET /api/campaign-alerts] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to load campaign alerts.' });
    }
  });

  // GET /api/campaign-alerts/unread-count
  app.get('/api/campaign-alerts/unread-count', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const finFilter = !canAccessFinancialAlerts(scope) ? `AND category NOT IN ('Budget', 'Expense')` : '';
      const r = await safeQuery(
        `SELECT
           COUNT(*) FILTER (WHERE is_read = false AND status != 'Resolved')::int AS unread_count,
           COUNT(*) FILTER (WHERE status IN ('Open', 'Acknowledged'))::int AS active_count,
           COUNT(*) FILTER (WHERE severity = 'Critical' AND status IN ('Open', 'Acknowledged'))::int AS critical_count
         FROM campaign_alerts
         WHERE (campaign_id = $1 OR candidate_id = ANY($2::text[])) ${finFilter};`,
        [Number(scope.campaign.id), scope.ownershipIds]
      );
      const row = r.rows[0] || {};
      res.json({
        success: true,
        unreadCount: Number(row.unread_count || 0),
        activeCount: Number(row.active_count || 0),
        criticalCount: Number(row.critical_count || 0)
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to count unread alerts.' });
    }
  });

  // POST /api/campaign-alerts/evaluate (Explicit operational re-evaluation)
  app.post('/api/campaign-alerts/evaluate', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const evalResult = await syncCampaignOperationalAlerts({ query: safeQuery }, {
        canonicalCandidateId: scope.canonicalCandidateId,
        ownershipIds: scope.ownershipIds,
        campaignId: Number(scope.campaign.id),
        actor: scope.actor
      });

      res.json({ success: true, ...evalResult });
    } catch (err) {
      console.error('[POST /api/campaign-alerts/evaluate] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to evaluate campaign operational alerts.' });
    }
  });

  // POST /api/campaign-alerts (Raise genuine critical operational alert with deduplication)
  app.post('/api/campaign-alerts', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const {
        title,
        description,
        severity = 'High',
        category = 'System',
        sourceEventType = 'OPERATIONAL_INCIDENT',
        sourceEntityType = 'campaign',
        sourceEntityId,
        sourceEventKey,
        linkTab = 'alerts',
        metadata = {}
      } = req.body || {};

      const cleanTitle = String(title || '').trim();
      const cleanDesc = String(description || '').trim();
      if (cleanTitle.length < 4 || cleanDesc.length < 4) {
        return res.status(400).json({ success: false, error: 'Alert title and description are required (min 4 characters).' });
      }
      if (!ALLOWED_ALERT_SEVERITIES.includes(String(severity))) {
        return res.status(400).json({
          success: false,
          error: `Invalid severity. Allowed: ${ALLOWED_ALERT_SEVERITIES.join(', ')}.`
        });
      }

      const cleanCategory = ALLOWED_ALERT_CATEGORIES.includes(String(category)) ? String(category) : 'System';
      if ((cleanCategory === 'Budget' || cleanCategory === 'Expense') && !canAccessFinancialAlerts(scope)) {
        return res.status(403).json({
          success: false,
          code: 'FINANCIAL_AUTHORITY_REQUIRED',
          error: 'Forbidden: Only candidate or authorized admin can raise budget/financial alerts.'
        });
      }
      const entityIdStr = String(sourceEntityId || scope.campaign.id);
      const eventKeyStr = sourceEventKey
        ? String(sourceEventKey).trim()
        : `${String(sourceEventType)}:${String(sourceEntityType)}:${entityIdStr}:${crypto.createHash('sha1').update(cleanTitle.toLowerCase()).digest('hex').slice(0, 12)}`;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const outcome = await upsertDeduplicatedCampaignAlert(client, {
          candidateId: scope.canonicalCandidateId,
          campaignId: Number(scope.campaign.id),
          title: cleanTitle,
          description: cleanDesc,
          severity: String(severity),
          category: cleanCategory,
          sourceEventType: String(sourceEventType),
          sourceEntityType: String(sourceEntityType),
          sourceEntityId: entityIdStr,
          sourceEventKey: eventKeyStr,
          linkTab: String(linkTab || 'alerts'),
          metadata,
          actor: scope.actor,
          broadcast: false
        });

        if (outcome?.created && outcome.alert) {
          await writeAuditLog(client, req, 'CAMPAIGN_ALERT_CREATED', 'campaign_alert', outcome.alert.id, {
            severity: outcome.alert.severity,
            category: outcome.alert.category,
            sourceEventKey: eventKeyStr
          });
        }
        await client.query('COMMIT');

        if (outcome?.created && outcome.alert) {
          try {
            realtimeHub.publishToCandidate(scope.canonicalCandidateId, EVENT_TYPES.CAMPAIGN_ALERT, {
              action: 'CREATED',
              alert: outcome.alert
            });
            realtimeHub.publishToCampaign(String(scope.campaign.id), EVENT_TYPES.CAMPAIGN_ALERT, {
              action: 'CREATED',
              alert: outcome.alert
            });
          } catch (_) {}
        }

        res.status(outcome?.created ? 201 : 200).json({
          success: true,
          created: Boolean(outcome?.created),
          deduplicated: Boolean(outcome?.deduplicated),
          alert: outcome?.alert || null
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error('[POST /api/campaign-alerts] Error:', err);
      res.status(500).json({ success: false, error: 'Failed to create campaign alert.' });
    }
  });

  // GET /api/campaign-alerts/:id
  app.get('/api/campaign-alerts/:id', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const alert = await verifyAlertOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!alert) return;

      const hRes = await safeQuery(
        `SELECT * FROM campaign_alert_history WHERE alert_id = $1 ORDER BY created_at DESC, id DESC;`,
        [alert.id]
      );

      res.json({
        success: true,
        alert: serializeAlert(alert),
        history: hRes.rows || []
      });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to fetch alert details.' });
    }
  });

  // PATCH /api/campaign-alerts/:id/read (Marks read ONLY — does NOT resolve underlying issue)
  app.patch('/api/campaign-alerts/:id/read', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const alert = await verifyAlertOwnership(pool, req.params.id, scope, res);
      if (!alert) return;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE campaign_alerts
           SET is_read = true,
               read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
               read_by = COALESCE(read_by, $1),
               read_by_name = COALESCE(read_by_name, $2),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, alert.id]
        );

        if (!alert.is_read) {
          await client.query(
            `INSERT INTO campaign_alert_history (
               alert_id, candidate_id, campaign_id, action, previous_status, new_status,
               notes, actor_id, actor_name, actor_email, actor_role
             )
             VALUES ($1, $2, $3, 'READ', $4, $4, 'Alert marked as read (issue status unchanged)', $5, $6, $7, $8);`,
            [
              alert.id,
              scope.canonicalCandidateId,
              Number(scope.campaign.id),
              alert.status,
              scope.actor.id,
              scope.actor.name,
              scope.actor.email,
              scope.actor.role
            ]
          );
          await writeAuditLog(client, req, 'CAMPAIGN_ALERT_READ', 'campaign_alert', alert.id, {
            statusPreserved: alert.status
          });
        }

        await client.query('COMMIT');
        const serialized = serializeAlert(updRes.rows[0]);
        try {
          realtimeHub.publishToCandidate(scope.canonicalCandidateId, EVENT_TYPES.CAMPAIGN_ALERT, {
            action: 'READ',
            alert: serialized
          });
        } catch (_) {}
        res.json({ success: true, alert: serialized });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to mark alert as read.' });
    }
  });

  // PATCH /api/campaign-alerts/:id/acknowledge
  app.patch('/api/campaign-alerts/:id/acknowledge', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const alert = await verifyAlertOwnership(pool, req.params.id, scope, res);
      if (!alert) return;

      if (alert.status === 'Resolved') {
        return res.status(409).json({
          success: false,
          code: 'ALERT_ALREADY_RESOLVED',
          error: 'Resolved alerts cannot be reverted to Acknowledged.'
        });
      }

      const note = req.body?.note ? String(req.body.note).trim() : null;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE campaign_alerts
           SET status = 'Acknowledged',
               is_read = true,
               read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
               read_by = COALESCE(read_by, $1),
               read_by_name = COALESCE(read_by_name, $2),
               acknowledged_at = COALESCE(acknowledged_at, CURRENT_TIMESTAMP),
               acknowledged_by = COALESCE(acknowledged_by, $1),
               acknowledged_by_name = COALESCE(acknowledged_by_name, $2),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, alert.id]
        );

        if (alert.status === 'Open') {
          await client.query(
            `INSERT INTO campaign_alert_history (
               alert_id, candidate_id, campaign_id, action, previous_status, new_status,
               notes, actor_id, actor_name, actor_email, actor_role
             )
             VALUES ($1, $2, $3, 'ACKNOWLEDGED', 'Open', 'Acknowledged', $4, $5, $6, $7, $8);`,
            [
              alert.id,
              scope.canonicalCandidateId,
              Number(scope.campaign.id),
              note || 'Alert acknowledged',
              scope.actor.id,
              scope.actor.name,
              scope.actor.email,
              scope.actor.role
            ]
          );
          await writeAuditLog(client, req, 'CAMPAIGN_ALERT_ACKNOWLEDGED', 'campaign_alert', alert.id, {
            previousStatus: 'Open',
            newStatus: 'Acknowledged',
            note
          });
        }

        await client.query('COMMIT');
        const serialized = serializeAlert(updRes.rows[0]);
        try {
          realtimeHub.publishToCandidate(scope.canonicalCandidateId, EVENT_TYPES.CAMPAIGN_ALERT, {
            action: 'ACKNOWLEDGED',
            alert: serialized
          });
        } catch (_) {}
        res.json({ success: true, alert: serialized });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to acknowledge alert.' });
    }
  });

  // PATCH /api/campaign-alerts/:id/resolve
  app.patch('/api/campaign-alerts/:id/resolve', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    try {
      await ensureSurveysAlertsSchema(pool);
      const scope = await resolveScope(req, res, pool, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const alert = await verifyAlertOwnership(pool, req.params.id, scope, res);
      if (!alert) return;

      if (alert.status === 'Resolved') {
        return res.status(409).json({
          success: false,
          code: 'ALERT_ALREADY_RESOLVED',
          error: 'Alert is already resolved.'
        });
      }

      // Financial alerts can only be resolved by candidate / admin / super_admin (not campaign_manager)
      if ((alert.category === 'Budget' || alert.category === 'Expense') && !canAccessFinancialAlerts(scope)) {
        return res.status(403).json({
          success: false,
          code: 'FINANCIAL_AUTHORITY_REQUIRED',
          error: 'Forbidden: Only candidate or authorized admin can resolve budget/financial alerts.'
        });
      }

      const resolutionNote = String(req.body?.resolutionNote || req.body?.note || '').trim();
      if (resolutionNote.length < 3) {
        return res.status(400).json({
          success: false,
          error: 'A resolution note (at least 3 characters) is required to resolve an alert.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updRes = await client.query(
          `UPDATE campaign_alerts
           SET status = 'Resolved',
               is_read = true,
               read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
               read_by = COALESCE(read_by, $1),
               read_by_name = COALESCE(read_by_name, $2),
               acknowledged_at = COALESCE(acknowledged_at, CURRENT_TIMESTAMP),
               acknowledged_by = COALESCE(acknowledged_by, $1),
               acknowledged_by_name = COALESCE(acknowledged_by_name, $2),
               resolved_at = CURRENT_TIMESTAMP,
               resolved_by = $1,
               resolved_by_name = $2,
               resolution_note = $3,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $4
           RETURNING *;`,
          [scope.actor.id, scope.actor.name, resolutionNote, alert.id]
        );

        await client.query(
          `INSERT INTO campaign_alert_history (
             alert_id, candidate_id, campaign_id, action, previous_status, new_status,
             notes, actor_id, actor_name, actor_email, actor_role
           )
           VALUES ($1, $2, $3, 'RESOLVED', $4, 'Resolved', $5, $6, $7, $8, $9);`,
          [
            alert.id,
            scope.canonicalCandidateId,
            Number(scope.campaign.id),
            alert.status,
            resolutionNote,
            scope.actor.id,
            scope.actor.name,
            scope.actor.email,
            scope.actor.role
          ]
        );

        await writeAuditLog(client, req, 'CAMPAIGN_ALERT_RESOLVED', 'campaign_alert', alert.id, {
          previousStatus: alert.status,
          newStatus: 'Resolved',
          resolutionNote
        });

        await client.query('COMMIT');
        const serialized = serializeAlert(updRes.rows[0]);
        try {
          realtimeHub.publishToCandidate(scope.canonicalCandidateId, EVENT_TYPES.CAMPAIGN_ALERT, {
            action: 'RESOLVED',
            alert: serialized
          });
        } catch (_) {}
        res.json({ success: true, alert: serialized });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to resolve alert.' });
    }
  });

  // GET /api/campaign-alerts/:id/history
  app.get('/api/campaign-alerts/:id/history', requireAuth, async (req, res) => {
    try {
      await ensureSurveysAlertsSchema({ query: safeQuery });
      const scope = await resolveScope(req, res, null, { allowFieldRespondent: false, requireManageRole: true });
      if (!scope) return;

      const alert = await verifyAlertOwnership({ query: safeQuery }, req.params.id, scope, res);
      if (!alert) return;

      const hRes = await safeQuery(
        `SELECT * FROM campaign_alert_history WHERE alert_id = $1 ORDER BY created_at DESC, id DESC;`,
        [alert.id]
      );
      res.json({ success: true, history: hRes.rows || [] });
    } catch (err) {
      res.status(500).json({ success: false, error: 'Failed to load alert history.' });
    }
  });
}
