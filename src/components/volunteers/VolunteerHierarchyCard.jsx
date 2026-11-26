// src/components/volunteers/VolunteerHierarchyCard.jsx

import React, { useState } from 'react';
import {
  Users,
  Shield,
  Phone,
  MessageSquare,
  MapPin,
  Vote,
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  ArrowDown
} from 'lucide-react';

const HierarchyAvatar = ({ src, name, className = 'w-12 h-12 rounded-xl', ringClass = '', isMe = false }) => {
  const [hasError, setHasError] = useState(false);

  const getInitials = (n) => {
    if (!n) return '?';
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  };

  const imageSrc = src && String(src).trim();

  if (imageSrc && !hasError) {
    return (
      <img
        src={imageSrc}
        alt={name || 'Profile'}
        onError={() => setHasError(true)}
        className={`${className} object-cover ${ringClass}`}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center font-black select-none ${ringClass} ${
        isMe
          ? 'bg-blue-800 text-white shadow-inner'
          : 'bg-slate-200 text-slate-800 border border-slate-300'
      }`}
      title={name || 'Profile'}
    >
      <span className="text-xs font-black tracking-wider">{getInitials(name)}</span>
    </div>
  );
};

export const VolunteerHierarchyCard = ({ profile = {}, onOpenCandidateModal }) => {
  const [isHierarchyExpanded, setIsHierarchyExpanded] = useState(true);
  const [selectedLeader, setSelectedLeader] = useState(null);

  const safeProfile = profile || {};
  const candidate = safeProfile.candidate || {};
  const reportingManager = safeProfile.reportingManager || {};
  const reportingHierarchy = safeProfile.reportingHierarchy || [];

  return (
    <div className="space-y-4">
      {/* Top 3 Cards Grid: Candidate + Reporting Manager + Geographic Scope */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* CARD 1: My Candidate */}
        <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white p-5 rounded-2xl border border-emerald-800 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
          
          <div className="space-y-3 relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                My Candidate
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white/10 text-white flex items-center space-x-1">
                {candidate.partySymbol && <span>{candidate.partySymbol}</span>}
                <span>{candidate.party || 'Campaign'}</span>
              </span>
            </div>

            <div className="flex items-center space-x-3">
              <HierarchyAvatar
                src={candidate.photo || candidate.avatar}
                name={candidate.name || 'Candidate'}
                className="w-12 h-12 rounded-xl"
                ringClass="ring-2 ring-emerald-400/40 shadow-xs"
              />
              <div>
                <h3 className="text-base font-black text-white">{candidate.name || 'Not assigned'}</h3>
                <p className="text-xs text-emerald-300 font-semibold">{candidate.title || 'Assembly Nominee'}</p>
                <p className="text-[11px] text-slate-300 flex items-center space-x-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-emerald-400" />
                  <span>{candidate.constituency || safeProfile.constituency || 'Not assigned'}</span>
                </p>
              </div>
            </div>

            {candidate.slogan && (
              <p className="text-[11px] text-emerald-100/80 italic line-clamp-2">
                "{candidate.slogan}"
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs mt-2 relative z-10">
            <span className="text-[11px] text-slate-300">{safeProfile.campaign || 'Active Campaign'}</span>
            <button
              onClick={() => onOpenCandidateModal && onOpenCandidateModal(candidate)}
              className="text-xs font-bold text-emerald-300 hover:text-emerald-200 flex items-center space-x-1 transition-colors"
            >
              <span>View Campaign</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* CARD 2: My Reporting Manager */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              My Reporting Manager
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              ● Active on Ground
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <HierarchyAvatar
              src={reportingManager.avatar || reportingManager.photo}
              name={reportingManager.name || 'Manager'}
              className="w-12 h-12 rounded-xl"
              ringClass="ring-2 ring-blue-500/20 shadow-2xs"
            />
            <div>
              <h3 className="text-base font-black text-slate-900">{reportingManager.name || 'Not assigned'}</h3>
              <p className="text-xs font-bold text-blue-700">{reportingManager.role || 'Coordinator'}</p>
              <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-0.5">
                <MapPin className="w-3 h-3 text-slate-400" />
                <span>{reportingManager.location || safeProfile.ward || 'Not assigned'}</span>
              </p>
            </div>
          </div>

          <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 space-y-0.5">
            <p><strong>Reports to:</strong> {reportingManager.reportsTo || 'Campaign Head'}</p>
            <p><strong>Responsible for:</strong> {reportingManager.responsibleFor || 'Ground Canvassing Operations'}</p>
          </div>

          {/* Quick Contact Bar */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={`tel:${reportingManager.phone || ''}`}
              className="py-1.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 border border-blue-200 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <a
              href={`https://wa.me/${(reportingManager.whatsapp || reportingManager.phone || '').toString().replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 border border-emerald-200 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* CARD 3: My Campaign Assignment */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
              My Assignment Scope
            </span>
            <span className="text-xs font-extrabold text-slate-800">
              {safeProfile.campaign || `${safeProfile.constituency || 'Constituency'} Campaign`}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500 font-medium">🗳️ Election:</span>
              <span className="font-bold text-slate-900">{safeProfile.electionType || 'Assembly Election'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500 font-medium">👤 Candidate:</span>
              <span className="font-bold text-emerald-700">
                {candidate.name ? `${candidate.name}${candidate.party ? ` (${candidate.party})` : ''}` : 'Not assigned'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500 font-medium">🏛️ Constituency:</span>
              <span className="font-bold text-slate-900">{safeProfile.constituency || 'Not assigned'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500 font-medium">📍 Ward:</span>
              <span className="font-bold text-slate-900">{safeProfile.ward || 'Not assigned'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500 font-medium">🏠 Booth:</span>
              <span className="font-extrabold text-blue-700">
                {safeProfile.booth || 'Not assigned'}{safeProfile.boothTeamSize ? ` (${safeProfile.boothTeamSize} Vol.)` : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* COMPLETE OPERATIONAL REPORTING HIERARCHY FLOWCHART */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-600 text-white rounded-xl shadow-2xs">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                My Reporting & Leadership Hierarchy
              </h3>
              <p className="text-xs text-slate-500">
                Direct chain of command from Assembly Candidate down to your Booth field assignment
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsHierarchyExpanded(!isHierarchyExpanded)}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 self-start sm:self-auto bg-blue-50 px-3 py-1 rounded-lg border border-blue-100"
          >
            <span>{isHierarchyExpanded ? 'Collapse Hierarchy' : 'Expand Flowchart'}</span>
            {isHierarchyExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isHierarchyExpanded && (
          <div className="pt-2">
            {/* Flowchart Diagram */}
            <div className="flex flex-col items-center space-y-2 max-w-2xl mx-auto">
              {reportingHierarchy.map((item, index) => {
                const isLast = index === reportingHierarchy.length - 1;
                const isDirect = item.isDirectManager;
                const isMe = item.isCurrent;

                return (
                  <React.Fragment key={item.level}>
                    {/* Node Card */}
                    <div
                      onClick={() => setSelectedLeader(item)}
                      className={`w-full p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isMe
                          ? 'bg-blue-600 text-white border-blue-700 shadow-md ring-2 ring-blue-400/50'
                          : isDirect
                          ? 'bg-amber-50/90 border-amber-300 text-slate-900 shadow-xs hover:border-amber-400'
                          : 'bg-slate-50/70 border-slate-200 text-slate-900 hover:bg-slate-100/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-3.5">
                        <div className="relative">
                          <HierarchyAvatar
                            src={item.avatar || item.photo}
                            name={item.name}
                            className="w-11 h-11 rounded-xl"
                            ringClass={isMe ? 'ring-2 ring-white/60' : 'ring-1 ring-slate-200'}
                            isMe={isMe}
                          />
                          {isDirect && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-500 rounded-full border-2 border-white" title="Direct Reporting Manager" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                isMe
                                  ? 'bg-white/20 text-white'
                                  : isDirect
                                  ? 'bg-amber-200/70 text-amber-900 font-bold'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {item.level}
                            </span>
                            {isDirect && (
                              <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                                Direct Boss
                              </span>
                            )}
                            {item.partySymbol && (
                              <span className="text-xs">{item.partySymbol}</span>
                            )}
                          </div>

                          <h4 className={`text-sm font-black mt-0.5 ${isMe ? 'text-white' : 'text-slate-900'}`}>
                            {item.name}
                          </h4>
                          <p className={`text-xs ${isMe ? 'text-blue-100' : 'text-slate-600'}`}>
                            {item.title} • <span className="font-semibold">{item.location}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {item.phone && (
                          <a
                            href={`tel:${item.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className={`p-2 rounded-xl transition-colors ${
                              isMe
                                ? 'bg-white/20 hover:bg-white/30 text-white'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                            title="Call Contact"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <span className={`text-xs font-bold ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                          ℹ️
                        </span>
                      </div>
                    </div>

                    {/* Downward Connector Arrow */}
                    {!isLast && (
                      <div className="flex flex-col items-center my-0.5">
                        <div className="w-0.5 h-3 bg-slate-300" />
                        <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Selected Leader Modal / Drawer if clicked */}
            {selectedLeader && (
              <div className="mt-4 p-4 rounded-xl bg-slate-900 text-white text-xs space-y-2 border border-slate-800 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-blue-400 uppercase tracking-wider">
                    {selectedLeader.level} — Role Details
                  </span>
                  <button
                    onClick={() => setSelectedLeader(null)}
                    className="text-slate-400 hover:text-white font-bold"
                  >
                    ✕ Close
                  </button>
                </div>
                <div className="flex items-center space-x-3 pt-1">
                  <HierarchyAvatar
                    src={selectedLeader.avatar || selectedLeader.photo}
                    name={selectedLeader.name}
                    className="w-10 h-10 rounded-xl"
                    ringClass="ring-1 ring-slate-700"
                  />
                  <div>
                    <h5 className="text-sm font-bold text-white">{selectedLeader.name}</h5>
                    <p className="text-slate-300">{selectedLeader.title} • {selectedLeader.location}</p>
                    <p className="text-slate-400 text-[11px]">Responsibility: {selectedLeader.responsibility}</p>
                  </div>
                </div>
                {selectedLeader.phone && (
                  <div className="flex items-center space-x-3 pt-2 border-t border-slate-800">
                    <a
                      href={`tel:${selectedLeader.phone}`}
                      className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700"
                    >
                      Call {selectedLeader.phone}
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
