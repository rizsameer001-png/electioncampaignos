import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  FileText,
  Filter,
  Check,
  Sparkles
} from 'lucide-react';
import {
  CAMPAIGN_EVENTS_BREAKDOWN,
  UPCOMING_EVENTS_ROSTER,
  COMPLETED_EVENTS_ROSTER
} from '../../../data/campaignKpiData.js';

export const CampaignEventsSection = ({
  onOpenScheduleEventModal
}) => {
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'completed'
  const [filterType, setFilterType] = useState('all');

  const filteredUpcoming = UPCOMING_EVENTS_ROSTER.filter((evt) => {
    if (filterType === 'all') return true;
    return evt.type.toLowerCase().includes(filterType.toLowerCase());
  });

  const filteredCompleted = COMPLETED_EVENTS_ROSTER.filter((evt) => {
    if (filterType === 'all') return true;
    return evt.type.toLowerCase().includes(filterType.toLowerCase());
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6" id="kpi-campaign-events-section">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Campaign Event Counts & Execution</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">
              38 Held / 18 Upcoming (56 Total)
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Mega rallies, townhall dialogue sabhas, padyatras, and crowd turnout tracking
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenScheduleEventModal}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            id="btn-schedule-event"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Campaign Event</span>
          </button>
        </div>
      </div>

      {/* 4 Event Category Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CAMPAIGN_EVENTS_BREAKDOWN.map((cat, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-xs transition-all space-y-2.5 text-left"
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${cat.badgeColor}`}>
                {cat.held} Held • {cat.planned} Left
              </span>
              <span className="text-xs font-black text-slate-900">
                {cat.total} Events
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{cat.type}</h4>
              <div className="flex items-baseline space-x-1.5 mt-0.5">
                <span className="text-xl font-black text-slate-900">
                  {cat.attendance.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-400 font-semibold">Attendees</span>
              </div>
            </div>

            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-600 rounded-full"
                style={{ width: `${Math.round((cat.held / cat.total) * 100)}%` }}
              />
            </div>

            <div className="text-[10px] text-slate-500 flex justify-between font-medium">
              <span>Avg: {cat.avgTurnout.toLocaleString()}/evt</span>
              <span className="font-bold text-purple-700">
                {Math.round((cat.held / cat.total) * 100)}% Completed
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Execution Tracker: Upcoming vs Completed Tab Switcher */}
      <div className="pt-4 border-t border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'upcoming'
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Upcoming Scheduled ({UPCOMING_EVENTS_ROSTER.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('completed')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'completed'
                  ? 'bg-white text-purple-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Completed Log ({COMPLETED_EVENTS_ROSTER.length})</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-500 font-medium">Format:</span>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Event Types</option>
              <option value="rally">Mega Rallies</option>
              <option value="townhall">Townhalls</option>
              <option value="padyatra">Padyatras</option>
              <option value="roundtable">Roundtables</option>
            </select>
          </div>
        </div>

        {/* Tab 1: Upcoming Events Roster */}
        {activeTab === 'upcoming' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredUpcoming.map((evt) => (
              <div
                key={evt.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-purple-300 hover:shadow-xs transition-all space-y-3 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                      {evt.type}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-1">{evt.title}</h4>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      evt.permitsApproved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {evt.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{evt.date}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{evt.time}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 col-span-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{evt.venue}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                  <span className="font-semibold text-slate-700">
                    Target: <strong className="text-purple-700">{evt.expectedAttendance}</strong>
                  </span>
                  <span className="text-slate-500">
                    Lead: {evt.leadCoordinator} • {evt.volunteersAssigned} Volunteers
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Completed Events Archive */}
        {activeTab === 'completed' && (
          <div className="space-y-3">
            {filteredCompleted.map((evt) => (
              <div
                key={evt.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-left"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                      Executed
                    </span>
                    <span className="text-xs text-slate-400">{evt.date}</span>
                    <span className="text-xs text-slate-500">• {evt.type}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{evt.title}</h4>
                  <div className="flex items-center space-x-2 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{evt.venue}</span>
                  </div>
                  <p className="text-xs text-slate-600 italic mt-1">
                    "{evt.outcomeKey}"
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-right md:border-l md:border-slate-200 md:pl-5">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Actual Turnout</span>
                    <span className="text-base font-black text-slate-900">{evt.actualTurnout}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Pledges</span>
                    <span className="text-base font-black text-purple-700">{evt.pledgeCards}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Volunteers</span>
                    <span className="text-base font-black text-slate-700">{evt.volunteersDeployed}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CampaignEventsSection;
