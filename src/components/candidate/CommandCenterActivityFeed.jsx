import React from 'react';
import {
  Clock,
  Radio,
  CheckCircle2,
  Users,
  MapPin,
  Calendar,
  ChevronRight,
  MessageSquare,
  AlertTriangle
} from 'lucide-react';

export const CommandCenterActivityFeed = ({
  candidate,
  todayActivities = [],
  onNavigateTab
}) => {
  // Master activity events stream
  const timelineEvents = [
    {
      id: 'ev-1',
      type: 'canvass',
      icon: Users,
      color: 'blue',
      title: 'Ground Team Alpha completed Canvassing Loop in Ward 3',
      description: '46 households covered; 38 voter promise slips accepted. No major opposition pushback noted.',
      time: '6 mins ago',
      badge: 'Canvass'
    },
    {
      id: 'ev-2',
      type: 'task',
      icon: CheckCircle2,
      color: 'emerald',
      title: 'Campaign Manager submitted Task for Candidate Sign-Off',
      description: '15 Polling Booth Agents onboarded and verified in Ward 12-14 perimeter.',
      time: '18 mins ago',
      badge: 'Task Review'
    },
    {
      id: 'ev-3',
      type: 'survey',
      icon: Radio,
      color: 'purple',
      title: '52 Voter Sentiment Surveys Ingested into Intel Hub',
      description: 'Key priority issues flagged: 24/7 Clean Drinking Water, Streetlights, and Youth Vocational Centers.',
      time: '34 mins ago',
      badge: 'Survey'
    },
    {
      id: 'ev-4',
      type: 'grievance',
      icon: AlertTriangle,
      color: 'amber',
      title: 'Drainage Overhaul Grievance Escalation in Sector 5',
      description: 'Zonal Manager dispatched repair coordination team to clear main municipal culvert before evening public meeting.',
      time: '1 hr ago',
      badge: 'Grievance'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Live Field Activity & Operational Timeline
            </h3>
            <p className="text-[11px] text-slate-500">
              Real-time audit log of volunteer actions, manager submissions & survey syncs
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigateTab && onNavigateTab('campaign')}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1 cursor-pointer transition-colors"
        >
          <span>Full Schedule</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Stream List */}
      <div className="space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
        {timelineEvents.map((event) => {
          const Icon = event.icon;
          return (
            <div key={event.id} className="flex items-start space-x-3 relative text-xs">
              <div
                className={`w-8 h-8 rounded-full bg-${event.color}-50 border-2 border-${event.color}-200 flex items-center justify-center text-${event.color}-600 shrink-0 z-10`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>

              <div className="flex-1 bg-slate-50/80 hover:bg-slate-100/70 p-3 rounded-xl border border-slate-200/80 transition-all space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{event.title}</span>
                  <span className="text-[10px] text-slate-400 font-medium shrink-0 flex items-center space-x-1">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{event.time}</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {event.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
