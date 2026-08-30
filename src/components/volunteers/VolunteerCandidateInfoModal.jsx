// src/components/volunteers/VolunteerCandidateInfoModal.jsx

import React from 'react';
import {
  Vote,
  X,
  MapPin,
  Award,
  Sparkles,
  Phone,
  MessageSquare,
  FileText
} from 'lucide-react';

export const VolunteerCandidateInfoModal = ({
  candidate,
  isOpen,
  onClose
}) => {
  if (!isOpen || !candidate) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl">{candidate.partySymbol || '🧹'}</span>
            <div>
              <h3 className="text-base font-black text-slate-900">{candidate.name}</h3>
              <p className="text-xs text-slate-500 font-semibold">{candidate.title}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Card */}
        <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white p-5 rounded-2xl border border-emerald-800 space-y-3">
          <div className="flex items-center space-x-4">
            <img
              src={candidate.photo}
              alt={candidate.name}
              className="w-16 h-16 rounded-2xl object-cover ring-2 ring-emerald-400/40 shadow-md"
            />
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Official Nominee
              </span>
              <h4 className="text-lg font-black text-white mt-1">{candidate.name}</h4>
              <p className="text-xs text-emerald-300 font-bold">{candidate.partyFullName || 'Aam Aadmi Party'}</p>
            </div>
          </div>

          <div className="p-3 bg-white/10 rounded-xl text-xs text-slate-200 italic">
            "{candidate.slogan || 'Kaam Kiya Hai, Kaam Karenge'}"
          </div>
        </div>

        {/* Campaign Priorities */}
        <div className="space-y-2 text-xs">
          <strong className="text-slate-900 block">Candidate Key Commitments & Priorities:</strong>
          <p className="text-slate-600 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-200">
            {candidate.campaignSummary || 'Committed to 24x7 potable piped water, upgraded senior secondary school infrastructure, expanded mohalla clinics, and women safety streetlighting across Okhla.'}
          </p>
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Constituency: {candidate.constituency}</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
