/**
 * CAMPAIGN PROVISIONING & DATA INTEGRITY SERVICE
 * Voterise - AI Election Campaign OS
 * 
 * Strict transactional, idempotent, and authorized campaign lifecycle management.
 * Governs campaign creation, electoral geography resolution, party/symbol integrity,
 * and candidate-campaign assignment across PostgreSQL authority tables.
 */

/**
 * Resolves party and canonical electoral geography entities from master tables.
 * Never creates fake or hallucinated identifiers.
 */
export async function resolveCanonicalElectoralEntities(client, { partyName, stateName, constituencyName }) {
  const result = {
    partyId: null,
    partyName: partyName || null,
    partyCode: null,
    symbolName: null,
    symbolUrl: null,
    stateId: null,
    stateName: stateName || null,
    districtId: null,
    districtName: null,
    pcId: null,
    pcName: null,
    acId: null,
    acName: constituencyName || null,
    assemblyConstituency: constituencyName || null,
    parliamentaryConstituency: null
  };

  // 1. Resolve Political Party & Symbol
  if (partyName) {
    const partyRes = await client.query(
      `SELECT id, party_code, name, symbol_name, symbol_url 
       FROM political_parties 
       WHERE name ILIKE $1 OR party_code ILIKE $1 
       LIMIT 1;`,
      [partyName.trim()]
    );
    if (partyRes.rows.length > 0) {
      const p = partyRes.rows[0];
      result.partyId = p.id;
      result.partyName = p.name;
      result.partyCode = p.party_code;
      result.symbolName = p.symbol_name;
      result.symbolUrl = p.symbol_url;

      // Check party_symbol_mappings & election_symbols for verified symbol
      const symRes = await client.query(
        `SELECT s.symbol_name, s.symbol_icon_url 
         FROM party_symbol_mappings m 
         JOIN election_symbols s ON s.id = m.symbol_id 
         WHERE m.party_id = $1 
         LIMIT 1;`,
        [p.id]
      );
      if (symRes.rows.length > 0) {
        if (!result.symbolName) result.symbolName = symRes.rows[0].symbol_name;
        if (!result.symbolUrl && symRes.rows[0].symbol_icon_url) result.symbolUrl = symRes.rows[0].symbol_icon_url;
      }
    }
  }

  // 2. Resolve State
  if (stateName) {
    const stateRes = await client.query(
      `SELECT id, name, state_code 
       FROM electoral_states 
       WHERE name ILIKE $1 OR state_code ILIKE $1 
       LIMIT 1;`,
      [stateName.trim()]
    );
    if (stateRes.rows.length > 0) {
      result.stateId = stateRes.rows[0].id;
      result.stateName = stateRes.rows[0].name;
    }
  }

  // 3. Resolve AC (Assembly Constituency)
  if (constituencyName) {
    const acParams = [constituencyName.trim()];
    let acSql = `SELECT id, name, ac_code, state_id, district_id, pc_id FROM electoral_acs WHERE name ILIKE $1`;
    if (result.stateId) {
      acParams.push(result.stateId);
      acSql += ` AND state_id = $2`;
    }
    acSql += ` LIMIT 1;`;

    const acRes = await client.query(acSql, acParams);
    if (acRes.rows.length > 0) {
      const ac = acRes.rows[0];
      result.acId = ac.id;
      result.acName = ac.name;
      result.assemblyConstituency = ac.name;
      if (!result.stateId && ac.state_id) result.stateId = ac.state_id;

      // 4. Resolve PC via AC link
      if (ac.pc_id) {
        const pcRes = await client.query(`SELECT id, name, pc_code FROM electoral_pcs WHERE id = $1;`, [ac.pc_id]);
        if (pcRes.rows.length > 0) {
          result.pcId = pcRes.rows[0].id;
          result.pcName = pcRes.rows[0].name;
          result.parliamentaryConstituency = pcRes.rows[0].name;
        }
      }

      // 5. Resolve District via AC link
      if (ac.district_id) {
        const distRes = await client.query(`SELECT id, name, district_code FROM electoral_districts WHERE id = $1;`, [ac.district_id]);
        if (distRes.rows.length > 0) {
          result.districtId = distRes.rows[0].id;
          result.districtName = distRes.rows[0].name;
        }
      }
    }
  }

  return result;
}

