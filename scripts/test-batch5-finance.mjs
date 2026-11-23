// scripts/test-batch5-finance.mjs
// VOTERISE Batch 5: Campaign Budget, Expenditure, Approval & Reconciliation Suite
// Part 1: Read-Only Live Neon PostgreSQL Schema & Legacy Integrity Verification
// Part 2: Isolated HTTP + Express + Real JWT Auth + PostgreSQL Transaction/Concurrency Mock Suite

import 'dotenv/config';
import express from 'express';
import assert from 'assert/strict';
import pg from 'pg';
import { signToken } from '../src/server/jwtUtils.js';
import { createAuthMiddleware } from '../src/server/authMiddleware.js';
import {
  registerCampaignFinanceRoutes,
  parseStrictMoney,
  toPaise,
  paiseToDecimalString,
  isSafeDocRef
} from '../src/server/campaignFinanceRoutes.js';

const { Pool } = pg;

let passed = 0;
let total = 0;
function pass(name) {
  passed += 1;
  total += 1;
  console.log(`✓ PASS [B5-${String(total).padStart(2, '0')}]: ${name}`);
}

async function verifyLiveNeonBatch5ReadOnly() {
  if (!process.env.DATABASE_URL) {
    console.log('[LIVE NEON] Skipped (DATABASE_URL not set).');
    return;
  }
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  try {
    const tablesRes = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN (
          'campaign_budgets', 'campaign_budget_allocations', 'campaign_budget_revisions',
          'expense_approval_history', 'expenses', 'financial_transactions', 'donations',
          'expense_categories', 'campaigns'
        );
    `);
    const tSet = new Set(tablesRes.rows.map((r) => r.table_name));
    for (const t of ['campaign_budgets', 'campaign_budget_allocations', 'campaign_budget_revisions', 'expense_approval_history', 'expenses', 'financial_transactions', 'donations']) {
      assert.ok(tSet.has(t), `Live Neon must contain table ${t}`);
    }

    const idxRes = await pool.query(`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN ('uq_campaign_budgets_campaign_id', 'uq_budget_alloc_budget_cat', 'uq_fin_tx_active_expense');
    `);
    assert.equal(idxRes.rows.length, 3, 'Live Neon must contain all 3 Batch 5 unique indexes');

    const numRes = await pool.query(`
      SELECT table_name, column_name, data_type, numeric_precision, numeric_scale
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (
          (table_name = 'campaign_budgets' AND column_name = 'total_budget')
          OR (table_name = 'campaign_budget_allocations' AND column_name = 'allocated_amount')
          OR (table_name = 'financial_transactions' AND column_name = 'amount')
        );
    `);
    assert.equal(numRes.rows.length, 3, 'Monetary columns must exist');
    for (const col of numRes.rows) {
      assert.equal(col.data_type, 'numeric', `${col.table_name}.${col.column_name} must be numeric`);
      assert.equal(Number(col.numeric_precision), 14, `${col.table_name}.${col.column_name} precision 14`);
      assert.equal(Number(col.numeric_scale), 2, `${col.table_name}.${col.column_name} scale 2`);
    }

    const baseRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM campaigns) AS campaigns_count,
        (SELECT budget::numeric(14,2)::text FROM campaigns WHERE id = 4) AS camp4_budget,
        (SELECT COUNT(*)::int FROM expenses WHERE id IN ('exp-01', 'exp-02', 'exp-03')) AS legacy_exp_count,
        (SELECT COUNT(*)::int FROM expense_categories) AS expense_categories_count,
        (SELECT COUNT(*)::int FROM donations) AS donations_count;
    `);
    const b = baseRes.rows[0];
    assert.ok(b.campaigns_count >= 3, 'Legacy campaigns intact');
    assert.equal(b.camp4_budget, '500000.00', 'Campaign 4 legacy budget 500000.00 preserved');
    assert.equal(b.legacy_exp_count, 3, 'Legacy unowned expenses exp-01..03 preserved');
    assert.ok(b.expense_categories_count >= 5, 'Legacy expense_categories preserved');
    assert.ok(b.donations_count >= 5, 'Legacy unattributed donations preserved');
    console.log('  [LIVE NEON] Batch 5 read-only schema & legacy baseline verified:', JSON.stringify(b));
    pass('Live Neon Batch 5 schema, NUMERIC(14,2) columns, unique indexes & legacy rows intact (read-only)');
  } finally {
    await pool.end();
  }
}

