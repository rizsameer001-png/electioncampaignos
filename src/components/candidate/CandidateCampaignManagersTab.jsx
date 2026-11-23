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
  Filter,
  Check,
  Edit2,
  Trash2,
  Lock,
  History,
  AlertCircle,
  Clock,
  Layers,
  X
} from 'lucide-react';
import { AssignManagerModal } from './AssignManagerModal.jsx';
import {
  updateManagerAssignmentInService,
  deactivateManagerAssignmentInService
} from '../../services/candidateDashboardService.js';

export const CandidateCampaignManagersTab = ({
  candidate,
  managers = [],
  onAssignManager,
  onOpenCreateTaskForManager,
  onNavigateTab,
  onRefreshManagers
}) => {
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [designationFilter, setDesignationFilter] = useState('ALL');
  const [editingManager, setEditingManager] = useState(null);
  const [deactivatingManager, setDeactivatingManager] = useState(null);
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const filteredManagers = managers.filter((m) => {
    const matchesSearch =
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.designation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.operationalScope?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDesignation =
      designationFilter === 'ALL' || m.designation === designationFilter;

    return matchesSearch && matchesDesignation;
  });

  const totalBooths = managers.reduce((acc, m) => acc + (Number(m.boothsCount) || 0), 0);
  const totalWards = managers.reduce((acc, m) => acc + (Number(m.wardsCount) || 0), 0);
  const totalVolunteers = managers.reduce((acc, m) => acc + (Number(m.assignedVolunteersCount) || 0), 0);

  const handleFetchAuditTrail = async () => {
    setShowAuditTrail(true);
    setIsLoadingLogs(true);
    try {
      const token =
        localStorage.getItem('campaign_os_token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('token') ||
        '';
      if (!token || token.startsWith('jwt-')) {
        throw new Error('Authentication required to view assignment audit logs.');
      }
      const res = await fetch('/api/campaign-managers/assignments/audit-trail?limit=25', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAuditLogs(data.data || []);
      }
    } catch (err) {
      console.warn('Error fetching audit trail:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const handleConfirmDeactivation = async (mgr) => {
    try {
      await deactivateManagerAssignmentInService(candidate?.id, mgr.managerId, mgr.assignmentId);
      if (onRefreshManagers) onRefreshManagers();
      setDeactivatingManager(null);
    } catch (err) {
      console.error('Error deactivating manager:', err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-managers-root">
      {/* Top Banner & KPI Strip */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 rounded-lg text-[10px] font-bold border border-blue-400/30">
                Command & Delegation System
              </span>
              <span className="text-slate-400 text-xs font-medium">Candidate Multi-Tenant Boundary</span>
            </div>
            <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
              <Users className="w-6 h-6 text-blue-400" />
              <span>Campaign Manager Control ({managers.length})</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Assign existing campaign managers, delegate operational scopes (Wards & Booths), monitor field command efficiency, and maintain immutable audit compliance for {candidate?.name}.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleFetchAuditTrail}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-all border border-slate-700 flex items-center space-x-2 cursor-pointer shadow-xs active:scale-95"
            >
              <History className="w-4 h-4 text-blue-400" />
              <span>Audit Trail</span>
            </button>

            <button
              onClick={() => setIsAssignModalOpen(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Campaign Manager</span>
            </button>
          </div>
        </div>

        {/* Scoped Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800 text-xs">
          <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Active Managers</span>
            <strong className="text-lg font-black text-white">{managers.length}</strong>
            <span className="text-[10px] text-emerald-400 font-medium block">All Deployed</span>
          </div>

          <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Scoped Booths</span>
            <strong className="text-lg font-black text-blue-400">{totalBooths} Booths</strong>
            <span className="text-[10px] text-slate-400 font-medium block">Under Direct Supervision</span>
          </div>

          <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Covered Wards</span>
            <strong className="text-lg font-black text-purple-400">{totalWards} Wards</strong>
            <span className="text-[10px] text-slate-400 font-medium block">Zonal Operational Grid</span>
          </div>

          <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800/80">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Subordinated Volunteers</span>
            <strong className="text-lg font-black text-emerald-400">{totalVolunteers} Cadres</strong>
            <span className="text-[10px] text-slate-400 font-medium block">Ground Force Roster</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search managers by name, designation, ward, or territory..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-900"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={designationFilter}
            onChange={(e) => setDesignationFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Designations</option>
            <option value="Ground Operations Manager">Ground Operations Manager</option>
            <option value="Zonal Campaign Incharge">Zonal Campaign Incharge</option>
            <option value="Constituency Coordinator">Constituency Coordinator</option>
            <option value="Ward Operations Lead">Ward Operations Lead</option>
          </select>
          <span className="text-xs font-bold text-slate-500 pl-2">
            Showing {filteredManagers.length} of {managers.length}
          </span>
        </div>
      </div>

      {/* Managers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredManagers.map((mgr) => (
          <div
            key={mgr.id}
            className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs hover:border-blue-400 hover:shadow-lg transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3.5">
              {/* Profile Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={mgr.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'}
                    alt={mgr.name}
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 text-sm truncate">{mgr.name}</h3>
                    <p className="text-xs font-bold text-blue-600 truncate">{mgr.designation}</p>
                    <div className="flex items-center space-x-1.5 mt-0.5">
                      <span className="px-2 py-0.2 bg-emerald-100 text-emerald-800 rounded text-[9px] font-black uppercase">
                        {mgr.status || 'Active'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium truncate">{mgr.email}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-black text-slate-900 block">{mgr.performanceScore || 88}%</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Readiness</span>
                </div>
              </div>

              {/* Operational Scope Territory Box */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center space-x-1.5 text-slate-500 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-bold text-slate-900 truncate">{mgr.operationalScope}</span>
                </div>
                <div className="text-[11px] text-slate-500 pl-5 flex items-center justify-between font-medium">
                  <span>{mgr.boothsCount || 10} Polling Booths</span>
                  <span>•</span>
                  <span>{mgr.wardsCount || 1} Wards</span>
                  <span>•</span>
                  <span className="text-blue-600 font-bold">{mgr.assignedVolunteersCount || 24} Cadres</span>
                </div>
              </div>

              {/* Delegated Permissions Chips */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Delegated Authority</span>
                <div className="flex flex-wrap gap-1">
                  {(mgr.permissions || ['view_team', 'assign_tasks', 'review_tasks', 'monitor_performance']).map((p) => {
                    const label = p.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                    return (
                      <span
                        key={p}
                        className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[9px] font-bold border border-blue-200"
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase">Cadres</span>
                  <span className="font-black text-slate-900 text-sm">{mgr.assignedVolunteersCount || 24}</span>
                </div>
                <div className="p-2 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[9px] text-blue-600 font-bold block uppercase">Active Tasks</span>
                  <span className="font-black text-blue-700 text-sm">{mgr.activeTasksCount || 12}</span>
                </div>
                <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[9px] text-emerald-600 font-bold block uppercase">Completed</span>
                  <span className="font-black text-emerald-700 text-sm">{mgr.completedTasksCount || 42}</span>
                </div>
              </div>
            </div>

            {/* Actions Toolbar */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                onClick={() => onOpenCreateTaskForManager(mgr)}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs active:scale-95"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Assign Task</span>
              </button>

              <button
                onClick={() => onNavigateTab('tasks')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Tasks
              </button>

              <button
                onClick={() => setDeactivatingManager(mgr)}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                title="Unassign / Deactivate Manager Deployment"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Audit Trail Modal */}
      {showAuditTrail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Manager Assignment Security Audit Trail</h3>
                  <p className="text-[11px] text-slate-400">Immutable ledger of all candidate delegations & operational modifications</p>
                </div>
              </div>
              <button
                onClick={() => setShowAuditTrail(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-3 text-xs">
              {isLoadingLogs ? (
                <div className="text-center py-10 text-slate-400 font-bold">Loading audit records...</div>
              ) : auditLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-bold">No manager assignment changes recorded yet.</div>
              ) : (
                auditLogs.map((log) => {
                  let details = {};
                  try {
                    details = typeof log.details === 'string' ? JSON.parse(log.details) : log.details;
                  } catch (e) {
                    details = {};
                  }
                  return (
                    <div key={log.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-black text-[10px]">
                          {log.action_type || 'ASSIGN_CAMPAIGN_MANAGER'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{details?.timestamp ? new Date(details.timestamp).toLocaleString() : 'Recent'}</span>
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 text-xs">
                        {log.performed_by || 'Candidate'} assigned <strong>{details?.managerName || log.target_user}</strong> as <em>{details?.designation}</em>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Territory: {details?.operationalScope || details?.constituency} ({details?.boothsCount || 10} Booths)
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setShowAuditTrail(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer hover:bg-slate-800"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivation Confirmation Modal */}
      {deactivatingManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-black text-slate-900">Unassign Campaign Manager?</h4>
              <p className="text-xs text-slate-500">
                Are you sure you want to deactivate <strong>{deactivatingManager.name}</strong> from <strong>{deactivatingManager.operationalScope}</strong>?
              </p>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px]">
              This action will be logged in the immutable security audit trail. Delegated tasks and volunteer assignments will remain archived.
            </div>
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => setDeactivatingManager(null)}
                className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirmDeactivation(deactivatingManager)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Confirm Unassignment
              </button>
            </div>
          </div>
        </div>
      )}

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
