// src/components/volunteers/VolunteerCanvassingProgressChart.jsx

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import {
  PhoneCall,
  Users,
  Target,
  TrendingUp,
  Clock,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

// Custom Tooltip component for Recharts
const CustomCanvassingTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700 text-white p-3 rounded-xl shadow-xl text-xs space-y-1.5 min-w-[210px]">
        <div className="flex items-center justify-between border-b border-slate-700 pb-1 font-bold text-slate-300">
          <span>{label}</span>
          <span className="text-[10px] text-blue-400 font-extrabold uppercase">Field Metrics</span>
        </div>

        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center justify-between space-x-2">
            <span className="flex items-center space-x-1.5 text-slate-300 text-[11px]">
              <span style={{ color: entry.color || '#fff' }}>{entry.name}:</span>
            </span>
            <strong className="text-white text-xs font-mono font-extrabold">
              {entry.value}{entry.name.includes('Rate') ? '%' : ''}
            </strong>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const VolunteerCanvassingProgressChart = ({
  totalCallsToday = 0,
  targetCallsToday = 0,
  totalVotersContactedToday = 0,
  targetVotersContactedToday = 0,
  positivePledgeRate = 0,
  hourlyData = [],
  weeklyData = [],
  wardName = 'Assigned Territory',
  boothName = 'Assigned Booth'
}) => {
  const [viewMode, setViewMode] = useState('hourly'); // 'hourly' | 'weekly' | 'cumulative'

  const callsPercent = targetCallsToday > 0
    ? Math.min(100, Math.round((totalCallsToday / targetCallsToday) * 100))
    : 0;
  const votersPercent = targetVotersContactedToday > 0
    ? Math.min(100, Math.round((totalVotersContactedToday / targetVotersContactedToday) * 100))
    : 0;
  const safeHourly = Array.isArray(hourlyData) ? hourlyData : [];
  const safeWeekly = Array.isArray(weeklyData) ? weeklyData : [];
  const voterVariance = totalVotersContactedToday - targetVotersContactedToday;
  const quotaPacePercent = targetVotersContactedToday > 0
    ? Math.round((totalVotersContactedToday / targetVotersContactedToday) * 100)
    : 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-6">
      {/* 1. HEADER & VIEW CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-black text-slate-900">
              Daily Canvassing Progress & Targets
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Live tracking of phone calls made vs. voters contacted targets in {wardName}
          </p>
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center space-x-2 self-start md:self-auto">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              onClick={() => setViewMode('hourly')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                viewMode === 'hourly'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Today's Hourly Flow
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                viewMode === 'weekly'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              7-Day Target Comparison
            </button>
            <button
              onClick={() => setViewMode('cumulative')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                viewMode === 'cumulative'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Cumulative Progress
            </button>
          </div>
        </div>
      </div>

      {/* 2. FOUR KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* KPI 1: Calls Made vs Target */}
        <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="p-2 bg-blue-600 text-white rounded-lg shadow-2xs">
              <PhoneCall className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black text-blue-700 bg-blue-100/90 px-2 py-0.5 rounded-md">
              {callsPercent}% of Goal
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Calls Made</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{totalCallsToday}</span>
              <span className="text-xs text-slate-500 font-bold">/ {targetCallsToday} target</span>
            </div>
          </div>
          <div className="w-full bg-blue-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${callsPercent}%` }} />
          </div>
        </div>

        {/* KPI 2: Voters Contacted vs Target */}
        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="p-2 bg-emerald-600 text-white rounded-lg shadow-2xs">
              <Users className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-md">
              {targetVotersContactedToday > 0 && voterVariance >= 0
                ? `Target Met (+${voterVariance})`
                : `${votersPercent}% of Quota`}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Voters Contacted</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{totalVotersContactedToday}</span>
              <span className="text-xs text-slate-500 font-bold">/ {targetVotersContactedToday} target</span>
            </div>
          </div>
          <div className="w-full bg-emerald-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full rounded-full transition-all duration-500" style={{ width: `${votersPercent}%` }} />
          </div>
        </div>

        {/* KPI 3: Positive Pledge Rate */}
        <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="p-2 bg-purple-600 text-white rounded-lg shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black text-purple-700 bg-purple-100/90 px-2 py-0.5 rounded-md">
              Verified Rate
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Positive Pledge Rate</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{positivePledgeRate}%</span>
              <span className="text-xs text-slate-500 font-bold">from recorded surveys</span>
            </div>
          </div>
          <div className="w-full bg-purple-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-purple-600 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, positivePledgeRate)}%` }} />
          </div>
        </div>

        {/* KPI 4: Daily Goal Pace */}
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="p-2 bg-amber-600 text-white rounded-lg shadow-2xs">
              <Target className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
              Quota Pace
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">{boothName} Pace</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{quotaPacePercent}%</span>
              <span className="text-xs text-slate-500 font-bold">of daily quota</span>
            </div>
          </div>
          <div className="w-full bg-amber-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, quotaPacePercent)}%` }} />
          </div>
        </div>
      </div>

      {/* 3. RECHARTS VISUALIZATION CONTAINER */}
      {(viewMode === 'weekly' ? safeWeekly.length === 0 : safeHourly.length === 0) ? (
        <div className="w-full py-12 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center text-xs text-slate-500 space-y-1">
          <p className="font-bold text-slate-700">No canvassing time-series telemetry recorded yet</p>
          <p>Hourly and 7-day charts populate automatically as field calls and door-to-door contacts are logged.</p>
        </div>
      ) : (
        <div className="w-full h-72 sm:h-80 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'hourly' ? (
              <ComposedChart
                data={safeHourly}
                margin={{ top: 15, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} />
                <Tooltip content={<CustomCanvassingTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: 12, fontSize: 12, fontWeight: 700 }}
                />
                <Bar dataKey="callsMade" name="Calls Made" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="votersContacted" name="Voters Contacted" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Line type="monotone" dataKey="callsTarget" name="Calls Target" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="votersTarget" name="Voters Target" stroke="#8b5cf6" strokeWidth={2.5} strokeDasharray="4 4" dot={{ r: 4 }} />
              </ComposedChart>
            ) : viewMode === 'weekly' ? (
              <ComposedChart
                data={safeWeekly}
                margin={{ top: 15, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} />
                <Tooltip content={<CustomCanvassingTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: 12, fontSize: 12, fontWeight: 700 }}
                />
                <Bar dataKey="callsMade" name="Calls Made" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="votersContacted" name="Voters Contacted" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Line type="monotone" dataKey="callsTarget" name="Target Calls" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="votersTarget" name="Target Voters" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            ) : (
              <ComposedChart
                data={safeHourly}
                margin={{ top: 15, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} />
                <Tooltip content={<CustomCanvassingTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: 12, fontSize: 12, fontWeight: 700 }}
                />
                <Area type="monotone" dataKey="cumulativeContacted" name="Cumulative Voters Contacted" fill="#d1fae5" stroke="#10b981" strokeWidth={2.5} />
                <Area type="monotone" dataKey="cumulativeCalls" name="Cumulative Calls Made" fill="#dbeafe" stroke="#3b82f6" strokeWidth={2.5} />
                {targetVotersContactedToday > 0 && (
                  <ReferenceLine y={targetVotersContactedToday} label={{ value: `Daily Voter Quota (${targetVotersContactedToday})`, fill: '#10b981', fontSize: 11, fontWeight: 800 }} stroke="#10b981" strokeDasharray="4 4" />
                )}
                {targetCallsToday > 0 && (
                  <ReferenceLine y={targetCallsToday} label={{ value: `Daily Call Quota (${targetCallsToday})`, fill: '#3b82f6', fontSize: 11, fontWeight: 800 }} stroke="#3b82f6" strokeDasharray="4 4" />
                )}
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* 4. FOOTER BENCHMARK */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-600 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Pace Analysis:</strong> You have completed <strong>{callsPercent}%</strong> of call targets and <strong>{votersPercent}%</strong> of voter contact quotas for today.
          </span>
        </div>

        <div className="flex items-center space-x-2 text-[11px] font-bold text-slate-500">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>Data synchronized with Central Campaign Server</span>
        </div>
      </div>
    </div>
  );
};
