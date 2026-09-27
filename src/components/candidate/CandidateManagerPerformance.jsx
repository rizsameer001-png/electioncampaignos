import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckSquare,
  Clock,
  AlertTriangle,
  Users,
  Search,
  Plus,
  Send,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  MoreVertical,
  Activity,
  CheckCircle2
} from 'lucide-react';

export const CandidateManagerPerformance = ({
  candidate,
  managers = [],
  cmTasks = [],
  onNavigateTab,
  onOpenAssignModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Compute performance metrics for each manager
  const enrichedManagers = (managers || []).map((m, index) => {
    const managerTasks = (cmTasks || []).filter(
      (t) => t.assignedManagerId === m.managerId || t.assignedManagerName === m.name
    );
    const completedTasks = managerTasks.filter((t) => t.status === 'Completed' || t.status === 'Approved').length;
    const pendingTasks = managerTasks.filter(
      (t) => t.status === 'Pending' || t.status === 'In Progress' || t.status === 'Submitted for Review' || t.status === 'Assigned'
    ).length;
    const overdueTasks = managerTasks.filter((t) => t.status === 'Overdue').length;
    const totalTasks = managerTasks.length;
    const rawCompletionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const completionPercent = isNaN(rawCompletionPercent) ? 0 : Math.min(100, Math.max(0, rawCompletionPercent));

    let performanceStatus = 'On Track';
    if (totalTasks === 0) {
      performanceStatus = 'Unassigned';
    } else if (overdueTasks > 1) {
      performanceStatus = 'Needs Attention';
    } else if (completionPercent >= 90) {
      performanceStatus = 'High Performer';
    }

    return {
      ...m,
      id: m.id || `mgr-${index}`,
      tasksAssigned: totalTasks,
      tasksCompleted: completedTasks,
      tasksPending: pendingTasks,
      tasksOverdue: overdueTasks,
      completionRate: completionPercent,
      performanceStatus,
      lastActivity: m.lastActivity || 'No recent activity',
      volunteerCount: Number(m.assignedVolunteersCount || m.teamCount || m.volunteersCount) || 0,
      operationalScope: m.operationalScope || m.zone || 'Constituency Scope'
    };
  });

  const filteredManagers = enrichedManagers.filter((m) => {
    const matchesSearch =
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.operationalScope?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.designation?.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterStatus === 'all') return matchesSearch;
    if (filterStatus === 'needs_attention') return matchesSearch && m.performanceStatus === 'Needs Attention';
    if (filterStatus === 'high') return matchesSearch && m.performanceStatus === 'High Performer';
    return matchesSearch;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-5">
      {/* Header with Search and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/60">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Campaign Manager Performance
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Operational efficiency, task completion & volunteer team management
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {onOpenAssignModal && (
            <button
              type="button"
              onClick={onOpenAssignModal}
              className="inline-flex items-center px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Delegate Task
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('managers')}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center"
          >
            All Managers <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search manager, zone or scope..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>

        <div className="flex items-center space-x-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              filterStatus === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({enrichedManagers.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('high')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              filterStatus === 'high'
                ? 'bg-emerald-700 text-white'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            High Performers
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('needs_attention')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              filterStatus === 'needs_attention'
                ? 'bg-rose-700 text-white'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            Needs Attention
          </button>
        </div>
      </div>

      {/* Managers Grid / Table */}
      {filteredManagers.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-600">No Campaign Managers assigned to this candidacy</p>
          <p className="text-[11px] text-slate-400 mt-1">
            Delegate tasks or assign managers to track live operational velocity.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredManagers.map((manager) => {
            return (
              <div
                key={manager.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-amber-400 hover:shadow-xs transition-all space-y-3 relative"
              >
                {/* Top Row: Avatar + Name + Status */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center font-bold text-amber-900 shrink-0">
                      {manager.avatar ? (
                        <img
                          src={manager.avatar}
                          alt={manager.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        manager.name?.charAt(0) || 'M'
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 tracking-tight">
                        {manager.name}
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-500 truncate max-w-[140px]">
                        {manager.designation || 'Campaign Lead'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                      manager.performanceStatus === 'Needs Attention'
                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                        : manager.performanceStatus === 'High Performer'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                    }`}
                  >
                    {manager.performanceStatus}
                  </span>
                </div>

                {/* Scope & Area */}
                <div className="p-2 rounded-lg bg-slate-50 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">
                    Assigned Scope
                  </span>
                  <span className="font-bold text-slate-800 truncate block">
                    {manager.operationalScope}
                  </span>
                </div>

                {/* Task Metrics Row */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs py-1 border-y border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Done</span>
                    <span className="font-black text-emerald-700">
                      {manager.tasksCompleted}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Pending</span>
                    <span className="font-black text-amber-700">
                      {manager.tasksPending}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Overdue</span>
                    <span className={`font-black ${manager.tasksOverdue > 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                      {manager.tasksOverdue}
                    </span>
                  </div>
                </div>

                {/* Progress Bar & Rate */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">Completion Velocity</span>
                    <span className="font-black text-slate-900">{manager.completionRate}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        manager.completionRate >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${manager.completionRate}%` }}
                    />
                  </div>
                </div>

                {/* Footer: Volunteer Team + Last Active */}
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center">
                    <Users className="w-3 h-3 mr-1 text-slate-400" />
                    {manager.volunteerCount} Volunteers
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Active: {manager.lastActivity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
