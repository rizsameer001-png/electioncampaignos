import React from 'react';
import {
  Gauge,
  CheckCircle2,
  Users,
  BarChart3,
  Calendar,
  AlertTriangle,
  Layers,
  DollarSign,
  CheckSquare,
  Bell,
  MapPin,
  TrendingUp,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Building,
  Radio,
  Clock,
  ExternalLink,
  ChevronRight,
  Flame
} from 'lucide-react';

export const CandidateOverviewTab = ({
  candidate,
  constituency,
  managers = [],
  personalTasks = [],
  cmTasks = [],
  todayActivities = [],
  upcomingPrograms = [],
  surveyData,
  publicIssues = [],
  budgetData,
  alerts = [],
  strategyData,
  onNavigateTab,
  onOpenCreateTask,
  onOpenNotifications,
  onApplyRecommendation
}) => {
  // Compute Key Numbers
  const totalBooths = constituency?.electoralStructure?.totalBooths || 384;
  const coveredBooths = constituency?.electoralStructure?.coveredBooths || 312;
  const partialBooths = constituency?.electoralStructure?.partiallyCoveredBooths || 48;
  const uncoveredBooths = constituency?.electoralStructure?.uncoveredBooths || 24;
  const coveragePercent = Math.round((coveredBooths / totalBooths) * 100);

  const totalVolunteers = 5240;
  const activeVolunteers = 4180;
  const inactiveVolunteers = 1060;
  const totalManagersCount = managers.length || 28;

  const criticalIssuesCount = publicIssues.filter((i) => i.priority === 'Critical' && i.status !== 'Resolved').length;
  const highIssuesCount = publicIssues.filter((i) => i.priority === 'High' && i.status !== 'Resolved').length;
  const mediumIssuesCount = publicIssues.filter((i) => i.priority === 'Medium' && i.status !== 'Resolved').length;
  const resolvedIssuesCount = publicIssues.filter((i) => i.status === 'Resolved').length;

  const myPendingTasksCount = personalTasks.filter((t) => t.status !== 'Completed').length;
  const myCompletedTasksCount = personalTasks.filter((t) => t.status === 'Completed').length;
  const cmOverdueTasksCount = cmTasks.filter((t) => t.status === 'Overdue').length;
  const cmPendingReviewCount = cmTasks.filter((t) => t.status === 'Submitted for Review').length;

  const unreadAlertsCount = alerts.filter((a) => a.unread).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-overview-root">
      {/* Top Banner: Welcome Candidate & High-Level Readiness */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-blue-800/40 relative overflow-hidden">
        {/* Subtle Background Radial */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2.5">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs font-black uppercase tracking-wider border border-blue-400/30 flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Candidate Command Center • {candidate?.electionTypeName}</span>
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold border border-emerald-400/30">
                Verified Candidate Profile
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span>Welcome, {candidate?.name}</span>
            </h1>

            <p className="text-slate-300 text-xs sm:text-sm font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                <strong>{candidate?.constituencyName}</strong> ({constituency?.type}) • Party: <strong>{candidate?.party}</strong>
              </span>
            </p>
            <p className="text-xs text-blue-200/80 italic">
              "{candidate?.slogan}"
            </p>
          </div>

          {/* Quick Actions Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 lg:pt-0">
            <button
              onClick={onOpenCreateTask}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Create Task for Manager</span>
            </button>

            <button
              onClick={() => onNavigateTab('campaign')}
              className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-all border border-slate-700 flex items-center space-x-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-blue-300" />
              <span>Today's Schedule</span>
            </button>

            <button
              onClick={onOpenNotifications}
              className="px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold rounded-xl text-xs transition-all border border-amber-500/30 flex items-center space-x-2 cursor-pointer relative"
            >
              <Bell className="w-4 h-4" />
              <span>Alerts</span>
              {unreadAlertsCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
                  {unreadAlertsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 10 KPI Master Overview Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* 1. Campaign Readiness */}
        <div
          onClick={() => onNavigateTab('review')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-blue-700">
              <Gauge className="w-4 h-4" />
              <span>Readiness</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded">
              High
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{candidate?.readinessScore || 78}%</span>
            <span className="text-[10px] text-emerald-600 font-bold">+4% WoW</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-blue-600 h-full rounded-full" style={{ width: `${candidate?.readinessScore || 78}%` }} />
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between font-medium">
            <span>Org: {candidate?.readinessBreakdown?.organization || 84}%</span>
            <span>Booth: {candidate?.readinessBreakdown?.booth || 81}%</span>
          </div>
        </div>

        {/* 2. Booth Coverage */}
        <div
          onClick={() => onNavigateTab('constituency')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-emerald-700">
              <Building className="w-4 h-4" />
              <span>Booth Coverage</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded">
              {coveragePercent}%
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{coveredBooths}</span>
            <span className="text-xs text-slate-400 font-bold">/ {totalBooths}</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden flex">
            <div className="bg-emerald-600 h-full" style={{ width: `${coveragePercent}%` }} />
            <div className="bg-amber-400 h-full" style={{ width: `${Math.round((partialBooths / totalBooths) * 100)}%` }} />
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between font-medium">
            <span>Part: {partialBooths}</span>
            <span className="text-rose-500 font-bold">Uncov: {uncoveredBooths}</span>
          </div>
        </div>

        {/* 3. Volunteer Strength */}
        <div
          onClick={() => onNavigateTab('volunteers')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-indigo-700">
              <Users className="w-4 h-4" />
              <span>Volunteers</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded">
              {totalManagersCount} CMs
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{totalVolunteers.toLocaleString()}</span>
            <span className="text-[10px] text-emerald-600 font-bold">80% Active</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: '80%' }} />
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between font-medium">
            <span>Active: {activeVolunteers.toLocaleString()}</span>
            <span>Booth: 4,600</span>
          </div>
        </div>

        {/* 4. Survey Results */}
        <div
          onClick={() => onNavigateTab('surveys')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-purple-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-purple-700">
              <BarChart3 className="w-4 h-4" />
              <span>Surveys</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded">
              {surveyData?.coveragePercent || 78.5}%
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{surveyData?.sentimentDistribution?.positive || 42}%</span>
            <span className="text-xs text-purple-600 font-bold">Positive</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden flex">
            <div className="bg-emerald-500 h-full" style={{ width: `${surveyData?.sentimentDistribution?.positive || 42}%` }} />
            <div className="bg-slate-400 h-full" style={{ width: `${surveyData?.sentimentDistribution?.neutral || 18}%` }} />
            <div className="bg-rose-500 h-full" style={{ width: `${surveyData?.sentimentDistribution?.negative || 24}%` }} />
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between font-medium">
            <span>Neu: {surveyData?.sentimentDistribution?.neutral || 18}%</span>
            <span className="text-rose-500 font-medium">Neg: {surveyData?.sentimentDistribution?.negative || 24}%</span>
          </div>
        </div>

        {/* 5. Campaign Activities */}
        <div
          onClick={() => onNavigateTab('campaign')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-amber-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-amber-700">
              <Radio className="w-4 h-4" />
              <span>Today's Actions</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded">
              {todayActivities.length} Events
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{todayActivities.filter((a) => a.status === 'completed').length}</span>
            <span className="text-xs text-slate-400 font-bold">Completed</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: '50%' }} />
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between font-medium">
            <span>Upcoming: {todayActivities.filter((a) => a.status === 'upcoming').length}</span>
            <span>Live: 1</span>
          </div>
        </div>

        {/* 6. Public Issues */}
        <div
          onClick={() => onNavigateTab('issues')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-rose-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-rose-700">
              <AlertTriangle className="w-4 h-4" />
              <span>Public Issues</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded">
              {publicIssues.length} Total
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-rose-600">{criticalIssuesCount}</span>
            <span className="text-xs text-rose-500 font-bold">Critical</span>
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between font-medium pt-1">
            <span>High: {highIssuesCount}</span>
            <span className="text-emerald-600 font-bold">Res: {resolvedIssuesCount}</span>
          </div>
        </div>

        {/* 7. Campaign Programs */}
        <div
          onClick={() => onNavigateTab('campaign')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-sky-700">
              <Calendar className="w-4 h-4" />
              <span>Programs</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-sky-50 text-sky-700 rounded">
              {upcomingPrograms.length} Next
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">3</span>
            <span className="text-xs text-slate-400 font-bold">Major Rallies</span>
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between font-medium pt-1">
            <span>Aug 22: Sigra</span>
            <span className="text-sky-600 font-bold">Permits OK</span>
          </div>
        </div>

        {/* 8. Budget Progress */}
        <div
          onClick={() => onNavigateTab('budget')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-emerald-700">
              <DollarSign className="w-4 h-4" />
              <span>Budget</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded">
              {budgetData?.utilizationPercent || 63}%
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-xl font-black text-slate-900">₹31.5L</span>
            <span className="text-xs text-slate-400 font-bold">/ ₹50L</span>
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between font-medium pt-1">
            <span>Rem: ₹18.5L</span>
            <span className="text-emerald-600 font-bold">ECI Compliant</span>
          </div>
        </div>

        {/* 9. Tasks Progress */}
        <div
          onClick={() => onNavigateTab('tasks')}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-blue-700">
              <CheckSquare className="w-4 h-4" />
              <span>My Tasks</span>
            </span>
            <span className="text-[11px] font-black px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded">
              {myPendingTasksCount} Pending
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-slate-900">{personalTasks.length}</span>
            <span className="text-xs text-emerald-600 font-bold">({myCompletedTasksCount} Done)</span>
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between font-medium pt-1">
            <span className="text-amber-600 font-bold">Review: {cmPendingReviewCount}</span>
            <span className="text-rose-500 font-bold">Overdue: {cmOverdueTasksCount}</span>
          </div>
        </div>

        {/* 10. Live Alerts Summary */}
        <div
          onClick={onOpenNotifications}
          className="p-4 bg-white rounded-2xl border border-slate-200/80 hover:border-amber-300 hover:shadow-md transition-all cursor-pointer space-y-2 group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center space-x-1.5 text-amber-700">
              <Bell className="w-4 h-4" />
              <span>Alerts</span>
            </span>
            {unreadAlertsCount > 0 ? (
              <span className="text-[11px] font-black px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded animate-pulse">
                {unreadAlertsCount} Unread
              </span>
            ) : (
              <span className="text-[11px] font-black px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                All Clear
              </span>
            )}
          </div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-2xl font-black text-amber-600">{alerts.length}</span>
            <span className="text-xs text-slate-400 font-bold">Active Alerts</span>
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between font-medium pt-1">
            <span className="text-rose-600 font-bold">14 Booth Gaps</span>
            <span>Survey Shift</span>
          </div>
        </div>
      </div>

      {/* Main Command Dashboard Layout Matching Section 17 Specification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Row A - Left: Today's Campaign Schedule */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Today's Campaign Schedule</h3>
                <p className="text-[11px] text-slate-500">Live Agenda, Public Meetings & Canvassing</p>
              </div>
            </div>
            <button
              onClick={() => onNavigateTab('campaign')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1 cursor-pointer"
            >
              <span>Full Schedule</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {todayActivities.map((act) => (
              <div
                key={act.id}
                className="p-3 bg-slate-50 hover:bg-blue-50/50 rounded-xl border border-slate-200 transition-all flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                      {act.time}
                    </span>
                    <span
                      className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded ${
                        act.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : act.status === 'in_progress'
                          ? 'bg-amber-100 text-amber-800 animate-pulse'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {act.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900">{act.title}</div>
                  <div className="text-[11px] text-slate-500 flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{act.location}</span>
                  </div>
                </div>

                <span className="text-[11px] font-bold text-slate-600 bg-white px-2 py-1 rounded-lg border border-slate-200 shrink-0">
                  {act.attendance}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Row A - Right: Upcoming Campaign Programs */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Upcoming Campaign Programs</h3>
                <p className="text-[11px] text-slate-500">Mass Rallies, Townhalls & Padyatras</p>
              </div>
            </div>
            <button
              onClick={() => onNavigateTab('campaign')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {upcomingPrograms.map((prog) => (
              <div
                key={prog.id}
                className="p-3 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 transition-all flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-[10px]">
                      {prog.date}
                    </span>
                    <span className="text-[9px] font-bold text-slate-500">
                      {prog.time}
                    </span>
                    {prog.permitsReceived && (
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                        SDM Clear
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900">{prog.title}</div>
                  <div className="text-[11px] text-slate-500">{prog.venue}</div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-indigo-700 block">{prog.expectedTurnout}</span>
                  <span className="text-[10px] text-slate-400 block">{prog.budgetAllocated}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row B - Left: Campaign Managers & Team Readiness */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Campaign Managers Assigned ({managers.length})</h3>
                <p className="text-[11px] text-slate-500">Zonal Operations & Field Leadership</p>
              </div>
            </div>
            <button
              onClick={() => onNavigateTab('managers')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1 cursor-pointer"
            >
              <span>Manage CMs</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {managers.slice(0, 3).map((mgr) => (
              <div
                key={mgr.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={mgr.avatar}
                    alt={mgr.name}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-300 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{mgr.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{mgr.designation}</div>
                    <div className="text-[10px] text-blue-600 font-medium truncate">{mgr.operationalScope}</div>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  <span className="text-xs font-black text-slate-900 block">{mgr.performanceScore}% Score</span>
                  <span className="text-[10px] text-slate-500 block">{mgr.assignedVolunteersCount} Volunteers</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row B - Right: Task Progress & Review Queue */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Task Performance Summary</h3>
                <p className="text-[11px] text-slate-500">Candidate Personal + Delegated Manager Tasks</p>
              </div>
            </div>
            <button
              onClick={() => onNavigateTab('tasks')}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1 cursor-pointer"
            >
              <span>Task Hub</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-400 text-[10px] font-bold block uppercase">Total</span>
              <span className="text-lg font-black text-slate-900">{personalTasks.length + cmTasks.length}</span>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
              <span className="text-blue-600 text-[10px] font-bold block uppercase">In Progress</span>
              <span className="text-lg font-black text-blue-700">
                {personalTasks.filter((t) => t.status === 'In Progress').length + cmTasks.filter((t) => t.status === 'In Progress').length}
              </span>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
              <span className="text-amber-600 text-[10px] font-bold block uppercase">To Review</span>
              <span className="text-lg font-black text-amber-700">{cmPendingReviewCount}</span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-emerald-600 text-[10px] font-bold block uppercase">Done</span>
              <span className="text-lg font-black text-emerald-700">
                {personalTasks.filter((t) => t.status === 'Completed').length + cmTasks.filter((t) => t.status === 'Completed').length}
              </span>
            </div>
          </div>

          {/* Quick Review Alert if any task submitted */}
          {cmPendingReviewCount > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between text-xs text-amber-900">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>{cmPendingReviewCount} Campaign Manager submission(s)</strong> awaiting your candidate sign-off.
                </span>
              </div>
              <button
                onClick={() => onNavigateTab('tasks')}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[11px] shrink-0 cursor-pointer"
              >
                Review Now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row C: AI Strategy - Strong Areas & Weak Areas with Action Triggers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strong Areas */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Strong Areas (Data Verified)</h3>
                <p className="text-[11px] text-slate-500">Constituency Strengths & High-Conversion Zones</p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg">
              {strategyData?.strongAreas?.length || 4} Identified
            </span>
          </div>

          <div className="space-y-2">
            {strategyData?.strongAreas?.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-200/80 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-bold text-emerald-950">
                  <span>{item.title}</span>
                  <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                    {item.metric}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Areas & Actionable Recommendations */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Weak Areas & Critical Gaps</h3>
                <p className="text-[11px] text-slate-500">Actionable Remediation with 1-Click Trigger</p>
              </div>
            </div>
            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg">
              {strategyData?.weakAreas?.length || 4} Gaps
            </span>
          </div>

          <div className="space-y-2.5">
            {strategyData?.weakAreas?.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-rose-50/40 rounded-xl border border-rose-200/80 text-xs space-y-2"
              >
                <div className="flex items-center justify-between font-bold text-rose-950">
                  <span className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>{item.title}</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">{item.location}</span>
                </div>
                <p className="text-[11px] text-slate-600">{item.description}</p>

                <div className="p-2 bg-white rounded-lg border border-rose-200 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-700 font-medium line-clamp-1">
                    <strong>Action:</strong> {item.recommendedAction}
                  </span>
                  <button
                    onClick={() => onApplyRecommendation(item.id)}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded text-[10px] shrink-0 transition-colors cursor-pointer"
                  >
                    Apply Action
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
