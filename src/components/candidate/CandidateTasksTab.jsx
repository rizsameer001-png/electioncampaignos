import React, { useState, useMemo } from 'react';
import {
  CheckSquare,
  User,
  Users,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Paperclip,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  MessageSquare,
  RefreshCw,
  XCircle,
  TrendingUp,
  Award,
  SlidersHorizontal,
  ChevronDown,
  Trash2,
  Edit3,
  X
} from 'lucide-react';
import { CreateCandidateTaskModal } from './CreateCandidateTaskModal.jsx';
import { TaskMultiAssignmentManager } from '../tasks/TaskMultiAssignmentManager.jsx';
import {
  normalizeTaskStatus as canonicalNormalizeTaskStatus,
  isTaskOverdue as canonicalIsTaskOverdue
} from '../../utils/canonicalTaskStatus.js';
import { isTrustedCloudinaryUrl } from '../../utils/evidenceContract.js';

export const CandidateTasksTab = ({
  candidate,
  managers = [],
  personalTasks = [],
  cmTasks = [],
  tasksLoadError = null,
  onRetryTasks,
  onCreatePersonalTask,
  onTogglePersonalTask,
  onCreateCMTask,
  onReviewCMTask,
  onUpdateCMTask,
  onDeleteCMTask,
  onResolveChangeRequest
}) => {
  const [activeSubTab, setActiveSubTab] = useState('cm_tasks'); // 'cm_tasks', 'personal'
  const [activeBucket, setActiveBucket] = useState('all'); // 'all', 'in_review', 'in_progress', 'overdue', 'completed'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [managerFilter, setManagerFilter] = useState('all');
  const [showManagerOverview, setShowManagerOverview] = useState(true);

  // Form state for creating a quick personal task
  const [showPersonalTaskForm, setShowPersonalTaskForm] = useState(false);
  const [personalForm, setPersonalForm] = useState({
    title: '',
    description: '',
    location: '',
    priority: 'High',
    dueDate: '',
    category: 'Public Outreach'
  });

  // Review modal state for CM tasks
  const [reviewingTask, setReviewingTask] = useState(null);
  const [reviewAction, setReviewAction] = useState('approve'); // 'approve', 'request_revision', 'reject'
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [fieldActionError, setFieldActionError] = useState('');
  const [managingTask, setManagingTask] = useState(null);

  // Authoritative Canonical Status Helpers
  const getCanonicalStatus = (status) => canonicalNormalizeTaskStatus(status) || String(status || 'Pending').trim();
  const isCompletedStatus = (status) => {
    const s = getCanonicalStatus(status);
    return s === 'Completed' || s === 'Approved';
  };
  const isInReviewStatus = (status) => getCanonicalStatus(status) === 'Submitted for Review';
  const isInProgressStatus = (status) => {
    const s = getCanonicalStatus(status);
    return s === 'In Progress' || s === 'Assigned' || s === 'Pending' || s === 'Correction Required';
  };
  const isOverdueStatus = (t) => Boolean(t?.isOverdue) || canonicalIsTaskOverdue(t);

  // Real-time calculated KPI Summary
  const stats = useMemo(() => {
    const total = cmTasks.length;
    const completed = cmTasks.filter((t) => isCompletedStatus(t.status)).length;
    const inReview = cmTasks.filter((t) => isInReviewStatus(t.status)).length;
    const inProgress = cmTasks.filter((t) => isInProgressStatus(t.status)).length;
    const overdue = cmTasks.filter((t) => isOverdueStatus(t)).length;
    const correctionRequired = cmTasks.filter((t) => getCanonicalStatus(t.status) === 'Correction Required').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      inReview,
      inProgress,
      overdue,
      correctionRequired,
      completionRate
    };
  }, [cmTasks]);

  // Manager Performance Breakdown derived from real tasks & manager assignments
  const managerStats = useMemo(() => {
    const map = {};

    // Initialize with candidate's authorized managers
    managers.forEach((m) => {
      map[m.managerId] = {
        managerId: m.managerId,
        name: m.name,
        avatar: m.avatar,
        designation: m.designation,
        scope: m.operationalScope,
        totalTasks: 0,
        completed: 0,
        inProgress: 0,
        inReview: 0,
        overdue: 0
      };
    });

    cmTasks.forEach((t) => {
      const mId = t.assignedManagerId || t.managerId;
      if (!map[mId]) {
        map[mId] = {
          managerId: mId,
          name: t.assignedManagerName || 'Campaign Manager',
          avatar: null,
          designation: t.managerDesignation || 'Ground Operations Lead',
          scope: t.operationalScope || 'Constituency Scope',
          totalTasks: 0,
          completed: 0,
          inProgress: 0,
          inReview: 0,
          overdue: 0
        };
      }

      map[mId].totalTasks++;
      const isComp = isCompletedStatus(t.status);
      const isRev = isInReviewStatus(t.status);
      const isProg = isInProgressStatus(t.status);
      const isOvd = isOverdueStatus(t);

      if (isComp) map[mId].completed++;
      if (isRev) map[mId].inReview++;
      if (isProg) map[mId].inProgress++;
      if (isOvd) map[mId].overdue++;
    });

    return Object.values(map).map((m) => ({
      ...m,
      completionRate: m.totalTasks > 0 ? Math.round((m.completed / m.totalTasks) * 100) : 0,
      status: m.totalTasks === 0 ? 'Assigned' : m.completed === m.totalTasks ? 'Optimal' : m.inReview > 0 ? 'Action Needed' : 'Active'
    }));
  }, [managers, cmTasks]);

  const handleCreatePersonalSubmit = (e) => {
    e.preventDefault();
    if (!personalForm.title) return;

    onCreatePersonalTask({
      title: personalForm.title,
      description: personalForm.description,
      location: personalForm.location,
      priority: personalForm.priority,
      dueDate: personalForm.dueDate || new Date().toISOString(),
      category: personalForm.category
    });

    setPersonalForm({
      title: '',
      description: '',
      location: '',
      priority: 'High',
      dueDate: '',
      category: 'Public Outreach'
    });
    setShowPersonalTaskForm(false);
  };

  const handleOpenReviewModal = (task) => {
    setReviewingTask(task);
    setReviewAction('approve');
    setReviewFeedback('');
    setReviewError('');
  };

  const handleConfirmReview = async () => {
    if (!reviewingTask) return;

    if (reviewAction === 'request_revision' && !reviewFeedback.trim()) {
      setReviewError('Correction notes are mandatory when requesting revisions from the campaign manager.');
      return;
    }

    try {
      await onReviewCMTask(reviewingTask.id, reviewAction, reviewFeedback, {
        taskSource: reviewingTask.source || 'scoped_tasks'
      });
      setReviewingTask(null);
      setReviewFeedback('');
      setReviewError('');
    } catch (err) {
      setReviewError(err?.message || 'Failed to save review decision. Please try again.');
    }
  };

  // Submit active task for Candidate Review
  const handleSimulateFieldSubmission = async (task) => {
    if (onUpdateCMTask) {
      setFieldActionError('');
      try {
        await onUpdateCMTask(task.id, {
          taskSource: task.source || 'scoped_tasks',
          status: 'Submitted for Review',
          progressPercent: 100,
          progressPct: 100,
          submissionNotes: `Field operations verified across assigned booths in ${task.operationalScope || 'assigned territory'}.`
        });
      } catch (err) {
        const message = err?.message || 'Failed to update task submission status. Please try again.';
        setFieldActionError(message);
        console.error('[CandidateTasksTab] Field submission update failed:', message);
      }
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!onDeleteCMTask) return;
    setFieldActionError('');
    try {
      await onDeleteCMTask(taskId);
    } catch (err) {
      setFieldActionError(err?.message || 'Failed to delete task from PostgreSQL.');
    }
  };

  // Filtered lists based on 4 primary buckets
  const filteredPersonal = personalTasks.filter((t) => {
    const searchLower = String(searchQuery || '').toLowerCase();
    const matchSearch = String(t.title || '').toLowerCase().includes(searchLower);
    return matchSearch;
  });

  const filteredCM = useMemo(() => {
    const searchLower = String(searchQuery || '').toLowerCase();
    const prioLower = String(priorityFilter || '').toLowerCase();

    return cmTasks.filter((t) => {
      const matchSearch =
        String(t.title || '').toLowerCase().includes(searchLower) ||
        (t.assignedManagerName && String(t.assignedManagerName).toLowerCase().includes(searchLower)) ||
        (t.operationalScope && String(t.operationalScope).toLowerCase().includes(searchLower));

      const matchPriority = priorityFilter === 'all' || String(t.priority || '').toLowerCase() === prioLower;
      const matchManager = managerFilter === 'all' || t.assignedManagerId === managerFilter || t.managerId === managerFilter;

      // 4 Primary Bucket filtering
      let matchBucket = true;
      if (activeBucket === 'in_review') {
        matchBucket = isInReviewStatus(t.status);
      } else if (activeBucket === 'in_progress') {
        matchBucket = isInProgressStatus(t.status);
      } else if (activeBucket === 'overdue') {
        matchBucket = isOverdueStatus(t);
      } else if (activeBucket === 'completed') {
        matchBucket = isCompletedStatus(t.status);
      }

      return matchSearch && matchPriority && matchManager && matchBucket;
    });
  }, [cmTasks, searchQuery, priorityFilter, managerFilter, activeBucket]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-tasks-root">
      {/* 1. Header & Navigation Command Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-black text-[10px] uppercase tracking-wider border border-blue-200">
                Command & Review Center
              </span>
              <span className="text-xs text-slate-400 font-bold">•</span>
              <span className="text-xs text-slate-500 font-medium">
                {candidate?.constituencyName || 'Authorized Constituency'}
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <CheckSquare className="w-5 h-5 text-blue-600" />
              <span>Candidate Task Command & Review Center</span>
            </h2>
            <p className="text-xs text-slate-500">
              Direct delegation to authorized Campaign Managers, operational scope enforcement, and field sign-off workflows
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Assign to Manager</span>
            </button>
            <button
              onClick={() => {
                setActiveSubTab('personal');
                setShowPersonalTaskForm(true);
              }}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <User className="w-4 h-4 text-slate-500" />
              <span>+ Personal Task</span>
            </button>
          </div>
        </div>

        {tasksLoadError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{tasksLoadError}</span>
            </div>
            {typeof onRetryTasks === 'function' && (
              <button
                type="button"
                onClick={onRetryTasks}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[11px] flex items-center space-x-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {fieldActionError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{fieldActionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFieldActionError('')}
              className="p-1 text-rose-500 hover:text-rose-700 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Compact Performance Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          <div
            onClick={() => { setActiveSubTab('cm_tasks'); setActiveBucket('all'); }}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeBucket === 'all' && activeSubTab === 'cm_tasks'
                ? 'bg-blue-50/50 border-blue-300 ring-2 ring-blue-500/20'
                : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Tasks</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{stats.total}</div>
            <div className="text-[10px] text-slate-400 font-medium">All delegated tasks</div>
          </div>

          <div
            onClick={() => { setActiveSubTab('cm_tasks'); setActiveBucket('in_review'); }}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeBucket === 'in_review'
                ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-500/20'
                : 'bg-amber-50/40 border-amber-200 hover:bg-amber-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">In Review</span>
              {stats.inReview > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              )}
            </div>
            <div className="text-xl font-black text-amber-900 mt-0.5">{stats.inReview}</div>
            <div className="text-[10px] text-amber-700 font-semibold">Awaiting your approval</div>
          </div>

          <div
            onClick={() => { setActiveSubTab('cm_tasks'); setActiveBucket('in_progress'); }}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeBucket === 'in_progress'
                ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-500/20'
                : 'bg-blue-50/30 border-blue-200 hover:bg-blue-50/60'
            }`}
          >
            <div className="text-[11px] font-bold text-blue-900 uppercase tracking-wider">In Progress</div>
            <div className="text-xl font-black text-blue-900 mt-0.5">{stats.inProgress}</div>
            <div className="text-[10px] text-blue-700 font-medium">Active field operations</div>
          </div>

          <div
            onClick={() => { setActiveSubTab('cm_tasks'); setActiveBucket('overdue'); }}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeBucket === 'overdue'
                ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-500/20'
                : 'bg-rose-50/30 border-rose-200 hover:bg-rose-50/60'
            }`}
          >
            <div className="text-[11px] font-bold text-rose-900 uppercase tracking-wider">Overdue</div>
            <div className="text-xl font-black text-rose-900 mt-0.5">{stats.overdue}</div>
            <div className="text-[10px] text-rose-700 font-semibold">Immediate attention</div>
          </div>

          <div
            onClick={() => { setActiveSubTab('cm_tasks'); setActiveBucket('completed'); }}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeBucket === 'completed'
                ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/20'
                : 'bg-emerald-50/30 border-emerald-200 hover:bg-emerald-50/60'
            }`}
          >
            <div className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">Completed</div>
            <div className="text-xl font-black text-emerald-900 mt-0.5">{stats.completed}</div>
            <div className="text-[10px] text-emerald-700 font-medium">Approved & signed-off</div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completion Rate</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{stats.completionRate}%</div>
            <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3. Sub-Tab Switcher & Filter Controls */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => {
                setActiveSubTab('cm_tasks');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeSubTab === 'cm_tasks'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Delegated CM Tasks ({cmTasks.length})</span>
              {stats.inReview > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-black">
                  {stats.inReview} review
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveSubTab('personal');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeSubTab === 'personal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>My Personal Tasks ({personalTasks.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search title, manager, scope..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 w-48 sm:w-60"
              />
            </div>

            {activeSubTab === 'cm_tasks' && (
              <>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Priorities</option>
                  <option value="urgent">🚨 Urgent</option>
                  <option value="high">⚡ High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

                <select
                  value={managerFilter}
                  onChange={(e) => setManagerFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Managers</option>
                  {managers.map((m) => {
                    const mId = m.managerId || m.id;
                    return (
                      <option key={mId} value={mId}>
                        {m.name} ({m.designation || 'Campaign Manager'})
                      </option>
                    );
                  })}
                </select>
              </>
            )}
          </div>
        </div>

        {/* 4. Four Task Primary Buckets Bar */}
        {activeSubTab === 'cm_tasks' && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center space-x-1">
              <Filter className="w-3 h-3" />
              <span>Buckets:</span>
            </span>

            <button
              onClick={() => setActiveBucket('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeBucket === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Tasks ({stats.total})
            </button>

            <button
              onClick={() => setActiveBucket('in_review')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeBucket === 'in_review'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span>IN REVIEW</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white/30 text-[10px]">
                {stats.inReview}
              </span>
            </button>

            <button
              onClick={() => setActiveBucket('in_progress')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeBucket === 'in_progress'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span>IN PROGRESS</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white/30 text-[10px]">
                {stats.inProgress}
              </span>
            </button>

            <button
              onClick={() => setActiveBucket('overdue')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeBucket === 'overdue'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <span>OVERDUE</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white/30 text-[10px]">
                {stats.overdue}
              </span>
            </button>

            <button
              onClick={() => setActiveBucket('completed')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeBucket === 'completed'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span>COMPLETED</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white/30 text-[10px]">
                {stats.completed}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 5. Campaign Manager Performance Overview Card (Collapsible) */}
      {activeSubTab === 'cm_tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div
            onClick={() => setShowManagerOverview(!showManagerOverview)}
            className="flex items-center justify-between cursor-pointer select-none"
          >
            <div className="flex items-center space-x-2">
              <Award className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-black text-slate-900">
                Campaign Manager Task Performance Overview
              </h3>
              <span className="text-xs text-slate-400 font-bold">
                ({managerStats.length} Authorized Managers)
              </span>
            </div>
            <button className="text-slate-400 hover:text-slate-600">
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  showManagerOverview ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {showManagerOverview && (
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-2.5">Campaign Manager</th>
                    <th className="pb-2.5">Operational Scope</th>
                    <th className="pb-2.5 text-center">Total Tasks</th>
                    <th className="pb-2.5 text-center">In Progress</th>
                    <th className="pb-2.5 text-center">In Review</th>
                    <th className="pb-2.5 text-center">Completed</th>
                    <th className="pb-2.5 text-center">Completion Rate</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {managerStats.map((mgr) => (
                    <tr key={mgr.managerId} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center space-x-2.5">
                          {mgr.avatar ? (
                            <img
                              src={mgr.avatar}
                              alt={mgr.name}
                              className="w-7 h-7 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center text-[10px]">
                              {mgr.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{mgr.name}</div>
                            <div className="text-[10px] text-slate-400">{mgr.designation}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-600 font-bold max-w-xs truncate">
                        {mgr.scope}
                      </td>
                      <td className="py-2.5 text-center font-bold text-slate-900">
                        {mgr.totalTasks}
                      </td>
                      <td className="py-2.5 text-center font-bold text-blue-700">
                        {mgr.inProgress}
                      </td>
                      <td className="py-2.5 text-center font-bold text-amber-700">
                        {mgr.inReview > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            {mgr.inReview}
                          </span>
                        ) : (
                          '0'
                        )}
                      </td>
                      <td className="py-2.5 text-center font-bold text-emerald-700">
                        {mgr.completed}
                      </td>
                      <td className="py-2.5 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <span className="font-bold text-slate-900">{mgr.completionRate}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            mgr.status === 'Optimal'
                              ? 'bg-emerald-100 text-emerald-800'
                              : mgr.status === 'Action Needed'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {mgr.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick Add Personal Task Form */}
      {showPersonalTaskForm && activeSubTab === 'personal' && (
        <form
          onSubmit={handleCreatePersonalSubmit}
          className="p-5 bg-white rounded-2xl border border-blue-200 shadow-md space-y-3 animate-in fade-in duration-150 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="font-black text-slate-900 text-sm flex items-center space-x-1.5">
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Create Candidate Personal Task</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowPersonalTaskForm(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Task Title (e.g., Address Trader Association in Ward 3) *"
              value={personalForm.title}
              onChange={(e) => setPersonalForm({ ...personalForm, title: e.target.value })}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <input
              type="text"
              placeholder="Specific Location / Venue"
              value={personalForm.location}
              onChange={(e) => setPersonalForm({ ...personalForm, location: e.target.value })}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Key notes, talking points, or agenda..."
            value={personalForm.description}
            onChange={(e) => setPersonalForm({ ...personalForm, description: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center space-x-3">
              <select
                value={personalForm.priority}
                onChange={(e) => setPersonalForm({ ...personalForm, priority: e.target.value })}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold outline-none"
              >
                <option value="Urgent">🚨 Urgent</option>
                <option value="High">⚡ High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>

              <select
                value={personalForm.category}
                onChange={(e) => setPersonalForm({ ...personalForm, category: e.target.value })}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold outline-none"
              >
                <option value="Public Outreach">Public Outreach</option>
                <option value="Media & Press">Media & Press</option>
                <option value="VIP Delegation">VIP Delegation</option>
                <option value="Townhall">Townhall</option>
                <option value="Legal & ECI Compliance">Legal & ECI Compliance</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={personalForm.dueDate}
                onChange={(e) => setPersonalForm({ ...personalForm, dueDate: e.target.value })}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
              >
                Save Personal Task
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Sub-view 1: My Personal Tasks List */}
      {activeSubTab === 'personal' && (
        <div className="space-y-3">
          {filteredPersonal.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
              <CheckSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700 text-sm">No Personal Tasks Found</div>
              <p className="text-xs text-slate-400">Click "+ Add Personal Task" to record your immediate commitments.</p>
            </div>
          ) : (
            filteredPersonal.map((task) => {
              const personalOverdue = canonicalIsTaskOverdue(task);
              const personalDone = isCompletedStatus(task.status);
              return (
              <div
                key={task.id}
                className={`p-4 bg-white rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs shadow-2xs ${
                  personalDone
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : personalOverdue
                    ? 'border-rose-200'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <button
                    onClick={() => onTogglePersonalTask(task.id)}
                    className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                      personalDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 hover:border-blue-500 bg-white'
                    }`}
                  >
                    {personalDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>

                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                          task.priority === 'Urgent'
                            ? 'bg-rose-100 text-rose-800'
                            : task.priority === 'High'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">{task.category}</span>
                      {personalOverdue && (
                        <span className="text-[9px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                          Overdue
                        </span>
                      )}
                    </div>

                    <h4
                      className={`font-bold text-sm ${
                        task.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">{task.description}</p>
                    )}

                    <div className="flex items-center space-x-3 text-[11px] text-slate-500 pt-0.5">
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{task.location}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      personalDone
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {getCanonicalStatus(task.status)}
                  </span>
                </div>
              </div>
              );
            })
          )}
        </div>
      )}

      {/* Sub-view 2: Delegated Campaign Manager Tasks (Command Table & Review Queue) */}
      {activeSubTab === 'cm_tasks' && (
        <div className="space-y-4">
          {filteredCM.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
              <CheckSquare className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-800 text-sm">
                No Tasks Found in {activeBucket.replace('_', ' ').toUpperCase()}
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {activeBucket === 'in_review'
                  ? 'No tasks currently awaiting candidate sign-off. Active field submissions will appear here.'
                  : 'Delegate a new operational task to your authorized Campaign Managers.'}
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Assign to Manager</span>
              </button>
            </div>
          ) : (
            filteredCM.map((task) => {
              const canonicalStatus = getCanonicalStatus(task.status);
              const isSubmitted = canonicalStatus === 'Submitted for Review';
              const isCompleted = canonicalStatus === 'Completed' || canonicalStatus === 'Approved';
              const isOverdue = isOverdueStatus(task);
              const isCorrectionRequired = canonicalStatus === 'Correction Required';
              const isRejectedOrCancelled = canonicalStatus === 'Rejected' || canonicalStatus === 'Cancelled';

              return (
                <div
                  key={task.id}
                  className={`p-5 bg-white rounded-2xl border transition-all space-y-3.5 text-xs shadow-2xs ${
                    isSubmitted
                      ? 'border-amber-300 bg-amber-50/20 ring-1 ring-amber-400/30'
                      : isCorrectionRequired
                      ? 'border-orange-200 bg-orange-50/10'
                      : isCompleted
                      ? 'border-emerald-200'
                      : isOverdue
                      ? 'border-rose-300 bg-rose-50/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Top Bar: Priority, Manager, Status, Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            task.priority === 'Urgent'
                              ? 'bg-rose-100 text-rose-800'
                              : task.priority === 'High'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {task.priority}
                        </span>

                        <span className="text-slate-400 font-bold text-[10px] flex items-center space-x-1">
                          <Users className="w-3 h-3 text-blue-600" />
                          <span>Manager:</span>
                          <strong className="text-slate-900">{task.assignedManagerName}</strong>
                          <span className="text-slate-500">({task.managerDesignation})</span>
                        </span>

                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                          task.taskRoute === 'direct_volunteer'
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}>
                          {task.taskRoute === 'direct_volunteer' ? 'Direct Volunteer' : 'Manager Mandate'}
                        </span>

                        {task.managerAcceptanceStatus && task.taskRoute !== 'direct_volunteer' && (
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                            task.managerAcceptanceStatus === 'Accepted'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : task.managerAcceptanceStatus === 'Clarification Requested'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}>
                            CM: {task.managerAcceptanceStatus}
                          </span>
                        )}

                        {isOverdue && (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-rose-100 text-rose-800 flex items-center space-x-1">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>Overdue</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-black text-sm text-slate-900">{task.title}</h3>
                      
                      {task.description && (
                        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                          {task.description}
                        </p>
                      )}

                      {(task.measurableTarget || task.evidenceRequirements || task.reviewRequirements) && (
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                          {task.measurableTarget && (
                            <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-800">
                              <strong>Target:</strong> {task.measurableTarget}
                            </span>
                          )}
                          {task.evidenceRequirements && (
                            <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-800">
                              <strong>Evidence:</strong> {task.evidenceRequirements}
                            </span>
                          )}
                          {task.reviewRequirements && (
                            <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-800">
                              <strong>Review:</strong> {task.reviewRequirements}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Operational Scope & Booth Details */}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                        <span className="flex items-center space-x-1 text-slate-700 font-bold">
                          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>Scope: {task.operationalScope}</span>
                        </span>
                        <span>•</span>
                        <span>Booths: <strong>{task.boothsRelated}</strong></span>
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Due: <strong>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Immediate'}</strong></span>
                        </span>
                      </div>
                    </div>

                    {/* Status Badge & Review Button */}
                    <div className="flex flex-col items-end space-y-2 shrink-0">
                      <span
                        className={`px-3 py-1 rounded-full font-black text-[10px] uppercase tracking-wider ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800'
                            : isSubmitted
                            ? 'bg-amber-100 text-amber-800 animate-pulse border border-amber-300'
                            : isCorrectionRequired
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : isRejectedOrCancelled
                            ? 'bg-slate-200 text-slate-700 border border-slate-300'
                            : isOverdue
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {canonicalStatus}
                      </span>

                      {/* Candidate Action Buttons */}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setManagingTask(task)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold rounded-lg text-[10px] transition-all cursor-pointer flex items-center space-x-1"
                        >
                          <Users className="w-3 h-3" />
                          <span>
                            Volunteers ({task.assignmentSummary?.activeCount ?? (Array.isArray(task.activeAssignments) ? task.activeAssignments.length : 0)})
                          </span>
                        </button>

                        {isSubmitted && (
                          <button
                            onClick={() => handleOpenReviewModal(task)}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs transition-all shadow-sm cursor-pointer active:scale-95 flex items-center space-x-1.5"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>Candidate Review</span>
                          </button>
                        )}

                        {!isCompleted && !isSubmitted && !isRejectedOrCancelled && (
                          <button
                            onClick={() => handleSimulateFieldSubmission(task)}
                            title="Submit active task for Candidate review"
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[10px] transition-all cursor-pointer flex items-center space-x-1"
                          >
                            <RefreshCw className="w-3 h-3 text-slate-500" />
                            <span>Submit for Review</span>
                          </button>
                        )}

                        {onDeleteCMTask && (
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            title="Delete Task"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Multi-Volunteer Roster Summary (Batch 4) */}
                  {Array.isArray(task.activeAssignments) && task.activeAssignments.length > 0 && (
                    <div className="p-2.5 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-indigo-950 flex items-center space-x-1">
                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                          <span>
                            Field Volunteers Assigned: {task.assignmentSummary?.activeCount ?? task.activeAssignments.length}
                            {task.assignmentSummary?.completedCount > 0 ? ` • ${task.assignmentSummary.completedCount} Completed` : ''}
                          </span>
                        </span>
                        <span className="font-black text-indigo-800 tabular-nums">
                          {task.assignmentSummary?.derivedProgressPct ?? 0}% Derived Progress
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {task.activeAssignments.map((asg) => (
                          <span
                            key={asg.id}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 bg-white border border-indigo-200 rounded-md text-[10px] font-bold text-slate-800"
                          >
                            <span>{asg.volunteerName}</span>
                            <span className="text-indigo-700">({asg.status})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Progress Bar & Instructions */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-slate-700">Operational Progress:</span>
                      <span className="font-black text-slate-900">{task.progressPercent || task.progressPct || 0}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isCompleted
                            ? 'bg-emerald-600'
                            : isSubmitted
                            ? 'bg-amber-500'
                            : 'bg-blue-600'
                        }`}
                        style={{ width: `${task.progressPercent || task.progressPct || 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Special Instructions given by Candidate */}
                  {task.instructions && (
                    <div className="p-2.5 bg-blue-50/50 rounded-xl border border-blue-100 text-xs text-blue-950 flex items-start space-x-2">
                      <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-blue-900">Candidate Mandate Instructions:</strong> {task.instructions}
                      </div>
                    </div>
                  )}

                  {/* Submission Notes & Field Attachment Link / Evidence Gallery */}
                  {(task.submissionNotes || (Array.isArray(task.evidence) && task.evidence.length > 0) || task.attachmentUrl) && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Volunteer / Manager Field Submission & Evidence
                      </div>
                      {task.submissionNotes && <p className="text-slate-800 font-medium">{task.submissionNotes}</p>}
                      {task.attachmentUrl && (
                        <div>
                          {isTrustedCloudinaryUrl(task.attachmentUrl) ? (
                            <a
                              href={task.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 text-blue-600 hover:underline font-bold text-[11px]"
                            >
                              <Paperclip className="w-3 h-3" />
                              <span>View Verified Field Attachment (.pdf / photo)</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-amber-700 font-bold text-[11px]">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Attachment URL blocked (untrusted host or protocol)</span>
                            </span>
                          )}
                        </div>
                      )}
                      {Array.isArray(task.evidence) && task.evidence.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                          {task.evidence.map((ev) => {
                            const secureUrl = ev.secureUrl || '';
                            const trustedUrl = isTrustedCloudinaryUrl(secureUrl) ? secureUrl : null;
                            const isPdf = ev.resourceType === 'raw' || ev.format === 'pdf' || secureUrl.toLowerCase().endsWith('.pdf');
                            if (!trustedUrl) {
                              return (
                                <div
                                  key={ev.id || ev.publicId || ev.originalFilename}
                                  className="block bg-amber-50 p-2 rounded-xl border border-amber-200 text-amber-800"
                                >
                                  <div className="w-full h-14 flex items-center justify-center font-bold text-[10px]">
                                    <span>Unavailable / Untrusted URL</span>
                                  </div>
                                  <div className="mt-1 text-[10px] font-semibold truncate">
                                    {ev.originalFilename || 'Blocked Evidence'}
                                  </div>
                                </div>
                              );
                            }
                            return (
                              <a
                                key={ev.id || trustedUrl}
                                href={trustedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block bg-white p-2 rounded-xl border border-slate-200 hover:border-blue-300 transition-colors"
                              >
                                {isPdf ? (
                                  <div className="w-full h-14 bg-red-50 text-red-600 rounded-lg flex items-center justify-center font-black text-[10px] space-x-1">
                                    <FileText className="w-4 h-4" />
                                    <span>PDF Doc</span>
                                  </div>
                                ) : (
                                  <img
                                    src={trustedUrl}
                                    alt={ev.originalFilename || 'Evidence'}
                                    className="w-full h-14 object-cover rounded-lg border border-slate-200"
                                  />
                                )}
                                <div className="mt-1 text-[10px] font-semibold text-slate-600 truncate">
                                  {ev.originalFilename || 'Evidence File'}
                                </div>
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pending Mandate Change Requests / Clarifications from CM */}
                  {(task.clarificationNotes || (Array.isArray(task.mandateChangeRequests) && task.mandateChangeRequests.length > 0)) && (
                    <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 space-y-2 text-xs">
                      <div className="font-bold text-amber-900">Manager Clarifications & Mandate Change Requests</div>
                      {task.clarificationNotes && (
                        <p className="text-amber-900/90 text-[11px]">{task.clarificationNotes}</p>
                      )}
                      {Array.isArray(task.mandateChangeRequests) && task.mandateChangeRequests.map((cr) => (
                        <div key={cr.id} className="p-2.5 bg-white rounded-lg border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900">
                              [{cr.requestType}] {cr.notes}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Requested by {cr.requestedByName || 'Manager'} • Status: <strong>{cr.status}</strong>
                              {cr.proposedDueDate ? ` • Proposed Due: ${cr.proposedDueDate}` : ''}
                            </div>
                          </div>
                          {cr.status === 'Pending' && typeof onResolveChangeRequest === 'function' && (
                            <div className="flex items-center space-x-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onResolveChangeRequest(task.id, cr.id, 'approve', 'Approved by Candidate')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                              >
                                Approve Change
                              </button>
                              <button
                                type="button"
                                onClick={() => onResolveChangeRequest(task.id, cr.id, 'reject', 'Original mandate stands')}
                                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Child Execution Tasks Breakdown created by Campaign Manager */}
                  {Array.isArray(task.childTasks) && task.childTasks.length > 0 && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Child Volunteer Execution Tasks ({task.childTasks.length})
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {task.childTasks.filter((c) => ['Completed', 'Approved', 'Submitted for Review'].includes(c.status)).length} verified / submitted
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {task.childTasks.map((ct) => (
                          <div key={ct.id} className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{ct.title}</div>
                              <div className="text-[10px] text-slate-500">
                                {ct.operationalScope || 'Field Scope'} • Assigned: {Array.isArray(ct.activeAssignments) && ct.activeAssignments.length > 0 ? ct.activeAssignments.map((a) => a.volunteerName).join(', ') : 'Volunteer'}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px] shrink-0">
                              {ct.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Consolidated Report from CM */}
                  {task.consolidatedReport && (
                    <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 text-xs space-y-1">
                      <div className="font-bold text-indigo-950 flex items-center justify-between">
                        <span>Manager Consolidated Execution Report</span>
                        {task.recommendedCompletion && (
                          <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-black">
                            CM Recommends Completion
                          </span>
                        )}
                      </div>
                      <p className="text-indigo-900">{task.consolidatedReport}</p>
                    </div>
                  )}

                  {/* Review Feedback Display (Approve / Correction Required) */}
                  {task.reviewFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                        isCompleted
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : isCorrectionRequired
                          ? 'bg-orange-50 border-orange-200 text-orange-950'
                          : 'bg-rose-50 border-rose-200 text-rose-950'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : isCorrectionRequired ? (
                        <RefreshCw className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <strong>Candidate Review Decision:</strong> {task.reviewFeedback}
                      </div>
                    </div>
                  )}

                  {/* Audit Trail */}
                  {/* Audit Trail */}
                  {Array.isArray(task.reviewHistory) && task.reviewHistory.length > 0 && (
                    <details className="text-[11px] text-slate-600 bg-slate-50 rounded-xl border border-slate-200 px-3 py-2">
                      <summary className="font-bold cursor-pointer text-slate-800">
                        Review & Audit History ({task.reviewHistory.length})
                      </summary>
                      <div className="mt-2 space-y-1.5">
                        {task.reviewHistory.map((h) => (
                          <div key={h.id} className="border-t border-slate-200/70 pt-1">
                            <span className="font-bold text-slate-900">{h.actorRole || h.reviewerRole || h.reviewerName || 'Reviewer'}:</span> {h.decision}
                            {(h.notes || h.comments) ? ` — ${h.notes || h.comments}` : ''}
                            <span className="text-slate-400 ml-1">
                              ({h.createdAt ? new Date(h.createdAt).toLocaleString() : ''})
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Review Submission Modal Dialog */}
      {reviewingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <CheckSquare className="w-5 h-5 text-amber-600" />
                  <span>Candidate Task Review & Sign-Off</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Direct candidate review of campaign operations and field execution
                </p>
              </div>
              <button
                onClick={() => setReviewingTask(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {/* Task Summary */}
            <div className="space-y-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-slate-900">{reviewingTask.title}</div>
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                  reviewingTask.taskRoute === 'direct_volunteer'
                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}>
                  {reviewingTask.taskRoute === 'direct_volunteer' ? 'Direct Volunteer' : 'Manager Mandate'}
                </span>
              </div>
              <div className="text-slate-600 text-[11px]">
                {reviewingTask.taskRoute === 'direct_volunteer' ? (
                  <span>
                    Submitter: <strong className="text-slate-900">{reviewingTask.submissions?.[0]?.submittedByName || reviewingTask.assignedTo || 'Field Volunteer'}</strong>
                  </span>
                ) : (
                  <span>
                    Submitted by: <strong className="text-slate-900">{reviewingTask.assignedManagerName || 'Campaign Manager'}</strong> ({reviewingTask.managerDesignation || 'Ground Operations Lead'})
                  </span>
                )}
              </div>
              <div className="text-slate-500 text-[11px]">
                Scope: <strong>{reviewingTask.operationalScope || 'Constituency Scope'}</strong>
                {reviewingTask.campaignId ? ` • Campaign: ${reviewingTask.campaignId}` : ''}
                {reviewingTask.id ? ` • Task ID: ${reviewingTask.id}` : ''}
              </div>
              {(reviewingTask.consolidatedReport || reviewingTask.submissionNotes) && (
                <div className="pt-2 border-t border-slate-200 text-slate-700">
                  <span className="font-bold text-slate-900">
                    {reviewingTask.consolidatedReport ? 'Manager Consolidated Report:' : (reviewingTask.taskRoute === 'direct_volunteer' ? 'Volunteer Notes:' : 'Manager Field Notes:')}
                  </span>{' '}
                  {reviewingTask.consolidatedReport || reviewingTask.submissionNotes}
                </div>
              )}
              {Array.isArray(reviewingTask.evidence) && reviewingTask.evidence.length > 0 && (
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Attached Evidence ({reviewingTask.evidence.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {reviewingTask.evidence.map((ev) => {
                      const secureUrl = ev.secureUrl || '';
                      const trustedUrl = isTrustedCloudinaryUrl(secureUrl) ? secureUrl : null;
                      const isPdf = ev.resourceType === 'raw' || ev.format === 'pdf' || secureUrl.toLowerCase().endsWith('.pdf');
                      if (!trustedUrl) return null;
                      return (
                        <a
                          key={ev.id || trustedUrl}
                          href={trustedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1 px-2 py-1 bg-white rounded-lg border border-slate-200 hover:border-blue-400 text-[10px] font-medium"
                        >
                          <FileText className="w-3 h-3 text-blue-600" />
                          <span>{isPdf ? 'PDF Doc' : (ev.originalFilename || 'Photo Proof')}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
              {Array.isArray(reviewingTask.reviewHistory) && reviewingTask.reviewHistory.length > 0 && (
                <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-600">
                  <span className="font-bold text-slate-800">Previous Review History:</span>
                  <div className="mt-1 space-y-1">
                    {reviewingTask.reviewHistory.slice(0, 3).map((h) => (
                      <div key={h.id}>
                        <span className="font-semibold text-slate-700">{h.actorRole || h.reviewerRole || 'Reviewer'}:</span> {h.decision}
                        {(h.notes || h.comments) ? ` (${h.notes || h.comments})` : ''}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Decision Selectors (4 Candidate Decisions) */}
            <div className="space-y-2 pt-1">
              <label className="block font-bold text-slate-700">Candidate Action</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => { setReviewAction('approve'); setReviewError(''); }}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'approve'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                  <span>✓ Approve & Complete</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setReviewAction('approve_only'); setReviewError(''); }}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'approve_only'
                      ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                  <span>✓ Feedback Only</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setReviewAction('request_revision'); setReviewError(''); }}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'request_revision'
                      ? 'bg-orange-50 border-orange-500 text-orange-900 ring-2 ring-orange-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <RefreshCw className="w-4 h-4 mx-auto mb-1 text-orange-600" />
                  <span>↻ Request Revision</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setReviewAction('reject'); setReviewError(''); }}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'reject'
                      ? 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <XCircle className="w-4 h-4 mx-auto mb-1 text-rose-600" />
                  <span>✕ Reject</span>
                </button>
              </div>
            </div>

            {/* Error banner if validation fails */}
            {reviewError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            {/* Feedback / Instructions textarea */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">
                {reviewAction === 'request_revision' ? 'Required Correction Notes *' : 'Feedback / Remarks for Campaign Manager'}
              </label>
              <textarea
                rows={3}
                placeholder={
                  reviewAction === 'request_revision'
                    ? 'State specifically what needs to be verified or corrected by the field team...'
                    : 'Add sign-off comments for the campaign records...'
                }
                value={reviewFeedback}
                onChange={(e) => {
                  setReviewFeedback(e.target.value);
                  if (reviewError) setReviewError('');
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReviewingTask(null)}
                className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReview}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
              >
                Confirm Decision
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      <CreateCandidateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        candidate={candidate}
        managers={managers}
        onCreateTask={onCreateCMTask}
      />

      {/* Batch 4: Multi-Volunteer Assignment & Reassignment Manager Modal */}
      {managingTask && (
        <TaskMultiAssignmentManager
          task={managingTask}
          taskSource={managingTask.source || 'scoped_tasks'}
          actorRole="candidate"
          onUpdated={onRetryTasks}
          onClose={() => setManagingTask(null)}
        />
      )}
    </div>
  );
};
