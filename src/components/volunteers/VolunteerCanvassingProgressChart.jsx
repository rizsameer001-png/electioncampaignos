// src/components/volunteers/VolunteerCanvassingProgressChart.jsx

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell
} from 'recharts';
import {
  PhoneCall,
  Users,
  Target,
  TrendingUp,
  Award,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

// Hourly progression for Today's Canvassing Campaign
const TODAY_HOURLY_DATA = [
  { time: '09:00 AM', callsMade: 6, callsTarget: 5, votersContacted: 8, votersTarget: 10, cumulativeCalls: 6, cumulativeContacted: 8, efficiency: 92 },
  { time: '10:00 AM', callsMade: 8, callsTarget: 6, votersContacted: 14, votersTarget: 12, cumulativeCalls: 14, cumulativeContacted: 22, efficiency: 110 },
  { time: '11:00 AM', callsMade: 9, callsTarget: 8, votersContacted: 16, votersTarget: 14, cumulativeCalls: 23, cumulativeContacted: 38, efficiency: 108 },
  { time: '12:00 PM', callsMade: 5, callsTarget: 6, votersContacted: 10, votersTarget: 10, cumulativeCalls: 28, cumulativeContacted: 48, efficiency: 95 },
  { time: '02:00 PM', callsMade: 7, callsTarget: 6, votersContacted: 12, votersTarget: 12, cumulativeCalls: 35, cumulativeContacted: 60, efficiency: 102 },
  { time: '03:00 PM', callsMade: 8, callsTarget: 7, votersContacted: 15, votersTarget: 14, cumulativeCalls: 43, cumulativeContacted: 75, efficiency: 106 },
  { time: '04:00 PM', callsMade: 5, callsTarget: 6, votersContacted: 11, votersTarget: 8, cumulativeCalls: 48, cumulativeContacted: 86, efficiency: 112 },
  { time: '05:00 PM (Est)', callsMade: 0, callsTarget: 6, votersContacted: 0, votersTarget: 10, cumulativeCalls: 48, cumulativeContacted: 86, efficiency: 0 }
];

// 7-Day Canvassing Target & Achievement Data
const WEEKLY_CANVASSING_DATA = [
  { day: 'Mon (15 Aug)', callsMade: 42, callsTarget: 45, votersContacted: 68, votersTarget: 70, conversionRate: 64, targetReached: true },
  { day: 'Tue (16 Aug)', callsMade: 48, callsTarget: 45, votersContacted: 74, votersTarget: 70, conversionRate: 67, targetReached: true },
  { day: 'Wed (17 Aug)', callsMade: 39, callsTarget: 45, votersContacted: 62, votersTarget: 70, conversionRate: 61, targetReached: false },
  { day: 'Thu (18 Aug)', callsMade: 52, callsTarget: 50, votersContacted: 82, votersTarget: 75, conversionRate: 71, targetReached: true },
  { day: 'Fri (19 Aug)', callsMade: 47, callsTarget: 50, votersContacted: 79, votersTarget: 75, conversionRate: 69, targetReached: true },
  { day: 'Sat (20 Aug)', callsMade: 55, callsTarget: 50, votersContacted: 88, votersTarget: 80, conversionRate: 74, targetReached: true },
  { day: 'Today (Sun)', callsMade: 48, callsTarget: 50, votersContacted: 86, votersTarget: 80, conversionRate: 72, targetReached: true }
];

// Custom Tooltip component for Recharts
const CustomCanvassingTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700 text-white p-3 rounded-xl shadow-xl text-xs space-y-1.5 min-w-[210px]">
        <div className="flex items-center justify-between border-b border-slate-700 pb-1 font-bold text-slate-300">
          <span>{label}</span>
          <span className="text-[10px] text-blue-400 font-extrabold uppercase">Field Metrics</span>
        </div>

        {payload.map((entry, index) => {
          let icon = '•';
          if (entry.name.includes('Call')) icon = '📞';
          if (entry.name.includes('Voter') || entry.name.includes('Contact')) icon = '👥';
          if (entry.name.includes('Target')) icon = '🎯';

          return (
            <div key={`item-${index}`} className="flex items-center justify-between space-x-2">
              <span className="flex items-center space-x-1.5 text-slate-300 text-[11px]">
                <span>{icon}</span>
                <span style={{ color: entry.color || '#fff' }}>{entry.name}:</span>
              </span>
              <strong className="text-white text-xs font-mono font-extrabold">
                {entry.value} {entry.name.includes('Rate') ? '%' : ''}
              </strong>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
};

export const VolunteerCanvassingProgressChart = ({
  totalCallsToday = 48,
  targetCallsToday = 50,
  totalVotersContactedToday = 86,
  targetVotersContactedToday = 80,
  positivePledgeRate = 72
}) => {
  const [viewMode, setViewMode] = useState('hourly'); // 'hourly' | 'weekly' | 'cumulative'
  const [chartType, setChartType] = useState('composed'); // 'composed' | 'bar'

  // Calculate percentage achievements
  const callsPercent = Math.min(100, Math.round((totalCallsToday / targetCallsToday) * 100));
  const votersPercent = Math.min(100, Math.round((totalVotersContactedToday / targetVotersContactedToday) * 100));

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
            Real-time tracking of phone calls made vs. voters contacted targets in Ward 188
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

      {/* 2. FOUR KPI CARDS (Calls vs Targets & Contacted) */}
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
              ✓ Target Exceeded (+{totalVotersContactedToday - targetVotersContactedToday})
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
              High Support
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Positive Pledge Rate</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{positivePledgeRate}%</span>
              <span className="text-xs text-slate-500 font-bold">62 pledged</span>
            </div>
          </div>
          <div className="w-full bg-purple-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-purple-600 h-full rounded-full transition-all duration-500" style={{ width: `${positivePledgeRate}%` }} />
          </div>
        </div>

        {/* KPI 4: Daily Goal Pace */}
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="p-2 bg-amber-600 text-white rounded-lg shadow-2xs">
              <Target className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
              ⭐ Top 5% Vol.
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Booth 128 Pace</span>
            <div className="flex items-baseline space-x-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900">+108%</span>
              <span className="text-xs text-slate-500 font-bold">Ahead of daily quota</span>
            </div>
          </div>
          <div className="w-full bg-amber-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* 3. RECHARTS VISUALIZATION CONTAINER */}
      <div className="w-full h-72 sm:h-80 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'hourly' ? (
            <ComposedChart
              data={TODAY_HOURLY_DATA}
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
              <Bar dataKey="votersContacted" name="Voters Contacted (Doors & Street)" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Line type="monotone" dataKey="callsTarget" name="Calls Target (Hourly)" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="votersTarget" name="Voters Target (Hourly)" stroke="#8b5cf6" strokeWidth={2.5} strokeDasharray="4 4" dot={{ r: 4 }} />
            </ComposedChart>
          ) : viewMode === 'weekly' ? (
            <ComposedChart
              data={WEEKLY_CANVASSING_DATA}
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
              <Line type="monotone" dataKey="callsTarget" name="Target Calls Target" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="votersTarget" name="Target Voters Target" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4 }} />
            </ComposedChart>
          ) : (
            <ComposedChart
              data={TODAY_HOURLY_DATA}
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
              <ReferenceLine y={80} label={{ value: 'Daily Voter Quota (80)', fill: '#10b981', fontSize: 11, fontWeight: 800 }} stroke="#10b981" strokeDasharray="4 4" />
              <ReferenceLine y={50} label={{ value: 'Daily Call Quota (50)', fill: '#3b82f6', fontSize: 11, fontWeight: 800 }} stroke="#3b82f6" strokeDasharray="4 4" />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* 4. FOOTER BENCHMARK & CALL-TO-ACTION */}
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
