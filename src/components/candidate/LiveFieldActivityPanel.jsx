import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  Navigation,
  Radio,
  Battery,
  MapPin,
  ChevronRight,
  Sparkles,
  Phone,
  CheckCircle2,
  Clock,
  Flame,
  UserCheck
} from 'lucide-react';

export const LiveFieldActivityPanel = ({
  candidate,
  volunteers = [],
  selectedVolunteer = null,
  onSelectVolunteer
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  // Stats calculation strictly from actual volunteer records
  const totalOnline = volunteers.filter(v => v.isLive === true).length;
  const staleCount = volunteers.filter(v => v.isStale === true).length;
  const activeMoving = volunteers.filter(v => v.isLive && (v.speedKmh || 0) > 2).length;
  const activeSurveying = volunteers.filter(v => v.isLive && ((v.status || '').includes('Survey') || (v.actionType || '').includes('Survey'))).length;
  const activeStationed = Math.max(0, totalOnline - activeMoving - activeSurveying);

  const filteredVolunteers = volunteers.filter(v => {
    const matchesSearch =
      (v.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.wardName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.wardCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.assignedBooth?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterStatus === 'All') return true;
    if (filterStatus === 'Canvassing') return v.status === 'Active Canvassing';
    if (filterStatus === 'Survey') return v.status === 'Voter Survey';
    if (filterStatus === 'Moving') return (v.speedKmh || 0) > 3.5;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[540px] overflow-hidden">
      {/* Header & Live Stream Counter */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/70 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Live Field Activity Stream
              </h3>
              <p className="text-[11px] text-slate-500">Consent-based GPS telemetry from assigned volunteers</p>
            </div>
          </div>
          <div className="flex items-center space-x-1.5">
            {staleCount > 0 && (
              <span className="px-2 py-1 bg-amber-50 border border-amber-200 rounded-full text-[10px] font-black text-amber-800">
                {staleCount} Stale
              </span>
            )}
            <div className="flex items-center space-x-1.5 px-2 py-1 bg-emerald-50 border border-emerald-200 rounded-full">
              <span className={`w-2 h-2 rounded-full ${totalOnline > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span className="text-[10px] font-black text-emerald-800 tabular-nums">{totalOnline} Live Now</span>
            </div>
          </div>
        </div>

        {/* Presence breakdown cards */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Moving</span>
            <span className="text-sm font-black text-blue-600 tabular-nums">{activeMoving}</span>
          </div>
          <div className="p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Surveying</span>
            <span className="text-sm font-black text-purple-600 tabular-nums">{activeSurveying}</span>
          </div>
          <div className="p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Stationed</span>
            <span className="text-sm font-black text-emerald-600 tabular-nums">{activeStationed}</span>
          </div>
        </div>

        {/* Search & Filter bar */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search volunteer, ward, booth..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center space-x-1">
            {['All', 'Canvassing', 'Survey'].map(f => (
              <button
                key={f}
                onClick={() => setFilterStatus(f)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  filterStatus === f
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stream List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-slate-100/60">
        {filteredVolunteers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 space-y-2">
            <Users className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-medium">No volunteers match the current search or filter criteria.</p>
          </div>
        ) : (
          filteredVolunteers.map(vol => {
            const isSelected = selectedVolunteer?.id === vol.id;
            const statusText = vol.statusLabel || (vol.isStale ? 'Stale (>5m)' : vol.isLive ? 'Live Sharing' : 'Stopped');
            const badgeTone = vol.isStale
              ? 'bg-amber-100 text-amber-800'
              : vol.isLive
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-slate-100 text-slate-600';
            const dotTone = vol.isStale
              ? 'bg-amber-500'
              : vol.isLive
              ? 'bg-emerald-500'
              : 'bg-slate-400';
            const timeLabel = vol.lastPing || (vol.capturedAt ? new Date(vol.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'No GPS ping');
            return (
              <div
                key={vol.id}
                onClick={() => onSelectVolunteer && onSelectVolunteer(vol)}
                className={`pt-2 p-3 rounded-xl transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-blue-50/80 border border-blue-200 shadow-2xs'
                    : 'hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-black text-slate-700 text-xs">
                        {(vol.name || 'V').charAt(0)}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${dotTone}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-xs truncate">{vol.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{vol.designation || 'Field Volunteer'}</div>
                    </div>
                  </div>

                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${badgeTone}`}>
                    {statusText}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <div className="flex items-center space-x-1 truncate max-w-[170px]">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate font-medium">
                      {vol.wardCode ? `${vol.wardCode}: ` : ''}{vol.wardName || 'Assigned Ward'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0 tabular-nums">
                    <span className="font-bold text-blue-600">{vol.doorsKnocked || 0} Logs</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-700 font-bold">
                      {vol.batteryLevel != null ? `${vol.batteryLevel}% Batt` : 'Batt N/A'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[9px] text-slate-400 pt-0.5 gap-2">
                  <span className="truncate">
                    {vol.assignedBooth?.split('(')[0] || 'Booth Duty'}
                    {vol.gpsAccuracyMeters != null ? ` • ±${vol.gpsAccuracyMeters}m` : ''}
                  </span>
                  <span className="text-slate-500 font-medium shrink-0 flex items-center space-x-0.5 tabular-nums">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{timeLabel}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
