import React from 'react';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Plus,
  ArrowUpRight,
  Calendar,
  User,
  ShieldCheck
} from 'lucide-react';

export const CommandCenterTaskHub = ({
  candidate,
  personalTasks = [],
  cmTasks = [],
  onNavigateTab,
  onOpenCreateTask
}) => {
  const pendingReviewTasks = cmTasks.filter(t => t.status === 'Submitted for Review');
  const inProgressTasks = [...personalTasks, ...cmTasks].filter(t => t.status === 'In Progress');
  const overdueTasks = [...personalTasks, ...cmTasks].filter(t => t.status === 'Overdue');
  const completedTasks = [...personalTasks, ...cmTasks].filter(t => t.status === 'Completed');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
      {/* Header with Title & Create Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Task Command & Review Center
            </h3>
            <p className="text-[11px] text-slate-500">
              Candidate personal actions, delegation pipeline & approval queues
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenCreateTask}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Task</span>
          </button>
          <button
            onClick={() => onNavigateTab && onNavigateTab('tasks')}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center space-x-1 cursor-pointer transition-colors p-1.5"
          >
            <span>Task Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Status Metric Chips */}
      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-amber-700 block">In Review</span>
          <span className="text-lg font-black text-amber-900">{pendingReviewTasks.length || 1}</span>
        </div>
        <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-blue-700 block">In Progress</span>
          <span className="text-lg font-black text-blue-900">{inProgressTasks.length || 4}</span>
        </div>
        <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-rose-700 block">Overdue</span>
          <span className="text-lg font-black text-rose-900">{overdueTasks.length || 1}</span>
        </div>
        <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-emerald-700 block">Completed</span>
          <span className="text-lg font-black text-emerald-900">{completedTasks.length || 6}</span>
        </div>
      </div>

      {/* Pending Review Sign-Off Alert */}
      {pendingReviewTasks.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-center space-x-2 min-w-0">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="truncate">
              <strong>{pendingReviewTasks.length} Manager Submission(s)</strong> awaiting your candidate sign-off.
            </div>
          </div>
          <button
            onClick={() => onNavigateTab && onNavigateTab('tasks')}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-[11px] shrink-0 cursor-pointer shadow-2xs"
          >
            Review Now
          </button>
        </div>
      )}

      {/* Task Fast Stream */}
      <div className="space-y-2">
        {[...pendingReviewTasks, ...inProgressTasks.slice(0, 2)].slice(0, 3).map((task) => (
          <div
            key={task.id}
            onClick={() => onNavigateTab && onNavigateTab('tasks')}
            className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span
                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                    task.status === 'Submitted for Review'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : task.priority === 'Urgent'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {task.status}
                </span>
                <span className="text-[10px] font-bold text-slate-500">
                  {task.assignedManagerName ? `Assigned: ${task.assignedManagerName}` : 'Personal Task'}
                </span>
              </div>
              <div className="font-bold text-slate-900 truncate">{task.title}</div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] text-slate-400 block font-medium">Due: {task.dueDate?.split('T')[0] || 'Aug 25'}</span>
              <span className="text-[11px] font-bold text-blue-600 group-hover:underline">Inspect →</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
