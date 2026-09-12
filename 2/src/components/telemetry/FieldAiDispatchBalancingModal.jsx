// src/components/telemetry/FieldAiDispatchBalancingModal.jsx
import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Users,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  RefreshCw,
  X,
  TrendingUp,
  MapPin,
  Flame,
  Clock,
  Layers,
  ChevronRight
} from 'lucide-react';
import { VARANASI_WARDS_TELEMETRY } from '../../services/telemetryService';
import { useToast } from '../../context/ToastContext.jsx';

export const FieldAiDispatchBalancingModal = ({
  isOpen,
  onClose,
  wards = VARANASI_WARDS_TELEMETRY,
  onApplyRebalance
}) => {
  const { showSuccess, showError } = useToast();
  const [selectedRecommendations, setSelectedRecommendations] = useState(['rec-1', 'rec-2']);
  const [isProcessing, setIsProcessing] = useState(false);
  const [intensityMode, setIntensityMode] = useState('BALANCED'); // 'AGGRESSIVE_COLDSPOT' | 'BALANCED' | 'PERSUASION_SURGE'

  // AI-Generated Ground Rebalancing Actions
  const aiRecommendations = useMemo(() => {
    // Identify highest saturated wards
    const overSaturated = [...wards]
      .filter(w => w.coverageRate >= 70 && w.activeVolunteers >= 15)
      .sort((a, b) => b.activeVolunteers - a.activeVolunteers);

    // Identify coldspots / lowest coverage
    const coldspots = [...wards]
      .filter(w => w.coverageRate < 45 || w.activeVolunteers < 8)
      .sort((a, b) => a.coverageRate - b.coverageRate);

    const recs = [];

    if (overSaturated[0] && coldspots[0]) {
      recs.push({
        id: 'rec-1',
        title: 'Emergency Coldspot Reinforcement',
        urgency: 'HIGH',
        donorWard: overSaturated[0].name,
        donorCode: overSaturated[0].code,
        recipientWard: coldspots[0].name,
        recipientCode: coldspots[0].code,
        volunteersToMove: 6,
        projectedCoverageLift: '+18.4% in 48h',
        rationale: `${coldspots[0].name} is under-indexed at ${coldspots[0].coverageRate}% voter contact with only ${coldspots[0].activeVolunteers} active volunteers. Reallocating 6 field workers from ${overSaturated[0].name} (${overSaturated[0].coverageRate}% covered) neutralizes critical ground blindspot.`
      });
    }

    if (overSaturated[1] && coldspots[1]) {
      recs.push({
        id: 'rec-2',
        title: 'Persuasion Cluster Surge',
        urgency: 'MEDIUM',
        donorWard: overSaturated[1].name,
        donorCode: overSaturated[1].code,
        recipientWard: coldspots[1].name,
        recipientCode: coldspots[1].code,
        volunteersToMove: 4,
        projectedCoverageLift: '+12.1% in 72h',
        rationale: `Deploying 4 senior canvassers to ${coldspots[1].name} targets high concentrations of undecided electors before weekend door-to-door cutoff.`
      });
    }

    // Third recommendation for youth / market blitz
    recs.push({
      id: 'rec-3',
      title: 'Merchant & Market Corridor Blitz',
      urgency: 'TACTICAL',
      donorWard: 'Assi Ghat & BHU North',
      donorCode: 'W-05',
      recipientWard: 'Cantt Station & Nadesar',
      recipientCode: 'W-10',
      volunteersToMove: 3,
      projectedCoverageLift: '+9.5% in 24h',
      rationale: `Rapid deployment to handle transport vendor licensing queries and counter rival doorstep disinformation.`
    });

    return recs;
  }, [wards]);

  if (!isOpen) return null;

  const toggleSelectRec = (id) => {
    if (selectedRecommendations.includes(id)) {
      setSelectedRecommendations(selectedRecommendations.filter(r => r !== id));
    } else {
      setSelectedRecommendations([...selectedRecommendations, id]);
    }
  };

  const handleExecuteDispatch = () => {
    if (selectedRecommendations.length === 0) {
      showError('Please select at least one dispatch recommendation to execute.');
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const totalMoved = selectedRecommendations.reduce((acc, id) => {
        const item = aiRecommendations.find(r => r.id === id);
        return acc + (item ? item.volunteersToMove : 0);
      }, 0);

      showSuccess(`AI Dispatch successfully reallocated ${totalMoved} field volunteers across target coldspots.`);
      if (onApplyRebalance) onApplyRebalance(selectedRecommendations);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                AI Field Telemetry Dispatch & Rebalancing Engine
                <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
                  Real-time Ground Optimization
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Automated workload balancing, coldspot mitigation, and volunteer redeployment algorithm based on live telemetry feeds.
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

        {/* Strategy Mode Switcher */}
        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 font-bold">
            <span className="text-slate-500">Dispatch Profile:</span>
            <button
              onClick={() => setIntensityMode('BALANCED')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                intensityMode === 'BALANCED'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              ⚖️ Standard Balanced
            </button>
            <button
              onClick={() => setIntensityMode('AGGRESSIVE_COLDSPOT')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                intensityMode === 'AGGRESSIVE_COLDSPOT'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              🚨 Aggressive Coldspot Eradication
            </button>
            <button
              onClick={() => setIntensityMode('PERSUASION_SURGE')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                intensityMode === 'PERSUASION_SURGE'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              🎯 Persuasion Voter Surge
            </button>
          </div>

          <span className="text-[11px] font-semibold text-slate-500">
            {selectedRecommendations.length} of {aiRecommendations.length} actions selected
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {aiRecommendations.map((rec) => {
              const isSelected = selectedRecommendations.includes(rec.id);
              return (
                <div
                  key={rec.id}
                  onClick={() => toggleSelectRec(rec.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-indigo-400 ring-2 ring-indigo-500/20 shadow-md'
                      : 'bg-white/80 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black text-slate-900">{rec.title}</h3>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              rec.urgency === 'HIGH'
                                ? 'bg-rose-100 text-rose-800'
                                : rec.urgency === 'MEDIUM'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {rec.urgency} PRIORITY
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 text-xs font-bold">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100 flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {rec.projectedCoverageLift}
                      </span>
                      <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
                        {rec.volunteersToMove} Volunteers
                      </span>
                    </div>
                  </div>

                  {/* Transfer Vector Visual */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="font-medium text-slate-500">From Saturated Ward:</span>
                      <strong className="text-slate-900">{rec.donorWard} ({rec.donorCode})</strong>
                    </div>

                    <div className="flex items-center gap-1 text-indigo-600 font-bold">
                      <span>Shift {rec.volunteersToMove}</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span className="font-medium text-slate-500">To Under-Covered:</span>
                      <strong className="text-rose-700">{rec.recipientWard} ({rec.recipientCode})</strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {rec.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center text-xs">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleExecuteDispatch}
            disabled={isProcessing || selectedRecommendations.length === 0}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>Deploy Selected Rebalancing Directives</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FieldAiDispatchBalancingModal;
