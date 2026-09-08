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
  Users,
  TrendingUp,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  ArrowUpRight,
  Sparkles,
  MapPin,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import {
  VOLUNTEER_SIGNUPS_TREND_7D,
  VOLUNTEER_SIGNUPS_TREND_14D,
  VOLUNTEER_SIGNUPS_TREND_30D,
  VOLUNTEER_ACQUISITION_CHANNELS,
  VOLUNTEER_FUNNEL_STAGES,
  RECENT_VOLUNTEER_SIGNUPS
} from '../../../data/campaignKpiData.js';

export const VolunteerSignupsSection = ({
  timeRange = '7d',
  onOpenRegisterModal
}) => {
  const [selectedRange, setSelectedRange] = useState(timeRange);
  const [chartType, setChartType] = useState('daily'); // 'daily' (bar) or 'cumulative' (area)
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');

  const chartData =
    selectedRange === '30d'
      ? VOLUNTEER_SIGNUPS_TREND_30D
      : selectedRange === '14d'
      ? VOLUNTEER_SIGNUPS_TREND_14D
      : VOLUNTEER_SIGNUPS_TREND_7D;

  const filteredSignups = RECENT_VOLUNTEER_SIGNUPS.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.ward.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.booth.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.phone.includes(searchQuery);

    const matchesChannel =
      channelFilter === 'all' ||
      v.channel.toLowerCase().includes(channelFilter.toLowerCase());

    return matchesSearch && matchesChannel;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6" id="kpi-volunteer-signups-section">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Volunteer Sign-Ups & Mobilization</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
              5,840 Total Force
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Intake velocity, recruitment channels, booth-level assignment, and active onboarding funnel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setChartType('daily')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                chartType === 'daily'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily Velocity
            </button>
            <button
              onClick={() => setChartType('cumulative')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                chartType === 'cumulative'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cumulative Growth
            </button>
          </div>

          {/* Time Range Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {['7d', '14d', '30d'].map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRange(r)}
                className={`px-2.5 py-1.5 rounded-lg uppercase transition-all cursor-pointer ${
                  selectedRange === r
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Quick Add Volunteer Button */}
          <button
            onClick={onOpenRegisterModal}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            id="btn-register-volunteer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register Volunteer</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Chart & Acquisition Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sign-up Velocity Chart */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              {chartType === 'daily' ? 'Daily Sign-Ups vs Daily Quota' : 'Cumulative Force Expansion'}
            </span>
            <span className="text-xs font-medium text-slate-500">
              Avg Pace: <strong className="text-slate-800">26 sign-ups/day</strong>
            </span>
          </div>

          <div className="h-64 w-full bg-slate-50/50 rounded-xl border border-slate-100 p-3">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'daily' ? (
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="signups" name="Actual Sign-Ups" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="target" name="Daily Target" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={['auto', 'auto']} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative Volunteers"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#volGradient)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Acquisition Channels Breakdown */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Acquisition Channels
            </span>
            <span className="text-xs font-medium text-emerald-600 flex items-center space-x-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+18.4% intake</span>
            </span>
          </div>

          <div className="space-y-2.5">
            {VOLUNTEER_ACQUISITION_CHANNELS.map((ch) => (
              <div
                key={ch.id}
                className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-all"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ch.color }}
                    />
                    <span className="font-bold text-slate-800">{ch.name}</span>
                  </div>
                  <span className="font-bold text-slate-900">{ch.percentage}%</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{ch.count.toLocaleString()} Volunteers</span>
                  <span className="font-semibold text-emerald-600">{ch.change} MoM</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${ch.percentage}%`,
                      backgroundColor: ch.color
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Onboarding & Activation Funnel */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Volunteer Verification & Booth Deployment Funnel
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            86.4% of sign-ups deployed to polling booths
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {VOLUNTEER_FUNNEL_STAGES.map((st, idx) => (
            <div
              key={idx}
              className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-left space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400">0{idx + 1}</span>
                <span className="text-[11px] font-bold text-slate-800">{st.percent}%</span>
              </div>
              <span className="text-xs font-bold text-slate-700 block truncate">{st.stage}</span>
              <span className="text-sm font-black text-slate-900 block">{st.count.toLocaleString()}</span>
              <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                <div
                  className={`h-full ${st.color} rounded-full`}
                  style={{ width: `${st.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Volunteer Sign-Ups Live Feed Table */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Recent Volunteer Sign-Ups (Live Feed)
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search volunteer, ward, booth..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-48 sm:w-60"
              />
            </div>

            {/* Channel Filter */}
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="portal">Digital Portal</option>
              <option value="rally">Rally Desk</option>
              <option value="campus">Campus Wing</option>
              <option value="referral">Peer Referral</option>
            </select>
          </div>
        </div>

        {/* Table / List */}
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-3">Volunteer Name</th>
                <th className="py-2.5 px-3">Phone</th>
                <th className="py-2.5 px-3">Ward & Booth</th>
                <th className="py-2.5 px-3">Source Channel</th>
                <th className="py-2.5 px-3">Role Interest</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredSignups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-slate-400 text-xs">
                    No volunteer sign-ups match your query
                  </td>
                </tr>
              ) : (
                filteredSignups.map((vol) => (
                  <tr key={vol.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black flex items-center justify-center">
                        {vol.name.charAt(0)}
                      </div>
                      <span>{vol.name}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{vol.phone}</td>
                    <td className="py-2.5 px-3 text-slate-600">
                      <div className="flex items-center space-x-1 truncate max-w-[180px]">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{vol.ward} ({vol.booth})</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-700 font-medium">
                        {vol.channel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{vol.roleInterest}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          vol.status === 'Assigned'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : vol.status === 'Verified'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{vol.status}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[11px] text-slate-400">{vol.timeAgo}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VolunteerSignupsSection;
