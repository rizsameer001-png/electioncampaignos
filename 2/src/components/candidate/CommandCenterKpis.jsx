import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Building,
  CheckSquare,
  BarChart3,
  Radio,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  AlertTriangle,
  Flame,
  Layers,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { getCampaignPerformanceApi } from '../../services/candidateDashboardService.js';

export const CommandCenterKpis = ({
  candidate,
  constituency,
  managers = [],
  personalTasks = [],
  cmTasks = [],
  surveyData,
  liveMetrics: externalLiveMetrics,
  onNavigateTab
}) => {
  const [internalLiveMetrics, setInternalLiveMetrics] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (externalLiveMetrics) {
      setInternalLiveMetrics(externalLiveMetrics);
      return;
    }

    const candidateId = candidate?.id || candidate?.candidateId;
    if (candidateId) {
      setLoading(true);
      getCampaignPerformanceApi(candidateId)
        .then((data) => {
          if (isMounted && data) {
            setInternalLiveMetrics(data);
          }
        })
        .catch((err) => {
          console.warn('[CommandCenterKpis] Error fetching telemetry:', err);
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [candidate?.id, candidate?.candidateId, externalLiveMetrics]);

  const metrics = externalLiveMetrics || internalLiveMetrics || {};
  const volunteersData = metrics.volunteers || {};
  const metricsData = metrics.metrics || {};
  const managersData = metrics.managers || {};
  const fieldActivityData = metrics.fieldActivity || {};
  const voterOutreachData = metrics.voterOutreach || {};

  // 1. Volunteers
  const totalVolunteers = Number(volunteersData.totalRegistered) || 0;
  const activeVolunteers = Number(volunteersData.activeCount) || 0;
  const onlineVolunteers = Number(fieldActivityData.onlineVolunteers) || 0;
  const volunteerProgress = totalVolunteers > 0 ? Math.min(100, Math.round((activeVolunteers / totalVolunteers) * 100)) : 0;

  // 2. Field Teams
  const totalTeams = Number(metricsData.teamTotal) || 0;
  const activeTeams = Number(metricsData.teamActive) || 0;
  const teamMobilization = Number(metricsData.teamMobilizationRate) || (totalTeams > 0 ? Math.min(100, Math.round((activeTeams / totalTeams) * 100)) : 0);

  // 3. Campaign Managers
  const totalManagers = Number(managersData.totalManagers) || (Array.isArray(managers) ? managers.length : 0);
  const activeManagers = Number(managersData.activeManagers) || (Array.isArray(managers) ? managers.filter((m) => m.status === 'Active').length : 0);
  const managerHealth = totalManagers > 0 ? Math.min(100, Math.round((activeManagers / totalManagers) * 100)) : 0;

  // 4. Tasks
  const totalTasks = Number(metricsData.tasksTotal) || (personalTasks.length + cmTasks.length);
  const completedTasks = Number(metricsData.tasksCompleted) || (personalTasks.filter((t) => t.status === 'Completed').length + cmTasks.filter((t) => t.status === 'Completed').length);
  const overdueTasks = Number(metricsData.tasksOverdue) || (personalTasks.filter((t) => t.status === 'Overdue').length + cmTasks.filter((t) => t.status === 'Overdue').length);
  const taskCompletionRate = Number(metricsData.taskCompletionRate) || (totalTasks > 0 ? Math.min(100, Math.round((completedTasks / totalTasks) * 100)) : 0);

  // 5. Voter Interactions / Field Activity
  const doorsKnocked = Number(fieldActivityData.doorsKnocked) || 0;
  const votersSurveyed = Number(fieldActivityData.votersSurveyed) || 0;
  const totalInteractions = Number(voterOutreachData.totalContacted) || (doorsKnocked + votersSurveyed);
  const favorableSentiment = Number(voterOutreachData.favorableSentimentPercent) || (surveyData?.sentimentDistribution?.positive || 72);

  // 6. Booth Coverage
  const totalBooths = Number(constituency?.electoralStructure?.totalBooths) || 384;
  const coveredBooths = Number(volunteersData.boothAssignedCount) || Number(constituency?.electoralStructure?.coveredBooths) || 0;
  const coveragePercent = totalBooths > 0 ? Math.min(100, Math.round((coveredBooths / totalBooths) * 100)) : 0;
  const uncoveredBooths = Math.max(0, totalBooths - coveredBooths);

  const kpis = [
    {
      id: 'volunteers',
      title: 'Active Volunteers',
      value: activeVolunteers.toLocaleString(),
      subValue: totalVolunteers > 0 ? `/ ${totalVolunteers.toLocaleString()} Force` : '0 Registered',
      trend: totalVolunteers > 0 ? `+${volunteersData.newThisWeek || 0} this week` : 'No volunteers yet',
      isPositive: activeVolunteers > 0,
      badge: onlineVolunteers > 0 ? `${onlineVolunteers} Online Now` : (activeVolunteers > 0 ? `${activeVolunteers} Active` : '0 Active'),
      badgeColor: onlineVolunteers > 0 ? 'emerald' : 'slate',
      icon: Users,
      color: 'blue',
      tab: 'volunteers',
      progress: volunteerProgress,
      description: 'Field workers, booth agents & survey canvassers'
    },
    {
      id: 'teams',
      title: 'Active Field Teams',
      value: `${activeTeams} Teams`,
      subValue: totalTeams > 0 ? `/ ${totalTeams} Total Units` : '0 Units',
      trend: activeTeams > 0 ? `${activeTeams} Deployed` : 'No teams yet',
      isPositive: activeTeams > 0,
      badge: totalTeams > 0 ? `${teamMobilization}% Active` : '0 Active',
      badgeColor: activeTeams > 0 ? 'blue' : 'slate',
      icon: Layers,
      color: 'indigo',
      tab: 'volunteers',
      progress: teamMobilization,
      description: 'Zonal rapid response & door-to-door units'
    },
    {
      id: 'managers',
      title: 'Campaign Managers',
      value: `${activeManagers} Leads`,
      subValue: totalManagers > 0 ? `/ ${totalManagers} Total` : 'Assigned',
      trend: totalManagers > 0 ? `${activeManagers} Active Incharge` : 'No managers yet',
      isPositive: activeManagers > 0,
      badge: totalManagers > 0 ? `${managerHealth}% Operational` : '0 Assigned',
      badgeColor: activeManagers > 0 ? 'indigo' : 'slate',
      icon: ShieldCheck,
      color: 'purple',
      tab: 'managers',
      progress: managerHealth,
      description: 'Operational managers leading field sectors'
    },
    {
      id: 'tasks',
      title: 'Campaign Tasks',
      value: `${taskCompletionRate}%`,
      subValue: `${completedTasks} of ${totalTasks} Done`,
      trend: overdueTasks > 0 ? `${overdueTasks} Overdue` : (totalTasks > 0 ? 'Pacing Well' : 'No tasks created'),
      isPositive: overdueTasks === 0,
      badge: overdueTasks > 0 ? `${overdueTasks} Overdue` : (totalTasks > 0 ? 'On Track' : 'Empty'),
      badgeColor: overdueTasks > 0 ? 'rose' : (totalTasks > 0 ? 'emerald' : 'slate'),
      icon: CheckSquare,
      color: 'emerald',
      tab: 'tasks',
      progress: taskCompletionRate,
      description: 'Candidate personal & delegated manager tasks'
    },
    {
      id: 'interactions',
      title: 'Voter Outreach',
      value: totalInteractions.toLocaleString(),
      subValue: 'Touches Logged',
      trend: totalInteractions > 0 ? `${doorsKnocked.toLocaleString()} Doors Visited` : 'No contacts yet',
      isPositive: totalInteractions > 0,
      badge: totalInteractions > 0 ? `${favorableSentiment}% Supporter` : '0 Touches',
      badgeColor: totalInteractions > 0 ? 'purple' : 'slate',
      icon: BarChart3,
      color: 'amber',
      tab: 'surveys',
      progress: Number(voterOutreachData.percentCompleted) || (totalInteractions > 0 ? 50 : 0),
      description: 'Door knocks, verified conversations & calls'
    },
    {
      id: 'booths',
      title: 'Booth Coverage',
      value: `${coveragePercent}%`,
      subValue: `${coveredBooths} / ${totalBooths} Booths`,
      trend: uncoveredBooths > 0 ? `${uncoveredBooths} Gaps` : 'Full Coverage',
      isPositive: uncoveredBooths === 0 || coveragePercent >= 80,
      badge: coveredBooths > 0 ? `${coveredBooths} Manned` : '0 Manned',
      badgeColor: coveragePercent >= 80 ? 'emerald' : (coveredBooths > 0 ? 'amber' : 'slate'),
      icon: Building,
      color: 'rose',
      tab: 'constituency',
      progress: coveragePercent,
      description: 'Polling stations with authorized booth agents'
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
      {kpis.map(kpi => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.id}
            onClick={() => onNavigateTab && onNavigateTab(kpi.tab)}
            className="group bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-2.5 relative overflow-hidden"
          >
            {/* Top Accent Bar */}
            <div
              className={`absolute top-0 left-0 right-0 h-1 bg-${kpi.color}-500 group-hover:h-1.5 transition-all`}
            />

            {/* Header: Title & Icon */}
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider truncate">
                {kpi.title}
              </span>
              <div
                className={`p-1.5 rounded-xl bg-slate-50 text-slate-700 group-hover:bg-${kpi.color}-50 group-hover:text-${kpi.color}-600 transition-colors shrink-0`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Primary Value */}
            <div className="space-y-0.5">
              <div className="flex items-baseline space-x-1.5">
                <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {kpi.value}
                </span>
                <span className="text-[10px] text-slate-400 font-bold truncate">
                  {kpi.subValue}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-blue-600 transition-all duration-500`}
                  style={{ width: `${kpi.progress}%` }}
                />
              </div>
            </div>

            {/* Footer Trend & Badge */}
            <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-100">
              <span
                className={`font-bold flex items-center space-x-0.5 ${
                  kpi.isPositive ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {kpi.isPositive ? (
                  <TrendingUp className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <TrendingDown className="w-2.5 h-2.5 shrink-0" />
                )}
                <span className="truncate">{kpi.trend}</span>
              </span>

              <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-slate-100 text-slate-700 shrink-0">
                {kpi.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
