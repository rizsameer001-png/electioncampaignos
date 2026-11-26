import React from 'react';
import {
  TrendingUp,
  Users,
  Layers,
  CheckSquare,
  AlertTriangle,
  Clock,
  Calendar,
  ClipboardCheck,
  ChevronRight,
  ArrowUpRight,
  Flame,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BarChart3,
  DollarSign,
  MapPin,
  Sparkles,
  Phone,
  ShieldCheck,
  Plus
} from 'lucide-react';

export const CampaignAdminDashboardView = ({
  campaign,
  onNavigateTab,
  onOpenCreateTask,
  onOpenCreateProgram,
  onOpenAddObjective
}) => {
  const {
    campaignName,
    candidate,
    constituency,
    manager,
    metrics = {},
    todaysActivities = [],
    boothBreakdown = { active: 0, weak: 0, inactive: 0 },
    taskBreakdown = { highPriority: 0, inProgress: 0, completed: 0, blocked: 0, overdue: 0 },
    issuesAndAlerts = [],
    recentActivities = []
  } = campaign || {};

  const totalBoothsCount = Number(metrics?.totalBooths ?? constituency?.totalBooths ?? 0);
  const boothsCoveredCount = Number(metrics?.boothsCovered ?? constituency?.coveredBooths ?? 0);
  const boothCoveragePct = totalBoothsCount > 0 ? Math.round((boothsCoveredCount / totalBoothsCount) * 100) : 0;
  const criticalAlertCount = issuesAndAlerts.filter(a => ['critical', 'high'].includes(String(a.severity || '').toLowerCase())).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Context Banner: Campaign, Candidate, Constituency */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-blue-400 font-bold flex items-center space-x-1.5">
            <span>Operational Context</span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
            <span className="text-slate-300 font-normal">Day-to-day Command</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:text-base font-semibold">
            <span className="text-white">
              Campaign: <strong className="text-blue-300 font-bold">{campaignName}</strong>
            </span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="text-slate-200">
              Candidate: <strong className="text-white font-bold">{candidate?.name}</strong> ({candidate?.partyShort})
            </span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="text-slate-300 flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>Constituency: <strong className="text-white font-bold">{constituency?.name}</strong></span>
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => onNavigateTab('setup')}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center space-x-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Campaign Setup ({campaign.setupProgress}%)</span>
          </button>
        </div>
      </div>

      {/* Top 4 Primary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* 1. Campaign Progress */}
        <div
          onClick={() => onNavigateTab('plan')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Campaign Progress</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg group-hover:scale-105 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">{metrics?.campaignProgress ?? 0}%</span>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">Tasks</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Overall campaign milestone completion</p>
        </div>

        {/* 2. Volunteers */}
        <div
          onClick={() => onNavigateTab('team')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Volunteers</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:scale-105 transition-transform">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">{metrics?.volunteersCount}</span>
            <span className="text-xs font-medium text-slate-500">Active</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Total registered ground workers</p>
        </div>

        {/* 3. Booths */}
        <div
          onClick={() => onNavigateTab('booths')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Booth Coverage</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">
              {boothsCoveredCount}/{totalBoothsCount}
            </span>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
              {boothCoveragePct}%
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">{Math.max(0, totalBoothsCount - boothsCoveredCount)} booths need assignment</p>
        </div>

        {/* 4. Tasks */}
        <div
          onClick={() => onNavigateTab('tasks')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tasks</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg group-hover:scale-105 transition-transform">
              <CheckSquare className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl sm:text-3xl font-black text-slate-900">{metrics?.pendingTasksCount}</span>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Pending</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Action items requiring attention</p>
        </div>
      </div>

      {/* Secondary Quick Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-xs">
        <div onClick={() => onNavigateTab('surveys')} className="p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-blue-400 transition-colors">
          <div className="text-slate-500 font-medium">Surveys Completed</div>
          <div className="text-base font-black text-slate-900 mt-0.5">{metrics?.surveysCompleted?.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400">{metrics?.surveysPending?.toLocaleString()} pending</div>
        </div>

        <div onClick={() => onNavigateTab('programs')} className="p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-blue-400 transition-colors">
          <div className="text-slate-500 font-medium">Campaign Programs</div>
          <div className="text-base font-black text-slate-900 mt-0.5">{metrics?.programsCompleted} Completed</div>
          <div className="text-[10px] text-blue-600 font-bold">{metrics?.programsUpcoming} upcoming events</div>
        </div>

        <div onClick={() => onNavigateTab('issues')} className="p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-rose-400 transition-colors">
          <div className="text-slate-500 font-medium">Civic & Ground Issues</div>
          <div className="text-base font-black text-slate-900 mt-0.5">{metrics?.issuesCount ?? 0} Total</div>
          <div className="text-[10px] text-rose-600 font-bold">{criticalAlertCount} high/critical alerts</div>
        </div>

        <div onClick={() => onNavigateTab('budget')} className="p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-emerald-400 transition-colors">
          <div className="text-slate-500 font-medium">Budget Utilization</div>
          <div className="text-base font-black text-slate-900 mt-0.5">{metrics?.budgetUtilizedPercent ?? 0}%</div>
          <div className="text-[10px] text-slate-500">₹{((metrics?.budgetSpent ?? 0) / 100000).toFixed(1)}L / ₹{((metrics?.budgetTotal ?? 0) / 100000).toFixed(1)}L</div>
        </div>
      </div>

      {/* Row 1: Campaign Progress & Today's Activities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Campaign Progress Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <span>Campaign Progress</span>
            </h3>
            <button
              onClick={() => onNavigateTab('plan')}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>View Plan</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-700">Overall Execution Status</span>
              <span className="text-blue-600 font-black text-sm">{metrics?.campaignProgress}%</span>
            </div>
            {/* Visual ASCII-style & Tailwind Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${metrics?.campaignProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 pt-1">
              <span>Phase 1: Setup ({campaign?.setupProgress ?? 0}%)</span>
              <span>Phase 2: Outreach ({metrics?.campaignProgress ?? 0}%)</span>
              <span>Phase 3: Polling (0%)</span>
            </div>
          </div>

          {/* Key Milestone summary */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-50 p-2.5 rounded-xl">
              <div className="text-slate-500 text-[11px]">Primary Target</div>
              <div className="font-bold text-slate-800 mt-0.5">{totalBoothsCount} Booths Mapped ({boothsCoveredCount} Covered)</div>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl">
              <div className="text-slate-500 text-[11px]">Voter Reach</div>
              <div className="font-bold text-slate-800 mt-0.5">{Number(constituency?.targetVotes ?? 0).toLocaleString('en-IN')} Target Voters</div>
            </div>
          </div>
        </div>

        {/* Today's Activities Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Today's Activities</span>
            </h3>
            <button
              onClick={() => onOpenCreateProgram()}
              className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 px-2.5 py-1 rounded-lg font-bold flex items-center space-x-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Add Event</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {todaysActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 hover:bg-blue-50/40 transition-colors"
              >
                <div className="flex items-start space-x-2.5">
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 text-xs">{act.title}</div>
                    <div className="text-[11px] text-slate-500 flex items-center space-x-2 mt-0.5">
                      <span>• {act.time}</span>
                      <span>• {act.location}</span>
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    act.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : act.status === 'in_progress'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {act.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Booth Activity & Tasks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Booth Activity */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Booth Activity</span>
            </h3>
            <button
              onClick={() => onNavigateTab('booths')}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>View All {totalBoothsCount}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
              <div className="text-xs text-emerald-800 font-bold">Active</div>
              <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">{boothBreakdown.active}</div>
              <div className="text-[10px] text-emerald-600 font-medium">Volunteers assigned</div>
            </div>

            <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl">
              <div className="text-xs text-amber-800 font-bold">Weak</div>
              <div className="text-xl sm:text-2xl font-black text-amber-700 mt-1">{boothBreakdown.weak}</div>
              <div className="text-[10px] text-amber-600 font-medium">Under-performing</div>
            </div>

            <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl">
              <div className="text-xs text-rose-800 font-bold">Inactive</div>
              <div className="text-xl sm:text-2xl font-black text-rose-700 mt-1">{boothBreakdown.inactive}</div>
              <div className="text-[10px] text-rose-600 font-medium">Needs team setup</div>
            </div>
          </div>
        </div>

        {/* Tasks Summary */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <CheckSquare className="w-4 h-4 text-blue-600" />
              <span>Tasks</span>
            </h3>
            <button
              onClick={() => onOpenCreateTask()}
              className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 px-2.5 py-1 rounded-lg font-bold flex items-center space-x-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Create Task</span>
            </button>
          </div>

          <div className="space-y-2">
            <div
              onClick={() => onNavigateTab('tasks')}
              className="flex items-center justify-between p-2.5 bg-rose-50/70 border border-rose-100 rounded-xl cursor-pointer hover:bg-rose-100/60 transition-colors"
            >
              <div className="flex items-center space-x-2 text-xs font-bold text-rose-900">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span>🔴 {taskBreakdown.highPriority} High Priority</span>
              </div>
              <span className="text-xs font-bold text-rose-700">Needs immediate review</span>
            </div>

            <div
              onClick={() => onNavigateTab('tasks')}
              className="flex items-center justify-between p-2.5 bg-amber-50/70 border border-amber-100 rounded-xl cursor-pointer hover:bg-amber-100/60 transition-colors"
            >
              <div className="flex items-center space-x-2 text-xs font-bold text-amber-900">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span>🟡 {taskBreakdown.inProgress} In Progress</span>
              </div>
              <span className="text-xs font-bold text-amber-700">Active ground tasks</span>
            </div>

            <div
              onClick={() => onNavigateTab('tasks')}
              className="flex items-center justify-between p-2.5 bg-emerald-50/70 border border-emerald-100 rounded-xl cursor-pointer hover:bg-emerald-100/60 transition-colors"
            >
              <div className="flex items-center space-x-2 text-xs font-bold text-emerald-900">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>🟢 {taskBreakdown.completed} Completed</span>
              </div>
              <span className="text-xs font-bold text-emerald-700">Verified & closed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Surveys & Campaign Programs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Surveys */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-purple-600" />
              <span>Surveys</span>
            </h3>
            <button
              onClick={() => onNavigateTab('surveys')}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Survey Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl text-center">
              <div className="text-xs text-slate-500 font-medium">Collected Responses</div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                {(metrics?.surveysCompleted ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Persisted survey submissions</div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl text-center">
              <div className="text-xs text-slate-500 font-medium">Active / Total Polls</div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                {(metrics?.surveysTotal ?? 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Target sample: {(metrics?.surveysTarget ?? 0).toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Campaign Programs */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Campaign Programs</span>
            </h3>
            <button
              onClick={() => onNavigateTab('programs')}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>View All {metrics?.programsTotal ?? 0}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-center">
              <div className="text-xs text-blue-800 font-bold">Upcoming</div>
              <div className="text-xl sm:text-2xl font-black text-blue-700 mt-1">{metrics?.programsUpcoming}</div>
              <div className="text-[10px] text-blue-600">Rallies, choupals & samvads</div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl text-center">
              <div className="text-xs text-slate-700 font-bold">Completed</div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{metrics?.programsCompleted}</div>
              <div className="text-[10px] text-slate-500">Successfully executed</div>
            </div>
          </div>
        </div>
      </div>

      {/* Issues & Alerts Banner */}
      <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-amber-950 text-sm sm:text-base flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Critical Alerts</span>
          </h3>
          <button
            onClick={() => onNavigateTab('alerts')}
            className="text-xs font-bold text-amber-800 bg-amber-100/80 hover:bg-amber-200/80 px-2.5 py-0.5 rounded-full cursor-pointer"
          >
            {issuesAndAlerts.length} Active Alert{issuesAndAlerts.length === 1 ? '' : 's'}
          </button>
        </div>

        <div className="space-y-2">
          {issuesAndAlerts.length === 0 ? (
            <div className="p-3 bg-white/90 rounded-xl border border-amber-100 text-xs text-slate-600 flex items-center justify-between">
              <span>No active critical operational alerts for this campaign.</span>
              <button
                onClick={() => onNavigateTab('alerts')}
                className="text-amber-800 font-bold hover:underline cursor-pointer"
              >
                Open Alerts Center
              </button>
            </div>
          ) : (
            issuesAndAlerts.map((alert) => (
              <div
                key={alert.id}
                onClick={() => onNavigateTab(alert.linkTab || 'alerts')}
                className="flex items-start justify-between p-2.5 bg-white/90 rounded-xl border border-amber-100 hover:border-amber-300 transition-colors cursor-pointer"
              >
                <div className="flex items-start space-x-2.5 text-xs text-slate-800 font-medium">
                  <span className="text-amber-600 font-bold text-sm shrink-0">⚠</span>
                  <span>{alert.title || alert.text}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-slate-900 text-sm sm:text-base flex items-center space-x-2">
            <Clock className="w-4 h-4 text-slate-600" />
            <span>Recent Activity</span>
          </h3>
          <button
            onClick={() => onNavigateTab('activity_log')}
            className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer"
          >
            <span>Full Audit Log</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {recentActivities.map((act) => (
            <div key={act.id} className="py-2.5 flex items-center justify-between first:pt-0 last:pb-0">
              <div className="flex items-center space-x-3">
                <span className="font-mono text-[11px] text-slate-400 w-24 shrink-0 font-medium">{act.time}</span>
                <span className="text-slate-800 font-medium">{act.text}</span>
              </div>
              <span className="text-[10px] text-slate-400 hidden sm:inline">{act.user}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
