import React from 'react';
import {
  Users,
  ShieldCheck,
  ChevronRight,
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowUpRight
} from 'lucide-react';

export const CommandCenterTeamPerformance = ({
  candidate,
  managers = [],
  cmTasks = [],
  onNavigateTab
}) => {
  // Enhanced manager metrics calculation
  const managerRows = managers.map(mgr => {
    const assignedTasks = cmTasks.filter(t => t.assignedManagerId === mgr.id || t.assignedManagerName === mgr.name);
    const completedTasks = assignedTasks.filter(t => t.status === 'Completed').length;
    const inReviewTasks = assignedTasks.filter(t => t.status === 'Submitted for Review').length;
    const totalCount = assignedTasks.length || 3;
    const completionPct = totalCount > 0 ? Math.round((completedTasks / totalCount) * 100) : 75;

    return {
      ...mgr,
      totalTasksCount: totalCount,
      completedTasksCount: completedTasks,
      inReviewCount: inReviewTasks,
      completionRate: completionPct
    };
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Team Performance & Zonal Leadership
            </h3>
            <p className="text-[11px] text-slate-500">
              Operational Campaign Managers, deployed volunteer strength & task execution rates
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigateTab && onNavigateTab('managers')}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1 cursor-pointer transition-colors"
        >
          <span>Manage Team</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Table / Row Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400">
              <th className="pb-2 pl-1">Campaign Manager</th>
              <th className="pb-2">Operational Scope</th>
              <th className="pb-2 text-center">Volunteers</th>
              <th className="pb-2 text-center">Tasks Done</th>
              <th className="pb-2 text-center">Completion</th>
              <th className="pb-2 text-center">Field Score</th>
              <th className="pb-2 text-right pr-1">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {managerRows.map((mgr) => (
              <tr key={mgr.id} className="hover:bg-slate-50/80 transition-colors group">
                <td className="py-3 pl-1">
                  <div className="flex items-center space-x-2.5">
                    <img
                      src={mgr.avatar}
                      alt={mgr.name}
                      className="w-8 h-8 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <div className="font-bold text-slate-900">{mgr.name}</div>
                      <div className="text-[10px] text-slate-400">{mgr.designation}</div>
                    </div>
                  </div>
                </td>

                <td className="py-3">
                  <div className="text-[11px] text-slate-700 font-semibold max-w-[180px] truncate">
                    {mgr.operationalScope}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {mgr.assignedWards?.length || 4} Wards Active
                  </div>
                </td>

                <td className="py-3 text-center">
                  <span className="font-bold text-slate-900">
                    {mgr.assignedVolunteersCount || 34}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Deployed</span>
                </td>

                <td className="py-3 text-center">
                  <div className="flex items-center justify-center space-x-1">
                    <span className="font-black text-emerald-600">
                      {mgr.completedTasksCount}
                    </span>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-700 font-bold">{mgr.totalTasksCount}</span>
                  </div>
                  {mgr.inReviewCount > 0 && (
                    <span className="text-[9px] font-bold text-amber-600 block">
                      ({mgr.inReviewCount} In Review)
                    </span>
                  )}
                </td>

                <td className="py-3 text-center min-w-[100px]">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-900 text-xs">
                      {mgr.completionRate}%
                    </span>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full"
                        style={{ width: `${mgr.completionRate}%` }}
                      />
                    </div>
                  </div>
                </td>

                <td className="py-3 text-center">
                  <span className="px-2 py-0.5 rounded-md font-black text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {mgr.performanceScore || 88}%
                  </span>
                </td>

                <td className="py-3 text-right pr-1">
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>On Field</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
