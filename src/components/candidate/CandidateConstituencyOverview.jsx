import React, { useState } from 'react';
import {
  Building,
  Landmark,
  MapPin,
  Users,
  Layers,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  BarChart2,
  PieChart,
  UserPlus,
  ArrowUpRight,
  Filter,
  Search,
  ExternalLink,
  Vote
} from 'lucide-react';

export const CandidateConstituencyOverview = ({
  candidate,
  constituency,
  onNavigateTab
}) => {
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  if (!candidate) return null;

  const type = candidate.electionType || 'assembly';
  const electoral = constituency?.electoralStructure || {};
  const demographics = constituency?.demographics || {};

  const totalVoters = Number(demographics.registeredVoters) || 0;
  const maleVoters = Number(demographics.maleVoters) || 0;
  const femaleVoters = Number(demographics.femaleVoters) || 0;
  const otherVoters = Number(demographics.otherVoters) || 0;
  const genderRatio = Number(demographics.genderRatio) || 0;

  const totalBooths = Number(electoral.totalBooths) || 0;
  const coveredBooths = Number(electoral.coveredBooths) || 0;
  const partialBooths = Number(electoral.partiallyCoveredBooths) || 0;
  const uncoveredBooths = Number(electoral.uncoveredBooths) || 0;
  const rawCoverage = totalBooths > 0 ? Math.round((coveredBooths / totalBooths) * 100) : 0;
  const coveragePercent = isNaN(rawCoverage) ? 0 : Math.min(100, rawCoverage);
  const avgVoters = Number(electoral.avgVotersPerBooth) || (totalBooths > 0 && totalVoters > 0 ? Math.round(totalVoters / totalBooths) : 0);

  const assemblySegments = constituency?.assemblySegments || [];
  const zones = electoral.zones || [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-6">
      {/* Top Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60">
              {type === 'lok_sabha' ? (
                <Landmark className="w-5 h-5" />
              ) : type === 'municipal' ? (
                <Layers className="w-5 h-5" />
              ) : (
                <Building className="w-5 h-5" />
              )}
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                My Constituency Overview
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Authorized Geographic & Demographic Intelligence for {candidate.name}
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Badge indicating Scope */}
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-200">
            {type === 'lok_sabha'
              ? 'Parliamentary Segment'
              : type === 'municipal'
              ? 'Municipal Ward'
              : type === 'panchayat'
              ? 'Panchayat & ZP'
              : 'Assembly Segment'}
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('constituency')}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center"
          >
            Full Intel Map <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Primary Key Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Registered Voters */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Registered Voters
            </span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {totalVoters.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-500 pt-1">
            <span className="text-blue-700 font-bold">
              M: {maleVoters.toLocaleString('en-IN')}
            </span>
            <span>•</span>
            <span className="text-rose-700 font-bold">
              F: {femaleVoters.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Total Booths */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Polling Booths
            </span>
            <Building className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {totalBooths.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 pt-1">
            Avg. {avgVoters.toLocaleString()} voters / booth
          </p>
        </div>

        {/* Booth Coverage % */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Booth Coverage
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline space-x-1.5">
            <p className="text-xl sm:text-2xl font-black text-emerald-700 tracking-tight">
              {coveragePercent}%
            </p>
            <span className="text-[11px] font-bold text-slate-500">
              ({coveredBooths}/{totalBooths})
            </span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${coveragePercent}%` }}
            />
          </div>
        </div>

        {/* Gender Ratio & Literacy */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-black uppercase tracking-wider">
              Gender & Literacy
            </span>
            <PieChart className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {genderRatio} <span className="text-xs font-semibold text-slate-400">F/1000M</span>
          </p>
          <p className="text-[11px] font-semibold text-slate-500 pt-1">
            Literacy: <span className="font-bold text-slate-700">{demographics.literacyRate != null ? `${demographics.literacyRate}%` : 'Unavailable'}</span> • Urban: {demographics.urbanPercent != null ? `${demographics.urbanPercent}%` : 'Unavailable'}
          </p>
        </div>
      </div>

      {/* SPECIFIC ELECTION TYPE VIEWS */}

      {/* 1. LOK SABHA: Assembly Constituencies Breakdown */}
      {type === 'lok_sabha' && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center">
              <Landmark className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Covered Assembly Constituencies ({assemblySegments.length || 5} Segments)
            </h3>
            <span className="text-[11px] text-slate-500 font-semibold">
              District: {candidate.district || constituency?.district || 'District HQ'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {assemblySegments.map((segment) => {
              const segBooths = Number(segment.boothsCount) || 0;
              const segCovered = Number(segment.coveredBooths) || 0;
              const segCoverage = segBooths > 0 ? Math.min(100, Math.max(0, Math.round((segCovered / segBooths) * 100))) : 0;
              const voterCountFormatted = (Number(segment.voterCount) || 0).toLocaleString('en-IN');
              return (
                <div
                  key={segment.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-amber-400 transition-all space-y-2 shadow-2xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/50 uppercase">
                        {segment.code || 'AC'}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 mt-1">
                        {segment.name}
                      </h4>
                    </div>
                    <span className="text-xs font-black text-slate-700">
                      {voterCountFormatted} voters
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>Booths Manned: {segCovered}/{segBooths}</span>
                      <span className="font-bold text-emerald-700">{segCoverage}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${segCoverage}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span className="truncate">Lead: <span className="font-bold text-slate-700">{segment.leadManager || 'Zonal Lead'}</span></span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab && onNavigateTab('managers')}
                      className="text-amber-700 hover:text-amber-800 font-bold shrink-0 text-[10px]"
                    >
                      Assign Task
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. VIDHAN SABHA: Wards & Zonal Sectors */}
      {(type === 'assembly' || type === 'vidhan_sabha') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center">
              <Building className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Zonal Sectors & Polling Station Clusters ({zones.length} Zones)
            </h3>
            <span className="text-[11px] text-slate-500 font-semibold">
              Parent PC: {candidate.parliamentaryConstituency || constituency?.pcParent || 'Parliamentary Segment'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {zones.map((zone) => {
              const zoneVoters = zone.voterCount != null ? Number(zone.voterCount).toLocaleString('en-IN') : 'Unavailable';
              const zoneCoverage = zone.coveragePercent != null ? Number(zone.coveragePercent) : null;
              return (
                <div
                  key={zone.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-amber-400 transition-all space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        {zone.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {zone.wardsCount ?? 1} Wards • {zone.boothsCount != null ? zone.boothsCount : 'Unavailable'} Polling Stations
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-xs font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {zoneCoverage != null ? `${zoneCoverage}% Covered` : 'Not Recorded'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-100">
                    <span>Voters: <strong className="text-slate-900">{zoneVoters}</strong></span>
                    <span>Lead: <strong className="text-amber-800">{zone.leadManager || 'Not Assigned'}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. MUNICIPAL / WARD: Ward Level Details */}
      {type === 'municipal' && (
        <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center">
              <Layers className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Municipal Corporation Division & Electoral Ward
            </h3>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900">
              {candidate.municipalBody || 'Municipal Corporation'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Assigned Ward</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.ward || candidate.wardName || 'Not Recorded'}</span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Local Body Authority</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.municipalBody || 'Not Recorded'}</span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Electoral Strength</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{totalVoters.toLocaleString()} Voters • {totalBooths} Booths</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. PANCHAYAT / ZILLA PARISHAD: Rural Governance Details */}
      {type === 'panchayat' && (
        <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center">
              <Vote className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Panchayati Raj Tier & Geographic Territory
            </h3>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900">
              3-Tier Rural Governance
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">District</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.district || 'Not Recorded'}</span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Block / Taluka</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.block || 'Not Recorded'}</span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Gram Panchayat</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.gramPanchayat || 'Not Recorded'}</span>
            </div>
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <span className="text-slate-400 font-bold block text-[10px] uppercase">Zilla Parishad Ward</span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{candidate.zillaParishadWard || candidate.panchayatWard || 'Not Recorded'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Demographic Age & Community Summary */}
      {demographics.communitySegments && demographics.communitySegments.length > 0 && (
        <div className="pt-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Key Demographic Segments & Voter Groups
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {demographics.communitySegments.map((segment, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {segment.name}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {segment.count?.toLocaleString('en-IN')} estimated voters
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded text-xs font-black bg-white border border-slate-200 text-slate-900 shrink-0">
                  {segment.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
