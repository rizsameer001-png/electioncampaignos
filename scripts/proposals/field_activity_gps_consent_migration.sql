-- ============================================================================
-- PROPOSED DATABASE MIGRATION (FOR REVIEW & EXPLICIT APPROVAL ONLY)
-- Do NOT execute automatically without authorization.
-- Purpose: Support full metadata for Field Volunteer Activity Logs,
--          Multi-file Standalone & Task-Linked Evidence, and Consent-Based GPS Tracking.
-- ============================================================================

-- 1. Enrich canvass_logs with field-activity telemetry, ward metadata, multi-evidence & idempotency
ALTER TABLE canvass_logs
  ADD COLUMN IF NOT EXISTS ward_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS gps_accuracy NUMERIC(8, 2),
  ADD COLUMN IF NOT EXISTS gps_captured_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS evidence_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS review_status VARCHAR(64) DEFAULT 'Recorded',
  ADD COLUMN IF NOT EXISTS submission_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS client_request_id VARCHAR(120);

CREATE UNIQUE INDEX IF NOT EXISTS uq_canvass_logs_volunteer_client_req
  ON canvass_logs (volunteer_id, client_request_id)
  WHERE client_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_canvass_logs_volunteer_created
  ON canvass_logs (volunteer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_canvass_logs_candidate_activity_ts
  ON canvass_logs (candidate_id, COALESCE(activity_timestamp, created_at) DESC);

-- 2. Dedicated field_activity_evidence table for standalone & linked multi-file Cloudinary attachments
CREATE TABLE IF NOT EXISTS field_activity_evidence (
  id VARCHAR(100) PRIMARY KEY,
  activity_id VARCHAR(100) REFERENCES canvass_logs(id) ON DELETE CASCADE,
  task_source VARCHAR(32),
  task_id VARCHAR(100),
  public_id VARCHAR(255) NOT NULL UNIQUE,
  secure_url TEXT NOT NULL,
  resource_type VARCHAR(32) NOT NULL CHECK (resource_type IN ('image', 'raw', 'video')),
  format VARCHAR(32),
  bytes INTEGER DEFAULT 0,
  original_filename VARCHAR(255),
  uploaded_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_field_activity_evidence_activity
  ON field_activity_evidence (activity_id);

-- 3. Explicit consent-based live GPS tracking columns on volunteer_telemetries
ALTER TABLE volunteer_telemetries
  ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS tracking_consent_granted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tracking_consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tracking_stopped_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tracking_state VARCHAR(32) NOT NULL DEFAULT 'stopped',
  ADD COLUMN IF NOT EXISTS accuracy_status VARCHAR(32);

CREATE INDEX IF NOT EXISTS idx_volunteer_telemetries_cand_state
  ON volunteer_telemetries (candidate_id, tracking_state, last_ping_at DESC);

-- 4. Multi-tenant & consent tracking columns on gps_tracking & gps_tracking_history
ALTER TABLE gps_tracking
  ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS tracking_consent_granted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS tracking_state VARCHAR(32) DEFAULT 'stopped';

ALTER TABLE gps_tracking_history
  ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(100);
