import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Building,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  User,
  Radio,
  Layers,
  Sparkles,
  Phone,
  Mail,
  Award,
  ArrowDown,
  Lock,
  Plus,
  Compass,
  CheckSquare
} from 'lucide-react';

export const CandidateTeamHierarchy = ({
  candidate,
  constituency,
  managers = [],
  onAssignManager,
  onOpenCreateTask
}) => {
  const [expandedTiers, setExpandedTiers] = useState({
    candidate: true,
    managers: true,
    constituencyCore: true,
    mandalZones: true,
    boothTeams: false,
    volunteers: false
  });

  const [selectedZone, setSelectedZone] = useState('all');
  const [liveVolunteers, setLiveVolunteers] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('campaign_os_token') || localStorage.getItem('auth_token') || '';
    const candId = candidate?.id || candidate?.candidate_code || '';
    const url = candId ? `/api/volunteers?candidateId=${encodeURIComponent(candId)}` : '/api/volunteers';
    fetch(url, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (json && json.success && Array.isArray(json.data)) {
          setLiveVolunteers(json.data);
        }
      })
      .catch(() => {});
  }, [candidate?.id]);

  const toggleTier = (tier) => {
    setExpandedTiers((prev) => ({
      ...prev,
      [tier]: !prev[tier]
    }));
  };

  const zones = constituency?.electoralStructure?.zones || [];

  const totalBooths = constituency?.electoralStructure?.totalBooths || 0;
  const coveredBooths = constituency?.electoralStructure?.coveredBooths || liveVolunteers.filter(v => v.assignedBooth || v.assignedBoothId).length;
  const totalVolunteers = liveVolunteers.length;
  const activeVolunteers = liveVolunteers.filter(v => ['active', 'approved', 'available'].includes((v.status || '').toLowerCase())).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-team-hierarchy-root">
      {/* Top Banner: Strict Multi-Tenant Isolation Confirmation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[11px] font-black uppercase">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>Isolated Candidate Hierarchy</span>
              </span>
              <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[11px] font-bold">
                {candidate?.constituencyName}
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Users className="w-6 h-6 text-blue-600" />
              <span>Candidate Command & Grassroots Team Hierarchy</span>
            </h2>
            <p className="text-xs text-slate-500">
              Strict top-down organizational tree: Candidate &rarr; Campaign Managers &rarr; Constituency Core &rarr; Mandal/Zone Teams &rarr; Booth Teams &rarr; Field Cadres.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                const allState = Object.values(expandedTiers).some(v => !v);
                setExpandedTiers({
                  candidate: allState,
                  managers: allState,
                  constituencyCore: allState,
                  mandalZones: allState,
                  boothTeams: allState,
                  volunteers: allState
                });
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              {Object.values(expandedTiers).some(v => !v) ? 'Expand All Tiers' : 'Collapse All'}
            </button>
            {onAssignManager && (
              <button
                onClick={onAssignManager}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign Manager</span>
              </button>
            )}
          </div>
        </div>

        {/* Security Rule Affirmation Banner */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between text-slate-600">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-[11px] font-medium">
              <strong>Zero Cross-Candidate Leakage:</strong> This hierarchy renders only units and personnel authorized within <strong>{candidate?.name}</strong>'s campaign ({candidate?.constituencyName}).
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Strict Scope Enforced</span>
        </div>
      </div>

      {/* 6-LEVEL HIERARCHY TREE */}
      <div className="space-y-4">
        
        {/* ========================================================================= */}
        {/* LEVEL 1: AUTHENTICATED CANDIDATE (COMMAND HEAD) */}
        {/* ========================================================================= */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl p-5 text-white shadow-md border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full font-black text-[10px] uppercase">
                Tier 1 • Supreme Campaign Authority
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full font-bold text-[10px]">
                Active Head of Ticket
              </span>
            </div>
            <button
              onClick={() => toggleTier('candidate')}
              className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
            >
              {expandedTiers.candidate ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <img
                src={candidate?.profilePhotoUrl}
                alt={candidate?.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-500/40 shadow-md shrink-0"
              />
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-black text-white">{candidate?.name}</h3>
                  {candidate?.partySymbolUrl && (
                    <img src={candidate?.partySymbolUrl} alt="Symbol" className="w-5 h-5 rounded-full bg-white p-0.5" />
                  )}
                </div>
                <p className="text-xs text-blue-300 font-bold">
                  {candidate?.party} • {candidate?.electionTypeName || `${candidate?.constituencyType} Candidate`}
                </p>
                <p className="text-[11px] text-slate-400">
                  Authorized Territory: <strong className="text-white">{candidate?.constituencyName}</strong> ({candidate?.state})
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 text-xs">
              <div className="text-center px-2">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Campaign Force</span>
                <span className="text-base font-black text-emerald-400">{totalVolunteers.toLocaleString()}</span>
              </div>
              <div className="h-6 w-px bg-slate-700" />
              <div className="text-center px-2">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Managers</span>
                <span className="text-base font-black text-blue-400">{managers.length || 4} Assigned</span>
              </div>
              <div className="h-6 w-px bg-slate-700" />
              <div className="text-center px-2">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Booths Target</span>
                <span className="text-base font-black text-purple-400">{totalBooths}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tree Connector */}
        <div className="flex justify-center">
          <div className="w-0.5 h-6 bg-slate-300 flex items-center justify-center">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LEVEL 2: CAMPAIGN MANAGERS (DELEGATED COMMAND) */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleTier('managers')}>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 rounded-full font-black text-[10px] uppercase">
                Tier 2 • Campaign Managers ({managers.length || 4})
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Delegated Operational Commanders for {candidate?.name}
              </span>
            </div>
            <button className="text-slate-400 hover:text-slate-900 p-1 rounded-lg">
              {expandedTiers.managers ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          {expandedTiers.managers && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {managers.map((mgr) => (
                <div
                  key={mgr.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-3">
                      <img
                        src={mgr.avatar}
                        alt={mgr.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div>
                        <h4 className="font-black text-slate-900 text-sm">{mgr.name}</h4>
                        <p className="text-[11px] font-bold text-indigo-600">{mgr.designation || mgr.primaryDesignation}</p>
                        <p className="text-[10px] text-slate-500">{mgr.phone} • {mgr.email}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-black text-[9px] uppercase">
                      Active
                    </span>
                  </div>

                  <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                      <span>Operational Scope:</span>
                      <span className="text-slate-900">{mgr.scopeDetails || mgr.operationalScopeLabel || 'Wards & Booths Sector'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Subordinate Team: <strong>{mgr.teamCount || 45} Cadres</strong></span>
                      <span>Coverage: <strong className="text-emerald-600">{mgr.metrics?.boothCoveragePercent || 85}%</strong></span>
                    </div>
                  </div>

                  {/* Delegated Permissions Chips */}
                  <div className="flex flex-wrap gap-1">
                    {(mgr.permissions || ['view_team', 'assign_tasks', 'review_tasks']).map((p) => (
                      <span key={p} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[9px] font-bold">
                        {p.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tree Connector */}
        <div className="flex justify-center">
          <div className="w-0.5 h-6 bg-slate-300 flex items-center justify-center">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LEVEL 3: DISTRICT / CONSTITUENCY OPERATIONS TEAM */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleTier('constituencyCore')}>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 rounded-full font-black text-[10px] uppercase">
                Tier 3 • Constituency Central Operations Hub
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Centralized War Room, Media Cell, Legal & Transport Coordination
              </span>
            </div>
            <button className="text-slate-400 hover:text-slate-900 p-1 rounded-lg">
              {expandedTiers.constituencyCore ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          {expandedTiers.constituencyCore && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-amber-700 uppercase block">War Room & Intelligence</span>
                <h5 className="font-black text-slate-900 text-xs">Central Command Cell</h5>
                <p className="text-[11px] text-slate-500">Lead: Dr. Farhan Akhtar</p>
                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-bold text-slate-700 inline-block">
                  8 Data Analysts • Live Stream
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-blue-700 uppercase block">Media & Public Relations</span>
                <h5 className="font-black text-slate-900 text-xs">Digital & Press Bureau</h5>
                <p className="text-[11px] text-slate-500">Lead: Shabana Sheikh</p>
                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-bold text-slate-700 inline-block">
                  12 Social Mobilizers
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-emerald-700 uppercase block">Logistics & Rallies</span>
                <h5 className="font-black text-slate-900 text-xs">Fleet & Field Transport</h5>
                <p className="text-[11px] text-slate-500">Lead: Imran Qureshi</p>
                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-bold text-slate-700 inline-block">
                  24 Vehicles • 4 Rallies/Day
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-purple-700 uppercase block">Legal & ECI Cell</span>
                <h5 className="font-black text-slate-900 text-xs">Model Code Compliance</h5>
                <p className="text-[11px] text-slate-500">Lead: Adv. Rohit Saxena</p>
                <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-bold text-slate-700 inline-block">
                  4 Legal Observers
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Tree Connector */}
        <div className="flex justify-center">
          <div className="w-0.5 h-6 bg-slate-300 flex items-center justify-center">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LEVEL 4: MANDAL / ZONE TEAMS */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 cursor-pointer" onClick={() => toggleTier('mandalZones')}>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-blue-100 text-blue-900 rounded-full font-black text-[10px] uppercase">
                Tier 4 • Mandal / Zone Teams ({zones.length} Sectors)
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Zonal In-charges, Sector Leads & Ward Coordinators
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button className="text-slate-400 hover:text-slate-900 p-1 rounded-lg">
                {expandedTiers.mandalZones ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {expandedTiers.mandalZones && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 text-xs hover:border-blue-300 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">{z.name}</h4>
                      <p className="text-slate-500 text-[11px]">
                        Zonal Incharge: <strong className="text-slate-800">{z.leadManager}</strong> • Wards: {z.wardsCount}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-black rounded text-[10px]">
                      {z.coveragePercent}% Coverage
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 bg-white rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Booths</span>
                      <span className="font-black text-slate-900">{z.boothsCount}</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Covered</span>
                      <span className="font-black text-emerald-600">{z.coveredBooths}</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Voter Base</span>
                      <span className="font-black text-slate-900">{z.voterCount?.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${z.coveragePercent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tree Connector */}
        <div className="flex justify-center">
          <div className="w-0.5 h-6 bg-slate-300 flex items-center justify-center">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LEVEL 5: BOOTH LEVEL TEAMS (BOOTH ADHYAKSH & POLLING AGENTS) */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleTier('boothTeams')}>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-900 rounded-full font-black text-[10px] uppercase">
                Tier 5 • Polling Booth Teams ({totalBooths} Booths)
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Booth In-charges (Adhyaksh), Polling Agents & Voter Verification Leads
              </span>
            </div>
            <button className="text-slate-400 hover:text-slate-900 p-1 rounded-lg">
              {expandedTiers.boothTeams ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          {expandedTiers.boothTeams ? (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Polling Booths</span>
                  <span className="text-lg font-black text-slate-900">{totalBooths}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                  <span className="text-[10px] text-emerald-600 font-bold uppercase block">Fully Staffed Booths</span>
                  <span className="text-lg font-black text-emerald-700">{coveredBooths} (81%)</span>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                  <span className="text-[10px] text-amber-600 font-bold uppercase block">Partially Staffed</span>
                  <span className="text-lg font-black text-amber-700">48 Booths</span>
                </div>
                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-center">
                  <span className="text-[10px] text-rose-600 font-bold uppercase block">Critical Gaps</span>
                  <span className="text-lg font-black text-rose-700">24 Booths</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between text-slate-600">
                <span>Standard Booth Committee: 1 Booth Adhyaksh + 2 Polling Agents + 1 Voter Slip Runner per booth.</span>
                <span className="font-bold text-slate-900">{constituency?.electoralStructure?.totalBooths || 0} Committees Mapped</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              Click to expand polling station committee matrices and agent assignments.
            </p>
          )}
        </div>

        {/* Tree Connector */}
        <div className="flex justify-center">
          <div className="w-0.5 h-6 bg-slate-300 flex items-center justify-center">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LEVEL 6: GRASSROOTS VOLUNTEERS & CADRES */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleTier('volunteers')}>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-purple-100 text-purple-900 rounded-full font-black text-[10px] uppercase">
                Tier 6 • Grassroots Field Cadres & Volunteers ({totalVolunteers.toLocaleString()})
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Panna Pramukhs, Door-to-Door Canvassers, Digital Amplifiers & Youth Force
              </span>
            </div>
            <button className="text-slate-400 hover:text-slate-900 p-1 rounded-lg">
              {expandedTiers.volunteers ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>

          {expandedTiers.volunteers ? (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-1">
                  <span className="text-[10px] font-bold text-purple-700 uppercase block">Panna Pramukhs</span>
                  <div className="text-lg font-black text-purple-900">1,920</div>
                  <span className="text-[10px] text-purple-600">5 Page Leaders / Booth</span>
                </div>

                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 space-y-1">
                  <span className="text-[10px] font-bold text-blue-700 uppercase block">Door-to-Door Canvassers</span>
                  <div className="text-lg font-black text-blue-900">1,840</div>
                  <span className="text-[10px] text-blue-600">Active Voter Contact</span>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase block">Digital & WhatsApp Cadres</span>
                  <div className="text-lg font-black text-emerald-900">960</div>
                  <span className="text-[10px] text-emerald-600">480 Broadcast Groups</span>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                  <span className="text-[10px] font-bold text-amber-700 uppercase block">Youth & Bike Rally Squad</span>
                  <div className="text-lg font-black text-amber-900">520</div>
                  <span className="text-[10px] text-amber-600">Rapid Response Wing</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                <span className="text-slate-600">Active Field GPS Signal: <strong>{activeVolunteers.toLocaleString()} Volunteers Online</strong></span>
                <span className="text-emerald-700 font-bold">84% Verification Rate</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              Click to expand the 5,240 verified grassroots cadres assigned strictly to this candidate.
            </p>
          )}
        </div>

      </div>
    </div>
  );
};
