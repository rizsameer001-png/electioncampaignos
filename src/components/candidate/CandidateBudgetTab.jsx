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
  Layers
} from 'lucide-react';

export const CandidateBudgetTab = ({
  candidate,
  budgetData
}) => {
  const allocated = budgetData?.totalAllocated || 5000000;
  const spent = budgetData?.totalSpent || 3150000;
  const remaining = budgetData?.totalRemaining || 1850000;
  const utilization = budgetData?.utilizationPercent || 63.0;
  const categories = budgetData?.categoryBreakdown || [];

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
              Read-only statutory compliance dashboard for {candidate?.name}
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
          <div className="text-2xl font-black text-slate-900">₹{(allocated / 100000).toFixed(2)}L</div>
          <span className="text-[11px] text-slate-500 font-medium">Total Campaign Fund</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Utilized (Spent)</span>
          <div className="text-2xl font-black text-emerald-600">₹{(spent / 100000).toFixed(2)}L</div>
          <span className="text-[11px] text-emerald-600 font-bold">{utilization}% Utilization</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Remaining Buffer</span>
          <div className="text-2xl font-black text-blue-600">₹{(remaining / 100000).toFixed(2)}L</div>
          <span className="text-[11px] text-slate-500 font-medium">Available for Last 7 Days</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">ECI Statutory Limit</span>
          <div className="text-2xl font-black text-purple-600">₹40.00L</div>
          <span className="text-[11px] text-purple-600 font-bold">Assembly Cap</span>
        </div>
      </div>

      {/* Category-Wise Expenditure Breakdown Table & Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div>
          <h3 className="text-base font-black text-slate-900">Expenditure Breakdown by Operational Category</h3>
          <p className="text-xs text-slate-500">Live reconciliation across events, advertising, transport, and volunteer logistics</p>
        </div>

        <div className="space-y-4">
          {categories.map((cat) => (
            <div
              key={cat.category}
              className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <span className="font-black text-slate-900 text-sm">{cat.category}</span>
                <div className="flex items-center space-x-3 text-xs">
                  <span className="text-slate-500">
                    Spent: <strong className="text-slate-900">₹{(cat.spent / 100000).toFixed(2)}L</strong>
                  </span>
                  <span className="text-slate-400">/</span>
                  <span className="text-slate-500">
                    Allocated: <strong>₹{(cat.allocated / 100000).toFixed(2)}L</strong>
                  </span>
                  <span className="font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {cat.percentage}%
                  </span>
                </div>
              </div>

              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${cat.percentage}%`,
                    backgroundColor: cat.color || '#3b82f6'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
