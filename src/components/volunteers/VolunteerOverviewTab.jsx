// src/components/volunteers/VolunteerOverviewTab.jsx

import React from 'react';
import {
  Target,
  ClipboardList,
  Calendar,
  MapPin,
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle2,
  Phone,
  MessageSquare,
  Sparkles,
  Users,
  PlusCircle,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Navigation,
  Radio
} from 'lucide-react';
import { VolunteerHierarchyCard } from './VolunteerHierarchyCard.jsx';
import { VolunteerGpsStatusMap } from './VolunteerGpsStatusMap.jsx';
import { VolunteerCanvassingProgressChart } from './VolunteerCanvassingProgressChart.jsx';
import { normalizeTaskStatus, isTaskOverdue } from '../../utils/canonicalTaskStatus.js';

export const VolunteerOverviewTab = ({
  profile,
  tasks,
  surveys,
  events,
  booth,
  reports,
  notifications,
  onNavigateTab,
  onOpenReportIssue,
  onOpenTaskModal,
  onOpenSurveyModal,
  onOpenCandidateModal
}) => {
  // Real Count stats directly from props
  const totalTasks = (tasks || []).length;
  const pendingTasks = (tasks || []).filter((t) =>
    ['Pending', 'Assigned', 'In Progress', 'Correction Required'].includes(normalizeTaskStatus(t?.myAssignment?.status || t?.status))
  ).length;
  
  const totalSurveys = (surveys || []).length;
  const completedSurveys = (surveys || []).reduce((acc, s) => acc + (s.completedCount || (s.status === 'Completed' ? 1 : 0)), 0);

  const upcomingEventsCount = (events || []).length;
  const totalReports = (reports || []).length;
  const resolvedReports = (reports || []).filter((r) => r.status === 'Resolved').length;

  // Filter today's primary tasks
  const todayTasksList = (tasks || []).slice(0, 3);

  return (
    <div className="space-y-6">
      
      {/* 1. Complete Campaign Assignment & Hierarchy Section */}
      <VolunteerHierarchyCard
        profile={profile}
        onOpenCandidateModal={onOpenCandidateModal}
      />

      {/* 2. FIVE PREMIUM SUMMARY CARDS (Clickable) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        
        {/* Card 1: My Tasks */}
        <div
          onClick={() => onNavigateTab('tasks')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Target className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
              🎯 Active
            </span>
          </div>
          <div className="mt-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Tasks</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalTasks} Assigned</p>
            <p className="text-[11px] font-bold text-rose-600 mt-0.5">
              {pendingTasks} Pending
            </p>
          </div>
        </div>

        {/* Card 2: My Surveys */}
        <div
          onClick={() => onNavigateTab('surveys')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-purple-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <ClipboardList className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-extrabold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
              📋 Field
            </span>
          </div>
          <div className="mt-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Surveys</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalSurveys} Assigned</p>
            <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
              {completedSurveys} Completed
            </p>
          </div>
        </div>

        {/* Card 3: My Events */}
        <div
          onClick={() => onNavigateTab('events')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Calendar className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-extrabold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
              📅 Agenda
            </span>
          </div>
          <div className="mt-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Events</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{upcomingEventsCount} Upcoming</p>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              {events && events.length > 0 ? `Next: ${events[0].date}` : 'None scheduled'}
            </p>
          </div>
        </div>

        {/* Card 4: My Booth */}
        <div
          onClick={() => onNavigateTab('booth')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <MapPin className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
              📍 Polling
            </span>
          </div>
          <div className="mt-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Booth</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{profile?.boothNumber && profile.boothNumber !== 'Not assigned' ? `Booth #${profile.boothNumber}` : (profile?.booth && profile.booth !== 'Not assigned' ? profile.booth : 'Not assigned')}</p>
            <p className="text-[11px] font-bold text-emerald-600 mt-0.5 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Active ({booth?.assignedVolunteers || profile?.boothTeamSize || 0} Vol.)</span>
            </p>
          </div>
        </div>

        {/* Card 5: My Reports */}
        <div
          onClick={() => onNavigateTab('reports')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md hover:border-rose-300 transition-all cursor-pointer group col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="p-2 bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-extrabold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
              ⚠️ Grievance
            </span>
          </div>
          <div className="mt-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Reports</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalReports} Submitted</p>
            <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
              {resolvedReports} Resolved
            </p>
          </div>
        </div>
      </div>

      {/* 3. REAL-TIME GPS TRACKING STATUS DISPLAY & MAP */}
      <VolunteerGpsStatusMap
        volunteerName={profile?.name || 'Volunteer'}
        volunteerPhoto={profile?.photo}
        boothName={profile?.booth || booth?.name || 'Booth Assigned'}
        wardName={profile?.ward || booth?.area || 'Ward Assigned'}
        constituency={profile?.constituency || 'Constituency HQ'}
        onLogActivityClick={() => onNavigateTab('activity')}
      />

      {/* 4. DAILY CANVASSING PROGRESS (RECHARTS) */}
      <VolunteerCanvassingProgressChart
        totalCallsToday={booth?.todayCalls ?? 0}
        targetCallsToday={booth?.targetCalls ?? 0}
        totalVotersContactedToday={booth?.todayActivity ?? 0}
        targetVotersContactedToday={booth?.targetVoters ?? 0}
        positivePledgeRate={booth?.positivePledgeRate ?? 0}
        hourlyData={booth?.hourlyData || []}
        weeklyData={booth?.weeklyData || []}
        wardName={profile?.ward || booth?.area || 'Assigned Ward'}
        boothName={profile?.booth || booth?.name || 'Assigned Booth'}
      />

      {/* 5. MAIN SECTION: TODAY'S WORK & QUICK ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: TODAY'S TASKS (Main section) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  <span>Today's Work</span>
                </h3>
                <p className="text-xs text-slate-500">Your assigned ground priority missions for today</p>
              </div>

              <button
                onClick={() => onNavigateTab('tasks')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
              >
                <span>View All Tasks</span>
                <span>→</span>
              </button>
            </div>

            {/* Tasks Cards List */}
            <div className="space-y-3">
              {todayTasksList.map((tsk) => {
                const taskSource = tsk.source || 'tasks';
                const canonicalStatus = normalizeTaskStatus(tsk.myAssignment?.status || tsk.status) || 'Pending';
                const overdue = Boolean(tsk.isOverdue) || isTaskOverdue({ ...tsk, status: canonicalStatus });
                const scopeLabel = tsk.myAssignment?.operationalScope || tsk.operationalScope || tsk.location || 'Assigned Territory';
                const priorityBadge =
                  tsk.priority === 'High'
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : tsk.priority === 'Medium'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200';

                const statusBadge =
                  canonicalStatus === 'Completed' || canonicalStatus === 'Approved'
                    ? 'bg-emerald-500 text-white'
                    : canonicalStatus === 'Submitted for Review'
                    ? 'bg-purple-600 text-white'
                    : canonicalStatus === 'Correction Required'
                    ? 'bg-orange-500 text-white'
                    : canonicalStatus === 'In Progress'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700';

                return (
                  <div
                    key={`${taskSource}-${tsk.id}`}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-blue-200 hover:shadow-xs transition-all space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-black text-slate-900">{tsk.title}</h4>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${priorityBadge}`}>
                            {tsk.priority || 'Normal'} Priority
                          </span>
                          {overdue && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                              Overdue
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1">
                          <span className="flex items-center space-x-1 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{scopeLabel}</span>
                          </span>
                          <span>•</span>
                          <span className="flex items-center space-x-1 font-medium">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{tsk.time || tsk.deadline || 'Scheduled'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 self-start sm:self-auto">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg ${statusBadge}`}>
                          {canonicalStatus}
                        </span>
                        <button
                          onClick={() => onOpenTaskModal(tsk)}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors flex items-center space-x-1"
                        >
                          <span>{canonicalStatus === 'Completed' || canonicalStatus === 'Approved' ? 'View Proof' : 'Update Task'}</span>
                          <span>→</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 font-medium">
                      {tsk.description}
                    </p>

                    {/* Task Status Transition Bar */}
                    <div className="flex items-center space-x-2 text-[10px] font-bold text-slate-500 pt-1 border-t border-slate-200/60">
                      <span>Status Flow:</span>
                      <span className={canonicalStatus === 'Pending' || canonicalStatus === 'Assigned' ? 'text-amber-600 font-black' : 'text-slate-400'}>Assigned</span>
                      <span>→</span>
                      <span className={canonicalStatus === 'In Progress' ? 'text-blue-600 font-black' : 'text-slate-400'}>In Progress</span>
                      <span>→</span>
                      <span className={canonicalStatus === 'Submitted for Review' ? 'text-purple-600 font-black' : 'text-slate-400'}>Submitted for Review</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned Surveys Preview */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <ClipboardList className="w-4 h-4 text-purple-600" />
                <span>My Surveys</span>
              </h3>
              <button
                onClick={() => onNavigateTab('surveys')}
                className="text-xs font-bold text-purple-600 hover:text-purple-800"
              >
                View All ({surveys.length}) →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {surveys.map((srv) => (
                <div
                  key={srv.id}
                  className="p-3 bg-purple-50/40 rounded-xl border border-purple-100 flex flex-col justify-between space-y-2"
                >
                  <div>
                    <h5 className="font-bold text-slate-900">{srv.title}</h5>
                    <p className="text-[11px] text-slate-500">{srv.questionCount} Questions</p>
                    <p className="text-xs font-extrabold text-purple-700 mt-1">
                      {srv.status === 'Not Started' ? 'Not Started' : `${srv.completedCount} / ${srv.assignedCount} Completed`}
                    </p>
                  </div>

                  <button
                    onClick={() => onOpenSurveyModal(srv)}
                    className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center space-x-1"
                  >
                    <span>Start Survey</span>
                    <span>→</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: MY BOOTH + QUICK ACTIONS */}
        <div className="space-y-4">
          
          {/* Quick Actions Panel */}
          <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white p-5 rounded-2xl border border-slate-800 shadow-xs space-y-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-400">
              Quick Actions
            </span>
            <h4 className="text-sm font-black text-white">Do → Record → Report</h4>
            
            <div className="space-y-2 pt-1 text-xs">
              <button
                onClick={() => onNavigateTab('activity')}
                className="w-full p-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl flex items-center justify-between border border-white/10 transition-colors"
              >
                <span className="flex items-center space-x-2">
                  <span>🚪</span>
                  <span>Record Field Activity</span>
                </span>
                <span>+</span>
              </button>

              <button
                onClick={() => onOpenSurveyModal(surveys[0])}
                className="w-full p-2.5 bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 font-bold rounded-xl flex items-center justify-between border border-purple-500/30 transition-colors"
              >
                <span className="flex items-center space-x-2">
                  <span>📋</span>
                  <span>Start Live Survey</span>
                </span>
                <span>+</span>
              </button>

              <button
                onClick={onOpenReportIssue}
                className="w-full p-2.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-extrabold rounded-xl flex items-center justify-between shadow-xs transition-all"
              >
                <span className="flex items-center space-x-2">
                  <span>⚠️</span>
                  <span>Report An Issue</span>
                </span>
                <span>+</span>
              </button>
            </div>
          </div>

          {/* MY BOOTH COMPACT CARD */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <h4 className="text-sm font-black text-slate-900">📍 My Booth</h4>
              </div>
              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                Active
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-sm font-black text-slate-900 block">{profile?.booth || booth.name || 'My Booth'}</span>
                <span className="text-slate-500">Area: {profile?.ward || booth.area || 'Assigned Territory'}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-blue-50/50 rounded-xl border border-blue-100">
                  <span className="text-slate-500 text-[10px] block">Assigned Volunteers</span>
                  <strong className="text-sm font-black text-blue-700">{booth?.assignedVolunteers ?? profile?.boothTeamSize ?? 0}</strong>
                </div>
                <div className="p-2 bg-emerald-50/50 rounded-xl border border-emerald-100">
                  <span className="text-slate-500 text-[10px] block">Today's Activity</span>
                  <strong className="text-sm font-black text-emerald-700">{booth?.todayActivity ?? 0}</strong>
                </div>
                <div className="p-2 bg-purple-50/50 rounded-xl border border-purple-100">
                  <span className="text-slate-500 text-[10px] block">Surveys Done</span>
                  <strong className="text-sm font-black text-purple-700">{booth?.surveysCompleted ?? completedSurveys ?? 0}</strong>
                </div>
                <div className="p-2 bg-rose-50/50 rounded-xl border border-rose-100">
                  <span className="text-slate-500 text-[10px] block">Issues Reported</span>
                  <strong className="text-sm font-black text-rose-700">{booth?.issuesReported ?? totalReports ?? 0}</strong>
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('booth')}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1"
            >
              <span>View Booth Details & Team</span>
              <span>→</span>
            </button>
          </div>

          {/* Upcoming Events Preview */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span>Upcoming Events</span>
              </h4>
              <button
                onClick={() => onNavigateTab('events')}
                className="text-[11px] font-bold text-amber-600 hover:text-amber-800"
              >
                View All →
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {events.slice(0, 2).map((evt) => (
                <div key={evt.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-slate-900 text-xs">{evt.title}</strong>
                    <span className="text-[10px] font-extrabold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      📅 {evt.date}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center space-x-2">
                    <span>⏰ {evt.time}</span>
                    <span>•</span>
                    <span>📍 {evt.location.split(',')[0]}</span>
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
