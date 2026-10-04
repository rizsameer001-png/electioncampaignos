import React, { useState } from 'react';
import {
  Target,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  User,
  Calendar,
  Layers,
  Filter,
  Search,
  Check,
  X,
  ArrowUpRight
} from 'lucide-react';

export const CampaignPlanView = ({ campaign, onAddObjective, onUpdateObjective }) => {
  const [objectives, setObjectives] = useState(campaign.objectives || []);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'in_progress', 'on_track', 'completed'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // New Objective Form State
  const [newObj, setNewObj] = useState({
    title: '',
    target: '',
    targetNum: 100,
    current: '',
    currentNum: 0,
    unit: 'Units',
    owner: campaign.manager?.name ? `${campaign.manager.name} (${campaign.manager.role || 'Campaign Manager'})` : 'Campaign Manager',
    deadline: '30 September 2026',
    notes: ''
  });

  const filteredObjectives = objectives.filter((obj) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'in_progress') return obj.status.toLowerCase().includes('progress');
    if (filterStatus === 'on_track') return obj.status.toLowerCase().includes('track') || obj.status.toLowerCase().includes('completed');
    return true;
  });

  const handleCreateObjective = (e) => {
    e.preventDefault();
    if (!newObj.title || !newObj.target) return;

    const progress = Math.min(100, Math.round((Number(newObj.currentNum) / Number(newObj.targetNum || 1)) * 100));
    const created = {
      id: `obj-${Date.now()}`,
      title: newObj.title,
      objective: newObj.title,
      target: newObj.target,
      targetNum: Number(newObj.targetNum),
      current: newObj.current || `${newObj.currentNum} ${newObj.unit}`,
      currentNum: Number(newObj.currentNum),
      unit: newObj.unit,
      owner: newObj.owner,
      deadline: newObj.deadline,
      progress: isNaN(progress) ? 0 : progress,
      status: progress >= 100 ? 'Completed' : progress >= 70 ? 'On Track' : 'In Progress',
      statusColor: progress >= 70 ? 'green' : 'yellow',
      notes: newObj.notes
    };

    const updated = [created, ...objectives];
    setObjectives(updated);
    if (onAddObjective) onAddObjective(created);
    setIsAddModalOpen(false);
    setNewObj({
      title: '',
      target: '',
      targetNum: 100,
      current: '',
      currentNum: 0,
      unit: 'Units',
      owner: 'Rahul Kumar (Campaign Manager)',
      deadline: '30 September 2026',
      notes: ''
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with Objective KPIs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Goal Tracking Architecture</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Objective → Target → Owner → Deadline</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Plan & Objectives</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simplified operational plan mapping strategic electoral targets directly to designated field owners.
            </p>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
              className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {viewMode === 'cards' ? 'Switch to Table View' : 'Switch to Card View'}
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Objective</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-semibold flex items-center space-x-1 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </span>
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              filterStatus === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Objectives ({objectives.length})
          </button>
          <button
            onClick={() => setFilterStatus('in_progress')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              filterStatus === 'in_progress' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            🟡 In Progress
          </button>
          <button
            onClick={() => setFilterStatus('on_track')}
            className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              filterStatus === 'on_track' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            🟢 On Track / Completed
          </button>
        </div>
      </div>

      {/* Cards View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredObjectives.map((obj) => (
            <div
              key={obj.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">
                      Strategic Objective
                    </div>
                    <h3 className="font-black text-slate-900 text-base">{obj.title}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center space-x-1 shrink-0 ${
                      obj.status.toLowerCase().includes('track') || obj.status.toLowerCase().includes('completed')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    <span>{obj.status.toLowerCase().includes('track') ? '🟢' : '🟡'}</span>
                    <span>{obj.status}</span>
                  </span>
                </div>

                {/* Target vs Current Gauge */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-slate-500 font-medium">Target</div>
                    <div className="font-black text-slate-900 text-sm mt-0.5">{obj.target}</div>
                  </div>
                  <div className="p-2.5 bg-blue-50/60 rounded-xl border border-blue-100">
                    <div className="text-blue-700 font-medium">Current</div>
                    <div className="font-black text-blue-900 text-sm mt-0.5">{obj.current}</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-600">Completion</span>
                    <span className="text-blue-600 font-black">{obj.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        obj.progress >= 70 ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${obj.progress}%` }}
                    />
                  </div>
                </div>

                {obj.notes && (
                  <p className="text-xs text-slate-500 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                    {obj.notes}
                  </p>
                )}
              </div>

              {/* Footer: Owner and Deadline */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800">{obj.owner}</span>
                </div>
                <div className="flex items-center space-x-1.5 text-slate-500 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Deadline: {obj.deadline}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Objective</th>
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-4">Current</th>
                  <th className="py-3.5 px-4">Owner</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4">Progress</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredObjectives.map((obj) => (
                  <tr key={obj.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{obj.title}</td>
                    <td className="py-3.5 px-4 text-slate-700">{obj.target}</td>
                    <td className="py-3.5 px-4 text-blue-700 font-bold">{obj.current}</td>
                    <td className="py-3.5 px-4 text-slate-600">{obj.owner}</td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{obj.deadline}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                          <div
                            className="bg-blue-600 h-full rounded-full"
                            style={{ width: `${obj.progress}%` }}
                          />
                        </div>
                        <span className="font-bold text-[11px]">{obj.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          obj.status.toLowerCase().includes('track') || obj.status.toLowerCase().includes('completed')
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {obj.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Objective Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Target className="w-4 h-4 text-blue-600" />
                <span>Add Strategic Campaign Objective</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateObjective} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Objective Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Increase Booth Coverage, Enroll Women Voters"
                  value={newObj.title}
                  onChange={(e) => setNewObj({ ...newObj, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Quantity *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 180"
                    value={newObj.targetNum}
                    onChange={(e) => setNewObj({ ...newObj, targetNum: e.target.value, target: `${e.target.value} ${newObj.unit}` })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Current Achieved *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 145"
                    value={newObj.currentNum}
                    onChange={(e) => setNewObj({ ...newObj, currentNum: e.target.value, current: `${e.target.value} ${newObj.unit}` })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit of Measurement</label>
                  <input
                    type="text"
                    placeholder="e.g. Booths, Surveys, Volunteers"
                    value={newObj.unit}
                    onChange={(e) => setNewObj({ ...newObj, unit: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assigned Owner *</label>
                  <input
                    type="text"
                    required
                    value={newObj.owner}
                    onChange={(e) => setNewObj({ ...newObj, owner: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Target Deadline *</label>
                <input
                  type="text"
                  required
                  value={newObj.deadline}
                  onChange={(e) => setNewObj({ ...newObj, deadline: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Strategic Notes / Action Plan</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Focus specifically on Wards 4 and 5 where voter turnout was low"
                  value={newObj.notes}
                  onChange={(e) => setNewObj({ ...newObj, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Save Objective
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
