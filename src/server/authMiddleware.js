import { verifyToken } from './jwtUtils.js';

/**
 * Enterprise Multi-Tenant Authentication & Scoping Authorization Middleware
 * AI Election Campaign OS
 * 
 * Strict PostgreSQL-driven and cryptographically verified authentication.
 * Enforces strict multi-tenant access control based on:
 * - Role (SuperAdmin, Admin, Candidate, Campaign Manager, Volunteer, Public)
 * - Candidate Identity & PostgreSQL Table Ownership
 * - Campaign Assignment
 * - Universal Electoral Data Hub Constituency Scope (PC / AC)
 * - Operational Scope (Ward / Booth)
 * - Permissions
 */

/**
 * Decode and cryptographically verify JWT token
 * Rejects unsigned, synthetic, expired, or invalid tokens with null.
 */
function decodeToken(token) {
  if (!token || typeof token !== 'string') return null;
  
  try {
    let cleanToken = token.trim();
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.slice(7).trim();
    }

    if (!cleanToken || cleanToken === 'null' || cleanToken === 'undefined') {
      return null;
    }

    // Only cryptographically verified tokens are accepted
    return verifyToken(cleanToken);
  } catch (err) {
    console.warn('[Auth Middleware] Token verification failure:', err.message);
    return null;
  }
}

/**
 * Creates the Authenticate User middleware with PostgreSQL verification
 */
