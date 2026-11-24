// src/components/volunteers/VolunteerTasksTab.jsx

import React, { useState } from 'react';
import {
  Target,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Play,
  X,
  Check,
  ShieldCheck,
  GitBranch,
  FileCheck2
} from 'lucide-react';
import {
  ACTIVE_VOLUNTEER_STATUSES,
  CANONICAL_TASK_STATUSES,
  normalizeTaskStatus,
  canTransitionTaskStatus,
  isTaskOverdue
} from '../../utils/canonicalTaskStatus.js';

export const VolunteerTasksTab = ({
  tasks = [],
  onOpenTaskModal,
  onUpdateTaskStatus,
  taskView,
  onChangeTaskView,
  taskActionError,
  onClearTaskError
}) => {
  const [internalView, setInternalView] = useState('my');
  const [filterStatus, setFilterStatus] = useState('All');
  const [localError, setLocalError] = useState(null);
  const [updatingTaskKey, setUpdatingTaskKey] = useState(null);

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const activeView = taskView || internalView;

  const handleViewSwitch = (nextView) => {
    setFilterStatus('All');
    if (typeof onChangeTaskView === 'function') {
      onChangeTaskView(nextView);
    } else {
      setInternalView(nextView);
    }
  };

  const viewScopedTasks = safeTasks.filter((t) => {
    const canonical = normalizeTaskStatus(t.myAssignment?.status || t.status) || 'Pending';
    if (activeView === 'my') {
      return ACTIVE_VOLUNTEER_STATUSES.has(canonical);
    }
    return true;
  });

  const filteredTasks = viewScopedTasks.filter((t) => {
    if (filterStatus === 'All') return true;
    return normalizeTaskStatus(t.myAssignment?.status || t.status) === filterStatus;
  });

  const statusChips = activeView === 'my'
    ? ['All', ...ACTIVE_VOLUNTEER_STATUSES]
    : ['All', ...CANONICAL_TASK_STATUSES];

  const priorityColors = {
    High: 'bg-rose-100 text-rose-800 border-rose-200',
    Urgent: 'bg-rose-100 text-rose-800 border-rose-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Normal: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  const getStatusBadgeStyle = (status) => {
    const norm = normalizeTaskStatus(status);
    switch (norm) {
      case 'Completed':
      case 'Approved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Accepted':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Assigned':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Submitted for Review':
      case 'Resubmitted':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Correction Required':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Rejected':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Cancelled':
        return 'bg-slate-200 text-slate-700 border-slate-300';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  const handleQuickAction = async (tsk, nextStatus) => {
    const taskSource = tsk.source || 'tasks';
    const compositeKey = `${taskSource}-${tsk.id}`;
    setLocalError(null);
    if (typeof onClearTaskError === 'function') onClearTaskError();
    setUpdatingTaskKey(compositeKey);
    try {
      await onUpdateTaskStatus(tsk.id, nextStatus, {
        taskSource,
        source: taskSource
      });
    } catch (err) {
      setLocalError(err?.message || `Failed to move task to ${nextStatus}.`);
    } finally {
      setUpdatingTaskKey(null);
    }
  };

  const displayedError = taskActionError || localError;

  return (
    <div className="space-y-6">
      {/* Header & View / Filter Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Target className="w-5 h-5 text-blue-600" />
              <span>
                {activeView === 'my' ? 'My Active Ground Tasks' : 'All Assigned Tasks & History'} ({viewScopedTasks.length})
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Action items assigned to your verified volunteer record by Campaign Leadership
            </p>
          </div>

          {/* My Tasks vs All Tasks Switch */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold self-start">
            <button
              type="button"
              onClick={() => handleViewSwitch('my')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeView === 'my'
                  ? 'bg-blue-600 text-white shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Tasks (Active)
            </button>
            <button
              type="button"
              onClick={() => handleViewSwitch('all')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeView === 'all'
                  ? 'bg-blue-600 text-white shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Tasks (History)
            </button>
          </div>
        </div>

        {/* Canonical Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs font-bold">
          {statusChips.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filterStatus === st
                  ? 'bg-white text-blue-600 shadow-xs font-extrabold border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Error Banner */}
      {displayedError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{displayedError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              if (typeof onClearTaskError === 'function') onClearTaskError();
            }}
            className="p-1 text-rose-600 hover:bg-rose-100 rounded-lg cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tasks Grid */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
          <p className="font-bold text-slate-700 text-sm">No tasks matching filter '{filterStatus}' in {activeView === 'my' ? 'My Tasks' : 'All Tasks'}</p>
          <p>Action items assigned directly to your verified account will appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map((tsk) => {
            const taskSource = tsk.source || 'tasks';
            const compositeKey = `${taskSource}-${tsk.id}`;
            const canonicalStatus = normalizeTaskStatus(tsk.myAssignment?.status || tsk.status) || 'Pending';
            const overdue = Boolean(tsk.isOverdue) || isTaskOverdue({ ...tsk, status: canonicalStatus });
            const canAccept = (canonicalStatus === 'Pending' || canonicalStatus === 'Assigned') &&
              canTransitionTaskStatus(canonicalStatus, 'Accepted', 'volunteer');
            const canStart = canonicalStatus !== 'In Progress' &&
              canTransitionTaskStatus(canonicalStatus, 'In Progress', 'volunteer');
            const canSubmitOrResubmit = canTransitionTaskStatus(canonicalStatus, 'Submitted for Review', 'volunteer') ||
              canTransitionTaskStatus(canonicalStatus, 'Resubmitted', 'volunteer');
            const isUpdating = updatingTaskKey === compositeKey;
            const scopeLabel = tsk.myAssignment?.operationalScope || tsk.operationalScope || tsk.location || 'Assigned Territory';
            const assignedAtLabel = tsk.myAssignment?.assignedAt
              ? new Date(tsk.myAssignment.assignedAt).toLocaleDateString()
              : null;
            const assigningAuthority = tsk.myAssignment?.assignedByName || tsk.assignedByName || tsk.assigningAuthority || null;
            const parentMandateTitle = tsk.parentMandateTitle || null;
            const measurableTarget = tsk.measurableTarget ||
              ((tsk.targetHouseholds || tsk.targetMetric || tsk.totalDoors)
                ? `${tsk.targetHouseholds || tsk.targetMetric || tsk.totalDoors} target units`
                : null);
            const reviewFeedback = tsk.reviewNotes || tsk.myAssignment?.reviewNotes || null;
            const personalNotes = tsk.myAssignment?.completionNotes || tsk.notes || tsk.submissionNotes;

            return (
              <div
                key={compositeKey}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs hover:border-blue-200 transition-all space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${priorityColors[tsk.priority] || priorityColors.Normal}`}>
                        {tsk.priority || 'Normal'} Priority
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        {taskSource === 'scoped_tasks' ? 'CM Scoped Task' : 'Ground Task'}
                      </span>
                      {parentMandateTitle && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                          <GitBranch className="w-2.5 h-2.5" />
                          <span>Mandate: {parentMandateTitle}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {overdue && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-rose-600 text-white">
                          Overdue
                        </span>
                      )}
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md border ${getStatusBadgeStyle(canonicalStatus)}`}>
                        {canonicalStatus}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-black text-slate-900">{tsk.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {tsk.description}
                  </p>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center space-x-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{scopeLabel}</span>
                      </div>
                      {assigningAuthority && (
                        <span className="text-[10px] font-bold text-slate-600 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-blue-600" />
                          <span>By {assigningAuthority}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{tsk.time || tsk.deadline || 'Scheduled'}</span>
                      </div>
                      {assignedAtLabel && (
                        <span className="text-[10px] font-semibold text-slate-500">
                          Assigned {assignedAtLabel}
                        </span>
                      )}
                    </div>

                    {(measurableTarget || tsk.evidenceRequirements) && (
                      <div className="pt-1 border-t border-slate-200/70 space-y-0.5 text-[11px]">
                        {measurableTarget && (
                          <div className="text-slate-700">
                            <span className="font-bold">Target:</span> {measurableTarget}
                          </div>
                        )}
                        {tsk.evidenceRequirements && (
                          <div className="text-slate-600 flex items-start gap-1">
                            <FileCheck2 className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />
                            <span><strong>Evidence:</strong> {tsk.evidenceRequirements}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {reviewFeedback && (
                    <div className={`p-2.5 rounded-xl border text-[11px] ${
                      canonicalStatus === 'Correction Required'
                        ? 'bg-orange-50 border-orange-200 text-orange-900'
                        : 'bg-blue-50 border-blue-200 text-blue-900'
                    }`}>
                      <strong>Review Note:</strong> {reviewFeedback}
                    </div>
                  )}

                  {personalNotes && (
                    <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-100 text-[11px] text-emerald-800">
                      <strong>My Notes:</strong> {personalNotes}
                    </div>
                  )}
                </div>

                {/* Actions & Lifecycle bar */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="text-slate-500 font-medium">Lifecycle:</span>
                    <span className="font-bold text-slate-700 truncate">Accepted → In Progress → Submitted for Review</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTaskModal(tsk)}
                      className="flex-1 min-w-[120px] py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <span>{canStart || canSubmitOrResubmit ? 'Update / Evidence' : 'View Details'}</span>
                      <span>→</span>
                    </button>

                    {canAccept && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleQuickAction(tsk, 'Accepted')}
                        className="py-2 px-3 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isUpdating ? 'Saving...' : 'Accept'}</span>
                      </button>
                    )}

                    {canStart ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleQuickAction(tsk, 'In Progress')}
                        className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{isUpdating ? 'Starting...' : 'Start Work'}</span>
                      </button>
                    ) : canSubmitOrResubmit ? (
                      <button
                        type="button"
                        onClick={() => onOpenTaskModal(tsk)}
                        className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{canonicalStatus === 'Correction Required' ? 'Resubmit' : 'Submit Review'}</span>
                      </button>
                    ) : (
                      <div className="py-2 px-3 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center space-x-1 border border-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{canonicalStatus}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
