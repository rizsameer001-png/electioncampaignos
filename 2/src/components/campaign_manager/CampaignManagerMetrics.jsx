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

export const CampaignManagerMetrics = ({ activeAssignment }) => {
  const metrics = activeAssignment?.metrics || {
    teamMembers: 128,
    activeTasks: 74,
    completedTasks: 52,
    pendingTasks: 22,
    booths: 110,
    volunteers: 128,
    performancePercent: 82,
    doorVisits: 3840,
    surveysCompleted: 2650
  };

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
            {metrics.teamMembers}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Authorized Scope Only</span>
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
            {metrics.activeTasks}
          </div>
          <div className="text-[11px] text-indigo-600 font-semibold">
            In progress across territory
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
            {metrics.completedTasks}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold">
            Verified submissions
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
            {metrics.pendingTasks}
          </div>
          <div className="text-[11px] text-amber-600 font-semibold">
            Requires action / review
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
            {metrics.booths}
          </div>
          <div className="text-[11px] text-purple-700 font-medium">
            Assigned polling stations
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
            {metrics.volunteers}
          </div>
          <div className="text-[11px] text-blue-700 font-medium">
            Field canvassers on roster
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
            <span>{metrics.performancePercent}%</span>
            <span className="text-xs text-emerald-600 font-bold">score</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-emerald-500 h-1.5 rounded-full"
              style={{ width: `${metrics.performancePercent}%` }}
            />
          </div>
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
            {metrics.doorVisits ? metrics.doorVisits.toLocaleString() : '1,420'}
          </div>
          <div className="text-[11px] text-amber-700 font-medium">
            Households canvassed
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
            {metrics.surveysCompleted ? metrics.surveysCompleted.toLocaleString() : '980'}
          </div>
          <div className="text-[11px] text-indigo-700 font-medium">
            Voter feedback forms
          </div>
        </div>
      </div>
    </div>
  );
};
