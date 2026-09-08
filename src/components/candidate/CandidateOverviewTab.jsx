import React, { useState } from 'react';
import {
  Map,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Sparkles,
  BarChart3,
  Users,
  Footprints,
  Calendar,
  ArrowUpRight
} from 'lucide-react';
import { INITIAL_KPI_SUMMARY } from '../../data/campaignKpiData.js';

import { CandidateIdentityHeader } from './CandidateIdentityHeader.jsx';
import { CandidateConstituencyOverview } from './CandidateConstituencyOverview.jsx';
import { CandidateManagerPerformance } from './CandidateManagerPerformance.jsx';
import { CandidateVolunteerForce } from './CandidateVolunteerForce.jsx';
import { CandidateReadinessScoreCard } from './CandidateReadinessScoreCard.jsx';
import { CandidatePriorityActions } from './CandidatePriorityActions.jsx';
import { CandidateCampaignProgress } from './CandidateCampaignProgress.jsx';
import { CandidateRecentActivityFeed } from './CandidateRecentActivityFeed.jsx';
import { CandidateCommandCenterMap } from './CandidateCommandCenterMap.jsx';
import { LiveFieldActivityPanel } from './LiveFieldActivityPanel.jsx';
import { TeamRoleDistributionWidget } from '../dashboard/widgets/TeamRoleDistributionWidget.jsx';

