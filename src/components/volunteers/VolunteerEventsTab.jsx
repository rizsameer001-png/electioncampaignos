// src/components/volunteers/VolunteerEventsTab.jsx

import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles
} from 'lucide-react';

export const VolunteerEventsTab = ({
  events = [],
  onUpdateEventRsvp
}) => {
  const safeEvents = Array.isArray(events) ? events : [];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            <span>My Campaign Events ({safeEvents.length})</span>
          </h2>
          <p className="text-xs text-slate-500">
            Upcoming ward meetings, volunteer training sessions, and candidate rallies
          </p>
        </div>

        <div className="px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-bold self-start sm:self-auto">
          2026 Assembly Calendar
        </div>
      </div>

      {/* Events List */}
      {safeEvents.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2 text-slate-500 text-xs">
          <p className="font-bold text-slate-700 text-sm">No upcoming campaign events scheduled for your ward/booth</p>
          <p>Ward meetings, rallies, and volunteer training sessions will be displayed here when announced.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {safeEvents.map((evt) => {
          const rsvpBadge =
            evt.rsvp === 'Attending'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : evt.rsvp === 'Maybe'
              ? 'bg-amber-100 text-amber-800 border-amber-200'
              : 'bg-rose-100 text-rose-800 border-rose-200';

          return (
            <div
              key={evt.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs hover:border-amber-200 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                    {evt.category || 'Campaign Event'}
                  </span>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${rsvpBadge}`}>
                    RSVP: {evt.rsvp}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-black text-slate-900">{evt.title}</h3>
                  <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                    {evt.description}
                  </p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    <span className="font-bold">{evt.date}</span>
                    <span>•</span>
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span className="font-bold">{evt.time}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">{evt.location}</span>
                  </div>

                  <div className="flex items-center space-x-2 text-[11px] text-slate-500 pt-0.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Organizer: <strong>{evt.organizer}</strong> ({evt.attendeeCount || 24} expected)</span>
                  </div>
                </div>
              </div>

              {/* RSVP Action Buttons */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">
                  Update Your RSVP:
                </span>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    onClick={() => onUpdateEventRsvp(evt.id, 'Attending')}
                    className={`py-1.5 px-2 rounded-xl font-bold transition-all border text-center flex items-center justify-center space-x-1 ${
                      evt.rsvp === 'Attending'
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Going</span>
                  </button>

                  <button
                    onClick={() => onUpdateEventRsvp(evt.id, 'Maybe')}
                    className={`py-1.5 px-2 rounded-xl font-bold transition-all border text-center flex items-center justify-center space-x-1 ${
                      evt.rsvp === 'Maybe'
                        ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Maybe</span>
                  </button>

                  <button
                    onClick={() => onUpdateEventRsvp(evt.id, 'Declined')}
                    className={`py-1.5 px-2 rounded-xl font-bold transition-all border text-center flex items-center justify-center space-x-1 ${
                      evt.rsvp === 'Declined'
                        ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Can't Go</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};