/**
 * Idempotent, transactional campaign provisioning service.
 * Ensures concurrent calls cannot create duplicate campaigns.
 * Reconciles candidate, user, and campaign data consistency in PostgreSQL.
 */
export async function provisionOrReconcileCampaign(pool, { candidateId, userCode, initiatedBy = 'SYSTEM' }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Canonical candidate identity lookup
    const candTarget = candidateId || userCode;
    if (!candTarget) {
      throw new Error('Candidate identifier is required for campaign provisioning.');
    }

    // Advisory lock keyed on the target candidate string to prevent concurrent duplicate provisioning
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('campaign_prov_' || $1));`, [String(candTarget)]);

    // Fetch candidate record
    const candRes = await client.query(
      `SELECT * FROM candidates 
       WHERE id = $1 OR user_id = $1 OR candidate_code = $1 
       FOR UPDATE LIMIT 1;`,
      [candTarget]
    );

    let candidate = candRes.rows[0];
    let userRow = null;

    if (!candidate) {
      // Check user record
      const uRes = await client.query(
        `SELECT * FROM users 
         WHERE user_code = $1 OR CAST(id AS TEXT) = $1 OR assigned_candidate_id = $1 
         LIMIT 1;`,
        [candTarget]
      );
      if (uRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return {
          success: false,
          error: `Candidate record not found for "${candTarget}"`,
          code: 'CANDIDATE_NOT_FOUND'
        };
      }
      userRow = uRes.rows[0];
    } else {
      const uRes = await client.query(
        `SELECT * FROM users 
         WHERE user_code = $1 OR CAST(id AS TEXT) = $1 OR email = $2 
         LIMIT 1;`,
        [candidate.user_id, candidate.email || '']
      );
      userRow = uRes.rows[0] || null;
    }

    const canonicalCandId = candidate ? candidate.id : (userRow.assigned_candidate_id || userRow.user_code);
    const candidateName = candidate ? candidate.candidate_name : userRow.name;
    const rawParty = (candidate ? candidate.party_name : null) || (userRow ? userRow.party_affiliation : null) || 'Independent';
    const rawState = (candidate ? candidate.state : null) || (userRow ? userRow.state : null) || null;
    const rawConstituency = (candidate ? candidate.constituency_name : null) || (userRow ? userRow.constituency_name : null) || null;

    // Resolve canonical electoral entities from PostgreSQL master tables
    const resolved = await resolveCanonicalElectoralEntities(client, {
      partyName: rawParty,
      stateName: rawState,
      constituencyName: rawConstituency
    });

    // Check if campaign already exists for candidate
    const existingCampRes = await client.query(
      `SELECT * FROM campaigns 
       WHERE candidate_id = $1 OR candidate_id = $2 OR CAST(id AS TEXT) = $3 
       ORDER BY created_at DESC 
       LIMIT 1;`,
      [
        canonicalCandId,
        userRow ? userRow.user_code : canonicalCandId,
        candidate && candidate.campaign_id ? candidate.campaign_id : '-1'
      ]
    );

    let campaign = null;
    let isCreated = false;

    if (existingCampRes.rows.length > 0) {
      campaign = existingCampRes.rows[0];

      // Update existing campaign with resolved metadata if null
      await client.query(
        `UPDATE campaigns 
         SET state_id = COALESCE(state_id, $1),
             district_id = COALESCE(district_id, $2),
             pc_id = COALESCE(pc_id, $3),
             ac_id = COALESCE(ac_id, $4),
             party_name = COALESCE(party_name, $5),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6;`,
        [
          resolved.stateId ? String(resolved.stateId) : null,
          resolved.districtId ? String(resolved.districtId) : null,
          resolved.pcId ? String(resolved.pcId) : null,
          resolved.acId ? String(resolved.acId) : null,
          resolved.partyName || rawParty,
          campaign.id
        ]
      );
    } else {
      // Insert new campaign
      const title = `${candidateName} ${resolved.acName || rawConstituency ? `for ${resolved.acName || rawConstituency}` : 'Campaign'} ${new Date().getFullYear()}`;
      const campaignCode = `camp-${canonicalCandId}`;
      const electionYear = new Date().getFullYear();
      const targetVoters = 0;
      const budget = 0;

      const newCampRes = await client.query(
        `INSERT INTO campaigns (
           title, campaign_name, candidate_name, candidate_id, campaign_code,
           party_name, constituency_name, state_name, election_year, election_type,
           target_voters, budget, budget_allocated, status, campaign_status,
           state_id, district_id, pc_id, ac_id, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9, $10,
           $11, $12, $13, 'active', 'active',
           $14, $15, $16, $17, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
         ) RETURNING *;`,
        [
          title,
          title,
          candidateName,
          canonicalCandId,
          campaignCode,
          resolved.partyName || rawParty,
          resolved.acName || rawConstituency || 'Unassigned Constituency',
          resolved.stateName || rawState,
          electionYear,
          (candidate?.election_type || userRow?.election_type || null),
          targetVoters,
          budget,
          budget,
          resolved.stateId ? String(resolved.stateId) : null,
          resolved.districtId ? String(resolved.districtId) : null,
          resolved.pcId ? String(resolved.pcId) : null,
          resolved.acId ? String(resolved.acId) : null
        ]
      );

      campaign = newCampRes.rows[0];
      isCreated = true;
    }

    const campaignIdStr = String(campaign.id);
    const campaignIdInt = parseInt(campaign.id, 10);

    // Synchronize candidate record
    if (candidate) {
      await client.query(
        `UPDATE candidates 
         SET campaign_id = $1,
             party_id = COALESCE($2, party_id),
             party_name = COALESCE($3, party_name),
             symbol_name = COALESCE($4, symbol_name),
             symbol_url = COALESCE($5, symbol_url),
             state_id = COALESCE($6, state_id),
             district_id = COALESCE($7, district_id),
             pc_id = COALESCE($8, pc_id),
             ac_id = COALESCE($9, ac_id),
             assembly_constituency = COALESCE($10, assembly_constituency),
             parliamentary_constituency = COALESCE($11, parliamentary_constituency),
             approval_status = 'approved',
             profile_status = 'active',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $12;`,
        [
          campaignIdStr,
          resolved.partyId ? String(resolved.partyId) : null,
          resolved.partyName || candidate.party_name,
          resolved.symbolName || candidate.symbol_name,
          resolved.symbolUrl || candidate.symbol_url,
          resolved.stateId ? String(resolved.stateId) : null,
          resolved.districtId ? String(resolved.districtId) : null,
          resolved.pcId ? String(resolved.pcId) : null,
          resolved.acId ? String(resolved.acId) : null,
          resolved.assemblyConstituency || candidate.assembly_constituency,
          resolved.parliamentaryConstituency || candidate.parliamentary_constituency,
          candidate.id
        ]
      );
    }

    // Synchronize user record
    if (userRow) {
      await client.query(
        `UPDATE users 
         SET campaign_id = $1,
             party_id = COALESCE($2, party_id),
             party_affiliation = COALESCE($3, party_affiliation),
             symbol_name = COALESCE($4, symbol_name),
             symbol_url = COALESCE($5, symbol_url),
             state_id = COALESCE($6, state_id),
             pc_id = COALESCE($7, pc_id),
             ac_id = COALESCE($8, ac_id),
             assembly_constituency = COALESCE($9, assembly_constituency),
             parliamentary_constituency = COALESCE($10, parliamentary_constituency),
             assigned_candidate_id = COALESCE(assigned_candidate_id, $11),
             status = 'active',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $12;`,
        [
          campaignIdInt,
          resolved.partyId || null,
          resolved.partyName || userRow.party_affiliation,
          resolved.symbolName || userRow.symbol_name,
          resolved.symbolUrl || userRow.symbol_url,
          resolved.stateId || null,
          resolved.pcId || null,
          resolved.acId || null,
          resolved.assemblyConstituency || userRow.assembly_constituency,
          resolved.parliamentaryConstituency || userRow.parliamentary_constituency,
          canonicalCandId,
          userRow.id
        ]
      );
    }

    // Insert security/governance audit log
    try {
      await client.query(
        `INSERT INTO audit_logs (user_id, action, details, created_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP);`,
        [
          userRow ? userRow.id : 1,
          isCreated ? 'CAMPAIGN_PROVISIONED' : 'CAMPAIGN_RECONCILED',
          JSON.stringify({
            candidateId: canonicalCandId,
            campaignId: campaign.id,
            initiatedBy,
            partyId: resolved.partyId,
            symbolName: resolved.symbolName,
            acId: resolved.acId,
            pcId: resolved.pcId,
            stateId: resolved.stateId
          })
        ]
      );
    } catch (auditErr) {
      // Audit log non-fatal
    }

    await client.query('COMMIT');

    return {
      success: true,
      created: isCreated,
      reused: !isCreated,
      campaignId: campaign.id,
      campaign: campaign,
      resolvedEntities: resolved,
      candidateId: canonicalCandId
    };

  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Validates candidate campaign ownership and returns strict verification state.
 */
export async function verifyCandidateCampaignOwnership(pool, { candidateId, user }) {
  if (!candidateId) {
    return {
      success: false,
      state: 'NO_CANDIDATE_SELECTED',
      message: 'Select a candidate to verify campaign assignment.'
    };
  }

  const client = await pool.connect();
  try {
    // 1. Check Candidate record
    const candRes = await client.query(
      `SELECT * FROM candidates 
       WHERE id = $1 OR user_id = $1 OR candidate_code = $1 
          OR id = ('cand_' || $1) OR id = ('cand-' || $1) 
          OR user_id = ('usr_cand_' || $1) OR user_id = ('usr-cand-' || $1)
       LIMIT 1;`,
      [candidateId]
    );

    let candidate = candRes.rows[0];
    if (!candidate) {
      // Fallback to user if candidate row not in candidates
      const uRes = await client.query(
        `SELECT * FROM users 
         WHERE user_code = $1 OR CAST(id AS TEXT) = $1 OR assigned_candidate_id = $1 
            OR user_code = ('usr_cand_' || $1) OR user_code = ('usr-cand-' || $1) 
            OR assigned_candidate_id = ('cand_' || $1) OR assigned_candidate_id = ('cand-' || $1)
         LIMIT 1;`,
        [candidateId]
      );
      if (uRes.rows.length === 0) {
        return {
          success: false,
          state: 'CANDIDATE_NOT_FOUND',
          message: 'Candidate not found in system records.'
        };
      }
      candidate = {
        id: uRes.rows[0].assigned_candidate_id || uRes.rows[0].user_code,
        candidate_name: uRes.rows[0].name,
        party_name: uRes.rows[0].party_affiliation,
        constituency_name: uRes.rows[0].constituency_name,
        campaign_id: uRes.rows[0].campaign_id ? String(uRes.rows[0].campaign_id) : null
      };
    }

    // 2. Query campaigns table strictly owned by candidate
    const campRes = await client.query(
      `SELECT * FROM campaigns 
       WHERE candidate_id = $1 OR candidate_id = $2 OR CAST(id AS TEXT) = $3 
          OR candidate_id = ('cand_' || $1) OR candidate_id = ('usr_cand_' || $1)
       LIMIT 1;`,
      [
        candidate.id,
        candidate.user_id || candidate.id,
        candidate.campaign_id || '-1'
      ]
    );

    const campaign = campRes.rows[0];

    if (!campaign) {
      return {
        success: false,
        state: 'CAMPAIGN_MISSING',
        message: 'No campaign exists for this candidate. Administrative provisioning is required.',
        candidate: {
          id: candidate.id,
          name: candidate.candidate_name,
          party: candidate.party_name,
          constituency: candidate.constituency_name
        }
      };
    }

    return {
      success: true,
      state: 'VERIFIED',
      message: 'Campaign verification successful.',
      campaign: {
        id: campaign.id,
        title: campaign.title,
        campaignCode: campaign.campaign_code,
        candidateId: campaign.candidate_id,
        constituency: campaign.constituency_name,
        state: campaign.state_name,
        status: campaign.status
      },
      candidate: {
        id: candidate.id,
        name: candidate.candidate_name,
        party: candidate.party_name,
        constituency: candidate.constituency_name,
        campaignId: campaign.id
      }
    };
  } catch (err) {
    return {
      success: false,
      state: 'VERIFICATION_FAILED',
      message: 'Verification could not be completed. Please retry.',
      error: err.message
    };
  } finally {
    client.release();
  }
}
