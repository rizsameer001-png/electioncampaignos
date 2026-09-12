import React, { useState } from 'react';
import { TrendingUp, MessageSquare, ChevronRight, ThumbsUp, HelpCircle, ThumbsDown } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useAuth } from '../../../context/AuthContext.jsx';

export function SentimentScoreWidget({ score = 68, weeklyGain = 8.4, onNavigate }) {
  const { hasPermission } = useAuth();
  const [activeView, setActiveView] = useState('topics'); // 'topics' or 'ratio'

  const topicData = [
    { topic: 'Weavers', score: 78, fill: '#10b981' },
    { topic: 'Infra', score: 65, fill: '#3b82f6' },
    { topic: 'Jobs', score: 58, fill: '#f59e0b' },
    { topic: 'Power', score: 72, fill: '#6366f1' }
  ];

  const ratioData = [
    { label: 'Positive', pct: 68, color: 'bg-emerald-500' },
    { label: 'Neutral', pct: 20, color: 'bg-slate-400' },
    { label: 'Negative', pct: 12, color: 'bg-rose-500' }
  ];

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all space-y-3 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Voter Sentiment Index</span>
          <span className="text-[10px] text-slate-400 font-medium">Door Survey & Social Listening</span>
        </div>
        <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-black text-slate-900">+{score}</span>
          <span className="text-xs font-bold text-slate-400">/ 100</span>
          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-md ml-auto">
            +{weeklyGain}% Wk
          </span>
        </div>

        <div className="flex space-x-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
          <button
            onClick={() => setActiveView('topics')}
            className={`px-2 py-1 rounded-md transition-all ${activeView === 'topics' ? 'bg-white text-amber-600 shadow-xs' : 'text-slate-500'}`}
          >
            Issues
          </button>
          <button
            onClick={() => setActiveView('ratio')}
            className={`px-2 py-1 rounded-md transition-all ${activeView === 'ratio' ? 'bg-white text-amber-600 shadow-xs' : 'text-slate-500'}`}
          >
            Ratio
          </button>
        </div>
      </div>

      {activeView === 'topics' ? (
        <div className="h-20 w-full mt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="topic" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px' }}
                formatter={(val) => [`${val}% Approval`, 'Sentiment']}
              />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {topicData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="space-y-2 py-1">
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            {ratioData.map((r, i) => (
              <div
                key={i}
                className={`${r.color} h-full`}
                style={{ width: `${r.pct}%` }}
                title={`${r.label}: ${r.pct}%`}
              />
            ))}
          </div>
          <div className="flex justify-between text-[10px] font-bold text-slate-600">
            <span className="text-emerald-600">👍 Positive 68%</span>
            <span className="text-slate-500">😐 Neutral 20%</span>
            <span className="text-rose-600">👎 Negative 12%</span>
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
        <span className="text-[11px] text-slate-500 font-medium">1,420 Survey Logs</span>
        {onNavigate && hasPermission('booth_map_intel') && (
          <button
            onClick={() => onNavigate('constituency-intel')}
            className="text-amber-600 font-bold text-[11px] hover:underline flex items-center space-x-1"
          >
            <span>Intel Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
