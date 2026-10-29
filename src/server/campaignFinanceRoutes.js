import { requireAuth, isSuperAdmin, isOwnCandidate } from './authMiddleware.js';

export function registerCampaignFinanceRoutes(app, pool) {
  // Helper query runner
  const safeQuery = async (sql, params = []) => {
    try {
      return await pool.query(sql, params);
    } catch (err) {
      console.error('CampaignFinance SQL Error:', err.message, 'SQL:', sql);
      throw err;
    }
  };

  // Helper for audit trail logging
  const logAudit = async (req, action, entity, entityId, details) => {
    try {
      const user = req.user || {};
      await safeQuery(
        `INSERT INTO security_audit_logs (user_id, user_email, user_role, action, resource, details, ip_address, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
        [
          user.id || user.userId || -1,
          user.email || 'system@aielection.in',
          user.role || 'system',
          action,
          entity,
          JSON.stringify(details || {}),
          req.ip || '127.0.0.1',
          'SUCCESS'
        ]
      );
    } catch (e) {
      console.warn('Audit log write error:', e.message);
    }
  };

  // Helper to enforce financial authority boundary (Super Admin, Admin/Party Admin, Candidate)
  const enforceFinancialAuthority = (req, res) => {
    const user = req.user;
    if (!user || user.role === 'public') {
      res.status(401).json({ success: false, error: 'Unauthorized: Authentication required to access financial data.', code: 'AUTH_REQUIRED' });
      return null;
    }
    const isSuper = isSuperAdmin(user);
    const isCand = user.role === 'candidate';
    const isAdmin = user.role === 'admin' || user.role === 'party_admin';

    // Campaign Managers, Field Staff, Volunteers, and other operational roles are strictly blocked
    if (!isSuper && !isCand && !isAdmin) {
      logAudit(req, 'FINANCIAL_ACCESS_DENIED', 'campaign_finance', user.id || user.userId || -1, {
        userRole: user.role,
        error: 'Campaign Managers and field operational staff are restricted from financial ledgers.'
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Financial authority required. Campaign Managers and field operational staff are restricted from campaign expenditure ledgers.',
        code: 'FINANCIAL_AUTHORITY_REQUIRED'
      });
      return null;
    }
    return { isSuper };
  };

  // Helper to resolve and authorize candidate/campaign context
  const resolveCandidateContext = async (req, res) => {
    const authGuard = enforceFinancialAuthority(req, res);
    if (!authGuard) return null;
    const { isSuper } = authGuard;

    const user = req.user || {};
    const userRole = (user.role || '').toLowerCase();

    const reqCandId = req.query.candidateId || req.query.candidate_id || req.body?.candidateId || req.body?.candidate_id;
    const reqCampId = req.query.campaignId || req.query.campaign_id || req.body?.campaignId || req.body?.campaign_id;

    // IDOR / Candidate Scope Ownership Enforcement
    if (reqCandId && !isSuper) {
      if (!isOwnCandidate(user, reqCandId)) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Cannot access or modify financial records for another candidate.',
          code: 'FORBIDDEN_CANDIDATE_ACCESS'
        });
        return null;
      }
    }

    let candidate = null;
    let campaign = null;

    if (reqCandId) {
      const cRes = await safeQuery(
        `SELECT * FROM candidates WHERE id::text = $1 OR candidate_code = $1 OR user_id::text = $1 LIMIT 1;`,
        [String(reqCandId)]
      );
      candidate = cRes.rows[0] || null;
    }

    if (!candidate && userRole === 'candidate') {
      const cRes = await safeQuery(
        `SELECT * FROM candidates WHERE user_id::text = $1 OR id::text = $2 OR candidate_code = $2 LIMIT 1;`,
        [String(user.id || user.userId || ''), String(user.userCode || user.assignedCandidateId || '')]
      );
      candidate = cRes.rows[0] || null;
    }

    if (!candidate && user.assignedCandidateId) {
      const cRes = await safeQuery(
        `SELECT * FROM candidates WHERE id::text = $1 OR candidate_code = $1 LIMIT 1;`,
        [String(user.assignedCandidateId)]
      );
      candidate = cRes.rows[0] || null;
    }

    if (reqCampId) {
      const campRes = await safeQuery(`SELECT * FROM campaigns WHERE id::text = $1 OR candidate_id::text = $1 OR campaign_code = $1 LIMIT 1;`, [String(reqCampId)]);
      campaign = campRes.rows[0] || null;
      if (campaign && !isSuper && candidate && String(campaign.candidate_id) !== String(candidate.id) && String(campaign.candidate_id) !== String(candidate.candidate_code)) {
        res.status(403).json({
          success: false,
          error: 'Forbidden: Requested campaign scope does not belong to authorized candidate.',
          code: 'FORBIDDEN_CAMPAIGN_ACCESS'
        });
        return null;
      }
    }

    if (!campaign && candidate) {
      const campRes = await safeQuery(
        `SELECT * FROM campaigns WHERE candidate_id::text = $1 OR candidate_id::text = $2 OR title ILIKE $3 LIMIT 1;`,
        [String(candidate.id), String(candidate.candidate_code || candidate.id), `%${candidate.candidate_name}%`]
      );
      campaign = campRes.rows[0] || null;
    }

    if (!campaign && user.campaignId) {
      const campRes = await safeQuery(`SELECT * FROM campaigns WHERE id::text = $1 OR candidate_id::text = $1 OR campaign_code = $1 LIMIT 1;`, [String(user.campaignId)]);
      campaign = campRes.rows[0] || null;
    }

    return { isSuper, candidate, campaign };
  };

  // ==========================================================================
  // 1. GET /api/campaign-finance/summary
  // Complete Unified Campaign Finance Aggregation & Reconciliation Engine
  // ==========================================================================
  app.get('/api/campaign-finance/summary', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { isSuper, candidate, campaign } = context;

      const candidateId = candidate?.id || candidate?.candidate_code || null;
      const campaignId = campaign?.id || null;

      // 1. Resolve Statutory Limit based on election type tier
      const electionType = (candidate?.election_type || campaign?.election_type || 'Assembly').toLowerCase();
      let eciStatutoryLimit = 4000000; // ₹40 Lakhs default for State Assembly
      if (electionType.includes('lok_sabha') || electionType.includes('parliament')) {
        eciStatutoryLimit = 9500000; // ₹95 Lakhs for Parliamentary
      } else if (electionType.includes('municipal') || electionType.includes('panchayat') || electionType.includes('local')) {
        eciStatutoryLimit = 1500000; // ₹15 Lakhs for Local Body
      }

      // 2. Resolve Campaign Allocated Budget
      const campaignBudget = parseFloat(campaign?.budget_allocated || campaign?.budget || eciStatutoryLimit);

      // 3. Query Contributions (Donations)
      let donSql = `SELECT * FROM donations WHERE 1=1`;
      const donParams = [];
      if (candidateId) {
        donParams.push(candidateId);
        donSql += ` AND (candidate_id = $${donParams.length} OR CAST(campaign_id AS text) = $${donParams.length})`;
      } else if (campaignId) {
        donParams.push(String(campaignId));
        donSql += ` AND CAST(campaign_id AS text) = $${donParams.length}`;
      }
      donSql += ` ORDER BY created_at DESC;`;

      const donRes = await safeQuery(donSql, donParams);
      const allDonations = donRes.rows;

      const verifiedDonations = allDonations.filter(
        d => (d.status || '').toLowerCase() === 'verified' || (d.status || '').toLowerCase() === 'completed'
      );

      const totalRaised = verifiedDonations.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);
      const pendingRaised = allDonations
        .filter(d => (d.status || '').toLowerCase() === 'pending')
        .reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);

      const totalTransactions = verifiedDonations.length;
      const donorKeys = new Set(
        verifiedDonations.map(d => (d.email || d.phone || d.donor_name || '').toLowerCase()).filter(Boolean)
      );
      const uniqueDonorsCount = donorKeys.size;
      const avgContribution = totalTransactions > 0 ? Math.round(totalRaised / totalTransactions) : 0;

      // Category breakdown for contributions
      const donCategoryMap = {};
      verifiedDonations.forEach(d => {
        const cat = d.category || 'Grassroots Supporter';
        donCategoryMap[cat] = (donCategoryMap[cat] || 0) + (parseFloat(d.amount) || 0);
      });

      // 4. Query Expenses
      let expSql = `SELECT * FROM expenses WHERE 1=1`;
      const expParams = [];
      if (candidateId) {
        expParams.push(String(candidateId));
        expSql += ` AND (candidate_id::text = $${expParams.length} OR candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $${expParams.length} OR user_id::text = $${expParams.length} OR candidate_code = $${expParams.length} LIMIT 1))`;
      } else if (campaignId) {
        expParams.push(String(campaignId));
        expSql += ` AND CAST(campaign_id AS text) = $${expParams.length}`;
      }
      expSql += ` ORDER BY expense_date DESC;`;

      const expRes = await safeQuery(expSql, expParams);
      const allExpenses = expRes.rows;
      const validExpenses = allExpenses.filter(e => (e.status || '').toLowerCase() !== 'rejected' && (e.status || '').toLowerCase() !== 'cancelled');

      const totalSpent = validExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

      // Query Expense Categories from DB
      const catRes = await safeQuery(`SELECT * FROM expense_categories ORDER BY ceiling_amount DESC;`);
      const dbCategories = catRes.rows;

      // Map categories with spent calculations
      const categoriesSummary = dbCategories.map(cat => {
        const allocated = parseFloat(cat.ceiling_amount) || 0;
        const catExpenses = validExpenses.filter(e => e.category_id === cat.id || (e.category_name || '').toLowerCase() === (cat.name || '').toLowerCase());
        const catSpent = catExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
        const remaining = Math.max(0, allocated - catSpent);
        const utilizationPct = allocated > 0 ? parseFloat(((catSpent / allocated) * 100).toFixed(1)) : 0;

        let alertStatus = 'NORMAL';
        if (utilizationPct >= 100) alertStatus = 'OVER_BUDGET';
        else if (utilizationPct >= (parseFloat(cat.critical_threshold) || 95)) alertStatus = 'CRITICAL';
        else if (utilizationPct >= (parseFloat(cat.warning_threshold) || 80)) alertStatus = 'WARNING';

        return {
          id: cat.id,
          name: cat.name,
          description: cat.description || '',
          allocated,
          spent: catSpent,
          remaining,
          utilizationPct,
          alertStatus,
          isStatutory: Boolean(cat.is_statutory),
          eciLimitCode: cat.eci_limit_code || null,
          expenseCount: catExpenses.length
        };
      });

      // 5. Financial Reconciliation Calculations
      const remainingBudget = Math.max(0, campaignBudget - totalSpent);
      const overallUtilizationPct = campaignBudget > 0 ? parseFloat(((totalSpent / campaignBudget) * 100).toFixed(1)) : 0;
      const netAvailableCash = Math.max(0, totalRaised - totalSpent);

      let overallAlertStatus = 'NORMAL';
      if (overallUtilizationPct >= 100) overallAlertStatus = 'OVER_BUDGET';
      else if (overallUtilizationPct >= 95) overallAlertStatus = 'CRITICAL';
      else if (overallUtilizationPct >= 80) overallAlertStatus = 'WARNING';

      // 6. ECI Statutory Headroom
      const eciHeadroom = Math.max(0, eciStatutoryLimit - totalSpent);
      const eciUtilizationPct = parseFloat(((totalSpent / eciStatutoryLimit) * 100).toFixed(1));
      const isEciCompliant = totalSpent <= eciStatutoryLimit;

      // 7. Cycle Timeline & Runway Calculations
      const startDate = campaign?.start_date ? new Date(campaign.start_date) : new Date(Date.now() - 30 * 24 * 3600 * 1000);
      const endDate = campaign?.end_date ? new Date(campaign.end_date) : new Date(Date.now() + 25 * 24 * 3600 * 1000);

      const elapsedMs = Math.max(1000 * 3600 * 24, Date.now() - startDate.getTime());
      const elapsedDays = Math.max(1, Math.floor(elapsedMs / (1000 * 3600 * 24)));
      const remainingDays = Math.max(0, Math.floor((endDate.getTime() - Date.now()) / (1000 * 3600 * 24)));

      const dailyBurnRate = Math.round(totalSpent / elapsedDays);
      const budgetRunwayDays = dailyBurnRate > 0 ? Math.floor(remainingBudget / dailyBurnRate) : null;
      const eciRunwayDays = dailyBurnRate > 0 ? Math.floor(eciHeadroom / dailyBurnRate) : null;
      const effectiveRunwayDays = (budgetRunwayDays !== null && eciRunwayDays !== null)
        ? Math.min(budgetRunwayDays, eciRunwayDays)
        : (budgetRunwayDays ?? eciRunwayDays);

      // 8. Candidate-Scoped Voter Reach & CPVC
      let totalVoterContacts = 0;
      try {
        if (candidateId) {
          const canvassRes = await safeQuery(
            `SELECT COUNT(DISTINCT voter_id) as count FROM canvass_logs WHERE candidate_id::text = $1 OR candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1);`,
            [String(candidateId)]
          );
          totalVoterContacts = parseInt(canvassRes.rows[0]?.count || 0, 10);
        } else if (campaignId) {
          const canvassRes = await safeQuery(
            `SELECT COUNT(DISTINCT voter_id) as count FROM canvass_logs WHERE campaign_id = $1;`,
            [String(campaignId)]
          );
          totalVoterContacts = parseInt(canvassRes.rows[0]?.count || 0, 10);
        }
      } catch (e) {
        totalVoterContacts = 0;
      }

      const cpvc = (totalVoterContacts > 0 && totalSpent > 0)
        ? `₹${(totalSpent / totalVoterContacts).toFixed(2)}`
        : 'N/A';

      // 9. Real Expense Date Aggregation for Recharts Progression (No Synthetic Multipliers)
      const weeklySpendMap = {};
      validExpenses.forEach(exp => {
        const d = exp.expense_date ? new Date(exp.expense_date) : new Date();
        const dayOfWeek = d.getDay();
        const startOfWeek = new Date(d);
        startOfWeek.setDate(d.getDate() - dayOfWeek);
        const weekKey = startOfWeek.toISOString().split('T')[0];

        if (!weeklySpendMap[weekKey]) {
          weeklySpendMap[weekKey] = 0;
        }
        weeklySpendMap[weekKey] += parseFloat(exp.amount) || 0;
      });

      const sortedWeekKeys = Object.keys(weeklySpendMap).sort();
      let runningCumulative = 0;
      const cycleProgression = sortedWeekKeys.map((wKey, idx) => {
        const actualSpend = weeklySpendMap[wKey];
        runningCumulative += actualSpend;
        return {
          week: `Week ${idx + 1} (${wKey})`,
          weekDate: wKey,
          actualSpend,
          cumulativeActual: runningCumulative,
          eciStatutoryLimit
        };
      });

      res.json({
        success: true,
        campaign: {
          id: campaign?.id || null,
          title: campaign?.title || candidate?.candidate_name || 'Campaign Finance Scope',
          candidateName: candidate?.candidate_name || campaign?.candidate_name || 'Assigned Candidate',
          constituencyName: candidate?.constituency_name || campaign?.constituency_name || 'Constituency',
          electionType: electionType
        },
        fundraising: {
          totalRaised,
          pendingRaised,
          fundraisingGoal: campaignBudget,
          remainingTarget: Math.max(0, campaignBudget - totalRaised),
          completionPct: campaignBudget > 0 ? parseFloat(((totalRaised / campaignBudget) * 100).toFixed(1)) : 0,
          totalTransactions,
          uniqueDonorsCount,
          avgContribution,
          categoryBreakdown: donCategoryMap
        },
        expenditure: {
          totalSpent,
          totalExpenseCount: validExpenses.length,
          categories: categoriesSummary
        },
        reconciliation: {
          totalBudgetAllocated: campaignBudget,
          totalSpent,
          remainingBudgetBuffer: remainingBudget,
          netAvailableCash,
          overallUtilizationPct,
          overallAlertStatus
        },
        eciCompliance: {
          statutoryLimit: eciStatutoryLimit,
          totalSpent,
          statutoryHeadroom: eciHeadroom,
          statutoryUtilizationPct: eciUtilizationPct,
          isCompliant: isEciCompliant
        },
        runwayAndBurn: {
          elapsedDays,
          remainingDays,
          dailyBurnRate,
          budgetRunwayDays,
          eciRunwayDays,
          effectiveRunwayDays
        },
        voterIntelligence: {
          totalVoterContacts,
          cpvc: cpvc !== null ? cpvc : 'N/A'
        },
        cycleProgression
      });
    } catch (err) {
      console.error('Error in /api/campaign-finance/summary:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 2. GET & POST /api/campaign-finance/contributions
  // ==========================================================================
  app.get('/api/campaign-finance/contributions', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { isSuper, candidate, campaign } = context;
      const candidateId = candidate?.id || candidate?.candidate_code || null;
      const campaignId = campaign?.id || null;

      let sql = `SELECT * FROM donations WHERE 1=1`;
      const params = [];

      if (candidateId) {
        params.push(candidateId);
        sql += ` AND (candidate_id = $${params.length} OR campaign_id = $${params.length})`;
      } else if (campaignId) {
        params.push(campaignId);
        sql += ` AND campaign_id = $${params.length}`;
      }

      const { category, paymentMethod, status, q } = req.query;
      if (category && category !== 'All') {
        params.push(category);
        sql += ` AND category = $${params.length}`;
      }
      if (paymentMethod && paymentMethod !== 'All') {
        params.push(`%${paymentMethod}%`);
        sql += ` AND payment_method ILIKE $${params.length}`;
      }
      if (status && status !== 'All') {
        params.push(status);
        sql += ` AND status = $${params.length}`;
      }
      if (q) {
        params.push(`%${q}%`);
        sql += ` AND (donor_name ILIKE $${params.length} OR email ILIKE $${params.length} OR phone ILIKE $${params.length} OR ward_name ILIKE $${params.length})`;
      }

      sql += ` ORDER BY created_at DESC;`;

      const result = await safeQuery(sql, params);
      res.json({
        success: true,
        count: result.rows.length,
        data: result.rows
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/campaign-finance/contributions', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { isSuper, candidate, campaign } = context;
      const {
        donorName,
        email,
        phone,
        amount,
        paymentMethod,
        category,
        status,
        wardId,
        wardName,
        acId,
        pcId,
        districtId,
        note
      } = req.body;

      if (!donorName || !amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ success: false, error: 'Valid donor name and positive contribution amount are required.' });
      }

      const candidateId = candidate?.id || candidate?.candidate_code || null;
      const campaignId = campaign?.id || null;
      const txnId = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const insertRes = await safeQuery(
        `INSERT INTO donations (
          donor_name, email, phone, amount, currency, transaction_id, payment_method, status, 
          campaign_id, candidate_id, category, ward_id, ward_name, ac_id, pc_id, district_id, note, transaction_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, CURRENT_DATE)
        RETURNING *;`,
        [
          donorName,
          email || null,
          phone || null,
          parseFloat(amount),
          'INR',
          txnId,
          paymentMethod || 'UPI',
          status || 'Verified',
          campaignId,
          candidateId,
          category || 'Grassroots Supporter',
          wardId || null,
          wardName || null,
          acId || null,
          pcId || null,
          districtId || null,
          note || null
        ]
      );

      await logAudit(req, 'RECORD_CONTRIBUTION', 'donations', insertRes.rows[0].id, {
        donorName,
        amount: parseFloat(amount),
        category,
        paymentMethod
      });

      res.json({
        success: true,
        message: 'Contribution recorded successfully',
        data: insertRes.rows[0]
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 3. POST /api/campaign-finance/expenses (Unified Single Expense Routing Adapter)
  // ==========================================================================
  app.post('/api/campaign-finance/expenses', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { isSuper, candidate, campaign } = context;
      const {
        id,
        categoryId,
        categoryName,
        amount,
        vendorName,
        vendorPan,
        invoiceNumber,
        invoiceUrl,
        description,
        paymentMode,
        isEciVerified,
        expenseDate,
        wardId,
        acId,
        pcId,
        districtId
      } = req.body;

      const numAmount = parseFloat(amount) || 0;
      if (numAmount <= 0) {
        return res.status(400).json({ success: false, error: 'Positive expense amount is required.' });
      }

      const candidateId = candidate?.id || candidate?.candidate_code || null;
      const campaignId = campaign?.id || null;

      // Pre-Flight Budget Check
      let preFlightAlert = 'NORMAL';
      if (categoryId) {
        const catRes = await safeQuery(`SELECT * FROM expense_categories WHERE id = $1 LIMIT 1;`, [categoryId]);
        if (catRes.rows.length > 0) {
          const cat = catRes.rows[0];
          const allocated = parseFloat(cat.ceiling_amount) || 0;
          const currentSpent = parseFloat(cat.spent_amount) || 0;
          const newSpent = currentSpent + numAmount;
          const newUtilPct = allocated > 0 ? (newSpent / allocated) * 100 : 0;

          if (newUtilPct >= 100) preFlightAlert = 'OVER_BUDGET';
          else if (newUtilPct >= (parseFloat(cat.critical_threshold) || 95)) preFlightAlert = 'CRITICAL';
          else if (newUtilPct >= (parseFloat(cat.warning_threshold) || 80)) preFlightAlert = 'WARNING';
        }
      }

      const expId = id || `exp-${Date.now()}`;

      const expRes = await safeQuery(
        `INSERT INTO expenses (
          id, category_id, category_name, amount, vendor_name, vendor_pan, invoice_number, 
          invoice_url, description, payment_mode, is_eci_verified, candidate_id, campaign_id,
          expense_date, ac_id, pc_id, district_id, ward_id, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        ON CONFLICT (id) DO UPDATE SET 
          amount = EXCLUDED.amount, 
          vendor_name = EXCLUDED.vendor_name, 
          description = EXCLUDED.description,
          payment_mode = EXCLUDED.payment_mode,
          is_eci_verified = EXCLUDED.is_eci_verified
        RETURNING *;`,
        [
          expId,
          categoryId || null,
          categoryName || 'General Campaign Expense',
          numAmount,
          vendorName || '',
          vendorPan || '',
          invoiceNumber || '',
          invoiceUrl || null,
          description || '',
          paymentMode || 'Bank Transfer',
          isEciVerified !== undefined ? isEciVerified : true,
          candidateId,
          campaignId,
          expenseDate ? new Date(expenseDate) : new Date(),
          acId || null,
          pcId || null,
          districtId || null,
          wardId || null,
          'Paid'
        ]
      );

      // Update category spent
      if (categoryId) {
        await safeQuery(`UPDATE expense_categories SET spent_amount = spent_amount + $1 WHERE id = $2;`, [numAmount, categoryId]);
      }

      await logAudit(req, 'RECORD_EXPENSE', 'expenses', expId, {
        categoryName,
        amount: numAmount,
        vendorName,
        preFlightAlert
      });

      res.json({
        success: true,
        message: 'Expense recorded successfully',
        data: expRes.rows[0],
        preFlightAlert
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 4. POST /api/campaign-finance/budgets/reallocate
  // ==========================================================================
  app.post('/api/campaign-finance/budgets/reallocate', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;

      const { sourceCategoryId, destinationCategoryId, amount, reason } = req.body;
      const numAmount = parseFloat(amount) || 0;

      if (!sourceCategoryId || !destinationCategoryId || numAmount <= 0) {
        return res.status(400).json({ success: false, error: 'Source, destination category, and valid amount required.' });
      }

      const srcRes = await safeQuery(`SELECT * FROM expense_categories WHERE id = $1 LIMIT 1;`, [sourceCategoryId]);
      const dstRes = await safeQuery(`SELECT * FROM expense_categories WHERE id = $1 LIMIT 1;`, [destinationCategoryId]);

      if (srcRes.rows.length === 0 || dstRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Source or destination category not found.' });
      }

      const srcCat = srcRes.rows[0];
      const srcCeiling = parseFloat(srcCat.ceiling_amount) || 0;
      const srcSpent = parseFloat(srcCat.spent_amount) || 0;

      if ((srcCeiling - srcSpent) < numAmount) {
        return res.status(400).json({
          success: false,
          error: `Insufficient available buffer in ${srcCat.name}. Max reallocatable: ₹${(srcCeiling - srcSpent).toLocaleString('en-IN')}`
        });
      }

      // Deduct from source, add to destination
      await safeQuery(`UPDATE expense_categories SET ceiling_amount = ceiling_amount - $1 WHERE id = $2;`, [numAmount, sourceCategoryId]);
      await safeQuery(`UPDATE expense_categories SET ceiling_amount = ceiling_amount + $1 WHERE id = $2;`, [numAmount, destinationCategoryId]);

      await logAudit(req, 'REALLOCATE_BUDGET', 'expense_categories', sourceCategoryId, {
        sourceCategory: srcCat.name,
        destinationCategory: dstRes.rows[0].name,
        amount: numAmount,
        reason
      });

      res.json({
        success: true,
        message: `Successfully reallocated ₹${numAmount.toLocaleString('en-IN')} from ${srcCat.name} to ${dstRes.rows[0].name}`
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 5. GET /api/campaign-finance/geography
  // Complete Universal Electoral Data Hub Geographic Cost Breakdown
  // ==========================================================================
  app.get('/api/campaign-finance/geography', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { candidate } = context;
      const candidateId = candidate?.id || candidate?.candidate_code || null;

      if (!candidateId) {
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

      // 1. District level
      const distRes = await safeQuery(`
        SELECT d.id as district_id, d.name as district_name, COALESCE(SUM(e.amount), 0) as total_spend, COUNT(e.id) as expense_count
        FROM electoral_districts d
        INNER JOIN expenses e ON e.district_id = d.id AND (e.candidate_id::text = $1 OR e.candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
        WHERE (e.status IS NULL OR e.status NOT IN ('rejected', 'cancelled'))
        GROUP BY d.id, d.name ORDER BY total_spend DESC;
      `, [String(candidateId)]);

      // 2. PC level
      const pcRes = await safeQuery(`
        SELECT pc.id as pc_id, pc.pc_number, pc.name as pc_name, COALESCE(SUM(e.amount), 0) as total_spend, COUNT(e.id) as expense_count
        FROM electoral_pcs pc
        INNER JOIN expenses e ON e.pc_id = pc.id AND (e.candidate_id::text = $1 OR e.candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
        WHERE (e.status IS NULL OR e.status NOT IN ('rejected', 'cancelled'))
        GROUP BY pc.id, pc.pc_number, pc.name ORDER BY total_spend DESC;
      `, [String(candidateId)]);

      // 3. AC level
      const acRes = await safeQuery(`
        SELECT ac.id as ac_id, ac.ac_number, ac.name as ac_name, s.name as state_name, COALESCE(SUM(e.amount), 0) as total_spend, COUNT(e.id) as expense_count
        FROM electoral_acs ac
        LEFT JOIN electoral_states s ON ac.state_id = s.id
        INNER JOIN expenses e ON e.ac_id = ac.id AND (e.candidate_id::text = $1 OR e.candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
        WHERE (e.status IS NULL OR e.status NOT IN ('rejected', 'cancelled'))
        GROUP BY ac.id, ac.ac_number, ac.name, s.name ORDER BY total_spend DESC;
      `, [String(candidateId)]);

      // 4. Ward level (Panchayat / Local Body)
      const wardRes = await safeQuery(`
        SELECT w.id as ward_id, w.ward_number, w.name as ward_name, w.local_body_type, COALESCE(SUM(e.amount), 0) as total_spend, COUNT(e.id) as expense_count
        FROM electoral_wards w
        INNER JOIN expenses e ON e.ward_id = w.id AND (e.candidate_id::text = $1 OR e.candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
        WHERE (e.status IS NULL OR e.status NOT IN ('rejected', 'cancelled'))
        GROUP BY w.id, w.ward_number, w.name, w.local_body_type ORDER BY total_spend DESC;
      `, [String(candidateId)]);

      // 5. Booth level
      const boothRes = await safeQuery(`
        SELECT b.id as booth_id, b.booth_number, b.name as booth_name, COALESCE(SUM(e.amount), 0) as total_spend, COUNT(e.id) as expense_count
        FROM electoral_booths b
        INNER JOIN expenses e ON e.booth_id = b.id AND (e.candidate_id::text = $1 OR e.candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
        WHERE (e.status IS NULL OR e.status NOT IN ('rejected', 'cancelled'))
        GROUP BY b.id, b.booth_number, b.name ORDER BY total_spend DESC;
      `, [String(candidateId)]);

      // 6. Unassigned expenses
      const unassignedRes = await safeQuery(`
        SELECT COALESCE(SUM(amount), 0) as total_spend, COUNT(id) as expense_count
        FROM expenses
        WHERE (candidate_id::text = $1 OR candidate_id::text = (SELECT id::text FROM candidates WHERE id::text = $1 OR user_id::text = $1 OR candidate_code = $1 LIMIT 1))
          AND district_id IS NULL AND pc_id IS NULL AND ac_id IS NULL AND ward_id IS NULL AND booth_id IS NULL
          AND (status IS NULL OR status NOT IN ('rejected', 'cancelled'));
      `, [String(candidateId)]);

      res.json({
        success: true,
        districts: distRes.rows,
        parliamentaryConstituencies: pcRes.rows,
        assemblyConstituencies: acRes.rows,
        wards: wardRes.rows,
        booths: boothRes.rows,
        unassigned: unassignedRes.rows[0] || { total_spend: 0, expense_count: 0 }
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // 6. GET /api/campaign-finance/audit-export
  // Statutory ECI Reconciliation & Audit Export
  // ==========================================================================
  app.get('/api/campaign-finance/audit-export', requireAuth, async (req, res) => {
    try {
      const context = await resolveCandidateContext(req, res);
      if (!context) return;
      const { candidate, campaign } = context;
      const candidateId = candidate?.id || candidate?.candidate_code || null;

      const donRes = await safeQuery(`SELECT * FROM donations WHERE candidate_id = $1 OR campaign_id = $2 ORDER BY created_at DESC;`, [candidateId || -1, String(campaign?.id || -1)]);
      const expRes = await safeQuery(`SELECT * FROM expenses WHERE candidate_id = $1 OR campaign_id = $2 ORDER BY expense_date DESC;`, [candidateId || -1, String(campaign?.id || -1)]);
      const catRes = await safeQuery(`SELECT * FROM expense_categories ORDER BY ceiling_amount DESC;`);

      const exportPayload = {
        exportedAt: new Date().toISOString(),
        candidate: {
          id: candidate?.id || 'N/A',
          name: candidate?.candidate_name || 'System Overview',
          constituency: candidate?.constituency_name || 'Constituency',
          electionType: candidate?.election_type || 'Assembly'
        },
        contributions: donRes.rows,
        expenses: expRes.rows,
        categories: catRes.rows
      };

      await logAudit(req, 'EXPORT_FINANCIAL_AUDIT', 'campaign_finance', candidate?.id || 'system', {
        contributionCount: donRes.rows.length,
        expenseCount: expRes.rows.length
      });

      res.json({
        success: true,
        data: exportPayload
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // ==========================================================================
  // PHASE 3: CANDIDATE PAYMENT PROFILES ENDPOINTS
  // ==========================================================================

  // 1. GET /api/candidate-payment-profiles
  app.get('/api/candidate-payment-profiles', requireAuth, async (req, res) => {
    try {
      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      const userRole = (user.role || '').toLowerCase();

      if (!isSuper && userRole !== 'candidate') {
        await logAudit(req, 'CANDIDATE_PAYMENT_PROFILE_ACCESS_DENIED', 'candidate_payment_profiles', user.id || -1, {
          userRole,
          error: 'Forbidden: Only Super Administrators and Candidates can access candidate payment profiles.'
        });
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Only Super Administrators and Candidates can access candidate payment profiles.',
          code: 'FORBIDDEN_PAYMENT_PROFILE_ACCESS'
        });
      }

      if (isSuper) {
        const result = await safeQuery(`SELECT id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at FROM candidate_payment_profiles ORDER BY id DESC;`);
        return res.json({ success: true, data: result.rows });
      } else {
        // Resolve own candidate record securely from session
        const cRes = await safeQuery(`SELECT id FROM candidates WHERE user_id::text = $1 OR id::text = $2 OR candidate_code = $2 LIMIT 1;`, [String(user.id || user.userId || ''), String(user.candidateId || user.userCode || '')]);
        if (cRes.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Candidate profile not found for authenticated user.', code: 'CANDIDATE_NOT_FOUND' });
        }
        const resolvedCandidateId = cRes.rows[0].id;
        const result = await safeQuery(`SELECT id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at FROM candidate_payment_profiles WHERE candidate_id::text = $1;`, [String(resolvedCandidateId)]);
        return res.json({ success: true, data: result.rows });
      }
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. GET /api/candidate-payment-profiles/:candidateId
  app.get('/api/candidate-payment-profiles/:candidateId', requireAuth, async (req, res) => {
    try {
      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      const targetCandidateId = req.params.candidateId;

      if (!isSuper) {
        if (!isOwnCandidate(user, targetCandidateId)) {
          await logAudit(req, 'CANDIDATE_PAYMENT_PROFILE_IDOR_DENIED', 'candidate_payment_profiles', targetCandidateId, {
            userRole: user.role,
            error: 'Forbidden: Cannot access payment profile for another candidate.'
          });
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot access payment profile for another candidate.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const result = await safeQuery(`SELECT id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at FROM candidate_payment_profiles WHERE candidate_id::text = $1;`, [String(targetCandidateId)]);
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Payment profile not found for specified candidate.', code: 'PROFILE_NOT_FOUND' });
      }
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. PUT /api/candidate-payment-profiles/:candidateId
  app.put('/api/candidate-payment-profiles/:candidateId', requireAuth, async (req, res) => {
    try {
      const user = req.user || {};
      const isSuper = isSuperAdmin(user);
      const targetCandidateId = req.params.candidateId;

      if (!isSuper) {
        if (!isOwnCandidate(user, targetCandidateId)) {
          await logAudit(req, 'CANDIDATE_PAYMENT_PROFILE_UPDATE_DENIED', 'candidate_payment_profiles', targetCandidateId, {
            userRole: user.role,
            error: 'Forbidden: Cannot modify payment profile for another candidate.'
          });
          return res.status(403).json({
            success: false,
            error: 'Forbidden: Cannot modify payment profile for another candidate.',
            code: 'FORBIDDEN_CANDIDATE_ACCESS'
          });
        }
      }

      const { provider, is_active, upi_vpa, payee_name, metadata } = req.body;

      const upsertQuery = `
        INSERT INTO candidate_payment_profiles (candidate_id, provider, is_active, upi_vpa, payee_name, metadata, updated_at)
        VALUES (, , , , , , CURRENT_TIMESTAMP)
        ON CONFLICT (candidate_id)
        DO UPDATE SET
          provider = COALESCE(, candidate_payment_profiles.provider),
          is_active = COALESCE(, candidate_payment_profiles.is_active),
          upi_vpa = COALESCE(, candidate_payment_profiles.upi_vpa),
          payee_name = COALESCE(, candidate_payment_profiles.payee_name),
          metadata = COALESCE(, candidate_payment_profiles.metadata),
          updated_at = CURRENT_TIMESTAMP
        RETURNING id, candidate_id, provider, is_active, upi_vpa, payee_name, metadata, created_at, updated_at;
      `;

      const result = await safeQuery(upsertQuery, [
        targetCandidateId,
        provider || 'RAZORPAY',
        is_active !== undefined ? is_active : true,
        upi_vpa || null,
        payee_name || null,
        JSON.stringify(metadata || {})
      ]);

      await logAudit(req, 'UPDATE_CANDIDATE_PAYMENT_PROFILE', 'candidate_payment_profiles', targetCandidateId, {
        provider: provider || 'RAZORPAY',
        isActive: is_active !== undefined ? is_active : true
      });

      res.json({ success: true, data: result.rows[0], message: 'Candidate payment profile updated successfully.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Public Endpoint: Retrieve authorized public candidate payment profile (UPI VPA / Payee details only - Zero secrets exposed)
  app.get('/api/payments/public-profile/:candidateSlugOrId', async (req, res) => {
    try {
      const param = req.params.candidateSlugOrId;
      if (!param) {
        return res.status(400).json({ success: false, error: 'Candidate identifier required.' });
      }

      const cRes = await safeQuery(
        'SELECT id, candidate_name, candidate_slug, constituency_name, election_type FROM candidates WHERE id =  OR candidate_slug =  OR candidate_code =  OR candidate_name ILIKE  LIMIT 1;',
        [param, '%' + param + '%']
      );

      const candidate = cRes.rows[0] || null;
      if (!candidate) {
        return res.status(404).json({ success: false, error: 'Candidate not found.' });
      }

      const profRes = await safeQuery(
        'SELECT candidate_id, provider, is_active, upi_vpa, payee_name, metadata FROM candidate_payment_profiles WHERE candidate_id =  LIMIT 1;',
        [String(candidate.id)]
      );

      const profile = profRes.rows[0] || null;

      let platformUpi = 'electionwarroom@upi';
      let platformPayee = 'Election Campaign Central Fund';
      try {
        const gwRes = await safeQuery('SELECT upi_vpa, upi_payee_name FROM payment_gateways WHERE is_live = true OR test_mode = true ORDER BY id ASC LIMIT 1;');
        if (gwRes.rows.length > 0 && gwRes.rows[0].upi_vpa) {
          platformUpi = gwRes.rows[0].upi_vpa;
          platformPayee = gwRes.rows[0].upi_payee_name || platformPayee;
        }
      } catch (_) {}

      res.json({
        success: true,
        candidate: {
          id: candidate.id,
          name: candidate.candidate_name,
          slug: candidate.candidate_slug || param,
          constituency: candidate.constituency_name,
          electionType: candidate.election_type
        },
        paymentProfile: {
          isActive: profile ? profile.is_active : true,
          provider: profile ? profile.provider : 'UPI',
          upiVpa: (profile && profile.upi_vpa) ? profile.upi_vpa : platformUpi,
          payeeName: (profile && profile.payee_name) ? profile.payee_name : (candidate.candidate_name || platformPayee)
        }
      });
    } catch (err) {
      console.error('[Public Candidate Payment Profile Error]:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });
};
