import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  AlertCircle,
  Plus,
  Search,
  User,
  MapPin,
  Calendar,
  DoorOpen,
  ClipboardList,
  RotateCcw,
  X,
  Send,
  Play,
  Loader2,
  Paperclip,
  FileText,
  ExternalLink,
  Users,
  CheckCircle2,
  MessageSquare,
  GitBranch,
  ChevronDown,
  ChevronUp,
  Shield
} from 'lucide-react';
import {
  normalizeTaskStatus,
  canTransitionTaskStatus,
  isTaskOverdue
} from '../../utils/canonicalTaskStatus.js';
import { isTrustedCloudinaryUrl } from '../../utils/evidenceContract.js';
import { TaskMultiAssignmentManager } from '../tasks/TaskMultiAssignmentManager.jsx';
import {
  acknowledgeMandateApi,
  requestMandateClarificationApi,
  createChildExecutionTaskApi,
  reviewChildExecutionTaskApi,
  submitConsolidatedMandateApi
} from '../../services/campaignManagerService.js';
import { getEligibleVolunteersForTask } from '../../services/volunteerTaskService.js';

export const CampaignManagerTasksView = ({
  tasks = [],
  team = [],
  activeAssignment,
  onUpdateTask,
  onCreateTask,
  onRefreshTasks
}) => {
  const [viewMode, setViewMode] = useState('mandates'); // 'mandates' | 'child_tasks'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMandates, setExpandedMandates] = useState({});
  const [actionBanner, setActionBanner] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyMandateId, setBusyMandateId] = useState(null);

  // Operational Transition Modal (legacy / direct scoped task transition)
  const [selectedTaskForReview, setSelectedTaskForReview] = useState(null);
  const [managingTask, setManagingTask] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewError, setReviewError] = useState(null);
  const [isUpdatingTask, setIsUpdatingTask] = useState(false);

  // Create direct scoped task modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [taskCreateError, setTaskCreateError] = useState(null);
  const [memberSearch, setMemberSearch] = useState('');

  // Clarification / Change Request Modal
  const [clarificationMandate, setClarificationMandate] = useState(null);
  const [clarificationNotes, setClarificationNotes] = useState('');
  const [reqDeadline, setReqDeadline] = useState('');
  const [reqTarget, setReqTarget] = useState('');
  const [reqScope, setReqScope] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [isSubmittingClarification, setIsSubmittingClarification] = useState(false);

  // Child Volunteer Execution Task Breakdown Modal
  const [breakdownMandate, setBreakdownMandate] = useState(null);
  const [eligibleVolunteers, setEligibleVolunteers] = useState([]);
  const [loadingEligibleVols, setLoadingEligibleVols] = useState(false);
  const [childVolSearch, setChildVolSearch] = useState('');
  const [childForm, setChildForm] = useState({
    title: '',
    description: '',
    priority: 'high',
    dueDate: '',
    ward: '',
    boothCode: '',
    measurableTarget: '',
    evidenceRequirements: '',
    reviewRequirements: '',
    volunteerIds: []
  });
  const [isCreatingChild, setIsCreatingChild] = useState(false);

  // Child Task Verification / Correction Modal
  const [reviewingChild, setReviewingChild] = useState(null); // { parentMandate, child }
  const [childReviewComments, setChildReviewComments] = useState('');
  const [isSubmittingChildReview, setIsSubmittingChildReview] = useState(false);

  // Consolidated Mandate Submission Modal
  const [consolidateMandate, setConsolidateMandate] = useState(null);
  const [consolidatedReport, setConsolidatedReport] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [isSubmittingConsolidation, setIsSubmittingConsolidation] = useState(false);

  // New direct task form state
  const [newTask, setNewTask] = useState({
    title: '',
    area: '',
    assignedToId: '',
    volunteerIds: [],
    priority: 'High',
    deadline: '',
    targetDoors: 100,
    notes: ''
  });

  useEffect(() => {
    if (Array.isArray(team) && team.length > 0) {
      const validIds = new Set(team.map((m) => String(m.id || m.memberId || m.member_id)));
      const filteredIds = (newTask.volunteerIds || []).filter((id) => validIds.has(String(id)));
      const fallbackId = String(team[0].id || team[0].memberId || team[0].member_id || '');
      const nextIds = filteredIds.length > 0 ? filteredIds : (fallbackId ? [fallbackId] : []);
      setNewTask((prev) => ({
        ...prev,
        assignedToId: nextIds[0] || '',
        volunteerIds: nextIds
      }));
    } else {
      setNewTask((prev) => ({ ...prev, assignedToId: '', volunteerIds: [] }));
    }
  }, [team, activeAssignment?.id, activeAssignment?.candidateId]);

  const loadEligibleForBreakdown = async (mandate) => {
    setLoadingEligibleVols(true);
    try {
      const list = await getEligibleVolunteersForTask({
        candidateId: mandate?.candidateId || activeAssignment?.candidateId || null,
        assignmentId: mandate?.assignmentId || activeAssignment?.id || null
      });
      if (Array.isArray(list) && list.length > 0) {
        setEligibleVolunteers(list);
      } else {
        setEligibleVolunteers(team || []);
      }
    } catch (_) {
      setEligibleVolunteers(team || []);
    } finally {
      setLoadingEligibleVols(false);
    }
  };

  const openBreakdownModal = (mandate) => {
    setActionError(null);
    setBreakdownMandate(mandate);
    setChildVolSearch('');
    setChildForm({
      title: `${mandate.title} — Field Execution`,
      description: mandate.instructions || mandate.description || '',
      priority: String(mandate.priority || 'high').toLowerCase(),
      dueDate: mandate.dueDate ? new Date(mandate.dueDate).toISOString().split('T')[0] : '',
      ward: '',
      boothCode: '',
      measurableTarget: mandate.measurableTarget || '',
      evidenceRequirements: mandate.evidenceRequirements || '',
      reviewRequirements: mandate.reviewRequirements || '',
      volunteerIds: []
    });
    loadEligibleForBreakdown(mandate);
  };

  const handleAcknowledgeMandate = async (mandate) => {
    setActionError(null);
    setActionBanner(null);
    setBusyMandateId(mandate.id);
    try {
      await acknowledgeMandateApi(mandate.id);
      setActionBanner(`Mandate "${mandate.title}" accepted and acknowledged.`);
      if (typeof onRefreshTasks === 'function') await onRefreshTasks();
    } catch (err) {
      setActionError(err?.message || 'Failed to acknowledge Candidate mandate.');
    } finally {
      setBusyMandateId(null);
    }
  };

  const handleSubmitClarification = async (e) => {
    e.preventDefault();
    if (!clarificationMandate) return;
    setActionError(null);
    setIsSubmittingClarification(true);
    try {
      const hasChangeFields = Boolean(reqDeadline || reqTarget.trim() || reqScope.trim() || reqReason.trim());
      await requestMandateClarificationApi(clarificationMandate.id, {
        clarificationNotes: clarificationNotes.trim(),
        ...(hasChangeFields ? {
          changeRequest: {
            requestedDeadline: reqDeadline || null,
            requestedTarget: reqTarget.trim() || null,
            requestedScope: reqScope.trim() || null,
            reason: reqReason.trim() || clarificationNotes.trim()
          }
        } : {})
      });
      setActionBanner(`Clarification / change request submitted to Candidate for "${clarificationMandate.title}".`);
      setClarificationMandate(null);
      setClarificationNotes('');
      setReqDeadline('');
      setReqTarget('');
      setReqScope('');
      setReqReason('');
      if (typeof onRefreshTasks === 'function') await onRefreshTasks();
    } catch (err) {
      setActionError(err?.message || 'Failed to submit clarification request.');
    } finally {
      setIsSubmittingClarification(false);
    }
  };

  const handleCreateChildSubmit = async (e) => {
    e.preventDefault();
    if (!breakdownMandate || !childForm.title.trim()) return;
    if (childForm.volunteerIds.length === 0) {
      setActionError('Select at least one verified volunteer to assign this execution task.');
      return;
    }
    setActionError(null);
    setIsCreatingChild(true);
    try {
      await createChildExecutionTaskApi(breakdownMandate.id, {
        title: childForm.title.trim(),
        description: childForm.description.trim(),
        priority: childForm.priority,
        dueDate: childForm.dueDate || undefined,
        ward: childForm.ward.trim() || undefined,
        boothCode: childForm.boothCode.trim() || undefined,
        measurableTarget: childForm.measurableTarget.trim() || undefined,
        evidenceRequirements: childForm.evidenceRequirements.trim() || undefined,
        reviewRequirements: childForm.reviewRequirements.trim() || undefined,
        volunteerIds: childForm.volunteerIds
      });
      setExpandedMandates((prev) => ({ ...prev, [breakdownMandate.id]: true }));
      setActionBanner(`Child volunteer task "${childForm.title.trim()}" created and assigned.`);
      setBreakdownMandate(null);
      if (typeof onRefreshTasks === 'function') await onRefreshTasks();
    } catch (err) {
      setActionError(err?.message || 'Failed to create child volunteer task.');
    } finally {
      setIsCreatingChild(false);
    }
  };

  const handleChildReviewAction = async (decision) => {
    if (!reviewingChild) return;
    const { parentMandate, child } = reviewingChild;
    if (decision === 'request_correction' && !childReviewComments.trim()) {
      setActionError('Please enter specific correction instructions before returning to the volunteer.');
      return;
    }
    setActionError(null);
    setIsSubmittingChildReview(true);
    try {
      await reviewChildExecutionTaskApi(parentMandate?.id || child.parentTaskId, child.id, {
        decision,
        comments: childReviewComments.trim() || (decision === 'verify_forward' ? 'Verified field evidence and forwarded to Candidate.' : '')
      });
      setActionBanner(
        decision === 'verify_forward'
          ? `Verified "${child.title}" and forwarded to Candidate.`
          : `Returned "${child.title}" to volunteer for correction.`
      );
      setReviewingChild(null);
      setChildReviewComments('');
      if (typeof onRefreshTasks === 'function') await onRefreshTasks();
    } catch (err) {
      setActionError(err?.message || 'Failed to submit child task review.');
    } finally {
      setIsSubmittingChildReview(false);
    }
  };

  const handleSubmitConsolidation = async (e) => {
    e.preventDefault();
    if (!consolidateMandate) return;
    setActionError(null);
    setIsSubmittingConsolidation(true);
    try {
      await submitConsolidatedMandateApi(consolidateMandate.id, {
        submissionNotes: submissionNotes.trim() || consolidatedReport.trim(),
        consolidatedReport: consolidatedReport.trim() || submissionNotes.trim(),
        recommendedCompletion: true
      });
      setActionBanner(`Consolidated report submitted for "${consolidateMandate.title}". Awaiting Candidate final approval.`);
      setConsolidateMandate(null);
      setConsolidatedReport('');
      setSubmissionNotes('');
      if (typeof onRefreshTasks === 'function') await onRefreshTasks();
    } catch (err) {
      setActionError(err?.message || 'Failed to submit consolidated mandate report.');
    } finally {
      setIsSubmittingConsolidation(false);
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const taskAssignee = task.assignedToName || task.assignedTo || '';
    const taskScope = task.area || task.operationalScope || '';
    const canonicalStatus = normalizeTaskStatus(task.status) || task.status;
    const matchesSearch =
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskAssignee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskScope.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || canonicalStatus === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || task.priority?.toLowerCase() === priorityFilter.toLowerCase();
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const allChildTasks = tasks.flatMap((mandate) =>
    (Array.isArray(mandate.childTasks) ? mandate.childTasks : []).map((child) => ({
      ...child,
      parentMandate: mandate
    }))
  ).filter((child) => {
    const q = searchQuery.trim().toLowerCase();
    const st = normalizeTaskStatus(child.status) || child.status;
    const matchesQ = !q ||
      String(child.title || '').toLowerCase().includes(q) ||
      String(child.assignedTo || '').toLowerCase().includes(q) ||
      String(child.ward || '').toLowerCase().includes(q) ||
      String(child.parentMandate?.title || '').toLowerCase().includes(q);
    const matchesSt = statusFilter === 'ALL' || st === statusFilter;
    const matchesPri = priorityFilter === 'ALL' || String(child.priority || '').toLowerCase() === priorityFilter.toLowerCase();
    return matchesQ && matchesSt && matchesPri;
  });

  const handleStatusTransition = async (task, nextStatus) => {
    const canonicalCurrent = normalizeTaskStatus(task.status) || 'Assigned';
    const canonicalNext = normalizeTaskStatus(nextStatus) || nextStatus;

    if (!canTransitionTaskStatus(canonicalCurrent, canonicalNext, 'campaign_manager')) {
      setReviewError(
        `Campaign Managers cannot transition a task from "${canonicalCurrent}" to "${canonicalNext}". Terminal approvals require Candidate review.`
      );
      return;
    }

    if (canonicalNext === 'Correction Required' && !reviewNote.trim()) {
      setReviewError('Please enter specific correction instructions before returning the task.');
      return;
    }

    setReviewError(null);
    setIsUpdatingTask(true);
    try {
      await onUpdateTask({
        ...task,
        status: canonicalNext,
        reviewNotes: reviewNote.trim() || `Status updated to ${canonicalNext} on ${new Date().toLocaleDateString()}`
      });

      setSelectedTaskForReview(null);
      setReviewNote('');
    } catch (err) {
      setReviewError(err?.message || 'Failed to update task status in database.');
    } finally {
      setIsUpdatingTask(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;

    if (!activeAssignment || !activeAssignment.candidateId || !activeAssignment.managerId) {
      setTaskCreateError('No active authorized campaign assignment found for authenticated user.');
      return;
    }

    if (!Array.isArray(team) || team.length === 0) {
      setTaskCreateError('No authorized team members available in your campaign scope.');
      return;
    }

    const selectedIds = Array.isArray(newTask.volunteerIds) && newTask.volunteerIds.length > 0
      ? newTask.volunteerIds.map(String)
      : (newTask.assignedToId ? [String(newTask.assignedToId)] : []);

    const selectedMembers = team.filter((m) =>
      selectedIds.includes(String(m.id || m.memberId || m.member_id))
    );

    if (selectedMembers.length === 0) {
      setTaskCreateError('Select at least one authorized team member in your campaign scope.');
      return;
    }

    const primaryMember = selectedMembers[0];
    const resolvedVolunteerIds = selectedMembers.map((m) => String(m.memberId || m.member_id || m.id));

    setTaskCreateError(null);
    setIsSubmittingTask(true);

    try {
      const assignedMemberId = String(primaryMember.id || primaryMember.memberId || primaryMember.member_id);
      const displayAssigneeName = selectedMembers.length > 1
        ? `${primaryMember.name || 'Field Member'} +${selectedMembers.length - 1} more`
        : (primaryMember.name || 'Assigned Field Member');

      await onCreateTask({
        candidateId: activeAssignment.candidateId,
        campaignId: activeAssignment.campaignId || (activeAssignment.candidateId ? `camp-${activeAssignment.candidateId}` : undefined),
        assignmentId: activeAssignment.id,
        managerId: activeAssignment.managerId,
        title: newTask.title.trim(),
        scopeValue: newTask.area || primaryMember.ward || activeAssignment.operationalScopeLabel || 'Assigned Territory',
        area: newTask.area || primaryMember.ward || activeAssignment.operationalScopeLabel || 'Assigned Territory',
        assignedToMemberId: assignedMemberId,
        assignedToId: assignedMemberId,
        assignedToName: displayAssigneeName,
        assignedToRole: primaryMember.designation || primaryMember.role || 'Field Volunteer',
        volunteerIds: resolvedVolunteerIds,
        priority: newTask.priority || 'High',
        deadline: newTask.deadline || new Date(Date.now() + 86400000 * 2).toISOString(),
        dueDate: newTask.deadline || new Date(Date.now() + 86400000 * 2).toISOString(),
        deadlineFormatted: 'In 2 days',
        status: 'Assigned',
        targetDoors: parseInt(newTask.targetDoors, 10) || 100,
        totalDoors: parseInt(newTask.targetDoors, 10) || 100,
        completedDoors: 0,
        surveysDone: 0,
        completionPercent: 0,
        notes: newTask.notes,
        instructions: newTask.notes
      });

      setShowCreateModal(false);
      setMemberSearch('');
      const defaultFirst = team[0] ? String(team[0].id || team[0].memberId || team[0].member_id) : '';
      setNewTask({
        title: '',
        area: '',
        assignedToId: defaultFirst,
        volunteerIds: defaultFirst ? [defaultFirst] : [],
        priority: 'High',
        deadline: '',
        targetDoors: 100,
        notes: ''
      });
    } catch (err) {
      setTaskCreateError(err.message || 'Failed to dispatch scoped task');
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'urgent':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'high':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadge = (status) => {
    const canonical = normalizeTaskStatus(status);
    switch (canonical) {
      case 'Completed':
      case 'Approved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Submitted for Review':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'In Progress':
      case 'Resubmitted':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Accepted':
      case 'Assigned':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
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

  const renderChildTaskCard = (child, parentMandate) => {
    const childStatus = normalizeTaskStatus(child.status) || child.status;
    const isFinalized = ['Approved', 'Completed', 'Rejected', 'Cancelled'].includes(childStatus);
    const hasEvidence = Array.isArray(child.evidence) && child.evidence.length > 0;
    const hasSubmission = Array.isArray(child.submissions) && child.submissions.length > 0;

    return (
      <div key={child.id} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border uppercase ${getPriorityBadge(child.priority)}`}>
              {child.priority || 'Medium'}
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadge(childStatus)}`}>
              {childStatus}
            </span>
            {child.ward && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                {child.ward}{child.boothCode ? ` • ${child.boothCode}` : ''}
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-500">
            {child.dueDate ? `Due ${new Date(child.dueDate).toLocaleDateString()}` : ''}
          </span>
        </div>

        <div>
          <h4 className="font-black text-slate-900 text-xs">{child.title}</h4>
          {parentMandate && (
            <p className="text-[10px] text-indigo-700 font-semibold mt-0.5">
              Parent Mandate: {parentMandate.title}
            </p>
          )}
          {child.description && <p className="text-[11px] text-slate-600 mt-1">{child.description}</p>}
          {child.measurableTarget && (
            <p className="text-[11px] text-slate-700 mt-1">
              <strong>Target:</strong> {child.measurableTarget}
            </p>
          )}
        </div>

        {/* Assigned Volunteers */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold text-slate-500">Assigned:</span>
          {Array.isArray(child.activeAssignments) && child.activeAssignments.length > 0 ? (
            child.activeAssignments.map((asg) => (
              <span key={asg.id} className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded-md text-[10px] font-bold text-slate-700">
                {asg.volunteerName} ({asg.status})
              </span>
            ))
          ) : (
            <span className="text-[11px] font-bold text-slate-800">{child.assignedTo || 'Volunteer'}</span>
          )}
        </div>

        {/* Latest Submission & Trusted Evidence */}
        {hasSubmission && (
          <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-lg space-y-1">
            <div className="font-bold text-purple-900 flex items-center justify-between text-[11px]">
              <span>Submission v{child.submissions[0].submissionVersion || 1} ({child.submissions[0].submittedByName || 'Volunteer'})</span>
              {child.submissions[0].reviewDecision && (
                <span className="uppercase text-[10px] px-1.5 py-0.2 bg-white rounded border border-purple-200">
                  {String(child.submissions[0].reviewDecision).replace(/_/g, ' ')}
                </span>
              )}
            </div>
            <p className="text-[11px] text-purple-950">{child.submissions[0].completionNotes || 'Submitted for verification'}</p>
          </div>
        )}

        {hasEvidence && (
          <div className="flex flex-wrap gap-2">
            {child.evidence.map((ev, idx) => {
              const url = isTrustedCloudinaryUrl(ev.secureUrl || '') ? ev.secureUrl : null;
              return url ? (
                <a
                  key={ev.id || idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold"
                >
                  <Paperclip className="w-3 h-3" />
                  <span>{ev.originalFilename || `Evidence ${idx + 1}`}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              ) : null;
            })}
          </div>
        )}

        {child.reviewNotes && (
          <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900">
            <strong>Manager / Candidate Note:</strong> {child.reviewNotes}
          </div>
        )}

        {/* CM Child Review Actions (Strictly Verify & Forward or Request Correction — NEVER Approve/Reject) */}
        {!isFinalized && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setReviewingChild({ parentMandate, child });
                setChildReviewComments('');
              }}
              className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] cursor-pointer"
            >
              Verify / Request Correction
            </button>
          </div>
        )}
      </div>
    );
  };

  const selectedCanonicalStatus = selectedTaskForReview
    ? normalizeTaskStatus(selectedTaskForReview.status) || 'Assigned'
    : 'Assigned';

  const canStartWork = selectedTaskForReview
    ? canTransitionTaskStatus(selectedCanonicalStatus, 'In Progress', 'campaign_manager')
    : false;
  const canSubmitToCandidate = selectedTaskForReview
    ? canTransitionTaskStatus(selectedCanonicalStatus, 'Submitted for Review', 'campaign_manager')
    : false;
  const canRequestCorrection = selectedTaskForReview
    ? canTransitionTaskStatus(selectedCanonicalStatus, 'Correction Required', 'campaign_manager')
    : false;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden space-y-4">
      {/* Header & Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-indigo-600" />
            <span>Candidate Mandates & Volunteer Execution ({filteredTasks.length})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Acknowledge Candidate directives, break them down into verified volunteer tasks, verify evidence, and recommend completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('mandates')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${viewMode === 'mandates' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
            >
              Parent Mandates ({filteredTasks.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('child_tasks')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${viewMode === 'child_tasks' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}
            >
              Child Volunteer Tasks ({allChildTasks.length})
            </button>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Direct Field Task</span>
          </button>
        </div>
      </div>

      {actionBanner && (
        <div className="mx-4 sm:mx-5 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionBanner}</span>
          </div>
          <button type="button" onClick={() => setActionBanner(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="mx-4 sm:mx-5 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button type="button" onClick={() => setActionError(null)} className="text-rose-700 hover:text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Ribbon */}
      <div className="px-4 sm:px-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search mandate, volunteer, scope..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="ALL">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Canonical Status Filters */}
        <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto bg-slate-100 p-1 rounded-xl">
          {['ALL', 'Pending', 'Accepted', 'In Progress', 'Submitted for Review', 'Correction Required', 'Approved', 'Completed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content View */}
      {viewMode === 'child_tasks' ? (
        <div className="p-4 sm:p-5 pt-0 space-y-3">
          {allChildTasks.length === 0 ? (
            <div className="p-8 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No child volunteer execution tasks match your filter. Open a Candidate Mandate to break it down into volunteer tasks.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {allChildTasks.map((child) => renderChildTaskCard(child, child.parentMandate))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 sm:p-5 pt-0 grid grid-cols-1 gap-4">
          {filteredTasks.length === 0 ? (
            <div className="p-8 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No Candidate mandates or scoped tasks match your current filters.
            </div>
          ) : (
            filteredTasks.map((task) => {
              const canonicalStatus = normalizeTaskStatus(task.status) || task.status;
              const overdue = Boolean(task.isOverdue) || isTaskOverdue(task);
              const isTerminal = ['Approved', 'Completed', 'Rejected', 'Cancelled'].includes(canonicalStatus);
              const isAccepted = task.managerAcceptanceStatus === 'Accepted';
              const childList = Array.isArray(task.childTasks) ? task.childTasks : [];
              const isExpanded = expandedMandates[task.id] !== undefined ? expandedMandates[task.id] : childList.length > 0;
              const canConsolidate = !isTerminal && ['Accepted', 'In Progress', 'Correction Required'].includes(canonicalStatus);

              return (
                <div
                  key={task.id}
                  className="p-4 sm:p-5 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-2xs transition-all space-y-3.5"
                >
                  {/* Top Row: Badges & Deadline */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-900 text-white uppercase inline-flex items-center space-x-1">
                        <Shield className="w-2.5 h-2.5 text-amber-300" />
                        <span>Candidate Mandate</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${getPriorityBadge(task.priority)}`}>
                        {task.priority} Priority
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadge(canonicalStatus)}`}>
                        {canonicalStatus}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        isAccepted
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : task.managerAcceptanceStatus === 'Clarification Requested'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {isAccepted
                          ? `Accepted${task.acknowledgedAt ? ` (${new Date(task.acknowledgedAt).toLocaleDateString()})` : ''}`
                          : (task.managerAcceptanceStatus || 'Awaiting Acceptance')}
                      </span>
                      {overdue && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-600 text-white uppercase">
                          Overdue
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center space-x-1 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{task.dueDate ? `Due ${new Date(task.dueDate).toLocaleDateString()}` : (task.deadlineFormatted || 'Scheduled')}</span>
                    </div>
                  </div>

                  {/* Read-only Candidate Mandate Directives */}
                  <div className="space-y-1.5">
                    <h3 className="font-black text-slate-900 text-base">{task.title}</h3>
                    <div className="text-[11px] text-slate-600 flex items-center space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-semibold">{task.operationalScope || task.area || 'Authorized Constituency Scope'}</span>
                      {task.boothsRelated && <span>• {task.boothsRelated}</span>}
                    </div>
                    {(task.instructions || task.description) && (
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
                        <div className="text-[10px] font-black uppercase text-slate-400">Read-Only Candidate Instructions</div>
                        <p className="whitespace-pre-wrap leading-relaxed">{task.instructions || task.description}</p>
                      </div>
                    )}
                    {(task.measurableTarget || task.evidenceRequirements || task.reviewRequirements) && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                        {task.measurableTarget && (
                          <div className="p-2.5 bg-blue-50/60 border border-blue-200 rounded-xl">
                            <span className="text-[10px] font-black uppercase text-blue-800 block">Measurable Target</span>
                            <span className="font-semibold text-slate-900">{task.measurableTarget}</span>
                          </div>
                        )}
                        {task.evidenceRequirements && (
                          <div className="p-2.5 bg-purple-50/60 border border-purple-200 rounded-xl">
                            <span className="text-[10px] font-black uppercase text-purple-800 block">Evidence Required</span>
                            <span className="font-semibold text-slate-900">{task.evidenceRequirements}</span>
                          </div>
                        )}
                        {task.reviewRequirements && (
                          <div className="p-2.5 bg-amber-50/60 border border-amber-200 rounded-xl">
                            <span className="text-[10px] font-black uppercase text-amber-800 block">Review Standard</span>
                            <span className="font-semibold text-slate-900">{task.reviewRequirements}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Change Request & Clarification History */}
                  {Array.isArray(task.mandateChangeRequests) && task.mandateChangeRequests.length > 0 && (
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1.5 text-[11px]">
                      <div className="font-black text-amber-900 uppercase text-[10px]">Clarification / Change Requests</div>
                      {task.mandateChangeRequests.map((mcr) => (
                        <div key={mcr.id} className="p-2 bg-white rounded-lg border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div>
                            <span className="font-bold text-slate-900">{mcr.reason || mcr.notes}</span>
                            {(mcr.requestedDeadline || mcr.requestedTarget || mcr.requestedScope) && (
                              <div className="text-[10px] text-slate-600">
                                {mcr.requestedDeadline ? `Deadline: ${mcr.requestedDeadline} ` : ''}
                                {mcr.requestedTarget ? `• Target: ${mcr.requestedTarget} ` : ''}
                                {mcr.requestedScope ? `• Scope: ${mcr.requestedScope}` : ''}
                              </div>
                            )}
                            {mcr.responseNote && (
                              <div className="text-[10px] text-emerald-700 font-semibold">Candidate response: {mcr.responseNote}</div>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            mcr.status === 'Approved' ? 'bg-emerald-100 text-emerald-800'
                              : mcr.status === 'Rejected' ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {mcr.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Target vs Completed Doors Progress */}
                  {(task.targetDoors > 0 || task.completedDoors > 0) && (
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <div className="flex items-center space-x-3 text-slate-600">
                          <span className="flex items-center space-x-1">
                            <DoorOpen className="w-3.5 h-3.5 text-amber-600" />
                            <span><strong>{task.completedDoors ?? 0}</strong> / {task.targetDoors ?? 0} Doors</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <ClipboardList className="w-3.5 h-3.5 text-indigo-600" />
                            <span><strong>{task.surveysDone ?? 0}</strong> Surveys</span>
                          </span>
                        </div>
                        <span className="font-black text-slate-900">
                          {task.targetDoors > 0 ? Math.min(100, Math.round(((task.completedDoors || 0) / task.targetDoors) * 100)) : 0}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${task.targetDoors > 0 ? Math.min(100, Math.round(((task.completedDoors || 0) / task.targetDoors) * 100)) : 0}%`
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {task.consolidatedReport && (
                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-[11px] text-purple-950 space-y-1">
                      <div className="font-black text-purple-900 uppercase text-[10px]">
                        Consolidated Report Submitted {task.recommendedCompletion ? '• Recommended for Completion' : ''}
                      </div>
                      <p>{task.consolidatedReport}</p>
                    </div>
                  )}

                  {/* Manager Mandate Actions */}
                  <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isAccepted && !isTerminal && (
                        <button
                          type="button"
                          disabled={busyMandateId === task.id}
                          onClick={() => handleAcknowledgeMandate(task)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{busyMandateId === task.id ? 'Accepting...' : 'Accept Mandate'}</span>
                        </button>
                      )}

                      {!isTerminal && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setClarificationMandate(task);
                          }}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold rounded-xl text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Clarification / Change Request</span>
                        </button>
                      )}

                      {!isTerminal && (
                        <button
                          type="button"
                          onClick={() => openBreakdownModal(task)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>Assign Volunteer Task</span>
                        </button>
                      )}

                      {canConsolidate && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setConsolidateMandate(task);
                            setConsolidatedReport(task.consolidatedReport || '');
                            setSubmissionNotes(task.submissionNotes || '');
                          }}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-[11px] flex items-center space-x-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Consolidated Report</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setManagingTask(task)}
                        className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold rounded-xl text-[11px] cursor-pointer flex items-center space-x-1"
                      >
                        <Users className="w-3 h-3" />
                        <span>Roster ({Array.isArray(task.activeAssignments) ? task.activeAssignments.length : 0})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTaskForReview(task);
                          setReviewError(null);
                          setReviewNote('');
                        }}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[11px] cursor-pointer"
                      >
                        Status
                      </button>
                    </div>
                  </div>

                  {/* Child Volunteer Tasks Section */}
                  <div className="pt-2 border-t border-slate-200/70 space-y-2">
                    <button
                      type="button"
                      onClick={() => setExpandedMandates((prev) => ({ ...prev, [task.id]: !isExpanded }))}
                      className="flex items-center justify-between w-full text-left text-[11px] font-black text-slate-700 hover:text-blue-700 cursor-pointer"
                    >
                      <span className="flex items-center space-x-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Volunteer Execution Tasks ({childList.length})</span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      childList.length === 0 ? (
                        <div className="p-3 bg-white rounded-xl border border-dashed border-slate-300 text-[11px] text-slate-500">
                          No volunteer execution tasks created under this mandate yet. Click "Assign Volunteer Task" to delegate work.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {childList.map((child) => renderChildTaskCard(child, task))}
                        </div>
                      )
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MODAL: Clarification / Change Request */}
      {clarificationMandate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Request Clarification or Mandate Change
              </h3>
              <button onClick={() => setClarificationMandate(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-600">
              Candidate instructions are locked for silent edits. Submit clarification questions or a formal change request for <strong>{clarificationMandate.title}</strong>.
            </p>
            <form onSubmit={handleSubmitClarification} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Clarification Question / Summary *</label>
                <textarea
                  required
                  rows={2}
                  value={clarificationNotes}
                  onChange={(e) => setClarificationNotes(e.target.value)}
                  placeholder="Describe what needs clarification or adjustment..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proposed New Deadline</label>
                  <input
                    type="date"
                    value={reqDeadline}
                    onChange={(e) => setReqDeadline(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proposed Target</label>
                  <input
                    type="text"
                    value={reqTarget}
                    onChange={(e) => setReqTarget(e.target.value)}
                    placeholder="Optional target adjustment"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Proposed Scope & Justification</label>
                <input
                  type="text"
                  value={reqScope}
                  onChange={(e) => setReqScope(e.target.value)}
                  placeholder="Optional ward/booth scope note"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 mb-2"
                />
                <input
                  type="text"
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Operational reason for requested change"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setClarificationMandate(null)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmittingClarification} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl cursor-pointer">
                  {isSubmittingClarification ? 'Submitting...' : 'Send to Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Break Down Parent Mandate into Child Volunteer Task */}
      {breakdownMandate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 text-xs my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Break Down Mandate into Volunteer Task</h3>
                <p className="text-[11px] text-slate-500">Parent Mandate: {breakdownMandate.title}</p>
              </div>
              <button onClick={() => setBreakdownMandate(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateChildSubmit} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Volunteer Task Title *</label>
                <input
                  type="text"
                  required
                  value={childForm.title}
                  onChange={(e) => setChildForm({ ...childForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Execution Instructions</label>
                <textarea
                  rows={2}
                  value={childForm.description}
                  onChange={(e) => setChildForm({ ...childForm, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={childForm.priority}
                    onChange={(e) => setChildForm({ ...childForm, priority: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 font-bold"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={childForm.dueDate}
                    onChange={(e) => setChildForm({ ...childForm, dueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Ward</label>
                  <input
                    type="text"
                    value={childForm.ward}
                    onChange={(e) => setChildForm({ ...childForm, ward: e.target.value })}
                    placeholder="Optional ward"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Booth Code</label>
                  <input
                    type="text"
                    value={childForm.boothCode}
                    onChange={(e) => setChildForm({ ...childForm, boothCode: e.target.value })}
                    placeholder="Optional booth"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Measurable Target</label>
                  <input
                    type="text"
                    value={childForm.measurableTarget}
                    onChange={(e) => setChildForm({ ...childForm, measurableTarget: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Evidence Requirements</label>
                  <input
                    type="text"
                    value={childForm.evidenceRequirements}
                    onChange={(e) => setChildForm({ ...childForm, evidenceRequirements: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">Select Verified Volunteers ({childForm.volunteerIds.length} selected) *</label>
                  {loadingEligibleVols && <span className="text-[10px] text-blue-600 font-bold">Loading verified roster...</span>}
                </div>
                <input
                  type="text"
                  value={childVolSearch}
                  onChange={(e) => setChildVolSearch(e.target.value)}
                  placeholder="Filter volunteers by name, ward, booth..."
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {eligibleVolunteers
                    .filter((v) => {
                      const q = childVolSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        String(v.name || '').toLowerCase().includes(q) ||
                        String(v.ward || '').toLowerCase().includes(q) ||
                        String(v.assignedBooth || v.booth || '').toLowerCase().includes(q)
                      );
                    })
                    .map((v) => {
                      const vid = String(v.volunteerId || v.memberId || v.member_id || v.id);
                      const checked = childForm.volunteerIds.includes(vid);
                      return (
                        <label
                          key={vid}
                          className={`p-2 rounded-lg border flex items-center space-x-2 cursor-pointer ${
                            checked ? 'bg-blue-50 border-blue-400' : 'bg-white border-slate-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? childForm.volunteerIds.filter((id) => id !== vid)
                                : [...childForm.volunteerIds, vid];
                              setChildForm((prev) => ({ ...prev, volunteerIds: next }));
                            }}
                            className="rounded text-blue-600 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{v.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {v.designation || v.role || 'Volunteer'}{v.ward ? ` • ${v.ward}` : ''}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setBreakdownMandate(null)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isCreatingChild} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer">
                  {isCreatingChild ? 'Assigning...' : 'Create & Assign Volunteer Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Verify & Forward or Request Correction on Child Task */}
      {reviewingChild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Verify Child Volunteer Submission</h3>
              <button onClick={() => setReviewingChild(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <div className="font-black text-slate-900">{reviewingChild.child.title}</div>
              <div className="text-slate-600">Status: <strong>{reviewingChild.child.status}</strong></div>
              <div className="text-slate-600">Assigned: <strong>{reviewingChild.child.assignedTo}</strong></div>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Verification / Correction Notes</label>
              <textarea
                rows={3}
                value={childReviewComments}
                onChange={(e) => setChildReviewComments(e.target.value)}
                placeholder="Enter verification remarks, or required corrections if returning to volunteer..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmittingChildReview}
                onClick={() => handleChildReviewAction('verify_forward')}
                className="p-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Send className="w-4 h-4" />
                <span>Verify & Forward</span>
              </button>
              <button
                type="button"
                disabled={isSubmittingChildReview}
                onClick={() => handleChildReviewAction('request_correction')}
                className="p-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Request Correction</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Submit Consolidated Report & Recommend Completion */}
      {consolidateMandate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Submit Consolidated Report & Recommend Completion</h3>
              <button onClick={() => setConsolidateMandate(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-600">
              Mandate: <strong>{consolidateMandate.title}</strong>. Final approval and completion closure remain strictly with the Candidate.
            </p>
            <form onSubmit={handleSubmitConsolidation} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Consolidated Field Summary *</label>
                <textarea
                  required
                  rows={3}
                  value={consolidatedReport}
                  onChange={(e) => setConsolidatedReport(e.target.value)}
                  placeholder="Summarize verified booth/ward coverage, evidence collected, and outcomes..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Manager Recommendation Note</label>
                <input
                  type="text"
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="e.g. All assigned booths verified; recommended for Candidate approval."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setConsolidateMandate(null)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmittingConsolidation} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold rounded-xl cursor-pointer">
                  {isSubmittingConsolidation ? 'Submitting...' : 'Recommend Completion to Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Operational Transition Modal (No terminal self-approval for Campaign Managers) */}
      {selectedTaskForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Operational Task Transition & Submission
              </h3>
              <button
                onClick={() => setSelectedTaskForReview(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-slate-900">{selectedTaskForReview.title}</div>
              <div className="text-slate-600">Current Status: <strong>{selectedCanonicalStatus}</strong></div>
              <div className="text-slate-600">Assigned To: <strong>{selectedTaskForReview.assignedToName}</strong> ({selectedTaskForReview.assignedToRole})</div>
              <div className="text-slate-600">Location: {selectedTaskForReview.area}</div>
            </div>

            {Array.isArray(selectedTaskForReview.evidence) && selectedTaskForReview.evidence.length > 0 && (
              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                  <span>Field Evidence Uploads ({selectedTaskForReview.evidence.length}):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
                  {selectedTaskForReview.evidence.map((item, idx) => {
                    const secureUrl = item.secureUrl || '';
                    const trustedUrl = isTrustedCloudinaryUrl(secureUrl) ? secureUrl : null;
                    return (
                      <div key={item.id || idx} className="flex items-center justify-between p-2 rounded-xl border border-slate-200 bg-slate-50">
                        <span className="truncate text-[11px] font-bold">{item.originalFilename || `Evidence ${idx + 1}`}</span>
                        {trustedUrl && (
                          <a href={trustedUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {reviewError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{reviewError}</span>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 block">Operational / Correction Notes:</label>
              <textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Enter field verification notes, or specific instructions for volunteer correction..."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold pt-2">
              {canStartWork && (
                <button
                  type="button"
                  disabled={isUpdatingTask}
                  onClick={() => handleStatusTransition(selectedTaskForReview, 'In Progress')}
                  className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>Move to In Progress</span>
                </button>
              )}

              {canSubmitToCandidate && (
                <button
                  type="button"
                  disabled={isUpdatingTask}
                  onClick={() => handleStatusTransition(selectedTaskForReview, 'Submitted for Review')}
                  className="p-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit to Candidate for Review</span>
                </button>
              )}

              {canRequestCorrection && (
                <button
                  type="button"
                  disabled={isUpdatingTask}
                  onClick={() => handleStatusTransition(selectedTaskForReview, 'Correction Required')}
                  className="p-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer transition-colors sm:col-span-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Request Field Correction</span>
                </button>
              )}
            </div>

            {!canStartWork && !canSubmitToCandidate && !canRequestCorrection && (
              <div className="p-3 bg-slate-100 rounded-xl text-[11px] font-semibold text-slate-600">
                No operational transitions are permitted for status <strong>{selectedCanonicalStatus}</strong>. Final approval, rejection, or cancellation requires Candidate sign-off.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create New Direct Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <span>Create Direct Field Task in Authorized Scope</span>
              </h3>
              <button
                onClick={() => { setShowCreateModal(false); setTaskCreateError(null); }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {taskCreateError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{taskCreateError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Verify Polling Booth Voter List & Door-to-Door Canvassing"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">
                    Assign to Team Volunteers (Multi-Select) *
                  </label>
                  <span className="text-[11px] font-bold text-indigo-700">
                    {(newTask.volunteerIds || []).length} selected
                  </span>
                </div>

                {(!team || team.length === 0) ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500">
                    No team members in authorized scope.
                  </div>
                ) : (
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Filter team members by name, ward, or role..."
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {team
                        .filter((m) => {
                          const q = memberSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            String(m.name || '').toLowerCase().includes(q) ||
                            String(m.designation || m.role || '').toLowerCase().includes(q) ||
                            String(m.ward || '').toLowerCase().includes(q)
                          );
                        })
                        .map((m) => {
                          const mId = String(m.id || m.memberId || m.member_id);
                          const isChecked = (newTask.volunteerIds || []).includes(mId);
                          return (
                            <label
                              key={mId}
                              className={`p-2 rounded-lg border flex items-center space-x-2 cursor-pointer transition-colors ${
                                isChecked ? 'bg-indigo-50 border-indigo-400' : 'bg-white border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  const next = isChecked
                                    ? (newTask.volunteerIds || []).filter((id) => id !== mId)
                                    : [...(newTask.volunteerIds || []), mId];
                                  setNewTask((prev) => ({
                                    ...prev,
                                    volunteerIds: next,
                                    assignedToId: next[0] || ''
                                  }));
                                }}
                                className="rounded text-indigo-600 cursor-pointer"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">{m.name || 'Member'}</div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {m.designation || m.role || 'Volunteer'}{m.ward ? ` • ${m.ward}` : ''}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority Level</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Door Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newTask.targetDoors}
                    onChange={(e) => setNewTask({ ...newTask, targetDoors: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Area / Booth Territory</label>
                  <input
                    type="text"
                    placeholder="e.g. Ward / Booth Territory"
                    value={newTask.area}
                    onChange={(e) => setNewTask({ ...newTask, area: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Instructions & Objectives</label>
                <textarea
                  rows={2}
                  placeholder="Specific voter survey guidance or field objectives..."
                  value={newTask.notes}
                  onChange={(e) => setNewTask({ ...newTask, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setTaskCreateError(null); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTask}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center space-x-1.5"
                >
                  {isSubmittingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmittingTask ? 'Dispatching...' : 'Dispatch Task'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch 4: Multi-Volunteer Assignment & Reassignment Manager Modal */}
      {managingTask && (
        <TaskMultiAssignmentManager
          task={managingTask}
          taskSource={managingTask.source || 'scoped_tasks'}
          actorRole="campaign_manager"
          onUpdated={onRefreshTasks}
          onClose={() => setManagingTask(null)}
        />
      )}
    </div>
  );
};
