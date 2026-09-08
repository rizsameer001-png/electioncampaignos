import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Footprints,
  ClipboardCheck,
  MapPin,
  BatteryCharging,
  BatteryMedium,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  Activity,
  Flame
} from 'lucide-react';

export const CandidateVolunteerForce = ({
  candidate,
  constituency,
  onNavigateTab
}) => {
  const [selectedFilter, setSelectedFilter] = useState('all');

  const totalVolunteers = 5240;
  const activeVolunteers = 4180;
  const inactiveVolunteers = totalVolunteers - activeVolunteers;
  const assignedVolunteers = 3920;
  const unassignedVolunteers = totalVolunteers - assignedVolunteers;

  const tasksCompleted = 1420;
  const tasksPending = 380;
  const boothCoveragePct = 84;
  const wardCoveragePct = 92;

  // Real-time volunteer live telemetry feed
  const liveVolunteers = [
    {
      id: 'vol-01',
      name: 'Rohan Sharma',
      role: 'Booth Captain',
      zone: 'Zone 1 (Ward 4)',
      doorsKnocked: 142,
      surveysCompleted: 48,
      distanceKm: 4.8,
      battery: 84,
      lastActive: '5m ago',
      status: 'active',
      statusLabel: 'Canvassing'
    },
    {
      id: 'vol-02',
      name: 'Pooja Verma',
      role: 'Canvassing Lead',
      zone: 'Zone 2 (Ward 7)',
      doorsKnocked: 188,
      surveysCompleted: 62,
      distanceKm: 6.2,
      battery: 65,
      lastActive: '12m ago',
      status: 'active',
      statusLabel: 'Voter Slip Delivery'
    },
    {
      id: 'vol-03',
      name: 'Amitabh Sen',
      role: 'Youth Wing Volunteer',
      zone: 'Zone 1 (Ward 2)',
      doorsKnocked: 95,
      surveysCompleted: 34,
      distanceKm: 3.5,
      battery: 92,
      lastActive: '18m ago',
      status: 'active',
      statusLabel: 'Pamphlet Dispatch'
    },
    {
      id: 'vol-04',
      name: 'Sunita Devi',
      role: 'Women Wing Coordinator',
      zone: 'Zone 3 (Ward 12)',
      doorsKnocked: 210,
      surveysCompleted: 78,
      distanceKm: 5.1,
      battery: 48,
      lastActive: '25m ago',
      status: 'active',
      statusLabel: 'SHG Meeting'
    },
    {
      id: 'vol-05',
      name: 'Deepak Patel',
      role: 'Field Canvasser',
      zone: 'Zone 4 (Ward 16)',
      doorsKnocked: 40,
      surveysCompleted: 12,
      distanceKm: 1.8,
      battery: 18,
      lastActive: '45m ago',
      status: 'warning',
      statusLabel: 'Low Battery Alert'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/60">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Volunteer Force & Field Deployment
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Ground canvassers, booth captains & active field teams telemetry
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
            94 Online Now
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('volunteers')}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center"
          >
            Manage Force <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Volunteer Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Force */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Total Force
            </span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {totalVolunteers.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-500 pt-1">
            <span className="text-emerald-700 font-bold">
              {activeVolunteers.toLocaleString('en-IN')} Active
            </span>
            <span>•</span>
            <span className="text-slate-400">
              {inactiveVolunteers.toLocaleString('en-IN')} Standby
            </span>
          </div>
        </div>

        {/* Assigned vs Unassigned */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Deployment
            </span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {assignedVolunteers.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 pt-1">
            {unassignedVolunteers} available for dispatch
          </p>
        </div>

        {/* Tasks Done vs Pending */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Field Tasks
            </span>
            <ClipboardCheck className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {tasksCompleted.toLocaleString('en-IN')} Done
          </p>
          <p className="text-[11px] font-semibold text-slate-500 pt-1">
            {tasksPending} currently in progress
          </p>
        </div>

        {/* Booth & Ward Coverage */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Coverage Density
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline space-x-1.5">
            <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {boothCoveragePct}%
            </p>
            <span className="text-xs font-bold text-slate-500">Booths</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-500 pt-1">
            {wardCoveragePct}% Ward coverage achieved
          </p>
        </div>
      </div>

      {/* Real-Time Telemetry Feed: Active Canvassers */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center">
            <Activity className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
            Live Field Canvassing Activity & Telemetry
          </h3>
          <span className="text-[11px] text-slate-400 font-semibold">
            GPS & Geo-Fence Verified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-black uppercase text-slate-400 bg-slate-50/70">
                <th className="py-2.5 px-3">Volunteer / Captain</th>
                <th className="py-2.5 px-3">Assigned Zone</th>
                <th className="py-2.5 px-3 text-center">Doors Knocked</th>
                <th className="py-2.5 px-3 text-center">Surveys</th>
                <th className="py-2.5 px-3 text-center">Distance</th>
                <th className="py-2.5 px-3 text-center">Battery</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveVolunteers.map((vol) => (
                <tr key={vol.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{vol.name}</div>
                    <div className="text-[10px] text-slate-400">{vol.role}</div>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-700">
                    {vol.zone}
                  </td>
                  <td className="py-2.5 px-3 text-center font-black text-slate-900">
                    {vol.doorsKnocked}
                  </td>
                  <td className="py-2.5 px-3 text-center font-black text-purple-700">
                    {vol.surveysCompleted}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-600 font-semibold">
                    {vol.distanceKm} km
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-flex items-center text-[10px] font-bold ${
                        vol.battery < 20 ? 'text-rose-600' : 'text-slate-600'
                      }`}
                    >
                      {vol.battery}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black ${
                        vol.status === 'warning'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {vol.statusLabel}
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
