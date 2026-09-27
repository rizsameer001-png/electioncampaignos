import React, { useState } from 'react';
import {
  Calendar,
  Radio,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Camera,
  Layers,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

export const CandidateCampaignActivitiesTab = ({
  candidate,
  todayActivities = [],
  upcomingPrograms = [],
  completedLog = []
}) => {
  const [activeSubTab, setActiveSubTab] = useState('today'); // 'today', 'upcoming', 'completed'

  const hasAnyData = todayActivities.length > 0 || upcomingPrograms.length > 0 || completedLog.length > 0;

  if (!hasAnyData) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200" id="candidate-activities-root">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span>Campaign Programs & Field Engagements</span>
            </h2>
            <p className="text-xs text-slate-500">
              Candidate schedule, mass public rallies, townhalls, and historic activity archives for {candidate?.name}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3 shadow-2xs">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No campaign activity available yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Dispatch campaign actions or assign ground tasks to populate live field activity metrics from PostgreSQL.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-activities-root">
      {/* Header & Sub navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span>Campaign Programs & Field Engagements</span>
            </h2>
            <p className="text-xs text-slate-500">
              Candidate schedule, mass public rallies, townhalls, and historic activity archives for {candidate?.name}
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveSubTab('today')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'today'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Today's Actions ({todayActivities.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('upcoming')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'upcoming'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Upcoming Programs ({upcomingPrograms.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('completed')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                activeSubTab === 'completed'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Completed Log ({completedLog.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-view 1: Today's Schedule & Live Engagements */}
      {activeSubTab === 'today' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {todayActivities.map((act) => (
              <div
                key={act.id}
                className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 border border-slate-200">
                        {act.time}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          act.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : act.status === 'in_progress'
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {act.status.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{act.type}</span>
                    </div>

                    <h3 className="text-base font-black text-slate-900">{act.title}</h3>
                    <div className="flex items-center space-x-1.5 text-slate-600 text-xs">
                      <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{act.location}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <span className="text-xs font-black text-slate-900 block">{act.attendance}</span>
                    <span className="text-[10px] text-slate-500 block">{act.volunteersInvolved} Staff / Volunteers</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 leading-relaxed">
                  <strong>Outcome / Key Notes:</strong> {act.outcome}
                </div>

                {act.photos && act.photos.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center space-x-1">
                      <Camera className="w-3 h-3" />
                      <span>Field Photos & Media</span>
                    </div>
                    <div className="flex items-center space-x-3 overflow-x-auto pb-1">
                      {act.photos.map((p, idx) => (
                        <img
                          key={idx}
                          src={p}
                          alt="Campaign event"
                          className="w-24 h-24 rounded-xl object-cover border border-slate-200 shadow-xs shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-view 2: Upcoming Major Programs */}
      {activeSubTab === 'upcoming' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingPrograms.map((prog) => (
              <div
                key={prog.id}
                className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 font-black rounded-lg text-xs">
                      {prog.date} • {prog.time}
                    </span>
                    <h3 className="text-sm font-black text-slate-900 pt-1">{prog.title}</h3>
                    <p className="text-xs text-slate-500">{prog.venue}</p>
                  </div>
                  <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl shrink-0">
                    {prog.expectedTurnout}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 text-[10px] font-bold block uppercase">Coordinator</span>
                    <span className="font-bold text-slate-800">{prog.leadCoordinator}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-slate-400 text-[10px] font-bold block uppercase">Admin Permits</span>
                    <span className="font-bold text-emerald-700">
                      {prog.permitsReceived ? '✓ SDM Cleared' : '⏳ In Review'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                  <span>Budget Allocated: <strong>{prog.budgetAllocated}</strong></span>
                  <span className="text-indigo-600 font-bold">Confirmed Program</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-view 3: Completed Activity Logs */}
      {activeSubTab === 'completed' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedLog.map((log) => (
              <div
                key={log.id}
                className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                      {log.date}
                    </span>
                    <span className="text-slate-500 font-medium">{log.attendance}</span>
                  </div>

                  <h3 className="font-black text-slate-900 text-sm">{log.title}</h3>
                  <p className="text-slate-500 text-xs">{log.location}</p>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 leading-relaxed text-[11px]">
                    <strong>Outcome:</strong> {log.outcome}
                  </div>

                  {log.issuesIdentified && (
                    <div className="text-[11px] text-amber-900 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                      <strong>Issue Logged:</strong> {log.issuesIdentified}
                    </div>
                  )}
                </div>

                {log.photoUrl && (
                  <img
                    src={log.photoUrl}
                    alt={log.title}
                    className="w-full h-32 rounded-xl object-cover border border-slate-200 mt-2"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
