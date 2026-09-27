// src/components/volunteers/VolunteerReportsTab.jsx

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Filter,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  Check
} from 'lucide-react';

export const VolunteerReportsTab = ({
  reports = [],
  onOpenReportIssue,
  onUpdateReportStatus
}) => {
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  const safeReports = Array.isArray(reports) ? reports : [];

  const filteredReports = safeReports.filter((r) => {
    if (filterCategory !== 'All' && r.category !== filterCategory) return false;
    if (filterStatus !== 'All' && r.status !== filterStatus) return false;
    return true;
  });

  const statusSteps = ['Submitted', 'Under Review', 'Assigned', 'Resolved'];

  const getStatusStepIndex = (st) => {
    const idx = statusSteps.indexOf(st);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <span>My Submitted Reports ({safeReports.length})</span>
          </h2>
          <p className="text-xs text-slate-500">
            Civic grievances and booth escalations logged directly from your constituency ground
          </p>
        </div>

        <button
          onClick={onOpenReportIssue}
          className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-1.5 self-start sm:self-auto"
        >
          <span className="text-sm">⚠️</span>
          <span>+ Report An Issue</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-3.5 rounded-2xl border border-slate-200 text-xs">
        <span className="font-bold text-slate-500 flex items-center space-x-1 mr-2">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters:</span>
        </span>

        {/* Status Filters */}
        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
          {['All', 'Submitted', 'Under Review', 'Assigned', 'Resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all text-[11px] ${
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
                        {rep.date} • {rep.time}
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

                {/* Status Progression Flow: Submitted → Under Review → Assigned → Resolved */}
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

                {/* Status update toggle for testing demo flow */}
                <div className="flex items-center justify-end space-x-2 pt-1">
                  <span className="text-[10px] text-slate-400">Escalate / Advance:</span>
                  {rep.status !== 'Resolved' && (
                    <button
                      onClick={() => {
                        const nextStep = statusSteps[Math.min(statusSteps.length - 1, currentStepIdx + 1)];
                        onUpdateReportStatus(rep.id, nextStep, nextStep === 'Resolved' ? 'Fixed by MCD quick response squad.' : '');
                      }}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                    >
                      Advance to Next Step →
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
