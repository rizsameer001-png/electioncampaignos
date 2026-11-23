import React from 'react';
import { resolvePartyName, resolveConstituencyName } from '../../services/candidateDashboardService.js';
import {
  ShieldCheck,
  CheckCircle2,
  Calendar,
  MapPin,
  Vote,
  Flag,
  Sparkles,
  Clock,
  ExternalLink,
  ChevronRight,
  Flame,
  Building,
  Landmark,
  Layers,
  UserCheck
} from 'lucide-react';

export const CandidateIdentityHeader = ({
  candidate,
  constituency,
  onNavigateTab,
  onOpenProfileModal,
  lastUpdated
}) => {
  if (!candidate) return null;

  // Calculate days remaining to polling using Asia/Kolkata; never invent a fallback date/day count
  const getDaysToPolling = (targetDateStr) => {
    if (!targetDateStr) return { days: null, dateFormatted: 'Schedule Pending' };
    try {
      const m = String(targetDateStr).trim().match(/^(\d{4}-\d{2}-\d{2})/);
      const targetMs = m ? Date.parse(`${m[1]}T00:00:00+05:30`) : Date.parse(targetDateStr);
      if (!Number.isFinite(targetMs)) {
        return { days: null, dateFormatted: 'Schedule Pending' };
      }
      const diffTime = targetMs - Date.now();
      const diffDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      const formatted = new Date(targetMs).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      return { days: diffDays, dateFormatted: formatted === 'Invalid Date' ? 'Schedule Pending' : formatted };
    } catch {
      return { days: null, dateFormatted: 'Schedule Pending' };
    }
  };

  const countdown = getDaysToPolling(candidate.pollingDate);

  // Format election type label and icon
  const getElectionTypeMeta = (type) => {
    const cleanType = String(type || '').toLowerCase();
    if (cleanType.includes('lok_sabha') || cleanType.includes('parliament') || cleanType.includes('lok')) {
      return {
        label: 'Lok Sabha',
        fullLabel: 'Parliamentary (Lok Sabha)',
        icon: Landmark,
        scopeBadge: 'Parliamentary Constituency'
      };
    }
    if (cleanType.includes('assembly') || cleanType.includes('vidhan_sabha') || cleanType.includes('vidhan')) {
      return {
        label: 'Vidhan Sabha',
        fullLabel: 'Assembly (Vidhan Sabha)',
        icon: Building,
        scopeBadge: 'Assembly Constituency'
      };
    }
    if (cleanType.includes('municipal') || cleanType.includes('ward') || cleanType.includes('mc')) {
      return {
        label: 'Municipal / Ward',
        fullLabel: 'Municipal Corporation (Ward)',
        icon: Layers,
        scopeBadge: 'Municipal Ward'
      };
    }
    if (cleanType.includes('panchayat') || cleanType.includes('zilla') || cleanType.includes('gram')) {
      return {
        label: 'Panchayat / ZP',
        fullLabel: 'Panchayat / Zilla Parishad',
        icon: Vote,
        scopeBadge: 'Gram Panchayat & ZP Ward'
      };
    }
    return {
      label: candidate.electionTypeName || 'Election',
      fullLabel: candidate.electionTypeName || 'Electoral Candidate',
      icon: Vote,
      scopeBadge: 'Constituency'
    };
  };

  const electionMeta = getElectionTypeMeta(candidate.electionType);
  const ElectionIcon = electionMeta.icon;

  // Geographic scope formatting
  const getFormattedScope = () => {
    const etLower = String(candidate.electionType || '').toLowerCase();
    const isLokSabha = etLower.includes('lok_sabha') || etLower.includes('parliament') || etLower.includes('lok');
    const isMunicipal = etLower.includes('municipal') || etLower.includes('ward') || etLower.includes('mc');
    const isPanchayat = etLower.includes('panchayat') || etLower.includes('zilla') || etLower.includes('gram');

    const cleanState = (candidate.state && isNaN(candidate.state) && !/^\d+$/.test(String(candidate.state).trim())) ? candidate.state : 'Uttar Pradesh';
    const cleanConst = resolveConstituencyName(candidate.parliamentaryConstituency || candidate.constituencyName || candidate.assemblyConstituency, candidate.electionType);

    if (isLokSabha) {
      return `${cleanState} • ${resolveConstituencyName(candidate.parliamentaryConstituency || cleanConst, 'parliamentary')}`;
    }
    if (isMunicipal) {
      return `${cleanState} • ${candidate.municipalBody || 'Municipal Corp.'} • ${candidate.ward || cleanConst}`;
    }
    if (isPanchayat) {
      return `${cleanState} • ${candidate.district || ''} • ${candidate.zillaParishadWard || candidate.gramPanchayat || cleanConst}`;
    }
    return `${cleanState} • ${resolveConstituencyName(candidate.assemblyConstituency || cleanConst, 'assembly')}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden relative transition-all">
      {/* Subtle Warm Saffron Top Border Accent */}
      <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />

      {/* Main Header Content Surface */}
      <div className="p-4 sm:p-6 bg-gradient-to-b from-amber-50/20 via-white to-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Left Block: Candidate Photo + Detailed Identity */}
          <div className="flex items-start sm:items-center gap-4">
            {/* Candidate Photo */}
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ring-2 ring-amber-500/30 p-0.5 bg-white shadow-sm overflow-hidden flex items-center justify-center">
                {candidate.profilePhotoUrl ? (
                  <img
                    src={candidate.profilePhotoUrl}
                    alt={candidate.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-black text-2xl rounded-xl">
                    {candidate.name?.charAt(0) || 'C'}
                  </div>
                )}
              </div>

              {/* Status Verification Badge */}
              <div
                className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full ring-2 ring-white shadow-xs"
                title="Approved & ECI Verified Candidate"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Candidate Metadata */}
            <div className="space-y-1.5 min-w-0">
              {/* Primary Name and Approval Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight capitalize">
                  {candidate.name}
                </h1>

                {/* Designation Badge */}
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-50 border border-amber-200 text-amber-900">
                  <UserCheck className="w-3 h-3 mr-1 text-amber-600" />
                  Candidate
                </span>

                {/* Approval Status Badge */}
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                  {candidate.approvalStatus || 'Approved'}
                </span>
              </div>

              {/* Identity Subtitle: Candidate • Election Type • Party */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600">
                <span className="text-slate-900 font-bold">Candidate</span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center text-slate-700">
                  <ElectionIcon className="w-3.5 h-3.5 mr-1 text-amber-600" />
                  {electionMeta.label}
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center font-bold text-amber-700 bg-amber-50/80 px-1.5 py-0.5 rounded border border-amber-200/60">
                  {resolvePartyName(candidate.party || candidate.partyShort)}
                </span>

                {(candidate.symbolUrl || candidate.partySymbolUrl || candidate.symbolName || candidate.symbol) && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center space-x-1.5 font-bold text-blue-800 bg-blue-50/90 px-2 py-0.5 rounded border border-blue-200/70 text-xs">
                      {(candidate.symbolUrl || candidate.partySymbolUrl) ? (
                        <img
                          src={candidate.symbolUrl || candidate.partySymbolUrl}
                          alt={candidate.symbolName || candidate.symbol || 'Symbol'}
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 object-contain rounded bg-white p-0.5 border border-slate-200 inline-block"
                        />
                      ) : (
                        <Vote className="w-3.5 h-3.5 text-blue-600 inline-block" />
                      )}
                      <span>Symbol: {candidate.symbolName || candidate.symbol || (candidate.isIndependent ? 'Independent Free Symbol' : 'Party Official')}</span>
                    </span>
                  </>
                )}
              </div>

              {/* Geographic Scope Line */}
              <div className="flex items-center text-xs font-medium text-slate-500">
                <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                <span className="truncate font-semibold text-slate-700">
                  {getFormattedScope()}
                </span>
              </div>
            </div>
          </div>

          {/* Right Block: Campaign Status & Polling Countdown */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            {/* Campaign Active Status Card */}
            <div className="flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                  Campaign Status
                </p>
                <p className="text-xs sm:text-sm font-black text-slate-900 mt-0.5">
                  Campaign: {candidate.campaignStatus || 'Active'}
                </p>
              </div>
            </div>

            {/* Polling Countdown Banner */}
            <div className="flex items-center space-x-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/70 text-slate-800">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-700 shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-baseline space-x-1">
                  <span className="text-base sm:text-lg font-black text-amber-950">
                    {countdown.days !== null ? `${countdown.days} Days` : 'Pending'}
                  </span>
                  {countdown.days !== null && (
                    <span className="text-[11px] font-bold text-amber-800">to Polling</span>
                  )}
                </div>
                <p className="text-[10px] font-semibold text-amber-700">
                  Voting: {countdown.dateFormatted}
                </p>
              </div>
            </div>

            {/* Quick Profile / Settings Action */}
            {onOpenProfileModal && (
              <button
                type="button"
                onClick={onOpenProfileModal}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors shrink-0 shadow-2xs hover:border-amber-400"
                title="View & Edit Candidate Profile"
              >
                Profile & Bio
              </button>
            )}
          </div>
        </div>

        {/* Optional Slogan Banner */}
        {candidate.slogan && (
          <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2 text-slate-600 italic truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">"{candidate.slogan}"</span>
            </div>

            {lastUpdated && (
              <span className="text-[11px] text-slate-400 font-medium shrink-0 hidden sm:inline">
                Live Data Synchronized • {lastUpdated}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
