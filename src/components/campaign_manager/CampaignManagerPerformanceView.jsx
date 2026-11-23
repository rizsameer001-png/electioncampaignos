import React from 'react';
import {
  TrendingUp,
  Award,
  AlertTriangle,
  Users,
  DoorOpen,
  ClipboardList,
  Activity
} from 'lucide-react';
import { normalizeTaskStatus } from '../../utils/canonicalTaskStatus.js';

export const CampaignManagerPerformanceView = ({
  team = [],
  tasks = [],
  activeAssignment
}) => {
  // Compute analytics from scoped team & tasks
  const totalAssignedTasks = tasks.length || 0;
  const totalCompletedTasks = tasks.filter((t) =>
    ['Completed', 'Approved'].includes(normalizeTaskStatus(t.status))
  ).length;
  const overallCompletionRate = totalAssignedTasks > 0 ? Math.round((totalCompletedTasks / totalAssignedTasks) * 100) : 0;

  const totalDoorVisits = activeAssignment?.metrics?.doorVisits !== undefined
    ? activeAssignment.metrics.doorVisits
    : team.reduce((acc, m) => acc + (m.performance?.doorVisits || 0), 0);
  const totalSurveys = activeAssignment?.metrics?.surveysCompleted !== undefined
    ? activeAssignment.metrics.surveysCompleted
    : team.reduce((acc, m) => acc + (m.performance?.surveysCount || 0), 0);
  const avgAttendance = team.length
    ? Math.round(team.reduce((acc, m) => acc + (m.performance?.attendanceRate || 0), 0) / team.length)
    : 0;

  // Ranked team members by completion rate
  const sortedMembers = [...team].sort((a, b) => {
    const rateA = a.assignedTasksCount > 0 ? a.completedTasksCount / a.assignedTasksCount : 0;
    const rateB = b.assignedTasksCount > 0 ? b.completedTasksCount / b.assignedTasksCount : 0;
    return rateB - rateA;
  });

  // Bottlenecks: members with pending tasks or lower completion rates
  const bottlenecks = team.filter(
    (m) => m.pendingTasksCount > 3 || (m.assignedTasksCount > 0 && m.completedTasksCount / m.assignedTasksCount < 0.7)
  );

  return (
    <div className="space-y-4">
      {/* Top Performance Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Overall Completion Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-700">{overallCompletionRate}%</div>
          <div className="text-[11px] text-slate-500">
            {totalCompletedTasks} of {totalAssignedTasks} tasks finalized
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Aggregated Door Visits</span>
            <DoorOpen className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-amber-800">{totalDoorVisits.toLocaleString()}</div>
          <div className="text-[11px] text-slate-500">
            Households reached in territory
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Voter Surveys Logged</span>
            <ClipboardList className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-black text-indigo-800">{totalSurveys.toLocaleString()}</div>
          <div className="text-[11px] text-slate-500">
            Structured feedback collected
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Average Attendance</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-black text-blue-800">{avgAttendance}%</div>
          <div className="text-[11px] text-slate-500">
            Active shift participation
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Scoped Leaderboard (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span>Scoped Territory Performance Leaderboard</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked by verified door visits, surveys completed, and task velocity.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
              {sortedMembers.length} Members
            </span>
          </div>

          <div className="space-y-3">
            {sortedMembers.map((member, index) => {
              const rate = member.assignedTasksCount > 0
                ? Math.round((member.completedTasksCount / member.assignedTasksCount) * 100)
                : 0;

              return (
                <div
                  key={member.id}
                  className="p-3.5 bg-slate-50/80 hover:bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs ${
                        index === 0
                          ? 'bg-amber-400 text-amber-950 shadow-2xs'
                          : index === 1
                          ? 'bg-slate-300 text-slate-800'
                          : index === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {index + 1}
                    </span>

                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center text-xs border border-blue-200 shrink-0">
                        {(member.name || 'M').charAt(0)}
                      </div>
                    )}

                    <div>
                      <div className="font-black text-slate-900 text-sm flex items-center space-x-2">
                        <span>{member.name}</span>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.2 rounded border border-blue-100">
                          {member.designation}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {member.ward} • {member.booth}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4 text-xs">
                    <div className="text-right">
                      <div className="font-bold text-slate-900 flex items-center space-x-1">
                        <DoorOpen className="w-3.5 h-3.5 text-amber-600" />
                        <span>{member.performance?.doorVisits} Doors</span>
                      </div>
                      <div className="text-[11px] text-indigo-600 font-medium">
                        {member.performance?.surveysCount} Surveys
                      </div>
                    </div>

                    <div className="min-w-[80px] text-right">
                      <div className="font-black text-emerald-700 text-sm">{rate}%</div>
                      <div className="text-[10px] text-slate-400">Completion</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottleneck & Attention Panel (1 col) */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3.5">
            <div className="flex items-center space-x-2 text-rose-800">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <h3 className="font-black text-base">Operational Bottlenecks</h3>
            </div>
            <p className="text-xs text-slate-500">
              Field units with backlog or pending submissions requiring managerial intervention.
            </p>

            {bottlenecks.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                {bottlenecks.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-rose-900">
                      <span>{m.name}</span>
                      <span className="text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded text-[10px]">
                        {m.pendingTasksCount} Pending Tasks
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Scope: {m.ward} ({m.booth})
                    </div>
                    <div className="text-[10px] text-rose-700 font-medium pt-1">
                      Action: Reassign tasks or dispatch volunteer reinforcement.
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 text-center font-bold">
                No critical bottlenecks detected in this operational scope.
              </div>
            )}
          </div>

          {/* Activity Feed */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3">
            <h3 className="font-black text-slate-900 text-sm flex items-center space-x-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>Real-Time Field Telemetry Feed</span>
            </h3>

            <div className="space-y-2.5 text-xs divide-y divide-slate-100">
              {team.slice(0, 4).map((m) => (
                <div key={m.id} className="pt-2 first:pt-0 flex items-start space-x-2.5">
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0 animate-pulse" />
                  <div>
                    <span className="font-bold text-slate-900">{m.name}</span>
                    <span className="text-slate-500"> ({m.designation})</span>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {m.performance?.lastActivity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
