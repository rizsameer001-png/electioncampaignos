// src/components/volunteers/VolunteerReportsTab.jsx

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Filter,
  Check,
  RefreshCw,
  FileCheck2,
  Navigation,
  Clock,
  ClipboardCheck
} from 'lucide-react';

export const VolunteerReportsTab = ({
  reports = [],
  reportBundle = null,
  onRefreshReports,
  onOpenReportIssue,
  onUpdateReportStatus
}) => {
  const [activeSection, setActiveSection] = useState('issues');
  const [filterStatus, setFilterStatus] = useState('All');
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  const safeReports = Array.isArray(reportBundle?.reports)
    ? reportBundle.reports
    : (Array.isArray(reports) ? reports : []);
  const executionSummary = reportBundle?.executionSummary || null;
  const submissions = Array.isArray(reportBundle?.submissions) ? reportBundle.submissions : [];
  const linkedActivities = Array.isArray(reportBundle?.linkedActivities) ? reportBundle.linkedActivities : [];
  const attendanceRecords = Array.isArray(reportBundle?.attendanceRecords) ? reportBundle.attendanceRecords : [];

  const filteredReports = safeReports.filter((r) => {
    if (filterStatus !== 'All' && r.status !== filterStatus) return false;
    return true;
  });

  const statusSteps = ['Submitted', 'Under Review', 'Assigned', 'Resolved'];

  const getStatusStepIndex = (st) => {
    const idx = statusSteps.indexOf(st);
    return idx === -1 ? 0 : idx;
  };

  const handleRefresh = async () => {
    if (typeof onRefreshReports !== 'function') return;
    setRefreshing(true);
    try {
      await onRefreshReports();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <span>My Execution & Grievance Reports</span>
          </h2>
          <p className="text-xs text-slate-500">
            Personal task submissions, field activities, attendance logs, and civic issue escalations
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {typeof onRefreshReports === 'function' && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReportIssue}
            className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <span>+ Report An Issue</span>
          </button>
        </div>
      </div>

      {/* Personal Execution KPIs */}
      {executionSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-slate-500">Assigned Tasks</span>
            <p className="text-xl font-black text-slate-900 mt-0.5">{executionSummary.totalAssigned ?? 0}</p>
            <p className="text-[11px] font-semibold text-blue-600">{executionSummary.activeCount ?? 0} Active</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-slate-500">Completed / In Review</span>
            <p className="text-xl font-black text-emerald-700 mt-0.5">{executionSummary.completedCount ?? 0}</p>
            <p className="text-[11px] font-semibold text-purple-700">{executionSummary.inReviewCount ?? 0} In Review</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-slate-500">Task Submissions</span>
            <p className="text-xl font-black text-slate-900 mt-0.5">{executionSummary.submissionsCount ?? submissions.length}</p>
            <p className="text-[11px] font-semibold text-orange-600">{executionSummary.correctionRequiredCount ?? 0} Corrections</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-slate-500">Field Logs & Check-ins</span>
            <p className="text-xl font-black text-slate-900 mt-0.5">{executionSummary.fieldActivitiesCount ?? linkedActivities.length}</p>
            <p className="text-[11px] font-semibold text-slate-500">{executionSummary.attendanceCount ?? attendanceRecords.length} Attendance</p>
          </div>
        </div>
      )}

      {/* Section Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-2xl border border-slate-200 text-xs font-bold">
        {[
          { id: 'issues', label: `Grievance Reports (${safeReports.length})` },
          { id: 'submissions', label: `Task Submissions (${submissions.length})` },
          { id: 'activities', label: `Field Activities (${linkedActivities.length})` },
          { id: 'attendance', label: `Attendance (${attendanceRecords.length})` }
        ].map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setActiveSection(sec.id)}
            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeSection === sec.id
                ? 'bg-blue-600 text-white shadow-xs font-extrabold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {activeSection === 'issues' && (
        <>
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-white p-3.5 rounded-2xl border border-slate-200 text-xs">
            <span className="font-bold text-slate-500 flex items-center space-x-1 mr-2">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </span>

            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
              {['All', 'Submitted', 'Under Review', 'Assigned', 'Resolved'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all text-[11px] cursor-pointer ${
                    filterStatus === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Reports List */}
          <div className="space-y-4">
            {filteredReports.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
                <p className="font-bold text-slate-700">No reports found matching criteria</p>
                <p>Click "+ Report An Issue" to submit a new ground grievance.</p>
              </div>
            ) : (
              filteredReports.map((rep) => {
                const currentStepIdx = getStatusStepIndex(rep.status);
                const nextStep = statusSteps[Math.min(statusSteps.length - 1, currentStepIdx + 1)];
                const priorityBadge =
                  rep.priority === 'Urgent' || rep.priority === 'High'
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : rep.priority === 'Medium'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200';

                return (
                  <div
                    key={rep.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-slate-300 transition-all space-y-4 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="px-2.5 py-0.5 bg-slate-100 text-slate-800 font-extrabold rounded-md text-[10px]">
                            {rep.category}
                          </span>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${priorityBadge}`}>
                            {rep.priority}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">
                            {rep.date} {rep.time ? `• ${rep.time}` : ''}
                          </span>
                        </div>

                        <h3 className="text-base font-black text-slate-900 mt-1">{rep.title}</h3>
                        <p className="text-slate-600 font-medium">{rep.description}</p>

                        <div className="flex items-center space-x-3 text-slate-500 pt-1">
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{rep.location}</span>
                          </span>
                          {rep.assignedTo && (
                            <span>• <strong>Assigned:</strong> {rep.assignedTo}</span>
                          )}
                        </div>
                      </div>

                      {rep.photo && (
                        <img
                          src={rep.photo}
                          alt={rep.title}
                          className="w-20 h-20 rounded-xl object-cover ring-1 ring-slate-200 shrink-0 self-start"
                        />
                      )}
                    </div>

                    {/* Status Progression Flow */}
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>Status Tracker</span>
                        <span className="text-blue-700 font-black">{rep.status}</span>
                      </div>

                      <div className="grid grid-cols-4 gap-1 sm:gap-2">
                        {statusSteps.map((step, idx) => {
                          const isComplete = idx <= currentStepIdx;
                          const isCurrent = idx === currentStepIdx;

                          return (
                            <div
                              key={step}
                              className={`p-2 rounded-lg text-center transition-all ${
                                isCurrent
                                  ? 'bg-blue-600 text-white font-black shadow-2xs'
                                  : isComplete
                                  ? 'bg-emerald-100 text-emerald-800 font-bold'
                                  : 'bg-white text-slate-400 border border-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-center space-x-1">
                                {isComplete && <Check className="w-3 h-3" />}
                                <span className="text-[10px] leading-tight block">{step}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {rep.resolutionNote && (
                        <p className="text-[11px] text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200 font-medium">
                          <strong>Resolution:</strong> {rep.resolutionNote}
                        </p>
                      )}
                    </div>

                    {rep.status !== 'Resolved' && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {nextStep === 'Resolved' && (
                          <input
                            type="text"
                            placeholder="Resolution note (optional)"
                            value={resolutionNotes[rep.id] || ''}
                            onChange={(e) => setResolutionNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 outline-hidden min-w-[200px]"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => onUpdateReportStatus(rep.id, nextStep, resolutionNotes[rep.id] || '')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] cursor-pointer"
                        >
                          Advance to {nextStep} →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {activeSection === 'submissions' && (
        <div className="space-y-3">
          {submissions.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No task submissions recorded yet.
            </div>
          ) : (
            submissions.map((sub) => (
              <div key={sub.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-blue-600" />
                    <span className="font-black text-slate-900">
                      Task #{sub.taskId} {sub.submissionVersion ? `(v${sub.submissionVersion})` : ''}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[10px]">
                      {sub.statusTransitionedTo || sub.status || 'Submitted'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {sub.evidenceCount ?? 0} evidence file(s) • {sub.totalDoorsClaimed ?? 0} units claimed
                  </span>
                </div>
                {sub.completionNotes && <p className="text-slate-700">{sub.completionNotes}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {activeSection === 'activities' && (
        <div className="space-y-3">
          {linkedActivities.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No field activities recorded yet.
            </div>
          ) : (
            linkedActivities.map((act) => (
              <div key={act.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs text-xs space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-black text-slate-900">{act.type}</span>
                    {act.relatedTaskId && (
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                        Task #{act.relatedTaskId}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {act.activityTimestamp ? new Date(act.activityTimestamp).toLocaleString() : ''}
                  </span>
                </div>
                <p className="text-slate-700">{act.notes}</p>
                {act.locationName && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{act.locationName}</span>
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeSection === 'attendance' && (
        <div className="space-y-3">
          {attendanceRecords.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No attendance check-ins recorded yet.
            </div>
          ) : (
            attendanceRecords.map((att) => (
              <div key={att.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="font-black text-slate-900">{att.booth_name || att.booth_code || 'Assigned Booth'}</p>
                    <p className="text-[11px] text-slate-500">{att.location_name || 'Ground Check-in'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {att.status || 'Present'}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {att.check_in_at ? new Date(att.check_in_at).toLocaleString() : ''}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
