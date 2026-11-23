-- migrations/batch4_multi_volunteer_assignments.sql
-- VOTERISE Batch 4: Multi-Volunteer Task Assignment & Append-Only Reassignment History
-- Strictly additive migration. Preserves all legacy tasks, scoped_tasks, task_evidence, task_submissions, and collisions.

CREATE TABLE IF NOT EXISTS task_assignments (
  id VARCHAR(100) PRIMARY KEY,
  task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
  task_id VARCHAR(100) NOT NULL,
  candidate_id VARCHAR(100),
  campaign_id VARCHAR(100),
  volunteer_id VARCHAR(100) NOT NULL,
  volunteer_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  scoped_member_id VARCHAR(100),
  volunteer_name VARCHAR(255),
  volunteer_email VARCHAR(255),
  volunteer_role VARCHAR(100),
  volunteer_ward VARCHAR(255),
  volunteer_booth VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'Assigned' CHECK (
    status IN (
      'Pending',
      'Assigned',
      'In Progress',
      'Submitted for Review',
      'Correction Required',
      'Approved',
      'Completed',
      'Rejected',
      'Reassigned',
      'Cancelled'
    )
  ),
  operational_scope TEXT,
  notes TEXT,
  completion_notes TEXT,
  completed_metric INTEGER DEFAULT 0,
  assigned_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_by_name VARCHAR(255),
  assigned_by_role VARCHAR(64),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  reassigned_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce one active assignment per volunteer per task while preserving Reassigned/Cancelled historical rows
CREATE UNIQUE INDEX IF NOT EXISTS uq_task_assignments_active
  ON task_assignments (task_source, task_id, volunteer_id)
  WHERE status NOT IN ('Reassigned', 'Cancelled');

CREATE INDEX IF NOT EXISTS idx_task_assignments_task
  ON task_assignments (task_source, task_id, assigned_at DESC);

CREATE INDEX IF NOT EXISTS idx_task_assignments_volunteer
  ON task_assignments (volunteer_id, status);

CREATE INDEX IF NOT EXISTS idx_task_assignments_user
  ON task_assignments (volunteer_user_id, status);

CREATE INDEX IF NOT EXISTS idx_task_assignments_scoped_member
  ON task_assignments (scoped_member_id, status);

CREATE INDEX IF NOT EXISTS idx_task_assignments_candidate
  ON task_assignments (candidate_id, status);

CREATE INDEX IF NOT EXISTS idx_task_assignments_email
  ON task_assignments (LOWER(volunteer_email), status);

-- Append-only assignment & reassignment audit history
CREATE TABLE IF NOT EXISTS task_assignment_history (
  id VARCHAR(100) PRIMARY KEY,
  task_source VARCHAR(32) NOT NULL CHECK (task_source IN ('tasks', 'scoped_tasks')),
  task_id VARCHAR(100) NOT NULL,
  assignment_id VARCHAR(100),
  candidate_id VARCHAR(100),
  action VARCHAR(50) NOT NULL CHECK (
    action IN ('ASSIGNED', 'REASSIGNED', 'CANCELLED', 'STATUS_CHANGED', 'SUBMITTED', 'REVIEWED')
  ),
  previous_volunteer_id VARCHAR(100),
  previous_volunteer_name VARCHAR(255),
  new_volunteer_id VARCHAR(100),
  new_volunteer_name VARCHAR(255),
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_name VARCHAR(255),
  actor_role VARCHAR(64),
  reason TEXT,
  previous_status VARCHAR(50),
  new_status VARCHAR(50),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_task_assignment_history_task
  ON task_assignment_history (task_source, task_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_task_assignment_history_asg
  ON task_assignment_history (assignment_id, created_at DESC);

-- Additive assignment attribution columns on Batch 3 evidence & submission tables
ALTER TABLE task_evidence
  ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_task_evidence_assignment
  ON task_evidence (assignment_id);

ALTER TABLE task_submissions
  ADD COLUMN IF NOT EXISTS assignment_id VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_task_submissions_assignment
  ON task_submissions (assignment_id);
