/**
 * Authoritative Canonical Candidate Identity & Hierarchy Resolver
 * Resolves candidate records, aliases, campaigns, and team member relationships
 * through verified PostgreSQL database relationships.
 */

/**
 * Resolve canonical candidate record and all verified database identifiers.
 * 
 * @param {import('pg').Pool | Object} db - PostgreSQL Pool or safeQuery interface
 * @param {string | number} rawIdentifier - Candidate ID, user_id, candidate_code, or email
 * @returns {Promise<Object | null>} Canonical candidate details or null
 */
export async function resolveCanonicalCandidate(db, rawIdentifier) {
  if (!rawIdentifier && rawIdentifier !== 0) return null;
  const target = String(rawIdentifier).trim();
  if (!target) return null;

  const queryFn = typeof db.query === 'function' ? db.query.bind(db) : db;

  // 1. Query candidates table (prefer active + approved rows when multiple records exist)
  const cRes = await queryFn(
    `SELECT id, user_id, candidate_code, candidate_name, constituency_name, campaign_id, approval_status, profile_status 
     FROM candidates 
     WHERE id = $1 OR user_id = $1 OR candidate_code = $1
     ORDER BY
       CASE WHEN LOWER(COALESCE(profile_status, '')) = 'active' AND LOWER(COALESCE(approval_status, '')) = 'approved' THEN 0 ELSE 1 END,
       CASE WHEN id = $1 THEN 0 ELSE 1 END,
       id ASC;`,
    [target]
  );

  let candRow = null;
  const extraAliasIds = [];
  if (cRes.rows && cRes.rows.length === 1) {
    candRow = cRes.rows[0];
  } else if (cRes.rows && cRes.rows.length > 1) {
    // Check for ambiguity across distinct candidate names
    const distinctNames = Array.from(new Set(cRes.rows.map(r => (r.candidate_name || '').trim().toLowerCase()).filter(Boolean)));
    if (distinctNames.length > 1) {
      const err = new Error(`Ambiguous candidate mapping: multiple distinct candidates match identifier "${target}"`);
      err.code = 'AMBIGUOUS_CANDIDATE_MAPPING';
      throw err;
    }
    candRow = cRes.rows.find(r =>
      String(r.profile_status || '').toLowerCase() === 'active' &&
      String(r.approval_status || '').toLowerCase() === 'approved'
    ) || cRes.rows.find(r => r.id === target) || cRes.rows[0];
    for (const r of cRes.rows) {
      if (r.id) extraAliasIds.push(r.id);
      if (r.user_id) extraAliasIds.push(r.user_id);
      if (r.candidate_code) extraAliasIds.push(r.candidate_code);
    }
  }

  // 2. If not found in candidates, query users table
  if (!candRow) {
    const uRes = await queryFn(
      `SELECT id, name, email, user_code, assigned_candidate_id, assigned_candidate_name, constituency_name, role 
       FROM users 
       WHERE (role = 'candidate' AND (user_code = $1 OR CAST(id AS TEXT) = $1 OR LOWER(email) = LOWER($1)))
          OR user_code = $1 
          OR CAST(id AS TEXT) = $1 
          OR LOWER(email) = LOWER($1);`,
      [target]
    );

    if (uRes.rows && uRes.rows.length > 0) {
      const u = uRes.rows[0];
      const linkTargets = Array.from(new Set([
        u.assigned_candidate_id,
        u.user_code,
        u.id !== null && u.id !== undefined ? String(u.id) : null
      ].filter(Boolean).map(String)));

      for (const lt of linkTargets) {
        const cLinkRes = await queryFn(
          `SELECT id, user_id, candidate_code, candidate_name, constituency_name, campaign_id, approval_status, profile_status 
           FROM candidates 
           WHERE id = $1 OR user_id = $1 OR candidate_code = $1 
           LIMIT 1;`,
          [lt]
        );
        if (cLinkRes.rows && cLinkRes.rows.length > 0) {
          candRow = cLinkRes.rows[0];
          break;
        }
      }

      if (!candRow) {
        // Construct canonical record from user profile
        const idList = Array.from(new Set([u.user_code, String(u.id), u.assigned_candidate_id].filter(Boolean)));
        return {
          candidateId: u.user_code || `usr-cand-${u.id}`,
          userId: String(u.id),
          candidateCode: u.user_code || String(u.id),
          candidateName: u.name,
          constituencyName: u.constituency_name,
          campaignId: u.assigned_candidate_id ? `camp-${u.assigned_candidate_id}` : `camp-usr-${u.id}`,
          approvalStatus: 'approved',
          allIdentifiers: idList
        };
      }
    }
  }

  if (!candRow) return null;

  const extraUserIds = [];
  if (candRow.user_id) {
    try {
      const uBack = await queryFn(
        `SELECT user_code FROM users WHERE CAST(id AS TEXT) = $1 OR user_code = $1 LIMIT 1;`,
        [String(candRow.user_id)]
      );
      if (uBack?.rows?.[0]?.user_code) extraUserIds.push(String(uBack.rows[0].user_code));
    } catch (_) {}
  }

  // Collect verified database identifiers
  const identifiers = Array.from(
    new Set([candRow.id, candRow.user_id, candRow.candidate_code, ...extraAliasIds, ...extraUserIds].filter(Boolean).map(String))
  );

  return {
    candidateId: candRow.id,
    userId: candRow.user_id,
    candidateCode: candRow.candidate_code,
    candidateName: candRow.candidate_name,
    constituencyName: candRow.constituency_name,
    campaignId: candRow.campaign_id || (candRow.id ? `camp-${candRow.id}` : null),
    approvalStatus: candRow.approval_status,
    allIdentifiers: identifiers
  };
}

