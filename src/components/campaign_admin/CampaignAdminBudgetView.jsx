import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  AlertCircle,
  FileText,
  PieChart as PieChartIcon,
  CheckCircle2,
  Calendar
} from 'lucide-react';

export const CampaignAdminBudgetView = ({ campaign }) => {
  const { metrics } = campaign;

  const budgetSpent = metrics?.budgetSpent || 3600000;
  const budgetTotal = metrics?.budgetTotal || 5000000;
  const percent = metrics?.budgetUtilizedPercent || 72;

  const categories = [
    { name: 'Public Rallies & Sound/Stage', spent: 1450000, allocated: 1800000, percent: 80 },
    { name: 'Print & Digital Campaign (Pamphlets, Video)', spent: 890000, allocated: 1200000, percent: 74 },
    { name: 'Field Volunteer Logistics & Food/Travel', spent: 780000, allocated: 1100000, percent: 70 },
    { name: 'Survey & Field Data Collection', spent: 320000, allocated: 500000, percent: 64 },
    { name: 'Legal, HQ & ECI Compliance Filings', spent: 160000, allocated: 400000, percent: 40 }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Financial & ECI Statutory Compliance</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
              <span className="text-slate-500 font-normal">Expenditure Control</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Budget & Expenses</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Statutory ceiling ₹{Number(budgetTotal || 0).toLocaleString('en-IN')} • Current expenditure ₹{Number(budgetSpent || 0).toLocaleString('en-IN')} ({percent}% utilized).
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-black">
              ⚠ {percent}% Cap Reached
            </span>
          </div>
        </div>

        {/* Global Budget Progress */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-700">Total Statutory Utilization</span>
            <span className="text-slate-900 font-black">₹{Number(budgetSpent || 0).toLocaleString('en-IN')} of ₹{Number(budgetTotal || 0).toLocaleString('en-IN')} ({percent}%)</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percent > 85 ? 'bg-rose-500' : percent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>₹14,00,000 remaining buffer</span>
            <span>ECI Form 26 Register active</span>
          </div>
        </div>
      </div>

      {/* Category Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-xs">Expense Categories Breakdown</h3>
          <span className="text-xs text-slate-500">All amounts in INR (₹)</span>
        </div>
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
              {categories.map((cat) => (
                <tr key={cat.name} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{cat.name}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">₹{cat.spent.toLocaleString()}</td>
                  <td className="py-3.5 px-4 text-slate-600">₹{cat.allocated.toLocaleString()}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                        <div
                          className="bg-blue-600 h-full rounded-full"
                          style={{ width: `${cat.percent}%` }}
                        />
                      </div>
                      <span className="font-bold text-[11px]">{cat.percent}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        cat.percent > 75 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {cat.percent > 75 ? 'Near Cap' : 'Within Budget'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
