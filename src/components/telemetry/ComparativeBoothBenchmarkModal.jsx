// src/components/telemetry/ComparativeBoothBenchmarkModal.jsx
import React, { useState, useEffect } from 'react';
import {
  GitCompare,
  X,
  Users,
  Footprints,
  TrendingUp,
  MapPin,
  Flame,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Award
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

export const ComparativeBoothBenchmarkModal = ({
  isOpen,
  onClose,
  allBooths = []
}) => {
  const [selectedBoothIds, setSelectedBoothIds] = useState(() => {
    return allBooths.slice(0, 3).map(b => b.id);
  });

  // Keep selected booth IDs synced if allBooths changes and selectedBoothIds is empty
  useEffect(() => {
    if (selectedBoothIds.length === 0 && allBooths.length > 0) {
      setSelectedBoothIds(allBooths.slice(0, 3).map(b => b.id));
    }
  }, [allBooths, selectedBoothIds.length]);

  if (!isOpen) return null;

  const comparedBooths = allBooths.filter(b => selectedBoothIds.includes(b.id));

  const toggleBooth = (id) => {
    if (selectedBoothIds.includes(id)) {
      if (selectedBoothIds.length > 1) {
        setSelectedBoothIds(selectedBoothIds.filter(bId => bId !== id));
      }
    } else {
      if (selectedBoothIds.length < 4) {
        setSelectedBoothIds([...selectedBoothIds, id]);
      }
    }
  };

  // Comparative metrics for Recharts
  const comparisonChartData = comparedBooths.map(b => ({
    name: b.name.slice(0, 14),
    coverageRate: Math.round(((b.votersContacted || 0) / (b.votersTotal || 1)) * 100),
    turnoutForecast: b.voterTurnout || 65,
    volunteers: (b.assignedVolunteers || 2) * 10, // scaled for chart
    satisfaction: Math.round(b.satisfactionIndex || 75)
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                Comparative Polling Booth Benchmarking Matrix
                <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
                  Multi-Booth Telemetry Analytics
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Side-by-side comparative diagnostics across turnout elasticity, ground contact velocity, and volunteer efficacy.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Booth Selector Pills */}
        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-500 mr-1">Select Booths (Max 4):</span>
            {allBooths.map(b => {
              const isSelected = selectedBoothIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  onClick={() => toggleBooth(b.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {b.code} - {b.name.slice(0, 16)}
                </button>
              );
            })}
          </div>

          <span className="text-slate-500 font-bold">
            {selectedBoothIds.length} Selected
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-6">
          {/* Side-by-side Metrics Cards Grid */}
          <div className={`grid grid-cols-1 md:grid-cols-${comparedBooths.length} gap-4`}>
            {comparedBooths.map(b => {
              const contactPercent = Math.round(((b.votersContacted || 0) / (b.votersTotal || 1)) * 100);
              return (
                <div key={b.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                        {b.code}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 mt-1.5">{b.name}</h3>
                      <p className="text-xs text-slate-500">{b.wardName}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Registered Electors:</span>
                      <strong className="text-slate-900">{b.votersTotal?.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contacted Rate:</span>
                      <strong className="text-emerald-700 font-bold">{contactPercent}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Historical Turnout:</span>
                      <strong className="text-indigo-700 font-bold">{b.voterTurnout}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Volunteers Assigned:</span>
                      <strong className="text-slate-900">{b.assignedVolunteers} Active</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Doorstep Pace:</span>
                      <strong className="text-slate-800">{b.doorsKnockedTotal || 340} Knocks</strong>
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>Ground Saturation</span>
                      <span>{contactPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${contactPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparative Bar Chart Visualization */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Comparative Performance Diagnostics</span>
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="coverageRate" name="Coverage Rate %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="turnoutForecast" name="Turnout %" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="satisfaction" name="Voter Leaning %" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">Real-time Comparative Telemetry Suite</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition-all cursor-pointer"
          >
            Close Matrix
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComparativeBoothBenchmarkModal;
