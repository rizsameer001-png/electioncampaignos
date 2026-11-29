// src/components/telemetry/ComparativeBoothBenchmarkModal.jsx
import React, { useState, useEffect } from 'react';
import {
  GitCompare,
  X,
  BarChart3,
  AlertCircle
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

const GRID_COLS_CLASS = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4'
};

export const ComparativeBoothBenchmarkModal = ({
  isOpen,
  onClose,
  allBooths = []
}) => {
  const [selectedBoothIds, setSelectedBoothIds] = useState(() => {
    return allBooths.slice(0, 3).map(b => b.id);
  });

  useEffect(() => {
    if (allBooths.length > 0 && selectedBoothIds.length === 0) {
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
    } else if (selectedBoothIds.length < 4) {
      setSelectedBoothIds([...selectedBoothIds, id]);
    }
  };

  const getBoothMetrics = (b) => {
    const registeredVoters = Number(b.registeredVoters ?? b.totalElectorate ?? 0);
    const contactedVoters = Number(b.contactedVoters ?? b.registeredInDb ?? 0);
    const coveragePct = b.coveragePct !== undefined
      ? Math.min(100, Math.max(0, Number(b.coveragePct)))
      : (registeredVoters > 0 ? Math.min(100, Math.round((contactedVoters / registeredVoters) * 100)) : 0);
    const supporterPct = Math.min(100, Math.max(0, Number(b.supporterPct ?? 0)));
    const volunteerCount = typeof b.volunteerCount === 'number'
      ? b.volunteerCount
      : (Array.isArray(b.assignedVolunteers) ? b.assignedVolunteers.length : 0);
    const doorsKnocked = Number(b.doorsKnocked ?? 0);
    return { registeredVoters, contactedVoters, coveragePct, supporterPct, volunteerCount, doorsKnocked };
  };

  const comparisonChartData = comparedBooths.map(b => {
    const m = getBoothMetrics(b);
    return {
      name: (b.code || b.name || '').slice(0, 14),
      coverageRate: m.coveragePct,
      supporterRate: m.supporterPct,
      doorsKnocked: m.doorsKnocked
    };
  });

  const gridClass = GRID_COLS_CLASS[comparedBooths.length] || 'md:grid-cols-2';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Comparative Polling Booth Benchmarking Matrix
              </h2>
              <p className="text-xs text-slate-300">
                Side-by-side diagnostics across voter contact coverage, supporter share, volunteers, and doorstep knocks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 max-h-24 overflow-y-auto">
            <span className="font-bold text-slate-500 mr-1">Select Booths (Max 4):</span>
            {allBooths.slice(0, 24).map(b => {
              const isSelected = selectedBoothIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleBooth(b.id)}
                  className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {b.code} - {(b.name || '').slice(0, 16)}
                </button>
              );
            })}
          </div>

          <span className="text-slate-500 font-bold shrink-0">
            {comparedBooths.length} Selected
          </span>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-6">
          {comparedBooths.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
              <AlertCircle className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">No Polling Booths Loaded</h3>
              <p className="text-xs text-slate-500">No polling stations were found inside your current authorized scope.</p>
            </div>
          ) : (
            <>
              <div className={`grid grid-cols-1 ${gridClass} gap-4`}>
                {comparedBooths.map(b => {
                  const m = getBoothMetrics(b);
                  return (
                    <div key={b.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                      <div>
                        <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                          {b.code}
                        </span>
                        <h3 className="text-sm font-black text-slate-900 mt-1.5">{b.name}</h3>
                        <p className="text-xs text-slate-500">{b.wardName}</p>
                      </div>

                      <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Registered Electors:</span>
                          <strong className="text-slate-900">{m.registeredVoters.toLocaleString()}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Contact Coverage:</span>
                          <strong className="text-emerald-700 font-bold">{m.coveragePct}%</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Supporter Share:</span>
                          <strong className="text-indigo-700 font-bold">{m.supporterPct}%</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Volunteers Assigned:</span>
                          <strong className="text-slate-900">{m.volunteerCount} Assigned</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Doors Knocked:</span>
                          <strong className="text-slate-800">{m.doorsKnocked.toLocaleString()} Visits</strong>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-500">
                          <span>Ground Saturation</span>
                          <span>{m.coveragePct}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${m.coveragePct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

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
                      <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="coverageRate" name="Coverage Rate %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="supporterRate" name="Supporter Rate %" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">PostgreSQL Live Booth Telemetry Comparison</span>
          <button
            type="button"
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
