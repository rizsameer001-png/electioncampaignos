/**
 * Team Member Uniqueness Verification Service
 * Enforces identity-aware global email and phone uniqueness exclusively via PostgreSQL:
 * 1. Volunteers table (all campaigns)
 * 2. Scoped Team Members table (all campaigns)
 * 3. Users table (all system roles/accounts)
 * 
 * Fail-Closed Architecture: Any DB connection error, timeout, or failure terminates validation with HTTP 503.
 * In-memory fallbacks are strictly prohibited for authorization.
 */

export const sharedMemoryVolunteers = [];

export async function ensureVolunteersTable(pool) {
  // Guarded inspection; does not execute auto-creation during ordinary uniqueness checks.
  return;
}

export async function checkTeamMemberUniqueness(pool, { email, phone, excludeId = null }) {
  const normEmail = (email || '').trim().toLowerCase();
  const cleanDigits = (phone || '').replace(/\D/g, '');
  const cleanPhone10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : '';

  if (!normEmail && !cleanPhone10) {
    return { isUnique: true };
  }

  if (!pool) {
    return {
      isUnique: false,
      isError: true,
      statusCode: 503,
      error: 'Database connection pool not available. Uniqueness verification failed closed.'
    };
  }

  const excludeIdsSet = new Set();
  const addExcludeVal = (val) => {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      excludeIdsSet.add(String(val).trim());
    }
  };

  if (Array.isArray(excludeId)) {
    excludeId.forEach(addExcludeVal);
  } else if (typeof excludeId === 'object' && excludeId !== null) {
    Object.values(excludeId).forEach(addExcludeVal);
  } else if (excludeId) {
    addExcludeVal(excludeId);
  }

  try {
    if (excludeIdsSet.size > 0) {
      const idList = Array.from(excludeIdsSet);
      const altIdList = [];
      idList.forEach(i => {
        if (i.startsWith('vol-')) {
          altIdList.push(i.replace('vol-', ''));
        } else {
          altIdList.push('vol-' + i);
        }
      });

      const allQueryIds = Array.from(new Set([...idList, ...altIdList]));

      // Resolve linked IDs from volunteers table
      const vRel = await pool.query(
        `SELECT id, user_id FROM volunteers WHERE id = ANY($1::text[]) OR user_id = ANY($1::text[])`,
        [allQueryIds]
      );
      vRel.rows.forEach(r => {
        addExcludeVal(r.id);
        addExcludeVal(r.user_id);
        if (r.id && r.id.startsWith('vol-')) addExcludeVal(r.id.replace('vol-', ''));
      });

      // Resolve linked IDs from scoped_team_members table
      const stmRel = await pool.query(
        `SELECT id, member_id FROM scoped_team_members WHERE id = ANY($1::text[]) OR member_id = ANY($1::text[])`,
        [allQueryIds]
      );
      stmRel.rows.forEach(r => {
        addExcludeVal(r.id);
        addExcludeVal(r.member_id);
        if (r.id && !r.id.startsWith('vol-')) addExcludeVal('vol-' + r.id);
      });

      // Resolve linked IDs from users table
      const uRel = await pool.query(
        `SELECT id, user_code FROM users WHERE CAST(id AS TEXT) = ANY($1::text[]) OR user_code = ANY($1::text[])`,
        [allQueryIds]
      );
      uRel.rows.forEach(r => {
        addExcludeVal(r.id);
        addExcludeVal(r.user_code);
      });
    }

    const excludeArray = excludeIdsSet.size > 0 ? Array.from(excludeIdsSet) : null;
    const hasExclude = excludeArray && excludeArray.length > 0;

    // Construct dynamic WHERE clauses based on provided fields
    const clauses = [];
    const queryParams = [];

    if (normEmail) {
      queryParams.push(normEmail);
      clauses.push(`(email IS NOT NULL AND LOWER(TRIM(email)) = $${queryParams.length})`);
    }

    if (cleanPhone10) {
      queryParams.push(phone ? phone.trim() : cleanPhone10);
      const phoneIdx = queryParams.length;
      queryParams.push(cleanPhone10);
      const p10Idx = queryParams.length;
      clauses.push(`(phone IS NOT NULL AND (TRIM(phone) = $${phoneIdx} OR REGEXP_REPLACE(phone, '[^0-9]', '', 'g') LIKE '%' || $${p10Idx}))`);
    }

    if (clauses.length === 0) {
      return { isUnique: true };
    }

    const matchClause = clauses.join(' OR ');

    let excludeClauseVol = '';
    let excludeClauseStm = '';
    let excludeClauseUser = '';

    if (hasExclude) {
      queryParams.push(excludeArray);
      const exIdx = queryParams.length;
      excludeClauseVol = `AND (id != ALL($${exIdx}::text[]) AND COALESCE(user_id, '') != ALL($${exIdx}::text[]))`;
      excludeClauseStm = `AND (id != ALL($${exIdx}::text[]) AND COALESCE(member_id, '') != ALL($${exIdx}::text[]))`;
      excludeClauseUser = `AND (CAST(id AS TEXT) != ALL($${exIdx}::text[]) AND COALESCE(user_code, '') != ALL($${exIdx}::text[]))`;
    }

    // Check Volunteers table
    const volCheckQuery = `
      SELECT id, name, email, phone, candidate_id, candidate_name, designation, role, user_id
      FROM volunteers
      WHERE (is_deleted IS NULL OR is_deleted = false)
        AND (${matchClause})
        ${excludeClauseVol}
      LIMIT 10;
    `;
    const volRes = await pool.query(volCheckQuery, queryParams);

    if (volRes.rows && volRes.rows.length > 0) {
      for (const conflict of volRes.rows) {
        if (excludeIdsSet.has(String(conflict.id)) || excludeIdsSet.has(String(conflict.user_id))) {
          continue;
        }
        const conflictEmail = (conflict.email || '').trim().toLowerCase();
        const rawConflictPhone = (conflict.phone || '').replace(/\D/g, '');
        const conflictPhone10 = rawConflictPhone.length >= 10 ? rawConflictPhone.slice(-10) : '';
        const campaignName = conflict.candidate_name || conflict.candidate_id || 'Another Campaign';

        if (normEmail && conflictEmail === normEmail) {
          return {
            isUnique: false,
            field: 'email',
            error: `Email "${normEmail}" is already registered with team member "${conflict.name}" (${conflict.designation || conflict.role || 'Team Member'}) under campaign "${campaignName}". Email addresses must be unique across all campaigns.`,
            conflict: {
              field: 'email',
              existingId: conflict.id,
              existingName: conflict.name,
              existingDesignation: conflict.designation || conflict.role,
              existingCandidateId: conflict.candidate_id,
              existingCandidateName: campaignName
            }
          };
        }

        if (cleanPhone10 && conflictPhone10 === cleanPhone10) {
          return {
            isUnique: false,
            field: 'phone',
            error: `Mobile number "${phone}" is already registered with team member "${conflict.name}" (${conflict.designation || conflict.role || 'Team Member'}) under campaign "${campaignName}". Phone numbers must be unique across all campaigns.`,
            conflict: {
              field: 'phone',
              existingId: conflict.id,
              existingName: conflict.name,
              existingDesignation: conflict.designation || conflict.role,
              existingCandidateId: conflict.candidate_id,
              existingCandidateName: campaignName
            }
          };
        }
      }
    }

    // Check Scoped Team Members table
    const stmCheckQuery = `
      SELECT id, member_id, name, email, phone, candidate_id, candidate_name, designation, role
      FROM scoped_team_members
      WHERE (is_deleted IS NULL OR is_deleted = false)
        AND (${matchClause})
        ${excludeClauseStm}
      LIMIT 10;
    `;
    const stmRes = await pool.query(stmCheckQuery, queryParams);

    if (stmRes.rows && stmRes.rows.length > 0) {
      for (const conflict of stmRes.rows) {
        if (excludeIdsSet.has(String(conflict.id)) || excludeIdsSet.has(String(conflict.member_id))) {
          continue;
        }
        const conflictEmail = (conflict.email || '').trim().toLowerCase();
        const rawConflictPhone = (conflict.phone || '').replace(/\D/g, '');
        const conflictPhone10 = rawConflictPhone.length >= 10 ? rawConflictPhone.slice(-10) : '';
        const campaignName = conflict.candidate_name || conflict.candidate_id || 'Another Campaign';

        if (normEmail && conflictEmail === normEmail) {
          return {
            isUnique: false,
            field: 'email',
            error: `Email "${normEmail}" is already registered with team member "${conflict.name}" (${conflict.designation || conflict.role || 'Team Member'}) under campaign "${campaignName}". Email addresses must be unique across all campaigns.`,
            conflict: {
              field: 'email',
              existingId: conflict.id,
              existingName: conflict.name,
              existingDesignation: conflict.designation || conflict.role,
              existingCandidateId: conflict.candidate_id,
              existingCandidateName: campaignName
            }
          };
        }

        if (cleanPhone10 && conflictPhone10 === cleanPhone10) {
          return {
            isUnique: false,
            field: 'phone',
            error: `Mobile number "${phone}" is already registered with team member "${conflict.name}" (${conflict.designation || conflict.role || 'Team Member'}) under campaign "${campaignName}". Phone numbers must be unique across all campaigns.`,
            conflict: {
              field: 'phone',
              existingId: conflict.id,
              existingName: conflict.name,
              existingDesignation: conflict.designation || conflict.role,
              existingCandidateId: conflict.candidate_id,
              existingCandidateName: campaignName
            }
          };
        }
      }
    }

    // Check Users table
    const userCheckQuery = `
      SELECT id, user_code, email, phone, name, role
      FROM users
      WHERE (${matchClause})
        ${excludeClauseUser}
      LIMIT 10;
    `;
    const userRes = await pool.query(userCheckQuery, queryParams);

    if (userRes.rows && userRes.rows.length > 0) {
      for (const conflictUser of userRes.rows) {
        if (excludeIdsSet.has(String(conflictUser.id)) || excludeIdsSet.has(String(conflictUser.user_code))) {
          continue;
        }
        const uEmail = (conflictUser.email || '').trim().toLowerCase();
        const rawUPhone = (conflictUser.phone || '').replace(/\D/g, '');
        const uPhone10 = rawUPhone.length >= 10 ? rawUPhone.slice(-10) : '';

        const roleName = (conflictUser.role || 'USER').toUpperCase();
        if (normEmail && uEmail === normEmail) {
          return {
            isUnique: false,
            field: 'email',
            error: `Email "${normEmail}" is already registered with an existing ${roleName} account (${conflictUser.name || 'User'}). Email addresses must be unique across all campaigns and system accounts.`,
            conflict: {
              field: 'email',
              existingId: conflictUser.user_code || conflictUser.id,
              existingName: conflictUser.name,
              existingRole: conflictUser.role || 'USER'
            }
          };
        }

        if (cleanPhone10 && uPhone10 === cleanPhone10) {
          return {
            isUnique: false,
            field: 'phone',
            error: `Mobile number "${phone}" is already registered with an existing ${roleName} account (${conflictUser.name || 'User'}). Phone numbers must be unique across all campaigns and system accounts.`,
            conflict: {
              field: 'phone',
              existingId: conflictUser.user_code || conflictUser.id,
              existingName: conflictUser.name,
              existingRole: conflictUser.role || 'USER'
            }
          };
        }
      }
    }

    return { isUnique: true };
  } catch (errDb) {
    console.error('[FAIL-CLOSED UNIQUENESS ERROR]', errDb.message);
    return {
      isUnique: false,
      isError: true,
      statusCode: 503,
      error: 'Database service temporarily unavailable. Uniqueness verification failed closed.'
    };
  }
}
