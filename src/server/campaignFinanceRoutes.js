/**
 * Campaign Finance, Budget & Expenditure Engine (Batch 5)
 * PostgreSQL-backed persistence with strict decimal arithmetic,
 * atomic transactions, canonical candidate isolation, financial transaction
 * integration without duplicate posting, and immutable audit/approval trails.
 */

import {
  requireAuth,
  isSuperAdmin,
  isOwnCandidate,
  resolveCanonicalCandidateId,
  logSecurityAudit
} from './authMiddleware.js';

export const CANONICAL_BUDGET_CATEGORIES = [
  'Campaign Operations',
  'Field Operations',
  'Public Meetings and Events',
  'Transportation',
  'Communications and Media',
  'Printing and Publicity',
  'Volunteer Operations',
  'Administrative Expenses',
  'Compliance and Election Readiness',
  'Other'
];

export const ALLOWED_PAYMENT_MODES = [
  'Bank Transfer (NEFT/RTGS)',
  'Cheque',
  'UPI',
  'Debit/Credit Card',
  'Cash (Within ECI Limit)',
  'Other'
];

export const ALLOWED_EXPENSE_STATUSES = ['Draft', 'Submitted', 'Approved', 'Rejected'];

export const FINANCE_SCHEMA_DDL = `
  CREATE TABLE IF NOT EXISTS campaign_budgets (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    total_budget NUMERIC(14,2) NOT NULL CHECK (total_budget >= 0),
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    fiscal_period VARCHAR(100),
    notes TEXT,
    status VARCHAR(40) NOT NULL DEFAULT 'Active' CHECK (status IN ('Draft', 'Active', 'Revised', 'Closed')),
    revision_number INTEGER NOT NULL DEFAULT 1,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_budgets_campaign_id
    ON campaign_budgets (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_campaign_budgets_candidate_id
    ON campaign_budgets (candidate_id);

  CREATE TABLE IF NOT EXISTS campaign_budget_allocations (
    id SERIAL PRIMARY KEY,
    budget_id INTEGER NOT NULL REFERENCES campaign_budgets(id) ON DELETE CASCADE,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    category_name VARCHAR(150) NOT NULL,
    expense_category_id VARCHAR(100) REFERENCES expense_categories(id) ON DELETE SET NULL,
    allocated_amount NUMERIC(14,2) NOT NULL CHECK (allocated_amount >= 0),
    notes TEXT,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE UNIQUE INDEX IF NOT EXISTS uq_budget_alloc_budget_cat
    ON campaign_budget_allocations (budget_id, LOWER(category_name));
  CREATE INDEX IF NOT EXISTS idx_cba_campaign_id
    ON campaign_budget_allocations (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_cba_candidate_id
    ON campaign_budget_allocations (candidate_id);

  CREATE TABLE IF NOT EXISTS campaign_budget_revisions (
    id SERIAL PRIMARY KEY,
    budget_id INTEGER NOT NULL REFERENCES campaign_budgets(id) ON DELETE CASCADE,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
    revision_number INTEGER NOT NULL,
    change_type VARCHAR(60) NOT NULL,
    previous_total_budget NUMERIC(14,2),
    new_total_budget NUMERIC(14,2),
    previous_values JSONB,
    new_values JSONB,
    reason TEXT,
    changed_by VARCHAR(100) NOT NULL,
    changed_by_name VARCHAR(255),
    changed_by_email VARCHAR(255),
    changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_cbr_budget_id ON campaign_budget_revisions (budget_id);
  CREATE INDEX IF NOT EXISTS idx_cbr_campaign_id ON campaign_budget_revisions (campaign_id);

  ALTER TABLE financial_transactions
    ALTER COLUMN amount TYPE NUMERIC(14,2);
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS candidate_id VARCHAR(100);
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS transaction_type VARCHAR(40) NOT NULL DEFAULT 'INCOME';
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS payee_name VARCHAR(255);
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS reference_number VARCHAR(255);
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS description TEXT;
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);
  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS campaign_id INTEGER REFERENCES campaigns(id) ON DELETE CASCADE;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS budget_allocation_id INTEGER REFERENCES campaign_budget_allocations(id) ON DELETE SET NULL;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS approval_status VARCHAR(40) NOT NULL DEFAULT 'Approved';
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS status VARCHAR(40) NOT NULL DEFAULT 'Approved';
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS submitted_by VARCHAR(100);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS approved_by VARCHAR(100);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS approved_by_name VARCHAR(255);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS rejected_by VARCHAR(100);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS supporting_doc_ref TEXT;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(255);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100);
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS financial_transaction_id INTEGER REFERENCES financial_transactions(id) ON DELETE SET NULL;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS ac_id INTEGER;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS pc_id INTEGER;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS district_id INTEGER;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS ward_id INTEGER;
  ALTER TABLE expenses ADD COLUMN IF NOT EXISTS booth_id INTEGER;

  ALTER TABLE financial_transactions ADD COLUMN IF NOT EXISTS expense_id VARCHAR(255) REFERENCES expenses(id) ON DELETE SET NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_tx_active_expense
    ON financial_transactions (expense_id)
    WHERE expense_id IS NOT NULL AND transaction_type = 'EXPENSE' AND status != 'Reversed';
  CREATE INDEX IF NOT EXISTS idx_ft_campaign_id ON financial_transactions (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_ft_candidate_id ON financial_transactions (candidate_id);

  CREATE INDEX IF NOT EXISTS idx_expenses_candidate_id ON expenses (candidate_id);
  CREATE INDEX IF NOT EXISTS idx_expenses_campaign_id ON expenses (campaign_id);
  CREATE INDEX IF NOT EXISTS idx_expenses_approval_status ON expenses (approval_status);
  CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses (expense_date);

  CREATE TABLE IF NOT EXISTS expense_approval_history (
    id SERIAL PRIMARY KEY,
    expense_id VARCHAR(255) NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    candidate_id VARCHAR(100) NOT NULL,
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
  CREATE INDEX IF NOT EXISTS idx_eah_expense_id ON expense_approval_history (expense_id);
  CREATE INDEX IF NOT EXISTS idx_eah_campaign_id ON expense_approval_history (campaign_id);
`;

/**
 * Decimal-safe monetary parsing using integer paise to prevent IEEE-754 drift.
 */
export function parseStrictMoney(rawValue, { allowZero = false, label = 'Amount' } = {}) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { valid: false, error: `${label} is required.` };
  }
  const str = String(rawValue).trim().replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    return { valid: false, error: `${label} must be a valid decimal number.` };
  }
  if (str.startsWith('-')) {
    return { valid: false, error: `${label} cannot be negative.` };
  }
  const parts = str.split('.');
  if (parts[1] && parts[1].length > 2) {
    return { valid: false, error: `${label} supports at most 2 decimal places.` };
  }
  const whole = BigInt(parts[0]);
  const fracStr = (parts[1] || '').padEnd(2, '0');
  const paiseBig = whole * 100n + BigInt(fracStr);
  if (paiseBig > 99999999999900n) {
    return { valid: false, error: `${label} exceeds maximum supported numeric range.` };
  }
  if (!allowZero && paiseBig <= 0n) {
    return { valid: false, error: `${label} must be greater than zero.` };
  }
  if (allowZero && paiseBig < 0n) {
    return { valid: false, error: `${label} cannot be negative.` };
  }
  const numericStr = `${whole.toString()}.${fracStr}`;
  const numVal = Number(numericStr);
  return { valid: true, paise: paiseBig, decimalString: numericStr, value: numVal };
}

export function toPaise(val) {
  if (val === undefined || val === null || val === '') return 0n;
  const s = String(val).trim();
  const neg = s.startsWith('-');
  const clean = neg ? s.slice(1) : s;
  const [w = '0', f = ''] = clean.split('.');
  const frac = f.slice(0, 2).padEnd(2, '0');
  const p = BigInt(w || '0') * 100n + BigInt(frac);
  return neg ? -p : p;
}

export function paiseToNumber(paise) {
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return Number(`${neg ? '-' : ''}${whole.toString()}.${frac}`);
}

