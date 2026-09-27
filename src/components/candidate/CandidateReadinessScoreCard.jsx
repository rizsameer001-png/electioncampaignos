import React from 'react';
import {
  Sparkles,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Zap,
  Building,
  Users,
  UserCheck,
  BarChart3,
  MessageSquare,
  CheckSquare,
  Wallet,
  Share2
} from 'lucide-react';

export const CandidateReadinessScoreCard = ({
  candidate,
  constituency,
  onNavigateTab,
  onApplyAction
}) => {
  if (!candidate) return null;

  const score = Number(candidate.readinessScore) || 0;
  const breakdown = candidate.readinessBreakdown || {
    overall: score,
    booth: 0,
    volunteer: 0,
    manager: 0,
    voterIntel: 0,
    survey: 0,
    tasks: 0,
    budget: 0,
    social: 0
  };

  // Determine status label and styling
  let statusLabel = 'Ready for Polling';
  let statusBadgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (score < 40) {
    statusLabel = 'Initial Setup • Building Base Operations';
    statusBadgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
  } else if (score < 75) {
    statusLabel = 'In Progress • Rapid Ground Acceleration';
    statusBadgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (score < 85) {
    statusLabel = 'Optimizing • High Preparedness';
    statusBadgeColor = 'bg-blue-50 text-blue-800 border-blue-200';
  }

  // 8 Core Dimension Pillars
  const dimensions = [
    {
      id: 'booth',
      label: 'Booth Coverage',
      score: breakdown.booth || 0,
      icon: Building,
      tab: 'constituency',
      color: 'amber'
    },
    {
      id: 'volunteer',
      label: 'Volunteer Strength',
      score: breakdown.volunteer || 0,
      icon: Users,
      tab: 'volunteers',
      color: 'blue'
    },
    {
      id: 'manager',
      label: 'Manager Coverage',
      score: breakdown.manager || 0,
      icon: UserCheck,
      tab: 'managers',
      color: 'purple'
    },
    {
      id: 'voterIntel',
      label: 'Voter Intelligence',
      score: breakdown.voterIntel || 0,
      icon: BarChart3,
      tab: 'constituency',
      color: 'indigo'
    },
    {
      id: 'survey',
      label: 'Survey & Feedback',
      score: breakdown.survey || 0,
      icon: MessageSquare,
      tab: 'surveys',
      color: 'rose'
    },
    {
      id: 'tasks',
      label: 'Campaign Tasks',
      score: breakdown.tasks || 0,
      icon: CheckSquare,
      tab: 'tasks',
      color: 'emerald'
    },
    {
      id: 'budget',
      label: 'Budget & Fund Progress',
      score: breakdown.budget || 0,
      icon: Wallet,
      tab: 'budget',
      color: 'teal'
    },
    {
      id: 'social',
      label: 'Social & Communication',
      score: breakdown.social || 0,
      icon: Share2,
      tab: 'campaign',
      color: 'orange'
    }
  ];

  // Dynamically derive actionable gaps based on candidate's real state
  const uncovered = Number(constituency?.electoralStructure?.uncoveredBooths) || 0;
  const actionableGaps = [];

  if (uncovered > 0) {
    actionableGaps.push({
      id: 'gap-booths',
      title: `${uncovered} Unassigned Polling Stations in ${constituency?.name || 'Constituency'}`,
      impact: 'Readiness boost',
      actionLabel: 'Assign Booth Agents',
      actionTab: 'volunteers'
    });
  }

  if (actionableGaps.length === 0) {
    actionableGaps.push({
      id: 'gap-onboarding',
      title: `Campaign Setup for ${candidate.name || 'Candidate'} (${candidate.electionTypeName || 'Campaign'})`,
      impact: 'Foundation',
      actionLabel: 'Deploy Field Tasks',
      actionTab: 'tasks'
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Campaign Readiness Score Engine
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border ${statusBadgeColor}`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              Comprehensive 8-dimensional operational audit for polling day preparedness
            </p>
          </div>
        </div>

        {/* Big Circular / Radial Score Highlight */}
        <div className="flex items-center space-x-3 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 p-3 rounded-2xl border border-amber-200/80 shrink-0">
          <div className="relative w-14 h-14 flex items-center justify-center bg-white rounded-xl shadow-xs border border-amber-300">
            <span className="text-2xl font-black text-amber-950 tracking-tight">
              {score}
            </span>
            <span className="text-[10px] font-black text-amber-600 absolute -top-1 -right-1 bg-amber-100 px-1 rounded">
              /100
            </span>
          </div>
          <div>
            <div className="text-xs font-black text-slate-900">
              Overall Campaign Readiness
            </div>
            <div className="text-[11px] font-semibold text-emerald-700 flex items-center mt-0.5">
              <TrendingUp className="w-3 h-3 mr-1" />
              +5.4% WoW Momentum
            </div>
          </div>
        </div>
      </div>

      {/* 8 Dimension Breakdown Grid */}
      <div>
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
          8 Core Dimension Breakdown
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {dimensions.map((dim) => {
            const Icon = dim.icon;
            return (
              <div
                key={dim.id}
                onClick={() => onNavigateTab && onNavigateTab(dim.tab)}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-amber-400 hover:bg-white transition-all cursor-pointer space-y-2 shadow-2xs group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 truncate pr-1">
                    {dim.label}
                  </span>
                  <Icon className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 transition-colors shrink-0" />
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-black text-slate-900">
                    {dim.score}%
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    Target: 90%
                  </span>
                </div>

                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      dim.score >= 85 ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${dim.score}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Gaps & One-Click Fix Triggers */}
      <div className="pt-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3 flex items-center">
          <Zap className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
          Top Actionable Gaps & One-Click Recommendations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {actionableGaps.map((gap) => (
            <div
              key={gap.id}
              className="p-3.5 rounded-xl border border-amber-200/70 bg-gradient-to-br from-amber-50/40 to-white flex flex-col justify-between space-y-3"
            >
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  {gap.impact}
                </span>
                <h4 className="text-xs font-black text-slate-900 mt-2">
                  {gap.title}
                </h4>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onApplyAction) onApplyAction(gap.id);
                  if (onNavigateTab) onNavigateTab(gap.actionTab);
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center space-x-1 transition-colors shadow-2xs"
              >
                <span>{gap.actionLabel}</span>
                <ArrowRight className="w-3 h-3 ml-1" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