function createFinanceMockState() {
  const candA = 'usr-cand-1789852392965';
  const candB = 'usr-cand-1789853241511';
  return {
    nextBudgetId: 10,
    nextAllocId: 100,
    nextRevId: 200,
    nextFinTxId: 300,
    nextHistId: 400,
    nextAuditId: 500,
    failNextFinTxInsert: false,
    users: [
      { id: 1, user_code: 'super-1', email: 'super@voterise.in', role: 'super_admin', name: 'Super HQ', status: 'active', token_version: 1 },
      { id: 10, user_code: 'admin-a', email: 'admina@voterise.in', role: 'admin', name: 'Admin A', assigned_candidate_id: candA, status: 'active', token_version: 1 },
      { id: 11, user_code: 'admin-unscoped', email: 'admin0@voterise.in', role: 'admin', name: 'Admin Unscoped', assigned_candidate_id: null, status: 'active', token_version: 1 },
      { id: 563, user_code: candA, email: '563@voterise.in', role: 'candidate', name: 'Candidate A', status: 'active', token_version: 1 },
      { id: 540, user_code: candB, email: '540@voterise.in', role: 'candidate', name: 'Candidate B', status: 'active', token_version: 1 },
      { id: 601, user_code: 'cm-a', email: 'cma@voterise.in', role: 'campaign_manager', name: 'CM A', assigned_candidate_id: candA, status: 'active', token_version: 1 },
      { id: 801, user_code: 'vol-a', email: 'vola@voterise.in', role: 'volunteer', name: 'Vol A', assigned_candidate_id: candA, status: 'active', token_version: 1 }
    ],
    candidates: [
      { id: candA, user_id: '563', candidate_code: 'CAND-LKO-101', candidate_name: 'Candidate A', constituency_name: 'Lucknow Central (AC-101)', election_type: 'Vidhan Sabha (Assembly Election)', campaign_id: '4', party_name: 'AAP' },
      { id: candB, user_id: '540', candidate_code: 'CAND-AGR-087', candidate_name: 'Candidate B', constituency_name: 'Agra South', election_type: 'Lok Sabha (Parliamentary Election)', campaign_id: '5', party_name: 'INC' }
    ],
    campaigns: [
      { id: 4, campaign_code: 'camp-lko-174', candidate_id: candA, title: 'Lucknow Central Campaign', constituency_name: 'Lucknow Central (AC-101)', election_type: 'Vidhan Sabha (Assembly Election)', budget: '500000.00', campaign_status: 'active', start_date: '2026-10-01', end_date: '2026-12-31' },
      { id: 5, campaign_code: 'camp-agr-087', candidate_id: candB, title: 'Agra South Campaign', constituency_name: 'Agra South', election_type: 'Lok Sabha (Parliamentary Election)', budget: '900000.00', campaign_status: 'active', start_date: '2026-10-01', end_date: '2026-12-31' }
    ],
    expense_categories: [
      { id: 'cat-1', name: 'Field Operations', ceiling_amount: '1500000.00', is_statutory: true },
      { id: 'cat-2', name: 'Communications and Media', ceiling_amount: '1500000.00', is_statutory: true }
    ],
    campaign_budgets: [],
    campaign_budget_allocations: [],
    campaign_budget_revisions: [],
    expenses: [
      // Legacy unowned records mirroring Neon exp-01..03 (must NEVER leak into Cand A or Cand B)
      { id: 'exp-01', category_name: 'Field Operations', amount: '45000.00', vendor_name: 'Legacy Print', description: 'Legacy unowned', payment_mode: 'UPI', candidate_id: null, campaign_id: null, approval_status: 'Approved', status: 'Approved', expense_date: '2026-10-01' },
      { id: 'exp-02', category_name: 'Transportation', amount: '25000.00', vendor_name: 'Legacy Fleet', description: 'Legacy unowned', payment_mode: 'Cheque', candidate_id: null, campaign_id: null, approval_status: 'Approved', status: 'Approved', expense_date: '2026-10-02' },
      { id: 'exp-03', category_name: 'Other', amount: '12000.00', vendor_name: 'Legacy Vendor', description: 'Legacy unowned', payment_mode: 'UPI', candidate_id: null, campaign_id: null, approval_status: 'Approved', status: 'Approved', expense_date: '2026-10-03' }
    ],
    financial_transactions: [],
    expense_approval_history: [],
    donations: [
      { id: 1, donor_name: 'Platform Donor', amount: '5000.00', status: 'Verified', created_at: new Date().toISOString() }
    ],
    audit_logs: []
  };
}

