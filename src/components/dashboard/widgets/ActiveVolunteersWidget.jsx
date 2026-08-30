import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, ChevronRight, UserCheck, PhoneCall, MapPin, BatteryWarning } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useAuth } from '../../../context/AuthContext.jsx';
import { subscribeToBatteryAlerts } from '../../../services/batteryNotificationService.js';

export function ActiveVolunteersWidget({ count = 1420, growth = 14.2, onNavigate }) {
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState('trend'); // 'trend' or 'roles'
  const [batteryAlertCount, setBatteryAlertCount] = useState(0);

  useEffect(() => {
    const unsub = subscribeToBatteryAlerts((alerts) => {
      setBatteryAlertCount(alerts.length);
    });
    return () => unsub();
  }, []);

  const trendData = [
    { day: 'Mon', active: 1100 },
    { day: 'Tue', active: 1180 },
    { day: 'Wed', active: 1250 },
    { day: 'Thu', active: 1310 },
    { day: 'Fri', active: 1360 },
    { day: 'Sat', active: 1390 },
    { day: 'Sun', active: count }
  ];

  const roleBreakdown = [
    { role: 'Booth Captains', count: 283, target: 320, color: 'bg-blue-600' },
    { role: 'Door-to-Door Canvassers', count: 850, target: 900, color: 'bg-emerald-600' },
    { role: 'Digital Advocates', count: 287, target: 300, color: 'bg-purple-600' }
  ];

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all space-y-3 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Ground Fleet</span>
          <span className="text-[10px] text-slate-400 font-medium">Active Volunteer Force</span>
        </div>
        <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
          <Users className="w-5 h-5" />
        </div>
      </div>

      {/* Main Count & Trend Badge */}
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-black text-slate-900">{count.toLocaleString()}</span>
          <span className="text-xs font-semibold text-emerald-600 flex items-center">
            <TrendingUp className="w-3.5 h-3.5 mr-0.5" /> +{growth}%
          </span>
        </div>

        <div className="flex space-x-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
          <button
            onClick={() => setActiveTab('trend')}
            className={`px-2 py-1 rounded-md transition-all ${activeTab === 'trend' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}
          >
            Trend
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-2 py-1 rounded-md transition-all ${activeTab === 'roles' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}
          >
            Roles
          </button>
        </div>
      </div>

      {/* Recharts Area Chart or Role Breakdown */}
      {activeTab === 'trend' ? (
        <div className="h-20 w-full mt-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px' }}
                formatter={(val) => [`${val} Volunteers`, 'Active']}
              />
              <Area type="monotone" dataKey="active" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorActive)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="space-y-2 text-xs py-1">
          {roleBreakdown.map((r, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex justify-between font-semibold text-slate-700 text-[11px]">
                <span>{r.role}</span>
                <span className="font-bold text-slate-900">{r.count} / {r.target}</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${r.color}`}
                  style={{ width: `${Math.min((r.count / r.target) * 100, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer link */}
      <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
        {batteryAlertCount > 0 ? (
          <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 flex items-center space-x-1 animate-pulse">
            <BatteryWarning className="w-3 h-3 text-rose-600" />
            <span>{batteryAlertCount} Low Battery (&lt;15%)</span>
          </span>
        ) : (
          <span className="text-[11px] text-slate-500 font-medium">Assigned across 320 Booths</span>
        )}
        {onNavigate && hasPermission('volunteer_roster') && (
          <button
            onClick={() => onNavigate('volunteers')}
            className="text-blue-600 font-bold text-[11px] hover:underline flex items-center space-x-1"
          >
            <span>Directory</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