export function paiseToDecimalString(paise) {
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}${whole.toString()}.${frac}`;
}

export function isSafeDocRef(rawRef) {
  if (rawRef === undefined || rawRef === null) return true;
  const s = String(rawRef).trim();
  if (!s) return true;
  if (s.length > 2000) return false;
  if (/^(javascript|vbscript|file):/i.test(s)) return false;
  if (/^data:\s*text\/html/i.test(s)) return false;
  return true;
}

export function parseIsoDateOnly(val, label = 'Expense date') {
  if (!val || typeof val !== 'string') {
    return { valid: false, error: `${label} is required (YYYY-MM-DD).` };
  }
  const s = val.trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return { valid: false, error: `${label} must be formatted as YYYY-MM-DD.` };
  }
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo || dt.getUTCDate() !== d) {
    return { valid: false, error: `${label} is not a valid calendar date.` };
  }
  return { valid: true, value: s };
}

export function registerCampaignFinanceRoutes(app, dbConfig) {
  let schemaReadyPromise = null;

  const getPool = () => {
    if (typeof dbConfig?.getDbPool === 'function') {
      return dbConfig.getDbPool();
    }
    if (dbConfig && typeof dbConfig.connect === 'function') {
      return dbConfig;
    }
    return null;
  };

  const safeQuery = async (sql, params = []) => {
    const pool = getPool();
    if (pool) return pool.query(sql, params);
    if (typeof dbConfig?.query === 'function') return dbConfig.query(sql, params);
    throw new Error('Database pool is unavailable.');
  };

  const ensureSchemaReady = async () => {
    if (!schemaReadyPromise) {
      schemaReadyPromise = (async () => {
        const pool = getPool();
        if (pool) {
          await pool.query(FINANCE_SCHEMA_DDL);
        } else if (typeof dbConfig?.query === 'function') {
          await dbConfig.query(FINANCE_SCHEMA_DDL);
        }
      })().catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
    }
    return schemaReadyPromise;
  };

  // Run idempotent schema migration proactively once pool is available
  setImmediate(() => {
    ensureSchemaReady().catch((err) => {
      console.warn('[CampaignFinance] Deferred schema migration check:', err.message);
    });
  });

  const resolveNumericUserId = async (clientOrPool, user) => {
    const raw = user?.dbId ?? user?.id;
    if (raw !== undefined && raw !== null && /^\d+$/.test(String(raw))) {
      return Number(raw);
    }
    if (user?.email) {
      const r = await clientOrPool.query(
        `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
        [String(user.email).trim()]
      );
      if (r.rows?.[0]?.id) return Number(r.rows[0].id);
    }
    return null;
  };

  const writePlatformAudit = async (clientOrPool, req, action, entityType, entityId, details) => {
    const user = req.user || {};
    const numericUserId = await resolveNumericUserId(clientOrPool, user);
    await clientOrPool.query(
      `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7);`,
      [
        numericUserId,
        user.email || null,
        action,
        entityType,
        String(entityId),
        JSON.stringify(details || {}),
        req.ip || req.connection?.remoteAddress || '127.0.0.1'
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
        resource: resource || req.originalUrl || req.url,
        outcome: 'BLOCKED',
        details: details || {},
        ip: req.ip || req.connection?.remoteAddress || '127.0.0.1'
      });
    } catch (_) {}
  };

  /**
   * Financial Authority Boundary:
   * - Candidate (own campaign only)
   * - SuperAdmin (existing authorization rules)
   * - Admin / party_admin preserved per existing platform role mapping without broadening
   * - Campaign Managers, Volunteers, Booth Incharge, Coordinators, Survey strictly BLOCKED (403)
   */
  const enforceFinancialAuthority = (req, res) => {
    const user = req.user;
    if (!user || user.role === 'public') {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required to access financial data.',
        code: 'AUTH_REQUIRED'
      });
      return null;
    }

    const isSuper = isSuperAdmin(user);
    const isCand = user.role === 'candidate';
    const isAdmin = user.role === 'admin' || user.role === 'party_admin';

    if (!isSuper && !isCand && !isAdmin) {
      logSecurityDenied(req, 'FINANCIAL_ACCESS_DENIED', req.originalUrl, {
        userRole: user.role,
        reason: 'Campaign Managers, Volunteers, and field staff do not have independent finance authority.'
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Financial authority required. Campaign Managers, Volunteers, and field staff cannot access or modify campaign finances.',
        code: 'FINANCIAL_AUTHORITY_REQUIRED'
      });
      return null;
    }

    // Fail-closed: admin / party_admin must have explicit candidate assignment (no global bypass)
    if (isAdmin && !isSuper && !user.candidateId && !user.assignedCandidateId) {
      logSecurityDenied(req, 'FINANCIAL_ADMIN_UNSCOPED_DENIED', req.originalUrl, {
        userRole: user.role
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Admin account lacks an authorized candidate scope.',
        code: 'FORBIDDEN_CANDIDATE_CONTEXT'
      });
      return null;
    }

    return { isSuper, isCand, isAdmin };
  };

  /**
   * Canonical candidate + campaign scope resolver.
   * Uses canonical IDs and database relationships ONLY — NEVER matches by candidate name.
   */
  const resolveFinanceScope = async (req, res, clientOrPool = null) => {
    const authGuard = enforceFinancialAuthority(req, res);
    if (!authGuard) return null;
    const { isSuper, isAdmin } = authGuard;
    const db = clientOrPool || { query: safeQuery };

    const user = req.user || {};
    const reqCandId = req.query.candidateId || req.query.candidate_id || req.body?.candidateId || req.body?.candidate_id || null;
    const reqCampId = req.query.campaignId || req.query.campaign_id || req.body?.campaignId || req.body?.campaign_id || null;

    if (!isSuper && reqCandId && !isOwnCandidate(user, reqCandId)) {
      logSecurityDenied(req, 'FINANCIAL_IDOR_CANDIDATE_DENIED', req.originalUrl, {
        requestedCandidateId: reqCandId,
        userCandidateId: user.candidateId || user.userCode || user.id
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Cannot access or modify financial records for another candidate.',
        code: 'FORBIDDEN_CANDIDATE_ACCESS'
      });
      return null;
    }

    const rawLookupCand = reqCandId
      ? String(reqCandId).trim()
      : (isSuper ? null : (user.candidateId || user.assignedCandidateId || user.userCode || (user.id ? String(user.id) : null)));

    const canonicalCand = rawLookupCand ? (resolveCanonicalCandidateId(rawLookupCand) || rawLookupCand) : null;
    const lookupIds = Array.from(new Set([rawLookupCand, canonicalCand].filter(Boolean)));

    let candidate = null;
    if (lookupIds.length > 0) {
      const cRes = await db.query(
        `SELECT * FROM candidates
         WHERE id = ANY($1::text[])
            OR candidate_code = ANY($1::text[])
            OR user_id = ANY($1::text[])
         ORDER BY CASE WHEN id = $2 THEN 0 WHEN candidate_code = $2 THEN 1 ELSE 2 END ASC
         LIMIT 1;`,
        [lookupIds, canonicalCand || lookupIds[0]]
      );
      candidate = cRes.rows[0] || null;
    }

    const ownerIdsSet = new Set(lookupIds);
    if (candidate) {
      if (candidate.id) ownerIdsSet.add(String(candidate.id));
      if (candidate.candidate_code) ownerIdsSet.add(String(candidate.candidate_code));
      if (candidate.user_id) ownerIdsSet.add(String(candidate.user_id));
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
        res.status(404).json({
          success: false,
          error: 'Campaign not found.',
          code: 'CAMPAIGN_NOT_FOUND'
        });
        return null;
      }

      if (!isSuper) {
        const campCandId = campaign.candidate_id ? String(campaign.candidate_id) : null;
        const ownsCamp =
          (campCandId && (isOwnCandidate(user, campCandId) || ownershipIds.includes(campCandId))) ||
          (user.campaignId && (String(campaign.id) === String(user.campaignId) || campaign.campaign_code === String(user.campaignId)));

        if (!ownsCamp) {
          logSecurityDenied(req, 'FINANCIAL_IDOR_CAMPAIGN_DENIED', req.originalUrl, {
            requestedCampaignId: reqCampId,
            campaignCandidateId: campCandId
          });
          res.status(403).json({
            success: false,
            error: 'Forbidden: Requested campaign scope does not belong to authorized candidate.',
            code: 'FORBIDDEN_CAMPAIGN_ACCESS'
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

    if (!campaign && !isSuper && !reqCandId && user.campaignId) {
      const campRes = await db.query(
        `SELECT * FROM campaigns
         WHERE (campaign_status IS NULL OR campaign_status != 'deleted')
           AND (CAST(id AS TEXT) = $1 OR campaign_code = $1)
         LIMIT 1;`,
        [String(user.campaignId)]
      );
      campaign = campRes.rows[0] || null;
    }

    // If campaign resolved first (e.g. SuperAdmin passed campaignId), hydrate candidate from campaign.candidate_id
    if (campaign?.candidate_id) {
      ownerIdsSet.add(String(campaign.candidate_id));
      if (!candidate) {
        const cRes = await db.query(
          `SELECT * FROM candidates WHERE id = $1 OR candidate_code = $1 OR user_id = $1 LIMIT 1;`,
          [String(campaign.candidate_id)]
        );
        candidate = cRes.rows[0] || null;
        if (candidate) {
          if (candidate.id) ownerIdsSet.add(String(candidate.id));
          if (candidate.candidate_code) ownerIdsSet.add(String(candidate.candidate_code));
          if (candidate.user_id) ownerIdsSet.add(String(candidate.user_id));
        }
      }
    }

    // Admin with assignedCandidateId must still respect canonical isolation
    if (isAdmin && !isSuper && user.assignedCandidateId && campaign?.candidate_id) {
      if (!isOwnCandidate(user, campaign.candidate_id)) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Admin scope does not permit access to another candidate finance.',
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
        return null;
      }
    }

    return {
      isSuper,
      isAdmin,
      candidate,
      campaign,
      canonicalCandidateId: candidate?.id || campaign?.candidate_id || canonicalCand || null,
      campaignId: campaign?.id ? Number(campaign.id) : null,
      ownershipIds: Array.from(ownerIdsSet)
    };
  };

  const serializeBudget = (row) => {
    if (!row) return null;
    return {
      id: row.id,
      campaignId: Number(row.campaign_id),
      candidateId: row.candidate_id,
      title: row.title,
      totalBudget: Number(row.total_budget),
      currency: row.currency || 'INR',
      fiscalPeriod: row.fiscal_period || '',
      notes: row.notes || '',
      status: row.status,
      revisionNumber: Number(row.revision_number || 1),
      createdBy: row.created_by || null,
      updatedBy: row.updated_by || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  };

  const serializeExpense = (row) => {
    if (!row) return null;
    return {
      id: row.id,
      campaignId: row.campaign_id ? Number(row.campaign_id) : null,
      candidateId: row.candidate_id || null,
      budgetAllocationId: row.budget_allocation_id ? Number(row.budget_allocation_id) : null,
      categoryId: row.category_id || null,
      categoryName: row.category_name,
      description: row.description || '',
      amount: Number(row.amount),
      expenseDate: row.expense_date ? new Date(row.expense_date).toISOString().split('T')[0] : null,
      paymentMode: row.payment_mode || 'Bank Transfer (NEFT/RTGS)',
      vendorName: row.vendor_name || '',
      vendorPan: row.vendor_pan || '',
      invoiceNumber: row.invoice_number || '',
      invoiceUrl: row.invoice_url || null,
      supportingDocRef: row.supporting_doc_ref || row.invoice_url || '',
      isEciVerified: Boolean(row.is_eci_verified),
      approvalStatus: row.approval_status || row.status || 'Draft',
      status: row.approval_status || row.status || 'Draft',
      submittedAt: row.submitted_at || null,
      submittedBy: row.submitted_by || null,
      approvedAt: row.approved_at || null,
      approvedBy: row.approved_by || null,
      approvedByName: row.approved_by_name || null,
      rejectedAt: row.rejected_at || null,
      rejectedBy: row.rejected_by || null,
      rejectionReason: row.rejection_reason || null,
      financialTransactionId: row.financial_transaction_id ? Number(row.financial_transaction_id) : null,
      createdBy: row.created_by || null,
      createdByName: row.created_by_name || null,
      updatedBy: row.updated_by || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at || null
    };
  };

  /**
   * Build SQL-authoritative dashboard metrics for a candidate/campaign scope.
   * Uses PostgreSQL NUMERIC(14,2) sums and integer paise arithmetic — zero float drift.
   */
  const computeFinanceDashboardPayload = async (db, scope, filters = {}) => {
    const { candidate, campaign, canonicalCandidateId, campaignId, ownershipIds } = scope;

    const electionType = (candidate?.election_type || campaign?.election_type || 'Assembly').toLowerCase();
    let eciStatutoryLimit = 4000000;
    if (electionType.includes('lok_sabha') || electionType.includes('parliament')) {
      eciStatutoryLimit = 9500000;
    } else if (electionType.includes('municipal') || electionType.includes('panchayat') || electionType.includes('local')) {
      eciStatutoryLimit = 1500000;
    }

    let budgetRow = null;
    let allocations = [];
    let revisions = [];

    if (campaignId) {
      const bRes = await db.query(`SELECT * FROM campaign_budgets WHERE campaign_id = $1 LIMIT 1;`, [campaignId]);
      budgetRow = bRes.rows[0] || null;

      if (budgetRow) {
        const aRes = await db.query(
          `SELECT a.*,
                  COALESCE(SUM(CASE WHEN e.approval_status = 'Approved' THEN e.amount ELSE 0 END), 0)::numeric(14,2) AS approved_spent,
                  COALESCE(SUM(CASE WHEN e.approval_status IN ('Draft', 'Submitted') THEN e.amount ELSE 0 END), 0)::numeric(14,2) AS pending_amount,
                  COUNT(e.id) FILTER (WHERE e.approval_status = 'Approved')::int AS approved_count
           FROM campaign_budget_allocations a
           LEFT JOIN expenses e
             ON e.campaign_id = a.campaign_id
            AND (e.budget_allocation_id = a.id OR LOWER(e.category_name) = LOWER(a.category_name))
           WHERE a.budget_id = $1
           GROUP BY a.id
           ORDER BY a.allocated_amount DESC, a.id ASC;`,
          [budgetRow.id]
        );
        allocations = aRes.rows.map((r) => {
          const allocPaise = toPaise(r.allocated_amount);
          const spentPaise = toPaise(r.approved_spent);
          const remPaise = allocPaise - spentPaise;
          const utilPct = allocPaise > 0n ? Number(((Number(spentPaise) / Number(allocPaise)) * 100).toFixed(2)) : 0;
          return {
            id: r.id,
            budgetId: r.budget_id,
            campaignId: r.campaign_id,
            candidateId: r.candidate_id,
            categoryName: r.category_name,
            expenseCategoryId: r.expense_category_id || null,
            allocatedAmount: paiseToNumber(allocPaise),
            approvedSpent: paiseToNumber(spentPaise),
            pendingAmount: paiseToNumber(toPaise(r.pending_amount)),
            remainingAmount: paiseToNumber(remPaise),
            utilizationPct: utilPct,
            approvedCount: Number(r.approved_count || 0),
            notes: r.notes || '',
            updatedAt: r.updated_at
          };
        });

        const revRes = await db.query(
          `SELECT * FROM campaign_budget_revisions WHERE budget_id = $1 ORDER BY changed_at DESC, id DESC LIMIT 100;`,
          [budgetRow.id]
        );
        revisions = revRes.rows;
      }
    }

    // Aggregate ALL expenses for this candidate/campaign directly in PostgreSQL
    const scopeClauses = [];
    const scopeParams = [];
    if (campaignId && ownershipIds.length > 0) {
      scopeParams.push(campaignId, ownershipIds);
      scopeClauses.push(`(e.campaign_id = $1 OR (e.campaign_id IS NULL AND e.candidate_id = ANY($2::text[])))`);
    } else if (campaignId) {
      scopeParams.push(campaignId);
      scopeClauses.push(`e.campaign_id = $1`);
    } else if (ownershipIds.length > 0) {
      scopeParams.push(ownershipIds);
      scopeClauses.push(`e.candidate_id = ANY($1::text[])`);
    } else {
      scopeClauses.push(`1 = 0`);
    }

    const baseWhere = scopeClauses.join(' AND ');

    const aggRes = await db.query(
      `SELECT
         COALESCE(SUM(e.amount) FILTER (WHERE COALESCE(e.approval_status, 'Approved') = 'Approved'), 0)::numeric(14,2) AS approved_total,
         COALESCE(SUM(e.amount) FILTER (WHERE e.approval_status IN ('Draft', 'Submitted')), 0)::numeric(14,2) AS pending_total,
         COALESCE(SUM(e.amount) FILTER (WHERE e.approval_status = 'Draft'), 0)::numeric(14,2) AS draft_total,
         COALESCE(SUM(e.amount) FILTER (WHERE e.approval_status = 'Submitted'), 0)::numeric(14,2) AS submitted_total,
         COALESCE(SUM(e.amount) FILTER (WHERE e.approval_status = 'Rejected'), 0)::numeric(14,2) AS rejected_total,
         COUNT(*) FILTER (WHERE COALESCE(e.approval_status, 'Approved') = 'Approved')::int AS approved_count,
         COUNT(*) FILTER (WHERE e.approval_status IN ('Draft', 'Submitted'))::int AS pending_count,
         COUNT(*) FILTER (WHERE e.approval_status = 'Rejected')::int AS rejected_count,
         COUNT(*)::int AS total_count
       FROM expenses e
       WHERE ${baseWhere};`,
      scopeParams
    );
    const agg = aggRes.rows[0] || {};

    // Filtered expenses list
    const listParams = [...scopeParams];
    const filterClauses = [baseWhere];
    if (filters.category && filters.category !== 'All') {
      listParams.push(String(filters.category).trim());
      filterClauses.push(`LOWER(e.category_name) = LOWER($${listParams.length})`);
    }
    if (filters.status && filters.status !== 'All') {
      listParams.push(String(filters.status).trim());
      filterClauses.push(`LOWER(COALESCE(e.approval_status, 'Approved')) = LOWER($${listParams.length})`);
    }
    if (filters.fromDate) {
      listParams.push(filters.fromDate);
      filterClauses.push(`e.expense_date >= $${listParams.length}::date`);
    }
    if (filters.toDate) {
      listParams.push(filters.toDate);
      filterClauses.push(`e.expense_date <= $${listParams.length}::date`);
    }
    if (filters.q) {
      listParams.push(`%${String(filters.q).trim()}%`);
      filterClauses.push(`(e.description ILIKE $${listParams.length} OR e.vendor_name ILIKE $${listParams.length} OR e.invoice_number ILIKE $${listParams.length} OR e.category_name ILIKE $${listParams.length})`);
    }

    const expListRes = await db.query(
      `SELECT e.* FROM expenses e WHERE ${filterClauses.join(' AND ')} ORDER BY e.expense_date DESC, e.created_at DESC;`,
      listParams
    );

    // Financial Transactions for this campaign (no double counting)
    let txRows = [];
    let postedExpenseTxPaise = 0n;
    let postedExpenseTxCount = 0;
    let verifiedIncomePaise = 0n;
    let verifiedIncomeCount = 0;

    if (campaignId) {
      const txRes = await db.query(
        `SELECT * FROM financial_transactions WHERE campaign_id = $1 ORDER BY transaction_date DESC, id DESC;`,
        [campaignId]
      );
      txRows = txRes.rows;

      const txAggRes = await db.query(
        `SELECT
           COALESCE(SUM(amount) FILTER (WHERE transaction_type = 'EXPENSE' AND status != 'Reversed'), 0)::numeric(14,2) AS posted_expense_total,
           COUNT(*) FILTER (WHERE transaction_type = 'EXPENSE' AND status != 'Reversed')::int AS posted_expense_count,
           COALESCE(SUM(amount) FILTER (WHERE transaction_type = 'INCOME' AND status IN ('Posted', 'Verified', 'Completed')), 0)::numeric(14,2) AS verified_income_total,
           COUNT(*) FILTER (WHERE transaction_type = 'INCOME' AND status IN ('Posted', 'Verified', 'Completed'))::int AS verified_income_count
         FROM financial_transactions
         WHERE campaign_id = $1;`,
        [campaignId]
      );
      const tAgg = txAggRes.rows[0] || {};
      postedExpenseTxPaise = toPaise(tAgg.posted_expense_total);
      postedExpenseTxCount = Number(tAgg.posted_expense_count || 0);
      verifiedIncomePaise = toPaise(tAgg.verified_income_total);
      verifiedIncomeCount = Number(tAgg.verified_income_count || 0);
    }

    // Verified payment_transactions linked explicitly by candidate_id / campaign_id (if any exist)
    if (campaignId || ownershipIds.length > 0) {
      const ptRes = await db.query(
        `SELECT COALESCE(SUM(amount), 0)::numeric(14,2) AS pt_total, COUNT(*)::int AS pt_count
         FROM payment_transactions
         WHERE status IN ('captured', 'verified', 'completed', 'paid', 'Paid', 'Verified', 'Completed')
           AND (
             ($1::text IS NOT NULL AND campaign_id::text = $1::text)
             OR candidate_id = ANY($2::text[])
           );`,
        [campaignId ? String(campaignId) : null, ownershipIds]
      );
      verifiedIncomePaise += toPaise(ptRes.rows[0]?.pt_total);
      verifiedIncomeCount += Number(ptRes.rows[0]?.pt_count || 0);
    }

    // Donations table inspection: donations lacks candidate_id & campaign_id — NEVER fabricate attribution
    const donMetaRes = await db.query(`SELECT COUNT(*)::int AS unattributed_count FROM donations;`);
    const unattributedDonationsCount = Number(donMetaRes.rows[0]?.unattributed_count || 0);

    // Audit logs for this candidate/campaign finance scope
    const auditRes = await db.query(
      `SELECT id, user_id, user_email, action, entity_type, entity_id, details, ip_address, created_at
       FROM audit_logs
       WHERE entity_type IN ('campaign_budget', 'campaign_budget_allocation', 'campaign_expense', 'financial_transaction')
         AND (
           (details->>'campaignId' = $1)
           OR (details->>'candidateId' = ANY($2::text[]))
         )
       ORDER BY created_at DESC, id DESC
       LIMIT 100;`,
      [campaignId ? String(campaignId) : '-1', ownershipIds]
    );

    // Decimal-safe exact metrics
    const totalApprovedBudgetPaise = budgetRow ? toPaise(budgetRow.total_budget) : 0n;
    const legacyCampaignBudgetPaise = campaign?.budget_allocated ? toPaise(campaign.budget_allocated) : (campaign?.budget ? toPaise(campaign.budget) : 0n);
    const totalAllocatedPaise = allocations.reduce((acc, a) => acc + toPaise(a.allocatedAmount), 0n);
    const unallocatedPaise = totalApprovedBudgetPaise - totalAllocatedPaise;
    const approvedExpPaise = toPaise(agg.approved_total);
    const pendingExpPaise = toPaise(agg.pending_total);
    const draftExpPaise = toPaise(agg.draft_total);
    const submittedExpPaise = toPaise(agg.submitted_total);
    const rejectedExpPaise = toPaise(agg.rejected_total);
    const remainingBudgetPaise = totalApprovedBudgetPaise - approvedExpPaise;
    const utilizationPct = totalApprovedBudgetPaise > 0n
      ? Number(((Number(approvedExpPaise) / Number(totalApprovedBudgetPaise)) * 100).toFixed(2))
      : 0;

    return {
      scope: {
        candidateId: canonicalCandidateId,
        candidateName: candidate?.candidate_name || campaign?.candidate_name || null,
        campaignId,
        campaignCode: campaign?.campaign_code || null,
        campaignTitle: campaign?.title || null,
        electionType,
        eciStatutoryLimit
      },
      budget: serializeBudget(budgetRow),
      hasBudgetRecord: Boolean(budgetRow),
      legacyCampaignBudget: budgetRow ? null : (legacyCampaignBudgetPaise > 0n ? paiseToNumber(legacyCampaignBudgetPaise) : null),
      allocations,
      revisions,
      metrics: {
        totalApprovedBudget: paiseToNumber(totalApprovedBudgetPaise),
        totalAllocatedBudget: paiseToNumber(totalAllocatedPaise),
        unallocatedBudget: paiseToNumber(unallocatedPaise > 0n ? unallocatedPaise : 0n),
        totalApprovedExpenditure: paiseToNumber(approvedExpPaise),
        pendingExpensesTotal: paiseToNumber(pendingExpPaise),
        draftExpensesTotal: paiseToNumber(draftExpPaise),
        submittedExpensesTotal: paiseToNumber(submittedExpPaise),
        rejectedExpensesTotal: paiseToNumber(rejectedExpPaise),
        remainingBudget: paiseToNumber(remainingBudgetPaise),
        budgetUtilizationPct: utilizationPct,
        verifiedIncomeTotal: paiseToNumber(verifiedIncomePaise),
        verifiedIncomeCount,
        postedExpenseTransactionsTotal: paiseToNumber(postedExpenseTxPaise),
        postedExpenseTransactionsCount: postedExpenseTxCount,
        reconciliationMatched: approvedExpPaise === postedExpenseTxPaise,
        counts: {
          approved: Number(agg.approved_count || 0),
          pending: Number(agg.pending_count || 0),
          rejected: Number(agg.rejected_count || 0),
          total: Number(agg.total_count || 0)
        }
      },
      metricDefinitions: {
        totalApprovedBudget: 'Master approved campaign budget from campaign_budgets.total_budget (0 when not created).',
        totalAllocatedBudget: 'Sum of allocated_amount across campaign_budget_allocations for this budget.',
        totalApprovedExpenditure: 'Sum of expenses.amount where approval_status = Approved (excludes Draft, Submitted, Rejected).',
        pendingExpensesTotal: 'Sum of expenses.amount where approval_status IN (Draft, Submitted) — not yet deducted from remaining budget.',
        rejectedExpensesTotal: 'Sum of expenses.amount where approval_status = Rejected — excluded from expenditure.',
        remainingBudget: 'Total Approved Budget minus Total Approved Expenditure.',
        budgetUtilizationPct: '(Total Approved Expenditure / Total Approved Budget) * 100, rounded to 2 decimals.',
        verifiedIncomeTotal: 'Sum of verified INCOME records in financial_transactions & payment_transactions linked by campaign_id/candidate_id (unattributed donations excluded).'
      },
      donationsSummary: {
        verifiedCandidateIncomeTotal: paiseToNumber(verifiedIncomePaise),
        verifiedIncomeCount,
        donationsAttributionSupported: false,
        unattributedDonationsTableCount: unattributedDonationsCount,
        limitationNotice:
          'Schema limitation: the platform donations table lacks candidate_id and campaign_id foreign keys. Therefore, existing platform donation records cannot be safely attributed to a specific candidate without fabrication and are excluded from candidate income totals.'
      },
      expenses: expListRes.rows.map(serializeExpense),
      financialTransactions: txRows.map((t) => ({
        id: t.id,
        campaignId: t.campaign_id ? Number(t.campaign_id) : null,
        candidateId: t.candidate_id || null,
        transactionType: t.transaction_type || 'INCOME',
        expenseId: t.expense_id || null,
        amount: Number(t.amount),
        category: t.category,
        paymentMethod: t.payment_method || null,
        payeeName: t.payee_name || t.donor_name || null,
        referenceNumber: t.reference_number || null,
        description: t.description || null,
        status: t.status || null,
        eciCompliant: Boolean(t.eci_compliant),
        transactionDate: t.transaction_date ? new Date(t.transaction_date).toISOString().split('T')[0] : null,
        createdBy: t.created_by || null,
        createdAt: t.created_at
      })),
      auditLogs: auditRes.rows
    };
  };

  // ==========================================================================
  // 1. GET /api/campaign-finance/dashboard (Authoritative Batch 5 Dashboard)
  // ==========================================================================
  app.get('/api/campaign-finance/dashboard', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const filters = {
        category: req.query.category || 'All',
        status: req.query.status || 'All',
        fromDate: req.query.fromDate ? parseIsoDateOnly(req.query.fromDate, 'fromDate').value : null,
        toDate: req.query.toDate ? parseIsoDateOnly(req.query.toDate, 'toDate').value : null,
        q: req.query.q || ''
      };

      const payload = await computeFinanceDashboardPayload({ query: safeQuery }, scope, filters);
      return res.json({ success: true, ...payload });
    } catch (err) {
      console.error('[CampaignFinance Dashboard Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 2. POST /api/campaign-finance/budgets (Create Campaign Budget)
  // ==========================================================================
  app.post('/api/campaign-finance/budgets', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();
      const scope = await resolveFinanceScope(req, res, client);
      if (!scope) return;

      if (!scope.campaignId || !scope.canonicalCandidateId) {
        return res.status(409).json({
          success: false,
          error: 'No active campaign is linked to this candidate. Provision a campaign before creating a budget.',
          code: 'CAMPAIGN_REQUIRED'
        });
      }

      const { title, totalBudget, fiscalPeriod, notes, reason } = req.body || {};
      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 200) {
        return res.status(400).json({ success: false, error: 'Budget title is required (3 to 200 characters).', code: 'INVALID_TITLE' });
      }

      const parsedTotal = parseStrictMoney(totalBudget, { allowZero: false, label: 'Total budget' });
      if (!parsedTotal.valid) {
        return res.status(400).json({ success: false, error: parsedTotal.error, code: 'INVALID_AMOUNT' });
      }

      await client.query('BEGIN');

      const existing = await client.query(
        `SELECT id FROM campaign_budgets WHERE campaign_id = $1 FOR UPDATE;`,
        [scope.campaignId]
      );
      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'A master budget already exists for this campaign. Use edit/revise budget instead.',
          code: 'BUDGET_ALREADY_EXISTS'
        });
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const insRes = await client.query(
        `INSERT INTO campaign_budgets (
          campaign_id, candidate_id, title, total_budget, currency, fiscal_period, notes, status, revision_number, created_by, updated_by
        ) VALUES ($1, $2, $3, $4::numeric(14,2), 'INR', $5, $6, 'Active', 1, $7, $7)
        RETURNING *;`,
        [
          scope.campaignId,
          scope.canonicalCandidateId,
          cleanTitle,
          parsedTotal.decimalString,
          fiscalPeriod ? String(fiscalPeriod).trim() : null,
          notes ? String(notes).trim() : null,
          actorId
        ]
      );
      const created = insRes.rows[0];

      // Sync canonical campaign ceiling column inside transaction
      await client.query(
        `UPDATE campaigns SET budget_allocated = $1::numeric(12,2), budget = $1::numeric(15,2), updated_at = NOW() WHERE id = $2;`,
        [parsedTotal.decimalString, scope.campaignId]
      );

      await client.query(
        `INSERT INTO campaign_budget_revisions (
          budget_id, campaign_id, candidate_id, revision_number, change_type,
          previous_total_budget, new_total_budget, previous_values, new_values,
          reason, changed_by, changed_by_name, changed_by_email
        ) VALUES ($1, $2, $3, 1, 'BUDGET_CREATED', NULL, $4::numeric(14,2), NULL, $5::jsonb, $6, $7, $8, $9);`,
        [
          created.id,
          scope.campaignId,
          scope.canonicalCandidateId,
          parsedTotal.decimalString,
          JSON.stringify({ title: cleanTitle, totalBudget: parsedTotal.value, fiscalPeriod: fiscalPeriod || null }),
          reason ? String(reason).trim() : 'Initial campaign budget creation',
          actorId,
          actorName,
          req.user?.email || null
        ]
      );

      await writePlatformAudit(client, req, 'CREATE_CAMPAIGN_BUDGET', 'campaign_budget', created.id, {
        campaignId: scope.campaignId,
        candidateId: scope.canonicalCandidateId,
        title: cleanTitle,
        totalBudget: parsedTotal.value,
        reason: reason || 'Initial campaign budget creation'
      });

      await client.query('COMMIT');
      return res.status(201).json({
        success: true,
        message: 'Campaign budget created and recorded in PostgreSQL.',
        budget: serializeBudget(created)
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Create Budget Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 3. PUT /api/campaign-finance/budgets/:budgetId (Edit / Revise Budget)
  // ==========================================================================
  app.put('/api/campaign-finance/budgets/:budgetId', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const budgetId = Number(req.params.budgetId);
    if (!Number.isInteger(budgetId) || budgetId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid budget ID is required.', code: 'INVALID_BUDGET_ID' });
    }

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      await client.query('BEGIN');

      const bRes = await client.query(`SELECT * FROM campaign_budgets WHERE id = $1 FOR UPDATE;`, [budgetId]);
      if (bRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Campaign budget not found.', code: 'BUDGET_NOT_FOUND' });
      }
      const existing = bRes.rows[0];

      if (!isSuper && !isOwnCandidate(req.user, existing.candidate_id)) {
        await client.query('ROLLBACK');
        logSecurityDenied(req, 'BUDGET_UPDATE_IDOR_DENIED', req.originalUrl, { budgetId, ownerCandidateId: existing.candidate_id });
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot modify another candidate budget.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      const { title, totalBudget, fiscalPeriod, notes, reason } = req.body || {};
      const cleanTitle = title !== undefined ? String(title).trim() : existing.title;
      if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 200) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Budget title must be 3 to 200 characters.', code: 'INVALID_TITLE' });
      }

      const parsedTotal = totalBudget !== undefined
        ? parseStrictMoney(totalBudget, { allowZero: false, label: 'Total budget' })
        : parseStrictMoney(existing.total_budget, { allowZero: false, label: 'Total budget' });

      if (!parsedTotal.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedTotal.error, code: 'INVALID_AMOUNT' });
      }

      const allocSumRes = await client.query(
        `SELECT COALESCE(SUM(allocated_amount), 0)::numeric(14,2) AS allocated_sum
         FROM campaign_budget_allocations WHERE budget_id = $1;`,
        [budgetId]
      );
      const allocatedSumPaise = toPaise(allocSumRes.rows[0]?.allocated_sum);
      if (parsedTotal.paise < allocatedSumPaise) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: `Total budget (₹${parsedTotal.value.toLocaleString('en-IN')}) cannot be lower than existing category allocations (₹${paiseToNumber(allocatedSumPaise).toLocaleString('en-IN')}).`,
          code: 'BUDGET_BELOW_ALLOCATIONS'
        });
      }

      const nextRevision = Number(existing.revision_number || 1) + 1;
      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const updRes = await client.query(
        `UPDATE campaign_budgets
         SET title = $1,
             total_budget = $2::numeric(14,2),
             fiscal_period = $3,
             notes = $4,
             status = 'Revised',
             revision_number = $5,
             updated_by = $6,
             updated_at = NOW()
         WHERE id = $7
         RETURNING *;`,
        [
          cleanTitle,
          parsedTotal.decimalString,
          fiscalPeriod !== undefined ? String(fiscalPeriod).trim() : existing.fiscal_period,
          notes !== undefined ? String(notes).trim() : existing.notes,
          nextRevision,
          actorId,
          budgetId
        ]
      );
      const updated = updRes.rows[0];

      await client.query(
        `UPDATE campaigns SET budget_allocated = $1::numeric(12,2), budget = $1::numeric(15,2), updated_at = NOW() WHERE id = $2;`,
        [parsedTotal.decimalString, existing.campaign_id]
      );

      await client.query(
        `INSERT INTO campaign_budget_revisions (
          budget_id, campaign_id, candidate_id, revision_number, change_type,
          previous_total_budget, new_total_budget, previous_values, new_values,
          reason, changed_by, changed_by_name, changed_by_email
        ) VALUES ($1, $2, $3, $4, 'BUDGET_UPDATED', $5::numeric(14,2), $6::numeric(14,2), $7::jsonb, $8::jsonb, $9, $10, $11, $12);`,
        [
          budgetId,
          existing.campaign_id,
          existing.candidate_id,
          nextRevision,
          existing.total_budget,
          parsedTotal.decimalString,
          JSON.stringify({ title: existing.title, totalBudget: Number(existing.total_budget), fiscalPeriod: existing.fiscal_period, notes: existing.notes }),
          JSON.stringify({ title: updated.title, totalBudget: parsedTotal.value, fiscalPeriod: updated.fiscal_period, notes: updated.notes }),
          reason ? String(reason).trim() : 'Budget revision updated',
          actorId,
          actorName,
          req.user?.email || null
        ]
      );

      await writePlatformAudit(client, req, 'UPDATE_CAMPAIGN_BUDGET', 'campaign_budget', budgetId, {
        campaignId: existing.campaign_id,
        candidateId: existing.candidate_id,
        revisionNumber: nextRevision,
        previousTotalBudget: Number(existing.total_budget),
        newTotalBudget: parsedTotal.value,
        reason: reason || 'Budget revision updated'
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: 'Campaign budget revised and history logged.',
        budget: serializeBudget(updated)
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Update Budget Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 4. POST /api/campaign-finance/budgets/:budgetId/allocations
  // ==========================================================================
  app.post('/api/campaign-finance/budgets/:budgetId/allocations', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const budgetId = Number(req.params.budgetId);
    if (!Number.isInteger(budgetId) || budgetId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid budget ID is required.' });
    }

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      const { categoryName, allocatedAmount, notes, reason, expenseCategoryId } = req.body || {};
      const cleanCat = typeof categoryName === 'string' ? categoryName.trim() : '';
      if (!cleanCat || cleanCat.length < 2 || cleanCat.length > 150) {
        return res.status(400).json({ success: false, error: 'Valid category name is required.', code: 'INVALID_CATEGORY' });
      }

      const parsedAlloc = parseStrictMoney(allocatedAmount, { allowZero: false, label: 'Allocated amount' });
      if (!parsedAlloc.valid) {
        return res.status(400).json({ success: false, error: parsedAlloc.error, code: 'INVALID_AMOUNT' });
      }

      await client.query('BEGIN');

      const bRes = await client.query(`SELECT * FROM campaign_budgets WHERE id = $1 FOR UPDATE;`, [budgetId]);
      if (bRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Campaign budget not found.' });
      }
      const budget = bRes.rows[0];

      if (!isSuper && !isOwnCandidate(req.user, budget.candidate_id)) {
        await client.query('ROLLBACK');
        logSecurityDenied(req, 'ALLOCATION_IDOR_DENIED', req.originalUrl, { budgetId, ownerCandidateId: budget.candidate_id });
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot modify allocations for another candidate.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      const dupCheck = await client.query(
        `SELECT id FROM campaign_budget_allocations WHERE budget_id = $1 AND LOWER(category_name) = LOWER($2);`,
        [budgetId, cleanCat]
      );
      if (dupCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: `Category "${cleanCat}" already has an allocation under this budget. Edit the existing allocation instead.`,
          code: 'DUPLICATE_CATEGORY_ALLOCATION'
        });
      }

      const sumRes = await client.query(
        `SELECT COALESCE(SUM(allocated_amount), 0)::numeric(14,2) AS allocated_sum FROM campaign_budget_allocations WHERE budget_id = $1;`,
        [budgetId]
      );
      const currentSumPaise = toPaise(sumRes.rows[0]?.allocated_sum);
      const budgetPaise = toPaise(budget.total_budget);
      const availablePaise = budgetPaise - currentSumPaise;

      if (parsedAlloc.paise > availablePaise) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: `Allocation exceeds unallocated budget. Available unallocated balance: ₹${paiseToNumber(availablePaise > 0n ? availablePaise : 0n).toLocaleString('en-IN')}.`,
          code: 'ALLOCATION_EXCEEDS_BUDGET'
        });
      }

      let validExpCatId = null;
      if (expenseCategoryId) {
        const ec = await client.query(`SELECT id FROM expense_categories WHERE id = $1 LIMIT 1;`, [String(expenseCategoryId)]);
        if (ec.rows.length > 0) validExpCatId = ec.rows[0].id;
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const insRes = await client.query(
        `INSERT INTO campaign_budget_allocations (
          budget_id, campaign_id, candidate_id, category_name, expense_category_id, allocated_amount, notes, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6::numeric(14,2), $7, $8, $8)
        RETURNING *;`,
        [budgetId, budget.campaign_id, budget.candidate_id, cleanCat, validExpCatId, parsedAlloc.decimalString, notes ? String(notes).trim() : null, actorId]
      );
      const created = insRes.rows[0];

      await client.query(
        `INSERT INTO campaign_budget_revisions (
          budget_id, campaign_id, candidate_id, revision_number, change_type,
          previous_total_budget, new_total_budget, previous_values, new_values,
          reason, changed_by, changed_by_name, changed_by_email
        ) VALUES ($1, $2, $3, $4, 'ALLOCATION_CREATED', $5::numeric(14,2), $5::numeric(14,2), NULL, $6::jsonb, $7, $8, $9, $10);`,
        [
          budgetId,
          budget.campaign_id,
          budget.candidate_id,
          Number(budget.revision_number || 1),
          budget.total_budget,
          JSON.stringify({ allocationId: created.id, categoryName: cleanCat, allocatedAmount: parsedAlloc.value }),
          reason ? String(reason).trim() : `Allocated ₹${parsedAlloc.value} to ${cleanCat}`,
          actorId,
          actorName,
          req.user?.email || null
        ]
      );

      await writePlatformAudit(client, req, 'CREATE_BUDGET_ALLOCATION', 'campaign_budget_allocation', created.id, {
        budgetId,
        campaignId: budget.campaign_id,
        candidateId: budget.candidate_id,
        categoryName: cleanCat,
        allocatedAmount: parsedAlloc.value
      });

      await client.query('COMMIT');
      return res.status(201).json({
        success: true,
        message: `Category allocation for "${cleanCat}" saved.`,
        allocation: {
          id: created.id,
          budgetId: created.budget_id,
          campaignId: created.campaign_id,
          candidateId: created.candidate_id,
          categoryName: created.category_name,
          allocatedAmount: Number(created.allocated_amount),
          notes: created.notes || ''
        }
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Create Allocation Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 5. PUT /api/campaign-finance/budgets/:budgetId/allocations/:allocationId
  // ==========================================================================
  app.put('/api/campaign-finance/budgets/:budgetId/allocations/:allocationId', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const budgetId = Number(req.params.budgetId);
    const allocationId = Number(req.params.allocationId);
    if (!Number.isInteger(budgetId) || !Number.isInteger(allocationId)) {
      return res.status(400).json({ success: false, error: 'Valid budget ID and allocation ID are required.' });
    }

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      const { allocatedAmount, notes, reason } = req.body || {};
      const parsedAlloc = parseStrictMoney(allocatedAmount, { allowZero: true, label: 'Allocated amount' });
      if (!parsedAlloc.valid) {
        return res.status(400).json({ success: false, error: parsedAlloc.error, code: 'INVALID_AMOUNT' });
      }

      await client.query('BEGIN');

      const bRes = await client.query(`SELECT * FROM campaign_budgets WHERE id = $1 FOR UPDATE;`, [budgetId]);
      const aRes = await client.query(`SELECT * FROM campaign_budget_allocations WHERE id = $1 AND budget_id = $2 FOR UPDATE;`, [allocationId, budgetId]);
      if (bRes.rows.length === 0 || aRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Budget or allocation record not found.' });
      }

      const budget = bRes.rows[0];
      const existing = aRes.rows[0];

      if (!isSuper && !isOwnCandidate(req.user, budget.candidate_id)) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot modify another candidate allocation.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      const otherSumRes = await client.query(
        `SELECT COALESCE(SUM(allocated_amount), 0)::numeric(14,2) AS other_sum
         FROM campaign_budget_allocations WHERE budget_id = $1 AND id != $2;`,
        [budgetId, allocationId]
      );
      const otherPaise = toPaise(otherSumRes.rows[0]?.other_sum);
      const budgetPaise = toPaise(budget.total_budget);
      const maxAllowedPaise = budgetPaise - otherPaise;

      if (parsedAlloc.paise > maxAllowedPaise) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: `Updated allocation exceeds total approved budget. Maximum allowed for this category: ₹${paiseToNumber(maxAllowedPaise > 0n ? maxAllowedPaise : 0n).toLocaleString('en-IN')}.`,
          code: 'ALLOCATION_EXCEEDS_BUDGET'
        });
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const updRes = await client.query(
        `UPDATE campaign_budget_allocations
         SET allocated_amount = $1::numeric(14,2),
             notes = $2,
             updated_by = $3,
             updated_at = NOW()
         WHERE id = $4
         RETURNING *;`,
        [parsedAlloc.decimalString, notes !== undefined ? String(notes).trim() : existing.notes, actorId, allocationId]
      );
      const updated = updRes.rows[0];

      await client.query(
        `INSERT INTO campaign_budget_revisions (
          budget_id, campaign_id, candidate_id, revision_number, change_type,
          previous_total_budget, new_total_budget, previous_values, new_values,
          reason, changed_by, changed_by_name, changed_by_email
        ) VALUES ($1, $2, $3, $4, 'ALLOCATION_UPDATED', $5::numeric(14,2), $5::numeric(14,2), $6::jsonb, $7::jsonb, $8, $9, $10, $11);`,
        [
          budgetId,
          budget.campaign_id,
          budget.candidate_id,
          Number(budget.revision_number || 1),
          budget.total_budget,
          JSON.stringify({ categoryName: existing.category_name, allocatedAmount: Number(existing.allocated_amount) }),
          JSON.stringify({ categoryName: updated.category_name, allocatedAmount: parsedAlloc.value }),
          reason ? String(reason).trim() : `Updated allocation for ${existing.category_name}`,
          actorId,
          actorName,
          req.user?.email || null
        ]
      );

      await writePlatformAudit(client, req, 'UPDATE_BUDGET_ALLOCATION', 'campaign_budget_allocation', allocationId, {
        budgetId,
        campaignId: budget.campaign_id,
        candidateId: budget.candidate_id,
        categoryName: existing.category_name,
        previousAmount: Number(existing.allocated_amount),
        newAmount: parsedAlloc.value
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: `Allocation for "${existing.category_name}" updated.`,
        allocation: {
          id: updated.id,
          budgetId: updated.budget_id,
          campaignId: updated.campaign_id,
          candidateId: updated.candidate_id,
          categoryName: updated.category_name,
          allocatedAmount: Number(updated.allocated_amount),
          notes: updated.notes || ''
        }
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Update Allocation Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 6. GET /api/campaign-finance/expenses/list
  // ==========================================================================
  app.get('/api/campaign-finance/expenses/list', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const filters = {
        category: req.query.category || 'All',
        status: req.query.status || 'All',
        fromDate: req.query.fromDate ? parseIsoDateOnly(req.query.fromDate, 'fromDate').value : null,
        toDate: req.query.toDate ? parseIsoDateOnly(req.query.toDate, 'toDate').value : null,
        q: req.query.q || ''
      };

      const payload = await computeFinanceDashboardPayload({ query: safeQuery }, scope, filters);
      return res.json({
        success: true,
        count: payload.expenses.length,
        expenses: payload.expenses,
        metrics: payload.metrics
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 7. POST /api/campaign-finance/expenses/create
  // Records expense in Draft or Submitted status WITHOUT duplicate txn posting.
  // ==========================================================================
  app.post('/api/campaign-finance/expenses/create', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const scope = await resolveFinanceScope(req, res, client);
      if (!scope) return;

      if (!scope.campaignId || !scope.canonicalCandidateId) {
        return res.status(409).json({
          success: false,
          error: 'No active campaign is linked to this candidate. Cannot record campaign expense.',
          code: 'CAMPAIGN_REQUIRED'
        });
      }

      const {
        description,
        categoryName,
        amount,
        expenseDate,
        paymentMode,
        vendorName,
        vendorPan,
        invoiceNumber,
        supportingDocRef,
        isEciVerified,
        submitForApproval
      } = req.body || {};

      const cleanDesc = typeof description === 'string' ? description.trim() : '';
      if (!cleanDesc || cleanDesc.length < 3) {
        return res.status(400).json({ success: false, error: 'Expense description is required (at least 3 characters).', code: 'INVALID_DESCRIPTION' });
      }

      const cleanCat = typeof categoryName === 'string' ? categoryName.trim() : '';
      if (!cleanCat) {
        return res.status(400).json({ success: false, error: 'Expense category is required.', code: 'INVALID_CATEGORY' });
      }

      const cleanVendor = typeof vendorName === 'string' ? vendorName.trim() : '';
      if (!cleanVendor) {
        return res.status(400).json({ success: false, error: 'Payee or vendor name is required.', code: 'INVALID_VENDOR' });
      }

      const parsedAmount = parseStrictMoney(amount, { allowZero: false, label: 'Expense amount' });
      if (!parsedAmount.valid) {
        return res.status(400).json({ success: false, error: parsedAmount.error, code: 'INVALID_AMOUNT' });
      }

      const parsedDate = parseIsoDateOnly(expenseDate, 'Expense date');
      if (!parsedDate.valid) {
        return res.status(400).json({ success: false, error: parsedDate.error, code: 'INVALID_DATE' });
      }

      if (!isSafeDocRef(supportingDocRef)) {
        return res.status(400).json({ success: false, error: 'Supporting document reference or URL scheme is invalid or unsafe.', code: 'INVALID_DOC_REF' });
      }
      if (paymentMode !== undefined && paymentMode !== null && (typeof paymentMode !== 'string' || paymentMode.trim().length > 100)) {
        return res.status(400).json({ success: false, error: 'Payment mode must be a valid string under 100 characters.', code: 'INVALID_PAYMENT_MODE' });
      }

      const shouldSubmit = Boolean(submitForApproval);
      const initialStatus = shouldSubmit ? 'Submitted' : 'Draft';
      const expId = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      await client.query('BEGIN');

      // Link matching budget_allocation_id if one exists for this campaign
      const allocRes = await client.query(
        `SELECT id, expense_category_id FROM campaign_budget_allocations
         WHERE campaign_id = $1 AND LOWER(category_name) = LOWER($2) LIMIT 1;`,
        [scope.campaignId, cleanCat]
      );
      const allocRow = allocRes.rows[0] || null;

      let validCatId = allocRow?.expense_category_id || null;
      if (!validCatId) {
        const ecRes = await client.query(`SELECT id FROM expense_categories WHERE LOWER(name) = LOWER($1) LIMIT 1;`, [cleanCat]);
        validCatId = ecRes.rows[0]?.id || null;
      }

      const insRes = await client.query(
        `INSERT INTO expenses (
          id, category_id, category_name, amount, vendor_name, vendor_pan, invoice_number,
          invoice_url, supporting_doc_ref, description, payment_mode, is_eci_verified,
          candidate_id, campaign_id, budget_allocation_id, expense_date,
          approval_status, status, submitted_at, submitted_by, created_by, created_by_name, updated_by, updated_at
        ) VALUES (
          $1, $2, $3, $4::numeric(14,2), $5, $6, $7,
          $8, $8, $9, $10, $11,
          $12, $13, $14, $15::date,
          $16, $16, $17, $18, $19, $20, $19, NOW()
        )
        RETURNING *;`,
        [
          expId,
          validCatId,
          cleanCat,
          parsedAmount.decimalString,
          cleanVendor,
          vendorPan ? String(vendorPan).trim() : null,
          invoiceNumber ? String(invoiceNumber).trim() : null,
          supportingDocRef ? String(supportingDocRef).trim() : null,
          cleanDesc,
          paymentMode ? String(paymentMode).trim() : 'Bank Transfer (NEFT/RTGS)',
          isEciVerified !== undefined ? Boolean(isEciVerified) : true,
          scope.canonicalCandidateId,
          scope.campaignId,
          allocRow?.id || null,
          parsedDate.value,
          initialStatus,
          shouldSubmit ? new Date() : null,
          shouldSubmit ? actorId : null,
          actorId,
          actorName
        ]
      );
      const created = insRes.rows[0];

      await client.query(
        `INSERT INTO expense_approval_history (
          expense_id, campaign_id, candidate_id, action, previous_status, new_status,
          previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
        ) VALUES ($1, $2, $3, 'CREATED', NULL, 'Draft', NULL, $4::jsonb, $5, $6, $7, $8, $9);`,
        [
          expId,
          scope.campaignId,
          scope.canonicalCandidateId,
          JSON.stringify({
            description: cleanDesc,
            categoryName: cleanCat,
            amount: parsedAmount.value,
            expenseDate: parsedDate.value,
            vendorName: cleanVendor,
            invoiceNumber: invoiceNumber || null,
            supportingDocRef: supportingDocRef || null
          }),
          'Expense recorded',
          actorId,
          actorName,
          req.user?.email || null,
          req.user?.role || null
        ]
      );

      if (shouldSubmit) {
        await client.query(
          `INSERT INTO expense_approval_history (
            expense_id, campaign_id, candidate_id, action, previous_status, new_status,
            remarks, actor_id, actor_name, actor_email, actor_role
          ) VALUES ($1, $2, $3, 'SUBMITTED', 'Draft', 'Submitted', 'Submitted for approval upon creation', $4, $5, $6, $7);`,
          [expId, scope.campaignId, scope.canonicalCandidateId, actorId, actorName, req.user?.email || null, req.user?.role || null]
        );
      }

      await writePlatformAudit(client, req, shouldSubmit ? 'CREATE_AND_SUBMIT_EXPENSE' : 'CREATE_EXPENSE', 'campaign_expense', expId, {
        campaignId: scope.campaignId,
        candidateId: scope.canonicalCandidateId,
        categoryName: cleanCat,
        amount: parsedAmount.value,
        approvalStatus: initialStatus
      });

      await client.query('COMMIT');
      return res.status(201).json({
        success: true,
        message: shouldSubmit ? 'Expense recorded and submitted for approval.' : 'Expense saved as Draft.',
        expense: serializeExpense(created)
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Create Expense Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 8. PUT /api/campaign-finance/expenses/:id (Edit Permitted Expense Fields)
  // Approved expenses are immutable to preserve ledger integrity.
  // ==========================================================================
  app.put('/api/campaign-finance/expenses/:id', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const expId = String(req.params.id || '').trim();
    if (!expId) return res.status(400).json({ success: false, error: 'Expense ID is required.' });

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      await client.query('BEGIN');

      const curRes = await client.query(`SELECT * FROM expenses WHERE id = $1 FOR UPDATE;`, [expId]);
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      const existing = curRes.rows[0];

      if (!isSuper && (!existing.candidate_id || !isOwnCandidate(req.user, existing.candidate_id))) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot edit another candidate expense.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      if (existing.approval_status === 'Approved') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Approved expenses are financially locked and posted to the transaction ledger. They cannot be edited.',
          code: 'EXPENSE_LOCKED_APPROVED'
        });
      }

      const {
        description,
        categoryName,
        amount,
        expenseDate,
        paymentMode,
        vendorName,
        vendorPan,
        invoiceNumber,
        supportingDocRef,
        reason
      } = req.body || {};

      const nextDesc = description !== undefined ? String(description).trim() : existing.description;
      if (!nextDesc || nextDesc.length < 3) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Expense description must be at least 3 characters.' });
      }

      const nextCat = categoryName !== undefined ? String(categoryName).trim() : existing.category_name;
      if (!nextCat) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Expense category is required.' });
      }

      const nextVendor = vendorName !== undefined ? String(vendorName).trim() : existing.vendor_name;
      if (!nextVendor) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Payee/vendor name is required.' });
      }

      const parsedAmount = amount !== undefined
        ? parseStrictMoney(amount, { allowZero: false, label: 'Expense amount' })
        : parseStrictMoney(existing.amount, { allowZero: false, label: 'Expense amount' });
      if (!parsedAmount.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedAmount.error, code: 'INVALID_AMOUNT' });
      }

      const existingDateStr = existing.expense_date ? new Date(existing.expense_date).toISOString().split('T')[0] : null;
      const parsedDate = expenseDate !== undefined
        ? parseIsoDateOnly(expenseDate, 'Expense date')
        : { valid: true, value: existingDateStr };
      if (!parsedDate.valid) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: parsedDate.error, code: 'INVALID_DATE' });
      }
      if (supportingDocRef !== undefined && !isSafeDocRef(supportingDocRef)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Supporting document reference or URL scheme is invalid or unsafe.', code: 'INVALID_DOC_REF' });
      }
      if (paymentMode !== undefined && paymentMode !== null && (typeof paymentMode !== 'string' || paymentMode.trim().length > 100)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Payment mode must be a valid string under 100 characters.', code: 'INVALID_PAYMENT_MODE' });
      }

      let nextAllocId = existing.budget_allocation_id;
      if (existing.campaign_id && nextCat.toLowerCase() !== String(existing.category_name).toLowerCase()) {
        const allocRes = await client.query(
          `SELECT id FROM campaign_budget_allocations WHERE campaign_id = $1 AND LOWER(category_name) = LOWER($2) LIMIT 1;`,
          [existing.campaign_id, nextCat]
        );
        nextAllocId = allocRes.rows[0]?.id || null;
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const updRes = await client.query(
        `UPDATE expenses
         SET description = $1,
             category_name = $2,
             budget_allocation_id = $3,
             amount = $4::numeric(14,2),
             expense_date = $5::date,
             payment_mode = $6,
             vendor_name = $7,
             vendor_pan = $8,
             invoice_number = $9,
             supporting_doc_ref = $10,
             invoice_url = $10,
             updated_by = $11,
             updated_at = NOW()
         WHERE id = $12
         RETURNING *;`,
        [
          nextDesc,
          nextCat,
          nextAllocId,
          parsedAmount.decimalString,
          parsedDate.value,
          paymentMode !== undefined ? String(paymentMode).trim() : existing.payment_mode,
          nextVendor,
          vendorPan !== undefined ? String(vendorPan).trim() : existing.vendor_pan,
          invoiceNumber !== undefined ? String(invoiceNumber).trim() : existing.invoice_number,
          supportingDocRef !== undefined ? String(supportingDocRef).trim() : existing.supporting_doc_ref,
          actorId,
          expId
        ]
      );
      const updated = updRes.rows[0];

      const prevVals = {
        description: existing.description,
        categoryName: existing.category_name,
        amount: Number(existing.amount),
        expenseDate: existingDateStr,
        vendorName: existing.vendor_name,
        paymentMode: existing.payment_mode,
        invoiceNumber: existing.invoice_number,
        supportingDocRef: existing.supporting_doc_ref
      };
      const newVals = {
        description: updated.description,
        categoryName: updated.category_name,
        amount: Number(updated.amount),
        expenseDate: parsedDate.value,
        vendorName: updated.vendor_name,
        paymentMode: updated.payment_mode,
        invoiceNumber: updated.invoice_number,
        supportingDocRef: updated.supporting_doc_ref
      };

      await client.query(
        `INSERT INTO expense_approval_history (
          expense_id, campaign_id, candidate_id, action, previous_status, new_status,
          previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
        ) VALUES ($1, $2, $3, 'UPDATED', $4, $4, $5::jsonb, $6::jsonb, $7, $8, $9, $10, $11);`,
        [
          expId,
          existing.campaign_id,
          existing.candidate_id,
          existing.approval_status,
          JSON.stringify(prevVals),
          JSON.stringify(newVals),
          reason ? String(reason).trim() : 'Expense details updated',
          actorId,
          actorName,
          req.user?.email || null,
          req.user?.role || null
        ]
      );

      await writePlatformAudit(client, req, 'UPDATE_EXPENSE', 'campaign_expense', expId, {
        campaignId: existing.campaign_id,
        candidateId: existing.candidate_id,
        previousValues: prevVals,
        newValues: newVals
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: 'Expense updated and change history recorded.',
        expense: serializeExpense(updated)
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      console.error('[CampaignFinance Update Expense Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 9. POST /api/campaign-finance/expenses/:id/submit
  // ==========================================================================
  app.post('/api/campaign-finance/expenses/:id/submit', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const expId = String(req.params.id || '').trim();
    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      await client.query('BEGIN');

      const curRes = await client.query(`SELECT * FROM expenses WHERE id = $1 FOR UPDATE;`, [expId]);
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      const existing = curRes.rows[0];

      if (!isSuper && (!existing.candidate_id || !isOwnCandidate(req.user, existing.candidate_id))) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot submit another candidate expense.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      if (existing.approval_status === 'Approved') {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, error: 'Expense is already approved.' });
      }
      if (existing.approval_status === 'Submitted') {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, error: 'Expense is already submitted for approval.' });
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const updRes = await client.query(
        `UPDATE expenses
         SET approval_status = 'Submitted',
             status = 'Submitted',
             submitted_at = NOW(),
             submitted_by = $1,
             updated_by = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *;`,
        [actorId, expId]
      );

      await client.query(
        `INSERT INTO expense_approval_history (
          expense_id, campaign_id, candidate_id, action, previous_status, new_status,
          remarks, actor_id, actor_name, actor_email, actor_role
        ) VALUES ($1, $2, $3, 'SUBMITTED', $4, 'Submitted', $5, $6, $7, $8, $9);`,
        [
          expId,
          existing.campaign_id,
          existing.candidate_id,
          existing.approval_status,
          req.body?.remarks ? String(req.body.remarks).trim() : 'Submitted for financial approval',
          actorId,
          actorName,
          req.user?.email || null,
          req.user?.role || null
        ]
      );

      await writePlatformAudit(client, req, 'SUBMIT_EXPENSE', 'campaign_expense', expId, {
        campaignId: existing.campaign_id,
        candidateId: existing.candidate_id,
        previousStatus: existing.approval_status,
        newStatus: 'Submitted',
        amount: Number(existing.amount)
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: 'Expense submitted for approval.',
        expense: serializeExpense(updRes.rows[0])
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 10. POST /api/campaign-finance/expenses/:id/approve
  // Atomically approves expense AND posts 1 financial_transactions EXPENSE row.
  // Duplicate posting strictly prevented via FOR UPDATE lock + unique index.
  // ==========================================================================
  app.post('/api/campaign-finance/expenses/:id/approve', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const expId = String(req.params.id || '').trim();
    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      await client.query('BEGIN');

      const curRes = await client.query(`SELECT * FROM expenses WHERE id = $1 FOR UPDATE;`, [expId]);
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      const existing = curRes.rows[0];

      if (!isSuper && (!existing.candidate_id || !isOwnCandidate(req.user, existing.candidate_id))) {
        await client.query('ROLLBACK');
        logSecurityDenied(req, 'EXPENSE_APPROVE_IDOR_DENIED', req.originalUrl, { expId, ownerCandidateId: existing.candidate_id });
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot approve another candidate expense.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      if (existing.approval_status === 'Approved') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Expense is already approved and posted to the financial ledger.',
          code: 'ALREADY_APPROVED'
        });
      }
      if (existing.approval_status === 'Rejected') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Rejected expenses must be edited and resubmitted before approval.',
          code: 'EXPENSE_REJECTED_RESUBMIT_REQUIRED'
        });
      }

      // Check existing active EXPENSE transaction to prevent duplicate posting
      const existingTxRes = await client.query(
        `SELECT * FROM financial_transactions
         WHERE expense_id = $1 AND transaction_type = 'EXPENSE' AND status != 'Reversed'
         LIMIT 1;`,
        [expId]
      );

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      let postedTx = existingTxRes.rows[0] || null;
      if (!postedTx) {
        const txInsRes = await client.query(
          `INSERT INTO financial_transactions (
            campaign_id, candidate_id, transaction_type, expense_id, amount, category,
            payment_method, payee_name, reference_number, description, status, eci_compliant,
            transaction_date, created_by
          ) VALUES (
            $1, $2, 'EXPENSE', $3, $4::numeric(14,2), $5,
            $6, $7, $8, $9, 'Posted', $10,
            $11::date, $12
          )
          RETURNING *;`,
          [
            existing.campaign_id,
            existing.candidate_id,
            expId,
            existing.amount,
            existing.category_name,
            existing.payment_mode || 'Bank Transfer (NEFT/RTGS)',
            existing.vendor_name || null,
            existing.invoice_number || existing.supporting_doc_ref || expId,
            existing.description || existing.category_name,
            existing.is_eci_verified !== false,
            existing.expense_date,
            actorId
          ]
        );
        postedTx = txInsRes.rows[0];
      }

      // Link matching budget_allocation_id if not yet linked and matching allocation exists
      let effectiveAllocId = existing.budget_allocation_id || null;
      if (!effectiveAllocId && existing.campaign_id && existing.category_name) {
        const allocMatch = await client.query(
          `SELECT id FROM campaign_budget_allocations WHERE campaign_id = $1 AND LOWER(category_name) = LOWER($2) LIMIT 1;`,
          [existing.campaign_id, existing.category_name]
        );
        effectiveAllocId = allocMatch.rows[0]?.id || null;
      }

      const updRes = await client.query(
        `UPDATE expenses
         SET approval_status = 'Approved',
             status = 'Approved',
             approved_at = NOW(),
             approved_by = $1,
             approved_by_name = $2,
             financial_transaction_id = $3,
             budget_allocation_id = COALESCE(budget_allocation_id, $4),
             updated_by = $1,
             updated_at = NOW()
         WHERE id = $5
         RETURNING *;`,
        [actorId, actorName, postedTx.id, effectiveAllocId, expId]
      );

      await client.query(
        `INSERT INTO expense_approval_history (
          expense_id, campaign_id, candidate_id, action, previous_status, new_status,
          previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
        ) VALUES ($1, $2, $3, 'APPROVED', $4, 'Approved', $5::jsonb, $6::jsonb, $7, $8, $9, $10, $11);`,
        [
          expId,
          existing.campaign_id,
          existing.candidate_id,
          existing.approval_status,
          JSON.stringify({ approvalStatus: existing.approval_status }),
          JSON.stringify({ approvalStatus: 'Approved', financialTransactionId: postedTx.id }),
          req.body?.remarks ? String(req.body.remarks).trim() : 'Approved and posted to financial_transactions',
          actorId,
          actorName,
          req.user?.email || null,
          req.user?.role || null
        ]
      );

      await writePlatformAudit(client, req, 'APPROVE_EXPENSE', 'campaign_expense', expId, {
        campaignId: existing.campaign_id,
        candidateId: existing.candidate_id,
        amount: Number(existing.amount),
        categoryName: existing.category_name,
        financialTransactionId: postedTx.id
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: 'Expense approved and posted to financial transactions ledger.',
        expense: serializeExpense(updRes.rows[0]),
        financialTransaction: {
          id: postedTx.id,
          campaignId: postedTx.campaign_id,
          candidateId: postedTx.candidate_id,
          transactionType: postedTx.transaction_type,
          expenseId: postedTx.expense_id,
          amount: Number(postedTx.amount),
          status: postedTx.status
        }
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      if (err?.code === '23505') {
        return res.status(409).json({
          success: false,
          error: 'Expense has already been approved and posted to the financial ledger.',
          code: 'ALREADY_APPROVED'
        });
      }
      console.error('[CampaignFinance Approve Expense Error]', err);
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 11. POST /api/campaign-finance/expenses/:id/reject
  // ==========================================================================
  app.post('/api/campaign-finance/expenses/:id/reject', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    const expId = String(req.params.id || '').trim();
    const reason = typeof req.body?.rejectionReason === 'string'
      ? req.body.rejectionReason.trim()
      : (typeof req.body?.reason === 'string' ? req.body.reason.trim() : '');

    if (!reason || reason.length < 3) {
      return res.status(400).json({ success: false, error: 'A rejection reason (at least 3 characters) is required.', code: 'REASON_REQUIRED' });
    }

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();

      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      await client.query('BEGIN');

      const curRes = await client.query(`SELECT * FROM expenses WHERE id = $1 FOR UPDATE;`, [expId]);
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      const existing = curRes.rows[0];

      if (!isSuper && (!existing.candidate_id || !isOwnCandidate(req.user, existing.candidate_id))) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot reject another candidate expense.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      if (existing.approval_status === 'Approved') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          error: 'Approved expenses have already been posted to the financial ledger and cannot be rejected directly.',
          code: 'CANNOT_REJECT_APPROVED'
        });
      }
      if (existing.approval_status === 'Rejected') {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, error: 'Expense is already rejected.' });
      }

      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      const updRes = await client.query(
        `UPDATE expenses
         SET approval_status = 'Rejected',
             status = 'Rejected',
             rejected_at = NOW(),
             rejected_by = $1,
             rejection_reason = $2,
             updated_by = $1,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *;`,
        [actorId, reason, expId]
      );

      await client.query(
        `INSERT INTO expense_approval_history (
          expense_id, campaign_id, candidate_id, action, previous_status, new_status,
          previous_values, new_values, remarks, actor_id, actor_name, actor_email, actor_role
        ) VALUES ($1, $2, $3, 'REJECTED', $4, 'Rejected', $5::jsonb, $6::jsonb, $7, $8, $9, $10, $11);`,
        [
          expId,
          existing.campaign_id,
          existing.candidate_id,
          existing.approval_status,
          JSON.stringify({ approvalStatus: existing.approval_status }),
          JSON.stringify({ approvalStatus: 'Rejected', rejectionReason: reason }),
          reason,
          actorId,
          actorName,
          req.user?.email || null,
          req.user?.role || null
        ]
      );

      await writePlatformAudit(client, req, 'REJECT_EXPENSE', 'campaign_expense', expId, {
        campaignId: existing.campaign_id,
        candidateId: existing.candidate_id,
        amount: Number(existing.amount),
        rejectionReason: reason
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: 'Expense rejected and audit entry recorded.',
        expense: serializeExpense(updRes.rows[0])
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 12. GET /api/campaign-finance/expenses/:id/history (Immutable Read-Only)
  // ==========================================================================
  app.get('/api/campaign-finance/expenses/:id/history', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const authGuard = enforceFinancialAuthority(req, res);
      if (!authGuard) return;
      const { isSuper } = authGuard;

      const expId = String(req.params.id || '').trim();
      const expRes = await safeQuery(`SELECT * FROM expenses WHERE id = $1 LIMIT 1;`, [expId]);
      if (expRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      const existing = expRes.rows[0];
      if (!isSuper && (!existing.candidate_id || !isOwnCandidate(req.user, existing.candidate_id))) {
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot access history for another candidate expense.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      const histRes = await safeQuery(
        `SELECT * FROM expense_approval_history WHERE expense_id = $1 ORDER BY created_at DESC, id DESC;`,
        [expId]
      );
      const txRes = existing.financial_transaction_id
        ? await safeQuery(`SELECT * FROM financial_transactions WHERE id = $1 LIMIT 1;`, [existing.financial_transaction_id])
        : { rows: [] };

      return res.json({
        success: true,
        expense: serializeExpense(existing),
        history: histRes.rows,
        financialTransaction: txRes.rows[0] || null
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 13. GET /api/campaign-finance/transactions & /audit-history (Read-Only)
  // ==========================================================================
  app.get('/api/campaign-finance/transactions', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const payload = await computeFinanceDashboardPayload({ query: safeQuery }, scope);
      return res.json({
        success: true,
        count: payload.financialTransactions.length,
        transactions: payload.financialTransactions,
        reconciliation: {
          approvedExpensesTotal: payload.metrics.totalApprovedExpenditure,
          postedExpenseTransactionsTotal: payload.metrics.postedExpenseTransactionsTotal,
          reconciliationMatched: payload.metrics.reconciliationMatched
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/campaign-finance/audit-history', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const payload = await computeFinanceDashboardPayload({ query: safeQuery }, scope);
      return res.json({
        success: true,
        auditLogs: payload.auditLogs,
        revisions: payload.revisions
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 14. GET /api/campaign-finance/summary (Backwards-Compatible + Enriched)
  // ==========================================================================
  app.get('/api/campaign-finance/summary', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const dashboard = await computeFinanceDashboardPayload({ query: safeQuery }, scope);
      const m = dashboard.metrics;
      const eciLimit = dashboard.scope.eciStatutoryLimit;

      // Keep legacy summary shape intact while supplying real database numbers
      const categoriesSummary = dashboard.allocations.length > 0
        ? dashboard.allocations.map((a) => ({
            id: a.id,
            name: a.categoryName,
            description: a.notes || '',
            allocated: a.allocatedAmount,
            spent: a.approvedSpent,
            remaining: Math.max(0, a.remainingAmount),
            utilizationPct: a.utilizationPct,
            alertStatus: a.utilizationPct >= 100 ? 'OVER_BUDGET' : a.utilizationPct >= 95 ? 'CRITICAL' : a.utilizationPct >= 80 ? 'WARNING' : 'NORMAL',
            isStatutory: true,
            eciLimitCode: null,
            expenseCount: a.approvedCount
          }))
        : [];

      const totalBudgetForCard = dashboard.hasBudgetRecord
        ? m.totalApprovedBudget
        : (dashboard.legacyCampaignBudget ?? 0);

      const remaining = Math.max(0, totalBudgetForCard - m.totalApprovedExpenditure);
      const utilPct = totalBudgetForCard > 0
        ? parseFloat(((m.totalApprovedExpenditure / totalBudgetForCard) * 100).toFixed(2))
        : 0;

      const eciHeadroom = Math.max(0, eciLimit - m.totalApprovedExpenditure);
      const eciUtilizationPct = eciLimit > 0 ? parseFloat(((m.totalApprovedExpenditure / eciLimit) * 100).toFixed(2)) : 0;

      return res.json({
        success: true,
        campaign: {
          id: dashboard.scope.campaignId,
          title: dashboard.scope.campaignTitle || dashboard.scope.candidateName || 'Campaign Finance Scope',
          candidateName: dashboard.scope.candidateName || 'Assigned Candidate',
          constituencyName: scope.candidate?.constituency_name || scope.campaign?.constituency_name || 'Constituency',
          electionType: dashboard.scope.electionType
        },
        fundraising: {
          totalRaised: m.verifiedIncomeTotal,
          pendingRaised: 0,
          fundraisingGoal: totalBudgetForCard,
          remainingTarget: Math.max(0, totalBudgetForCard - m.verifiedIncomeTotal),
          completionPct: totalBudgetForCard > 0 ? parseFloat(((m.verifiedIncomeTotal / totalBudgetForCard) * 100).toFixed(1)) : 0,
          totalTransactions: m.verifiedIncomeCount,
          uniqueDonorsCount: m.verifiedIncomeCount,
          avgContribution: m.verifiedIncomeCount > 0 ? Math.round(m.verifiedIncomeTotal / m.verifiedIncomeCount) : 0,
          categoryBreakdown: {},
          donationsAttributionSupported: false,
          limitationNotice: dashboard.donationsSummary.limitationNotice
        },
        expenditure: {
          totalSpent: m.totalApprovedExpenditure,
          pendingExpensesTotal: m.pendingExpensesTotal,
          rejectedExpensesTotal: m.rejectedExpensesTotal,
          totalExpenseCount: m.counts.approved,
          categories: categoriesSummary
        },
        reconciliation: {
          totalBudgetAllocated: totalBudgetForCard,
          hasBudgetRecord: dashboard.hasBudgetRecord,
          totalAllocatedToCategories: m.totalAllocatedBudget,
          totalSpent: m.totalApprovedExpenditure,
          remainingBudgetBuffer: remaining,
          netAvailableCash: Math.max(0, m.verifiedIncomeTotal - m.totalApprovedExpenditure),
          overallUtilizationPct: utilPct,
          overallAlertStatus: utilPct >= 100 ? 'OVER_BUDGET' : utilPct >= 95 ? 'CRITICAL' : utilPct >= 80 ? 'WARNING' : 'NORMAL'
        },
        eciCompliance: {
          statutoryLimit: eciLimit,
          totalSpent: m.totalApprovedExpenditure,
          statutoryHeadroom: eciHeadroom,
          statutoryUtilizationPct: eciUtilizationPct,
          isCompliant: m.totalApprovedExpenditure <= eciLimit
        },
        runwayAndBurn: {
          elapsedDays: 1,
          remainingDays: 0,
          dailyBurnRate: m.totalApprovedExpenditure,
          budgetRunwayDays: null,
          eciRunwayDays: null,
          effectiveRunwayDays: null
        },
        voterIntelligence: {
          totalVoterContacts: 0,
          cpvc: 'N/A'
        },
        cycleProgression: [],
        batch5: dashboard
      });
    } catch (err) {
      console.error('Error in /api/campaign-finance/summary:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 15. Contributions / Donations (Read-only limitation enforced honestly)
  // ==========================================================================
  app.get('/api/campaign-finance/contributions', requireAuth, async (req, res) => {
    try {
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      // Donations table lacks candidate_id & campaign_id: never fabricate candidate attribution
      if (scope.canonicalCandidateId || scope.campaignId || !scope.isSuper) {
        return res.json({
          success: true,
          count: 0,
          data: [],
          attributionSupported: false,
          limitationNotice:
            'Donations table does not store candidate_id or campaign_id ownership keys; unattributed platform donations are excluded from candidate totals.'
        });
      }

      const result = await safeQuery(`SELECT * FROM donations ORDER BY created_at DESC;`);
      return res.json({
        success: true,
        count: result.rows.length,
        data: result.rows,
        attributionSupported: false,
        note: 'Global unattributed platform donation records (SuperAdmin global scope only).'
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/campaign-finance/contributions', requireAuth, async (req, res) => {
    try {
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;
      if (!scope.isSuper) {
        return res.status(403).json({
          success: false,
          error: 'Unattributed global donations endpoint is restricted to SuperAdmin.',
          code: 'FORBIDDEN_ROLE_ACCESS'
        });
      }
      const { donorName, email, phone, amount, paymentMethod, status } = req.body || {};
      const parsed = parseStrictMoney(amount, { allowZero: false, label: 'Contribution amount' });
      if (!donorName || !parsed.valid) {
        return res.status(400).json({ success: false, error: 'Valid donor name and positive contribution amount are required.' });
      }
      const txnId = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const insertRes = await safeQuery(
        `INSERT INTO donations (donor_name, email, phone, amount, currency, transaction_id, payment_method, status, created_at)
         VALUES ($1, $2, $3, $4::numeric(12,2), 'INR', $5, $6, $7, NOW()) RETURNING *;`,
        [String(donorName).trim(), email || null, phone || null, parsed.decimalString, txnId, paymentMethod || 'UPI', status || 'Verified']
      );
      await writePlatformAudit({ query: safeQuery }, req, 'RECORD_CONTRIBUTION', 'donations', insertRes.rows[0].id, {
        donorName,
        amount: parsed.value,
        paymentMethod: paymentMethod || 'UPI'
      });
      return res.json({ success: true, message: 'Contribution recorded successfully', data: insertRes.rows[0] });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 16. POST /api/campaign-finance/budgets/reallocate (Transactional Reallocation)
  // ==========================================================================
  app.post('/api/campaign-finance/budgets/reallocate', requireAuth, async (req, res) => {
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });

    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();
      const scope = await resolveFinanceScope(req, res, client);
      if (!scope) return;

      const { sourceAllocationId, destinationAllocationId, amount, reason } = req.body || {};
      const parsed = parseStrictMoney(amount, { allowZero: false, label: 'Reallocation amount' });
      if (!sourceAllocationId || !destinationAllocationId || !parsed.valid || String(sourceAllocationId) === String(destinationAllocationId)) {
        return res.status(400).json({ success: false, error: 'Distinct source, destination allocation IDs, and valid positive amount are required.' });
      }

      await client.query('BEGIN');
      const srcRes = await client.query(`SELECT * FROM campaign_budget_allocations WHERE id = $1 FOR UPDATE;`, [Number(sourceAllocationId)]);
      const dstRes = await client.query(`SELECT * FROM campaign_budget_allocations WHERE id = $1 FOR UPDATE;`, [Number(destinationAllocationId)]);

      if (srcRes.rows.length === 0 || dstRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Source or destination budget allocation not found.' });
      }

      const src = srcRes.rows[0];
      const dst = dstRes.rows[0];

      if (src.budget_id !== dst.budget_id) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: 'Cannot reallocate across different campaign budgets.' });
      }
      const budRes = await client.query(`SELECT * FROM campaign_budgets WHERE id = $1 FOR UPDATE;`, [src.budget_id]);
      const parentBudget = budRes.rows[0];
      if (!parentBudget) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Parent campaign budget not found.' });
      }

      if (!scope.isSuper && !isOwnCandidate(req.user, src.candidate_id)) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, error: 'Forbidden: Cannot reallocate another candidate budget.', code: 'FORBIDDEN_CANDIDATE_ACCESS' });
      }

      const srcAllocPaise = toPaise(src.allocated_amount);
      if (srcAllocPaise < parsed.paise) {
        await client.query('ROLLBACK');
        return res.status(400).json({ success: false, error: `Insufficient allocation in ${src.category_name}.` });
      }

      const newSrcStr = paiseToDecimalString(srcAllocPaise - parsed.paise);
      const newDstStr = paiseToDecimalString(toPaise(dst.allocated_amount) + parsed.paise);
      const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
      const actorName = req.user?.name || req.user?.candidateName || req.user?.email || actorId;

      await client.query(`UPDATE campaign_budget_allocations SET allocated_amount = $1::numeric(14,2), updated_by = $2, updated_at = NOW() WHERE id = $3;`, [newSrcStr, actorId, src.id]);
      await client.query(`UPDATE campaign_budget_allocations SET allocated_amount = $1::numeric(14,2), updated_by = $2, updated_at = NOW() WHERE id = $3;`, [newDstStr, actorId, dst.id]);

      const currentRev = Number(parentBudget.revision_number || 1);
      await client.query(
        `INSERT INTO campaign_budget_revisions (
          budget_id, campaign_id, candidate_id, revision_number, change_type,
          previous_total_budget, new_total_budget, previous_values, new_values,
          reason, changed_by, changed_by_name, changed_by_email
        ) VALUES ($1, $2, $3, $4, 'BUDGET_REALLOCATED', $5::numeric(14,2), $5::numeric(14,2), $6::jsonb, $7::jsonb, $8, $9, $10, $11);`,
        [
          src.budget_id,
          src.campaign_id,
          src.candidate_id,
          currentRev,
          parentBudget.total_budget,
          JSON.stringify({ [src.category_name]: Number(src.allocated_amount), [dst.category_name]: Number(dst.allocated_amount) }),
          JSON.stringify({ [src.category_name]: Number(newSrcStr), [dst.category_name]: Number(newDstStr) }),
          reason || `Reallocated ₹${parsed.value} from ${src.category_name} to ${dst.category_name}`,
          actorId,
          actorName,
          req.user?.email || null
        ]
      );

      await writePlatformAudit(client, req, 'REALLOCATE_BUDGET', 'campaign_budget', src.budget_id, {
        campaignId: src.campaign_id,
        candidateId: src.candidate_id,
        sourceCategory: src.category_name,
        destinationCategory: dst.category_name,
        amount: parsed.value,
        reason
      });

      await client.query('COMMIT');
      return res.json({
        success: true,
        message: `Successfully reallocated ₹${parsed.value.toLocaleString('en-IN')} from ${src.category_name} to ${dst.category_name}.`
      });
    } catch (err) {
      if (client) {
        try { await client.query('ROLLBACK'); } catch (_) {}
      }
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // ==========================================================================
  // 17. GET /api/campaign-finance/geography & /audit-export
  // ==========================================================================
  app.get('/api/campaign-finance/geography', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;
      if (!scope.canonicalCandidateId) {
        return res.json({
          success: true,
          districts: [],
          parliamentaryConstituencies: [],
          assemblyConstituencies: [],
          wards: [],
          booths: [],
          unassigned: { total_spend: 0, expense_count: 0 }
        });
      }

      const unassignedRes = await safeQuery(
        `SELECT COALESCE(SUM(amount), 0)::numeric(14,2) AS total_spend, COUNT(id)::int AS expense_count
         FROM expenses
         WHERE candidate_id = ANY($1::text[])
           AND COALESCE(approval_status, 'Approved') = 'Approved'
           AND district_id IS NULL AND pc_id IS NULL AND ac_id IS NULL AND ward_id IS NULL AND booth_id IS NULL;`,
        [scope.ownershipIds]
      );

      return res.json({
        success: true,
        districts: [],
        parliamentaryConstituencies: [],
        assemblyConstituencies: [],
        wards: [],
        booths: [],
        unassigned: unassignedRes.rows[0] || { total_spend: 0, expense_count: 0 }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/campaign-finance/audit-export', requireAuth, async (req, res) => {
    try {
      await ensureSchemaReady();
      const scope = await resolveFinanceScope(req, res);
      if (!scope) return;

      const dashboard = await computeFinanceDashboardPayload({ query: safeQuery }, scope);
      await writePlatformAudit({ query: safeQuery }, req, 'EXPORT_FINANCIAL_AUDIT', 'campaign_budget', dashboard.budget?.id || scope.campaignId || 'scope', {
        campaignId: scope.campaignId,
        candidateId: scope.canonicalCandidateId,
        expenseCount: dashboard.expenses.length
      });

      return res.json({
        success: true,
        data: {
          exportedAt: new Date().toISOString(),
          scope: dashboard.scope,
          budget: dashboard.budget,
          allocations: dashboard.allocations,
          metrics: dashboard.metrics,
          donationsSummary: dashboard.donationsSummary,
          expenses: dashboard.expenses,
          financialTransactions: dashboard.financialTransactions
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Backwards-compatible alias for legacy recordExpense callers (creates Draft/Submitted safely)
  app.post('/api/campaign-finance/expenses', requireAuth, async (req, res) => {
    const scope = await resolveFinanceScope(req, res);
    if (!scope) return;
    if (!scope.campaignId || !scope.canonicalCandidateId) {
      return res.status(409).json({ success: false, error: 'No active campaign linked to candidate.' });
    }
    const { categoryName, amount, vendorName, vendorPan, invoiceNumber, invoiceUrl, description, paymentMode, expenseDate, submitForApproval } = req.body || {};
    const parsedAmount = parseStrictMoney(amount, { allowZero: false, label: 'Expense amount' });
    if (!parsedAmount.valid) return res.status(400).json({ success: false, error: parsedAmount.error });
    const parsedDate = parseIsoDateOnly(
      expenseDate ? String(expenseDate).split('T')[0] : new Date().toISOString().split('T')[0],
      'Expense date'
    );
    if (!parsedDate.valid) return res.status(400).json({ success: false, error: parsedDate.error });
    if (!isSafeDocRef(invoiceUrl)) {
      return res.status(400).json({ success: false, error: 'Document URL scheme is invalid or unsafe.', code: 'INVALID_DOC_REF' });
    }

    const expId = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const statusVal = submitForApproval ? 'Submitted' : 'Draft';
    const actorId = String(req.user?.userId || req.user?.userCode || req.user?.id || '');
    const pool = getPool();
    if (!pool) return res.status(503).json({ success: false, error: 'Database pool unavailable.' });
    let client;
    try {
      await ensureSchemaReady();
      client = await pool.connect();
      await client.query('BEGIN');
      const ins = await client.query(
        `INSERT INTO expenses (
          id, category_name, amount, vendor_name, vendor_pan, invoice_number, supporting_doc_ref,
          description, payment_mode, candidate_id, campaign_id, expense_date,
          approval_status, status, created_by, updated_by, updated_at
        ) VALUES ($1, $2, $3::numeric(14,2), $4, $5, $6, $7, $8, $9, $10, $11, $12::date, $13, $13, $14, $14, NOW())
        RETURNING *;`,
        [
          expId,
          String(categoryName || 'Other').trim(),
          parsedAmount.decimalString,
          String(vendorName || 'Vendor').trim(),
          vendorPan || null,
          invoiceNumber || null,
          invoiceUrl || null,
          String(description || categoryName || 'Campaign Expense').trim(),
          paymentMode || 'Bank Transfer (NEFT/RTGS)',
          scope.canonicalCandidateId,
          scope.campaignId,
          parsedDate.value,
          statusVal,
          actorId
        ]
      );
      await writePlatformAudit(client, req, 'CREATE_EXPENSE', 'campaign_expense', expId, {
        campaignId: scope.campaignId,
        candidateId: scope.canonicalCandidateId,
        amount: parsedAmount.value,
        approvalStatus: statusVal
      });
      await client.query('COMMIT');
      return res.status(201).json({ success: true, message: 'Expense recorded as ' + statusVal, data: serializeExpense(ins.rows[0]) });
    } catch (err) {
      if (client) try { await client.query('ROLLBACK'); } catch (_) {}
      return res.status(500).json({ success: false, error: err.message });
    } finally {
      if (client) client.release();
    }
  });

  // Preserved candidate payment profile endpoints
  app.get('/api/candidate-payment-profiles', requireAuth, async (req, res) => {
    try {
      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      if (!isSuper && (user.role || '').toLowerCase() !== 'candidate') {
        return res.status(403).json({ success: false, error: 'Forbidden: Only Super Administrators and Candidates can access candidate payment profiles.', code: 'FORBIDDEN_PAYMENT_PROFILE_ACCESS' });
      }
      if (isSuper) {
        const result = await safeQuery(`SELECT id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at FROM candidate_payment_profiles ORDER BY id DESC;`);
        return res.json({ success: true, data: result.rows });
      }
      const cRes = await safeQuery(`SELECT id FROM candidates WHERE user_id::text = $1 OR id::text = $2 OR candidate_code = $2 LIMIT 1;`, [String(user.id || user.userId || ''), String(user.candidateId || user.userCode || '')]);
      if (cRes.rows.length === 0) return res.status(404).json({ success: false, error: 'Candidate profile not found.', code: 'CANDIDATE_NOT_FOUND' });
      const result = await safeQuery(`SELECT id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at FROM candidate_payment_profiles WHERE candidate_id::text = $1;`, [String(cRes.rows[0].id)]);
      return res.json({ success: true, data: result.rows });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.get('/api/payments/public-profile/:candidateSlugOrId', async (req, res) => {
    try {
      const param = req.params.candidateSlugOrId;
      if (!param) return res.status(400).json({ success: false, error: 'Candidate identifier required.' });
      const cRes = await safeQuery(
        `SELECT id, candidate_name, constituency_name, election_type FROM candidates WHERE id::text = $1 OR candidate_code = $1 LIMIT 1;`,
        [String(param)]
      );
      const candidate = cRes.rows[0] || null;
      if (!candidate) return res.status(404).json({ success: false, error: 'Candidate not found.' });
      const profRes = await safeQuery(`SELECT candidate_id, provider, is_active, upi_vpa, payee_name, metadata FROM candidate_payment_profiles WHERE candidate_id = $1 LIMIT 1;`, [String(candidate.id)]);
      const profile = profRes.rows[0] || null;
      return res.json({
        success: true,
        candidate: { id: candidate.id, name: candidate.candidate_name, constituency: candidate.constituency_name, electionType: candidate.election_type },
        paymentProfile: { isActive: profile ? profile.is_active : true, provider: profile ? profile.provider : 'UPI', upiVpa: profile?.upi_vpa || null, payeeName: profile?.payee_name || candidate.candidate_name }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });
}
