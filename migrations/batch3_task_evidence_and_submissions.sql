-- VOTERISE BATCH 3: Cloudinary Evidence Management & Volunteer Task Submission DDL
-- Compatible with PostgreSQL / Neon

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
