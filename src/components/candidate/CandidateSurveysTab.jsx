import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Info,
  Filter,
  Search
} from 'lucide-react';

export const CandidateSurveysTab = ({
  candidate,
  surveyData
}) => {
  const [selectedZone, setSelectedZone] = useState('all');

  const sentiment = surveyData?.sentimentDistribution || { positive: null, neutral: null, negative: null, undecided: null };
  const zoneList = surveyData?.zoneBreakdown || [];
  const concerns = surveyData?.topVoterConcerns || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-surveys-root">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              <span>Voter Sentiment & Survey Intelligence</span>
            </h2>
            <p className="text-xs text-slate-500">
              Aggregated, privacy-safe intelligence without exposing individual voter private data for {candidate?.name}
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-purple-50 p-2 rounded-2xl border border-purple-200 text-xs text-purple-900">
            <span className="font-bold">Latest Shift:</span>
            <span className="font-black text-emerald-600">{surveyData?.latestTrend || 'Not Recorded'}</span>
          </div>
        </div>

        {/* Privacy Safe Disclaimer Note */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center space-x-2 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Data Privacy Boundary:</strong> In accordance with campaign ethics and data protection rules, candidate view displays statistical aggregates and issue correlations without exposing personal voter identifiable phone numbers or addresses.
          </span>
        </div>
      </div>

      {/* Survey Coverage & Overall Sentiment Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Surveys Completed</span>
          <div className="text-2xl font-black text-slate-900">
            {surveyData?.totalSurveysConducted != null ? Number(surveyData.totalSurveysConducted).toLocaleString() : 'Unavailable'}
          </div>
          <span className="text-[11px] text-purple-600 font-bold">
            {surveyData?.coveragePercent != null ? `${surveyData.coveragePercent}% Coverage` : 'Coverage Unavailable'}
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Positive Sentiment</span>
          <div className="text-2xl font-black text-emerald-600">
            {sentiment.positive != null ? `${sentiment.positive}%` : 'Unavailable'}
          </div>
          <span className="text-[11px] text-emerald-600 font-bold">Leaning Candidate</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Undecided / Neutral</span>
          <div className="text-2xl font-black text-amber-600">
            {sentiment.neutral != null || sentiment.undecided != null
              ? `${(sentiment.neutral || 0) + (sentiment.undecided || 0)}%`
              : 'Unavailable'}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Swing Target Segment</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Negative Sentiment</span>
          <div className="text-2xl font-black text-rose-600">
            {sentiment.negative != null ? `${sentiment.negative}%` : 'Unavailable'}
          </div>
          <span className="text-[11px] text-rose-600 font-bold">Requires Counter-Canvassing</span>
        </div>
      </div>

      {/* Zone Sentiment Breakdown & Top Voter Concerns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Zone-Wise Survey Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Zone-Wise Sentiment Index</h3>
            <span className="text-xs font-bold text-slate-500">{zoneList.length} Zones</span>
          </div>

          {zoneList.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
              No zone-level survey responses recorded in PostgreSQL yet.
            </div>
          ) : (
            <div className="space-y-3">
              {zoneList.map((z) => (
                <div key={z.zone} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{z.zone}</span>
                    <span className="text-slate-500 text-[11px]">{z.surveys?.toLocaleString() || 0} responses</span>
                  </div>

                  <div className="flex items-center space-x-3 text-[11px] pt-1">
                    <span className="text-emerald-700 font-bold">Positive: {z.positive}%</span>
                    <span className="text-slate-600">Neutral: {z.neutral}%</span>
                    <span className="text-rose-600 font-bold">Negative: {z.negative}%</span>
                    <span className="text-amber-600 font-medium">Undecided: {z.undecided}%</span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: `${z.positive}%` }} />
                    <div className="bg-slate-400 h-full" style={{ width: `${z.neutral}%` }} />
                    <div className="bg-rose-500 h-full" style={{ width: `${z.negative}%` }} />
                    <div className="bg-amber-400 h-full" style={{ width: `${z.undecided}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Voter Priority Issues */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Key Voter Concerns Ranked</h3>
            <span className="text-xs font-bold text-purple-700">PostgreSQL Registry</span>
          </div>

          {concerns.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
              No voter concern rankings recorded in PostgreSQL yet.
            </div>
          ) : (
            <div className="space-y-3">
              {concerns.map((item, idx) => (
                <div key={item.issue} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span className="flex items-center space-x-2">
                      <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 font-black text-[10px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span>{item.issue}</span>
                    </span>
                    <span className="text-purple-700 font-black">
                      {item.percentage != null ? `${item.percentage}%` : 'Recorded Issue'}
                    </span>
                  </div>

                  {item.percentage != null && (
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-purple-600 h-full rounded-full"
                        style={{ width: `${Math.min(100, item.percentage * 3)}%` }}
                      />
                    </div>
                  )}

                  {item.trend && (
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                      <span>Trend: <strong>{item.trend}</strong></span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
