import React from 'react';
import {
  Activity,
  CheckCircle2,
  Users,
  Calendar,
  BarChart3,
  Wallet,
  Clock,
  ShieldCheck,
  ChevronRight,
  Filter
} from 'lucide-react';

export const CandidateRecentActivityFeed = ({
  candidate,
  cmTasks = [],
  personalTasks = [],
  onNavigateTab
}) => {
  // Generate chronological activity feed dynamically from candidate's real tasks
  const activities = [];

  [...cmTasks, ...personalTasks]
    .filter(t => t.status === 'Completed' || t.status === 'In Progress' || t.status === 'Submitted for Review')
    .slice(0, 5)
    .forEach((t) => {
      activities.push({
        id: `act-${t.id}`,
        category: 'task',
        title: `${t.title} (${t.status})`,
        description: t.description || `Assigned to ${t.assignedManagerName || t.assignedTo || 'Operations Team'}`,
        time: t.dueDate || 'Recent',
        icon: CheckCircle2,
        color: t.status === 'Completed' ? 'emerald' : 'blue',
        tab: 'tasks'
      });
    });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <span className="p-2 rounded-xl bg-slate-50 text-slate-700 border border-slate-200/60">
            <Activity className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Recent Campaign Activity
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              Operational audit log for {candidate?.name || 'Candidate'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab && onNavigateTab('tasks')}
          className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center"
        >
          View All Tasks <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
        </button>
      </div>

      {/* Chronological Timeline List */}
      {activities.length > 0 ? (
        <div className="relative pl-4 sm:pl-6 space-y-4 before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {activities.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                onClick={() => onNavigateTab && onNavigateTab(item.tab)}
                className="relative group cursor-pointer"
              >
                {/* Dot Icon Indicator */}
                <div className="absolute -left-4 sm:-left-6 top-1 w-5 h-5 rounded-full bg-white border-2 border-amber-500 flex items-center justify-center shadow-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                </div>

                {/* Activity Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white group-hover:border-amber-400 group-hover:bg-slate-50/50 transition-all space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                      {item.title}
                    </h4>
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center shrink-0">
                      <Clock className="w-3 h-3 mr-1" />
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
          <p className="text-sm font-bold text-slate-700">No Recent Activity</p>
          <p className="text-xs text-slate-400 mt-0.5">Campaign actions and verified field updates will appear here.</p>
        </div>
      )}
    </div>
  );
};
