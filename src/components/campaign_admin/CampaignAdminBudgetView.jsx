import React, { useState, useEffect, useCallback } from 'react';
import {
  DollarSign,
  Plus,
  Edit3,
  CheckCircle2,
  XCircle,
  Send,
  Clock,
  ShieldCheck,
  AlertCircle,
  Filter,
  Search,
  History,
  FileText,
  RefreshCw,
  Receipt,
  Layers,
  Inbox,
  X,
  Info
} from 'lucide-react';
import { campaignFinanceService } from '../../services/campaignFinanceService.js';

const BUDGET_CATEGORIES = [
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

const PAYMENT_MODES = [
  'Bank Transfer (NEFT/RTGS)',
  'Cheque',
  'UPI',
  'Debit/Credit Card',
  'Cash (Within ECI Limit)',
  'Other'
];

const EXPENSE_STATUSES = ['All', 'Draft', 'Submitted', 'Approved', 'Rejected'];

function formatINR(val) {
  const num = Number(val || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: num % 1 !== 0 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function statusBadgeClass(status) {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Submitted':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'Rejected':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export const CampaignAdminBudgetView = ({ campaign, onRefreshCampaign }) => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionBanner, setActionBanner] = useState(null);

  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'expenses' | 'transactions' | 'audit'

  // Expense Filters
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal States
  const [budgetModal, setBudgetModal] = useState({ open: false, mode: 'create' });
  const [budgetForm, setBudgetForm] = useState({
    title: '',
    totalBudget: '',
    fiscalPeriod: '2026 Assembly Campaign',
    notes: '',
    reason: ''
  });

  const [allocModal, setAllocModal] = useState({ open: false, mode: 'create', allocation: null });
  const [allocForm, setAllocForm] = useState({
    categoryName: BUDGET_CATEGORIES[0],
    allocatedAmount: '',
    notes: '',
    reason: ''
  });

  const [expenseModal, setExpenseModal] = useState({ open: false, mode: 'create', expense: null });
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    categoryName: BUDGET_CATEGORIES[0],
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    paymentMode: PAYMENT_MODES[0],
    vendorName: '',
    vendorPan: '',
    invoiceNumber: '',
    supportingDocRef: '',
    submitForApproval: true,
    reason: ''
  });

  const [rejectModal, setRejectModal] = useState({ open: false, expense: null, reason: '' });
  const [historyModal, setHistoryModal] = useState({ open: false, loading: false, expense: null, history: [], transaction: null, error: null });

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const scopeParams = {
    campaignId: campaign?.dbId || campaign?.id,
    candidateId: campaign?.candidate?.id || campaign?.candidate_id
  };

  const loadFinanceDashboard = useCallback(async (overrideFilters = null) => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await campaignFinanceService.getDashboard({
        campaignId: scopeParams.campaignId,
        candidateId: scopeParams.candidateId,
        category: overrideFilters?.category ?? filterCategory,
        status: overrideFilters?.status ?? filterStatus,
        fromDate: overrideFilters?.fromDate ?? filterFromDate,
        toDate: overrideFilters?.toDate ?? filterToDate,
        q: overrideFilters?.q ?? searchQuery
      });
      if (res && res.success) {
        setDashboard(res);
      } else {
        throw new Error(res?.error || 'Failed to load campaign finance ledger.');
      }
    } catch (err) {
      setLoadError(err.message || 'Failed to load campaign finance ledger.');
    } finally {
      setLoading(false);
    }
  }, [scopeParams.campaignId, scopeParams.candidateId, filterCategory, filterStatus, filterFromDate, filterToDate, searchQuery]);

  useEffect(() => {
    loadFinanceDashboard();
  }, [scopeParams.campaignId, scopeParams.candidateId]);

  const notifySuccess = (msg) => {
    setActionBanner({ type: 'success', text: msg });
    setTimeout(() => setActionBanner((prev) => (prev?.text === msg ? null : prev)), 6000);
  };

  const notifyError = (msg) => {
    setActionBanner({ type: 'error', text: msg });
  };

  // Budget Handlers
  const openCreateBudget = () => {
    setFormError(null);
    setBudgetForm({
      title: `${campaign?.campaignName || campaign?.title || 'Campaign'} Master Budget`,
      totalBudget: dashboard?.legacyCampaignBudget ? String(dashboard.legacyCampaignBudget) : '',
      fiscalPeriod: '2026 Election Cycle',
      notes: '',
      reason: 'Initial campaign budget registration'
    });
    setBudgetModal({ open: true, mode: 'create' });
  };

  const openEditBudget = () => {
    if (!dashboard?.budget) return;
    setFormError(null);
    setBudgetForm({
      title: dashboard.budget.title || '',
      totalBudget: String(dashboard.budget.totalBudget),
      fiscalPeriod: dashboard.budget.fiscalPeriod || '',
      notes: dashboard.budget.notes || '',
      reason: ''
    });
    setBudgetModal({ open: true, mode: 'edit' });
  };

  const handleBudgetSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      let res;
      if (budgetModal.mode === 'create') {
        res = await campaignFinanceService.createBudget({
          ...scopeParams,
          title: budgetForm.title,
          totalBudget: budgetForm.totalBudget,
          fiscalPeriod: budgetForm.fiscalPeriod,
          notes: budgetForm.notes,
          reason: budgetForm.reason
        });
      } else {
        res = await campaignFinanceService.updateBudget(dashboard.budget.id, {
          title: budgetForm.title,
          totalBudget: budgetForm.totalBudget,
          fiscalPeriod: budgetForm.fiscalPeriod,
          notes: budgetForm.notes,
          reason: budgetForm.reason || 'Budget revised by candidate authority'
        });
      }
      setBudgetModal({ open: false, mode: 'create' });
      await loadFinanceDashboard();
      if (typeof onRefreshCampaign === 'function') onRefreshCampaign();
      notifySuccess(res.message || 'Campaign budget persisted in PostgreSQL.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Allocation Handlers
  const openCreateAllocation = () => {
    const existingNames = new Set((dashboard?.allocations || []).map((a) => a.categoryName.toLowerCase()));
    const nextDefault = BUDGET_CATEGORIES.find((c) => !existingNames.has(c.toLowerCase())) || BUDGET_CATEGORIES[0];
    setFormError(null);
    setAllocForm({
      categoryName: nextDefault,
      allocatedAmount: '',
      notes: '',
      reason: ''
    });
    setAllocModal({ open: true, mode: 'create', allocation: null });
  };

  const openEditAllocation = (alloc) => {
    setFormError(null);
    setAllocForm({
      categoryName: alloc.categoryName,
      allocatedAmount: String(alloc.allocatedAmount),
      notes: alloc.notes || '',
      reason: ''
    });
    setAllocModal({ open: true, mode: 'edit', allocation: alloc });
  };

  const handleAllocationSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !dashboard?.budget) return;
    setFormError(null);
    setSubmitting(true);
    try {
      let res;
      if (allocModal.mode === 'create') {
        res = await campaignFinanceService.createAllocation(dashboard.budget.id, {
          categoryName: allocForm.categoryName,
          allocatedAmount: allocForm.allocatedAmount,
          notes: allocForm.notes,
          reason: allocForm.reason
        });
      } else {
        res = await campaignFinanceService.updateAllocation(dashboard.budget.id, allocModal.allocation.id, {
          allocatedAmount: allocForm.allocatedAmount,
          notes: allocForm.notes,
          reason: allocForm.reason || `Updated ${allocModal.allocation.categoryName} allocation`
        });
      }
      setAllocModal({ open: false, mode: 'create', allocation: null });
      await loadFinanceDashboard();
      notifySuccess(res.message || 'Category allocation saved.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Expense Handlers
  const openCreateExpense = () => {
    const allocCats = (dashboard?.allocations || []).map((a) => a.categoryName);
    setFormError(null);
    setExpenseForm({
      description: '',
      categoryName: allocCats[0] || BUDGET_CATEGORIES[0],
      amount: '',
      expenseDate: new Date().toISOString().split('T')[0],
      paymentMode: PAYMENT_MODES[0],
      vendorName: '',
      vendorPan: '',
      invoiceNumber: '',
      supportingDocRef: '',
      submitForApproval: true,
      reason: ''
    });
    setExpenseModal({ open: true, mode: 'create', expense: null });
  };

  const openEditExpense = (exp) => {
    setFormError(null);
    setExpenseForm({
      description: exp.description || '',
      categoryName: exp.categoryName || BUDGET_CATEGORIES[0],
      amount: String(exp.amount),
      expenseDate: exp.expenseDate || new Date().toISOString().split('T')[0],
      paymentMode: exp.paymentMode || PAYMENT_MODES[0],
      vendorName: exp.vendorName || '',
      vendorPan: exp.vendorPan || '',
      invoiceNumber: exp.invoiceNumber || '',
      supportingDocRef: exp.supportingDocRef || '',
      submitForApproval: false,
      reason: ''
    });
    setExpenseModal({ open: true, mode: 'edit', expense: exp });
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      let res;
      if (expenseModal.mode === 'create') {
        res = await campaignFinanceService.createExpense({
          ...scopeParams,
          description: expenseForm.description,
          categoryName: expenseForm.categoryName,
          amount: expenseForm.amount,
          expenseDate: expenseForm.expenseDate,
          paymentMode: expenseForm.paymentMode,
          vendorName: expenseForm.vendorName,
          vendorPan: expenseForm.vendorPan,
          invoiceNumber: expenseForm.invoiceNumber,
          supportingDocRef: expenseForm.supportingDocRef,
          submitForApproval: expenseForm.submitForApproval
        });
      } else {
        res = await campaignFinanceService.updateExpense(expenseModal.expense.id, {
          description: expenseForm.description,
          categoryName: expenseForm.categoryName,
          amount: expenseForm.amount,
          expenseDate: expenseForm.expenseDate,
          paymentMode: expenseForm.paymentMode,
          vendorName: expenseForm.vendorName,
          vendorPan: expenseForm.vendorPan,
          invoiceNumber: expenseForm.invoiceNumber,
          supportingDocRef: expenseForm.supportingDocRef,
          reason: expenseForm.reason || 'Updated expense details'
        });
      }
      setExpenseModal({ open: false, mode: 'create', expense: null });
      await loadFinanceDashboard();
      notifySuccess(res.message || 'Expense persisted in PostgreSQL.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForApproval = async (exp) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await campaignFinanceService.submitExpense(exp.id, { remarks: 'Submitted for financial approval' });
      await loadFinanceDashboard();
      notifySuccess(res.message || 'Expense submitted for approval.');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveExpense = async (exp) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await campaignFinanceService.approveExpense(exp.id, { remarks: 'Approved by authorized candidate authority' });
      await loadFinanceDashboard();
      if (typeof onRefreshCampaign === 'function') onRefreshCampaign();
      notifySuccess(res.message || 'Expense approved and posted to financial transactions.');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !rejectModal.expense) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await campaignFinanceService.rejectExpense(rejectModal.expense.id, {
        rejectionReason: rejectModal.reason
      });
      setRejectModal({ open: false, expense: null, reason: '' });
      await loadFinanceDashboard();
      notifySuccess(res.message || 'Expense rejected.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openExpenseHistory = async (exp) => {
    setHistoryModal({ open: true, loading: true, expense: exp, history: [], transaction: null, error: null });
    try {
      const res = await campaignFinanceService.getExpenseHistory(exp.id);
      setHistoryModal({
        open: true,
        loading: false,
        expense: res.expense || exp,
        history: res.history || [],
        transaction: res.financialTransaction || null,
        error: null
      });
    } catch (err) {
      setHistoryModal({ open: true, loading: false, expense: exp, history: [], transaction: null, error: err.message });
    }
  };

  const applyFilters = (e) => {
    if (e) e.preventDefault();
    loadFinanceDashboard({
      category: filterCategory,
      status: filterStatus,
      fromDate: filterFromDate,
      toDate: filterToDate,
      q: searchQuery
    });
  };

  const clearFilters = () => {
    setFilterCategory('All');
    setFilterStatus('All');
    setFilterFromDate('');
    setFilterToDate('');
    setSearchQuery('');
    loadFinanceDashboard({ category: 'All', status: 'All', fromDate: '', toDate: '', q: '' });
  };

  if (loading && !dashboard) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
        Loading authoritative PostgreSQL campaign budget & expenditure ledger...
      </div>
    );
  }

  if (loadError && !dashboard) {
    return (
      <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 space-y-2 text-xs text-rose-800">
        <div className="font-black text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          <span>Campaign Finance Access Restricted or Unavailable</span>
        </div>
        <p>{loadError}</p>
      </div>
    );
  }

  const budget = dashboard?.budget || null;
  const allocations = dashboard?.allocations || [];
  const revisions = dashboard?.revisions || [];
  const metrics = dashboard?.metrics || {};
  const expenses = dashboard?.expenses || [];
  const transactions = dashboard?.financialTransactions || [];
  const auditLogs = dashboard?.auditLogs || [];
  const donationsSummary = dashboard?.donationsSummary || {};
  const scopeInfo = dashboard?.scope || {};

  const categoryOptions = Array.from(new Set([...BUDGET_CATEGORIES, ...allocations.map((a) => a.categoryName)]));

  return (
    <div className="space-y-5 animate-in fade-in duration-200" id="campaign-budget-dashboard">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Campaign Budget & Expenditure Control</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500 font-medium">{scopeInfo.candidateName || 'Candidate Scope'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {budget ? budget.title : 'Campaign Budget & Expenditure Ledger'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {budget
                ? `Approved Budget ${formatINR(metrics.totalApprovedBudget)} (Rev #${budget.revisionNumber}) • Approved Expenditure ${formatINR(metrics.totalApprovedExpenditure)} • Remaining ${formatINR(metrics.remainingBudget)}`
                : 'No structured campaign budget record has been configured yet. Create a campaign budget to allocate categories and track utilization.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadFinanceDashboard()}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {!budget ? (
              <button
                type="button"
                onClick={openCreateBudget}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Campaign Budget</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openEditBudget}
                  className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit / Revise Budget</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateAllocation}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Allocate Category</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={openCreateExpense}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Record Expense</span>
            </button>
          </div>
        </div>

        {actionBanner && (
          <div
            className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              actionBanner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span>{actionBanner.text}</span>
            <button type="button" onClick={() => setActionBanner(null)} className="p-0.5 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {!budget && dashboard?.legacyCampaignBudget !== null && dashboard?.legacyCampaignBudget !== undefined && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Legacy Campaign Ceiling Found:</strong> Campaign table carries a legacy ceiling of{' '}
              <strong>{formatINR(dashboard.legacyCampaignBudget)}</strong>, but no structured{' '}
              <code>campaign_budgets</code> master record or category allocations have been created yet. Click{' '}
              <strong>Create Campaign Budget</strong> to initialize auditable budget tracking.
            </div>
          </div>
        )}

        {/* SQL-Derived KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Approved Budget</div>
            <div className="text-lg sm:text-xl font-black text-slate-900">{formatINR(metrics.totalApprovedBudget)}</div>
            <div className="text-[11px] text-slate-500">
              Allocated: <strong>{formatINR(metrics.totalAllocatedBudget)}</strong> • Unallocated:{' '}
              <strong>{formatINR(metrics.unallocatedBudget)}</strong>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Approved Expenditure</div>
            <div className="text-lg sm:text-xl font-black text-emerald-700">{formatINR(metrics.totalApprovedExpenditure)}</div>
            <div className="text-[11px] text-slate-500">
              {metrics.counts?.approved || 0} approved • Utilization:{' '}
              <strong>{Number(metrics.budgetUtilizationPct || 0)}%</strong>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Remaining Budget</div>
            <div className={`text-lg sm:text-xl font-black ${Number(metrics.remainingBudget) < 0 ? 'text-rose-700' : 'text-blue-700'}`}>
              {formatINR(metrics.remainingBudget)}
            </div>
            <div className="text-[11px] text-slate-500">
              Pending ({metrics.counts?.pending || 0}): <strong>{formatINR(metrics.pendingExpensesTotal)}</strong> • Rejected ({metrics.counts?.rejected || 0}): <strong>{formatINR(metrics.rejectedExpensesTotal)}</strong>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Verified Campaign Income</div>
            <div className="text-lg sm:text-xl font-black text-slate-900">{formatINR(metrics.verifiedIncomeTotal)}</div>
            <div className="text-[11px] text-slate-500">
              {donationsSummary.donationsAttributionSupported
                ? `${metrics.verifiedIncomeCount || 0} attributed transactions`
                : 'Unattributed donations excluded (schema limitation)'}
            </div>
          </div>
        </div>

        {/* Utilization Bar */}
        {budget && (
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Approved Budget Utilization</span>
              <span>
                {formatINR(metrics.totalApprovedExpenditure)} / {formatINR(metrics.totalApprovedBudget)} (
                {Number(metrics.budgetUtilizationPct || 0)}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  Number(metrics.budgetUtilizationPct) >= 95
                    ? 'bg-rose-500'
                    : Number(metrics.budgetUtilizationPct) >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, Number(metrics.budgetUtilizationPct || 0)))}%` }}
              />
            </div>
          </div>
        )}

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          {[
            { id: 'overview', label: `Budget & Allocations (${allocations.length})` },
            { id: 'expenses', label: `Expenses & Approvals (${expenses.length})` },
            { id: 'transactions', label: `Transactions & Donations (${transactions.length})` },
            { id: 'audit', label: `Audit & Revisions (${auditLogs.length + revisions.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
                subTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Tab 1: Budget & Allocations */}
      {subTab === 'overview' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-black text-slate-900 text-sm">Category Budget Allocations</h3>
              <p className="text-[11px] text-slate-500">
                Allocations reserve budget caps per category; expenditure tracks Approved expenses only.
              </p>
            </div>
            {budget && (
              <button
                type="button"
                onClick={openCreateAllocation}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            )}
          </div>

          {allocations.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 space-y-2">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-xs font-bold text-slate-700">No category allocations configured</div>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                {budget
                  ? 'Allocate approved budget across operational categories such as Field Operations, Public Meetings and Events, or Printing and Publicity.'
                  : 'Create the campaign master budget first before allocating amounts to categories.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Allocated</th>
                    <th className="py-3 px-4">Approved Spent</th>
                    <th className="py-3 px-4">Pending</th>
                    <th className="py-3 px-4">Remaining</th>
                    <th className="py-3 px-4">Utilization</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                  {allocations.map((alloc) => (
                    <tr key={alloc.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{alloc.categoryName}</div>
                        {alloc.notes && <div className="text-[11px] text-slate-500 font-normal">{alloc.notes}</div>}
                      </td>
                      <td className="py-3 px-4 font-bold">{formatINR(alloc.allocatedAmount)}</td>
                      <td className="py-3 px-4 font-bold text-emerald-700">{formatINR(alloc.approvedSpent)}</td>
                      <td className="py-3 px-4 text-amber-700">{formatINR(alloc.pendingAmount)}</td>
                      <td className={`py-3 px-4 font-bold ${alloc.remainingAmount < 0 ? 'text-rose-700' : 'text-slate-700'}`}>
                        {formatINR(alloc.remainingAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                alloc.utilizationPct >= 100 ? 'bg-rose-500' : alloc.utilizationPct >= 80 ? 'bg-amber-500' : 'bg-blue-600'
                              }`}
                              style={{ width: `${Math.min(100, alloc.utilizationPct)}%` }}
                            />
                          </div>
                          <span className="font-bold text-[11px]">{alloc.utilizationPct}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditAllocation(alloc)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 2: Expenses & Approvals */}
      {subTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <form onSubmit={applyFilters} className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-slate-500" />
                <span>Expense Ledger & Approval Queue</span>
              </h3>
              <button
                type="button"
                onClick={openCreateExpense}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Expense</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
              <div className="relative lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search description, vendor, invoice..."
                  aria-label="Search expenses"
                  className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Filter by category"
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              >
                <option value="All">All Categories</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter by approval status"
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              >
                {EXPENSE_STATUSES.map((st) => (
                  <option key={st} value={st}>{st === 'All' ? 'All Statuses' : st}</option>
                ))}
              </select>

              <input
                type="date"
                value={filterFromDate}
                onChange={(e) => setFilterFromDate(e.target.value)}
                aria-label="From date"
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              />

              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={filterToDate}
                  onChange={(e) => setFilterToDate(e.target.value)}
                  aria-label="To date"
                  className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer shrink-0"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-2.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl font-bold text-slate-600 cursor-pointer shrink-0"
                >
                  Reset
                </button>
              </div>
            </div>
          </form>

          {expenses.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 space-y-2">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-xs font-bold text-slate-700">No campaign expenses found</div>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                Record an expense receipt or adjust your date/category/status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Expense & Invoice</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Vendor / Mode</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Approval Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{exp.description}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {exp.invoiceNumber ? `Inv: ${exp.invoiceNumber}` : 'No invoice #'}
                          {exp.supportingDocRef ? ` • Doc: ${exp.supportingDocRef}` : ''}
                          {exp.financialTransactionId ? ` • Ledger Txn #${exp.financialTransactionId}` : ''}
                        </div>
                        {exp.rejectionReason && (
                          <div className="text-[11px] text-rose-700 mt-1">
                            Rejected: {exp.rejectionReason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold">{exp.categoryName}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{exp.vendorName || '—'}</div>
                        <div className="text-[11px] text-slate-500">{exp.paymentMode}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{exp.expenseDate || '—'}</td>
                      <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">{formatINR(exp.amount)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-block ${statusBadgeClass(exp.approvalStatus)}`}>
                          {exp.approvalStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end flex-wrap gap-1.5">
                          {exp.approvalStatus !== 'Approved' && (
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => openEditExpense(exp)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {(exp.approvalStatus === 'Draft' || exp.approvalStatus === 'Rejected') && (
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleSubmitForApproval(exp)}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Submit</span>
                            </button>
                          )}
                          {(exp.approvalStatus === 'Draft' || exp.approvalStatus === 'Submitted') && (
                            <>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleApproveExpense(exp)}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => {
                                  setFormError(null);
                                  setRejectModal({ open: true, expense: exp, reason: '' });
                                }}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openExpenseHistory(exp)}
                            className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <History className="w-3 h-3" />
                            <span>History</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: Financial Transactions & Donations Limitation */}
      {subTab === 'transactions' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-1.5">
            <div className="font-black flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Donations Ownership Attribution Limitation</span>
            </div>
            <p>{donationsSummary.limitationNotice}</p>
            <p className="text-[11px] text-amber-800">
              Verified Candidate-Owned Income: <strong>{formatINR(donationsSummary.verifiedCandidateIncomeTotal || 0)}</strong> ({donationsSummary.verifiedIncomeCount || 0} owned records) • Global Unattributed Donations Table Rows Excluded: <strong>{donationsSummary.unattributedDonationsTableCount ?? 0}</strong>.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-slate-900 text-sm">Posted Financial Transactions Ledger</h3>
                <p className="text-[11px] text-slate-500">
                  Approved expenses post exactly once to <code>financial_transactions</code> without duplicate counting.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-xl border text-[11px] font-bold ${
                  metrics.reconciliationMatched
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {metrics.reconciliationMatched
                  ? `Reconciled: Approved Expenses (${formatINR(metrics.totalApprovedExpenditure)}) = Posted Txns (${formatINR(metrics.postedExpenseTransactionsTotal)})`
                  : `Mismatch Detected: Expenses ${formatINR(metrics.totalApprovedExpenditure)} vs Txns ${formatINR(metrics.postedExpenseTransactionsTotal)}`}
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 text-xs text-slate-500">
                No posted financial transactions for this campaign yet. Approving an expense posts its ledger transaction atomically.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4">Txn ID</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Expense Ref</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Payee / Reference</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold">#{tx.id}</td>
                        <td className="py-3 px-4 font-bold">{tx.transactionType}</td>
                        <td className="py-3 px-4 text-slate-600">{tx.expenseId || '—'}</td>
                        <td className="py-3 px-4">{tx.category}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold">{tx.payeeName || '—'}</div>
                          <div className="text-[11px] text-slate-500">{tx.referenceNumber || tx.paymentMethod || ''}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{tx.transactionDate || '—'}</td>
                        <td className="py-3 px-4 font-black">{formatINR(tx.amount)}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Audit & Revisions Trail */}
      {subTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-sm">Budget Revision History</h3>
              <p className="text-[11px] text-slate-500">Immutable record of budget creations and category revisions.</p>
            </div>
            {revisions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No budget revisions logged yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {revisions.map((rev) => (
                  <div key={rev.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{rev.change_type} (Rev #{rev.revision_number})</span>
                      <span className="text-[11px] text-slate-500 font-normal">{formatDateTime(rev.changed_at)}</span>
                    </div>
                    <div className="text-slate-700">{rev.reason}</div>
                    <div className="text-[11px] text-slate-500">By: {rev.changed_by_name || rev.changed_by}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-sm">Platform Financial Audit Logs</h3>
              <p className="text-[11px] text-slate-500">Read-only <code>audit_logs</code> entries for budget and expense operations.</p>
            </div>
            {auditLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No financial audit log entries recorded yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{log.action}</span>
                      <span className="text-[11px] text-slate-500 font-normal">{formatDateTime(log.created_at)}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Entity: {log.entity_type} #{log.entity_id} • By: {log.user_email || log.user_id}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Budget */}
      {budgetModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                {budgetModal.mode === 'create' ? 'Create Campaign Budget' : 'Edit & Revise Campaign Budget'}
              </h3>
              <button type="button" onClick={() => setBudgetModal({ open: false, mode: 'create' })} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{formError}</div>}

            <form onSubmit={handleBudgetSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Budget Title *</label>
                <input
                  type="text"
                  required
                  value={budgetForm.title}
                  onChange={(e) => setBudgetForm({ ...budgetForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Total Approved Budget (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={budgetForm.totalBudget}
                    onChange={(e) => setBudgetForm({ ...budgetForm, totalBudget: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fiscal / Election Period</label>
                  <input
                    type="text"
                    value={budgetForm.fiscalPeriod}
                    onChange={(e) => setBudgetForm({ ...budgetForm, fiscalPeriod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Revision / Creation Reason *</label>
                <input
                  type="text"
                  required
                  value={budgetForm.reason}
                  onChange={(e) => setBudgetForm({ ...budgetForm, reason: e.target.value })}
                  placeholder="Reason for budget creation or revision"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={budgetForm.notes}
                  onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBudgetModal({ open: false, mode: 'create' })} className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60">
                  {submitting ? 'Saving...' : budgetModal.mode === 'create' ? 'Save Campaign Budget' : 'Save Revision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Category Allocation */}
      {allocModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                {allocModal.mode === 'create' ? 'Add Category Allocation' : 'Edit Category Allocation'}
              </h3>
              <button type="button" onClick={() => setAllocModal({ open: false, mode: 'create', allocation: null })} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{formError}</div>}

            <form onSubmit={handleAllocationSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Category *</label>
                <select
                  disabled={allocModal.mode === 'edit'}
                  value={allocForm.categoryName}
                  onChange={(e) => setAllocForm({ ...allocForm, categoryName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white disabled:bg-slate-100"
                >
                  {BUDGET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Allocated Amount (INR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min={allocModal.mode === 'create' ? '1' : '0'}
                  required
                  value={allocForm.allocatedAmount}
                  onChange={(e) => setAllocForm({ ...allocForm, allocatedAmount: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
                <div className="text-[11px] text-slate-500 mt-1">
                  Available unallocated budget: {formatINR(metrics.unallocatedBudget)}
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Allocation Notes</label>
                <input
                  type="text"
                  value={allocForm.notes}
                  onChange={(e) => setAllocForm({ ...allocForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Revision Reason</label>
                <input
                  type="text"
                  value={allocForm.reason}
                  onChange={(e) => setAllocForm({ ...allocForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAllocModal({ open: false, mode: 'create', allocation: null })} className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60">
                  {submitting ? 'Saving...' : 'Save Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record / Edit Expense */}
      {expenseModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                {expenseModal.mode === 'create' ? 'Record Campaign Expense' : 'Edit Expense Details'}
              </h3>
              <button type="button" onClick={() => setExpenseModal({ open: false, mode: 'create', expense: null })} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{formError}</div>}

            <form onSubmit={handleExpenseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Description *</label>
                <input
                  type="text"
                  required
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  placeholder="e.g., Sound system & stage setup for Ward 5 meeting"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={expenseForm.categoryName}
                    onChange={(e) => setExpenseForm({ ...expenseForm, categoryName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Amount (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expense Date *</label>
                  <input
                    type="date"
                    required
                    value={expenseForm.expenseDate}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={expenseForm.paymentMode}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payee / Vendor *</label>
                  <input
                    type="text"
                    required
                    value={expenseForm.vendorName}
                    onChange={(e) => setExpenseForm({ ...expenseForm, vendorName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Reference / Invoice Number</label>
                  <input
                    type="text"
                    value={expenseForm.invoiceNumber}
                    onChange={(e) => setExpenseForm({ ...expenseForm, invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Supporting Document Reference</label>
                <input
                  type="text"
                  value={expenseForm.supportingDocRef}
                  onChange={(e) => setExpenseForm({ ...expenseForm, supportingDocRef: e.target.value })}
                  placeholder="Voucher ID, receipt ref, or storage path"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {expenseModal.mode === 'create' ? (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={expenseForm.submitForApproval}
                    onChange={(e) => setExpenseForm({ ...expenseForm, submitForApproval: e.target.checked })}
                  />
                  <span>Submit immediately for approval (unchecked saves as Draft)</span>
                </label>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Edit Reason</label>
                  <input
                    type="text"
                    value={expenseForm.reason}
                    onChange={(e) => setExpenseForm({ ...expenseForm, reason: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setExpenseModal({ open: false, mode: 'create', expense: null })} className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60">
                  {submitting ? 'Saving...' : expenseModal.mode === 'create' ? 'Save Expense' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reject Expense */}
      {rejectModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">Reject Expense</h3>
              <button type="button" onClick={() => setRejectModal({ open: false, expense: null, reason: '' })} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{formError}</div>}

            <form onSubmit={handleRejectSubmit} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900">{rejectModal.expense?.description}</div>
                <div className="text-slate-500">{formatINR(rejectModal.expense?.amount)} • {rejectModal.expense?.categoryName}</div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rejection Reason *</label>
                <textarea
                  rows={3}
                  required
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                  placeholder="Provide reason for rejecting this expense"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setRejectModal({ open: false, expense: null, reason: '' })} className="px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60">
                  {submitting ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Expense Approval & Change History */}
      {historyModal.open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-slate-900 text-base">Expense Approval & Audit History</h3>
                <p className="text-xs text-slate-500">{historyModal.expense?.description}</p>
              </div>
              <button type="button" onClick={() => setHistoryModal({ open: false, loading: false, expense: null, history: [], transaction: null, error: null })} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyModal.loading ? (
              <div className="p-6 text-center text-xs text-slate-500">Loading immutable approval history...</div>
            ) : historyModal.error ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">{historyModal.error}</div>
            ) : (
              <div className="space-y-3 text-xs">
                {historyModal.transaction && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                    <strong>Linked Financial Transaction:</strong> #{historyModal.transaction.id} •{' '}
                    {historyModal.transaction.transaction_type} • {formatINR(historyModal.transaction.amount)} • Status:{' '}
                    {historyModal.transaction.status}
                  </div>
                )}

                {historyModal.history.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">No approval history entries found.</div>
                ) : (
                  <div className="space-y-2">
                    {historyModal.history.map((h) => (
                      <div key={h.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span>
                            {h.action} ({h.previous_status ? `${h.previous_status} → ` : ''}{h.new_status || ''})
                          </span>
                          <span className="text-[11px] font-normal text-slate-500">{formatDateTime(h.created_at)}</span>
                        </div>
                        {h.remarks && <div className="text-slate-700">{h.remarks}</div>}
                        <div className="text-[11px] text-slate-500">
                          Actor: {h.actor_name || h.actor_id} ({h.actor_email || h.actor_role})
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
