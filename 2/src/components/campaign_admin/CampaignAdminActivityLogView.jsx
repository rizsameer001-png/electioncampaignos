import React from 'react';
import {
  Clock,
  User,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  Search,
  Filter
} from 'lucide-react';

export const CampaignAdminActivityLogView = ({ campaign }) => {
  const activities = [
    { id: 'l-1', time: '10:20 AM Today', user: 'Ali Raza (Survey Lead)', action: 'Submitted Booth 45 household survey (42 forms recorded)', type: 'survey' },
    { id: 'l-2', time: '09:45 AM Today', user: 'Faizan (Volunteer Incharge)', action: 'Enrolled 12 new youth volunteers from Okhla Vihar', type: 'volunteer' },
    { id: 'l-3', time: '09:10 AM Today', user: 'Rahul Kumar (Campaign Manager)', action: 'Created new Booth Meeting for Jamia Nagar Cluster #3', type: 'program' },
    { id: 'l-4', time: '08:30 AM Today', user: 'Rahul Kumar (Campaign Manager)', action: 'Dispatched WhatsApp broadcast reminder to all 8 managers', type: 'comm' },
    { id: 'l-5', time: 'Yesterday 06:30 PM', user: 'Saba Khan (Coordinator)', action: 'Updated Ward 2 voter canvassing list (320 verified supporters)', type: 'canvass' },
    { id: 'l-6', time: 'Yesterday 04:15 PM', user: 'Media Team (Sameer)', action: 'Campaign Pamphlet Distribution Phase 2 marked Completed', type: 'task' },
    { id: 'l-7', time: '23 Aug 11:00 AM', user: 'Adv. Qasim (Legal Liaison)', action: 'Filed ECI Form 26 statutory weekly expense report', type: 'budget' }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
            <span>Audit Trail & Historical Actions</span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span className="text-slate-500 font-normal">Ground Activity Timeline</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Ground Activity Log</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time chronological timeline of all manager submissions, surveys, events, and task updates.
          </p>
        </div>
      </div>

      {/* Activity Timeline List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100 text-xs">
        {activities.map((act) => (
          <div key={act.id} className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/80 transition-colors">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl mt-0.5 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 text-sm">{act.action}</div>
                <div className="text-slate-500 flex items-center space-x-2 text-[11px]">
                  <span className="font-medium text-slate-700">{act.user}</span>
                  <span>•</span>
                  <span className="font-mono text-slate-400">{act.time}</span>
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold shrink-0">
              Verified
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
