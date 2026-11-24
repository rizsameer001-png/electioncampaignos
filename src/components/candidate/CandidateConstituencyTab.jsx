import React, { useState } from 'react';
import { CandidateCommandCenterMap } from './CandidateCommandCenterMap';
import {
  Building,
  MapPin,
  Users,
  BarChart3,
  Layers,
  History,
  TrendingUp,
  PieChart as PieIcon,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Search,
  Filter,
  Flame,
  Award,
  Vote
} from 'lucide-react';

export const CandidateConstituencyTab = ({
  candidate,
  constituency,
  surveyData
}) => {
  const [activeSubTab, setActiveSubTab] = useState('demographics'); // 'demographics', 'structure', 'historical', 'intelligence'
  const [searchBooth, setSearchBooth] = useState('');
  const [selectedZone, setSelectedZone] = useState('all');

  const demographics = constituency?.demographics;
  const structure = constituency?.electoralStructure;
  const historical = constituency?.historicalResults || [];

  // Filtered zones / booths
  const zones = structure?.zones || [];
  const filteredZones = selectedZone === 'all' ? zones : zones.filter((z) => z.id === selectedZone);

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-constituency-root">
      {constituency?.requiresVerification && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center space-x-3 text-amber-900 text-xs shadow-2xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold block text-sm">Constituency assignment requires verification</span>
            <span>{constituency.verificationMessage || 'AC not found in authoritative electoral registry. Please verify candidate candidacy records with Super Admin.'}</span>
          </div>
        </div>
      )}

      {/* Top Banner: Locked Electoral Territory Identity */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[11px] font-black uppercase">
                {candidate?.constituencyType === 'AC' ? 'Fixed Assembly Constituency' : 'Parliamentary Segment'}
              </span>
              <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[11px] font-bold">
                {constituency?.state}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
              <Building className="w-6 h-6 text-blue-600" />
              <span>{constituency?.name}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Electoral mapping, demographic clusters, historical voting trends, and booth coverage analytics
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex items-center space-x-3 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
            <div className="px-3 py-1 text-center">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Voters</span>
              <span className="text-sm font-black text-slate-900">{demographics?.registeredVoters?.toLocaleString()}</span>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="px-3 py-1 text-center">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Booths</span>
              <span className="text-sm font-black text-blue-600">{structure?.totalBooths}</span>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="px-3 py-1 text-center">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Coverage</span>
              <span className="text-sm font-black text-emerald-600">
                {Math.round(((structure?.coveredBooths || 0) / (structure?.totalBooths || 1)) * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={() => setActiveSubTab('demographics')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'demographics'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Demographics & Age Groups</span>
          </button>

          <button
            onClick={() => setActiveSubTab('structure')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'structure'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Electoral Structure & Booths ({structure?.totalBooths})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('historical')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'historical'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Historical Results & Vote Share</span>
          </button>

          <button
            onClick={() => setActiveSubTab('intelligence')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'intelligence'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Current Campaign Intelligence</span>
          </button>

          <button
            onClick={() => setActiveSubTab('gis-map')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeSubTab === 'gis-map'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>GIS Booth Map & Polling Intelligence</span>
          </button>
        </div>
      </div>

      {/* Sub-view 1: Demographics & Community Segments */}
      {activeSubTab === 'demographics' && (
        <div className="space-y-6">
          {/* Key Demographic Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Population</span>
              <div className="text-xl font-black text-slate-900">{demographics?.totalPopulation?.toLocaleString()}</div>
              <span className="text-[10px] text-slate-500 font-medium">Estimated Census 2026</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Registered Electors</span>
              <div className="text-xl font-black text-blue-600">{demographics?.registeredVoters?.toLocaleString()}</div>
              <span className="text-[10px] text-emerald-600 font-bold">84.6% Voter Ratio</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Gender Ratio</span>
              <div className="text-xl font-black text-purple-600">{demographics?.genderRatio} / 1000</div>
              <span className="text-[10px] text-slate-500 font-medium">
                M: {demographics?.maleVoters?.toLocaleString()} | F: {demographics?.femaleVoters?.toLocaleString()}
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Urban / Rural Split</span>
              <div className="text-xl font-black text-amber-600">
                {demographics?.urbanPercent}% / {demographics?.ruralPercent}%
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Urban Dominated</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Age Group Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>Age Cohorts & Voter Segments</span>
                </h3>
                <span className="text-xs font-bold text-slate-500">5 Distinct Tiers</span>
              </div>

              <div className="space-y-3">
                {demographics?.ageGroups?.map((ag) => (
                  <div key={ag.label} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between font-medium text-slate-700">
                      <span>{ag.label}</span>
                      <span className="font-bold text-slate-900">
                        {ag.count?.toLocaleString()} ({ag.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all"
                        style={{ width: `${ag.percentage * 2}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Major Demographic / Community Clusters */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                  <PieIcon className="w-4 h-4 text-indigo-600" />
                  <span>Community & Demographic Segments</span>
                </h3>
                <span className="text-xs font-bold text-slate-500">Voter Dynamics</span>
              </div>

              <div className="space-y-3">
                {demographics?.communitySegments?.map((seg, idx) => (
                  <div key={seg.name} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{seg.name}</span>
                      <span className="text-blue-700 font-black">{seg.percentage}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Estimated Electors: {seg.count?.toLocaleString()}</span>
                      <span className="text-slate-400">High Civic Engagement</span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full"
                        style={{ width: `${seg.percentage * 2}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-view 2: Electoral Structure & Zones / Booths */}
      {activeSubTab === 'structure' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Zonal & Booth Electoral Hierarchy</h3>
              <p className="text-xs text-slate-500">
                {structure?.totalZones} Operational Zones • {structure?.totalWards} Wards • {structure?.totalBooths} Polling Stations
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Zones ({zones.length})</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredZones.map((zone) => (
              <div
                key={zone.id}
                className="p-5 bg-slate-50 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-bold text-blue-600 text-xs">{zone.name}</span>
                    <div className="text-xs text-slate-500">
                      Lead Manager: <strong>{zone.leadManager}</strong>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-black rounded-lg text-xs">
                    {zone.coveragePercent}% Covered
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Booths</span>
                    <span className="text-base font-black text-slate-900">{zone.boothsCount}</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Covered</span>
                    <span className="text-base font-black text-emerald-600">{zone.coveredBooths}</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Voters</span>
                    <span className="text-base font-black text-slate-900">{zone.voterCount?.toLocaleString()}</span>
                  </div>
                </div>

                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full"
                    style={{ width: `${zone.coveragePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-view 3: Historical Results & 3-Election Trend */}
      {activeSubTab === 'historical' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-900">Historical Assembly / PC Election Results</h3>
              <p className="text-xs text-slate-500">
                Official Election Commission of India archive for {constituency?.name}
              </p>
            </div>

            <div className="space-y-4">
              {historical.map((el) => (
                <div
                  key={el.year}
                  className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-black text-slate-900">{el.year} General Election</span>
                      <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded-full font-bold text-[10px]">
                        Turnout: {el.turnout}%
                      </span>
                    </div>
                    <span className="text-emerald-700 font-bold text-xs">
                      Winning Margin: <strong>{el.margin?.toLocaleString()} votes</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                      <div className="text-[10px] font-bold text-emerald-800 uppercase flex items-center space-x-1">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Winner</span>
                      </div>
                      <div className="font-black text-emerald-950 text-sm">{el.winner}</div>
                      <div className="text-[11px] text-emerald-700 flex justify-between">
                        <span>Votes: {el.winnerVotes?.toLocaleString()}</span>
                        <span>Vote Share: <strong>{el.winnerVoteShare}%</strong></span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl space-y-1">
                      <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center space-x-1">
                        <Vote className="w-3.5 h-3.5 text-slate-500" />
                        <span>Runner-Up</span>
                      </div>
                      <div className="font-black text-slate-900 text-sm">{el.runnerUp}</div>
                      <div className="text-[11px] text-slate-600 flex justify-between">
                        <span>Votes: {el.runnerUpVotes?.toLocaleString()}</span>
                        <span>Vote Share: <strong>{el.runnerUpVoteShare}%</strong></span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-view 4: Current Campaign Intelligence */}
      {activeSubTab === 'intelligence' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Voter Concerns from Survey */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Top Voter Issues (Field Survey Verified)</span>
              </h3>
              <span className="text-xs font-bold text-slate-500">8,640 Samples</span>
            </div>

            <div className="space-y-3">
              {surveyData?.topVoterConcerns?.map((item) => (
                <div key={item.issue} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{item.issue}</span>
                    <span className="text-blue-700 font-black">{item.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full"
                      style={{ width: `${item.percentage * 3}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Zone-Wise Sentiment & Dominance */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                <span>Zone-Wise Sentiment Breakdown</span>
              </h3>
              <span className="text-xs font-bold text-purple-700">+6.4% Net Positive</span>
            </div>

            <div className="space-y-3">
              {surveyData?.zoneBreakdown?.map((zb) => (
                <div key={zb.zone} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{zb.zone}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        zb.leadCandidateFavored
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {zb.leadCandidateFavored ? 'Candidate Favored' : 'Contested Battleground'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-[11px]">
                    <span className="text-emerald-700 font-bold">Pos: {zb.positive}%</span>
                    <span className="text-slate-500">Neu: {zb.neutral}%</span>
                    <span className="text-rose-600 font-bold">Neg: {zb.negative}%</span>
                    <span className="text-slate-400">Und: {zb.undecided}%</span>
                  </div>

                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: `${zb.positive}%` }} />
                    <div className="bg-slate-400 h-full" style={{ width: `${zb.neutral}%` }} />
                    <div className="bg-rose-500 h-full" style={{ width: `${zb.negative}%` }} />
                    <div className="bg-amber-400 h-full" style={{ width: `${zb.undecided}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-view 5: GIS Booth Map & Polling Stations */}
      {activeSubTab === 'gis-map' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>GIS Polling Booths & Real-time Field Telemetry</span>
              </h3>
              <p className="text-xs text-slate-500">
                Authorized electoral map for {constituency?.name || candidate?.constituencyName || 'Assigned Constituency'} • Live GPS coordinates from PostgreSQL database
              </p>
            </div>
          </div>
          <CandidateCommandCenterMap
            candidate={candidate}
            constituency={constituency}
          />
        </div>
      )}
    </div>
  );
};
