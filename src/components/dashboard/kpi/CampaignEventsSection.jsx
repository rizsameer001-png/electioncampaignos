import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { getPerformanceActivitiesApi } from '../../../services/candidateDashboardService.js';

export const CampaignEventsSection = ({
  kpiSummary,
  candidate,
  timeRange = '7d',
  zone = 'all',
  onOpenScheduleEventModal
}) => {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [activities, setActivities] = useState([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);

  const eventsSummary = kpiSummary?.events || {};
  const completedCount = Number(eventsSummary.completedCount) || 0;
  const totalScheduled = Number(eventsSummary.totalScheduled) || 0;
  const upcomingCount = Number(eventsSummary.upcomingCount) || 0;
  const totalAttendance = Number(eventsSummary.totalAttendance) || 0;

  useEffect(() => {
    let isMounted = true;
    const fetchActivities = async () => {
      const candId = candidate?.id || candidate?.candidateId;
      if (!candId) {
        setIsLoadingEvents(false);
        return;
      }
      setIsLoadingEvents(true);
      try {
        const data = await getPerformanceActivitiesApi(candId, timeRange, zone);
        if (isMounted) {
          setActivities(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) setActivities([]);
      } finally {
        if (isMounted) setIsLoadingEvents(false);
      }
    };
    fetchActivities();
    return () => { isMounted = false; };
  }, [candidate?.id, timeRange, zone]);

  const upcomingList = activities.filter(a => {
    const st = (a.status || '').toLowerCase();
    return st.includes('schedule') || st.includes('upcoming') || st.includes('pending');
  });

  const completedList = activities.filter(a => {
    const st = (a.status || '').toLowerCase();
    return st.includes('complete') || st.includes('held') || st.includes('approved');
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6" id="kpi-campaign-events-section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Campaign Event Counts & Execution</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">
              {completedCount} Held / {upcomingCount} Upcoming ({totalScheduled} Total)
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Rallies, townhall sabhas, padyatras, and crowd turnout derived from PostgreSQL ({timeRange}, Zone: {zone})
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

      {totalScheduled === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No Campaign Events Scheduled For Selected Filters</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            The active PostgreSQL database contains 0 campaign events for time horizon [{timeRange}] and zone [{zone}].
          </p>
          <button
            onClick={onOpenScheduleEventModal}
            className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-purple-700 cursor-pointer inline-flex items-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule First Event</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/55 space-y-2 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
              Total Execution
            </span>
            <div className="text-2xl font-black text-slate-900">{totalScheduled} Events</div>
            <p className="text-xs text-slate-500">{completedCount} Completed, {upcomingCount} Upcoming</p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/55 space-y-2 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
              Total Footfall Turnout
            </span>
            <div className="text-2xl font-black text-slate-900">{totalAttendance.toLocaleString()} Citizens</div>
            <p className="text-xs text-slate-500">Recorded attendance across completed events</p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/55 space-y-2 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
              Completion Rate
            </span>
            <div className="text-2xl font-black text-slate-900">{eventsSummary.completionRatePercent || 0}%</div>
            <p className="text-xs text-slate-500">Roadmap execution velocity</p>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-slate-100 space-y-4">
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'upcoming' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Upcoming Scheduled ({upcomingList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'completed' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Completed Log ({completedList.length})</span>
          </button>
        </div>

        {isLoadingEvents ? (
          <div className="text-center py-8 text-slate-400 text-xs">Loading campaign events from PostgreSQL...</div>
        ) : activeTab === 'upcoming' ? (
          upcomingList.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">No upcoming campaign events match selected filters.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingList.map((evt) => (
                <div key={evt.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 text-left">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                        {evt.type || 'Campaign Event'}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">{evt.title}</h4>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {evt.status || 'Scheduled'}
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
                </div>
              ))}
            </div>
          )
        ) : (
          completedList.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">No completed campaign events match selected filters.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedList.map((evt) => (
                <div key={evt.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 text-left">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                        Completed Event
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">{evt.title}</h4>
                    </div>
                    <span className="text-xs font-black text-slate-900">
                      {evt.actualTurnout || 0} Turnout
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <div className="flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{evt.date}</span>
                    </div>
                    <div className="flex items-center space-x-1.5 col-span-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{evt.venue}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default CampaignEventsSection;
