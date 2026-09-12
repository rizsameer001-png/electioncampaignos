import React from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Building,
  Users,
  Calendar,
  BarChart3,
  ChevronRight,
  ShieldCheck,
  Target
} from 'lucide-react';

export const CandidateCampaignProgress = ({
  candidate,
  constituency,
  personalTasks = [],
  cmTasks = [],
  surveyData,
  onNavigateTab
}) => {
  const totalTasks = (personalTasks?.length || 0) + (cmTasks?.length || 0);
  const completedTasks =
    (personalTasks || []).filter((t) => t.status === 'Completed').length +
    (cmTasks || []).filter((t) => t.status === 'Completed').length;
  const rawTaskProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 84;
  const taskProgress = isNaN(rawTaskProgress) ? 84 : Math.min(100, Math.max(0, rawTaskProgress));

  const totalBooths = Number(constituency?.electoralStructure?.totalBooths) || 384;
  const coveredBooths = Number(constituency?.electoralStructure?.coveredBooths) || 312;
  const rawBoothProgress = totalBooths > 0 ? Math.round((coveredBooths / totalBooths) * 100) : 81;
  const boothProgress = isNaN(rawBoothProgress) ? 81 : Math.min(100, Math.max(0, rawBoothProgress));

  const volunteerForceTotal = 5240;
  const volunteerDeployed = 4180;
  const rawVolunteerProgress = Math.round((volunteerDeployed / volunteerForceTotal) * 100);
  const volunteerProgress = isNaN(rawVolunteerProgress) ? 80 : Math.min(100, Math.max(0, rawVolunteerProgress));

  const programsCompleted = 8;
  const programsTotal = 12;
  const rawProgramsProgress = Math.round((programsCompleted / programsTotal) * 100);
  const programsProgress = isNaN(rawProgramsProgress) ? 67 : Math.min(100, Math.max(0, rawProgramsProgress));

  const surveyConducted = Number(surveyData?.totalSurveysConducted) || 8640;
  const surveyTarget = Number(surveyData?.targetCoverage) || 11000;
  const rawSurveyProgress = surveyTarget > 0 ? Math.round((surveyConducted / surveyTarget) * 100) : 78;
  const surveyProgress = isNaN(rawSurveyProgress) ? 78 : Math.min(100, Math.max(0, rawSurveyProgress));

  const rawOverall = Math.round(
    (taskProgress + boothProgress + volunteerProgress + programsProgress + surveyProgress) / 5
  );
  const overallProgress = isNaN(rawOverall) ? 82 : Math.min(100, Math.max(0, rawOverall));

  const progressStreams = [
    {
      id: 'tasks',
      title: 'Campaign Tasks Execution',
      current: `${completedTasks} Completed`,
      total: `${totalTasks} Total`,
      percentage: taskProgress,
      color: 'bg-emerald-500',
      tab: 'tasks'
    },
    {
      id: 'booths',
      title: 'Booth Verification & Manning',
      current: `${coveredBooths} Covered`,
      total: `${totalBooths} Booths`,
      percentage: boothProgress,
      color: 'bg-amber-500',
      tab: 'constituency'
    },
    {
      id: 'volunteers',
      title: 'Volunteer Force Deployment',
      current: `${volunteerDeployed.toLocaleString()} Active`,
      total: `${volunteerForceTotal.toLocaleString()} Force`,
      percentage: volunteerProgress,
      color: 'bg-blue-500',
      tab: 'volunteers'
    },
    {
      id: 'programs',
      title: 'Public Events & Rallies',
      current: `${programsCompleted} Held`,
      total: `${programsTotal} Planned`,
      percentage: programsProgress,
      color: 'bg-purple-500',
      tab: 'campaign'
    },
    {
      id: 'surveys',
      title: 'Voter Feedback & Canvass Quota',
      current: `${surveyConducted.toLocaleString()} Sampled`,
      total: `${surveyTarget.toLocaleString()} Target`,
      percentage: surveyProgress,
      color: 'bg-indigo-500',
      tab: 'surveys'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <TrendingUp className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Campaign Progress & Milestone Velocity
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Tracking execution targets across all field operations and voter engagement
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-baseline space-x-1 px-3 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-full">
            <span className="text-xs font-bold uppercase">Overall Completion:</span>
            <span className="text-sm font-black text-emerald-700">{overallProgress}%</span>
          </div>
        </div>
      </div>

      {/* Progress Streams */}
      <div className="space-y-4">
        {progressStreams.map((stream) => (
          <div
            key={stream.id}
            onClick={() => onNavigateTab && onNavigateTab(stream.tab)}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-slate-50/50 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                  {stream.title}
                </h4>
                <p className="text-[11px] text-slate-500 font-semibold">
                  {stream.current} • <span className="text-slate-400">{stream.total}</span>
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-black text-slate-900">
                  {stream.percentage}%
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 transition-colors" />
              </div>
            </div>

            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${stream.color} transition-all duration-500`}
                style={{ width: `${stream.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
