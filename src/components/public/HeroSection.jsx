import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Vote,
  ShieldCheck,
  Zap,
  Users,
  Target,
  FileText,
  BarChart3,
  Globe2,
  CheckCircle2,
  Upload
} from 'lucide-react';
import { CandidateOnboardingForm } from './CandidateOnboardingForm.jsx';

export function HeroSection({
  onOpenOnboarding,
  onCalculateReadiness,
  activeHeroPreset
}) {
  const [heroElectionType, setHeroElectionType] = useState('Assembly');
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState('War Room');

  const electionTypeDetails = {
    'Assembly': {
      title: 'Vidhan Sabha (State Assembly)',
      voters: '200,000 - 350,000 Voters',
      booths: '200 - 350 Polling Booths',
      description: 'Micro-booth targeting, local caste dynamics, ward leader coordination, and real-time voter turnout prediction.',
      badge: '🏛️ State Constituency'
    },
    'Lok Sabha': {
      title: 'Lok Sabha (Parliamentary)',
      voters: '1.5M - 2.2M Voters',
      booths: '1,500 - 2,200 Polling Booths',
      description: 'Multi-Assembly coordination, high-impact media AI monitoring, regional speeches in local dialects, and central war room.',
      badge: '🇮🇳 National Parliament'
    },
    'Municipal': {
      title: 'Municipal Corporation (Nagar Nigam / Ward)',
      voters: '20,000 - 80,000 Voters',
      booths: '25 - 90 Polling Booths',
      description: 'Hyper-local civic issue mapping, doorstep campaign routing, WhatsApp group automation, and society leader targeting.',
      badge: '🏙️ Urban Local Body'
    },
    'Panchayat': {
      title: 'Panchayat & Zilla Parishad',
      voters: '5,000 - 30,000 Voters',
      booths: '10 - 35 Polling Booths',
      description: 'Village-level influencer mapping, audio broadcast in local dialects, candidate rally planning, and scheme beneficiary tracking.',
      badge: '🌾 Rural Governance'
    },
    'MLC': {
      title: 'MLC & Legislative Council',
      voters: 'Graduates / Teachers / Local Bodies',
      booths: 'Specialized Voter Lists',
      description: 'Direct candidate profile tracking, verified voter list engagement, professional outreach campaigns, and letterhead generators.',
      badge: '📜 Upper House Council'
    }
  };

  const currentTypeInfo = electionTypeDetails[heroElectionType] || electionTypeDetails['Assembly'];

  const handleCtaClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (onOpenOnboarding) {
      onOpenOnboarding(heroElectionType, selectedTier);
    } else {
      setShowOnboardingModal(true);
    }
  };

  return (
    <div className="relative overflow-hidden font-sans">
      {/* ======================================================================== */}
      {/* TRI-COLOR GRADIENT HERO CANVAS (SAFFRON, DEEP BLUE, CLEAN WHITE)         */}
      {/* ======================================================================== */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 bg-gradient-to-br from-amber-50 via-white to-blue-50/90 border-b border-slate-200 shadow-xs">
        
        {/* Background Atmospheric Tri-color Orbs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-r from-amber-400/20 via-white to-blue-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -top-10 -left-10 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/4 -right-10 w-96 h-96 bg-blue-700/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

        {/* Subtle Geometric Flag Ribbon Motif */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-orange-500 via-white to-blue-700 shadow-sm" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-8">
          
          {/* SAFFRON-BLUE HYBRID BADGE */}
          <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/90 border-2 border-amber-400/70 text-slate-900 text-xs font-black shadow-md backdrop-blur-md hover:scale-105 transition-all">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
            </span>
            <span className="bg-gradient-to-r from-orange-600 via-indigo-900 to-blue-700 bg-clip-text text-transparent uppercase tracking-wider">
              {activeHeroPreset?.badge || '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-extrabold border border-blue-200">
              ECI COMPLIANT
            </span>
          </div>

          {/* MAIN VALUE PROPOSITION HEADLINE */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-slate-900 tracking-tight leading-tight max-w-5xl mx-auto">
            {activeHeroPreset?.title ? activeHeroPreset.title : (
              <>
                Win Elections with <span className="bg-gradient-to-r from-orange-600 via-indigo-800 to-blue-700 bg-clip-text text-transparent">Data Intelligence</span> & Real-Time AI War Room
              </>
            )}
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-700 max-w-3xl mx-auto font-medium leading-relaxed">
            {activeHeroPreset?.subheadline || 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, localized rally speech generators in 12 Indian regional languages, and GPS volunteer coordination.'}
          </p>

          {/* Uploaded Banner Graphic Image Asset Display */}
          {activeHeroPreset?.bannerImage && (
            <div className="max-w-3xl mx-auto my-4 overflow-hidden rounded-3xl border-2 border-orange-300 shadow-2xl bg-slate-900/90 p-2 relative group">
              <img
                src={activeHeroPreset.bannerImage}
                alt="Campaign Hero Graphic"
                className="w-full max-h-80 object-cover rounded-2xl transition-transform duration-500 group-hover:scale-102"
              />
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-[11px] font-bold border border-white/20">
                ⚡ Feature Banner Asset
              </div>
            </div>
          )}

          {/* TARGET ELECTION SELECTOR CARD WITH TRI-COLOR HIGHLIGHTS */}
          <div className="max-w-2xl mx-auto bg-white/95 p-5 sm:p-6 rounded-3xl border-2 border-orange-300 shadow-2xl backdrop-blur-md space-y-4 text-left relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <label className="text-xs font-black uppercase tracking-wider text-orange-700 flex items-center space-x-2">
                <Vote className="w-4 h-4 text-orange-600" />
                <span>Select Target Election Type:</span>
              </label>
              <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>AI Custom Proposal</span>
              </span>
            </div>

            <select
              value={heroElectionType}
              onChange={(e) => setHeroElectionType(e.target.value)}
              className="w-full p-3.5 bg-slate-50 border-2 border-slate-200 rounded-2xl text-slate-900 font-extrabold text-sm sm:text-base focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-hidden transition-all cursor-pointer shadow-xs"
            >
              <option value="Assembly">Vidhan Sabha (State Assembly)</option>
              <option value="Lok Sabha">Lok Sabha (Parliamentary)</option>
              <option value="Municipal">Municipal Corporation (Nagar Nigam / Ward)</option>
              <option value="Panchayat">Panchayat & Zilla Parishad</option>
              <option value="MLC">MLC & Legislative Council</option>
            </select>

            {/* Dynamic Info Box */}
            <div className="p-4 bg-gradient-to-r from-orange-50 via-white to-blue-50 rounded-2xl border border-orange-200 text-xs space-y-2">
              <div className="font-extrabold text-slate-900 flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <span className="text-lg">{currentTypeInfo.badge.slice(0, 2)}</span>
                  <span className="text-slate-900 text-sm">{currentTypeInfo.title}</span>
                </span>
                <span className="text-[10px] bg-orange-100 text-orange-900 font-bold px-2 py-0.5 rounded-md">
                  Target Match
                </span>
              </div>
              <p className="text-slate-700 font-medium leading-relaxed">
                {currentTypeInfo.description}
              </p>
              <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-800 shadow-2xs">
                  📊 Scale: {currentTypeInfo.voters}
                </span>
                <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-800 shadow-2xs">
                  📍 Booths: {currentTypeInfo.booths}
                </span>
              </div>
            </div>
          </div>

          {/* PRIMARY & SECONDARY CTA BUTTONS */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={handleCtaClick}
              className="w-full sm:w-auto px-9 py-4 bg-gradient-to-r from-orange-600 via-amber-600 to-blue-700 hover:from-orange-700 hover:to-blue-800 text-white font-black rounded-2xl text-base shadow-xl shadow-orange-500/20 transition-all transform hover:-translate-y-0.5 flex items-center justify-center space-x-3 cursor-pointer group"
            >
              <Sparkles className="w-5 h-5 text-amber-200 animate-spin-slow" />
              <span>{activeHeroPreset?.ctaText || 'Launch Candidate Onboarding Form'}</span>
              <ArrowRight className="w-5 h-5 text-amber-100 group-hover:translate-x-1 transition-transform" />
            </button>

            {onCalculateReadiness && (
              <button
                onClick={onCalculateReadiness}
                className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-50 text-slate-900 font-extrabold rounded-2xl text-base border-2 border-slate-200 shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <span>Calculate Campaign Readiness</span>
              </button>
            )}
          </div>

          {/* TRUST BADGES & BENEFIT HIGHLIGHTS */}
          <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 backdrop-blur-xs flex items-center space-x-3">
              <div className="p-2 bg-orange-100 text-orange-700 rounded-xl shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">Booth War Room</div>
                <div className="text-[10px] text-slate-500 font-medium">Captain-level mapping</div>
              </div>
            </div>

            <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 backdrop-blur-xs flex items-center space-x-3">
              <div className="p-2 bg-blue-100 text-blue-700 rounded-xl shrink-0">
                <Globe2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">12 Languages</div>
                <div className="text-[10px] text-slate-500 font-medium">Regional AI Speeches</div>
              </div>
            </div>

            <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 backdrop-blur-xs flex items-center space-x-3">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">ECI Compliant</div>
                <div className="text-[10px] text-slate-500 font-medium">Encrypted Voter Data</div>
              </div>
            </div>

            <div className="p-3.5 bg-white/80 rounded-2xl border border-slate-200/80 backdrop-blur-xs flex items-center space-x-3">
              <div className="p-2 bg-purple-100 text-purple-700 rounded-xl shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">GPS Volunteers</div>
                <div className="text-[10px] text-slate-500 font-medium">Real-time tracking</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================================== */}
      {/* CANDIDATE ONBOARDING POPUP MODAL (TRIGGERED DIRECTLY BY HERO CTA)         */}
      {/* ======================================================================== */}
      {showOnboardingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-6 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-2 sm:my-4 animate-in fade-in zoom-in-95">
            <CandidateOnboardingForm
              initialElectionType={heroElectionType}
              initialTier={selectedTier}
              onClose={() => setShowOnboardingModal(false)}
              onSuccess={(lead) => {
                alert(`Campaign Onboarding Request Registered! Lead ID: ${lead.id}. Our Political War Room team will contact you within 2 hours.`);
                setShowOnboardingModal(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default HeroSection;
