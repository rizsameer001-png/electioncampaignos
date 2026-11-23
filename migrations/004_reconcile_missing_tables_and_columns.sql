-- VOTERISE: Legacy Database Reconciliation Migration (Idempotent & Non-Destructive)
-- Restores verified missing operational tables & additive columns while preserving 100% of existing data.

-- 1. Task Submissions (Batch 3 Volunteer Task Completion & Review Audit Trail)
CREATE TABLE IF NOT EXISTS task_submissions (
  id VARCHAR(100) PRIMARY KEY,
  task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
  task_id VARCHAR(100) NOT NULL,
  submitted_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  completion_notes TEXT,
  total_doors_claimed INTEGER DEFAULT 0,
  status_transitioned_to VARCHAR(50) NOT NULL DEFAULT 'Submitted for Review',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_task_submissions_lookup ON task_submissions (task_source, task_id);
CREATE INDEX IF NOT EXISTS idx_task_submissions_user ON task_submissions (submitted_by_user_id);

-- 2. Task Evidence (Batch 3 Server-Verified Cloudinary Uploads)
CREATE TABLE IF NOT EXISTS task_evidence (
  id VARCHAR(100) PRIMARY KEY,
  task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
  task_id VARCHAR(100) NOT NULL,
  submission_id VARCHAR(100) REFERENCES task_submissions(id) ON DELETE SET NULL,
  public_id VARCHAR(255) NOT NULL,
  secure_url TEXT NOT NULL,
  resource_type VARCHAR(32) NOT NULL DEFAULT 'image' CHECK (resource_type IN ('image', 'raw', 'video')),
  format VARCHAR(32),
  bytes INTEGER DEFAULT 0,
  original_filename VARCHAR(255),
  uploaded_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_task_evidence_lookup ON task_evidence (task_source, task_id);
CREATE INDEX IF NOT EXISTS idx_task_evidence_submission ON task_evidence (submission_id);
CREATE INDEX IF NOT EXISTS idx_task_evidence_uploader ON task_evidence (uploaded_by_user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_task_evidence_public_id ON task_evidence (public_id);

-- 3. Field GPS Telemetry (Operational Routes /api/telemetry/record, /api/gps/ping, /api/telemetry/live)
CREATE TABLE IF NOT EXISTS telemetry (
  id VARCHAR(100) PRIMARY KEY,
  candidate_id VARCHAR(100),
  campaign_id VARCHAR(100),
  volunteer_id VARCHAR(100),
  latitude NUMERIC(10, 7) NOT NULL,
  longitude NUMERIC(10, 7) NOT NULL,
  accuracy NUMERIC(8, 2) DEFAULT 5.0,
  speed NUMERIC(8, 2) DEFAULT 0.0,
  heading NUMERIC(8, 2) DEFAULT 0.0,
  battery_level NUMERIC(5, 2) DEFAULT 85.0,
  booth_id VARCHAR(100),
  ward_id VARCHAR(100),
  activity_type VARCHAR(100) DEFAULT 'door_canvassing',
  device_id VARCHAR(150) DEFAULT 'mobile-gps',
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_candidate_recorded ON telemetry (candidate_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_volunteer_recorded ON telemetry (volunteer_id, recorded_at DESC);

-- 4. Additive Missing Column on tasks for Bulk Task Import (src/server/coreTaskRoutes.js)
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS zone VARCHAR(150);
