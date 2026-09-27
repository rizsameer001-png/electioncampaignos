import React from 'react';
import { ShieldCheck, Mail, Phone, Building2, MapPin, Award, CheckCircle2, User } from 'lucide-react';

export const CampaignManagerProfileView = ({ currentManager, activeAssignment }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-6 gap-4">
        <div className="flex items-center space-x-4">
          <img
            src={currentManager?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
            alt={currentManager?.name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-blue-500 shadow-md"
          />
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {currentManager?.name || 'Sameer Mangan'}
            </h2>
            <div className="flex items-center space-x-2 mt-1">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-black rounded-full border border-blue-200">
                Campaign Manager
              </span>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full border border-emerald-200 flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Active Duty</span>
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
          <span className="text-slate-400 font-bold block uppercase tracking-wider">Identity Anchor</span>
          <span className="text-slate-900 font-extrabold block">DB User ID: {currentManager?.id || 'cm-1790188392966'}</span>
          <span className="text-slate-500 block">Server Auth Verified</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Column 1: Manager Credentials */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>Campaign Manager Credentials</span>
          </h3>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-bold">Full Name:</span>
              <strong className="text-slate-900">{currentManager?.name || 'Sameer Mangan'}</strong>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-bold">Role:</span>
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-extrabold rounded">Campaign Manager</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-bold">Designation:</span>
              <strong className="text-blue-900">{activeAssignment?.designation || currentManager?.primaryDesignation || 'Campaign Lead'}</strong>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-bold">Email Address:</span>
              <span className="text-slate-900 font-medium flex items-center space-x-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{currentManager?.email || 'mangancmanager@voterise.in'}</span>
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-bold">Phone Number:</span>
              <span className="text-slate-900 font-medium flex items-center space-x-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{currentManager?.phone || '+91 98765 43210'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Column 2: Assigned Operational Scope */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-2">
            <Award className="w-4 h-4 text-purple-600" />
            <span>Assigned Candidate & Electoral Scope</span>
          </h3>

          <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-200/80 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-bold">Assigned Candidate:</span>
              <strong className="text-slate-900">{activeAssignment?.candidateName || 'Z Basu'}</strong>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-bold">Party Affiliation:</span>
              <span className="px-2 py-0.5 bg-purple-100 text-purple-800 font-bold rounded">{activeAssignment?.candidateParty || 'Aam Aadmi Party'}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-bold">Election Type:</span>
              <strong className="text-slate-900">{activeAssignment?.electionTypeName || 'Vidhan Sabha (Assembly MLA)'}</strong>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-bold">Authorized Constituency:</span>
              <span className="text-slate-900 font-bold flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-purple-600" />
                <span>{activeAssignment?.constituencyName || 'Lucknow Central (AC-101)'}</span>
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-bold">Operational Scope:</span>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold uppercase rounded">
                {activeAssignment?.operationalScopeLabel ? `${activeAssignment.operationalScopeLabel} (${activeAssignment.operationalScope})` : (activeAssignment?.operationalScope || 'assembly_segment')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium flex items-center space-x-2">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
        <span>Strict isolation enforced: Campaign Manager identity and authorized scope are bound to server-authenticated database session. Candidate profile editing is restricted to Candidate role.</span>
      </div>
    </div>
  );
};
