import React, { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Users,
  Search,
  Filter,
  ArrowUpRight,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';

export const CampaignAdminSurveysView = ({ campaign }) => {
  const { metrics } = campaign;

  const mockSurveys = [
    { id: 'srv-1', booth: 'Booth 45 (Zakir Nagar)', forms: 180, positive: 110, neutral: 45, negative: 15, undecided: 10, lead: 'Ali Raza', date: '25 Aug 2026', status: 'Completed' },
    { id: 'srv-2', booth: 'Booth 60 (Batla House)', forms: 210, positive: 140, neutral: 40, negative: 20, undecided: 10, lead: 'Tariq Ansari', date: '24 Aug 2026', status: 'Completed' },
    { id: 'srv-3', booth: 'Booth 88 (Jasola)', forms: 150, positive: 85, neutral: 35, negative: 20, undecided: 10, lead: 'Saba Khan', date: '23 Aug 2026', status: 'Completed' },
    { id: 'srv-4', booth: 'Booth 130 (Madanpur Khadar)', forms: 95, positive: 45, neutral: 25, negative: 15, undecided: 10, lead: 'Zubair Ansari', date: '22 Aug 2026', status: 'In Progress' }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with Survey KPIs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
            <span>Ground Research & Voter Sentiment</span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span className="text-slate-500 font-normal">Household Intelligence</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Voter Surveys & Feedback</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time voter feedback collected door-to-door across all {campaign.constituency?.totalBooths || 180} booths.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <div className="text-slate-500 font-bold">Total Target</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{metrics?.surveysTarget?.toLocaleString()}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Households across {campaign.constituency?.name || 'Constituency'}</div>
          </div>
          <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 text-center">
            <div className="text-emerald-800 font-bold">Completed Surveys</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{metrics?.surveysCompleted?.toLocaleString()}</div>
            <div className="text-[10px] text-emerald-600 mt-0.5">71% target achieved</div>
          </div>
          <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-center">
            <div className="text-amber-800 font-bold">Pending Surveys</div>
            <div className="text-2xl font-black text-amber-700 mt-1">{metrics?.surveysPending?.toLocaleString()}</div>
            <div className="text-[10px] text-amber-600 mt-0.5">Assigned to field enumerators</div>
          </div>
        </div>
      </div>

      {/* Survey Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-xs">Booth-wise Survey Submissions</h3>
          <span className="text-xs text-slate-500 font-medium">4,250 verified voter forms</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Polling Booth</th>
                <th className="py-3 px-4">Forms Submitted</th>
                <th className="py-3 px-4 text-emerald-700">Positive</th>
                <th className="py-3 px-4 text-slate-700">Neutral</th>
                <th className="py-3 px-4 text-rose-700">Negative</th>
                <th className="py-3 px-4">Survey Lead</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {mockSurveys.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{s.booth}</td>
                  <td className="py-3.5 px-4 font-black text-slate-900">{s.forms} forms</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700">{s.positive} ({Math.round((s.positive/s.forms)*100)}%)</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.neutral}</td>
                  <td className="py-3.5 px-4 text-rose-700 font-bold">{s.negative}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.lead}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                      {s.status}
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
