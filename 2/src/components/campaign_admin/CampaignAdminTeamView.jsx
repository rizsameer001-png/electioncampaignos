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
  Sparkles
} from 'lucide-react';

export const CampaignAdminTeamView = ({ campaign }) => {
  const [activeTab, setActiveTab] = useState('managers'); // 'managers' | 'volunteers' | 'surveys'
  const [searchQuery, setSearchQuery] = useState('');

  const managers = campaign.managersList || [];
  const volunteersCount = campaign.metrics?.volunteersCount || 324;

  const mockVolunteers = [
    { id: 'vol-1', name: 'Zaid Khan', ward: 'Ward 4 (Zakir Nagar)', booth: 'Booth 45', phone: '+91 98111 00112', status: 'Active', tasksDone: 14 },
    { id: 'vol-2', name: 'Ayesha Siddiqui', ward: 'Ward 2 (Batla House)', booth: 'Booth 60', phone: '+91 98111 00113', status: 'Active', tasksDone: 18 },
    { id: 'vol-3', name: 'Bilal Ahmad', ward: 'Ward 1 (Abul Fazal)', booth: 'Booth 12', phone: '+91 98111 00114', status: 'Active', tasksDone: 9 },
    { id: 'vol-4', name: 'Sana Malik', ward: 'Ward 3 (Jasola)', booth: 'Booth 88', phone: '+91 98111 00115', status: 'Active', tasksDone: 21 },
    { id: 'vol-5', name: 'Danish Qureshi', ward: 'Ward 5 (Madanpur Khadar)', booth: 'Booth 140', phone: '+91 98111 00116', status: 'Active', tasksDone: 12 },
    { id: 'vol-6', name: 'Rukhsar Bano', ward: 'Ward 6 (Okhla Vihar)', booth: 'Booth 33', phone: '+91 98111 00117', status: 'Active', tasksDone: 16 }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
              <span>Human Resources & Ground Force</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-500 font-normal">Team Hierarchy</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Team & Roster</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Authorized campaign managers, 324 field volunteers, and specialized survey research teams.
            </p>
          </div>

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
          <button
            onClick={() => setActiveTab('surveys')}
            className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
              activeTab === 'surveys'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Survey & Research Teams
          </button>
        </div>
      </div>

      {/* Managers Tab */}
      {activeTab === 'managers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {managers.map((mgr) => (
            <div key={mgr.id} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-black text-slate-900 text-base">{mgr.name}</h3>
                  <div className="text-xs text-blue-700 font-bold">{mgr.role}</div>
                  <div className="text-xs text-slate-500 mt-0.5">Zone: {mgr.zone}</div>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                  {mgr.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-100">
                <div className="p-2 bg-slate-50 rounded-xl">
                  <div className="text-[10px] text-slate-400">Booths</div>
                  <div className="font-black text-slate-900 mt-0.5">{mgr.booths}</div>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl">
                  <div className="text-[10px] text-slate-400">Active Tasks</div>
                  <div className="font-black text-blue-600 mt-0.5">{mgr.tasks}</div>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl">
                  <div className="text-[10px] text-slate-400">Completed</div>
                  <div className="font-black text-emerald-600 mt-0.5">{mgr.completedTasks}</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <span className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{mgr.phone}</span>
                </span>
                <span className="text-blue-600 font-bold">Authorized Admin Level</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Volunteers Tab */}
      {activeTab === 'volunteers' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="font-bold text-slate-800 text-xs">
              Showing Verified Field Volunteers (Sample Roster)
            </div>
            <span className="text-xs text-emerald-600 font-bold">324 / 324 OTP Verified</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Volunteer Name</th>
                  <th className="py-3 px-4">Assigned Ward</th>
                  <th className="py-3 px-4">Primary Booth</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Tasks Done</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {mockVolunteers.map((vol) => (
                  <tr key={vol.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{vol.name}</td>
                    <td className="py-3 px-4 text-slate-600">{vol.ward}</td>
                    <td className="py-3 px-4 text-blue-700 font-bold">{vol.booth}</td>
                    <td className="py-3 px-4 text-slate-600">{vol.phone}</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{vol.tasksDone} tasks</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                        {vol.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Survey Teams Tab */}
      {activeTab === 'surveys' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <h3 className="font-black text-slate-900 text-base">Specialized Survey & Polling Intelligence Squads</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-black text-slate-900 text-sm">Survey Squad South (Wards 3 & 4)</div>
              <div className="text-slate-600">Lead: Ali Raza • 12 enumerators</div>
              <div className="text-emerald-600 font-bold">2,420 household surveys completed</div>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-black text-slate-900 text-sm">Survey Squad North (Wards 1 & 2)</div>
              <div className="text-slate-600">Lead: Tariq Ansari • 10 enumerators</div>
              <div className="text-emerald-600 font-bold">1,830 household surveys completed</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
