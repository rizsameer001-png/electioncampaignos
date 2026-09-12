import React, { useState } from 'react';
import {
  Megaphone,
  MessageSquare,
  Send,
  Users,
  CheckCircle2,
  Phone,
  Radio,
  Plus
} from 'lucide-react';

export const CampaignAdminCommunicationView = ({ campaign }) => {
  const [broadcastText, setBroadcastText] = useState('');
  const [targetAudience, setTargetAudience] = useState('all_volunteers');
  const [sentSuccess, setSentSuccess] = useState(false);

  const mockBroadcasts = [
    { id: 'bc-1', title: 'Reminder: Zonal Booth Meeting at Zakir Nagar', channel: 'WhatsApp', audience: 'All 8 Campaign Managers', sentAt: 'Today 08:30 AM', delivered: '100%' },
    { id: 'bc-2', title: 'Ward 4 Door-to-Door Volunteer Rally Briefing', channel: 'SMS', audience: '324 Volunteers', sentAt: 'Yesterday 04:00 PM', delivered: '98.4%' },
    { id: 'bc-3', title: 'Candidate Public Address Live Stream Link', channel: 'WhatsApp', audience: '15,000 Verified Voters', sentAt: '22 Aug 06:00 PM', delivered: '96.2%' }
  ];

  const handleSendBroadcast = (e) => {
    e.preventDefault();
    if (!broadcastText) return;
    setSentSuccess(true);
    setTimeout(() => {
      setSentSuccess(false);
      setBroadcastText('');
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider flex items-center space-x-1.5">
            <span>Direct Outreach & Broadcaster</span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span className="text-slate-500 font-normal">WhatsApp & SMS Channels</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Campaign Communication</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Send instant field directives to 8 managers, 324 volunteers, and broadcast candidate video messages.
          </p>
        </div>

        {/* Quick Dispatch Composer */}
        <form onSubmit={handleSendBroadcast} className="pt-2 border-t border-slate-100 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="w-full sm:w-64">
              <label className="block text-slate-700 font-bold mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
              >
                <option value="all_volunteers">All 324 Active Volunteers</option>
                <option value="managers">8 Campaign Managers</option>
                <option value="booth_presidents">145 Booth Presidents</option>
                <option value="survey_teams">Survey & Research Team</option>
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-slate-700 font-bold mb-1">Broadcast Message Text</label>
              <input
                type="text"
                placeholder="Type urgent ground instruction or mobilization alert..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="self-end">
              <button
                type="submit"
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center space-x-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sentSuccess ? 'Dispatched!' : 'Send Broadcast'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Broadcast History */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-xs">Recent Broadcast Dispatches</h3>
          <span className="text-xs text-slate-500">DLT & WhatsApp Enterprise verified</span>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {mockBroadcasts.map((bc) => (
            <div key={bc.id} className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors">
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900">{bc.title}</div>
                <div className="text-[11px] text-slate-500">
                  Channel: <strong className="text-blue-700">{bc.channel}</strong> • Target: {bc.audience} • Sent: {bc.sentAt}
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-md text-[11px]">
                {bc.delivered} Delivered
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
