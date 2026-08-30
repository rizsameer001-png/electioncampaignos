import React, { useState } from 'react';
import {
  Layers,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Filter,
  Users,
  ChevronRight,
  TrendingUp
} from 'lucide-react';

export const CampaignAdminBoothsView = ({ campaign }) => {
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'active', 'weak', 'inactive'
  const [searchQuery, setSearchQuery] = useState('');

  const { constituency, boothBreakdown = { active: 120, weak: 25, inactive: 35 } } = campaign;

  // Generate mock booths based on breakdown
  const mockBooths = [
    { number: 45, name: 'Zakir Nagar Primary School Room 1', ward: 'Ward 4', voters: 1120, status: 'Active', volunteers: 4, manager: 'Rahul Kumar' },
    { number: 46, name: 'Zakir Nagar Primary School Room 2', ward: 'Ward 4', voters: 980, status: 'Active', volunteers: 3, manager: 'Rahul Kumar' },
    { number: 60, name: 'Batla House Community Center', ward: 'Ward 2', voters: 1340, status: 'Active', volunteers: 4, manager: 'Mohd. Tariq' },
    { number: 61, name: 'Batla House Senior Secondary School', ward: 'Ward 2', voters: 1200, status: 'Weak', volunteers: 1, manager: 'Mohd. Tariq' },
    { number: 88, name: 'Jasola Vihar Pocket 1 Club', ward: 'Ward 3', voters: 890, status: 'Active', volunteers: 3, manager: 'Saba Khan' },
    { number: 130, name: 'Madanpur Khadar Govt Girls Senior Sec School', ward: 'Ward 5', voters: 1450, status: 'Weak', volunteers: 1, manager: 'Zubair Ansari' },
    { number: 140, name: 'Madanpur Khadar Phase 3 Community Hall', ward: 'Ward 5', voters: 1280, status: 'Inactive', volunteers: 0, manager: 'Unassigned' },
    { number: 141, name: 'Madanpur Khadar Phase 3 Block B Dispensary', ward: 'Ward 5', voters: 1100, status: 'Inactive', volunteers: 0, manager: 'Unassigned' }
  ];

  const filteredBooths = mockBooths.filter((b) => {
    const matchesFilter = filterStatus === 'all' || b.status.toLowerCase() === filterStatus;
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.ward.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.number.toString().includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & KPI Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Polling Station Architecture</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Booth Level Management</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Booth Management ({constituency?.totalBooths} Total)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {constituency?.fullName} • 145 Covered (81%) • 35 Inactive booths require urgent team formation.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="px-3.5 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-black border border-emerald-200">
              {constituency?.coveredBooths} / {constituency?.totalBooths} Booths Covered
            </span>
          </div>
        </div>

        {/* 3 Status Cards (Active, Weak, Inactive) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div
            onClick={() => setFilterStatus('active')}
            className={`p-4 rounded-xl border text-center cursor-pointer transition-all ${
              filterStatus === 'active'
                ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-400/20'
                : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/60'
            }`}
          >
            <div className="text-xs text-emerald-800 font-bold">Active Booths</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{boothBreakdown.active}</div>
            <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Full volunteer committee deployed</div>
          </div>

          <div
            onClick={() => setFilterStatus('weak')}
            className={`p-4 rounded-xl border text-center cursor-pointer transition-all ${
              filterStatus === 'weak'
                ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-400/20'
                : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/60'
            }`}
          >
            <div className="text-xs text-amber-800 font-bold">Weak Booths</div>
            <div className="text-2xl font-black text-amber-700 mt-1">{boothBreakdown.weak}</div>
            <div className="text-[10px] text-amber-600 font-medium mt-0.5">&lt;2 volunteers assigned</div>
          </div>

          <div
            onClick={() => setFilterStatus('inactive')}
            className={`p-4 rounded-xl border text-center cursor-pointer transition-all ${
              filterStatus === 'inactive'
                ? 'bg-rose-100 border-rose-400 ring-2 ring-rose-400/20'
                : 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/60'
            }`}
          >
            <div className="text-xs text-rose-800 font-bold">Inactive Booths</div>
            <div className="text-2xl font-black text-rose-700 mt-1">{boothBreakdown.inactive}</div>
            <div className="text-[10px] text-rose-600 font-medium mt-0.5">No ground committee formed</div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by booth number, school name, or ward..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
          <div className="flex items-center space-x-2 text-xs">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-2 rounded-xl font-bold cursor-pointer transition-colors ${
                filterStatus === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Booths (180)
            </button>
          </div>
        </div>
      </div>

      {/* Booths Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Booth #</th>
                <th className="py-3.5 px-4">Polling Station Name</th>
                <th className="py-3.5 px-4">Ward</th>
                <th className="py-3.5 px-4">Electors</th>
                <th className="py-3.5 px-4">Assigned Volunteers</th>
                <th className="py-3.5 px-4">Zonal Manager</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredBooths.map((booth) => (
                <tr key={booth.number} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-black text-slate-900">Booth #{booth.number}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{booth.name}</td>
                  <td className="py-3.5 px-4 text-slate-600">{booth.ward}</td>
                  <td className="py-3.5 px-4 text-slate-700">{booth.voters.toLocaleString()} voters</td>
                  <td className="py-3.5 px-4 text-blue-700 font-bold">{booth.volunteers} Volunteers</td>
                  <td className="py-3.5 px-4 text-slate-600">{booth.manager}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        booth.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : booth.status === 'Weak'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {booth.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
