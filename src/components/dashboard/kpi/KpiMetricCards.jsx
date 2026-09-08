import React from 'react';
import {
  Users,
  Footprints,
  Calendar,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Target,
  ChevronRight,
  Sparkles
} from 'lucide-react';

export const KpiMetricCards = ({
  kpiSummary,
  activeSection,
  onSelectSection
}) => {
  const { volunteers, voterOutreach, events, campaignVelocity } = kpiSummary;

  const cards = [
    {
      id: 'volunteers',
      title: 'Volunteer Sign-Ups',
      badge: '+14.6% this week',
      badgePositive: true,
      mainValue: volunteers.totalRegistered.toLocaleString(),
      subValue: `+${volunteers.newThisWeek} new sign-ups`,
      progressPercent: Math.round((volunteers.totalRegistered / volunteers.targetSignups) * 100),
      progressLabel: `${volunteers.totalRegistered.toLocaleString()} / ${volunteers.targetSignups.toLocaleString()} Target`,
      icon: Users,
      color: 'blue',
      secondaryMetrics: [
        { label: 'Assigned to Booths', val: `${volunteers.boothAssignedPercent}% (${volunteers.boothAssignedCount.toLocaleString()})` },
        { label: 'Verified & KYC', val: `${volunteers.verifiedPercent}%` },
        { label: 'Daily Pace', val: `${volunteers.dailyAverage} / day` }
      ],
      description: 'Active grassroots force mobilized across polling centers'
    },
    {
      id: 'outreach',
      title: 'Voter Outreach Progress',
      badge: `${voterOutreach.percentCompleted}% of goal`,
      badgePositive: true,
      mainValue: voterOutreach.totalContacted.toLocaleString(),
      subValue: `+${voterOutreach.contactedThisWeek.toLocaleString()} this week`,
      progressPercent: voterOutreach.percentCompleted,
      progressLabel: `${voterOutreach.totalContacted.toLocaleString()} / ${voterOutreach.targetGoal.toLocaleString()} Target`,
      icon: Footprints,
      color: 'emerald',
      secondaryMetrics: [
        { label: 'Favorable Sentiment', val: `${voterOutreach.favorableSentimentPercent}%` },
        { label: 'Households Canvassed', val: voterOutreach.totalHouseholdsVisited.toLocaleString() },
        { label: 'Electorate Contacted', val: `${voterOutreach.overallCoveragePercent}%` }
      ],
      description: 'Direct voter connections across door-to-door, calls, & sabhas'
    },
    {
      id: 'events',
      title: 'Campaign Events Execution',
      badge: `${events.completedCount} Completed`,
      badgePositive: true,
      mainValue: `${events.completedCount} / ${events.totalScheduled}`,
      subValue: `${events.upcomingCount} upcoming programs`,
      progressPercent: Math.round(events.completionRatePercent),
      progressLabel: `${Math.round(events.completionRatePercent)}% of event roadmap executed`,
      icon: Calendar,
      color: 'purple',
      secondaryMetrics: [
        { label: 'Total Footfall', val: `${(events.totalAttendance / 1000).toFixed(1)}k+ Citizens` },
        { label: 'Pledge Cards', val: events.pledgeCardsCollected.toLocaleString() },
        { label: 'Avg Turnout', val: `${events.averageAttendancePerEvent.toLocaleString()} / event` }
      ],
      description: 'Public rallies, townhalls, padyatras, and stakeholder dialogues'
    },
    {
      id: 'velocity',
      title: 'Campaign Readiness Velocity',
      badge: `T-${campaignVelocity.daysToPolling} Days`,
      badgePositive: false,
      mainValue: `${campaignVelocity.compositeIndex}%`,
      subValue: 'Composite Momentum Index',
      progressPercent: Math.round(campaignVelocity.compositeIndex),
      progressLabel: `${campaignVelocity.boothsCovered}/${campaignVelocity.totalBooths} Booths Manned (${campaignVelocity.boothCoveragePercent}%)`,
      icon: Target,
      color: 'indigo',
      secondaryMetrics: [
        { label: 'Polling Day', val: campaignVelocity.pollingDate },
        { label: 'Volunteer Ratio', val: campaignVelocity.volunteerToVoterRatio },
        { label: 'Overall Pace', val: 'On Target' }
      ],
      description: 'Holistic victory preparedness index across all metrics'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4" id="kpi-metric-cards-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeSection === card.id;

        return (
          <div
            key={card.id}
            id={`kpi-card-${card.id}`}
            onClick={() => onSelectSection && onSelectSection(card.id)}
            className={`relative rounded-2xl p-5 border transition-all cursor-pointer text-left bg-white ${
              isActive
                ? 'border-blue-600 shadow-md ring-2 ring-blue-500/10'
                : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
            }`}
          >
            {/* Top Row: Icon + Title + Badge */}
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center space-x-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    card.color === 'blue'
                      ? 'bg-blue-50 text-blue-600'
                      : card.color === 'emerald'
                      ? 'bg-emerald-50 text-emerald-600'
                      : card.color === 'purple'
                      ? 'bg-purple-50 text-purple-600'
                      : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {card.title}
                  </h3>
                </div>
              </div>

              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center space-x-1 ${
                  card.badgePositive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                }`}
              >
                <span>{card.badge}</span>
              </span>
            </div>

            {/* Main Value & Subvalue */}
            <div className="mb-3">
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {card.mainValue}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                {card.subValue}
              </p>
            </div>

            {/* Progress Bar towards target */}
            <div className="space-y-1.5 mb-4">
              <div className="flex justify-between text-[11px]">
                <span className="font-semibold text-slate-600 truncate">{card.progressLabel}</span>
                <span className="font-bold text-slate-800 shrink-0 ml-1">{card.progressPercent}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    card.color === 'blue'
                      ? 'bg-blue-600'
                      : card.color === 'emerald'
                      ? 'bg-emerald-500'
                      : card.color === 'purple'
                      ? 'bg-purple-600'
                      : 'bg-indigo-600'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, card.progressPercent))}%` }}
                />
              </div>
            </div>

            {/* Secondary Micro Metrics List */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
              {card.secondaryMetrics.map((sm, idx) => (
                <div key={idx} className="space-y-0.5">
                  <span className="text-[10px] text-slate-600 block truncate font-medium">{sm.label}</span>
                  <span className="font-bold text-slate-800 block truncate">{sm.val}</span>
                </div>
              ))}
            </div>

            {/* Click to inspect prompt */}
            <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400 group-hover:text-blue-600 pt-1">
              <span>{isActive ? 'Currently viewing section' : 'Click to drill down'}</span>
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isActive ? 'rotate-90 text-blue-600' : ''}`} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KpiMetricCards;
