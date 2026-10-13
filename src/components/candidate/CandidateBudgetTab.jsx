import React from 'react';
import {
  DollarSign,
  PieChart,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  FileText,
  Calendar,
  Lock,
  Layers,
  Inbox
} from 'lucide-react';

export const CandidateBudgetTab = ({
  candidate,
  budgetData
}) => {
  // Authoritative extraction: strictly respect nulls and legitimate zeroes. Zero fabricated crore fallbacks.
  const isConfigured = budgetData?.isConfigured ?? (budgetData?.allocated !== null && budgetData?.allocated !== undefined);
  const allocated = budgetData?.allocated ?? budgetData?.totalAllocated ?? null;
  const spent = budgetData?.spent ?? budgetData?.totalSpent ?? 0;
  const remaining = budgetData?.remaining ?? budgetData?.totalRemaining ?? (allocated !== null ? Math.max(0, allocated - spent) : null);
  const utilization = budgetData?.utilizationPercentage ?? budgetData?.utilizationPercent ?? (allocated && allocated > 0 ? parseFloat(((spent / allocated) * 100).toFixed(1)) : 0);
  const categories = budgetData?.categories || budgetData?.categoryBreakdown || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-budget-root">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <span>Campaign Expenditure & Budget Utilization</span>
            </h2>
            <p className="text-xs text-slate-500">
              Authoritative PostgreSQL financial ledger records for {candidate?.name || 'Assigned Candidate'}
            </p>
          </div>
          <div className="flex items-center space-x-2 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 text-xs text-emerald-900 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>ECI Statutory Compliant</span>
          </div>
        </div>

        {/* Read-only Governance Notice */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center space-x-2 text-xs text-slate-600">
          <Lock className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            <strong>Read-Only Governance:</strong> Campaign expenditure line items are reconciled by Chief Election Agent & Finance Incharge in compliance with official ECI ledger filing mandates.
          </span>
        </div>
      </div>

      {/* High-Level Budget KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Allocated Budget</span>
          <div className="text-2xl font-black text-slate-900">
            {allocated !== null ? `₹${(allocated / 100000).toFixed(2)}L` : 'Not Set'}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            {allocated !== null ? 'Total Campaign Fund' : 'Awaiting budget allocation'}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Utilized (Spent)</span>
          <div className="text-2xl font-black text-emerald-600">
            ₹{(spent / 100000).toFixed(2)}L
          </div>
          <span className="text-[11px] text-emerald-600 font-bold">{utilization}% Utilization</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Remaining Buffer</span>
          <div className="text-2xl font-black text-blue-600">
            {remaining !== null ? `₹${(remaining / 100000).toFixed(2)}L` : 'N/A'}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            {remaining !== null ? 'Available for Last Phase' : 'Unbudgeted'}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">ECI Statutory Limit</span>
          <div className="text-2xl font-black text-purple-600">₹40.00L</div>
          <span className="text-[11px] text-purple-600 font-bold">Assembly Statutory Cap</span>
        </div>
      </div>

      {/* Category-Wise Expenditure Breakdown Table & Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div>
          <h3 className="text-base font-black text-slate-900">Expenditure Breakdown by Operational Category</h3>
          <p className="text-xs text-slate-500">Live reconciliation across recorded expenses in PostgreSQL</p>
        </div>

        {categories.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
            <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="font-bold text-slate-700 text-sm">No recorded expenditures found</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No campaign expenses have been recorded for this candidate yet. Recorded ledger entries will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {categories.map((cat) => {
              const catName = cat.name || cat.category;
              const catSpent = cat.spent || 0;
              const catAllocated = cat.allocated || 0;
              const catPct = cat.utilizationPct ?? cat.percentage ?? (catAllocated > 0 ? parseFloat(((catSpent / catAllocated) * 100).toFixed(1)) : 0);
              return (
                <div
                  key={catName || cat.id}
                  className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <span className="font-black text-slate-900 text-sm">{catName}</span>
                    <div className="flex items-center space-x-3 text-xs">
                      <span className="text-slate-500">
                        Spent: <strong className="text-slate-900">₹{(catSpent / 100000).toFixed(2)}L</strong>
                      </span>
                      {catAllocated > 0 && (
                        <>
                          <span className="text-slate-400">/</span>
                          <span className="text-slate-500">
                            Allocated: <strong>₹{(catAllocated / 100000).toFixed(2)}L</strong>
                          </span>
                          <span className="font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                            {catPct}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {catAllocated > 0 && (
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all bg-blue-600"
                        style={{ width: `${Math.min(100, catPct)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