export const CandidateOverviewTab = ({
  candidate,
  constituency,
  managers = [],
  personalTasks = [],
  cmTasks = [],
  todayActivities = [],
  upcomingPrograms = [],
  surveyData,
  publicIssues = [],
  budgetData,
  alerts = [],
  strategyData,
  onNavigateTab,
  onOpenCreateTask,
  onOpenNotifications,
  onApplyRecommendation,
  onOpenProfileModal
}) => {
  const [showLiveMap, setShowLiveMap] = useState(false);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);

  return (
    <div className="space-y-6" id="candidate-personalized-dashboard-root">
      {/* 1. Candidate Identity Header */}
      <div className="animate-card-entrance">
        <CandidateIdentityHeader
          candidate={candidate}
          constituency={constituency}
          onNavigateTab={onNavigateTab}
          onOpenProfileModal={onOpenProfileModal}
        />
      </div>

      {/* Central Campaign KPI Quick Glance Widget */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-5 sm:p-6 text-white shadow-md border border-slate-700/60 animate-card-entrance animation-delay-75" id="campaign-kpi-glance-widget">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-700/70 pb-4 mb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400">Live Campaign Telemetry</span>
              <span className="text-slate-500">•</span>
              <span className="text-xs text-slate-300 font-medium">T-18 Days to Polling</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              High-Level Campaign Performance KPIs
            </h2>
          </div>

          <button
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer self-start sm:self-auto"
            id="btn-goto-full-kpi-dashboard"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Open Central KPI Dashboard</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* KPI 1: Volunteer Sign-Ups */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-blue-400">
                <Users className="w-4 h-4" />
                <span>Volunteer Sign-Ups</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                +{INITIAL_KPI_SUMMARY.volunteers.newThisWeek} this week
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {INITIAL_KPI_SUMMARY.volunteers.totalRegistered.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">
                / {INITIAL_KPI_SUMMARY.volunteers.targetSignups.toLocaleString()} Target
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${Math.round((INITIAL_KPI_SUMMARY.volunteers.totalRegistered / INITIAL_KPI_SUMMARY.volunteers.targetSignups) * 100)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>Booth Assigned: {INITIAL_KPI_SUMMARY.volunteers.boothAssignedPercent}%</span>
              <span className="text-blue-300 font-semibold">Explore Force →</span>
            </div>
          </div>

          {/* KPI 2: Voter Outreach Progress */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-emerald-400">
                <Footprints className="w-4 h-4" />
                <span>Voter Outreach</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                {INITIAL_KPI_SUMMARY.voterOutreach.percentCompleted}% of goal
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {INITIAL_KPI_SUMMARY.voterOutreach.totalContacted.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">
                / {INITIAL_KPI_SUMMARY.voterOutreach.targetGoal.toLocaleString()} Target
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${INITIAL_KPI_SUMMARY.voterOutreach.percentCompleted}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>{INITIAL_KPI_SUMMARY.voterOutreach.favorableSentimentPercent}% Favorable Sentiment</span>
              <span className="text-emerald-300 font-semibold">View Wards →</span>
            </div>
          </div>

          {/* KPI 3: Event Counts */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-purple-400">
                <Calendar className="w-4 h-4" />
                <span>Event Counts & Turnout</span>
              </span>
              <span className="text-[11px] font-bold text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-800/40">
                {INITIAL_KPI_SUMMARY.events.completedCount} Completed
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {INITIAL_KPI_SUMMARY.events.completedCount} / {INITIAL_KPI_SUMMARY.events.totalScheduled}
              </span>
              <span className="text-xs text-slate-400">
                ({INITIAL_KPI_SUMMARY.events.upcomingCount} Upcoming)
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full"
                style={{ width: `${Math.round(INITIAL_KPI_SUMMARY.events.completionRatePercent)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>{(INITIAL_KPI_SUMMARY.events.totalAttendance / 1000).toFixed(1)}k Total Citizens</span>
              <span className="text-purple-300 font-semibold">Event Schedule →</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Priority Action Center */}
      <div className="animate-card-entrance animation-delay-75">
        <CandidatePriorityActions
          candidate={candidate}
          constituency={constituency}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          alerts={alerts}
          onNavigateTab={onNavigateTab}
          onResolveAction={onApplyRecommendation}
        />
      </div>

      {/* 3. Campaign Readiness Score Engine (8 Dimensions + Top Actionable Gaps) */}
      <div className="animate-card-entrance animation-delay-150">
        <CandidateReadinessScoreCard
          candidate={candidate}
          constituency={constituency}
          onNavigateTab={onNavigateTab}
          onApplyAction={onApplyRecommendation}
        />
      </div>

      {/* 4. Personalized Constituency Overview ("My Constituency") */}
      <div className="animate-card-entrance animation-delay-225">
        <CandidateConstituencyOverview
          candidate={candidate}
          constituency={constituency}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* 5. Campaign Progress & Milestone Targets */}
      <div className="animate-card-entrance animation-delay-300">
        <CandidateCampaignProgress
          candidate={candidate}
          constituency={constituency}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          surveyData={surveyData}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* 6. Campaign Manager Performance */}
      <div className="animate-card-entrance animation-delay-375">
        <CandidateManagerPerformance
          candidate={candidate}
          managers={managers}
          cmTasks={cmTasks}
          onNavigateTab={onNavigateTab}
          onOpenAssignModal={onOpenCreateTask}
        />
      </div>

      {/* 6.5. Team Role Distribution & Cadre Telemetry Widget */}
      <div className="animate-card-entrance animation-delay-400">
        <TeamRoleDistributionWidget
          candidateId={candidate?.id || 'cand_varanasi_001'}
          onNavigate={(target) => onNavigateTab && onNavigateTab('team')}
        />
      </div>

      {/* 7. Volunteer Force & Field Deployment */}
      <div className="animate-card-entrance animation-delay-450">
        <CandidateVolunteerForce
          candidate={candidate}
          constituency={constituency}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* Interactive Map Drilldown Collapsible Toggle */}
      <div className="animate-card-entrance animation-delay-525 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60">
              <Map className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Interactive Ground Intelligence & GPS Heatmap
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Explore real-time spatial booth clustering, volunteer vectors & ward boundaries
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowLiveMap(!showLiveMap)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center space-x-1 transition-colors"
          >
            <span>{showLiveMap ? 'Hide Map' : 'Explore Map'}</span>
            {showLiveMap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showLiveMap && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <CandidateCommandCenterMap
                candidate={candidate}
                constituency={constituency}
                volunteers={[]}
                selectedVolunteer={selectedVolunteer}
                onSelectVolunteer={(vol) => setSelectedVolunteer(vol)}
                onSelectWard={() => onNavigateTab && onNavigateTab('constituency')}
                onSelectBooth={() => onNavigateTab && onNavigateTab('constituency')}
              />
            </div>
            <div className="lg:col-span-4">
              <LiveFieldActivityPanel
                candidate={candidate}
                volunteers={[]}
                selectedVolunteer={selectedVolunteer}
                onSelectVolunteer={(vol) => setSelectedVolunteer(vol)}
              />
            </div>
          </div>
        )}
      </div>

      {/* 8. Recent Activity Feed */}
      <div className="animate-card-entrance animation-delay-600">
        <CandidateRecentActivityFeed
          candidate={candidate}
          onNavigateTab={onNavigateTab}
        />
      </div>
    </div>
  );
};

