// src/server/candidateSuspensionService.js
/**
 * Authoritative Candidate Suspension & Reactivation Cascade Service
 * Handles transactional, campaign-wide suspension and state-preserving reactivation
 * for Candidates, Campaign Managers, Volunteers, Booth Workers, and Scoped Team Members.
 */

import { logSecurityAudit } from './authMiddleware.js';

/**
 * Resolve canonical Candidate ID and Candidate User ID from various identifier formats
 */
export async function resolveCandidateRecord(pool, candidateIdOrUserId) {
  if (!candidateIdOrUserId) return null;
  const target = String(candidateIdOrUserId).trim();

  // 1. Check candidates table first
  const cRes = await pool.query(
    `SELECT * FROM candidates 
     WHERE id = $1 OR user_id = $1 OR candidate_code = $1 
     LIMIT 1;`,
    [target]
  );

  let candRow = cRes.rows.length > 0 ? cRes.rows[0] : null;

  // 2. Check users table
  const uRes = await pool.query(
    `SELECT * FROM users 
     WHERE (role = 'candidate' AND (user_code = $1 OR CAST(id AS TEXT) = $1 OR LOWER(email) = LOWER($1)))
        OR user_code = $1 
        OR CAST(id AS TEXT) = $1 
        OR LOWER(email) = LOWER($1)
     LIMIT 1;`,
    [target]
  );

  let userRow = uRes.rows.length > 0 ? uRes.rows[0] : null;

  if (!candRow && !userRow) return null;

  const candId = candRow?.id || candRow?.candidate_code || userRow?.user_code || (userRow ? `usr-cand-${userRow.id}` : target);
  const userId = userRow?.id || (candRow?.user_id && !isNaN(Number(candRow.user_id)) ? Number(candRow.user_id) : null);
  const userCode = userRow?.user_code || candRow?.candidate_code || candId;
  const candidateName = candRow?.candidate_name || userRow?.name || 'Candidate';
  const email = userRow?.email || null;

  return {
    candidateId: candId,
    userId: userId,
    userCode: userCode,
    candidateName: candidateName,
    email: email,
    approvalStatus: candRow?.approval_status,
    profileStatus: candRow?.profile_status,
    userStatus: userRow?.status,
    campaignId: candRow?.campaign_id || (candId ? `camp-${candId}` : null)
  };
}

/**
 * Check if a Candidate or Campaign is currently in a suspended state
 */
export async function isCandidateOrCampaignSuspended(pool, candidateIdOrUserId) {
  if (!candidateIdOrUserId) return false;
  const target = String(candidateIdOrUserId).trim();

  try {
    const cRes = await pool.query(
      `SELECT approval_status, profile_status FROM candidates 
       WHERE id = $1 OR user_id = $1 OR candidate_code = $1 
       LIMIT 1;`,
      [target]
    );

    if (cRes.rows.length > 0) {
      const cr = cRes.rows[0];
      if (cr.approval_status === 'suspended' || cr.profile_status === 'suspended') {
        return true;
      }
    }

    const uRes = await pool.query(
      `SELECT status FROM users 
       WHERE (role = 'candidate' AND (user_code = $1 OR CAST(id AS TEXT) = $1 OR LOWER(email) = LOWER($1)))
          OR user_code = $1 
          OR CAST(id AS TEXT) = $1 
          OR assigned_candidate_id = $1
       LIMIT 1;`,
      [target]
    );

    if (uRes.rows.length > 0) {
      const ur = uRes.rows[0];
      if (ur.status === 'suspended' || ur.status === 'suspended_by_candidate' || ur.status === 'banned') {
        return true;
      }
    }

    return false;
  } catch (err) {
    console.warn('[Suspension Service] Check error:', err.message);
    return false;
  }
}

/**
 * Execute Candidate Suspension Cascade inside a PostgreSQL Transaction
 * Suspends Candidate, Campaign Managers, Volunteers, Booth Workers, and Campaign Admins.
 */
