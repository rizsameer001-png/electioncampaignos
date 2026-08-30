import React, { useState } from 'react';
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
  MessageSquare
} from 'lucide-react';
import { CreateCandidateTaskModal } from './CreateCandidateTaskModal.jsx';

export const CandidateTasksTab = ({
  candidate,
  managers = [],
  personalTasks = [],
  cmTasks = [],
  onCreatePersonalTask,
  onTogglePersonalTask,
  onCreateCMTask,
  onReviewCMTask
}) => {
  const [activeSubTab, setActiveSubTab] = useState('personal'); // 'personal', 'cm_tasks'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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
  const [reviewAction, setReviewAction] = useState('approve'); // 'approve', 'request_revision'
  const [reviewFeedback, setReviewFeedback] = useState('');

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

  const handleConfirmReview = () => {
    if (!reviewingTask) return;
    onReviewCMTask(reviewingTask.id, reviewAction, reviewFeedback);
    setReviewingTask(null);
    setReviewFeedback('');
  };

  // Filtered lists
  const filteredPersonal = personalTasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status.toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  const filteredCM = cmTasks.filter((t) => {
    const matchSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignedManagerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status.toLowerCase().replace(/\s+/g, '_') === statusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-tasks-root">
      {/* Header & Sub-Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <CheckSquare className="w-5 h-5 text-blue-600" />
              <span>Candidate Task Management & Delegation Hub</span>
            </h2>
            <p className="text-xs text-slate-500">
              Personal campaign duties, manager delegation, and submission verification queue
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeSubTab === 'personal' ? (
              <button
                onClick={() => setShowPersonalTaskForm(!showPersonalTaskForm)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Personal Task</span>
              </button>
            ) : (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Assign Manager Task</span>
              </button>
            )}
          </div>
        </div>

        {/* View Switcher & Filters */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => {
                setActiveSubTab('personal');
                setStatusFilter('all');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeSubTab === 'personal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>My Personal Tasks ({personalTasks.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveSubTab('cm_tasks');
                setStatusFilter('all');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                activeSubTab === 'cm_tasks'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Campaign Manager Tasks ({cmTasks.length})</span>
              {cmTasks.filter((t) => t.status === 'Submitted for Review').length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted_for_review">Submitted for Review</option>
              <option value="completed">Completed</option>
              <option value="overdue">Overdue</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Add Personal Task Form */}
      {showPersonalTaskForm && activeSubTab === 'personal' && (
        <form
          onSubmit={handleCreatePersonalSubmit}
          className="p-5 bg-blue-50/60 rounded-2xl border border-blue-200 space-y-3 text-xs animate-in slide-in-from-top-2 duration-150"
        >
          <div className="flex items-center justify-between font-bold text-blue-950">
            <span>Add Personal Campaign Agenda Item</span>
            <button
              type="button"
              onClick={() => setShowPersonalTaskForm(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <input
                type="text"
                placeholder="Task title (e.g., Prepare speech notes for Weavers convention)..."
                value={personalForm.title}
                onChange={(e) => setPersonalForm({ ...personalForm, title: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <select
                value={personalForm.priority}
                onChange={(e) => setPersonalForm({ ...personalForm, priority: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 outline-none"
              >
                <option value="Urgent">🚨 Urgent</option>
                <option value="High">⚡ High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Location (e.g., Assi Ghat Stage)"
              value={personalForm.location}
              onChange={(e) => setPersonalForm({ ...personalForm, location: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none"
            />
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
        </form>
      )}

      {/* Sub-view 1: My Personal Tasks List */}
      {activeSubTab === 'personal' && (
        <div className="space-y-3">
          {filteredPersonal.map((task) => (
            <div
              key={task.id}
              className={`p-4 bg-white rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs shadow-2xs ${
                task.status === 'Completed'
                  ? 'border-emerald-200 bg-emerald-50/20'
                  : task.status === 'Overdue'
                  ? 'border-rose-200'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start space-x-3">
                <button
                  onClick={() => onTogglePersonalTask(task.id)}
                  className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                    task.status === 'Completed'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 hover:border-blue-500 bg-white'
                  }`}
                >
                  {task.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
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
                    {task.status === 'Overdue' && (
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
                    task.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {task.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-view 2: Campaign Manager Tasks List with Candidate Review Action */}
      {activeSubTab === 'cm_tasks' && (
        <div className="space-y-4">
          {filteredCM.map((task) => (
            <div
              key={task.id}
              className={`p-5 bg-white rounded-2xl border transition-all space-y-3 text-xs shadow-2xs ${
                task.status === 'Submitted for Review'
                  ? 'border-amber-300 bg-amber-50/20'
                  : task.status === 'Completed'
                  ? 'border-emerald-200'
                  : task.status === 'Overdue'
                  ? 'border-rose-300'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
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
                    <span className="text-slate-400 font-bold text-[10px]">
                      Assigned to: <strong className="text-slate-900">{task.assignedManagerName}</strong> ({task.managerDesignation})
                    </span>
                  </div>

                  <h3 className="font-black text-sm text-slate-900">{task.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">{task.description}</p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                      <span>{task.operationalScope}</span>
                    </span>
                    <span>•</span>
                    <span>Booths: {task.boothsRelated}</span>
                    <span>•</span>
                    <span>Due: {task.dueDate}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-full font-black text-[10px] uppercase ${
                      task.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : task.status === 'Submitted for Review'
                        ? 'bg-amber-100 text-amber-800 animate-pulse'
                        : task.status === 'Overdue'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {task.status}
                  </span>

                  {/* Review Action Trigger if submitted */}
                  {task.status === 'Submitted for Review' && (
                    <button
                      onClick={() => setReviewingTask(task)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-95"
                    >
                      Candidate Sign-Off
                    </button>
                  )}
                </div>
              </div>

              {/* Submission Notes & Review Feedback */}
              {task.submissionNotes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Manager Submission Notes</div>
                  <p className="text-slate-700 font-medium">{task.submissionNotes}</p>
                  {task.attachmentUrl && (
                    <div className="pt-1">
                      <a
                        href={task.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-blue-600 hover:underline font-bold text-[11px]"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>View Verified Field Attachment (.pdf)</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {task.reviewFeedback && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Candidate Feedback:</strong> {task.reviewFeedback}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review Submission Modal Dialog */}
      {reviewingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <CheckSquare className="w-5 h-5 text-amber-600" />
                <span>Review Manager Task Submission</span>
              </h3>
              <button
                onClick={() => setReviewingTask(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-sm text-slate-900">{reviewingTask.title}</div>
              <div className="text-slate-500">
                Submitted by: <strong>{reviewingTask.assignedManagerName}</strong>
              </div>
              {reviewingTask.submissionNotes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700">
                  {reviewingTask.submissionNotes}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <label className="block font-bold text-slate-700">Candidate Action</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReviewAction('approve')}
                  className={`p-3 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'approve'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  ✓ Approve & Mark Done
                </button>
                <button
                  type="button"
                  onClick={() => setReviewAction('request_revision')}
                  className={`p-3 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                    reviewAction === 'request_revision'
                      ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  ⚠ Request Revision
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Feedback / Remarks</label>
              <textarea
                rows={3}
                placeholder="Add comments for the Campaign Manager..."
                value={reviewFeedback}
                onChange={(e) => setReviewFeedback(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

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
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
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
    </div>
  );
};
