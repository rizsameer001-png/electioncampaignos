// src/components/volunteers/VolunteerTaskModal.jsx

import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Clock,
  MapPin,
  AlertCircle,
  X,
  ArrowRight,
  Upload,
  FileText,
  Loader2,
  Trash2,
  GitBranch,
  ShieldCheck,
  History
} from 'lucide-react';
import {
  normalizeTaskStatus,
  getAllowedNextStatuses,
  isTaskOverdue
} from '../../utils/canonicalTaskStatus.js';
import { uploadAndVerifyTaskEvidence } from '../../services/cloudinaryService.js';
import {
  submitVolunteerTask,
  fetchVolunteerTaskReviewHistory
} from '../../services/volunteerDashboardService.js';
import { isTrustedCloudinaryUrl } from '../../utils/evidenceContract.js';

export const VolunteerTaskModal = ({
  task,
  isOpen,
  onClose,
  onUpdateTaskStatus
}) => {
  const effectiveInitialStatus = normalizeTaskStatus(task?.myAssignment?.status || task?.status) || 'Pending';
  const initialNotes = task?.myAssignment?.completionNotes || task?.notes || task?.submissionNotes || '';
  const initialCovered = task?.myAssignment?.completedMetric ?? task?.completedHouseholds ?? task?.completedDoors ?? task?.completedMetric ?? 0;

  const [status, setStatus] = useState(effectiveInitialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [householdsCovered, setHouseholdsCovered] = useState(initialCovered);
  const [evidenceItems, setEvidenceItems] = useState(Array.isArray(task?.evidence) ? task.evidence : []);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (isOpen && task) {
      setStatus(normalizeTaskStatus(task.myAssignment?.status || task.status) || 'Pending');
      setNotes(task.myAssignment?.completionNotes || task.notes || task?.submissionNotes || '');
      setHouseholdsCovered(task.myAssignment?.completedMetric ?? task.completedHouseholds ?? task?.completedDoors ?? task?.completedMetric ?? 0);
      setEvidenceItems(Array.isArray(task.evidence) ? task.evidence : []);
      setError('');
      setSaving(false);
      setIsUploading(false);
      setUploadProgress(0);

      setLoadingHistory(true);
      fetchVolunteerTaskReviewHistory(task.id)
        .then((rows) => {
          if (active) setReviewHistory(Array.isArray(rows) ? rows : []);
        })
        .catch(() => {
          if (active) setReviewHistory([]);
        })
        .finally(() => {
          if (active) setLoadingHistory(false);
        });
    }
    return () => { active = false; };
  }, [isOpen, task?.id, task?.source, task?.status, task?.myAssignment?.status, task?.evidence]);

  if (!isOpen || !task) return null;

  const taskSource = task.source || 'tasks';
  const currentCanonical = normalizeTaskStatus(task.myAssignment?.status || task.status) || 'Pending';
  const rawNextOptions = getAllowedNextStatuses(currentCanonical, 'volunteer');
  const nextOptions = currentCanonical === 'Correction Required'
    ? rawNextOptions.filter((opt) => opt !== 'Submitted for Review')
    : rawNextOptions;
  const statusOptions = Array.from(new Set([currentCanonical, ...nextOptions]));
  const overdue = Boolean(task.isOverdue) || isTaskOverdue({ ...task, status: currentCanonical });
  const scopeDisplay = task.myAssignment?.operationalScope || task.operationalScope || task.location || 'Assigned Territory';
  const assignedAtDisplay = task.myAssignment?.assignedAt
    ? new Date(task.myAssignment.assignedAt).toLocaleDateString()
    : null;
  const assigningAuthority = task.myAssignment?.assignedByName || task.assignedByName || task.assigningAuthority || null;
  const reviewFeedback = task.reviewNotes || task.myAssignment?.reviewNotes || null;

  const priorityColors = {
    High: 'bg-rose-100 text-rose-800 border-rose-200',
    Urgent: 'bg-rose-100 text-rose-800 border-rose-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Normal: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  const getOptionStyle = (st, selected) => {
    if (!selected) return 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200';
    switch (st) {
      case 'Submitted for Review':
      case 'Resubmitted':
        return 'bg-purple-600 text-white border-purple-700 shadow-xs';
      case 'Accepted':
        return 'bg-cyan-600 text-white border-cyan-700 shadow-xs';
      case 'In Progress':
        return 'bg-blue-600 text-white border-blue-700 shadow-xs';
      case 'Completed':
      case 'Approved':
        return 'bg-emerald-600 text-white border-emerald-700 shadow-xs';
      case 'Correction Required':
        return 'bg-orange-600 text-white border-orange-700 shadow-xs';
      default:
        return 'bg-amber-500 text-white border-amber-600 shadow-xs';
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError('');
    setIsUploading(true);
    setUploadProgress(0);

    try {
      for (const file of files) {
        const verified = await uploadAndVerifyTaskEvidence(
          task.id,
          file,
          (pct) => {
            setUploadProgress(pct);
          },
          undefined,
          taskSource
        );
        if (verified) {
          setEvidenceItems((prev) => [...prev, verified]);
        }
      }
    } catch (err) {
      setError(err?.message || 'Failed to upload and verify evidence file.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveEvidence = (evidenceId) => {
    setEvidenceItems((prev) => prev.filter((item) => item.id !== evidenceId));
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      if (status === 'Submitted for Review' || status === 'Resubmitted') {
        const result = await submitVolunteerTask(task.id, {
          taskSource,
          completionNotes: notes,
          totalDoorsClaimed: Number(householdsCovered) || 0,
          evidenceIds: evidenceItems.map((e) => e.id)
        });
        const finalSubmittedStatus = result?.status || status;

        if (typeof onUpdateTaskStatus === 'function') {
          await onUpdateTaskStatus(task.id, finalSubmittedStatus, {
            taskSource,
            source: taskSource,
            alreadySubmitted: true,
            notes,
            completedHouseholds: Number(householdsCovered) || 0,
            evidenceIds: evidenceItems.map((e) => e.id),
            task: result?.task || result
          });
        }
      } else {
        if (typeof onUpdateTaskStatus === 'function') {
          await onUpdateTaskStatus(task.id, status, {
            taskSource,
            source: taskSource,
            notes,
            completedHouseholds: Number(householdsCovered) || 0,
            evidenceIds: evidenceItems.map((e) => e.id)
          });
        }
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to update task status on server.');
    } finally {
      setSaving(false);
    }
  };

  const isSubmitAction = status === 'Submitted for Review' || status === 'Resubmitted';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-5 relative my-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-2xl">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${priorityColors[task.priority] || priorityColors.Normal}`}>
                  {task.priority || 'Normal'} Priority
                </span>
                {overdue && (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-600 text-white">
                    Overdue
                  </span>
                )}
              </div>
              <h3 className="text-base font-black text-slate-900 mt-1">{task.title}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Task Details */}
        <div className="space-y-3.5 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                {taskSource === 'scoped_tasks' ? 'CM Scoped Assignment' : 'Campaign Ground Assignment'}
              </span>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold">
                {assignedAtDisplay && <span>Assigned {assignedAtDisplay}</span>}
                {assigningAuthority && (
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    <span>By {assigningAuthority}</span>
                  </span>
                )}
              </div>
            </div>

            {task.parentMandateTitle && (
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-800 bg-indigo-50 px-2.5 py-1.5 rounded-lg border border-indigo-200">
                <GitBranch className="w-3.5 h-3.5 shrink-0" />
                <span>Parent Candidate Mandate: {task.parentMandateTitle}</span>
              </div>
            )}

            <p className="text-slate-700 leading-relaxed font-medium">{task.description}</p>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 text-slate-600">
              <div className="flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{scopeDisplay}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-800">{task.time || task.deadline || 'Scheduled'}</span>
              </div>
            </div>

            {(task.campaignName || task.measurableTarget || task.evidenceRequirements || task.reviewRequirements) && (
              <div className="pt-2 border-t border-slate-200 space-y-1 text-[11px] text-slate-700">
                {task.campaignName && <div><strong>Campaign:</strong> {task.campaignName}</div>}
                {task.measurableTarget && <div><strong>Measurable Target:</strong> {task.measurableTarget}</div>}
                {task.evidenceRequirements && <div><strong>Evidence Required:</strong> {task.evidenceRequirements}</div>}
                {task.reviewRequirements && <div><strong>Review Criteria:</strong> {task.reviewRequirements}</div>}
              </div>
            )}
          </div>

          {reviewFeedback && (
            <div className={`p-3 rounded-xl border text-xs font-medium ${
              currentCanonical === 'Correction Required'
                ? 'bg-orange-50 border-orange-200 text-orange-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}>
              <strong className="block text-[11px] uppercase tracking-wide mb-0.5">
                Leadership Review Feedback
              </strong>
              <span>{reviewFeedback}</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl font-bold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Interactive Status Transition Lifecycle */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Task Status Lifecycle *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {statusOptions.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-2 px-2.5 rounded-xl font-black text-xs text-center transition-all border cursor-pointer ${getOptionStyle(st, status === st)}`}
                >
                  {st}
                </button>
              ))}
            </div>
            {nextOptions.length === 0 && (
              <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                Task is currently <strong>{currentCanonical}</strong>. No further volunteer status transitions are available until reviewed by campaign leadership.
              </p>
            )}
          </div>

          {/* Progress / Households if applicable */}
          {(task.targetHouseholds || task.targetMetric || task.totalDoors) && (
            <div>
              <div className="flex justify-between font-bold text-slate-700 mb-1">
                <span>Households / Units Covered:</span>
                <span className="text-blue-600">{householdsCovered} / {task.targetHouseholds || task.targetMetric || task.totalDoors}</span>
              </div>
              <input
                type="number"
                min="0"
                max={task.targetHouseholds || task.targetMetric || task.totalDoors || 10000}
                value={householdsCovered}
                onChange={(e) => setHouseholdsCovered(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
          )}

          {/* Cloudinary Evidence Management Section */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700 flex items-center space-x-1.5">
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                <span>Field Evidence & Sign-Off (.jpg, .png, .pdf)</span>
              </label>
              <span className="text-[10px] font-semibold text-slate-400">Cloudinary Secure Sync</span>
            </div>

            <div className="flex items-center space-x-2">
              <label className="flex-1 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl p-3 text-center cursor-pointer transition-colors block">
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
                <div className="flex items-center justify-center space-x-2 text-slate-600 font-bold">
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                      <span>Uploading ({uploadProgress}%)...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-blue-600" />
                      <span>Click to Upload Evidence Photos or PDFs</span>
                    </>
                  )}
                </div>
              </label>
            </div>

            {evidenceItems.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {evidenceItems.map((ev) => {
                  const secureUrl = ev.secureUrl || '';
                  const trustedUrl = isTrustedCloudinaryUrl(secureUrl) ? secureUrl : null;
                  const isPdf = ev.resourceType === 'raw' || ev.format === 'pdf' || secureUrl.toLowerCase().endsWith('.pdf');
                  return (
                    <div key={ev.id} className="relative group bg-slate-50 p-2 rounded-xl border border-slate-200 flex flex-col items-center justify-between space-y-1">
                      {!trustedUrl ? (
                        <div className="w-full h-16 bg-amber-50 text-amber-700 rounded-lg flex flex-col items-center justify-center font-bold text-[10px] border border-amber-200 text-center px-1">
                          <AlertCircle className="w-4 h-4 mb-0.5" />
                          <span>Untrusted URL</span>
                        </div>
                      ) : isPdf ? (
                        <a
                          href={trustedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-16 bg-red-50 text-red-600 rounded-lg flex flex-col items-center justify-center font-black text-[10px] hover:bg-red-100 transition-colors"
                        >
                          <FileText className="w-6 h-6 mb-0.5" />
                          <span>PDF DOCUMENT</span>
                        </a>
                      ) : (
                        <a
                          href={trustedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full block"
                        >
                          <img
                            src={trustedUrl}
                            alt={ev.originalFilename || 'Evidence'}
                            className="w-full h-16 object-cover rounded-lg border border-slate-200"
                          />
                        </a>
                      )}
                      <div className="w-full flex items-center justify-between text-[10px] text-slate-600 px-1">
                        <span className="truncate max-w-[80px] font-medium">{ev.originalFilename || 'Evidence'}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveEvidence(ev.id)}
                          className="text-rose-500 hover:text-rose-700 p-0.5 rounded cursor-pointer"
                          title="Remove evidence"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Field Notes */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Field Notes / Submission Summary *
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize ground execution, voter outreach outcomes, or resolution steps..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          {/* Review & Audit History */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-slate-500" />
                <span>Task Review & Audit Trail</span>
              </span>
              {loadingHistory && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
            </div>
            {reviewHistory.length === 0 ? (
              <p className="text-[11px] text-slate-400">No review actions recorded yet.</p>
            ) : (
              <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                {reviewHistory.map((item, idx) => (
                  <div key={item.id || idx} className="p-2 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] flex flex-col gap-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{item.action || item.status || 'Update'}</span>
                      <span className="text-[10px] text-slate-400">
                        {item.createdAt || item.created_at ? new Date(item.createdAt || item.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                    {(item.actorName || item.actor_name) && (
                      <span className="text-[10px] text-slate-500">By {item.actorName || item.actor_name}</span>
                    )}
                    {(item.notes || item.comment) && (
                      <span className="text-slate-700">{item.notes || item.comment}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={saving || isUploading}
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || isUploading || (nextOptions.length === 0 && notes === initialNotes && Number(householdsCovered) === Number(initialCovered))}
            onClick={handleSave}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold rounded-xl shadow-xs transition-all text-xs flex items-center space-x-1.5 cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {saving
                ? 'Saving...'
                : status === 'Resubmitted'
                  ? 'Resubmit for Review'
                  : isSubmitAction
                    ? 'Submit for Review'
                    : 'Update Task'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
