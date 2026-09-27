// src/components/volunteers/VolunteerSurveysTab.jsx

import React from 'react';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  FileQuestion,
  Sparkles
} from 'lucide-react';

export const VolunteerSurveysTab = ({
  surveys = [],
  onOpenSurveyModal
}) => {
  const safeSurveys = Array.isArray(surveys) ? surveys : [];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <ClipboardList className="w-5 h-5 text-purple-600" />
              <span>Assigned Surveys ({safeSurveys.length})</span>
            </h2>
            <p className="text-xs text-slate-500">
              Field questionnaires for door-to-door voter feedback and local ward grievances
            </p>
          </div>

          <div className="px-3.5 py-1.5 bg-purple-50 border border-purple-200 text-purple-800 rounded-xl text-xs font-bold self-start sm:self-auto">
            Door-to-Door Telemetry
          </div>
        </div>
      </div>

      {/* Surveys Cards Grid */}
      {safeSurveys.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
          <p className="font-bold text-slate-700 text-sm">No active surveys assigned to your booth/ward</p>
          <p>Ground feedback questionnaires will be listed here when issued by your campaign manager.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {safeSurveys.map((srv) => {
            const progressPercent = Math.round((srv.completedCount / srv.assignedCount) * 100) || 0;

            return (
              <div
                key={srv.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs hover:border-purple-200 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      {srv.questionCount} Questions
                    </span>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        srv.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : srv.status === 'In Progress'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {srv.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900">{srv.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium mt-1">
                      {srv.description}
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-500">Progress:</span>
                      <span className="text-purple-700">
                        {srv.completedCount} / {srv.assignedCount} Completed ({progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {srv.deadline && (
                    <p className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>Deadline: {srv.deadline}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    onClick={() => onOpenSurveyModal(srv)}
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <span>Start Survey</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
