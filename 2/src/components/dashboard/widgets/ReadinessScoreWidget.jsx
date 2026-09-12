import React, { useState } from 'react';
import { ShieldCheck, ChevronRight, CheckCircle2, AlertTriangle, Clock, Info, X } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

export function ReadinessScoreWidget({ score = 84, onNavigate }) {
  const [showDetailModal, setShowDetailModal] = useState(false);

  const pillarData = [
    { name: 'Financial & ECI Compliance', score: 92, status: 'Passed', weight: '25%', color: '#10b981' },
    { name: 'Voter Data Verification', score: 88, status: 'Passed', weight: '20%', color: '#3b82f6' },
    { name: 'Volunteer Fleet Readiness', score: 82, status: 'Passed', weight: '20%', color: '#6366f1' },
    { name: 'Booth Captain Coverage', score: 78, status: 'Warning', weight: '20%', color: '#f59e0b' },
    { name: 'Media & Campaign Content', score: 80, status: 'Passed', weight: '15%', color: '#8b5cf6' }
  ];

  const gaugeData = [
    { name: 'Score', value: score, fill: score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444' }
  ];

  return (
    <>
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all space-y-3 flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Audit Readiness</span>
            <span className="text-[10px] text-slate-400 font-medium">ECI & Campaign Compliance Score</span>
          </div>
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Center Section: Gauge Chart + Numeric Score */}
        <div className="grid grid-cols-2 items-center gap-2 my-1">
          <div className="h-24 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="65%"
                outerRadius="95%"
                barSize={10}
                data={gaugeData}
                startAngle={180}
                endAngle={0}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar
                  background={{ fill: '#f1f5f9' }}
                  dataKey="value"
                  cornerRadius={10}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 top-3 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-slate-900">{score}</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase">/ 100</span>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                Audited & Approved
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium leading-tight">
              4 of 5 Pillars fully compliant. 1 pillar requires booth captain review.
            </p>
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
          <button
            onClick={() => setShowDetailModal(true)}
            className="text-blue-600 font-bold text-[11px] hover:underline flex items-center space-x-1"
          >
            <Info className="w-3.5 h-3.5" />
            <span>View 5-Pillar Breakdown</span>
          </button>
          {onNavigate && (
            <button
              onClick={() => onNavigate('readiness')}
              className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              title="Open Readiness Engine"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">5-Pillar Readiness Breakdown</h3>
              </div>
              <button onClick={() => setShowDetailModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-3">
              {pillarData.map((p, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex justify-between items-center font-bold text-slate-800">
                    <span>{p.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      p.status === 'Passed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {p.score}% ({p.status})
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${p.score}%`, backgroundColor: p.color }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
