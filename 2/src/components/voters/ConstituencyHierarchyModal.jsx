import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Vote,
  Layers,
  ChevronRight,
  BarChart3,
  Users,
  CheckCircle2,
  AlertCircle,
  X,
  Compass,
  Filter,
  ShieldCheck,
  Building,
  RefreshCw
} from 'lucide-react';
import { fetchVoterHierarchySummary } from '../../services/voterService';

export default function ConstituencyHierarchyModal({
  isOpen,
  onClose,
  selectedConstituency = 'Varanasi',
  onApplyFilter
}) {
  const [hierarchyData, setHierarchyData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedAc, setSelectedAc] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadHierarchy();
    }
  }, [isOpen, selectedConstituency]);

  const loadHierarchy = async () => {
    setLoading(true);
    try {
      const data = await fetchVoterHierarchySummary(selectedConstituency === 'All' ? '' : selectedConstituency);
      setHierarchyData(data);
      if (data && data.assemblies && data.assemblies.length > 0) {
        setSelectedAc(data.assemblies[0]);
      }
    } catch (e) {
      console.warn('Failed to load hierarchy data:', e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Constituency & Electorate Mapping Intelligence
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                  PC • AC • Ward • Booth
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Mapped structure between database voter records and parliamentary/assembly boundaries.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={loadHierarchy}
              disabled={loading}
              title="Refresh Hierarchy Aggregation"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-5">
          {loading ? (
            <div className="py-20 text-center text-slate-400">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-indigo-500" />
              <p className="text-xs font-semibold">Aggregating hierarchy statistics...</p>
            </div>
          ) : !hierarchyData ? (
            <div className="py-12 text-center text-slate-400 space-y-3">
              <AlertCircle className="w-8 h-8 mx-auto text-amber-500 mb-2" />
              <p className="text-xs font-bold text-slate-700">Unable to load hierarchy data</p>
              <button
                onClick={loadHierarchy}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Aggregation
              </button>
            </div>
          ) : (
            <>
              {/* Constituency Overview Metrics Banner */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-200">
                        Parliamentary Constituency (PC)
                      </span>
                      <span className="text-xs text-slate-500">State: {hierarchyData.state || 'Uttar Pradesh'}</span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 mt-1">
                      {hierarchyData.constituencyName || selectedConstituency}
                      <span className="text-sm font-normal text-slate-500 ml-2">
                        ({hierarchyData.parliamentaryConstituency || 'Lok Sabha'})
                      </span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (onApplyFilter) {
                          onApplyFilter({
                            constituency: hierarchyData.constituencyName || selectedConstituency,
                            ac: 'All',
                            ward: 'All',
                            booth: 'All'
                          });
                          onClose();
                        }
                      }}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Filter className="w-3.5 h-3.5" />
                      Filter Table to This PC
                    </button>
                  </div>
                </div>

                {/* Stat Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Voters</span>
                    <p className="text-lg font-black text-slate-900 mt-0.5">
                      {Number(hierarchyData.totalVoters || 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-500">Registered in Database</span>
                  </div>

                  <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/60">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Supporters</span>
                    <p className="text-lg font-black text-emerald-700 mt-0.5">
                      {Number(hierarchyData.supporters || 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-emerald-600">
                      {hierarchyData.totalVoters ? Math.round((hierarchyData.supporters / hierarchyData.totalVoters) * 100) : 0}% of Electorate
                    </span>
                  </div>

                  <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60">
                    <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Undecided</span>
                    <p className="text-lg font-black text-amber-700 mt-0.5">
                      {Number(hierarchyData.undecided || 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-amber-600">
                      {hierarchyData.totalVoters ? Math.round((hierarchyData.undecided / hierarchyData.totalVoters) * 100) : 0}% Swing Target
                    </span>
                  </div>

                  <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200/60">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Opposition</span>
                    <p className="text-lg font-black text-rose-700 mt-0.5">
                      {Number(hierarchyData.opposition || 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-rose-600">
                      {hierarchyData.totalVoters ? Math.round((hierarchyData.opposition / hierarchyData.totalVoters) * 100) : 0}% Lean Rival
                    </span>
                  </div>

                  <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-200/60">
                    <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Key Influencers</span>
                    <p className="text-lg font-black text-indigo-700 mt-0.5">
                      {Number(hierarchyData.influencers || 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-indigo-600">Community Leads</span>
                  </div>
                </div>
              </div>

              {/* Two-Column Explorer: Assemblies (AC) and Wards / Booths Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Left: Assemblies (AC) */}
                <div className="md:col-span-5 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                    <span>Assembly Constituencies (AC)</span>
                    <span className="text-[11px] font-normal text-slate-500">
                      {hierarchyData.assemblies ? hierarchyData.assemblies.length : 0} Assemblies Mapped
                    </span>
                  </h4>

                  <div className="space-y-2">
                    {(hierarchyData.assemblies || []).map(ac => {
                      const isSelected = selectedAc && selectedAc.name === ac.name;
                      return (
                        <div
                          key={ac.name}
                          onClick={() => setSelectedAc(ac)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50/70 border-indigo-300 ring-1 ring-indigo-400/40'
                              : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-slate-900">{ac.name}</h5>
                            <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                              {ac.voterCount} Voters
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                            <span>{ac.wards ? ac.wards.length : 0} Wards</span>
                            <span>{ac.booths ? ac.booths.length : 0} Polling Booths</span>
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                if (onApplyFilter) {
                                  onApplyFilter({
                                    constituency: hierarchyData.constituencyName || selectedConstituency,
                                    ac: ac.name,
                                    ward: 'All',
                                    booth: 'All'
                                  });
                                  onClose();
                                }
                              }}
                              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                            >
                              Filter to AC →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right: Wards & Polling Booths for Selected AC */}
                <div className="md:col-span-7 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Wards & Booths in {selectedAc ? selectedAc.name : 'Selected Assembly'}
                    </h4>
                    {selectedAc && (
                      <span className="text-[11px] font-semibold text-slate-500">
                        {selectedAc.voterCount} Mapped Voters
                      </span>
                    )}
                  </div>

                  {selectedAc && (
                    <div className="space-y-4">
                      {/* Wards List */}
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-indigo-600" />
                          Municipal Wards
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(selectedAc.wards || []).map(w => (
                            <div
                              key={w.name}
                              className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between hover:bg-slate-100/70 transition-colors"
                            >
                              <div>
                                <span className="text-xs font-bold text-slate-800 block">{w.name}</span>
                                <span className="text-[10px] text-slate-500">{w.voterCount} Registered Voters</span>
                              </div>
                              <button
                                onClick={() => {
                                  if (onApplyFilter) {
                                    onApplyFilter({
                                      constituency: hierarchyData.constituencyName || selectedConstituency,
                                      ac: selectedAc.name,
                                      ward: w.name,
                                      booth: 'All'
                                    });
                                    onClose();
                                  }
                                }}
                                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                              >
                                Filter Ward
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Polling Booths List */}
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                          <Vote className="w-3.5 h-3.5 text-emerald-600" />
                          Polling Booths & Locations
                        </h5>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                          {(selectedAc.booths || []).map(b => (
                            <div
                              key={b.id || b.name}
                              className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between hover:bg-slate-100/70 transition-colors text-xs"
                            >
                              <div>
                                <span className="font-bold text-slate-900">{b.name}</span>
                                <span className="text-[10px] text-slate-500 block">
                                  Booth #{b.number || 'N/A'} • {b.voterCount} Voters
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  if (onApplyFilter) {
                                    onApplyFilter({
                                      constituency: hierarchyData.constituencyName || selectedConstituency,
                                      ac: selectedAc.name,
                                      ward: 'All',
                                      booth: b.name
                                    });
                                    onClose();
                                  }
                                }}
                                className="px-2 py-1 bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50 font-bold rounded-md text-[10px] transition-colors cursor-pointer"
                              >
                                View Booth
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Real-time aggregation from PostgreSQL voters and constituencies tables</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
