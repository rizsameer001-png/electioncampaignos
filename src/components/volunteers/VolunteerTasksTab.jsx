// src/components/volunteers/VolunteerTasksTab.jsx

import React, { useState } from 'react';
import {
  Target,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Filter,
  CheckSquare,
  Sparkles
} from 'lucide-react';

export const VolunteerTasksTab = ({
  tasks = [],
  onOpenTaskModal,
  onUpdateTaskStatus
}) => {
  const [filterStatus, setFilterStatus] = useState('All');
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const filteredTasks = safeTasks.filter((t) => {
    if (filterStatus === 'All') return true;
    return t.status === filterStatus;
  });

  const priorityColors = {
    High: 'bg-rose-100 text-rose-800 border-rose-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Normal: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Filter Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Target className="w-5 h-5 text-blue-600" />
            <span>My Ground Tasks ({safeTasks.length})</span>
          </h2>
          <p className="text-xs text-slate-500">
            Action items assigned to you by Booth Coordinator & Campaign Manager
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
          {['All', 'Pending', 'In Progress', 'Completed'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterStatus === st
                  ? 'bg-white text-blue-600 shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks Grid */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
          <p className="font-bold text-slate-700 text-sm">No tasks currently assigned to you</p>
          <p>Action items will automatically appear here when assigned directly to you by your campaign coordinator or lead.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map((tsk) => (
            <div
              key={tsk.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs hover:border-blue-200 transition-all space-y-3.5 flex flex-col justify-between"
            >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${priorityColors[tsk.priority] || priorityColors.Normal}`}>
                  {tsk.priority === 'High' && '🔴 '}
                  {tsk.priority === 'Medium' && '🟡 '}
                  {tsk.priority === 'Normal' && '🟢 '}
                  {tsk.priority} Priority
                </span>

                <span
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md ${
                    tsk.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : tsk.status === 'In Progress'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {tsk.status}
                </span>
              </div>

              <h3 className="text-base font-black text-slate-900">{tsk.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                {tsk.description}
              </p>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1 text-xs text-slate-600">
                <div className="flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800">{tsk.location}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800">{tsk.time}</span>
                </div>
              </div>

              {tsk.notes && (
                <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-100 text-[11px] text-emerald-800">
                  <strong>Notes:</strong> {tsk.notes}
                </div>
              )}
            </div>

            {/* Actions & Lifecycle bar */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">Lifecycle:</span>
                <span className="font-bold text-slate-700">Pending → In Progress → Completed</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onOpenTaskModal(tsk)}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1"
                >
                  <span>{tsk.status === 'Completed' ? 'View Proof' : 'Update / Start'}</span>
                  <span>→</span>
                </button>

                {tsk.status !== 'Completed' ? (
                  <button
                    onClick={() => onUpdateTaskStatus(tsk.id, 'Completed')}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center justify-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Quick Complete</span>
                  </button>
                ) : (
                  <div className="py-2 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl flex items-center justify-center space-x-1 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
};