export function createAuthMiddleware(pool) {
  return async function authenticateUser(req, res, next) {
    req.user = null;
    req.authError = null;

    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        req.authError = 'AUTH_REQUIRED';
        return next();
      }

      const payload = decodeToken(authHeader);
      if (!payload) {
        req.authError = 'AUTH_INVALID';
        return next();
      }

      const userId = payload.userId || payload.id || payload.dbId;
      const email = (payload.email || '').toLowerCase().trim();
      let role = (payload.role || 'public').toLowerCase().trim();

      // Normalization of roles
      if (role === 'superadmin' || role === 'super_admin') {
        role = 'super_admin';
      } else if (role === 'admin') {
        role = 'admin';
      }

      let userStatus = payload.status || 'active';
      let candidateId = payload.candidateId || null;
      let candidateName = payload.candidateName || payload.name || '';
      let constituencyName = payload.constituencyName || payload.constituency || null;
      let constituencyId = payload.constituencyId || null;
      let campaignId = payload.campaignId || (candidateId ? `camp-${candidateId}` : null);
      let electionType = payload.electionType || null;
      let stateId = payload.stateId || null;
      let districtId = payload.districtId || null;
      let pcId = payload.pcId || null;
      let acId = payload.acId || null;
      let wardId = payload.wardId || null;
      let permissions = payload.permissions || [];
      let operationalScope = payload.operationalScope || (role === 'candidate' ? 'constituency' : 'booth');

      // Authoritative PostgreSQL lookup
      if (pool && (userId || email)) {
        try {
          const userQuery = await pool.query(
            `SELECT * FROM users WHERE CAST(id AS TEXT) = $1 OR (email IS NOT NULL AND LOWER(email) = $2) LIMIT 1;`,
            [String(userId || ''), email || '']
          );

          if (userQuery.rows.length > 0) {
            const dbUser = userQuery.rows[0];
            role = (dbUser.role || role).toLowerCase().trim();
            if (role === 'superadmin') role = 'super_admin';
            userStatus = dbUser.status || userStatus;
            if (dbUser.name) candidateName = dbUser.name;
            if (dbUser.constituency_name) constituencyName = dbUser.constituency_name;
            if (dbUser.constituency_id) constituencyId = dbUser.constituency_id;
            if (dbUser.election_type) electionType = dbUser.election_type;
          }

          if (role === 'candidate') {
            // Authoritative candidates table lookup
            const candQuery = await pool.query(
              `SELECT * FROM candidates WHERE user_id = $1 OR CAST(id AS TEXT) = $1 OR (candidate_code IS NOT NULL AND candidate_code = $1) LIMIT 1;`,
              [String(userId || candidateId || '')]
            );

            if (candQuery.rows.length > 0) {
              const dbCand = candQuery.rows[0];
              candidateId = dbCand.id;
              candidateName = dbCand.candidate_name || candidateName;
              constituencyName = dbCand.constituency_name || constituencyName;
              constituencyId = dbCand.constituency_id || constituencyId;
              campaignId = dbCand.campaign_id || `camp-${dbCand.id}`;
              electionType = dbCand.election_type || electionType;
              stateId = dbCand.state_id || stateId;
              districtId = dbCand.district_id || districtId;
              pcId = dbCand.pc_id || pcId;
              acId = dbCand.ac_id || acId;
              wardId = dbCand.ward_id || wardId;
              if (dbCand.approval_status) {
                userStatus = dbCand.approval_status;
              }
            } else {
              // Fallback to candidate_profiles table
              const candProfileQuery = await pool.query(
                `SELECT * FROM candidate_profiles WHERE user_id = $1 OR CAST(id AS TEXT) = $1 LIMIT 1;`,
                [String(userId || candidateId || '')]
              );
              if (candProfileQuery.rows.length > 0) {
                const dbProf = candProfileQuery.rows[0];
                candidateId = dbProf.id;
                candidateName = dbProf.name || candidateName;
                constituencyName = dbProf.constituency_name || dbProf.assembly_constituency || constituencyName;
                constituencyId = dbProf.constituency_id || constituencyId;
                campaignId = `camp-${dbProf.id}`;
              }
            }
          } else if (role === 'campaign_manager') {
            // Authoritative campaign manager lookup
            const cmQuery = await pool.query(
              `SELECT cma.*, cm.name as manager_name, cm.email as manager_email, cm.candidate_id as mgr_cand_id
               FROM campaign_managers cm
               LEFT JOIN campaign_manager_assignments cma ON (cma.manager_id = cm.id AND (cma.is_active = true OR cma.is_active IS NULL))
               WHERE cm.user_id = $1 OR CAST(cm.id AS TEXT) = $1 OR (cm.email IS NOT NULL AND LOWER(cm.email) = $2)
               ORDER BY cma.created_at DESC LIMIT 1;`,
              [String(userId || ''), email || '']
            );
            if (cmQuery.rows.length > 0) {
              const dbCm = cmQuery.rows[0];
              candidateId = dbCm.candidate_id || dbCm.mgr_cand_id || candidateId;
              campaignId = dbCm.campaign_id || campaignId;
              constituencyName = dbCm.constituency_name || constituencyName;
              constituencyId = dbCm.constituency_id || constituencyId;
              operationalScope = dbCm.operational_scope || operationalScope;
              if (Array.isArray(dbCm.permissions)) permissions = dbCm.permissions;
            }
          }
        } catch (dbErr) {
          console.warn('[Auth Middleware] PostgreSQL authoritative lookup note:', dbErr.message);
        }
      }

      req.user = {
        userId: userId || candidateId,
        dbId: userId,
        email: email || `${role}@campaign.in`,
        name: candidateName || payload.name || 'Campaign User',
        role: role,
        status: userStatus,
        candidateId: candidateId || (role === 'candidate' ? userId : null),
        campaignId: campaignId || (candidateId ? `camp-${candidateId}` : null),
        electionType: electionType || 'Lok Sabha (Parliamentary)',
        constituencyId: constituencyId || null,
        constituencyName: constituencyName || null,
        stateId: stateId || null,
        districtId: districtId || null,
        pcId: pcId || null,
        acId: acId || null,
        wardId: wardId || null,
        operationalScope: operationalScope,
        permissions: permissions
      };

    } catch (err) {
      console.error('[Auth Middleware] Error authenticating request:', err);
      req.user = null;
    }

    next();
  };
}

/**
 * Middleware: Requires an authenticated user
 */
export function requireAuth(req, res, next) {
  if (!req.user || req.user.role === 'public') {
    const code = req.authError || 'AUTH_REQUIRED';
    return res.status(401).json({
      success: false,
      committed: false,
      verified: false,
      error: code === 'AUTH_INVALID' ? 'Unauthorized: Invalid or expired JWT token' : 'Unauthorized: Authentication required to access this resource',
      code: code
    });
  }
  if (req.user.status === 'suspended' || req.user.status === 'banned') {
    return res.status(403).json({
      success: false,
      error: 'Forbidden: Account suspended or restricted by platform administrator.',
      code: 'ACCOUNT_SUSPENDED'
    });
  }
  if (req.user.role === 'candidate' && (req.user.status === 'pending_approval' || req.user.status === 'pending' || req.user.status === 'rejected' || req.user.status !== 'active')) {
    return res.status(403).json({
      success: false,
      error: req.user.status === 'rejected'
        ? 'Forbidden: Your candidate registration was rejected by SuperAdmin HQ. API access is disabled.'
        : 'Forbidden: Your candidate account is currently pending Super Admin approval. API access is disabled until approved.',
      code: 'CANDIDATE_APPROVAL_REQUIRED'
    });
  }
  next();
}

