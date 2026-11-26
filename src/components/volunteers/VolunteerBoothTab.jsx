import React, { useState } from 'react';
import {
  MapPin,
  Users,
  CheckCircle2,
  Phone,
  MessageSquare,
  AlertTriangle,
  ClipboardList,
  Navigation,
  ShieldCheck
} from 'lucide-react';

const BoothLeadAvatar = ({ src, name }) => {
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
        alt={name || 'Booth In-Charge'}
        onError={() => setHasError(true)}
        className="w-12 h-12 rounded-xl object-cover ring-2 ring-blue-500/20 shadow-2xs"
      />
    );
  }

  return (
    <div
      className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-black ring-2 ring-blue-500/20 shadow-2xs select-none"
      title={name || 'Booth In-Charge'}
    >
      <span className="text-xs font-black tracking-wider">{getInitials(name)}</span>
    </div>
  );
};

export const VolunteerBoothTab = ({ booth = {}, profile = {} }) => {
  const safeBooth = booth || {};
  const safeProfile = profile || {};

  return (
    <div className="space-y-6">
      
      {/* Top Booth Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-emerald-100 text-emerald-700 rounded-2xl">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-black text-slate-900">
                  📍 {safeBooth.name || (safeBooth.boothNumber ? `Booth ${safeBooth.boothNumber}` : 'Assigned Booth')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Active On Ground
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {safeBooth.buildingName || safeBooth.name || 'Booth Facility'} • {safeProfile.ward || safeBooth.ward || safeBooth.area || 'Assigned Territory'}
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200 self-start sm:self-auto">
            <p className="font-semibold"><strong>Constituency:</strong> {safeProfile.constituency || 'Not assigned'}</p>
            <p className="text-slate-500 text-[11px]"><strong>Address:</strong> {safeBooth.address || safeBooth.buildingName || 'Not assigned'}</p>
          </div>
        </div>

        {/* 4 Core Booth Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-100">
            <span className="text-slate-500 font-bold uppercase text-[10px] block">Assigned Volunteers</span>
            <p className="text-2xl font-black text-blue-700 mt-1">{safeBooth.assignedVolunteers ?? 0}</p>
            <span className="text-[11px] text-blue-600 font-semibold">Field Cadre</span>
          </div>

          <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-100">
            <span className="text-slate-500 font-bold uppercase text-[10px] block">Today's Activity</span>
            <p className="text-2xl font-black text-emerald-700 mt-1">{safeBooth.todayActivity ?? 0}</p>
            <span className="text-[11px] text-emerald-600 font-semibold">Logged Actions</span>
          </div>

          <div className="bg-purple-50/70 p-3.5 rounded-xl border border-purple-100">
            <span className="text-slate-500 font-bold uppercase text-[10px] block">Surveys Completed</span>
            <p className="text-2xl font-black text-purple-700 mt-1">{safeBooth.surveysCompleted ?? 0}</p>
            <span className="text-[11px] text-purple-600 font-semibold">Voter Submissions</span>
          </div>

          <div className="bg-rose-50/70 p-3.5 rounded-xl border border-rose-100">
            <span className="text-slate-500 font-bold uppercase text-[10px] block">Issues Reported</span>
            <p className="text-2xl font-black text-rose-700 mt-1">{safeBooth.issuesReported ?? 0}</p>
            <span className="text-[11px] text-rose-600 font-semibold">Grievance Tickets</span>
          </div>
        </div>
      </div>

      {/* Booth Coordinator & Team Roster */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Booth Coordinator Direct Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Booth In-Charge
            </h3>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
              Lead Coordinator
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <BoothLeadAvatar
              src={booth.inCharge?.avatar || profile.reportingManager?.avatar}
              name={booth.inCharge?.name || profile.reportingManager?.name || 'In-Charge'}
            />
            <div>
              <h4 className="text-sm font-black text-slate-900">{booth.inCharge?.name || profile.reportingManager?.name || 'Not assigned'}</h4>
              <p className="text-xs text-blue-600 font-bold">{booth.inCharge?.role || profile.reportingManager?.role || 'Lead Coordinator'}</p>
              <p className="text-[11px] text-slate-500">{booth.inCharge?.phone || profile.reportingManager?.phone || 'Not assigned'}</p>
            </div>
          </div>

          <p className="text-xs text-slate-600 font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            Responsible for managing daily task delegation, voter slip verification, and booth agent readiness on election day.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={`tel:${profile.reportingManager?.phone || ''}`}
              className="py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 transition-colors shadow-2xs"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Lead</span>
            </a>
            <a
              href={`https://wa.me/${(profile.reportingManager?.phone || '').replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 transition-colors shadow-2xs"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Assigned Volunteers Roster */}
        <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>{safeBooth.name || 'Booth'} Volunteer Team ({safeBooth.teamMembers?.length || safeBooth.assignedVolunteers || 0} Assigned)</span>
              </h3>
              <p className="text-xs text-slate-500">Volunteers assigned to {safeBooth.name || 'this booth'} for ground canvassing</p>
            </div>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {(!safeBooth.teamMembers || safeBooth.teamMembers.length === 0) ? (
              <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No other volunteers currently registered for this booth.
              </div>
            ) : (
              safeBooth.teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-3 bg-slate-50/70 hover:bg-slate-100 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs transition-colors"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <strong className="text-slate-900 font-bold">{member.name}</strong>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-extrabold rounded-md text-[10px]">
                        {member.role || 'Volunteer'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">{member.phone || 'Not assigned'}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                      {member.status || 'Active'}
                    </span>
                    {member.phone && (
                      <a
                        href={`tel:${member.phone}`}
                        className="p-1.5 bg-white text-slate-700 hover:text-blue-600 rounded-lg border border-slate-200"
                        title="Call Volunteer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