/**
 * Verify whether an assignee belongs to the candidate's authorized hierarchy.
 * Enforces active and undeleted member status.
 * 
 * @param {import('pg').Pool | Object} db - PostgreSQL pool or safeQuery
 * @param {Object} canonicalCandidate - Result from resolveCanonicalCandidate
 * @param {string} rawAssigneeId - Team member ID or member_id
 * @param {string} rawAssigneeName - Team member name
 * @returns {Promise<{ authorized: boolean, assignee?: Object, code?: string, error?: string }>}
 */
export async function verifyAssigneeOwnership(db, canonicalCandidate, rawAssigneeId, rawAssigneeName) {
  if (!canonicalCandidate || !canonicalCandidate.allIdentifiers || canonicalCandidate.allIdentifiers.length === 0) {
    return {
      authorized: false,
      code: 'FORBIDDEN_CANDIDATE_ACCESS',
      error: 'Forbidden: Invalid or unresolvable candidate context.'
    };
  }

  if (!rawAssigneeId && !rawAssigneeName) {
    return {
      authorized: false,
      code: 'ASSIGNEE_REQUIRED',
      error: 'Task assignee is required for scoped task creation.'
    };
  }

  const queryFn = typeof db.query === 'function' ? db.query.bind(db) : db;

  const res = await queryFn(
    `SELECT id, member_id, name, designation, role, ward, assigned_scope, candidate_id, is_active, is_deleted 
     FROM scoped_team_members 
     WHERE candidate_id = ANY($1) 
     AND (
       ($2::text IS NOT NULL AND (id = $2 OR member_id = $2))
       OR ($3::text IS NOT NULL AND LOWER(TRIM(name)) = LOWER(TRIM($3)))
     )
     LIMIT 1;`,
    [
      canonicalCandidate.allIdentifiers,
      rawAssigneeId ? String(rawAssigneeId).trim() : null,
      rawAssigneeName ? String(rawAssigneeName).trim() : null
    ]
  );

  if (!res.rows || res.rows.length === 0) {
    return {
      authorized: false,
      code: 'FORBIDDEN_ASSIGNEE_ACCESS',
      error: `Forbidden: Assignee (${rawAssigneeName || rawAssigneeId}) is not a member of authorized candidate hierarchy (${canonicalCandidate.candidateId}).`
    };
  }

  const assignee = res.rows[0];

  if (assignee.is_deleted === true) {
    return {
      authorized: false,
      code: 'FORBIDDEN_ASSIGNEE_ACCESS',
      error: `Forbidden: Assignee (${assignee.name}) has been deleted.`
    };
  }

  if (assignee.is_active === false) {
    return {
      authorized: false,
      code: 'FORBIDDEN_ASSIGNEE_ACCESS',
      error: `Forbidden: Assignee (${assignee.name}) is inactive.`
    };
  }

  return {
    authorized: true,
    assignee
  };
}
