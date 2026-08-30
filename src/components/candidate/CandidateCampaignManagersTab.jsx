import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  MapPin,
  CheckSquare,
  BarChart3,
  Award,
  Phone,
  Mail,
  ChevronRight,
  Sparkles,
  Search,
  Filter
} from 'lucide-react';
import { AssignManagerModal } from './AssignManagerModal.jsx';

export const CandidateCampaignManagersTab = ({
  candidate,
  managers = [],
  onAssignManager,
  onOpenCreateTaskForManager,
  onNavigateTab
}) => {
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManager, setSelectedManager] = useState(null);

  const filteredManagers = managers.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.designation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.operationalScope.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-managers-root">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span>Assigned Campaign Managers ({managers.length})</span>
            </h2>
            <p className="text-xs text-slate-500">
              Manage field commanders, operational scopes, volunteer rosters, and delegation for {candidate?.name}
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsAssignModalOpen(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>Assign Existing Campaign Manager</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by manager name, designation, or assigned zone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <span className="text-xs font-bold text-slate-500">
            Showing {filteredManagers.length} of {managers.length}
          </span>
        </div>
      </div>

      {/* Campaign Managers Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredManagers.map((mgr) => (
          <div
            key={mgr.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-blue-300 hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              {/* Profile Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={mgr.avatar}
                    alt={mgr.name}
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 text-sm truncate">{mgr.name}</h3>
                    <p className="text-xs font-bold text-blue-600 truncate">{mgr.designation}</p>
                    <span className="inline-block mt-0.5 px-2 py-0.2 bg-emerald-100 text-emerald-800 rounded text-[9px] font-black uppercase">
                      {mgr.status}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-slate-900 block">{mgr.performanceScore}%</span>
                  <span className="text-[10px] text-slate-400 font-bold">Performance</span>
                </div>
              </div>

              {/* Operational Scope */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex items-center space-x-1.5 text-slate-500 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-bold text-slate-800 truncate">{mgr.operationalScope}</span>
                </div>
                <div className="text-[11px] text-slate-500 pl-5">
                  {mgr.boothsCount} Booths • {mgr.wardsCount} Wards
                </div>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase">Volunteers</span>
                  <span className="font-black text-slate-900 text-sm">{mgr.assignedVolunteersCount}</span>
                </div>
                <div className="p-2 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[9px] text-blue-600 font-bold block uppercase">Active Tasks</span>
                  <span className="font-black text-blue-700 text-sm">{mgr.activeTasksCount}</span>
                </div>
                <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[9px] text-emerald-600 font-bold block uppercase">Completed</span>
                  <span className="font-black text-emerald-700 text-sm">{mgr.completedTasksCount}</span>
                </div>
              </div>
            </div>

            {/* Actions Toolbar */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                onClick={() => onOpenCreateTaskForManager(mgr)}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Assign Task</span>
              </button>

              <button
                onClick={() => onNavigateTab('tasks')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                View Tasks
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Assign Manager Modal */}
      <AssignManagerModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        candidate={candidate}
        onAssignManager={onAssignManager}
      />
    </div>
  );
};
