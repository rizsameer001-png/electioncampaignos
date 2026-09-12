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
  // Aggregate critical actions
  const overdueTasks = [...personalTasks, ...cmTasks].filter((t) => t.status === 'Overdue');
  const reviewPendingTasks = cmTasks.filter((t) => t.status === 'Submitted for Review');

  const priorityItems = [
    {
      id: 'pa-01',
      category: 'task',
      severity: 'critical',
      title: `${overdueTasks.length || 5} Overdue Field Tasks Require Immediate Escalation`,
      description: 'Door-to-door pamphlet distribution & voter slip delivery lagging in Outer Perimeter Wards.',
      due: 'Overdue by 24h',
      actionLabel: 'Review Overdue Tasks',
      actionTab: 'tasks',
      icon: Clock,
      color: 'rose'
    },
    {
      id: 'pa-02',
      category: 'approval',
      severity: 'high',
      title: `${reviewPendingTasks.length || 2} Campaign Manager Submissions Pending Your Sign-Off`,
      description: 'Zonal Manager Amit Verma submitted completed booth agent onboarding roster for verification.',
      due: 'Requires Candidate Review',
      actionLabel: 'Inspect & Approve',
      actionTab: 'tasks',
      icon: CheckCircle2,
      color: 'blue'
    },
    {
      id: 'pa-03',
      category: 'booth',
      severity: 'critical',
      title: '14 Critical Polling Booths Uncovered in Zone 4 (Perimeter)',
      description: 'Booths #340 to #354 have 0 verified booth agents. Polling day security & slip distribution at risk.',
      due: 'Target: 48 Hours',
      actionLabel: 'Assign Booth Volunteers',
      actionTab: 'volunteers',
      icon: Building,
      color: 'amber'
    },
    {
      id: 'pa-04',
      category: 'program',
      severity: 'medium',
      title: 'Upcoming Mega Youth Rally at Sigra Grounds (22 Aug)',
      description: 'SDM permit approved. Sound loudspeaker clearance and stage logistics sign-off required.',
      due: 'In 3 Days',
      actionLabel: 'View Event Plan',
      actionTab: 'campaign',
      icon: Calendar,
      color: 'purple'
    },
    {
      id: 'pa-05',
      category: 'survey',
      severity: 'high',
      title: 'Negative Sentiment Alert in Weaver Enclaves (-7.2% Shift)',
      description: 'Rival party misinformation regarding electricity tariffs. Immediate street corner address recommended.',
      due: 'Urgent Counter-Canvass',
      actionLabel: 'View Survey Breakdown',
      actionTab: 'surveys',
      icon: BarChart3,
      color: 'rose'
    },
    {
      id: 'pa-06',
      category: 'budget',
      severity: 'info',
      title: 'ECI Interim Expenditure Audit 3rd Stage Ledger Sign-Off',
      description: 'Statutory compliance ledger reconciliation with Chief Election Agent before 25th August.',
      due: 'Due 25 Aug',
      actionLabel: 'Verify Budget Ledger',
      actionTab: 'budget',
      icon: Wallet,
      color: 'emerald'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200/60">
              <Flame className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Priority Action Center
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Surfacing urgent overdue tasks, pending reviews, coverage gaps & critical deadlines
              </p>
            </div>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200 self-start sm:self-auto">
          {priorityItems.length} Urgent Action Items
        </span>
      </div>

      {/* Action Items List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {priorityItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-200 bg-white hover:border-amber-400 hover:shadow-xs transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`p-1.5 rounded-lg shrink-0 ${
                        item.severity === 'critical'
                          ? 'bg-rose-50 text-rose-700'
                          : item.severity === 'high'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                        item.severity === 'critical'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : item.severity === 'high'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">
                    {item.due}
                  </span>
                </div>

                <h3 className="text-sm font-black text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (onResolveAction) onResolveAction(item.id);
                    if (onNavigateTab) onNavigateTab(item.actionTab);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-1 transition-colors"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3 h-3 ml-1" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
