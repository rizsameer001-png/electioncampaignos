import React, { useState, useEffect } from 'react';
import {
  Users,
  Building,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Search,
  Filter,
  UserCheck,
  Radio,
  Clock,
  Sparkles,
  Layers,
  ShieldCheck,
  Lock,
  Navigation
} from 'lucide-react';
import { CandidateTeamHierarchy } from './CandidateTeamHierarchy.jsx';
import VolunteerGpsTrackingModule from '../gps/VolunteerGpsTrackingModule.jsx';

export const CandidateVolunteersTab = ({
  candidate,
  constituency,
  managers = [],
  onAssignManager,
  onOpenCreateTask
}) => {
  const [activeSubView, setActiveSubView] = useState('hierarchy'); // 'hierarchy', 'boothMatrix', 'gpsTracking'
  const [selectedZone, setSelectedZone] = useState('all');
  const [searchBooth, setSearchBooth] = useState('');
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

  const totalVolunteers = liveVolunteers.length;
  const activeVolunteers = liveVolunteers.filter(v => ['active', 'approved', 'available'].includes((v.status || '').toLowerCase())).length;
  const inactiveVolunteers = totalVolunteers - activeVolunteers;
  const totalManagersCount = managers.length;
  const boothVolunteers = liveVolunteers.filter(v => v.role === 'booth_incharge' || (v.designation || '').toLowerCase().includes('booth')).length;

  const totalBooths = Number(constituency?.electoralStructure?.totalBooths) || 0;
  const coveredBooths = Number(constituency?.electoralStructure?.coveredBooths) || boothVolunteers;
  const partialBooths = Number(constituency?.electoralStructure?.partiallyCoveredBooths) || 0;
  const uncoveredBooths = Math.max(0, totalBooths - coveredBooths);
  const coveragePercent = totalBooths > 0 ? Math.min(100, Math.round((coveredBooths / totalBooths) * 100)) : 0;

  const zones = constituency?.electoralStructure?.zones || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200" id="candidate-volunteers-root">
      {/* Sub-View Navigation Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => setActiveSubView('hierarchy')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
              activeSubView === 'hierarchy'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Team Hierarchy Tree (6 Tiers)</span>
          </button>

          <button
            onClick={() => setActiveSubView('boothMatrix')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
              activeSubView === 'boothMatrix'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Booth Coverage & Zone Matrix</span>
          </button>

          <button
            onClick={() => setActiveSubView('gpsTracking')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
              activeSubView === 'gpsTracking'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Navigation className="w-3.5 h-3.5 text-blue-500" />
            <span>Real-Time Volunteer GPS Tracking</span>
          </button>
        </div>

        <div className="flex items-center space-x-2 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-[11px] font-bold">
          <Lock className="w-3 h-3 text-emerald-600" />
          <span>Strict Scoped Hierarchy • {candidate?.constituencyName}</span>
        </div>
      </div>

      {/* View 1: 6-Tier Hierarchy Tree */}
      {activeSubView === 'hierarchy' && (
        <CandidateTeamHierarchy
          candidate={candidate}
          constituency={constituency}
          managers={managers}
          onAssignManager={onAssignManager}
          onOpenCreateTask={onOpenCreateTask}
        />
      )}

      {/* View 2: Booth Coverage & Zone Matrix */}
      {activeSubView === 'boothMatrix' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900 flex items-center space-x-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <span>Volunteer Force & Booth Deployment Matrix</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Grassroots volunteer readiness, coverage density, and zone/booth hierarchy for {candidate?.name}
                </p>
              </div>

              <div className="flex items-center space-x-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
                <div className="px-3 text-center">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Force</span>
                  <span className="text-base font-black text-slate-900">{totalVolunteers.toLocaleString()}</span>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div className="px-3 text-center">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">
                    Active ({totalVolunteers > 0 ? Math.round((activeVolunteers / totalVolunteers) * 100) : 0}%)
                  </span>
                  <span className="text-base font-black text-emerald-600">{activeVolunteers.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Volunteer Strength & Booth Coverage Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Booth Volunteers</span>
              <div className="text-2xl font-black text-blue-600">{boothVolunteers.toLocaleString()}</div>
              <span className="text-[11px] text-slate-500 font-medium">Stationed across {totalBooths.toLocaleString()} Polling Booths</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Fully Covered Booths</span>
              <div className="text-2xl font-black text-emerald-600">{coveredBooths}</div>
              <span className="text-[11px] text-emerald-600 font-bold">{coveragePercent}% of Total Booths</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Partially Covered</span>
              <div className="text-2xl font-black text-amber-600">{partialBooths}</div>
              <span className="text-[11px] text-slate-500 font-medium">1-2 Agents Assigned</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Uncovered (Critical Gap)</span>
              <div className="text-2xl font-black text-rose-600">{uncoveredBooths}</div>
              <span className="text-[11px] text-rose-600 font-bold">Requires Immediate Onboarding</span>
            </div>
          </div>

          {/* Hierarchical Drilldown: Constituency -> Zone -> Ward -> Booth */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Zone-Wise Volunteer Deployment & Booth Coverage</h3>
                <p className="text-xs text-slate-500">Drill down into operational sectors and responsible managers</p>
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
              {(selectedZone === 'all' ? zones : zones.filter((z) => z.id === selectedZone)).map((zone) => (
                <div
                  key={zone.id}
                  className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs hover:border-blue-300 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-black text-slate-900 text-sm">{zone.name}</h4>
                      <p className="text-slate-500 text-[11px]">
                        Zonal Lead: <strong>{zone.leadManager}</strong> • Wards: {zone.wardsCount}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-black rounded-lg text-xs">
                      {zone.coveragePercent}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Total Booths</span>
                      <span className="font-black text-slate-900">{zone.boothsCount}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Covered</span>
                      <span className="font-black text-emerald-600">{zone.coveredBooths}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase">Gaps</span>
                      <span className="font-black text-rose-600">{zone.boothsCount - zone.coveredBooths}</span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{ width: `${zone.coveragePercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Voter Base: {zone.voterCount?.toLocaleString()}</span>
                    <span className="text-blue-600 font-bold">120+ Active Volunteers</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* View 3: Real-Time Volunteer GPS Tracking */}
      {activeSubView === 'gpsTracking' && (
        <div className="pt-2">
          <VolunteerGpsTrackingModule />
        </div>
      )}
    </div>
  );
};