/**
 * Enterprise Capability-Based Authorization Middleware
 * Enforces Role -> Capability -> Resource -> Scope -> Backend Authorization
 */
export const CAPABILITY_MATRIX = {
  super_admin: ['*'],
  admin: [
    'voter_manage_crud',
    'voter_backups_manage',
    'electoral_data_admin',
    'electoral_bulk_import',
    'candidate_approval',
    'constituency_crud',
    'view_all_campaigns',
    'user_management',
    'admin_management',
    'system_settings',
    'cms_management',
    'ai_usage_monitoring',
    'platform_admin'
  ],
  candidate: [
    'dashboard_view',
    'own_candidate_read',
    'own_candidate_update',
    'candidate_task_manage',
    'campaign_manager_delegate',
    'view_authorized_intelligence',
    'booth_map_intel',
    'electoral_heatmap',
    'gps_tracking',
    'field_telemetry',
    'financial_dashboard',
    'voter_canvassing',
    'campaign_roadmap',
    'volunteer_roster',
    'volunteer_import_export',
    'electoral_bulk_import',
    'electoral_data_admin',
    'ai_tools_access',
    'export_reports'
  ],
  campaign_manager: [
    'dashboard_view',
    'assigned_scope_read',
    'task_submit',
    'task_execute',
    'volunteer_view',
    'booth_map_intel',
    'voter_canvassing',
    'electoral_bulk_import',
    'electoral_data_admin',
    'ai_tools_access'
  ],
  volunteer: [
    'dashboard_view',
    'task_management',
    'volunteer_tasks',
    'volunteer_surveys',
    'volunteer_events',
    'volunteer_booth',
    'volunteer_activity',
    'volunteer_reports',
    'volunteer_profile',
    'ai_tools_access'
  ],
  public: [
    'preview_public_site',
    'public_landing',
    'public_services',
    'view_public_intel'
  ]
};

// In-Memory Security Audit Logs Store with DB Synchronization
const inMemoryAuditLogs = [];

export async function logSecurityAudit(pool, { userId, userEmail, role, action, resource, outcome, details, ip }) {
  const entry = {
    id: `sec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    userId: userId || 'anonymous',
    userEmail: userEmail || 'unknown',
    role: role || 'public',
    action: action || 'RESOURCE_ACCESS',
    resource: resource || 'unknown',
    outcome: outcome || 'ALLOWED',
    details: typeof details === 'object' ? JSON.stringify(details) : (details || ''),
    ip: ip || '127.0.0.1'
  };

  inMemoryAuditLogs.unshift(entry);
  if (inMemoryAuditLogs.length > 500) {
    inMemoryAuditLogs.pop();
  }

  if (pool) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS security_audit_logs (
          id VARCHAR(100) PRIMARY KEY,
          timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          user_id VARCHAR(100),
          user_email VARCHAR(255),
          role VARCHAR(100),
          action VARCHAR(150),
          resource VARCHAR(255),
          outcome VARCHAR(50),
          details TEXT,
          ip VARCHAR(100)
        );
      `);
      await pool.query(`
        INSERT INTO security_audit_logs (id, timestamp, user_id, user_email, role, action, resource, outcome, details, ip)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING;
      `, [entry.id, entry.timestamp, entry.userId, entry.userEmail, entry.role, entry.action, entry.resource, entry.outcome, entry.details, entry.ip]);
    } catch (e) {
      // Non-blocking log persistence warning
    }
  }
  return entry;
}

export function getSecurityAuditLogs() {
  return [...inMemoryAuditLogs];
}

/**
 * Middleware: Requires a specific capability
 */
