import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Footprints,
  PhoneCall,
  Users,
  MessageSquare,
  TrendingUp,
  Target,
  CheckCircle2,
  AlertCircle,
  Plus,
  MapPin,
  Smile,
  Meh,
  Frown,
  HelpCircle,
  FileCheck
} from 'lucide-react';
import {
  VOTER_OUTREACH_TRAJECTORY,
  VOTER_OUTREACH_CHANNELS,
  VOTER_SENTIMENT_BREAKDOWN,
  WARD_OUTREACH_PROGRESS
} from '../../../data/campaignKpiData.js';

export const VoterOutreachSection = ({
  onOpenLogOutreachModal
}) => {
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [selectedChannel, setSelectedChannel] = useState('all');

  const filteredWards = WARD_OUTREACH_PROGRESS.filter((w) => {
    if (selectedStatusFilter === 'all') return true;
    if (selectedStatusFilter === 'ahead') return w.status === 'Ahead of Target';
    if (selectedStatusFilter === 'on_track') return w.status === 'On Track';
    if (selectedStatusFilter === 'needs_accel') return w.status === 'Needs Acceleration';
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6" id="kpi-voter-outreach-section">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Footprints className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Voter Outreach & Field Penetration</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              154,280 / 195,000 (79.1% Goal)
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Household canvassing footprint, phone verification velocity, sentiment analysis, and ward-by-ward reach
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenLogOutreachModal}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            id="btn-log-voter-outreach"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Outreach Batch</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Cumulative Trajectory Chart + Sentiment Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trajectory Area Chart */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Cumulative Voter Contact vs Campaign Ramp-Up Target
            </span>
            <span className="text-xs font-medium text-emerald-600 font-bold">
              +16,420 contacted this week
            </span>
          </div>

          <div className="h-64 w-full bg-slate-50/50 rounded-xl border border-slate-100 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={VOTER_OUTREACH_TRAJECTORY} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="outreachGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [`${Number(val).toLocaleString()} voters`, '']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="reached"
                  name="Contacted Voters"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#outreachGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  name="Planned Milestone Target"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sentiment Distribution Card */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Voter Stance & Sentiment
            </span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              68% Net Favorable
            </span>
          </div>

          <div className="space-y-3 bg-slate-50/50 rounded-xl border border-slate-100 p-4">
            {VOTER_SENTIMENT_BREAKDOWN.map((s, idx) => {
              const Icon =
                idx === 0
                  ? Smile
                  : idx === 1
                  ? Smile
                  : idx === 2
                  ? HelpCircle
                  : Frown;

              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-1.5">
                      <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: s.color }} />
                      <span className="font-bold text-slate-800">{s.name}</span>
                    </div>
                    <span className="font-black text-slate-900">{s.percentage}%</span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${s.percentage}%`,
                        backgroundColor: s.color
                      }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 text-right">
                    {s.count.toLocaleString()} sampled electors
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Multi-Channel Outreach Matrix */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Outreach Channels Quota & Execution Breakdown
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Combined target: 195,000 verified voter contacts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VOTER_OUTREACH_CHANNELS.map((ch) => {
            const Icon =
              ch.id === 'door2door'
                ? Footprints
                : ch.id === 'phone'
                ? PhoneCall
                : ch.id === 'townhall'
                ? Users
                : MessageSquare;

            return (
              <div
                key={ch.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 hover:shadow-xs transition-all space-y-3 text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {ch.progressPercent}%
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-800">{ch.name}</h4>
                  <div className="flex items-baseline space-x-1.5 mt-0.5">
                    <span className="text-lg font-black text-slate-900">
                      {ch.contacted.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      / {ch.target.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${ch.progressPercent}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-500 line-clamp-2">
                  {ch.details}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ward-by-Ward Outreach Progress Leaderboard */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-slate-500" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Ward-by-Ward Outreach Coverage & Priority Focus
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500 font-medium">Filter:</span>
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setSelectedStatusFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  selectedStatusFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({WARD_OUTREACH_PROGRESS.length})
              </button>
              <button
                onClick={() => setSelectedStatusFilter('ahead')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  selectedStatusFilter === 'ahead'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ahead
              </button>
              <button
                onClick={() => setSelectedStatusFilter('on_track')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  selectedStatusFilter === 'on_track'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                On Track
              </button>
              <button
                onClick={() => setSelectedStatusFilter('needs_accel')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  selectedStatusFilter === 'needs_accel'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Needs Acceleration
              </button>
            </div>
          </div>
        </div>

        {/* Wards Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-3">Ward Code & Name</th>
                <th className="py-2.5 px-3">Total Electors</th>
                <th className="py-2.5 px-3">Voters Reached</th>
                <th className="py-2.5 px-3">Coverage Bar</th>
                <th className="py-2.5 px-3">Volunteers</th>
                <th className="py-2.5 px-3">Events Held</th>
                <th className="py-2.5 px-3">Top Local Concern</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredWards.map((w) => (
                <tr key={w.wardId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-mono text-[11px] text-slate-400">{w.wardId}</span>
                      <span>{w.wardName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{w.registeredVoters.toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{w.contactedVoters.toLocaleString()}</td>
                  <td className="py-2.5 px-3 min-w-[140px]">
                    <div className="flex items-center space-x-2">
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            w.percent >= 80
                              ? 'bg-emerald-500'
                              : w.percent >= 75
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${w.percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-800 shrink-0 w-8 text-right">
                        {w.percent}%
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{w.volunteersDeployed}</td>
                  <td className="py-2.5 px-3 text-slate-600">{w.eventsHeld}</td>
                  <td className="py-2.5 px-3 text-slate-500 truncate max-w-[160px]">{w.topIssue}</td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        w.status === 'Ahead of Target'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : w.status === 'On Track'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{w.status}</span>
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

export default VoterOutreachSection;
