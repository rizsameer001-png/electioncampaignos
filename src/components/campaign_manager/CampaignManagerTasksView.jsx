import React, { useState } from 'react';
import {
  CheckSquare,
  Clock,
  AlertCircle,
  CheckCircle2,
  Plus,
  Filter,
  Search,
  ChevronRight,
  User,
  MapPin,
  Calendar,
  DoorOpen,
  ClipboardList,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  X,
  Send,
  SlidersHorizontal,
  Loader2
} from 'lucide-react';

export const CampaignManagerTasksView = ({
  tasks = [],
  team = [],
  activeAssignment,
  onUpdateTask,
  onCreateTask
}) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskForReview, setSelectedTaskForReview] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [taskCreateError, setTaskCreateError] = useState(null);

  // New task form state
  const [newTask, setNewTask] = useState({
    title: '',
    area: '',
    assignedToId: '',
    priority: 'High',
    deadline: '',
    targetDoors: 100,
    notes: ''
  });

  // Sync selected team member and clear stale selection when team or active assignment context changes
  React.useEffect(() => {
    if (Array.isArray(team) && team.length > 0) {
      const isSelectedInTeam = team.some(
        (m) => String(m.id || m.memberId) === String(newTask.assignedToId)
      );
      if (!isSelectedInTeam) {
        setNewTask((prev) => ({
          ...prev,
          assignedToId: String(team[0].id || team[0].memberId || '')
        }));
      }
    } else {
      setNewTask((prev) => ({
        ...prev,
        assignedToId: ''
      }));
    }
  }, [team, activeAssignment?.id, activeAssignment?.candidateId]);

  const filteredTasks = tasks.filter((task) => {
    const taskAssignee = task.assignedToName || task.assignedTo || '';
    const taskScope = task.area || task.operationalScope || '';
    const matchesSearch =
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskAssignee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskScope.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      task.status?.toLowerCase().replace(' ', '_') === statusFilter.toLowerCase().replace(' ', '_');

    const matchesPriority =
      priorityFilter === 'ALL' ||
      task.priority?.toLowerCase() === priorityFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleReviewAction = (task, action) => {
    let updatedStatus = 'Completed';
    if (action === 'approve') {
      updatedStatus = 'Completed';
    } else if (action === 'reject') {
      updatedStatus = 'Pending';
    } else if (action === 'correction') {
      updatedStatus = 'Correction Requested';
    }

    onUpdateTask({
      ...task,
      status: updatedStatus,
      reviewNotes: reviewNote || `Status updated to ${updatedStatus} on ${new Date().toLocaleDateString()}`
    });

    setSelectedTaskForReview(null);
    setReviewNote('');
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

    const assignedMember = team.find(
      (m) => String(m.id || m.memberId) === String(newTask.assignedToId)
    );

    if (!assignedMember) {
      setTaskCreateError('Selected assignee is not a member of your authorized campaign team hierarchy.');
      return;
    }

    setTaskCreateError(null);
    setIsSubmittingTask(true);

    try {
      const assignedMemberId = String(assignedMember.id || assignedMember.memberId);
      await onCreateTask({
        candidateId: activeAssignment.candidateId,
        campaignId: activeAssignment.campaignId || (activeAssignment.candidateId ? `camp-${activeAssignment.candidateId}` : undefined),
        assignmentId: activeAssignment.id,
        managerId: activeAssignment.managerId,
        title: newTask.title.trim(),
        scopeValue: newTask.area || assignedMember.ward || activeAssignment.operationalScopeLabel || 'Assigned Territory',
        area: newTask.area || assignedMember.ward || activeAssignment.operationalScopeLabel || 'Assigned Territory',
        assignedToMemberId: assignedMemberId,
        assignedToId: assignedMemberId,
        assignedToName: assignedMember.name || 'Assigned Field Member',
        assignedToRole: assignedMember.designation || assignedMember.role || 'Field Volunteer',
        priority: newTask.priority || 'High',
        deadline: newTask.deadline || new Date(Date.now() + 86400000 * 2).toISOString(),
        dueDate: newTask.deadline || new Date(Date.now() + 86400000 * 2).toISOString(),
        deadlineFormatted: 'In 2 days',
        status: 'In Progress',
        targetDoors: parseInt(newTask.targetDoors, 10) || 100,
        totalDoors: parseInt(newTask.targetDoors, 10) || 100,
        completedDoors: 0,
        surveysDone: 0,
        completionPercent: 0,
        notes: newTask.notes,
        instructions: newTask.notes
      });

      setShowCreateModal(false);
      setNewTask({
        title: '',
        area: '',
        assignedToId: team[0] ? String(team[0].id || team[0].memberId) : '',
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
    switch (status) {
      case 'Completed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Under Review':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Correction Requested':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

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
            Create, assign, monitor, review submissions and request corrections within authorized scope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Create Task Button */}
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
        {/* Search */}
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

        {/* Status Filters */}
        <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto bg-slate-100 p-1 rounded-xl">
          {['ALL', 'In Progress', 'Under Review', 'Completed', 'Correction Requested'].map((st) => (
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

      {/* Task Cards Grid / List */}
      <div className="p-4 sm:p-5 pt-0 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="p-4 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-2xs hover:shadow-xs transition-all space-y-3"
          >
            {/* Top Row: Priority & Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${getPriorityBadge(task.priority)}`}>
                  {task.priority} Priority
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getStatusBadge(task.status)}`}>
                  {task.status}
                </span>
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
            <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-blue-600" />
                <div>
                  <span className="font-bold text-slate-900 block">{task.assignedToName}</span>
                  <span className="text-[10px] text-slate-500">{task.assignedToRole}</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Assigned Scope</span>
                <span className="text-[11px] font-bold text-blue-700">{activeAssignment.operationalScopeLabel.split(':')[0]}</span>
              </div>
            </div>

            {/* Target vs Completed Doors & Surveys Progress Bar */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <div className="flex items-center space-x-3 text-slate-600">
                  <span className="flex items-center space-x-1">
                    <DoorOpen className="w-3.5 h-3.5 text-amber-600" />
                    <span><strong>{task.completedDoors}</strong> / {task.targetDoors} Doors</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <ClipboardList className="w-3.5 h-3.5 text-indigo-600" />
                    <span><strong>{task.surveysDone}</strong> Surveys</span>
                  </span>
                </div>

                <span className="font-black text-slate-900">
                  {Math.round((task.completedDoors / (task.targetDoors || 100)) * 100)}%
                </span>
              </div>

              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((task.completedDoors / (task.targetDoors || 100)) * 100))}%`
                  }}
                />
              </div>
            </div>

            {/* Review or Reassign Actions */}
            <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                {task.notes || 'Field outreach task'}
              </span>

              <button
                onClick={() => setSelectedTaskForReview(task)}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                Review & Actions
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Review Submission & Status Update Modal */}
      {selectedTaskForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Review Field Submission & Governance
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
              <div className="text-slate-600">Assigned To: <strong>{selectedTaskForReview.assignedToName}</strong> ({selectedTaskForReview.assignedToRole})</div>
              <div className="text-slate-600">Location: {selectedTaskForReview.area}</div>
              <div className="font-bold text-emerald-700">
                Result: {selectedTaskForReview.completedDoors} Doors Canvassed • {selectedTaskForReview.surveysDone} Voter Surveys Uploaded
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 block">Manager Evaluation / Correction Notes:</label>
              <textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Enter feedback, verification confirmation, or specific instructions for re-canvassing..."
                rows={3}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            {/* Review Action Buttons */}
            <div className="grid grid-cols-3 gap-2 text-xs font-bold pt-2">
              <button
                onClick={() => handleReviewAction(selectedTaskForReview, 'approve')}
                className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center space-x-1 cursor-pointer transition-colors"
              >
                <ThumbsUp className="w-4 h-4" />
                <span>Approve</span>
              </button>

              <button
                onClick={() => handleReviewAction(selectedTaskForReview, 'correction')}
                className="p-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl flex items-center justify-center space-x-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Request Correction</span>
              </button>

              <button
                onClick={() => handleReviewAction(selectedTaskForReview, 'reject')}
                className="p-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl flex items-center justify-center space-x-1 cursor-pointer transition-colors"
              >
                <ThumbsDown className="w-4 h-4" />
                <span>Reject</span>
              </button>
            </div>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assign to Member:</label>
                  <select
                    value={newTask.assignedToId}
                    onChange={(e) => setNewTask({ ...newTask, assignedToId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    disabled={!team || team.length === 0}
                  >
                    {(!team || team.length === 0) ? (
                      <option value="">No team members in authorized scope</option>
                    ) : (
                      team.map((m) => {
                        const mId = String(m.id || m.memberId);
                        const label = `${m.name || 'Member'} (${m.designation || m.role || 'Volunteer'})`;
                        return (
                          <option key={mId} value={mId}>
                            {label}
                          </option>
                        );
                      })
                    )}
                  </select>
                </div>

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
    </div>
  );
};
