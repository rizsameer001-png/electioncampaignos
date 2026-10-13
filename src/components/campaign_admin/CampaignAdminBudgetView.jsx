import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  AlertCircle,
  FileText,
  PieChart as PieChartIcon,
  CheckCircle2,
  Calendar,
  Inbox
} from 'lucide-react';
import { campaignFinanceService } from '../../services/campaignFinanceService.js';

export const CampaignAdminBudgetView = ({ campaign }) => {
  const [financeData, setFinanceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchCampaignFinance() {
      try {
        setLoading(true);
        const res = await campaignFinanceService.getSummary({
          campaignId: campaign?.id,
          candidateId: campaign?.candidate_id
        });
        if (isMounted && res && res.success) {
          setFinanceData(res);
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchCampaignFinance();
    return () => { isMounted = false; };
  }, [campaign?.id, campaign?.candidate_id]);

  const budgetSpent = financeData?.expenditure?.totalSpent ?? campaign?.metrics?.budgetSpent ?? 0;
  const budgetTotal = financeData?.reconciliation?.totalBudgetAllocated ?? campaign?.metrics?.budgetTotal ?? null;
  const remainingBuffer = financeData?.reconciliation?.remainingBudgetBuffer ?? (budgetTotal !== null ? Math.max(0, budgetTotal - budgetSpent) : null);
  const percent = budgetTotal && budgetTotal > 0 ? parseFloat(((budgetSpent / budgetTotal) * 100).toFixed(1)) : 0;
  const categories = financeData?.expenditure?.categories || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Financial & ECI Statutory Compliance</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
              <span className="text-slate-500 font-normal">Authoritative Ledger Data</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Budget & Expenses</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {budgetTotal !== null
                ? `Allocated budget ₹${Number(budgetTotal).toLocaleString('en-IN')} • Current expenditure ₹${Number(budgetSpent).toLocaleString('en-IN')} (${percent}% utilized).`
                : `Current expenditure ₹${Number(budgetSpent).toLocaleString('en-IN')} • Budget allocation not yet configured.`}
            </p>
          </div>
          {budgetTotal !== null && (
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1.5 border rounded-xl text-xs font-black ${
                percent >= 90 ? 'bg-rose-50 border-rose-200 text-rose-900' :
                percent >= 75 ? 'bg-amber-50 border-amber-200 text-amber-900' :
                'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}>
                {percent}% Cap Reached
              </span>
            </div>
          )}
        </div>

        {/* Global Budget Progress */}
        {budgetTotal !== null ? (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-700">Total Statutory Utilization</span>
              <span className="text-slate-900 font-black">
                ₹{Number(budgetSpent).toLocaleString('en-IN')} of ₹{Number(budgetTotal).toLocaleString('en-IN')} ({percent}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  percent > 85 ? 'bg-rose-500' : percent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, percent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>{remainingBuffer !== null ? `₹${Number(remainingBuffer).toLocaleString('en-IN')} remaining buffer` : 'Unbudgeted'}</span>
              <span>ECI Form 26 Register active</span>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic">
            No budget ceiling allocated for this campaign in the database. Spending tracked against real expense receipts.
          </div>
        )}
      </div>

      {/* Category Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-xs">Expense Categories Breakdown</h3>
          <span className="text-xs text-slate-500">All amounts in INR (₹)</span>
        </div>

        {categories.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 space-y-2">
            <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-xs font-bold text-slate-700">No category expenditures recorded</div>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
              No expenses have been filed under registered statutory categories for this campaign yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Expense Head</th>
                  <th className="py-3 px-4">Spent</th>
                  <th className="py-3 px-4">Allocated</th>
                  <th className="py-3 px-4">Utilization</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {categories.map((cat) => {
                  const catSpent = cat.spent || 0;
                  const catAllocated = cat.allocated || 0;
                  const catPct = cat.utilizationPct ?? (catAllocated > 0 ? parseFloat(((catSpent / catAllocated) * 100).toFixed(1)) : 0);
                  return (
                    <tr key={cat.name || cat.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{cat.name}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">₹{catSpent.toLocaleString('en-IN')}</td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {catAllocated > 0 ? `₹${catAllocated.toLocaleString('en-IN')}` : 'Not set'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                            <div
                              className="bg-blue-600 h-full rounded-full"
                              style={{ width: `${Math.min(100, catPct)}%` }}
                            />
                          </div>
                          <span className="font-bold text-[11px]">{catPct}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            catPct > 85 ? 'bg-rose-100 text-rose-800' :
                            catPct > 70 ? 'bg-amber-100 text-amber-800' :
                            'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {catPct >= 100 ? 'CAP REACHED' : catPct > 75 ? 'WARNING' : 'NORMAL'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