export async function suspendCandidateCascade(pool, candidateIdOrUserId, performedBy = 'super_admin', reason = 'Suspended by SuperAdmin HQ', ipAddress = '127.0.0.1') {
  const cand = await resolveCandidateRecord(pool, candidateIdOrUserId);
  if (!cand) {
    throw new Error(`Candidate "${candidateIdOrUserId}" not found in database.`);
  }

  const client = await pool.connect();
  const affectedCounts = {
    candidates: 0,
    users: 0,
    campaignManagers: 0,
    volunteers: 0,
    scopedTeam: 0,
    campaignAdmins: 0
  };

  try {
    await client.query('BEGIN');

    const candId = cand.candidateId;
    const userId = cand.userId;
    const userCode = cand.userCode;

    // 1. Suspend Candidate user record
    const userUpdateRes = await client.query(
      `UPDATE users 
       SET status = 'suspended', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 OR user_code = $2 OR (role = 'candidate' AND (user_code = $3 OR CAST(id AS TEXT) = $3))
       RETURNING id, email, name;`,
      [userId || -1, userCode, candId]
    );
    affectedCounts.candidates += userUpdateRes.rows.length;

    // 2. Suspend candidates table
    await client.query(
      `UPDATE candidates 
       SET approval_status = 'suspended', profile_status = 'suspended', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 OR user_id = $2 OR candidate_code = $2 OR (user_id IS NOT NULL AND user_id = $3);`,
      [candId, userCode, String(userId || -1)]
    );

    // 3. Suspend candidate_profiles & candidacies
    await client.query(
      `UPDATE candidate_profiles 
       SET updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 OR user_id = $2 OR user_id = $3;`,
      [candId, userCode, String(userId || -1)]
    );

    try {
      await client.query(
        `UPDATE candidate_candidacies 
         SET status = 'suspended', updated_at = CURRENT_TIMESTAMP 
         WHERE candidate_id = $1 OR candidate_id = $2;`,
        [candId, userCode]
      );
    } catch (_) {}

    try {
      await client.query(
        `UPDATE campaigns 
         SET status = 'suspended', campaign_status = 'suspended', updated_at = CURRENT_TIMESTAMP 
         WHERE candidate_id = $1 OR candidate_id = $2;`,
        [candId, userCode]
      );
    } catch (_) {}

    // 4. Suspend Campaign Managers & Assignments (preserving previous non-active states)
    const cmaRes = await client.query(
      `UPDATE campaign_manager_assignments 
       SET status = 'suspended_by_candidate', is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2) 
         AND (status = 'active' OR is_active = true OR status IS NULL)
       RETURNING id, manager_id;`,
      [candId, userCode]
    );
    affectedCounts.campaignManagers += cmaRes.rows.length;

    await client.query(
      `UPDATE campaign_managers 
       SET status = 'suspended_by_candidate', is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2 OR id IN (SELECT manager_id FROM campaign_manager_assignments WHERE candidate_id = $1 OR candidate_id = $2))
         AND (status = 'active' OR is_active = true OR status IS NULL);`,
      [candId, userCode]
    );

    // 5. Suspend Volunteers under this Candidate
    const volRes = await client.query(
      `UPDATE volunteers 
       SET status = 'suspended_by_candidate', is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2) 
         AND (LOWER(COALESCE(status, 'active')) IN ('active', 'approved', 'verified') OR is_active = true)
       RETURNING id, user_id;`,
      [candId, userCode]
    );
    affectedCounts.volunteers += volRes.rows.length;

    // 6. Suspend Scoped Team Members / Booth Workers
    const scopedRes = await client.query(
      `UPDATE scoped_team_members 
       SET status = 'suspended_by_candidate', is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2 OR assignment_id IN (SELECT id FROM campaign_manager_assignments WHERE candidate_id = $1 OR candidate_id = $2))
         AND (LOWER(COALESCE(status, 'active')) IN ('active', 'approved', 'verified') OR is_active = true)
       RETURNING id;`,
      [candId, userCode]
    );
    affectedCounts.scopedTeam += scopedRes.rows.length;

    // 7. Suspend user accounts belonging to this candidate's campaign (Campaign Managers, Volunteers, Booth Workers, Campaign Admins)
    const teamUsersRes = await client.query(
      `UPDATE users 
       SET status = 'suspended_by_candidate', updated_at = CURRENT_TIMESTAMP 
       WHERE (assigned_candidate_id = $1 OR assigned_candidate_id = $2)
         AND role != 'super_admin'
         AND (status = 'active' OR status = 'approved')
       RETURNING id, email, role;`,
      [candId, userCode]
    );
    affectedCounts.users += teamUsersRes.rows.length;

    // 8. Log Audit Events
    await logSecurityAudit(
      client,
      'CANDIDATE_SUSPENDED',
      performedBy,
      cand.email || candId,
      JSON.stringify({
        candidateId: candId,
        candidateName: cand.candidateName,
        reason: reason,
        affectedCounts: affectedCounts,
        timestamp: new Date().toISOString()
      }),
      ipAddress
    );

    await logSecurityAudit(
      client,
      'CAMPAIGN_ACCESS_SUSPENDED',
      performedBy,
      `campaign-${candId}`,
      `Cascade suspension executed for candidate "${cand.candidateName}" (${candId}). Team members, volunteers, and operational managers suspended.`,
      ipAddress
    );

    await client.query('COMMIT');

    return {
      success: true,
      candidate: cand,
      affectedCounts: affectedCounts,
      message: `Candidate "${cand.candidateName}" and campaign team have been suspended successfully.`
    };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Suspension Cascade] Error executing suspension:', err);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Execute Candidate Reactivation Cascade inside a PostgreSQL Transaction
 * Safely restores ONLY those team members who were suspended because of the Candidate suspension.
 * Preserves previously inactive, rejected, or deleted users.
 */
export async function reactivateCandidateCascade(pool, candidateIdOrUserId, performedBy = 'super_admin', ipAddress = '127.0.0.1') {
  const cand = await resolveCandidateRecord(pool, candidateIdOrUserId);
  if (!cand) {
    throw new Error(`Candidate "${candidateIdOrUserId}" not found in database.`);
  }

  const client = await pool.connect();
  const restoredCounts = {
    candidates: 0,
    users: 0,
    campaignManagers: 0,
    volunteers: 0,
    scopedTeam: 0
  };

  try {
    await client.query('BEGIN');

    const candId = cand.candidateId;
    const userId = cand.userId;
    const userCode = cand.userCode;

    // 1. Reactivate Candidate user record
    const userRes = await client.query(
      `UPDATE users 
       SET status = 'active', updated_at = CURRENT_TIMESTAMP 
       WHERE (id = $1 OR user_code = $2 OR (role = 'candidate' AND (user_code = $3 OR CAST(id AS TEXT) = $3)))
         AND (status = 'suspended' OR status = 'suspended_by_candidate')
       RETURNING id, email, name;`,
      [userId || -1, userCode, candId]
    );
    restoredCounts.candidates += userRes.rows.length;

    // 2. Reactivate candidates table
    await client.query(
      `UPDATE candidates 
       SET approval_status = 'approved', profile_status = 'active', updated_at = CURRENT_TIMESTAMP 
       WHERE (id = $1 OR user_id = $2 OR candidate_code = $2 OR (user_id IS NOT NULL AND user_id = $3))
         AND (approval_status = 'suspended' OR profile_status = 'suspended');`,
      [candId, userCode, String(userId || -1)]
    );

    // 3. Reactivate candidate_profiles, candidacies, campaigns
    await client.query(
      `UPDATE candidate_profiles 
       SET updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 OR user_id = $2 OR user_id = $3;`,
      [candId, userCode, String(userId || -1)]
    );

    try {
      await client.query(
        `UPDATE candidate_candidacies 
         SET status = 'active', updated_at = CURRENT_TIMESTAMP 
         WHERE (candidate_id = $1 OR candidate_id = $2) AND status = 'suspended';`,
        [candId, userCode]
      );
    } catch (_) {}

    try {
      await client.query(
        `UPDATE campaigns 
         SET status = 'active', campaign_status = 'active', updated_at = CURRENT_TIMESTAMP 
         WHERE (candidate_id = $1 OR candidate_id = $2) AND (status = 'suspended' OR campaign_status = 'suspended');`,
        [candId, userCode]
      );
    } catch (_) {}

    // 4. Restore ONLY team members and campaign managers that were suspended by candidate suspension
    const cmaRes = await client.query(
      `UPDATE campaign_manager_assignments 
       SET status = 'active', is_active = true, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2) 
         AND status = 'suspended_by_candidate'
       RETURNING id;`,
      [candId, userCode]
    );
    restoredCounts.campaignManagers += cmaRes.rows.length;

    await client.query(
      `UPDATE campaign_managers 
       SET status = 'active', is_active = true, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2 OR id IN (SELECT manager_id FROM campaign_manager_assignments WHERE candidate_id = $1 OR candidate_id = $2))
         AND status = 'suspended_by_candidate';`,
      [candId, userCode]
    );

    // 5. Restore Volunteers who were suspended by candidate
    const volRes = await client.query(
      `UPDATE volunteers 
       SET status = 'active', is_active = true, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2) 
         AND status = 'suspended_by_candidate'
       RETURNING id;`,
      [candId, userCode]
    );
    restoredCounts.volunteers += volRes.rows.length;

    // 6. Restore Scoped Team Members
    const scopedRes = await client.query(
      `UPDATE scoped_team_members 
       SET status = 'active', is_active = true, updated_at = CURRENT_TIMESTAMP 
       WHERE (candidate_id = $1 OR candidate_id = $2 OR assignment_id IN (SELECT id FROM campaign_manager_assignments WHERE candidate_id = $1 OR candidate_id = $2))
         AND status = 'suspended_by_candidate'
       RETURNING id;`,
      [candId, userCode]
    );
    restoredCounts.scopedTeam += scopedRes.rows.length;

    // 7. Restore users table accounts
    const teamUsersRes = await client.query(
      `UPDATE users 
       SET status = 'active', updated_at = CURRENT_TIMESTAMP 
       WHERE (assigned_candidate_id = $1 OR assigned_candidate_id = $2)
         AND status = 'suspended_by_candidate'
       RETURNING id, email, role;`,
      [candId, userCode]
    );
    restoredCounts.users += teamUsersRes.rows.length;

    // 8. Log Audit Events
    await logSecurityAudit(
      client,
      'CANDIDATE_REACTIVATED',
      performedBy,
      cand.email || candId,
      JSON.stringify({
        candidateId: candId,
        candidateName: cand.candidateName,
        restoredCounts: restoredCounts,
        timestamp: new Date().toISOString()
      }),
      ipAddress
    );

    await logSecurityAudit(
      client,
      'CAMPAIGN_ACCESS_RESTORED',
      performedBy,
      `campaign-${candId}`,
      `Cascade reactivation executed for candidate "${cand.candidateName}" (${candId}). Prior active team members and volunteers restored.`,
      ipAddress
    );

    await client.query('COMMIT');

    return {
      success: true,
      candidate: cand,
      restoredCounts: restoredCounts,
      message: `Candidate "${cand.candidateName}" and campaign team have been reactivated successfully.`
    };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Reactivation Cascade] Error executing reactivation:', err);
    throw err;
  } finally {
    client.release();
  }
}
