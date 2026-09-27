import React from 'react';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Building,
  Users,
  Calendar,
  BarChart3,
  Wallet,
  ArrowRight,
  ShieldAlert,
  Flame,
  ChevronRight,
  ExternalLink,
  Zap
} from 'lucide-react';

export const CandidatePriorityActions = ({
  candidate,
  constituency,
  personalTasks = [],
  cmTasks = [],
  alerts = [],
  onNavigateTab,
  onResolveAction
}) => {
  // Aggregate real actions strictly from candidate scope
  const overdueTasks = [...personalTasks, ...cmTasks].filter((t) => t.status === 'Overdue');
  const reviewPendingTasks = cmTasks.filter((t) => t.status === 'Submitted for Review');

  const priorityItems = [];

  if (overdueTasks.length > 0) {
    priorityItems.push({
      id: 'pa-overdue',
      category: 'task',
      severity: 'critical',
      title: `${overdueTasks.length} Overdue Field Task${overdueTasks.length > 1 ? 's' : ''} Require Immediate Attention`,
      description: overdueTasks.map(t => t.title).slice(0, 2).join(', '),
      due: 'Overdue',
      actionLabel: 'Review Overdue Tasks',
      actionTab: 'tasks',
      icon: Clock,
      color: 'rose'
    });
  }

  if (reviewPendingTasks.length > 0) {
    priorityItems.push({
      id: 'pa-reviews',
      category: 'approval',
      severity: 'high',
      title: `${reviewPendingTasks.length} Manager Submission${reviewPendingTasks.length > 1 ? 's' : ''} Pending Your Sign-Off`,
      description: 'Submitted task evidence and completion reports awaiting candidate verification.',
      due: 'Requires Candidate Review',
      actionLabel: 'Inspect & Approve',
      actionTab: 'tasks',
      icon: CheckCircle2,
      color: 'blue'
    });
  }

  const uncoveredBooths = Number(constituency?.electoralStructure?.uncoveredBooths) || 0;
  if (uncoveredBooths > 0) {
    priorityItems.push({
      id: 'pa-booths',
      category: 'booth',
      severity: 'critical',
      title: `${uncoveredBooths} Polling Booths Uncovered in ${constituency?.name || 'Constituency'}`,
      description: 'Polling stations require verified booth agents and slip distribution coverage.',
      due: 'Priority Action',
      actionLabel: 'Assign Booth Volunteers',
      actionTab: 'volunteers',
      icon: Building,
      color: 'amber'
    });
  }

  // Include dynamic candidate alerts if present
  (alerts || []).filter(a => a.unread).slice(0, 3).forEach((alt, idx) => {
    priorityItems.push({
      id: alt.id || `pa-alt-${idx}`,
      category: alt.category || 'alert',
      severity: alt.severity || 'info',
      title: alt.title,
      description: alt.message || alt.description,
      due: alt.time || 'New Alert',
      actionLabel: alt.actionLabel || 'View Details',
      actionTab: alt.actionRoute || 'overview',
      icon: Zap,
      color: alt.severity === 'critical' ? 'rose' : alt.severity === 'warning' ? 'amber' : 'blue'
    });
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <span className="p-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200/60">
            <Flame className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Action Required & Critical Priorities
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              High-impact interventions & pending candidate approvals
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-auto">
          {priorityItems.length} Action Items
        </span>
      </div>

      {/* Priority List */}
      {priorityItems.length > 0 ? (
        <div className="space-y-3">
          {priorityItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="p-3.5 sm:p-4 rounded-xl border border-slate-200/80 hover:border-blue-400 bg-slate-50/50 hover:bg-white transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded-lg bg-${item.color}-50 text-${item.color}-600 shrink-0 mt-0.5`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                    <span className="text-[10px] font-bold text-slate-400 mt-1 block">{item.due}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab && onNavigateTab(item.actionTab)}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shrink-0 self-start sm:self-center"
                >
                  {item.actionLabel}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">All Operations On Track</p>
          <p className="text-xs text-slate-500 mt-0.5">No critical bottlenecks or overdue actions currently pending.</p>
        </div>
      )}
    </div>
  );
};
