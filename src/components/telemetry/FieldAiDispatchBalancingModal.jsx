// src/components/telemetry/FieldAiDispatchBalancingModal.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  Zap,
  CheckCircle2,
  RefreshCw,
  X,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

export const FieldAiDispatchBalancingModal = ({
  isOpen,
  onClose,
  wards = [],
  tacticalRecommendations = [],
  eligibleVolunteers = [],
  onApplyRebalance
}) => {
  const { showSuccess, showError } = useToast();
  const [selectedRecommendations, setSelectedRecommendations] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Build evidence-backed rebalancing recommendations strictly from real database metrics
  const aiRecommendations = useMemo(() => {
    if (Array.isArray(tacticalRecommendations) && tacticalRecommendations.length > 0) {
      return tacticalRecommendations.map((rec, idx) => ({
        id: rec.id || `rec-${idx}`,
        title: rec.title || 'Coldspot Volunteer Rebalancing',
        urgency: rec.urgency || 'HIGH',
        donorWard: rec.donorWard || 'Available Roster',
        donorCode: rec.donorCode || 'TEAM',
        recipientWardId: rec.recipientWardId || null,
        recipientWard: rec.recipientWard,
        recipientCode: rec.recipientCode,
        volunteersToMove: rec.volunteersToMove || 1,
        rationale: rec.rationale
      }));
    }

    const overSaturated = [...wards]
      .filter(w => w.coverageRate >= 60 && w.activeVolunteers >= 2)
      .sort((a, b) => b.activeVolunteers - a.activeVolunteers);

    const coldspots = [...wards]
      .filter(w => w.tier === 'coldspot')
      .sort((a, b) => a.coverageRate - b.coverageRate);

    const recs = [];
    const pairs = Math.min(3, coldspots.length);
    for (let i = 0; i < pairs; i++) {
      const target = coldspots[i];
      const donor = overSaturated[i] || overSaturated[0] || null;
      const moveCount = donor ? Math.max(1, Math.min(3, Math.floor(donor.activeVolunteers / 2))) : 1;
      recs.push({
        id: `rec-${target.id}`,
        title: donor ? 'Coldspot Volunteer Rebalancing' : 'Coldspot Reinforcement Required',
        urgency: target.coverageRate < 15 ? 'HIGH' : 'MEDIUM',
        donorWard: donor ? donor.name : 'Campaign Volunteer Pool',
        donorCode: donor ? donor.code : 'POOL',
        recipientWardId: target.id,
        recipientWard: target.name,
        recipientCode: target.code,
        volunteersToMove: moveCount,
        rationale: `${target.name} (${target.code}) is at ${target.coverageRate}% voter coverage with ${target.activeVolunteers} active volunteers across ${target.totalVoters.toLocaleString()} registered electors.`
      });
    }
    return recs;
  }, [wards, tacticalRecommendations]);

  useEffect(() => {
    if (isOpen && aiRecommendations.length > 0) {
      setSelectedRecommendations([aiRecommendations[0].id]);
    } else if (!isOpen) {
      setSelectedRecommendations([]);
    }
  }, [isOpen, aiRecommendations]);

  if (!isOpen) return null;

  const toggleSelectRec = (id) => {
    setSelectedRecommendations(prev =>
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    );
  };

  const handleExecuteDispatch = async () => {
    if (selectedRecommendations.length === 0) {
      showError('Please select at least one recommendation to dispatch.');
      return;
    }
    if (eligibleVolunteers.length === 0) {
      showError('No active volunteers available in this authorized scope to dispatch.');
      return;
    }

    setIsProcessing(true);
    try {
      const chosen = aiRecommendations.filter(r => selectedRecommendations.includes(r.id));
      let cursor = 0;
      for (const rec of chosen) {
        const batch = [];
        for (let i = 0; i < rec.volunteersToMove && cursor < eligibleVolunteers.length; i++, cursor++) {
          batch.push(eligibleVolunteers[cursor].id);
        }
        if (batch.length === 0 && eligibleVolunteers[0]) {
          batch.push(eligibleVolunteers[0].id);
        }
        if (onApplyRebalance) {
          await onApplyRebalance({
            targetWardId: rec.recipientWardId,
            targetWardName: rec.recipientWard,
            volunteerIds: batch,
            priority: rec.urgency,
            instructions: rec.title
          });
        }
      }
      showSuccess(`Dispatched reinforcement assignments across ${chosen.length} target ward(s).`);
      onClose();
    } catch (err) {
      showError(err.message || 'Failed to apply volunteer dispatch.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-xl text-indigo-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Tactical Ground Dispatch & Rebalancing
              </h2>
              <p className="text-xs text-slate-300">
                Evidence-backed volunteer reallocation derived from live PostgreSQL coverage and roster data.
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

        <div className="bg-slate-100/80 px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-600">
            Authorized Volunteer Pool: <strong className="text-indigo-700">{eligibleVolunteers.length}</strong> available
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            {selectedRecommendations.length} of {aiRecommendations.length} actions selected
          </span>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 space-y-4">
          {aiRecommendations.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
              <AlertCircle className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">No Immediate Coldspot Rebalancing Required</h3>
              <p className="text-xs text-slate-500">
                Current sectors within this scope do not have critical imbalances requiring automatic volunteer shifts.
              </p>
            </div>
          ) : (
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-black text-slate-900">{rec.title}</h3>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              rec.urgency === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rec.urgency} PRIORITY
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-xs font-bold">
                        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" />
                          Shift {rec.volunteersToMove} Volunteer(s)
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="font-medium text-slate-500">From:</span>
                        <strong className="text-slate-900">{rec.donorWard} ({rec.donorCode})</strong>
                      </div>

                      <div className="flex items-center gap-1 text-indigo-600 font-bold">
                        <ArrowRight className="w-4 h-4" />
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="font-medium text-slate-500">To Coldspot:</span>
                        <strong className="text-rose-700">{rec.recipientWard} ({rec.recipientCode})</strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{rec.rationale}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleExecuteDispatch}
            disabled={isProcessing || selectedRecommendations.length === 0 || eligibleVolunteers.length === 0}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>Deploy Selected Directives</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FieldAiDispatchBalancingModal;
