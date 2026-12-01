import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  MapPin,
  TrendingUp,
  DoorOpen,
  ClipboardList,
  ShieldCheck,
  Zap
} from 'lucide-react';

export const CampaignManagerMetrics = ({ activeAssignment, campaignActivitySummary, cmConstituency }) => {
  const raw = activeAssignment?.metrics || {};
  const formatVal = (val) => (val == null ? 'Unavailable' : Number(val).toLocaleString());

  const teamMembers = raw.teamMembers ?? campaignActivitySummary?.volunteersAssigned ?? campaignActivitySummary?.scopedVolunteersCount ?? null;
  const activeTasks = raw.activeTasks ?? (campaignActivitySummary?.tasksTotal != null && campaignActivitySummary?.tasksApproved != null ? Math.max(0, campaignActivitySummary.tasksTotal - campaignActivitySummary.tasksApproved) : null);
  const completedTasks = raw.completedTasks ?? campaignActivitySummary?.tasksApproved ?? campaignActivitySummary?.completedTasksCount ?? null;
  const pendingTasks = raw.pendingTasks ?? (campaignActivitySummary?.tasksTotal != null && campaignActivitySummary?.tasksSubmitted != null ? Math.max(0, campaignActivitySummary.tasksTotal - campaignActivitySummary.tasksSubmitted) : null);
  const booths = cmConstituency?.totalBooths ?? raw.booths ?? null;
  const volunteers = raw.volunteers ?? campaignActivitySummary?.volunteersAssigned ?? campaignActivitySummary?.scopedVolunteersCount ?? null;
  const performancePercent = raw.performancePercent ?? campaignActivitySummary?.activityScore ?? null;
  const doorVisits = raw.doorVisits ?? campaignActivitySummary?.doorstepCanvasses ?? campaignActivitySummary?.canvassLogsCount ?? null;
  const surveysCompleted = raw.surveysCompleted ?? campaignActivitySummary?.surveysCompleted ?? campaignActivitySummary?.surveyResponsesCount ?? null;

  return (
    <div className="space-y-4">
      {/* Metric Grid 1: Team & Task Execution Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Team Members */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Team Members</span>
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {formatVal(teamMembers)}
          </div>
        </div>

        {/* Metric 2: Active Tasks */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Active Tasks</span>
            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {formatVal(activeTasks)}
          </div>
        </div>

        {/* Metric 3: Completed Tasks */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Completed</span>
            <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {formatVal(completedTasks)}
          </div>
        </div>

        {/* Metric 4: Pending Tasks */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-amber-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Pending</span>
            <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {formatVal(pendingTasks)}
          </div>
        </div>
      </div>

      {/* Metric Grid 2: Ground Coverage, Booths & Performance */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Booths in Scope */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-purple-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Booths in Scope</span>
            <div className="p-1.5 bg-purple-50 rounded-lg text-purple-600">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-purple-900 tracking-tight">
            {formatVal(booths)}
          </div>
        </div>

        {/* Active Volunteers */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Volunteers</span>
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-blue-900 tracking-tight">
            {formatVal(volunteers)}
          </div>
        </div>

        {/* Scoped Performance Score */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Performance</span>
            <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight flex items-baseline space-x-1">
            <span>{performancePercent == null ? 'Unavailable' : `${performancePercent}%`}</span>
          </div>
          {performancePercent != null && (
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, Number(performancePercent)))}%` }}
              />
            </div>
          )}
        </div>

        {/* Door Visits Tracked */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-amber-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Door Visits</span>
            <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600">
              <DoorOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-900 tracking-tight">
            {formatVal(doorVisits)}
          </div>
        </div>

        {/* Surveys Completed */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1 hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Surveys Logged</span>
            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-indigo-900 tracking-tight">
            {formatVal(surveysCompleted)}
          </div>
        </div>
      </div>
    </div>
  );
};
