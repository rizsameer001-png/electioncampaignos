import React from 'react';
import { MapPin, AlertTriangle, ChevronRight, CheckCircle2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '../../../context/AuthContext.jsx';

export function BoothCoverageWidget({ covered = 283, total = 320, onNavigate }) {
  const { hasPermission } = useAuth();
  const safeTotal = Number(total) || 1;
  const safeCovered = Number(covered) || 0;
  const percentage = safeTotal > 0 ? Math.min(100, Math.round((safeCovered / safeTotal) * 100)) : 0;
  const unassigned = Math.max(0, safeTotal - safeCovered);

  const chartData = [
    { name: 'Covered Booths', value: covered, color: '#8b5cf6' },
    { name: 'Unassigned Swing Booths', value: unassigned, color: '#f59e0b' }
  ];

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-300 transition-all space-y-3 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Booth GIS Coverage</span>
          <span className="text-[10px] text-slate-400 font-medium">Polling Booth Deployment Ratio</span>
        </div>
        <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
          <MapPin className="w-5 h-5" />
        </div>
      </div>

      <div className="grid grid-cols-2 items-center gap-2">
        <div className="h-20 w-full relative flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                innerRadius={22}
                outerRadius={36}
                paddingAngle={3}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px' }}
                formatter={(val, name) => [`${val} Booths`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-black text-slate-900">{percentage}%</span>
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-1.5 text-slate-800 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
            <span>{covered} Mapped</span>
          </div>
          <div className="flex items-center space-x-1.5 text-amber-700 font-bold">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>{unassigned} Unassigned</span>
          </div>
          <p className="text-[10px] text-slate-500">Total: {total} Booths</p>
        </div>
      </div>

      {unassigned > 0 && (
        <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-800 font-semibold flex items-center justify-between">
          <span>⚠️ {unassigned} Swing Booths need Captains</span>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
        <span className="text-[11px] text-slate-500 font-medium">ECI Polling Ward Data</span>
        {onNavigate && hasPermission('booth_map_intel') && (
          <button
            onClick={() => onNavigate('constituency-intel')}
            className="text-purple-600 font-bold text-[11px] hover:underline flex items-center space-x-1"
          >
            <span>GIS Map</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