export function requirePermission(capability, options = {}) {
  return function permissionMiddleware(req, res, next) {
    if (!req.user || req.user.role === 'public') {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required to perform this action',
        code: 'AUTH_REQUIRED'
      });
    }

    const user = req.user;
    const userRole = user.role;

    // Super Admin has universal capability
    if (isSuperAdmin(user)) {
      return next();
    }

    const allowedCapabilities = CAPABILITY_MATRIX[userRole] || [];
    const hasCap = allowedCapabilities.includes('*') || allowedCapabilities.includes(capability);

    if (!hasCap) {
      logSecurityAudit(null, {
        userId: user.userId,
        userEmail: user.email,
        role: userRole,
        action: 'UNAUTHORIZED_CAPABILITY_ATTEMPT',
        resource: req.originalUrl || req.url,
        outcome: 'BLOCKED',
        details: { requiredCapability: capability, userRole },
        ip: req.ip || req.connection?.remoteAddress
      });

      return res.status(403).json({
        success: false,
        error: `Forbidden: User role '${userRole}' lacks required capability '${capability}'. Platform administration is restricted.`,
        code: 'FORBIDDEN_CAPABILITY_ACCESS',
        capability
      });
    }

    // Scoped verification if requested
    if (options.checkCandidateScope) {
      const targetCandidate = req.params.candidateId || req.params.id || req.body?.candidateId || req.query?.candidateId;
      if (targetCandidate && !isOwnCandidate(user, targetCandidate)) {
        logSecurityAudit(null, {
          userId: user.userId,
          userEmail: user.email,
          role: userRole,
          action: 'CROSS_CANDIDATE_ACCESS_VIOLATION',
          resource: req.originalUrl || req.url,
          outcome: 'BLOCKED',
          details: { targetCandidate, userCandidateId: user.candidateId },
          ip: req.ip || req.connection?.remoteAddress
        });

        return res.status(403).json({
          success: false,
          error: `Forbidden: Access denied to other candidate (${targetCandidate}). Multi-tenant isolation enforced.`,
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
      }
    }

    if (options.checkConstituencyScope) {
      const targetConstituency = req.params.constituency || req.body?.constituencyName || req.query?.constituency;
      if (targetConstituency && targetConstituency !== 'All' && !isOwnConstituency(user, targetConstituency)) {
        logSecurityAudit(null, {
          userId: user.userId,
          userEmail: user.email,
          role: userRole,
          action: 'CROSS_CONSTITUENCY_ACCESS_VIOLATION',
          resource: req.originalUrl || req.url,
          outcome: 'BLOCKED',
          details: { targetConstituency, userConstituency: user.constituencyName },
          ip: req.ip || req.connection?.remoteAddress
        });

        return res.status(403).json({
          success: false,
          error: `Forbidden: Access denied to other constituency (${targetConstituency}). Multi-tenant isolation enforced.`,
          code: 'FORBIDDEN_CONSTITUENCY_ACCESS'
        });
      }
    }

    next();
  };
}

/**
 * Check if the user is a SuperAdmin or Platform Administrator
 */
export function isSuperAdmin(user) {
  if (!user) return false;
  return user.role === 'super_admin' || user.role === 'admin';
}

/**
 * Matcher: Check if the user owns the target candidate profile or data
 */
export function isOwnCandidate(user, targetCandidateId) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate') return false;
  if (!targetCandidateId) return true; // generic request without target ID

  const target = targetCandidateId.toString().trim().toLowerCase();
  
  // Check primary candidateId, userId, dbId, and id
  if (user.candidateId && user.candidateId.toString().toLowerCase() === target) return true;
  if (user.userId && user.userId.toString().toLowerCase() === target) return true;
  if (user.dbId && user.dbId.toString().toLowerCase() === target) return true;
  if (user.id && user.id.toString().toLowerCase() === target) return true;

  // Check normalized suffix matches (e.g. usr-cand-1789853241511 vs 1789853241511 vs cand-1789853241511)
  const cleanTarget = target.replace(/^(usr-cand-|cand-|usr-)/, '');
  const cleanUserCand = (user.candidateId || '').toString().toLowerCase().replace(/^(usr-cand-|cand-|usr-)/, '');
  const cleanUserId = (user.userId || '').toString().toLowerCase().replace(/^(usr-cand-|cand-|usr-)/, '');
  const cleanDbId = (user.dbId || '').toString().toLowerCase().replace(/^(usr-cand-|cand-|usr-)/, '');
  const cleanId = (user.id || '').toString().toLowerCase().replace(/^(usr-cand-|cand-|usr-)/, '');

  if (cleanTarget && (cleanTarget === cleanUserCand || cleanTarget === cleanUserId || cleanTarget === cleanDbId || cleanTarget === cleanId)) {
    return true;
  }

  return false;
}

/**
 * Matcher: Check if target constituency is within candidate's authorized constituency
 */
export function isOwnConstituency(user, targetConstituency) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate') return false;
  if (!targetConstituency) return true; // not filtering by constituency

  const target = targetConstituency.toString().trim().toLowerCase();
  const userConstName = (user.constituencyName || '').toString().toLowerCase();
  const userConstId = (user.constituencyId || '').toString().toLowerCase();

  // If exact match
  if (userConstName === target || userConstId === target) return true;

  // Exact substring matches
  if (target.length > 2 && userConstName.length > 2) {
    if (userConstName.includes(target) || target.includes(userConstName)) return true;
  }

  return false;
}

