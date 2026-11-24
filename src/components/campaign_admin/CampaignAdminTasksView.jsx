import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  Clock,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  User,
  MapPin,
  Calendar,
  X,
  AlertTriangle,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import {
  createCandidateTaskForCM,
  fetchCandidateCMTasksFromAPI,
  updateCandidateCMTask
} from '../../services/candidateDashboardService.js';

export const CampaignAdminTasksView = ({ campaign, onAddTask, onUpdateTask, onRefreshCampaign }) => {
  const [tasks, setTasks] = useState(campaign.tasks || []);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'high', 'in_progress', 'completed', 'blocked', 'overdue'
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  const candidateId = campaign?.candidate?.id || '';
  const managersList = Array.isArray(campaign?.managersList) ? campaign.managersList : [];
  const defaultManager = managersList[0] || campaign?.manager || null;
  const defaultConstituency = campaign?.constituency?.name || 'Constituency Scope';

  useEffect(() => {
    setTasks(Array.isArray(campaign.tasks) ? campaign.tasks : []);
  }, [campaign?.tasks]);

  useEffect(() => {
    if (!candidateId) return;
    fetchCandidateCMTasksFromAPI(candidateId)
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setTasks(rows.map((r) => ({
            ...r,
            assignedTo: r.assignedManagerName || r.assignedTo || defaultManager?.name || 'Assigned Team',
            location: r.operationalScope || r.zone || defaultConstituency,
            deadline: r.dueDate ? new Date(r.dueDate).toLocaleDateString() : 'Scheduled'
          })));
        }
      })
      .catch(() => {});
  }, [candidateId]);

  // New Task Form
  const [newTask, setNewTask] = useState({
    title: '',
    task: '',
    assignedTo: defaultManager?.name || '',
    managerId: defaultManager?.id || defaultManager?.managerId || '',
    assignedRole: 'Campaign Manager',
    priority: 'High',
    priorityCode: 'high',
    deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    location: defaultConstituency,
    description: '',
    status: 'Assigned',
    statusCode: 'assigned'
  });

  // Calculate task summary counts
  const highPriorityCount = tasks.filter((t) => t.priorityCode === 'high' || t.priority === 'High').length;
  const inProgressCount = tasks.filter((t) => t.statusCode === 'in_progress' || t.status === 'In Progress').length;
  const completedCount = tasks.filter((t) => t.statusCode === 'completed' || t.status === 'Completed').length;
  const blockedCount = tasks.filter((t) => t.statusCode === 'blocked' || t.status === 'Blocked').length;
  const overdueCount = tasks.filter((t) => t.statusCode === 'overdue' || t.status === 'Overdue').length;

  const filteredTasks = tasks.filter((t) => {
    let matchesFilter = true;
    if (activeFilter === 'high') matchesFilter = t.priorityCode === 'high' || t.priority === 'High';
    else if (activeFilter === 'in_progress') matchesFilter = t.statusCode === 'in_progress' || t.status === 'In Progress';
    else if (activeFilter === 'completed') matchesFilter = t.statusCode === 'completed' || t.status === 'Completed';
    else if (activeFilter === 'blocked') matchesFilter = t.statusCode === 'blocked' || t.status === 'Blocked';
    else if (activeFilter === 'overdue') matchesFilter = t.statusCode === 'overdue' || t.status === 'Overdue';

    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignedTo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title || isSaving) return;
    setActionError('');
    setIsSaving(true);
    try {
      const selectedMgr = managersList.find((m) => String(m.id || m.managerId) === String(newTask.managerId)) || defaultManager;
      const created = candidateId
        ? await createCandidateTaskForCM(candidateId, {
            campaignId: campaign?.dbId || campaign?.id,
            title: newTask.title.trim(),
            description: newTask.description,
            assignedManagerId: selectedMgr?.id || selectedMgr?.managerId || newTask.managerId || undefined,
            assignedManagerName: selectedMgr?.name || newTask.assignedTo || undefined,
            operationalScope: newTask.location || defaultConstituency,
            priority: newTask.priority,
            dueDate: newTask.deadline,
            status: 'Assigned',
            taskRoute: 'manager_mandate'
          })
        : { id: `tsk-${Date.now()}`, ...newTask, task: newTask.title };

      const normalizedCreated = {
        ...created,
        assignedTo: created.assignedManagerName || selectedMgr?.name || newTask.assignedTo || 'Assigned Team',
        location: created.operationalScope || newTask.location || defaultConstituency,
        deadline: created.dueDate ? new Date(created.dueDate).toLocaleDateString() : newTask.deadline
      };

      setTasks((prev) => [normalizedCreated, ...prev]);
      if (onAddTask) onAddTask(normalizedCreated);
      if (typeof onRefreshCampaign === 'function') onRefreshCampaign();
      setIsCreateModalOpen(false);
      setNewTask({
        title: '',
        task: '',
        assignedTo: defaultManager?.name || '',
        managerId: defaultManager?.id || defaultManager?.managerId || '',
        assignedRole: 'Campaign Manager',
        priority: 'High',
        priorityCode: 'high',
        deadline: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        location: defaultConstituency,
        description: '',
        status: 'Assigned',
        statusCode: 'assigned'
      });
    } catch (err) {
      setActionError(err?.message || 'Failed to persist task in PostgreSQL');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCycleStatus = async (id, currentStatus) => {
    let nextStatus = 'In Progress';
    let nextCode = 'in_progress';
    if (currentStatus === 'Pending' || currentStatus === 'pending' || currentStatus === 'Assigned') {
      nextStatus = 'In Progress';
      nextCode = 'in_progress';
    } else if (currentStatus === 'In Progress' || currentStatus === 'in_progress') {
      nextStatus = 'Submitted for Review';
      nextCode = 'submitted_for_review';
    } else {
      nextStatus = 'Assigned';
      nextCode = 'assigned';
    }

    const updated = tasks.map((t) => (t.id === id ? { ...t, status: nextStatus, statusCode: nextCode } : t));
    setTasks(updated);
    if (candidateId) {
      updateCandidateCMTask(id, { status: nextStatus }, candidateId).catch((err) => {
        setActionError(err?.message || 'Failed to update task status');
      });
    }
    if (onUpdateTask) onUpdateTask(id, { status: nextStatus, statusCode: nextCode });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Simplified Question Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Task Management Engine</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Who needs to do what, by when?</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Tasks</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Streamlined task delegation for ground volunteers, booth managers, and field survey squads.
            </p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Task</span>
          </button>
        </div>

        {/* Task Summary Counters (Exact prompt requirements) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveFilter('all')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">All Tasks</div>
            <div className="text-lg font-black mt-0.5">{tasks.length}</div>
          </button>

          <button
            onClick={() => setActiveFilter('high')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'high'
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-rose-50/70 border-rose-200 text-rose-900 hover:bg-rose-100'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">🔴 High Priority</div>
            <div className="text-lg font-black mt-0.5">{highPriorityCount}</div>
          </button>

          <button
            onClick={() => setActiveFilter('in_progress')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'in_progress'
                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                : 'bg-amber-50/70 border-amber-200 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">🟡 In Progress</div>
            <div className="text-lg font-black mt-0.5">{inProgressCount}</div>
          </button>

          <button
            onClick={() => setActiveFilter('completed')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'completed'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">🟢 Completed</div>
            <div className="text-lg font-black mt-0.5">{completedCount}</div>
          </button>

          <button
            onClick={() => setActiveFilter('blocked')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'blocked'
                ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
                : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">⚫ Blocked</div>
            <div className="text-lg font-black mt-0.5">{blockedCount}</div>
          </button>

          <button
            onClick={() => setActiveFilter('overdue')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              activeFilter === 'overdue'
                ? 'bg-red-700 text-white border-red-700 shadow-xs'
                : 'bg-red-50/70 border-red-200 text-red-900 hover:bg-red-100'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">⏰ Overdue</div>
            <div className="text-lg font-black mt-0.5">{overdueCount}</div>
          </button>
        </div>

        {/* Search */}
        <div className="relative pt-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Search tasks by title, assigned team member, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>
      </div>

      {/* Task List / Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Task Name</th>
                <th className="py-3.5 px-4">Assigned To</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Deadline</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Status Lifecycle</th>
                <th className="py-3.5 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredTasks.map((task) => {
                const isHigh = task.priorityCode === 'high' || task.priority === 'High';
                const isMed = task.priorityCode === 'medium' || task.priority === 'Medium';
                const isOverdue = task.statusCode === 'overdue' || task.status === 'Overdue';
                const isCompleted = task.statusCode === 'completed' || task.status === 'Completed';
                const isInProgress = task.statusCode === 'in_progress' || task.status === 'In Progress';
                const isBlocked = task.statusCode === 'blocked' || task.status === 'Blocked';

                return (
                  <tr key={task.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{task.title || task.task}</div>
                      {task.description && (
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{task.description}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-bold text-slate-800">{task.assignedTo}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          isHigh
                            ? 'bg-rose-100 text-rose-800'
                            : isMed
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isHigh ? '🔴 High' : isMed ? '🟡 Medium' : '⚪ Low'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`flex items-center space-x-1 ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-600'}`}>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{task.deadline}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{task.location}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        onClick={() => handleCycleStatus(task.id, task.status)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors flex items-center space-x-1 ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : isInProgress
                            ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            : isBlocked
                            ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                            : isOverdue
                            ? 'bg-red-100 text-red-800 hover:bg-red-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                        title="Click to cycle status: Pending → In Progress → Completed"
                      >
                        <span>
                          {isCompleted
                            ? '🟢 Completed'
                            : isInProgress
                            ? '🟡 In Progress'
                            : isBlocked
                            ? '⚫ Blocked'
                            : isOverdue
                            ? '⏰ Overdue'
                            : '⚪ Pending'}
                        </span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleCycleStatus(task.id, task.status)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                      >
                        {isCompleted ? 'Reopen' : 'Advance →'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Task Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <CheckSquare className="w-4 h-4 text-blue-600" />
                <span>Create Task (Who, What, When?)</span>
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">What needs to be done? (Task Name) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Complete Booth 45 survey, Distribute pamphlets in Ward 3"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {actionError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-bold">
                  {actionError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assign To Manager *</label>
                  {managersList.length > 0 ? (
                    <select
                      value={newTask.managerId}
                      onChange={(e) => {
                        const m = managersList.find((item) => String(item.id || item.managerId) === e.target.value);
                        setNewTask({
                          ...newTask,
                          managerId: e.target.value,
                          assignedTo: m?.name || ''
                        });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                    >
                      {managersList.map((m) => (
                        <option key={m.id || m.managerId} value={m.id || m.managerId}>
                          {m.name} ({m.role || 'Campaign Manager'})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Select or enter manager name"
                      value={newTask.assignedTo}
                      onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Priority Level *</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) =>
                      setNewTask({
                        ...newTask,
                        priority: e.target.value,
                        priorityCode: e.target.value.toLowerCase()
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                  >
                    <option value="High">🔴 High Priority</option>
                    <option value="Medium">🟡 Medium Priority</option>
                    <option value="Low">⚪ Low Priority</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Deadline *</label>
                  <input
                    type="date"
                    required
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Location / Booth *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Booth 45, Ward 4"
                    value={newTask.location}
                    onChange={(e) => setNewTask({ ...newTask, location: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Task Instructions / Details</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Complete household forms for 180 families living in lanes 1 to 4."
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
