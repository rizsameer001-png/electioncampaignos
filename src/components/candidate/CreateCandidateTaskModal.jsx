import React, { useState } from 'react';
import {
  X,
  CheckSquare,
  Users,
  Calendar,
  AlertTriangle,
  MapPin,
  Paperclip,
  FileText
} from 'lucide-react';

export const CreateCandidateTaskModal = ({
  isOpen,
  onClose,
  candidate,
  managers = [],
  preselectedManager = null,
  onCreateTask
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedManagerId, setAssignedManagerId] = useState(
    preselectedManager?.managerId || (managers[0]?.managerId || '')
  );
  const [priority, setPriority] = useState('High');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [operationalScope, setOperationalScope] = useState(
    preselectedManager?.operationalScope || 'Zone 1: Cantt. Urban Core'
  );
  const [boothsRelated, setBoothsRelated] = useState('');
  const [instructions, setInstructions] = useState('');

  if (!isOpen) return null;

  const handleManagerChange = (e) => {
    const mgrId = e.target.value;
    setAssignedManagerId(mgrId);
    const mgr = managers.find((m) => m.managerId === mgrId);
    if (mgr) {
      setOperationalScope(mgr.operationalScope);
      setBoothsRelated(`${mgr.boothsCount} booths in ${mgr.operationalScope}`);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const mgr = managers.find((m) => m.managerId === assignedManagerId) || managers[0];

    onCreateTask({
      title,
      description,
      assignedManagerId,
      assignedManagerName: mgr?.name || 'Campaign Manager',
      managerDesignation: mgr?.designation || 'Zonal Lead',
      operationalScope,
      priority,
      startDate,
      dueDate,
      boothsRelated: boothsRelated || 'Assigned Scoped Booths',
      instructions
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-10">
          <div className="space-y-0.5">
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <CheckSquare className="w-5 h-5 text-blue-600" />
              <span>Delegate Task to Campaign Manager</span>
            </h3>
            <p className="text-xs text-slate-500">
              Direct candidate mandate assigned to zonal operational manager
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Task Title *</label>
            <input
              type="text"
              placeholder="e.g., Door-to-Door Verification of 45 Booths in Ward 4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Description & Objective</label>
            <textarea
              rows={3}
              placeholder="Provide context and targets for the field team..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Assign to Manager *</label>
              <select
                value={assignedManagerId}
                onChange={handleManagerChange}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                {managers.map((m) => (
                  <option key={m.id} value={m.managerId}>
                    {m.name} ({m.designation})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Urgent">🚨 Urgent (Immediate Action)</option>
                <option value="High">⚡ High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Due Date *</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Operational Scope / Related Booths</label>
            <input
              type="text"
              placeholder="e.g., Booths #10 to #42 in Ward 2"
              value={boothsRelated}
              onChange={(e) => setBoothsRelated(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">Special Instructions for Field Commander</label>
            <textarea
              rows={2}
              placeholder="e.g., Upload voter registration logs and sign-off sheets upon completion..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Dispatch Task</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