function createFinanceMockPool(state) {
  function cloneState(s) {
    return JSON.parse(JSON.stringify(s));
  }

  async function execQuery(sql, params = [], txState = null) {
    const active = txState || state;
    const s = sql.replace(/\s+/g, ' ').trim();
    const low = s.toLowerCase();

    if (/^(begin|commit|rollback)$/i.test(low)) return { rows: [], rowCount: 0 };
    if (low.includes('create table') || low.includes('alter table') || low.includes('create index') || low.includes('create unique index')) {
      return { rows: [], rowCount: 0 };
    }

    // Users lookup for authMiddleware
    if (low.includes('from users where')) {
      const targetId = String(params[0] || '');
      const email = String(params[1] || '').toLowerCase();
      const hit = active.users.find(
        (u) => String(u.id) === targetId || u.user_code === targetId || (email && u.email.toLowerCase() === email)
      );
      return { rows: hit ? [{ ...hit }] : [] };
    }

    // Candidates lookup
    if (low.includes('from candidates where')) {
      const arr = Array.isArray(params[0]) ? params[0].map(String) : [String(params[0] || '')];
      const hit = active.candidates.find(
        (c) => arr.includes(String(c.id)) || arr.includes(String(c.user_id)) || arr.includes(String(c.candidate_code))
      );
      return { rows: hit ? [{ ...hit }] : [] };
    }

    // Campaigns lookup
    if (low.includes('from campaigns where')) {
      if (low.includes('candidate_id = any($1')) {
        const arr = (params[0] || []).map(String);
        const hits = active.campaigns.filter((c) => arr.includes(String(c.candidate_id)));
        return { rows: hits.map((c) => ({ ...c })) };
      }
      const p0 = String(params[0] || '');
      const hit = active.campaigns.find((c) => String(c.id) === p0 || c.campaign_code === p0);
      return { rows: hit ? [{ ...hit }] : [] };
    }

    // Budget fetch
    if (low.includes('from campaign_budgets where')) {
      if (low.includes('where campaign_id = $1')) {
        const hit = active.campaign_budgets.find((b) => Number(b.campaign_id) === Number(params[0]));
        return { rows: hit ? [{ ...hit }] : [] };
      }
      if (low.includes('where id = $1')) {
        const hit = active.campaign_budgets.find((b) => Number(b.id) === Number(params[0]));
        return { rows: hit ? [{ ...hit }] : [] };
      }
    }

    // Budget insert
    if (low.startsWith('insert into campaign_budgets')) {
      const [campaignId, candidateId, title, totalBudget, fiscalPeriod, notes, actorId] = params;
      if (active.campaign_budgets.some((b) => Number(b.campaign_id) === Number(campaignId))) {
        const err = new Error('duplicate key value violates unique constraint "uq_campaign_budgets_campaign_id"');
        err.code = '23505';
        throw err;
      }
      const row = {
        id: active.nextBudgetId++,
        campaign_id: Number(campaignId),
        candidate_id: String(candidateId),
        title,
        total_budget: Number(totalBudget).toFixed(2),
        currency: 'INR',
        fiscal_period: fiscalPeriod,
        notes,
        status: 'Active',
        revision_number: 1,
        created_by: actorId,
        updated_by: actorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      active.campaign_budgets.push(row);
      return { rows: [{ ...row }] };
    }

    // Budget update
    if (low.startsWith('update campaign_budgets set')) {
      const id = Number(params[6]);
      const idx = active.campaign_budgets.findIndex((b) => Number(b.id) === id);
      if (idx === -1) return { rows: [] };
      active.campaign_budgets[idx] = {
        ...active.campaign_budgets[idx],
        title: params[0],
        total_budget: Number(params[1]).toFixed(2),
        fiscal_period: params[2],
        notes: params[3],
        status: 'Revised',
        revision_number: Number(params[4]),
        updated_by: params[5],
        updated_at: new Date().toISOString()
      };
      return { rows: [{ ...active.campaign_budgets[idx] }] };
    }

    // Budget allocations select, insert, update & aggregates
    if (low.includes('campaign_budget_allocations')) {
      if (low.includes('allocated_sum')) {
        const sum = active.campaign_budget_allocations
          .filter((a) => Number(a.budget_id) === Number(params[0]))
          .reduce((acc, a) => acc + toPaise(a.allocated_amount), 0n);
        return { rows: [{ allocated_sum: paiseToDecimalString(sum) }] };
      }
      if (low.includes('from campaign_budget_allocations a left join expenses e')) {
        const rows = active.campaign_budget_allocations
          .filter((a) => Number(a.budget_id) === Number(params[0]))
          .map((a) => {
            const matching = active.expenses.filter(
              (e) => Number(e.campaign_id) === Number(a.campaign_id) && (Number(e.budget_allocation_id) === Number(a.id) || String(e.category_name).toLowerCase() === String(a.category_name).toLowerCase())
            );
            const appPaise = matching.filter((e) => e.approval_status === 'Approved').reduce((acc, e) => acc + toPaise(e.amount), 0n);
            const pendPaise = matching.filter((e) => ['Draft', 'Submitted'].includes(e.approval_status)).reduce((acc, e) => acc + toPaise(e.amount), 0n);
            return {
              ...a,
              approved_spent: paiseToDecimalString(appPaise),
              pending_amount: paiseToDecimalString(pendPaise),
              approved_count: matching.filter((e) => e.approval_status === 'Approved').length
            };
          });
        return { rows };
      }
      if (low.includes('where campaign_id = $1 and lower(category_name) = lower($2)')) {
        const hit = active.campaign_budget_allocations.find(
          (a) => Number(a.campaign_id) === Number(params[0]) && a.category_name.toLowerCase() === String(params[1]).toLowerCase()
        );
        return { rows: hit ? [{ ...hit }] : [] };
      }
      if (low.startsWith('select * from campaign_budget_allocations where id = $1')) {
        const hit = active.campaign_budget_allocations.find((a) => Number(a.id) === Number(params[0]));
        return { rows: hit ? [{ ...hit }] : [] };
      }
      if (low.startsWith('select * from campaign_budget_allocations where budget_id = $1')) {
        const rows = active.campaign_budget_allocations.filter((a) => Number(a.budget_id) === Number(params[0]));
        return { rows: rows.map((r) => ({ ...r })) };
      }
      if (low.includes('where budget_id = $1 and lower(category_name) = lower($2)')) {
        const hit = active.campaign_budget_allocations.find(
          (a) => Number(a.budget_id) === Number(params[0]) && a.category_name.toLowerCase() === String(params[1]).toLowerCase()
        );
        return { rows: hit ? [{ ...hit }] : [] };
      }
      if (low.startsWith('insert into campaign_budget_allocations')) {
        const [budgetId, campaignId, candidateId, categoryName, expCatId, allocatedAmount, notes, actorId] = params;
        const existingIdx = active.campaign_budget_allocations.findIndex(
          (a) => Number(a.budget_id) === Number(budgetId) && a.category_name.toLowerCase() === String(categoryName).toLowerCase()
        );
        if (existingIdx !== -1) {
          active.campaign_budget_allocations[existingIdx] = {
            ...active.campaign_budget_allocations[existingIdx],
            allocated_amount: Number(allocatedAmount).toFixed(2),
            notes,
            updated_by: actorId,
            updated_at: new Date().toISOString()
          };
          return { rows: [{ ...active.campaign_budget_allocations[existingIdx] }] };
        }
        const row = {
          id: active.nextAllocId++,
          budget_id: Number(budgetId),
          campaign_id: Number(campaignId),
          candidate_id: String(candidateId),
          category_name: categoryName,
          expense_category_id: expCatId,
          allocated_amount: Number(allocatedAmount).toFixed(2),
          notes,
          created_by: actorId,
          updated_by: actorId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        active.campaign_budget_allocations.push(row);
        return { rows: [{ ...row }] };
      }
      if (low.startsWith('update campaign_budget_allocations set allocated_amount = $1')) {
        const idx = active.campaign_budget_allocations.findIndex((a) => Number(a.id) === Number(params[2]));
        if (idx === -1) return { rows: [] };
        active.campaign_budget_allocations[idx].allocated_amount = Number(params[0]).toFixed(2);
        active.campaign_budget_allocations[idx].updated_by = params[1];
        active.campaign_budget_allocations[idx].updated_at = new Date().toISOString();
        return { rows: [{ ...active.campaign_budget_allocations[idx] }] };
      }
    }

    // Budget revisions
    if (low.startsWith('insert into campaign_budget_revisions')) {
      const row = {
        id: active.nextRevId++,
        budget_id: Number(params[0]),
        campaign_id: Number(params[1]),
        candidate_id: String(params[2]),
        revision_number: Number(params[3]),
        change_type: low.includes("'budget_created'") ? 'BUDGET_CREATED'
          : low.includes("'budget_revised'") ? 'BUDGET_REVISED'
          : low.includes("'budget_reallocated'") ? 'BUDGET_REALLOCATED'
          : 'ALLOCATION_UPSERT',
        previous_total_budget: params[4] !== undefined && params[4] !== null ? String(params[4]) : null,
        new_total_budget: low.includes("'budget_reallocated'") ? String(params[4]) : (params[5] !== undefined && params[5] !== null ? String(params[5]) : null),
        reason: low.includes("'budget_reallocated'") ? params[7] : (low.includes("'allocation_upsert'") ? params[6] : params[8]),
        changed_at: new Date().toISOString()
      };
      active.campaign_budget_revisions.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.includes('from campaign_budget_revisions where')) {
      const rows = active.campaign_budget_revisions
        .filter((r) => Number(r.campaign_id) === Number(params[0]) || String(r.candidate_id) === String(params[1]))
        .sort((a, b) => b.id - a.id);
      return { rows: rows.map((r) => ({ ...r })) };
    }

    // Expense categories
    if (low.includes('from expense_categories')) {
      return { rows: active.expense_categories.map((c) => ({ ...c })) };
    }

    // Expenses queries
    if (low.startsWith('select * from expenses where id = $1')) {
      const hit = active.expenses.find((e) => String(e.id) === String(params[0]));
      return { rows: hit ? [{ ...hit }] : [] };
    }
    if (low.includes('from expenses e where')) {
      const campId = params[0];
      const ownerIds = Array.isArray(params[1]) ? params[1].map(String) : [];
      const matching = active.expenses.filter(
        (e) => (e.campaign_id && Number(e.campaign_id) === Number(campId)) || (!e.campaign_id && e.candidate_id && ownerIds.includes(String(e.candidate_id)))
      );
      if (low.includes('approved_total')) {
        const sumP = (pred) => paiseToDecimalString(matching.filter(pred).reduce((a, e) => a + toPaise(e.amount), 0n));
        return {
          rows: [{
            approved_total: sumP((e) => (e.approval_status || 'Approved') === 'Approved'),
            pending_total: sumP((e) => ['Draft', 'Submitted'].includes(e.approval_status)),
            draft_total: sumP((e) => e.approval_status === 'Draft'),
            submitted_total: sumP((e) => e.approval_status === 'Submitted'),
            rejected_total: sumP((e) => e.approval_status === 'Rejected'),
            approved_count: matching.filter((e) => (e.approval_status || 'Approved') === 'Approved').length,
            pending_count: matching.filter((e) => ['Draft', 'Submitted'].includes(e.approval_status)).length,
            rejected_count: matching.filter((e) => e.approval_status === 'Rejected').length,
            total_count: matching.length
          }]
        };
      }
      return {
        rows: matching.map((e) => {
          const alloc = active.campaign_budget_allocations.find((a) => Number(a.id) === Number(e.budget_allocation_id));
          return { ...e, allocation_category: alloc?.category_name || null };
        })
      };
    }
    if (low.startsWith('insert into expenses')) {
      const [id, catId, catName, amount, vendorName, vendorPan, invNum, docRef, desc, payMode, isEci, candId, campId, allocId, expDate, statusVal, submittedAt, submittedBy, actorId, actorName] = params;
      const row = {
        id,
        category_id: catId || null,
        category_name: catName,
        amount: Number(amount).toFixed(2),
        vendor_name: vendorName,
        vendor_pan: vendorPan,
        invoice_number: invNum,
        invoice_url: docRef,
        supporting_doc_ref: docRef,
        description: desc,
        payment_mode: payMode,
        is_eci_verified: Boolean(isEci),
        candidate_id: candId,
        campaign_id: Number(campId),
        budget_allocation_id: allocId ? Number(allocId) : null,
        expense_date: expDate,
        approval_status: statusVal,
        status: statusVal,
        submitted_at: submittedAt ? new Date(submittedAt).toISOString() : null,
        submitted_by: submittedBy || null,
        approved_at: null,
        approved_by: null,
        approved_by_name: null,
        rejected_at: null,
        rejected_by: null,
        rejection_reason: null,
        financial_transaction_id: null,
        created_by: actorId,
        created_by_name: actorName || null,
        updated_by: actorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      active.expenses.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.startsWith('update expenses set')) {
      // Distinguish submit, approve, reject, edit
      if (low.includes("approval_status = 'submitted'")) {
        const idx = active.expenses.findIndex((e) => String(e.id) === String(params[1]));
        if (idx === -1) return { rows: [] };
        active.expenses[idx] = {
          ...active.expenses[idx],
          approval_status: 'Submitted',
          status: 'Submitted',
          submitted_at: new Date().toISOString(),
          submitted_by: params[0],
          updated_by: params[0],
          updated_at: new Date().toISOString()
        };
        return { rows: [{ ...active.expenses[idx] }] };
      }
      if (low.includes("approval_status = 'approved'")) {
        const idx = active.expenses.findIndex((e) => String(e.id) === String(params[4]));
        if (idx === -1) return { rows: [] };
        active.expenses[idx] = {
          ...active.expenses[idx],
          approval_status: 'Approved',
          status: 'Approved',
          financial_transaction_id: Number(params[2]),
          budget_allocation_id: active.expenses[idx].budget_allocation_id || params[3] || null,
          approved_by: params[0],
          approved_by_name: params[1],
          approved_at: new Date().toISOString(),
          updated_by: params[0],
          updated_at: new Date().toISOString()
        };
        return { rows: [{ ...active.expenses[idx] }] };
      }
      if (low.includes("approval_status = 'rejected'")) {
        const idx = active.expenses.findIndex((e) => String(e.id) === String(params[2]));
        if (idx === -1) return { rows: [] };
        active.expenses[idx] = {
          ...active.expenses[idx],
          approval_status: 'Rejected',
          status: 'Rejected',
          rejected_by: params[0],
          rejection_reason: params[1],
          rejected_at: new Date().toISOString(),
          updated_by: params[0],
          updated_at: new Date().toISOString()
        };
        return { rows: [{ ...active.expenses[idx] }] };
      }
      // Edit draft/rejected
      const idx = active.expenses.findIndex((e) => String(e.id) === String(params[11]));
      if (idx === -1) return { rows: [] };
      active.expenses[idx] = {
        ...active.expenses[idx],
        description: params[0],
        category_name: params[1],
        budget_allocation_id: params[2],
        amount: Number(params[3]).toFixed(2),
        expense_date: params[4],
        payment_mode: params[5],
        vendor_name: params[6],
        vendor_pan: params[7],
        invoice_number: params[8],
        supporting_doc_ref: params[9],
        invoice_url: params[9],
        updated_by: params[10],
        updated_at: new Date().toISOString()
      };
      return { rows: [{ ...active.expenses[idx] }] };
    }

    // Financial transactions
    if (low.startsWith('insert into financial_transactions')) {
      if (active.failNextFinTxInsert) {
        active.failNextFinTxInsert = false;
        state.failNextFinTxInsert = false;
        throw new Error('SIMULATED_LEDGER_FAILURE');
      }
      const [campaignId, candidateId, expenseId, amount, categoryName, paymentMethod, payeeName, refNum, desc, eciCompliant, txDate, actorId] = params;
      const dup = active.financial_transactions.find(
        (t) => String(t.expense_id) === String(expenseId) && t.transaction_type === 'EXPENSE' && t.status !== 'Reversed'
      );
      if (dup) {
        const err = new Error('duplicate key value violates unique constraint "uq_fin_tx_active_expense"');
        err.code = '23505';
        throw err;
      }
      const row = {
        id: active.nextFinTxId++,
        campaign_id: Number(campaignId),
        candidate_id: String(candidateId),
        type: 'expense',
        transaction_type: 'EXPENSE',
        amount: Number(amount).toFixed(2),
        category: categoryName,
        payment_method: paymentMethod,
        payee_name: payeeName,
        reference_number: refNum,
        description: desc,
        status: 'Posted',
        eci_compliant: eciCompliant,
        expense_id: String(expenseId),
        created_by: actorId,
        transaction_date: txDate,
        created_at: new Date().toISOString()
      };
      active.financial_transactions.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.includes('from financial_transactions where')) {
      if (low.includes('posted_expense_total')) {
        const matching = active.financial_transactions.filter((t) => Number(t.campaign_id) === Number(params[0]));
        const expTxs = matching.filter((t) => t.transaction_type === 'EXPENSE' && t.status !== 'Reversed');
        const incTxs = matching.filter((t) => t.transaction_type === 'INCOME' && ['Posted', 'Verified', 'Completed'].includes(t.status));
        return {
          rows: [{
            posted_expense_total: paiseToDecimalString(expTxs.reduce((a, t) => a + toPaise(t.amount), 0n)),
            posted_expense_count: expTxs.length,
            verified_income_total: paiseToDecimalString(incTxs.reduce((a, t) => a + toPaise(t.amount), 0n)),
            verified_income_count: incTxs.length
          }]
        };
      }
      if (low.includes('where id = $1')) {
        const hit = active.financial_transactions.find((t) => Number(t.id) === Number(params[0]));
        return { rows: hit ? [{ ...hit }] : [] };
      }
      if (low.includes("expense_id = $1 and transaction_type = 'expense'")) {
        const hit = active.financial_transactions.find(
          (t) => String(t.expense_id) === String(params[0]) && t.transaction_type === 'EXPENSE' && t.status !== 'Reversed'
        );
        return { rows: hit ? [{ ...hit }] : [] };
      }
      const campId = params[0];
      const rows = active.financial_transactions.filter(
        (t) => Number(t.campaign_id) === Number(campId)
      );
      return { rows: rows.map((r) => ({ ...r })) };
    }

    // Expense approval history
    if (low.startsWith('insert into expense_approval_history')) {
      const row = {
        id: active.nextHistId++,
        expense_id: String(params[0]),
        campaign_id: Number(params[1]),
        candidate_id: String(params[2]),
        action: low.includes("'created'") ? 'CREATED'
          : low.includes("'edited'") ? 'EDITED'
          : low.includes("'submitted'") ? 'SUBMITTED'
          : low.includes("'approved'") ? 'APPROVED'
          : 'REJECTED',
        created_at: new Date().toISOString()
      };
      active.expense_approval_history.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.includes('from expense_approval_history where expense_id = $1')) {
      const rows = active.expense_approval_history.filter((h) => String(h.expense_id) === String(params[0]));
      return { rows: rows.map((r) => ({ ...r })) };
    }

    // Audit logs
    if (low.startsWith('insert into audit_logs')) {
      const row = {
        id: active.nextAuditId++,
        user_id: params[0],
        user_email: params[1],
        action: params[2],
        entity_type: params[3],
        entity_id: params[4],
        details: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
        ip_address: params[6],
        created_at: new Date().toISOString()
      };
      active.audit_logs.push(row);
      return { rows: [{ ...row }] };
    }
    if (low.includes('from audit_logs where')) {
      const rows = active.audit_logs.slice(-50).reverse();
      return { rows };
    }

    if (low.includes('from donations')) {
      if (low.includes('unattributed_count')) {
        return { rows: [{ unattributed_count: active.donations.length }] };
      }
      return { rows: active.donations.map((d) => ({ ...d })) };
    }

    return { rows: [], rowCount: 0 };
  }

  // Serialized mutex queue for BEGIN..COMMIT + snapshot rollback
  let lockChain = Promise.resolve();
  return {
    query: (sql, params) => execQuery(sql, params, null),
    connect: async () => {
      let releaseLock;
      const myTurn = new Promise((res) => { releaseLock = res; });
      const prev = lockChain;
      lockChain = prev.then(() => myTurn);
      await prev;

      let txSnapshot = null;
      let released = false;
      return {
        query: async (sql, params) => {
          const s = sql.replace(/\s+/g, ' ').trim().toLowerCase();
          if (s === 'begin') {
            txSnapshot = cloneState(state);
            return { rows: [] };
          }
          if (s === 'commit') {
            txSnapshot = null;
            return { rows: [] };
          }
          if (s === 'rollback') {
            if (txSnapshot) {
              Object.assign(state, txSnapshot);
              state.failNextFinTxInsert = false;
              txSnapshot = null;
            }
            return { rows: [] };
          }
          return execQuery(sql, params, null);
        },
        release: () => {
          if (!released) {
            released = true;
            releaseLock();
          }
        }
      };
    }
  };
}

function makeJwt(user) {
  return signToken({
    id: user.id,
    userId: user.id,
    userCode: user.user_code,
    email: user.email,
    role: user.role,
    tokenVersion: user.token_version
  });
}

async function reqJson(baseUrl, method, path, token, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runHttpTests() {
  const state = createFinanceMockState();
  const pool = createFinanceMockPool(state);
  const app = express();
  app.use(express.json());
  app.use(createAuthMiddleware(pool));
  registerCampaignFinanceRoutes(app, { getDbPool: () => pool });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const tokens = {
      super: makeJwt(state.users[0]),
      adminA: makeJwt(state.users[1]),
      adminUnscoped: makeJwt(state.users[2]),
      candA: makeJwt(state.users[3]),
      candB: makeJwt(state.users[4]),
      cmA: makeJwt(state.users[5]),
      volA: makeJwt(state.users[6])
    };
    const candA = state.candidates[0].id;
    const candB = state.candidates[1].id;

    // 1. Strict money parsing precision
    const p1 = parseStrictMoney('100.10');
    const p2 = parseStrictMoney('200.20');
    assert.equal(paiseToDecimalString(p1.paise + p2.paise), '300.30');
    assert.equal(parseStrictMoney('-10').valid, false);
    assert.equal(parseStrictMoney('0').valid, false);
    assert.equal(parseStrictMoney('12.345').valid, false);
    assert.equal(isSafeDocRef('javascript:alert(1)'), false);
    assert.equal(isSafeDocRef('https://res.cloudinary.com/demo/image/upload/v1/receipt.jpg'), true);
    pass('Decimal paise arithmetic (100.10 + 200.20 = 300.30) & safe doc URL checks');

    // 2. Unauthenticated, CM, Volunteer, Unscoped Admin blocked
    let r = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard');
    assert.equal(r.status, 401);
    r = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.cmA);
    assert.equal(r.status, 403);
    r = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.volA);
    assert.equal(r.status, 403);
    r = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.adminUnscoped);
    assert.equal(r.status, 403);
    assert.equal(r.data.code, 'FORBIDDEN_CANDIDATE_CONTEXT');
    pass('Auth & fail-closed RBAC: 401 unauth, 403 CM/Volunteer/Unscoped Admin');

    // 3. Scoped Admin & Candidate A access + Cross-candidate IDOR denial
    r = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.adminA);
    assert.equal(r.status, 200);
    assert.equal(r.data.legacyCampaignBudget, 500000);
    assert.equal(r.data.hasBudgetRecord, false);
    assert.equal(r.data.expenses.length, 0, 'Unowned legacy exp-01..03 must be excluded');
    assert.equal(r.data.donationsSummary.donationsAttributionSupported, false);
    r = await reqJson(baseUrl, 'GET', `/api/campaign-finance/dashboard?candidateId=${candB}`, tokens.candA);
    assert.equal(r.status, 403);
    r = await reqJson(baseUrl, 'GET', `/api/campaign-finance/dashboard?candidateId=${candB}`, tokens.adminA);
    assert.equal(r.status, 403);
    pass('Scoped Admin/Candidate dashboard loads legacy baseline honestly & blocks cross-candidate IDOR');

    // 4. Create campaign budget + duplicate rejection + revision
    r = await reqJson(baseUrl, 'POST', '/api/campaign-finance/budgets', tokens.candA, {
      title: 'Lucknow Central Assembly Budget 2026',
      totalBudget: '500000.00',
      fiscalPeriod: 'Nov-Dec 2026'
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.budget.totalBudget, 500000);
    const budgetId = r.data.budget.id;
    const dupBud = await reqJson(baseUrl, 'POST', '/api/campaign-finance/budgets', tokens.candA, {
      title: 'Dup Budget',
      totalBudget: '100000.00'
    });
    assert.equal(dupBud.status, 409);

    r = await reqJson(baseUrl, 'PUT', `/api/campaign-finance/budgets/${budgetId}`, tokens.candA, {
      totalBudget: '600000.00',
      reason: 'Approved phase-2 outreach increase'
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.budget.revisionNumber, 2);
    assert.equal(r.data.budget.totalBudget, 600000);
    pass('Campaign budget create (201), duplicate prevention (409), and revision tracking (v2)');

    // 5. Category allocations ceiling validation & transactional reallocation
    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/budgets/${budgetId}/allocations`, tokens.candA, {
      categoryName: 'Field Operations',
      allocatedAmount: '400000.00'
    });
    assert.equal(r.status, 201);
    const allocFieldId = r.data.allocation.id;

    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/budgets/${budgetId}/allocations`, tokens.candA, {
      categoryName: 'Communications and Media',
      allocatedAmount: '250000.00'
    });
    assert.equal(r.status, 400, 'Sum of category allocations exceeding total budget must return 400');

    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/budgets/${budgetId}/allocations`, tokens.candA, {
      categoryName: 'Communications and Media',
      allocatedAmount: '200000.00'
    });
    assert.equal(r.status, 201);
    const allocMediaId = r.data.allocation.id;

    r = await reqJson(baseUrl, 'POST', '/api/campaign-finance/budgets/reallocate', tokens.candA, {
      sourceAllocationId: allocFieldId,
      destinationAllocationId: allocMediaId,
      amount: '50000.50',
      reason: 'Shift funds to digital media'
    });
    assert.equal(r.status, 200);
    const dashAfterRealloc = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.candA);
    const fAlloc = dashAfterRealloc.data.allocations.find((a) => a.id === allocFieldId);
    const mAlloc = dashAfterRealloc.data.allocations.find((a) => a.id === allocMediaId);
    assert.equal(fAlloc.allocatedAmount, 349999.5);
    assert.equal(mAlloc.allocatedAmount, 250000.5);
    const lastRev = state.campaign_budget_revisions[state.campaign_budget_revisions.length - 1];
    assert.equal(lastRev.revision_number, 2);
    assert.equal(lastRev.previous_total_budget, '600000.00');
    pass('Allocation sum ceiling enforced, paise reallocation accurate, revision_number preserved');

    // 6. Unsafe document ref & Draft/Reject/Resubmit/Approve lifecycle
    r = await reqJson(baseUrl, 'POST', '/api/campaign-finance/expenses/create', tokens.candA, {
      categoryName: 'Field Operations',
      description: 'XSS URL validation probe',
      amount: '100.10',
      vendorName: 'XSS Test',
      supportingDocRef: 'javascript:alert(document.cookie)',
      expenseDate: '2026-11-20'
    });
    assert.equal(r.status, 400);
    assert.equal(r.data.code, 'INVALID_DOC_REF');

    r = await reqJson(baseUrl, 'POST', '/api/campaign-finance/expenses/create', tokens.candA, {
      categoryName: 'Field Operations',
      amount: '100.10',
      vendorName: 'Print House',
      description: 'Booth kits',
      paymentMode: 'UPI',
      expenseDate: '2026-11-20',
      submitForApproval: false
    });
    assert.equal(r.status, 201);
    const expId = r.data.expense.id;
    assert.equal(r.data.expense.approvalStatus, 'Draft');

    // Edit Draft
    r = await reqJson(baseUrl, 'PUT', `/api/campaign-finance/expenses/${expId}`, tokens.candA, {
      amount: '200.20',
      vendorName: 'Print House Updated',
      expenseDate: '2026-11-20'
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.expense.amount, 200.2);

    // Submit -> Reject (requires reason) -> Resubmit
    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/submit`, tokens.candA, {});
    assert.equal(r.status, 200);
    assert.equal(r.data.expense.approvalStatus, 'Submitted');

    let badRej = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/reject`, tokens.candA, { reason: 'no' });
    assert.equal(badRej.status, 400);

    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/reject`, tokens.candA, { reason: 'Missing GST invoice copy' });
    assert.equal(r.status, 200);
    assert.equal(r.data.expense.approvalStatus, 'Rejected');

    // Verify Rejected and Draft expenses do NOT affect approved spend
    let midDash = await reqJson(baseUrl, 'GET', '/api/campaign-finance/dashboard', tokens.candA);
    assert.equal(midDash.data.metrics.totalApprovedExpenditure, 0);
    assert.equal(midDash.data.metrics.rejectedExpensesTotal, 200.2);

    // Resubmit
    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/submit`, tokens.candA, {});
    assert.equal(r.status, 200);
    pass('Expense Draft -> Edit -> Submit -> Reject (reason required) -> Resubmit lifecycle');

    // 7. DB rollback safety check on simulated ledger failure
    state.failNextFinTxInsert = true;
    r = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/approve`, tokens.candA, {});
    assert.equal(r.status, 500);
    const afterRollback = state.expenses.find((e) => e.id === expId);
    assert.equal(afterRollback.approval_status, 'Submitted', 'Failed tx must roll back approval status');
    assert.equal(state.financial_transactions.length, 0);
    pass('Atomic transaction rollback: simulated ledger failure leaves expense Submitted with 0 ledger rows');

    // 8. Concurrent approval race -> exactly 1 financial_transaction, duplicate returns 409
    const [app1, app2] = await Promise.all([
      reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/approve`, tokens.candA, {}),
      reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/approve`, tokens.adminA, {})
    ]);
    const statuses = [app1.status, app2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);
    assert.equal(state.financial_transactions.length, 1, 'Exactly one financial_transactions EXPENSE row must exist');
    assert.equal(state.financial_transactions[0].amount, '200.20');
    assert.equal(state.financial_transactions[0].expense_id, expId);

    // Locked after approval
    const editLocked = await reqJson(baseUrl, 'PUT', `/api/campaign-finance/expenses/${expId}`, tokens.candA, { amount: '999.00', expenseDate: '2026-11-20' });
    assert.equal(editLocked.status, 409);
    const rejLocked = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${expId}/reject`, tokens.candA, { reason: 'Cannot reject' });
    assert.equal(rejLocked.status, 409);
    pass('Concurrent approval idempotency (200 + 409), atomic EXPENSE ledger posting & post-approval immutability');

    // 9. Approve second expense (100.10) to verify decimal reconciliation 200.20 + 100.10 = 300.30
    const e2 = await reqJson(baseUrl, 'POST', '/api/campaign-finance/expenses/create', tokens.candA, {
      categoryName: 'Communications and Media',
      description: 'Local Radio Awareness Spot',
      amount: '100.10',
      vendorName: 'Radio Spot',
      paymentMode: 'Bank Transfer (NEFT/RTGS)',
      expenseDate: '2026-11-20',
      submitForApproval: true
    });
    assert.equal(e2.status, 201);
    const appE2 = await reqJson(baseUrl, 'POST', `/api/campaign-finance/expenses/${e2.data.expense.id}/approve`, tokens.candA, {});
    assert.equal(appE2.status, 200);

    const sumRes = await reqJson(baseUrl, 'GET', '/api/campaign-finance/summary', tokens.candA);
    assert.equal(sumRes.status, 200);
    assert.equal(sumRes.data.expenditure.totalSpent, 300.3);
    assert.equal(sumRes.data.batch5.metrics.reconciliationMatched, true);
    assert.equal(sumRes.data.batch5.metrics.postedExpenseTransactionsTotal, 300.3);

    // History & Audit export
    const histRes = await reqJson(baseUrl, 'GET', `/api/campaign-finance/expenses/${expId}/history`, tokens.candA);
    assert.equal(histRes.status, 200);
    assert.ok(histRes.data.history.length >= 5);
    const crossHist = await reqJson(baseUrl, 'GET', `/api/campaign-finance/expenses/${expId}/history`, tokens.candB);
    assert.equal(crossHist.status, 403);
    const expRes = await reqJson(baseUrl, 'GET', '/api/campaign-finance/audit-export', tokens.candA);
    assert.equal(expRes.status, 200);
    assert.equal(expRes.data.data.donationsSummary.donationsAttributionSupported, false);
    pass('Decimal ledger reconciliation (300.30), approval history, cross-candidate history block & audit export');
  } finally {
    await new Promise((res) => server.close(res));
  }
}

async function main() {
  console.log('--- RUNNING VOTERISE BATCH 5 FINANCE VERIFICATION SUITE ---');
  await verifyLiveNeonBatch5ReadOnly();
  await runHttpTests();
  console.log(`--- BATCH 5 VERIFICATION PASSED (${passed}/${total}) ---`);
}

main().catch((err) => {
  console.error('Batch 5 test failure:', err);
  process.exit(1);
});