/**
 * Matcher: Check if target campaign belongs to candidate
 */
export function isOwnCampaign(user, targetCampaignId) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate') return false;
  if (!targetCampaignId) return true;

  const target = targetCampaignId.toString().trim().toLowerCase();
  const userCamp = (user.campaignId || '').toString().toLowerCase();
  const userCandId = (user.candidateId || '').toString().toLowerCase();

  if (userCamp === target || `camp-${userCandId}` === target || userCandId === target) return true;

  return false;
}

/**
 * Matcher: Check if target campaign object or ID belongs to candidate or campaign manager
 */
export function isCandidateCampaign(user, campaign) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate' && user.role !== 'campaign_manager') return false;
  if (!campaign) return false;

  if (typeof campaign === 'string' || typeof campaign === 'number') {
    return isOwnCampaign(user, campaign.toString());
  }

  const candId = campaign.candidate_id || campaign.candidateId;
  if (candId && isOwnCandidate(user, candId)) return true;

  const campId = campaign.id ? campaign.id.toString() : '';
  const campCode = campaign.campaign_code || campaign.campaignCode || '';
  if (campId && isOwnCampaign(user, campId)) return true;
  if (campCode && isOwnCampaign(user, campCode)) return true;

  const constName = campaign.constituency_name || campaign.constituencyName;
  if (constName && isOwnConstituency(user, constName)) return true;

  return false;
}

/**
 * Matcher: Check if a volunteer belongs to the candidate's authorized campaign or constituency
 */
export function isOwnVolunteer(user, volunteer) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate') return false;
  if (!volunteer) return false;

  const volCandId = volunteer.candidateId || volunteer.candidate_id;
  if (volCandId) {
    return isOwnCandidate(user, volCandId);
  }

  const volRegion = volunteer.currentWard || volunteer.ward_name || volunteer.region || volunteer.assignedBooth || volunteer.assigned_booth || volunteer.constituency_name || volunteer.constituency || '';
  if (volRegion) {
    return isOwnConstituency(user, volRegion);
  }

  return false;
}

/**
 * Check if a role or designation is deletable under Candidate hierarchy.
 * Allowed: Campaign Managers, Coordinators, Booth Captains, Ground Canvassers, and Volunteers.
 * Protected / Forbidden: SuperAdmin, Admin, Candidate.
 */
export function isDeletableUnderCandidateHierarchy(roleOrDesignation) {
  if (!roleOrDesignation) return true; // default field volunteer
  const normalized = roleOrDesignation.toString().toLowerCase().trim();

  // SuperAdmin and Candidate accounts are protected and cannot be deleted by Candidates
  if (
    normalized.includes('super_admin') ||
    normalized.includes('superadmin') ||
    normalized === 'admin' ||
    normalized.includes('platform_admin') ||
    normalized.includes('platform admin')
  ) {
    return false;
  }
  if (normalized === 'candidate' || normalized.includes('candidate')) {
    return false;
  }

  // Allowed candidate hierarchy roles
  const allowed = [
    'volunteer',
    'field volunteer',
    'canvasser',
    'ground canvasser',
    'field canvasser',
    'booth captain',
    'booth_captain',
    'coordinator',
    'ward coordinator',
    'area coordinator',
    'campaign manager',
    'campaign_manager',
    'manager'
  ];

  return allowed.some(a => normalized.includes(a));
}

/**
 * Resolve candidate aliases for query matching
 */
export function resolveCandidateAliases(...args) {
  const aliases = new Set();
  args.forEach(arg => {
    if (arg && typeof arg === 'string' && arg.trim()) {
      aliases.add(arg.trim());
    }
  });
  return Array.from(aliases);
}

/**
 * Matcher: Check if Candidate has full ownership to view/edit/delete a target member
 */
export function canCandidateManageMember(user, member) {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.role !== 'candidate') return false;
  if (!member) return false;

  const targetCandId = member.candidateId || member.candidate_id;
  if (targetCandId) {
    return isOwnCandidate(user, targetCandId);
  }

  const targetRegion = member.region || member.constituencyName || member.constituency_name || member.assignedBooth || member.assigned_booth;
  if (targetRegion) {
    return isOwnConstituency(user, targetRegion);
  }

  return true;
}
