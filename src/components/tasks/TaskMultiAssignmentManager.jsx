import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  UserPlus,
  RefreshCw,
  Trash2,
  History,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Loader2,
  ShieldCheck,
  RotateCcw,
  Send,
  Play
} from 'lucide-react';
import {
  getTaskAssignments,
  getEligibleVolunteersForTask,
  assignVolunteersToTask,
  reassignTaskVolunteer,
  cancelTaskAssignment,
  updateTaskAssignmentStatus
} from '../../services/volunteerTaskService.js';
import {
  normalizeTaskStatus,
  canTransitionTaskStatus,
  normalizeActorRole
} from '../../utils/canonicalTaskStatus.js';

const getStatusBadgeClasses = (status) => {
  const norm = normalizeTaskStatus(status) || status;
  switch (norm) {
    case 'Completed':
    case 'Approved':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Submitted for Review':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'In Progress':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Assigned':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Correction Required':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Rejected':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'Reassigned':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Cancelled':
      return 'bg-slate-200 text-slate-700 border-slate-300';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const TaskMultiAssignmentManager = ({
  task,
  taskSource,
  actorRole = 'candidate',
  onUpdated,
  onClose,
  mode = 'modal'
}) => {
  const effectiveSource = taskSource || task?.source || task?.taskSource || 'tasks';
  const normalizedRole = normalizeActorRole(actorRole || 'candidate');
  const canFinalize = ['candidate', 'admin', 'super_admin'].includes(normalizedRole);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [eligibleVolunteers, setEligibleVolunteers] = useState([]);

  // Add volunteers state
  const [volSearch, setVolSearch] = useState('');
  const [selectedVolIds, setSelectedVolIds] = useState([]);
  const [assignNotes, setAssignNotes] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Per-row inline action state
  const [reassignRowId, setReassignRowId] = useState(null);
  const [reassignTargetVolId, setReassignTargetVolId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [cancelRowId, setCancelRowId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [correctionRowId, setCorrectionRowId] = useState(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [busyAssignmentId, setBusyAssignmentId] = useState(null);
  const [showInactiveRows, setShowInactiveRows] = useState(false);

  const loadAll = useCallback(async () => {
    if (!task?.id) return;
    setLoading(true);
    setError('');
    try {
      const [asgRes, eligRes] = await Promise.allSettled([
        getTaskAssignments(task.id, effectiveSource),
        getEligibleVolunteersForTask({ taskId: task.id, taskSource: effectiveSource })
      ]);

      if (asgRes.status === 'fulfilled') {
        const data = asgRes.value;
        setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
        setSummary(data.summary || null);
        setHistory(Array.isArray(data.history) ? data.history : []);
      } else {
        throw asgRes.reason;
      }

      if (eligRes.status === 'fulfilled') {
        setEligibleVolunteers(Array.isArray(eligRes.value) ? eligRes.value : []);
      } else {
        setEligibleVolunteers([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load volunteer assignment roster.');
    } finally {
      setLoading(false);
    }
  }, [task?.id, effectiveSource]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeAssignments = useMemo(
    () => assignments.filter((a) => a.isActive !== false && !['Reassigned', 'Cancelled'].includes(a.status)),
    [assignments]
  );

  const inactiveAssignments = useMemo(
    () => assignments.filter((a) => a.isActive === false || ['Reassigned', 'Cancelled'].includes(a.status)),
    [assignments]
  );

  const activeVolKeySet = useMemo(() => {
    const keys = new Set();
    for (const a of activeAssignments) {
      if (a.volunteerId) keys.add(String(a.volunteerId));
      if (a.scopedMemberId) keys.add(String(a.scopedMemberId));
      if (a.volunteerEmail) keys.add(String(a.volunteerEmail).toLowerCase().trim());
    }
    return keys;
  }, [activeAssignments]);

  const unassignedEligible = useMemo(() => {
    return eligibleVolunteers.filter((v) => {
      if (v.currentlyAssigned) return false;
      const vid = String(v.volunteerId || v.id || '');
      const smid = String(v.scopedMemberId || '');
      const em = String(v.email || '').toLowerCase().trim();
      if (vid && activeVolKeySet.has(vid)) return false;
      if (smid && activeVolKeySet.has(smid)) return false;
      if (em && activeVolKeySet.has(em)) return false;
      return true;
    });
  }, [eligibleVolunteers, activeVolKeySet]);

  const filteredUnassigned = useMemo(() => {
    const q = volSearch.trim().toLowerCase();
    if (!q) return unassignedEligible;
    return unassignedEligible.filter((v) =>
      String(v.name || '').toLowerCase().includes(q) ||
      String(v.role || '').toLowerCase().includes(q) ||
      String(v.ward || '').toLowerCase().includes(q) ||
      String(v.booth || '').toLowerCase().includes(q) ||
      String(v.operationalScope || '').toLowerCase().includes(q)
    );
  }, [unassignedEligible, volSearch]);

  const toggleVolSelection = (volId) => {
    const key = String(volId);
    setSelectedVolIds((prev) =>
      prev.includes(key) ? prev.filter((id) => id !== key) : [...prev, key]
    );
  };

  const handleAssignSelected = async () => {
    if (selectedVolIds.length === 0) return;
    setError('');
    setActionNotice('');
    setIsAssigning(true);
    try {
      const res = await assignVolunteersToTask(task.id, {
        taskSource: effectiveSource,
        volunteerIds: selectedVolIds,
        notes: assignNotes.trim()
      });
      const addedCount = Array.isArray(res.createdAssignments) ? res.createdAssignments.length : selectedVolIds.length;
      setSelectedVolIds([]);
      setAssignNotes('');
      setActionNotice(`Assigned ${addedCount} volunteer${addedCount === 1 ? '' : 's'} to this task.`);
      await loadAll();
      if (typeof onUpdated === 'function') await onUpdated();
    } catch (err) {
      setError(err?.message || 'Failed to assign selected volunteers.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleConfirmReassign = async (asg) => {
    if (!reassignTargetVolId) {
      setError('Select a replacement volunteer before confirming reassignment.');
      return;
    }
    if (!reassignReason.trim()) {
      setError('Please enter a reason for reassignment (recorded in audit history).');
      return;
    }
    setError('');
    setActionNotice('');
    setBusyAssignmentId(asg.id);
    try {
      await reassignTaskVolunteer(task.id, asg.id, {
        taskSource: effectiveSource,
        newVolunteerId: reassignTargetVolId,
        reason: reassignReason.trim()
      });
      setReassignRowId(null);
      setReassignTargetVolId('');
      setReassignReason('');
      setActionNotice(`Reassigned ${asg.volunteerName} cleanly and logged history.`);
      await loadAll();
      if (typeof onUpdated === 'function') await onUpdated();
    } catch (err) {
      setError(err?.message || 'Failed to reassign volunteer.');
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const handleConfirmCancel = async (asg) => {
    const cleanCancelReason = cancelReason.trim();
    if (!cleanCancelReason) {
      setError('Please enter a mandatory reason for removing this volunteer assignment (recorded in audit history).');
      return;
    }
    setError('');
    setActionNotice('');
    setBusyAssignmentId(asg.id);
    try {
      await cancelTaskAssignment(task.id, asg.id, {
        taskSource: effectiveSource,
        reason: cleanCancelReason
      });
      setCancelRowId(null);
      setCancelReason('');
      setActionNotice(`Removed ${asg.volunteerName} from active task assignments.`);
      await loadAll();
      if (typeof onUpdated === 'function') await onUpdated();
    } catch (err) {
      setError(err?.message || 'Failed to remove volunteer assignment.');
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const handleRowStatusUpdate = async (asg, nextStatus, reasonText = '') => {
    setError('');
    setActionNotice('');
    setBusyAssignmentId(asg.id);
    try {
      await updateTaskAssignmentStatus(task.id, asg.id, {
        taskSource: effectiveSource,
        status: nextStatus,
        notes: reasonText
      });
      setCorrectionRowId(null);
      setCorrectionReason('');
      setActionNotice(`Updated ${asg.volunteerName} to ${nextStatus}.`);
      await loadAll();
      if (typeof onUpdated === 'function') await onUpdated();
    } catch (err) {
      setError(err?.message || `Failed to update status to ${nextStatus}.`);
    } finally {
      setBusyAssignmentId(null);
    }
  };

  const progressPct = summary?.derivedProgressPct ?? 0;

  const content = (
    <div className="space-y-5 text-xs">
      {/* Summary Strip */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Multi-Volunteer Assignment Roster ({effectiveSource === 'scoped_tasks' ? 'CM Delegated Task' : 'Ground Action'})
            </div>
            <h4 className="text-sm font-black text-slate-900 mt-0.5">{task?.title}</h4>
          </div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 font-black text-[11px] tabular-nums">
              {summary?.activeCount ?? activeAssignments.length} Active
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-black text-[11px] tabular-nums">
              {summary?.completedCount ?? 0} Completed
            </span>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 cursor-pointer"
              title="Refresh assignment roster"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Derived Rollup Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-600">
              Derived Assignment Progress
              {summary?.derivedTaskStatus ? (
                <span className="ml-2 text-slate-500 font-semibold">
                  (Derived Status: <strong className="text-slate-800">{summary.derivedTaskStatus}</strong>)
                </span>
              ) : null}
            </span>
            <span className="font-black text-slate-900 tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progressPct >= 100 ? 'bg-emerald-600' : progressPct >= 50 ? 'bg-blue-600' : 'bg-indigo-600'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {summary && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1 text-center">
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-slate-500 font-bold">Assigned</div>
              <div className="font-black text-slate-900 text-sm tabular-nums">{summary.pendingOrAssignedCount}</div>
            </div>
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-blue-600 font-bold">In Progress</div>
              <div className="font-black text-blue-700 text-sm tabular-nums">{summary.inProgressCount}</div>
            </div>
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-purple-600 font-bold">In Review</div>
              <div className="font-black text-purple-700 text-sm tabular-nums">{summary.submittedCount}</div>
            </div>
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-orange-600 font-bold">Correction</div>
              <div className="font-black text-orange-700 text-sm tabular-nums">{summary.correctionCount}</div>
            </div>
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-emerald-600 font-bold">Done</div>
              <div className="font-black text-emerald-700 text-sm tabular-nums">{summary.completedCount}</div>
            </div>
            <div className="bg-white p-2 rounded-xl border border-slate-200">
              <div className="text-[10px] text-amber-600 font-bold">Reassigned</div>
              <div className="font-black text-amber-700 text-sm tabular-nums">{summary.reassignedCount}</div>
            </div>
          </div>
        )}
      </div>

      {/* Inline Feedback Banners */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-bold flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button type="button" onClick={() => setActionNotice('')} className="p-1 text-emerald-600 hover:text-emerald-800 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Assigned Volunteers List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h5 className="font-black text-slate-900 flex items-center space-x-1.5">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Active Assigned Volunteers ({activeAssignments.length})</span>
          </h5>
          {inactiveAssignments.length > 0 && (
            <button
              type="button"
              onClick={() => setShowInactiveRows((v) => !v)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {showInactiveRows ? 'Hide' : 'Show'} Reassigned / Cancelled ({inactiveAssignments.length})
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center space-x-2 text-slate-500 font-bold">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading volunteer assignments from PostgreSQL...</span>
          </div>
        ) : activeAssignments.length === 0 ? (
          <div className="p-5 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">No active volunteer assignment rows recorded yet.</p>
            <p className="text-[11px]">
              {task?.assignedToName && task.assignedToName !== 'Unassigned'
                ? `Legacy assignee label on task: "${task.assignedToName}". Add verified volunteers below to track individual progress and history.`
                : 'Select one or more verified volunteers below to assign them to this task.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeAssignments.map((asg) => {
              const normStatus = normalizeTaskStatus(asg.status) || asg.status;
              const isBusy = busyAssignmentId === asg.id;
              const canApprove = canFinalize && canTransitionTaskStatus(normStatus, 'Completed', normalizedRole);
              const canSendBack = canTransitionTaskStatus(normStatus, 'Correction Required', normalizedRole);
              const canStart = canTransitionTaskStatus(normStatus, 'In Progress', normalizedRole);
              const canSubmit = canTransitionTaskStatus(normStatus, 'Submitted for Review', normalizedRole);

              return (
                <div
                  key={asg.id}
                  className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2.5 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-black text-slate-900 text-sm">{asg.volunteerName}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadgeClasses(normStatus)}`}>
                          {normStatus}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700">{asg.volunteerRole}</span>
                        {(asg.volunteerWard || asg.volunteerBooth || asg.operationalScope) && (
                          <>
                            <span>•</span>
                            <span className="flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{asg.operationalScope || [asg.volunteerWard, asg.volunteerBooth].filter(Boolean).join(' / ')}</span>
                            </span>
                          </>
                        )}
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>Assigned {formatDateTime(asg.assignedAt)}</span>
                        </span>
                      </div>
                      {asg.completionNotes && (
                        <div className="text-[11px] text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 mt-1">
                          <strong>Notes:</strong> {asg.completionNotes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {canStart && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRowStatusUpdate(asg, 'In Progress')}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Start</span>
                        </button>
                      )}
                      {canSubmit && normalizedRole === 'campaign_manager' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRowStatusUpdate(asg, 'Submitted for Review')}
                          className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Submit</span>
                        </button>
                      )}
                      {canApprove && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRowStatusUpdate(asg, 'Completed', 'Approved & verified by supervisor')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Approve</span>
                        </button>
                      )}
                      {canSendBack && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setCorrectionRowId(correctionRowId === asg.id ? null : asg.id);
                            setReassignRowId(null);
                            setCancelRowId(null);
                          }}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Correction</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setReassignRowId(reassignRowId === asg.id ? null : asg.id);
                          setCancelRowId(null);
                          setCorrectionRowId(null);
                          setReassignTargetVolId('');
                          setReassignReason('');
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reassign</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setCancelRowId(cancelRowId === asg.id ? null : asg.id);
                          setReassignRowId(null);
                          setCorrectionRowId(null);
                          setCancelReason('');
                        }}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold text-[11px] flex items-center space-x-1 cursor-pointer"
                        title="Cancel / remove this volunteer's assignment"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Correction Form */}
                  {correctionRowId === asg.id && (
                    <div className="p-3 bg-orange-50/70 border border-orange-200 rounded-xl space-y-2">
                      <div className="font-bold text-orange-900">Request Correction for {asg.volunteerName}</div>
                      <input
                        type="text"
                        value={correctionReason}
                        onChange={(e) => setCorrectionReason(e.target.value)}
                        placeholder="Mandatory correction instructions for this volunteer..."
                        className="w-full px-3 py-2 bg-white border border-orange-200 rounded-lg outline-none focus:ring-2 focus:ring-orange-400"
                      />
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setCorrectionRowId(null)}
                          className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || !correctionReason.trim()}
                          onClick={() => handleRowStatusUpdate(asg, 'Correction Required', correctionReason.trim())}
                          className="px-3 py-1 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-lg font-bold cursor-pointer"
                        >
                          Confirm Correction
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Reassign Form */}
                  {reassignRowId === asg.id && (
                    <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl space-y-2">
                      <div className="font-bold text-blue-950">
                        Reassign {asg.volunteerName} to Another Eligible Volunteer
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={reassignTargetVolId}
                          onChange={(e) => setReassignTargetVolId(e.target.value)}
                          className="px-3 py-2 bg-white border border-blue-200 rounded-lg font-bold text-slate-900 outline-none"
                        >
                          <option value="">-- Select Replacement Volunteer --</option>
                          {unassignedEligible.map((v) => (
                            <option key={v.volunteerId} value={v.volunteerId}>
                              {v.name} ({v.role}{v.ward ? ` • ${v.ward}` : ''})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={reassignReason}
                          onChange={(e) => setReassignReason(e.target.value)}
                          placeholder="Reason for reassignment (required)..."
                          className="px-3 py-2 bg-white border border-blue-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      {!reassignReason.trim() && (
                        <div className="text-[11px] font-semibold text-blue-800">
                          A reassignment reason is required for the assignment audit log.
                        </div>
                      )}
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setReassignRowId(null)}
                          className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || !reassignTargetVolId || !reassignReason.trim()}
                          onClick={() => handleConfirmReassign(asg)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-bold cursor-pointer flex items-center space-x-1"
                        >
                          {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>Confirm Reassign</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Remove / Cancel Confirmation */}
                  {cancelRowId === asg.id && (
                    <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-2">
                      <div className="font-bold text-rose-900">
                        Remove {asg.volunteerName} from this task? Their access will be revoked immediately while preserving history.
                      </div>
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Reason for removal (required)..."
                        className="w-full px-3 py-2 bg-white border border-rose-200 rounded-lg outline-none focus:ring-2 focus:ring-rose-400"
                      />
                      {!cancelReason.trim() && (
                        <div className="text-[11px] font-semibold text-rose-800">
                          A cancellation reason is required for the assignment audit log.
                        </div>
                      )}
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setCancelRowId(null)}
                          className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 cursor-pointer"
                        >
                          Keep Assigned
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || !cancelReason.trim()}
                          onClick={() => handleConfirmCancel(asg)}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg font-bold cursor-pointer flex items-center space-x-1"
                        >
                          {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>Confirm Remove</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Historical Inactive Rows (Reassigned / Cancelled) */}
        {showInactiveRows && inactiveAssignments.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[10px] font-bold uppercase text-slate-400">
              Previous / Inactive Assignments
            </div>
            {inactiveAssignments.map((asg) => (
              <div
                key={asg.id}
                className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-[11px] text-slate-600"
              >
                <div>
                  <span className="font-bold text-slate-800">{asg.volunteerName}</span>
                  <span className="ml-2 text-slate-500">({asg.volunteerRole})</span>
                </div>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadgeClasses(asg.status)}`}>
                  {asg.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Multiple Volunteers Section */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h5 className="font-black text-slate-900 flex items-center space-x-1.5">
            <UserPlus className="w-4 h-4 text-indigo-600" />
            <span>Add Volunteers to Task ({unassignedEligible.length} Eligible Available)</span>
          </h5>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={volSearch}
              onChange={(e) => setVolSearch(e.target.value)}
              placeholder="Search name, ward, booth..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {selectedVolIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {selectedVolIds.map((vid) => {
              const vObj = unassignedEligible.find((v) => String(v.volunteerId) === vid);
              return (
                <span
                  key={vid}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 bg-indigo-100 text-indigo-900 rounded-lg font-bold text-[11px]"
                >
                  <span>{vObj?.name || vid}</span>
                  <button
                    type="button"
                    onClick={() => toggleVolSelection(vid)}
                    className="text-indigo-700 hover:text-indigo-950 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {filteredUnassigned.length === 0 ? (
          <div className="p-3 bg-white rounded-xl border border-slate-200 text-slate-500 text-center">
            {unassignedEligible.length === 0
              ? 'All eligible volunteers in this candidate/manager scope are already assigned.'
              : 'No unassigned eligible volunteers match your search filter.'}
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
            {filteredUnassigned.map((vol) => {
              const vid = String(vol.volunteerId);
              const checked = selectedVolIds.includes(vid);
              return (
                <label
                  key={vid}
                  className={`p-2.5 rounded-xl border flex items-start space-x-2.5 cursor-pointer transition-all ${
                    checked
                      ? 'bg-indigo-50 border-indigo-400 ring-1 ring-indigo-300'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleVolSelection(vid)}
                    className="mt-0.5 rounded text-indigo-600 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{vol.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {vol.role} {vol.ward || vol.booth ? `• ${vol.operationalScope || vol.ward || vol.booth}` : ''}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        {unassignedEligible.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Optional assignment instructions or briefing notes..."
              className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              disabled={isAssigning || selectedVolIds.length === 0}
              onClick={handleAssignSelected}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer shrink-0"
            >
              {isAssigning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>
                {isAssigning
                  ? 'Assigning...'
                  : `Assign Selected (${selectedVolIds.length})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Append-Only Assignment & Reassignment History */}
      <div className="space-y-2 pt-2 border-t border-slate-200">
        <h5 className="font-black text-slate-900 flex items-center space-x-1.5">
          <History className="w-4 h-4 text-slate-600" />
          <span>Assignment & Reassignment Audit History ({history.length})</span>
        </h5>

        {history.length === 0 ? (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
            No assignment history events recorded for this task yet.
          </div>
        ) : (
          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
            {history.map((h) => (
              <div
                key={h.id}
                className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="px-1.5 py-0.5 bg-slate-200 text-slate-800 rounded font-black text-[9px] uppercase">
                      {h.action}
                    </span>
                    {h.previousVolunteerName && h.newVolunteerName ? (
                      <span className="font-bold text-slate-800 inline-flex items-center space-x-1">
                        <span>{h.previousVolunteerName}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span>{h.newVolunteerName}</span>
                      </span>
                    ) : (
                      <span className="font-bold text-slate-800">
                        {h.newVolunteerName || h.previousVolunteerName || 'Volunteer'}
                      </span>
                    )}
                    {h.previousStatus && h.newStatus && h.previousStatus !== h.newStatus && (
                      <span className="text-slate-500">
                        ({h.previousStatus} → <strong>{h.newStatus}</strong>)
                      </span>
                    )}
                  </div>
                  {h.reason && (
                    <div className="text-slate-600">Reason: {h.reason}</div>
                  )}
                </div>
                <div className="text-right text-[10px] text-slate-400 shrink-0">
                  <div>{h.actorName || h.actorRole || 'System'}</div>
                  <div>{formatDateTime(h.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (mode === 'embedded') {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center space-x-2.5">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Volunteer Assignments, Reassignment & Audit Log
              </h3>
              <p className="text-xs text-slate-500">
                Manage individual volunteer slots, track per-volunteer completion, and inspect reassignment history
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {content}
        </div>
      </div>
    </div>
  );
};

export default TaskMultiAssignmentManager;
