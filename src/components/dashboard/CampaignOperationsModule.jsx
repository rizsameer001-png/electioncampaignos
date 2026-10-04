import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Layers, 
  Calendar, 
  Activity, 
  Filter, 
  Search, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  UserCheck, 
  Award, 
  Briefcase, 
  Building2, 
  ChevronRight, 
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { resolvePartyName, resolveConstituencyName } from '../../services/candidateDashboardService.js';

export const CampaignOperationsModule = ({ isSuper = true, isCampaignAdmin = false, currentUserId = null, assignedCandidateId = null }) => {
  const [selectedCandidateId, setSelectedCandidateId] = useState(assignedCandidateId || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns', 'programs', 'activities', 'managers'
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Data state from PostgreSQL
  const [data, setData] = useState({
    candidates: [],
    candidacies: [],
    campaigns: [],
    activities: [],
    tasks: [],
    managerAssignments: []
  });

  const fetchData = async (candId) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
      const effectiveCandId = candId || assignedCandidateId || 'all';
      const queryParam = effectiveCandId && effectiveCandId !== 'all' ? `?candidateId=${encodeURIComponent(effectiveCandId)}` : '?candidateId=all';
      const res = await fetch(`/api/campaign-operations${queryParam}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) {
        throw new Error(`Failed to load campaign operations (${res.status})`);
      }
      const json = await res.json();
      if (json.success) {
        setData({
          candidates: json.candidates || [],
          candidacies: json.candidacies || [],
          campaigns: json.campaigns || [],
          activities: json.activities || [],
          tasks: json.tasks || [],
          managerAssignments: json.managerAssignments || []
        });
      } else {
        throw new Error(json.error || 'Server returned error');
      }
    } catch (err) {
      console.error('[CampaignOperationsModule] Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(selectedCandidateId);
  }, [selectedCandidateId, assignedCandidateId]);

  // Combine candidates and candidacies into clean display structures
  const candidatesMap = useMemo(() => {
    const map = new Map();
    (data.candidates || []).forEach(c => {
      map.set(String(c.id), c);
      if (c.user_id) map.set(String(c.user_id), c);
    });
    return map;
  }, [data.candidates]);

  // Filtered dataset based on searchQuery
  const q = searchQuery.toLowerCase().trim();

  const filteredCampaigns = useMemo(() => {
    return (data.campaigns || []).filter(c => {
      if (!q) return true;
      const text = `${c.title || ''} ${c.candidate_name || ''} ${c.party_name || ''} ${c.constituency_name || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [data.campaigns, q]);

  const filteredTasks = useMemo(() => {
    return (data.tasks || []).filter(t => {
      if (!q) return true;
      const text = `${t.title || ''} ${t.description || ''} ${t.candidate_name || ''} ${t.party_name || ''} ${t.assigned_to || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [data.tasks, q]);

  const filteredActivities = useMemo(() => {
    return (data.activities || []).filter(a => {
      if (!q) return true;
      const text = `${a.title || ''} ${a.activity_type || ''} ${a.candidate_name || ''} ${a.party_name || ''} ${a.location || ''} ${a.venue || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [data.activities, q]);

  const filteredManagers = useMemo(() => {
    return (data.managerAssignments || []).filter(m => {
      if (!q) return true;
      const text = `${m.title || ''} ${m.candidate_name || ''} ${m.candidate_party || ''} ${m.designation || ''} ${m.manager_id || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [data.managerAssignments, q]);

  // Derive unique candidate options for selector
  const candidateOptions = useMemo(() => {
    const opts = [];
    const seen = new Set();
    (data.candidates || []).forEach(c => {
      const idStr = String(c.id || c.user_id);
      if (!seen.has(idStr)) {
        seen.add(idStr);
        opts.push({
          id: idStr,
          name: c.candidate_name || 'Candidate',
          party: resolvePartyName(c.party_name || c.party_id),
          constituency: resolveConstituencyName(c.constituency_name)
        });
      }
    });
    return opts;
  }, [data.candidates]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Controls Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-black text-slate-900">Campaign Operations</h2>
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
              {selectedCandidateId === 'all' ? 'Platform-Wide Scope' : 'Candidate Scoped'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Authoritative PostgreSQL operations matrix: candidates → candidacies → campaigns → programs → activities.
          </p>
        </div>

        {/* Scope Selector Dropdowns */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(isSuper || isCampaignAdmin || candidateOptions.length > 1) && candidateOptions.length > 0 && (
            <div className="flex items-center space-x-1 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
              <Users className="w-4 h-4 text-slate-500 ml-1" />
              <select
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                className="bg-transparent font-bold text-slate-800 focus:outline-hidden pr-2 cursor-pointer"
              >
                <option value="all">{isSuper ? '🌐 All Candidates' : '🌐 All Authorized Candidates'} ({candidateOptions.length})</option>
                {candidateOptions.map(c => (
                  <option key={c.id} value={c.id}>
                    👤 {c.name} ({c.party})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative flex-1 sm:w-48">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Filter operations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={() => fetchData(selectedCandidateId)}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
            title="Refresh Operations"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Aggregate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Candidates In Scope</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{data.candidates.length}</div>
          <p className="text-[10px] text-slate-500 font-medium">Registered Candidate Profiles</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Active Campaigns</span>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{data.campaigns.length}</div>
          <p className="text-[10px] text-slate-500 font-medium">Electoral Campaign Structures</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Operational Programs</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{data.tasks.length}</div>
          <p className="text-[10px] text-slate-500 font-medium">Command Tasks & Roadmap Drives</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Field Activities</span>
            <Activity className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{data.activities.length}</div>
          <p className="text-[10px] text-slate-500 font-medium">Rallies, Townhalls & Outreach</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-slate-100 p-1.5 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'campaigns' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Layers className="w-4 h-4 text-blue-600" />
          <span>Campaigns & Candidates ({data.campaigns.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('programs')}
          className={`px-4 py-2 rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'programs' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Calendar className="w-4 h-4 text-amber-600" />
          <span>Campaign Programs ({data.tasks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('activities')}
          className={`px-4 py-2 rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'activities' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Activity className="w-4 h-4 text-purple-600" />
          <span>Campaign Activities ({data.activities.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('managers')}
          className={`px-4 py-2 rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'managers' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <UserCheck className="w-4 h-4 text-emerald-600" />
          <span>Campaign Managers ({data.managerAssignments.length})</span>
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-700">Loading Campaign Operations Matrix from PostgreSQL...</p>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="bg-rose-50 p-6 rounded-2xl border border-rose-200 text-rose-800 space-y-2">
          <div className="flex items-center space-x-2 font-bold">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>Error Loading Operations Data</span>
          </div>
          <p className="text-xs">{error}</p>
        </div>
      )}

      {/* TAB 1: CAMPAIGNS & CANDIDATES MATRIX */}
      {!loading && !error && activeTab === 'campaigns' && (
        <div className="space-y-4">
          {filteredCampaigns.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <Layers className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Campaign Records Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No campaign entries exist for the selected candidate scope in PostgreSQL.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCampaigns.map((camp) => (
                <div key={camp.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-blue-300 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-extrabold rounded-md uppercase tracking-wider">
                        {camp.status || 'Active'}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1">{camp.title || camp.campaign_name}</h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Candidate</span>
                      <span className="font-extrabold text-slate-800">{camp.candidate_name || 'Candidate'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Party</span>
                      <span className="font-extrabold text-slate-800">{resolvePartyName(camp.party_name)}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Constituency</span>
                      <span className="font-bold text-slate-700">{resolveConstituencyName(camp.constituency_name) || 'National Scope'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Target Voters</span>
                      <span className="font-bold text-slate-700">{Number(camp.target_voters || 0).toLocaleString() || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Candidates Directory Cards */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 mt-6">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Authorized Candidates Directory ({data.candidates.length})</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {data.candidates.map((cand) => (
                <div key={cand.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-slate-900 font-extrabold text-sm">{cand.candidate_name}</strong>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">Authorized</span>
                  </div>
                  <p className="text-slate-600 font-bold">{resolvePartyName(cand.party_name)}</p>
                  <div className="text-[10px] text-slate-500 font-medium">
                    📍 {resolveConstituencyName(cand.constituency_name)} {cand.state ? `• ${cand.state}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CAMPAIGN PROGRAMS */}
      {!loading && !error && activeTab === 'programs' && (
        <div className="space-y-4">
          {filteredTasks.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Campaign Programs Recorded</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No program tasks exist for the selected candidate scope.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Program / Task Title</th>
                      <th className="p-3.5">Candidate & Party</th>
                      <th className="p-3.5">Assigned Lead</th>
                      <th className="p-3.5">Priority</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3.5">
                          <strong className="text-slate-900 block font-extrabold">{task.title}</strong>
                          <span className="text-[10px] text-slate-500 line-clamp-1">{task.description || task.operational_scope || 'General Drive'}</span>
                        </td>
                        <td className="p-3.5">
                          <span className="font-bold text-slate-800 block">{task.candidate_name || 'Candidate'}</span>
                          <span className="text-[10px] text-slate-500">{resolvePartyName(task.party_name)}</span>
                        </td>
                        <td className="p-3.5 font-bold text-slate-700">
                          {task.assigned_to || 'Unassigned'}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            task.priority === 'High' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {task.priority || 'Medium'}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold text-[10px] rounded">
                            {task.status || 'In Progress'}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-500 text-[11px]">
                          {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'Continuous'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAMPAIGN ACTIVITIES */}
      {!loading && !error && activeTab === 'activities' && (
        <div className="space-y-4">
          {filteredActivities.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <Activity className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Field Activities Recorded</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No activity logs exist for the selected candidate scope in PostgreSQL.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredActivities.map((act) => (
                <div key={act.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-extrabold rounded-md uppercase tracking-wider">
                        {act.activity_type || 'Field Drive'}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1">{act.title}</h3>
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold text-[10px] rounded border border-emerald-200">
                      {act.status || 'Scheduled'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Candidate</span>
                      <span className="font-extrabold text-slate-800">{act.candidate_name || 'Candidate'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Party</span>
                      <span className="font-extrabold text-slate-800">{resolvePartyName(act.party_name)}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Scheduled Time</span>
                      <span className="font-bold text-slate-700">
                        {act.scheduled_time ? new Date(act.scheduled_time).toLocaleString() : 'TBD'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Expected Turnout</span>
                      <span className="font-bold text-slate-700">{act.expected_turnout || 100} Citizens</span>
                    </div>
                  </div>

                  {act.venue && (
                    <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl font-medium">
                      📍 Venue: {act.venue}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CAMPAIGN MANAGERS */}
      {!loading && !error && activeTab === 'managers' && (
        <div className="space-y-4">
          {filteredManagers.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Manager Assignments Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active campaign managers assigned for this scope.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredManagers.map((mgr) => (
                <div key={mgr.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-md uppercase tracking-wider">
                        {mgr.designation || 'Campaign Incharge'}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1">{mgr.title}</h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Candidate</span>
                      <span className="font-extrabold text-slate-800">{mgr.candidate_name || 'Candidate'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Constituency</span>
                      <span className="font-bold text-slate-700">{resolveConstituencyName(mgr.constituency_name)}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Scope</span>
                      <span className="font-bold text-slate-700">{mgr.operational_scope_label || mgr.operational_scope || 'Constituency'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Booths Count</span>
                      <span className="font-bold text-slate-700">{mgr.booths_count || 0} Polling Stations</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CampaignOperationsModule;
