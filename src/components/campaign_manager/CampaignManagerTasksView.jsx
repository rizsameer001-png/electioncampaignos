import React, { useState } from 'react';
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
  Users
} from 'lucide-react';
import {
  normalizeTaskStatus,
  canTransitionTaskStatus,
  isTaskOverdue
} from '../../utils/canonicalTaskStatus.js';
import { isTrustedCloudinaryUrl } from '../../utils/evidenceContract.js';
import { TaskMultiAssignmentManager } from '../tasks/TaskMultiAssignmentManager.jsx';

export const CampaignManagerTasksView = ({
  tasks = [],
  team = [],
  activeAssignment,
  onUpdateTask,
  onCreateTask,
  onRefreshTasks
}) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskForReview, setSelectedTaskForReview] = useState(null);
  const [managingTask, setManagingTask] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewError, setReviewError] = useState(null);
  const [isUpdatingTask, setIsUpdatingTask] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [taskCreateError, setTaskCreateError] = useState(null);
  const [memberSearch, setMemberSearch] = useState('');

  // New task form state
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

  // Sync selected team members and clear stale selection when team or active assignment context changes
  React.useEffect(() => {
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
      setNewTask((prev) => ({
        ...prev,
        assignedToId: '',
        volunteerIds: []
      }));
    }
  }, [team, activeAssignment?.id, activeAssignment?.candidateId]);

  const filteredTasks = tasks.filter((task) => {
    const taskAssignee = task.assignedToName || task.assignedTo || '';
    const taskScope = task.area || task.operationalScope || '';
    const canonicalStatus = normalizeTaskStatus(task.status) || task.status;
    const matchesSearch =
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskAssignee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskScope.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      canonicalStatus === statusFilter;

    const matchesPriority =
      priorityFilter === 'ALL' ||
      task.priority?.toLowerCase() === priorityFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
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
      console.error('[CampaignManagerTasksView] Error submitting task:', err);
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
        return 'bg-blue-100 text-blue-800 border-blue-200';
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
            <span>Scoped Task Management & Field Governance ({filteredTasks.length})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, assign, monitor, submit for candidate review, and request corrections within authorized scope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Field Task</span>
          </button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="px-4 sm:px-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search task title, volunteer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        {/* Canonical Status Filters */}
        <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto bg-slate-100 p-1 rounded-xl">
          {['ALL', 'Assigned', 'In Progress', 'Submitted for Review', 'Correction Required', 'Approved', 'Completed', 'Rejected'].map((st) => (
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

      {/* Task Cards Grid */}
      <div className="p-4 sm:p-5 pt-0 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTasks.map((task) => {
          const canonicalStatus = normalizeTaskStatus(task.status) || task.status;
          const overdue = Boolean(task.isOverdue) || isTaskOverdue(task);
          return (
            <div
              key={task.id}
              className="p-4 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-2xs hover:shadow-xs transition-all space-y-3"
            >
              {/* Top Row: Priority & Status */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${getPriorityBadge(task.priority)}`}>
                    {task.priority} Priority
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadge(canonicalStatus)}`}>
                    {canonicalStatus}
                  </span>
                  {overdue && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-600 text-white uppercase">
                      Overdue
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 flex items-center space-x-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{task.deadlineFormatted || 'Due Soon'}</span>
                </div>
              </div>

              {/* Task Title */}
              <div>
                <h3 className="font-black text-slate-900 text-sm">{task.title}</h3>
                <div className="text-[11px] text-slate-600 flex items-center space-x-1.5 mt-0.5">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  <span>{task.area}</span>
                </div>
              </div>

              {/* Assignee Info */}
              <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 1 ? (
                      <Users className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <User className="w-4 h-4 text-blue-600" />
                    )}
                    <div>
                      <span className="font-bold text-slate-900 block">
                        {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0
                          ? `${task.activeAssignments.length} Active Volunteer${task.activeAssignments.length === 1 ? '' : 's'}`
                          : task.assignedToName}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0
                          ? `${task.assignmentSummary?.completedCount ?? 0} completed • ${task.assignmentSummary?.derivedProgressPct ?? 0}% derived`
                          : task.assignedToRole}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Assigned Scope</span>
                    <span className="text-[11px] font-bold text-blue-700">{activeAssignment?.operationalScopeLabel?.split(':')[0] || 'Authorized Scope'}</span>
                  </div>
                </div>

                {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                    {task.activeAssignments.map((asg) => (
                      <span
                        key={asg.id}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded-md text-[10px] font-bold text-slate-700"
                      >
                        <span>{asg.volunteerName}</span>
                        <span className="text-indigo-700">({asg.status})</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Target vs Completed Doors & Surveys Progress Bar */}
              <div className="space-y-1.5 text-xs">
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

              {/* Actions */}
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center space-x-1.5 truncate max-w-[180px]">
                  <span className="text-[11px] text-slate-500 truncate">
                    {task.notes || 'Field outreach task'}
                  </span>
                  {Array.isArray(task.evidence) && task.evidence.length > 0 && (
                    <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold shrink-0" title={`${task.evidence.length} evidence file(s) attached`}>
                      <Paperclip className="w-2.5 h-2.5" />
                      <span>{task.evidence.length}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setManagingTask(task)}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold rounded-lg text-[11px] transition-colors cursor-pointer flex items-center space-x-1"
                  >
                    <Users className="w-3 h-3" />
                    <span>Volunteers</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedTaskForReview(task);
                      setReviewError(null);
                      setReviewNote('');
                    }}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                  >
                    Manage Transition
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
              <div className="font-bold text-emerald-700">
                Result: {selectedTaskForReview.completedDoors ?? 0} Doors Canvassed • {selectedTaskForReview.surveysDone ?? 0} Voter Surveys Uploaded
              </div>
            </div>

            {/* Volunteer Submission Notes */}
            {(selectedTaskForReview.submissionNotes || (selectedTaskForReview.submissions && selectedTaskForReview.submissions.length > 0)) && (
              <div className="p-3 bg-purple-50/80 border border-purple-200 rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-purple-900 font-bold">
                  <span className="flex items-center space-x-1.5">
                    <FileText className="w-3.5 h-3.5 text-purple-700" />
                    <span>Volunteer Completion Notes:</span>
                  </span>
                  {(selectedTaskForReview.submissions?.[0]?.createdAt || selectedTaskForReview.submissions?.[0]?.created_at) && (
                    <span className="text-[10px] text-purple-600 font-normal">
                      {new Date(selectedTaskForReview.submissions[0].createdAt || selectedTaskForReview.submissions[0].created_at).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="text-purple-950 whitespace-pre-wrap">
                  {selectedTaskForReview.submissions?.[0]?.completionNotes || selectedTaskForReview.submissions?.[0]?.completion_notes || selectedTaskForReview.submissionNotes}
                </p>
              </div>
            )}

            {/* Evidence Gallery */}
            {Array.isArray(selectedTaskForReview.evidence) && selectedTaskForReview.evidence.length > 0 && (
              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                  <span>Field Evidence Uploads ({selectedTaskForReview.evidence.length}):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {selectedTaskForReview.evidence.map((item, idx) => {
                    const secureUrl = item.secureUrl || '';
                    const trustedUrl = isTrustedCloudinaryUrl(secureUrl) ? secureUrl : null;
                    const filename = item.originalFilename || '';
                    const formatLabel = item.format || '';
                    const resType = item.resourceType || '';
                    const isPdf = formatLabel === 'pdf' || resType === 'raw' || filename.toLowerCase().endsWith('.pdf');
                    return (
                      <div
                        key={item.id || idx}
                        className="flex items-center justify-between p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex items-center space-x-2 truncate mr-2">
                          {!trustedUrl ? (
                            <div className="p-1.5 bg-amber-100 text-amber-700 rounded-lg shrink-0" title="Untrusted or unavailable evidence URL">
                              <AlertCircle className="w-4 h-4" />
                            </div>
                          ) : isPdf ? (
                            <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                          ) : (
                            <a
                              href={trustedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-slate-200 border border-slate-300 block"
                            >
                              <img
                                src={trustedUrl}
                                alt={filename || 'Evidence'}
                                className="w-full h-full object-cover"
                              />
                            </a>
                          )}
                          <div className="truncate">
                            <div className="font-bold text-slate-900 truncate text-[11px]">
                              {filename || (isPdf ? 'Document.pdf' : 'Photo.jpg')}
                            </div>
                            <div className="text-[10px] text-slate-500 uppercase">
                              {trustedUrl
                                ? `${formatLabel || (isPdf ? 'PDF' : 'JPG')} • ${item.bytes ? `${Math.round(item.bytes / 1024)} KB` : 'Uploaded'}`
                                : 'Blocked untrusted URL'}
                            </div>
                          </div>
                        </div>
                        {trustedUrl && (
                          <a
                            href={trustedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-blue-600 rounded-lg shrink-0"
                            title="View asset in new tab"
                          >
                            <ExternalLink className="w-4 h-4" />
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

            {/* Role-Bounded Operational Transition Buttons */}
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

      {/* Create New Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <span>Create New Field Task in Authorized Scope</span>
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
                <label className="font-bold text-slate-700 block mb-1">Task Title:</label>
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
                  <label className="font-bold text-slate-700 block mb-1">Priority Level:</label>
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
                  <label className="font-bold text-slate-700 block mb-1">Target Door Count:</label>
                  <input
                    type="number"
                    min="1"
                    value={newTask.targetDoors}
                    onChange={(e) => setNewTask({ ...newTask, targetDoors: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Area / Booth Territory:</label>
                  <input
                    type="text"
                    placeholder="e.g. Ward 12 / Booth 101"
                    value={newTask.area}
                    onChange={(e) => setNewTask({ ...newTask, area: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Instructions & Objectives:</label>
                <textarea
                  rows={2}
                  placeholder="Specific voter survey guidance or manifesto points to deliver..."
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
