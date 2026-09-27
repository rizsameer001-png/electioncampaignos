import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  MapPin,
  Users,
  ShieldCheck,
  Zap,
  Radio,
  FileText
} from 'lucide-react';

export const CandidateCampaignReviewTab = ({
  candidate,
  strategyData,
  onApplyRecommendation,
  onNavigateTab
}) => {
  const [activeSubTab, setActiveSubTab] = useState('all'); // 'all', 'strong', 'weak'
  const [appliedActions, setAppliedActions] = useState({});

  const handleApply = (weakAreaId) => {
    onApplyRecommendation(weakAreaId);
    setAppliedActions({ ...appliedActions, [weakAreaId]: true });
  };

  const strong = strategyData?.strongAreas || [];
  const weak = strategyData?.weakAreas || [];

  if (strong.length === 0 && weak.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200" id="candidate-review-root">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Campaign Strategic Review & AI Gap Analysis</span>
            </h2>
            <p className="text-xs text-slate-500">
              Data-verified constituency strengths, critical vulnerabilities, and 1-click strategic remedial actions
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3 shadow-2xs">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No performance data available for your current constituency scope.</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Strategic review and gap analytics will populate automatically once PostgreSQL campaign actions and task progress are recorded.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-review-root">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Campaign Strategic Review & AI Gap Analysis</span>
            </h2>
            <p className="text-xs text-slate-500">
              Data-verified constituency strengths, critical vulnerabilities, and 1-click strategic remedial actions
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveSubTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Insights ({strong.length + weak.length})
            </button>
            <button
              onClick={() => setActiveSubTab('strong')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-emerald-700 ${
                activeSubTab === 'strong' ? 'bg-white shadow-xs' : 'hover:text-emerald-900'
              }`}
            >
              Strong Areas ({strong.length})
            </button>
            <button
              onClick={() => setActiveSubTab('weak')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-rose-700 ${
                activeSubTab === 'weak' ? 'bg-white shadow-xs' : 'hover:text-rose-900'
              }`}
            >
              Weak Areas & Gaps ({weak.length})
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Strong Areas & Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Strong Areas Section */}
        {(activeSubTab === 'all' || activeSubTab === 'strong') && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-emerald-800 font-black text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Campaign Strengths (Dominance Areas)</span>
            </div>

            <div className="space-y-3">
              {strong.map((item) => (
                <div
                  key={item.id}
                  className="p-5 bg-white rounded-2xl border border-emerald-200/80 shadow-2xs space-y-2 text-xs hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {item.badge}
                      </span>
                      <h4 className="font-black text-sm text-slate-900">{item.title}</h4>
                    </div>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-xl shrink-0">
                      {item.metric}
                    </span>
                  </div>

                  <p className="text-slate-600 leading-relaxed text-xs">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weak Areas & Action Triggers Section */}
        {(activeSubTab === 'all' || activeSubTab === 'weak') && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-rose-800 font-black text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Critical Gaps & Recommended Actions</span>
            </div>

            <div className="space-y-3">
              {weak.map((item) => (
                <div
                  key={item.id}
                  className="p-5 bg-white rounded-2xl border border-rose-200/80 shadow-2xs space-y-3 text-xs hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-[10px] font-black uppercase text-rose-700">
                          {item.severity} severity gap
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-[11px] font-bold text-slate-600">{item.location}</span>
                      </div>
                      <h4 className="font-black text-sm text-slate-900">{item.title}</h4>
                    </div>
                  </div>

                  <p className="text-slate-600 leading-relaxed text-xs">{item.description}</p>

                  <div className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-200 space-y-2">
                    <div className="text-[11px] text-slate-800 leading-relaxed">
                      <strong>AI Recommended Action:</strong> {item.recommendedAction}
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      {appliedActions[item.id] ? (
                        <span className="text-emerald-700 font-bold text-xs flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Action Dispatched to Manager</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApply(item.id)}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer active:scale-95"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Apply Recommended Action</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
