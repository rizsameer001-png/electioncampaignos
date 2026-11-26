import React, { useState, useEffect, useCallback } from 'react';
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
import { getCampaignPerformanceApi } from '../../services/candidateDashboardService.js';
import { fetchLiveGpsVolunteers } from '../../services/gpsTrackingService.js';
import { fetchCmHubActivityApi } from '../../services/campaignManagerService.js';
import { fetchRealtimeStreamUrl } from '../../services/campaignSurveysAlertsService.js';

import { CandidateIdentityHeader } from './CandidateIdentityHeader.jsx';
import { CommandCenterKpis } from './CommandCenterKpis.jsx';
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
  const [liveKpiData, setLiveKpiData] = useState(null);
  const [isLoadingKpis, setIsLoadingKpis] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('Not synced');
  const [gpsVolunteers, setGpsVolunteers] = useState([]);
  const [fieldActivities, setFieldActivities] = useState([]);

  const fetchLiveKpis = useCallback(async () => {
    const candidateId = candidate?.id || candidate?.candidateId;
    if (!candidateId) return;

    setIsLoadingKpis(true);
    try {
      const data = await getCampaignPerformanceApi(candidateId);
      if (data) {
        setLiveKpiData(data);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.warn('[CandidateOverview] Live KPI fetch warning:', err.message);
    } finally {
      setIsLoadingKpis(false);
    }
  }, [candidate?.id, candidate?.candidateId]);

  const loadGpsVolunteers = useCallback(async () => {
    try {
      const candId = candidate?.id || candidate?.candidateId;
      const [data, actData] = await Promise.all([
        fetchLiveGpsVolunteers({ candidateId: candId }),
        candId ? fetchCmHubActivityApi(candId).catch(() => null) : Promise.resolve(null)
      ]);
      if (Array.isArray(data)) {
        setGpsVolunteers(data);
        if (data.length > 0 && !selectedVolunteer) {
          setSelectedVolunteer(data[0]);
        }
      }
      if (actData && Array.isArray(actData.canvassLogs)) {
        setFieldActivities(actData.canvassLogs);
      }
    } catch (err) {
      console.warn('[CandidateOverview] GPS telemetry fetch note:', err.message);
    }
  }, [candidate?.id, candidate?.candidateId, selectedVolunteer]);

  useEffect(() => {
    fetchLiveKpis();
    loadGpsVolunteers();
    const interval = setInterval(loadGpsVolunteers, 10000);

    let eventSource = null;
    let isCancelled = false;
    (async () => {
      try {
        if (typeof EventSource === 'undefined') return;
        const streamUrl = await fetchRealtimeStreamUrl();
        if (isCancelled || !streamUrl) return;
        eventSource = new EventSource(streamUrl);
        eventSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (parsed?.event === 'FIELD_ACTIVITY_RECORDED' || parsed?.event === 'TELEMETRY_UPDATED' || parsed?.event === 'GPS_UPDATED') {
              loadGpsVolunteers();
            }
          } catch {}
        };
      } catch {}
    })();

    return () => {
      isCancelled = true;
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [fetchLiveKpis, loadGpsVolunteers]);

  // Derive metrics safely from live PostgreSQL data
  const volunteers = liveKpiData?.volunteers || {};
  const voterOutreach = liveKpiData?.voterOutreach || {};
  const events = liveKpiData?.events || {};
  const velocity = liveKpiData?.campaignVelocity || {};

  const totalRegisteredVolunteers = Number(volunteers.totalRegistered) || 0;
  const targetSignups = Number(volunteers.targetSignups) || 0;
  const newVolunteersThisWeek = Number(volunteers.newThisWeek) || 0;
  const volunteerProgress = targetSignups > 0 ? Math.min(100, Math.round((totalRegisteredVolunteers / targetSignups) * 100)) : 0;
  const boothAssignedPercent = Number(volunteers.boothAssignedPercent) || 0;

  const totalContactedVoters = Number(voterOutreach.totalContacted) || 0;
  const targetGoalVoters = Number(voterOutreach.targetGoal) || 0;
  const outreachCompletedPercent = Number(voterOutreach.percentCompleted) || (targetGoalVoters > 0 ? Math.min(100, Math.round((totalContactedVoters / targetGoalVoters) * 100)) : 0);
  const favorableSentiment = Number(voterOutreach.favorableSentimentPercent) || 0;

  const completedEventsCount = Number(events.completedCount) || 0;
  const totalScheduledEvents = Number(events.totalScheduled) || 0;
  const upcomingEventsCount = Number(events.upcomingCount) || 0;
  const eventCompletionRate = Number(events.completionRatePercent) || (totalScheduledEvents > 0 ? Math.min(100, Math.round((completedEventsCount / totalScheduledEvents) * 100)) : 0);
  const totalAttendance = Number(events.totalAttendance) || 0;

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

      {/* 2. Candidate Command Center Live 6-Pillar Telemetry Grid */}
      <div className="animate-card-entrance animation-delay-75" id="command-center-live-kpis-wrapper">
        <CommandCenterKpis
          candidate={candidate}
          constituency={constituency}
          managers={managers}
          personalTasks={personalTasks}
          cmTasks={cmTasks}
          surveyData={surveyData}
          liveMetrics={liveKpiData}
          onNavigateTab={onNavigateTab}
        />
      </div>

      {/* 3. Central Campaign KPI Quick Glance Widget */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-5 sm:p-6 text-white shadow-md border border-slate-700/60 animate-card-entrance animation-delay-75" id="campaign-kpi-glance-widget">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-700/70 pb-4 mb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className={`w-2 h-2 rounded-full ${isLoadingKpis ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'}`} />
              <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400">
                {liveKpiData ? 'PostgreSQL Live Telemetry Connected' : 'Connecting to Live Database...'}
              </span>
              <span className="text-slate-500">•</span>
              <span className="text-xs text-slate-300 font-medium">Synced: {lastSyncedAt}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Strategic Campaign Performance KPIs
            </h2>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            <button
              onClick={fetchLiveKpis}
              disabled={isLoadingKpis}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700/80 cursor-pointer"
              title="Refresh Live Telemetry"
              id="btn-refresh-live-kpis"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingKpis ? 'animate-spin text-blue-400' : ''}`} />
            </button>

            <button
              onClick={() => onNavigateTab && onNavigateTab('kpis')}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer"
              id="btn-goto-full-kpi-dashboard"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Open Central KPI Dashboard</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* KPI 1: Volunteer Sign-Ups */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2 text-left"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-blue-400">
                <Users className="w-4 h-4" />
                <span>Volunteer Force</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                {newVolunteersThisWeek > 0 ? `+${newVolunteersThisWeek} this week` : 'Live Count'}
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {totalRegisteredVolunteers.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">
                {targetSignups > 0 ? `/ ${targetSignups.toLocaleString()} Target` : 'Volunteers Registered'}
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${volunteerProgress}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>Booth Assigned: {boothAssignedPercent}%</span>
              <span className="text-blue-300 font-semibold">Explore Force →</span>
            </div>
          </div>

          {/* KPI 2: Voter Outreach Progress */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2 text-left"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-emerald-400">
                <Footprints className="w-4 h-4" />
                <span>Voter Outreach</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                {outreachCompletedPercent}% of goal
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {totalContactedVoters.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">
                {targetGoalVoters > 0 ? `/ ${targetGoalVoters.toLocaleString()} Target` : 'Voters Contacted'}
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${outreachCompletedPercent}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>{favorableSentiment > 0 ? `${favorableSentiment}% Favorable Sentiment` : 'Direct Canvassing'}</span>
              <span className="text-emerald-300 font-semibold">View Wards →</span>
            </div>
          </div>

          {/* KPI 3: Event Counts */}
          <div
            onClick={() => onNavigateTab && onNavigateTab('kpis')}
            className="bg-white/5 hover:bg-white/10 transition-all rounded-xl p-4 border border-white/10 cursor-pointer space-y-2 text-left"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center space-x-1.5 text-purple-400">
                <Calendar className="w-4 h-4" />
                <span>Campaign Events</span>
              </span>
              <span className="text-[11px] font-bold text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-800/40">
                {completedEventsCount} Completed
              </span>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-white tracking-tight">
                {completedEventsCount} / {totalScheduledEvents}
              </span>
              <span className="text-xs text-slate-400">
                ({upcomingEventsCount} Upcoming)
              </span>
            </div>
            <div className="w-full bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all"
                style={{ width: `${eventCompletionRate}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 flex justify-between pt-1">
              <span>
                {totalAttendance >= 1000 ? `${(totalAttendance / 1000).toFixed(1)}k Total Citizens` : `${totalAttendance} Citizens Reached`}
              </span>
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
          candidateId={candidate?.id || ''}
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
                volunteers={gpsVolunteers}
                selectedVolunteer={selectedVolunteer}
                onSelectVolunteer={(vol) => setSelectedVolunteer(vol)}
                onSelectWard={() => onNavigateTab && onNavigateTab('constituency')}
                onSelectBooth={() => onNavigateTab && onNavigateTab('constituency')}
              />
            </div>
            <div className="lg:col-span-4">
              <LiveFieldActivityPanel
                candidate={candidate}
                volunteers={gpsVolunteers}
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
          cmTasks={cmTasks}
          personalTasks={personalTasks}
          fieldActivities={fieldActivities}
          onNavigateTab={onNavigateTab}
        />
      </div>
    </div>
  );
};

