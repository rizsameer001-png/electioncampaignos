import React, { useState } from 'react';
import { CheckSquare, Plus, CheckCircle2, Clock, AlertCircle, ChevronRight, X } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export function UpcomingTasksWidget({ initialTasks, onAddTask }) {
  const [tasks, setTasks] = useState(initialTasks || [
    { id: 't1', title: 'Verify Polling Booth #42-48 Voter Lists', priority: 'Urgent', status: 'Pending', assignee: 'Rajesh Kumar', dueDate: 'Today, 5:00 PM' },
    { id: 't2', title: 'Draft Handloom Weaver Community Speech', priority: 'High', status: 'In Progress', assignee: 'AI Assistant', dueDate: 'Tomorrow, 10:00 AM' },
    { id: 't3', title: 'Coordinate Door-to-Door Canvassing in Ward 12', priority: 'Medium', status: 'Pending', assignee: 'Priya Sharma', dueDate: 'Aug 8, 2026' },
    { id: 't4', title: 'File ECI Weekly Expenditure Disclosure Form', priority: 'High', status: 'Completed', assignee: 'Finance Team', dueDate: 'Aug 5, 2026' }
  ]);

  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState('Medium');

  const handleToggle = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' } : t));
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newTask = {
      id: `t_${Date.now()}`,
      title: newTitle.trim(),
      priority: newPriority,
      status: 'Pending',
      assignee: 'Campaign Lead',
      dueDate: 'Aug 10, 2026'
    };
    setTasks([newTask, ...tasks]);
    if (onAddTask) onAddTask(newTask);
    setNewTitle('');
    setShowModal(false);
  };

  // Recharts Data
  const completedCount = tasks.filter(t => t.status === 'Completed').length;
  const pendingCount = tasks.filter(t => t.status !== 'Completed').length;
  const urgentCount = tasks.filter(t => t.priority === 'Urgent' && t.status !== 'Completed').length;

  const chartData = [
    { name: 'Completed', value: completedCount, color: '#10b981' },
    { name: 'Pending / In Progress', value: pendingCount - urgentCount, color: '#3b82f6' },
    { name: 'Urgent Pending', value: urgentCount, color: '#ef4444' }
  ];

  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        {/* Widget Header */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Campaign Action Checklist & Tasks</h3>
              <p className="text-xs text-slate-500">Track booth assignments & compliance deliverables</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Recharts Mini Progress Ring */}
            <div className="w-10 h-10 relative hidden sm:block">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    innerRadius={12}
                    outerRadius={18}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        </div>

        {/* Task List */}
        <div className="space-y-2">
          {tasks.map((t) => (
            <div
              key={t.id}
              className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 text-xs ${
                t.status === 'Completed'
                  ? 'bg-slate-50 border-slate-200 opacity-60'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                <button
                  onClick={() => handleToggle(t.id)}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    t.status === 'Completed'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 hover:border-blue-500 bg-white'
                  }`}
                >
                  {t.status === 'Completed' && <CheckCircle2 className="w-4 h-4" />}
                </button>
                <div className="truncate">
                  <p className={`font-bold text-slate-900 truncate ${t.status === 'Completed' ? 'line-through text-slate-400' : ''}`}>
                    {t.title}
                  </p>
                  <div className="flex items-center space-x-2 text-[10px] text-slate-500 mt-0.5">
                    <span>Assignee: <strong>{t.assignee}</strong></span>
                    <span>•</span>
                    <span>Due: {t.dueDate}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase ${
                  t.priority === 'Urgent' ? 'bg-rose-100 text-rose-800' :
                  t.priority === 'High' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  {t.priority}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Task Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Create Campaign Deliverable</h3>
              <button onClick={() => setShowModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule press meet for Weaver Union..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority Level</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-hidden text-xs"
                >
                  <option value="Urgent">Urgent (Immediate Action)</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
