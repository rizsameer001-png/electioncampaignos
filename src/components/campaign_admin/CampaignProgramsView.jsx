import React, { useState } from 'react';
import {
  Calendar,
  Plus,
  MapPin,
  Users,
  UserCheck,
  Clock,
  Target,
  CheckCircle2,
  Filter,
  Search,
  ChevronRight,
  Sparkles,
  X,
  FileText,
  Megaphone,
  Radio
} from 'lucide-react';
import { PREDEFINED_PROGRAM_TYPES } from '../../data/campaignAdminData.js';

export const CampaignProgramsView = ({ campaign, onAddProgram, onUpdateProgram }) => {
  const [programs, setPrograms] = useState(campaign.programs || []);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // New Program Modal Form
  const [newProgram, setNewProgram] = useState({
    name: '',
    type: 'Door-to-Door',
    date: '28 August 2026',
    time: '10:00 AM',
    location: '',
    candidate: campaign.candidate?.name || 'Candidate',
    campaignTeam: campaign.manager?.name || 'Campaign Team',
    volunteers: 20,
    objective: '',
    expectedParticipants: 300,
    status: 'Scheduled'
  });

  const filteredPrograms = programs.filter((p) => {
    const matchesType = selectedTypeFilter === 'All' || p.type === selectedTypeFilter;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.objective.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleCreateProgram = (e) => {
    e.preventDefault();
    if (!newProgram.name || !newProgram.location) return;

    const created = {
      id: `prog-${Date.now()}`,
      ...newProgram,
      volunteers: Number(newProgram.volunteers),
      expectedParticipants: Number(newProgram.expectedParticipants)
    };

    const updated = [created, ...programs];
    setPrograms(updated);
    if (onAddProgram) onAddProgram(created);
    setIsCreateModalOpen(false);
    setNewProgram({
      name: '',
      type: 'Door-to-Door',
      date: '28 August 2026',
      time: '10:00 AM',
      location: '',
      candidate: campaign.candidate?.name || 'Aftab Ahmad',
      campaignTeam: 'Team South',
      volunteers: 20,
      objective: '',
      expectedParticipants: 300,
      status: 'Scheduled'
    });
  };

  const handleToggleStatus = (id, currentStatus) => {
    const nextStatus = currentStatus === 'Scheduled' ? 'Completed' : 'Scheduled';
    const updated = programs.map((p) => (p.id === id ? { ...p, status: nextStatus } : p));
    setPrograms(updated);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with KPI cards & Actions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Ground Events & Outreach</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Predefined Program Architecture</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Programs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Public meetings, door-to-door drives, rallies, and booth conferences mapped to volunteer squads.
            </p>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
              className="px-3 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {viewMode === 'cards' ? 'Table View' : 'Card View'}
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Program</span>
            </button>
          </div>
        </div>

        {/* Search & Program Type Filter Bar */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search programs by name, location, or objective..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Predefined Types Filter Carousel */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setSelectedTypeFilter('All')}
              className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                selectedTypeFilter === 'All'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Types ({programs.length})
            </button>
            {PREDEFINED_PROGRAM_TYPES.map((type) => {
              const count = programs.filter((p) => p.type === type).length;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    selectedTypeFilter === type
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {type} {count > 0 && `(${count})`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cards View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPrograms.map((prog) => (
            <div
              key={prog.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-xs transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[11px] font-bold">
                      {prog.type}
                    </span>
                    <h3 className="font-black text-slate-900 text-base mt-1.5">{prog.name}</h3>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      prog.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : prog.status === 'Scheduled'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {prog.status}
                  </span>
                </div>

                {/* Date & Location */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-xl flex items-center space-x-2 text-slate-700">
                    <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                    <div>
                      <div className="font-bold">{prog.date}</div>
                      <div className="text-[10px] text-slate-400">{prog.time}</div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl flex items-center space-x-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <div className="truncate">
                      <div className="font-bold truncate">{prog.location}</div>
                      <div className="text-[10px] text-slate-400">Venue</div>
                    </div>
                  </div>
                </div>

                {/* Objective */}
                {prog.objective && (
                  <div className="p-2.5 bg-blue-50/40 rounded-xl border border-blue-100/80 text-xs text-slate-700 flex items-start space-x-2">
                    <Target className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="font-medium">
                      <strong className="text-slate-900">Objective:</strong> {prog.objective}
                    </div>
                  </div>
                )}

                {/* Team, Volunteers & Attendees */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Team</div>
                    <div className="font-bold text-slate-800 truncate mt-0.5">{prog.campaignTeam}</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Volunteers</div>
                    <div className="font-bold text-blue-600 mt-0.5">{prog.volunteers} Active</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-xl">
                    <div className="text-[10px] text-slate-400">Expected</div>
                    <div className="font-bold text-slate-900 mt-0.5">{prog.expectedParticipants}</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="text-slate-500 text-[11px]">
                  Candidate: <strong className="text-slate-800">{prog.candidate}</strong>
                </div>
                <button
                  onClick={() => handleToggleStatus(prog.id, prog.status)}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
                    prog.status === 'Completed'
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                  }`}
                >
                  {prog.status === 'Completed' ? 'Mark Scheduled' : '✓ Mark Completed'}
                </button>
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
                  <th className="py-3.5 px-4">Program Name</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Team</th>
                  <th className="py-3.5 px-4">Volunteers</th>
                  <th className="py-3.5 px-4">Expected</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredPrograms.map((prog) => (
                  <tr key={prog.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{prog.name}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded">
                        {prog.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {prog.date} • {prog.time}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{prog.location}</td>
                    <td className="py-3.5 px-4 text-slate-600">{prog.campaignTeam}</td>
                    <td className="py-3.5 px-4 text-blue-700 font-bold">{prog.volunteers}</td>
                    <td className="py-3.5 px-4 font-bold">{prog.expectedParticipants}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          prog.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {prog.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleToggleStatus(prog.id, prog.status)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                      >
                        {prog.status === 'Completed' ? 'Reopen' : 'Complete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Program Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Create Campaign Program</span>
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProgram} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Program Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Door-to-Door Voter Drive, Ward 4 Townhall"
                  value={newProgram.name}
                  onChange={(e) => setNewProgram({ ...newProgram, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Program Type *</label>
                  <select
                    value={newProgram.type}
                    onChange={(e) => setNewProgram({ ...newProgram, type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
                  >
                    {PREDEFINED_PROGRAM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assigned Team *</label>
                  <input
                    type="text"
                    required
                    value={newProgram.campaignTeam}
                    onChange={(e) => setNewProgram({ ...newProgram, campaignTeam: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Date *</label>
                  <input
                    type="text"
                    required
                    value={newProgram.date}
                    onChange={(e) => setNewProgram({ ...newProgram, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Time *</label>
                  <input
                    type="text"
                    required
                    value={newProgram.time}
                    onChange={(e) => setNewProgram({ ...newProgram, time: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Venue / Location *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Shaheen Bagh Block C & D, Community Hall"
                  value={newProgram.location}
                  onChange={(e) => setNewProgram({ ...newProgram, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Assigned Volunteers</label>
                  <input
                    type="number"
                    value={newProgram.volunteers}
                    onChange={(e) => setNewProgram({ ...newProgram, volunteers: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Expected Attendees</label>
                  <input
                    type="number"
                    value={newProgram.expectedParticipants}
                    onChange={(e) => setNewProgram({ ...newProgram, expectedParticipants: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Program Objective</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Increase voter outreach and distribute candidate manifesto"
                  value={newProgram.objective}
                  onChange={(e) => setNewProgram({ ...newProgram, objective: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Create Program
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
