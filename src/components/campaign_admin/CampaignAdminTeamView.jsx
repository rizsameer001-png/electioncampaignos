import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Search,
  Filter,
  Plus,
  ArrowUpRight,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export const CampaignAdminTeamView = ({ campaign, onNavigateGlobal, onOpenMyCampaignTeam }) => {
  const [activeTab, setActiveTab] = useState('managers'); // 'managers' | 'volunteers'
  const [searchQuery, setSearchQuery] = useState('');

  const managers = campaign.managersList || [];
  const volunteersList = campaign.volunteersList || [];
  const volunteersCount = campaign.metrics?.volunteersCount ?? volunteersList.length ?? 0;

  const filteredVolunteers = volunteersList.filter((vol) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (vol.name || '').toLowerCase().includes(q) ||
      (vol.ward || vol.region || '').toLowerCase().includes(q) ||
      (vol.assigned_booth || vol.assignedBooth || '').toLowerCase().includes(q) ||
      (vol.phone || '').includes(q)
    );
  });

  const handleOpenMyTeamWorkspace = () => {
    if (typeof onOpenMyCampaignTeam === 'function') {
      onOpenMyCampaignTeam();
    } else if (typeof onNavigateGlobal === 'function') {
      onNavigateGlobal('dashboard');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Human Resources & Ground Force</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Team Overview</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Team Summary</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High-level overview of assigned campaign managers and verified ground volunteers.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-200 shrink-0">
              <div className="text-center px-3 border-r border-slate-200">
                <div className="text-[10px] font-bold text-slate-400">Managers</div>
                <div className="text-base font-black text-slate-900">{managers.length}</div>
              </div>
              <div className="text-center px-3">
                <div className="text-[10px] font-bold text-slate-400">Volunteers</div>
                <div className="text-base font-black text-blue-600">{volunteersCount}</div>
              </div>
            </div>

            <button
              onClick={handleOpenMyTeamWorkspace}
              className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <span>Manage Workforce → My Campaign Team</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center space-x-2 pt-2 border-t border-slate-100 text-xs">
          <button
            onClick={() => setActiveTab('managers')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
              activeTab === 'managers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Campaign Managers ({managers.length})
          </button>
          <button
            onClick={() => setActiveTab('volunteers')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
              activeTab === 'volunteers'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Active Volunteers ({volunteersCount})
          </button>
        </div>
      </div>

      {/* Managers Tab */}
      {activeTab === 'managers' && (
        <>
          {managers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-800 text-sm">No Campaign Managers Assigned</h3>
              <p className="text-slate-500 text-xs">Assigned managers for this campaign will appear here once allocated.</p>
              <button
                onClick={handleOpenMyTeamWorkspace}
                className="mt-2 inline-flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-700 font-bold text-xs rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <span>Add Manager in My Campaign Team</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {managers.map((mgr) => (
                <div key={mgr.id} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-black text-slate-900 text-base">{mgr.name}</h3>
                      <div className="text-xs text-blue-700 font-bold">{mgr.role || mgr.primaryDesignation || 'Campaign Lead'}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Zone / Scope: {mgr.zone || mgr.assigned_scope || 'Constituency Scope'}</div>
                    </div>
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                      {mgr.status || 'Active'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-100">
                    <div className="p-2 bg-slate-50 rounded-xl">
                      <div className="text-[10px] text-slate-400">Booths</div>
                      <div className="font-black text-slate-900 mt-0.5">{mgr.booths || mgr.booths_count || 0}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl">
                      <div className="text-[10px] text-slate-400">Active Tasks</div>
                      <div className="font-black text-blue-600 mt-0.5">{mgr.tasks || mgr.tasks_count || 0}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl">
                      <div className="text-[10px] text-slate-400">Completed</div>
                      <div className="font-black text-emerald-600 mt-0.5">{mgr.completedTasks || 0}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                    <span className="flex items-center space-x-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{mgr.phone || 'N/A'}</span>
                    </span>
                    <span className="text-blue-600 font-bold">Authoritative Manager</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Volunteers Tab */}
      {activeTab === 'volunteers' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="font-bold text-slate-800 text-xs">
              Verified Campaign Volunteers ({volunteersList.length} Total)
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search volunteer name or ward..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {filteredVolunteers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-800 text-sm">No Registered Volunteers Found</h3>
              <p className="text-slate-500 text-xs">
                {searchQuery ? 'No volunteers match your search filter.' : 'No volunteers have been assigned to this campaign workspace yet.'}
              </p>
              <button
                onClick={handleOpenMyTeamWorkspace}
                className="mt-2 inline-flex items-center space-x-1 px-3.5 py-1.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <span>Add Volunteers in My Campaign Team Command Center</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Volunteer Name</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Assigned Ward / Scope</th>
                    <th className="py-3 px-4">Primary Booth</th>
                    <th className="py-3 px-4">Contact Phone</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {filteredVolunteers.map((vol) => (
                    <tr key={vol.id || vol.userId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{vol.name}</td>
                      <td className="py-3 px-4 text-slate-600">{vol.designation || 'Ground Canvasser'}</td>
                      <td className="py-3 px-4 text-slate-600">{vol.ward || vol.region || 'Constituency Wide'}</td>
                      <td className="py-3 px-4 text-blue-700 font-bold">{vol.assigned_booth || vol.assignedBooth || 'All Booths'}</td>
                      <td className="py-3 px-4 text-slate-600">{vol.phone || 'N/A'}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                          {vol.status || 'Active'}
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
    </div>
  );
};

