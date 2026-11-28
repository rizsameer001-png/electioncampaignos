import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowRight,
  Vote,
  ShieldCheck,
  Zap,
  Users,
  Target,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Radio,
  CheckCircle2,
  PhoneCall,
  Play
} from 'lucide-react';
import { CandidateOnboardingForm } from './CandidateOnboardingForm.jsx';
import { getOptimizedCloudinaryUrl } from '../../services/cloudinaryService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { DEFAULT_HERO_BANNERS } from '../../data/heroBannersData.js';

export function HeroSection({
  onOpenOnboarding,
  onCalculateReadiness,
  activeHeroPreset,
  heroPresets: propHeroPresets
}) {
  const { platformBranding } = useAuth ? useAuth() : { platformBranding: null };
  const [heroElectionType, setHeroElectionType] = useState('Assembly');
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState('War Room');
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  // Local state synced with localStorage / events
  const [syncedPresets, setSyncedPresets] = useState(() => {
    if (Array.isArray(propHeroPresets) && propHeroPresets.length > 0) {
      return propHeroPresets;
    }
    try {
      const saved = localStorage.getItem('campaign_os_hero_presets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_HERO_BANNERS;
  });

  useEffect(() => {
    if (Array.isArray(propHeroPresets) && propHeroPresets.length > 0) {
      setSyncedPresets(propHeroPresets);
    }
  }, [propHeroPresets]);

  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('campaign_os_hero_presets');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSyncedPresets(parsed);
          }
        }
      } catch (e) {}
    };

    window.addEventListener('campaign_os_hero_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('campaign_os_hero_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Compute dynamic slides from all enabled/active presets
  const slides = useMemo(() => {
    const sourceList = (Array.isArray(syncedPresets) && syncedPresets.length > 0)
      ? syncedPresets
      : DEFAULT_HERO_BANNERS;

    // Filter banners that are enabled (or all presets if none marked disabled)
    const enabledPresets = sourceList.filter(p => p.enabled !== false);
    const candidateList = enabledPresets.length > 0 ? enabledPresets : sourceList;

    // Map each preset into a rich slide object
    return candidateList.map((preset, idx) => {
      // If primary branding hero image is set and this is the first slide or active preset
      const isFirstOrActive = (preset.active || idx === 0);
      const fallbackImage = DEFAULT_HERO_BANNERS[idx % DEFAULT_HERO_BANNERS.length]?.bannerImage ||
        'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=2000&q=85';

      let bannerImg = preset.bannerImage || preset.heroBannerImage || preset.image;
      if (!bannerImg && isFirstOrActive && (platformBranding?.heroBannerImage || platformBranding?.bannerImage)) {
        bannerImg = platformBranding.heroBannerImage || platformBranding.bannerImage;
      }
      if (!bannerImg) {
        bannerImg = fallbackImage;
      }

      return {
        id: preset.id || `slide-${idx + 1}`,
        badge: preset.badge || (isFirstOrActive && platformBranding?.heroBadge) || '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026',
        title: preset.title || (isFirstOrActive && platformBranding?.heroHeadline) || 'Win Elections with Real-Time Data Intelligence & AI War Room',
        highlightWord: preset.highlightWord || '',
        subheadline: preset.subheadline || (isFirstOrActive && platformBranding?.heroSubheadline) || 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, and GPS volunteer coordination.',
        ctaText: preset.ctaText || (isFirstOrActive && platformBranding?.heroCtaText) || 'Get Campaign Proposal',
        secondaryCtaText: preset.secondaryCtaText || 'Calculate Campaign Readiness',
        image: bannerImg,
        gradientTheme: preset.gradientTheme || 'saffron_blue',
        accentColor: preset.accentColor || 'from-amber-500 to-orange-600'
      };
    });
  }, [syncedPresets, platformBranding]);

  // Ensure currentSlideIndex is always in bounds
  const currentSlide = slides[currentSlideIndex % slides.length] || slides[0] || DEFAULT_HERO_BANNERS[0];

  // Auto-play timer for carousel when multiple banners exist
  useEffect(() => {
    if (!isAutoPlay || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [isAutoPlay, slides.length]);

  const prevSlide = () => {
    if (slides.length <= 1) return;
    setIsAutoPlay(false);
    setCurrentSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const nextSlide = () => {
    if (slides.length <= 1) return;
    setIsAutoPlay(false);
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const electionTypeDetails = {
    'Assembly': {
      title: 'Vidhan Sabha (State Assembly)',
      voters: '200,000 - 350,000 Voters',
      booths: '200 - 350 Polling Booths',
      description: 'Micro-booth targeting, local caste dynamics, ward leader coordination, and real-time voter turnout prediction.',
      badge: '🏛️ State Assembly'
    },
    'Lok Sabha': {
      title: 'Lok Sabha (Parliamentary)',
      voters: '1.5M - 2.2M Voters',
      booths: '1,500 - 2,200 Polling Booths',
      description: 'Multi-Assembly coordination, high-impact media AI monitoring, regional speeches in local dialects, and central war room.',
      badge: '🇮🇳 Lok Sabha'
    },
    'Municipal': {
      title: 'Municipal Corporation (Nagar Nigam / Ward)',
      voters: '20,000 - 80,000 Voters',
      booths: '25 - 90 Polling Booths',
      description: 'Hyper-local civic issue mapping, doorstep campaign routing, WhatsApp group automation, and society leader targeting.',
      badge: '🏙️ Municipal'
    },
    'Panchayat': {
      title: 'Panchayat & Zilla Parishad',
      voters: '5,000 - 30,000 Voters',
      booths: '10 - 35 Polling Booths',
      description: 'Village-level influencer mapping, audio broadcast in local dialects, candidate rally planning, and scheme beneficiary tracking.',
      badge: '🌾 Panchayat'
    },
    'MLC': {
      title: 'MLC & Legislative Council',
      voters: 'Graduates / Teachers / Local Bodies',
      booths: 'Specialized Voter Lists',
      description: 'Direct candidate profile tracking, verified voter list engagement, professional outreach campaigns, and letterhead generators.',
      badge: '📜 MLC Council'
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
    <div className="relative font-sans overflow-hidden bg-slate-100">
      {/* ======================================================================== */}
      {/* 1. MEDINOVA STYLE FULL-WIDTH HERO BANNER (VISIBLE, CRISP & HIGH CONTRAST) */}
      {/* ======================================================================== */}
      <section
        className="relative min-h-[500px] sm:min-h-[540px] md:min-h-[580px] lg:min-h-[620px] flex items-center justify-center text-white overflow-hidden"
        onMouseEnter={() => setIsAutoPlay(false)}
        onMouseLeave={() => setIsAutoPlay(true)}
      >
        {/* Crisp Banner Image Background (Fully visible with subtle translucent gradient overlay) */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src={getOptimizedCloudinaryUrl(currentSlide.image, { width: 1920, crop: 'limit', quality: 'auto', format: 'auto' })}
            alt="Election Campaign Hero Banner"
            className="w-full h-full object-cover object-center transition-all duration-1000 ease-out transform scale-100 filter brightness-95"
            referrerPolicy="no-referrer"
          />

          {/* Medinova-Inspired Translucent Overlay: Left/Center high-readability gradient, keeping image crisp & visible */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40" />
        </div>

        {/* Top Tri-Color Flag Ribbon Motif */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-orange-500 via-white to-blue-600 shadow-md z-20" />

        {/* Carousel Navigation Arrows (Visible on sm+ screens when multiple banners exist) */}
        {slides.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              aria-label="Previous Slide"
              className="hidden sm:flex absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/60 hover:bg-orange-600 text-white border border-white/20 hover:border-orange-500 items-center justify-center transition-all duration-300 shadow-xl backdrop-blur-md cursor-pointer hover:scale-110 group"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 group-hover:-translate-x-0.5 transition-transform" />
            </button>

            <button
              onClick={nextSlide}
              aria-label="Next Slide"
              className="hidden sm:flex absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/60 hover:bg-orange-600 text-white border border-white/20 hover:border-orange-500 items-center justify-center transition-all duration-300 shadow-xl backdrop-blur-md cursor-pointer hover:scale-110 group"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </>
        )}

        {/* Main Content Hero Container - Positioned higher up with compact vertical padding */}
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-10 sm:pb-20 md:pt-12 md:pb-24 relative z-10">
          <div className="max-w-3xl space-y-3.5 sm:space-y-4 md:space-y-4.5 text-left">

            {/* EYEBROW / BADGE */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900/85 border border-orange-500/60 text-white text-xs font-black shadow-lg backdrop-blur-md">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
              </span>
              <span className="text-amber-300 uppercase tracking-widest font-extrabold text-[10px] sm:text-[11px]">
                {currentSlide.badge}
              </span>
            </div>

            {/* GRAND DISPLAY HEADLINE (MEDINOVA HIGH IMPACT TYPOGRAPHY) */}
            <h1 className="text-2xl sm:text-4xl md:text-[44px] lg:text-[48px] font-black text-white tracking-tight leading-[1.12] drop-shadow-md">
              {currentSlide.title}
            </h1>

            {/* SUBTITLE */}
            <p className="text-xs sm:text-sm md:text-[15px] text-slate-200 font-medium leading-relaxed max-w-2xl drop-shadow-xs">
              {currentSlide.subheadline}
            </p>

            {/* INTERACTIVE ELECTION SELECTOR BAR */}
            <div className="pt-0.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center space-x-1 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-700">
                <Vote className="w-3.5 h-3.5 text-amber-400" />
                <span>Election:</span>
              </span>
              <div className="flex flex-wrap gap-1 sm:gap-1.5">
                {['Assembly', 'Lok Sabha', 'Municipal', 'Panchayat', 'MLC'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setHeroElectionType(type)}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-black transition-all cursor-pointer ${
                      heroElectionType === type
                        ? 'bg-amber-500 text-slate-950 shadow-md scale-105'
                        : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* DUAL ACTION BUTTONS (MEDINOVA HIGH-IMPACT PILL BUTTONS) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1.5 sm:pt-2">
              <button
                onClick={handleCtaClick}
                className="px-6 sm:px-7 py-3 sm:py-3.5 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-slate-950 hover:text-white font-black rounded-xl sm:rounded-2xl text-xs sm:text-sm md:text-base shadow-xl shadow-orange-500/25 transition-all transform hover:-translate-y-0.5 flex items-center justify-center space-x-2.5 cursor-pointer group"
                style={{ fontWeight: 900 }}
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 group-hover:text-white transition-colors" />
                <span>{currentSlide.ctaText}</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              {onCalculateReadiness && (
                <button
                  onClick={onCalculateReadiness}
                  className="px-5 sm:px-6 py-3 sm:py-3.5 bg-slate-900/85 hover:bg-slate-850 text-white font-extrabold rounded-xl sm:rounded-2xl text-xs sm:text-sm md:text-base border border-slate-600 hover:border-slate-400 shadow-lg backdrop-blur-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Gauge className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                  <span>{currentSlide.secondaryCtaText || 'Calculate Readiness'}</span>
                </button>
              )}
            </div>

            {/* Carousel Slide Indicators / Dots (When multiple banners are configured) */}
            {slides.length > 1 && (
              <div className="flex items-center space-x-2 pt-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setIsAutoPlay(false);
                      setCurrentSlideIndex(idx);
                    }}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      currentSlideIndex === idx ? 'w-7 bg-amber-400 shadow-md' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            )}

          </div>
        </div>
      </section>

      {/* ======================================================================== */}
      {/* 2. MEDINOVA SIGNATURE OVERLAPPING FEATURE CARDS (4 ICON SERVICE BOXES)    */}
      {/* ======================================================================== */}
      <section className="relative z-20 -mt-10 sm:-mt-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          
          {/* CARD 1: BOOTH WAR ROOM */}
          <div
            onClick={handleCtaClick}
            className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-black group-hover:bg-orange-600 group-hover:text-white transition-colors shadow-2xs">
                <Target className="w-6 h-6" />
              </div>
              <div className="text-xs font-black uppercase tracking-wider text-orange-600">
                Pillar 01
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                Booth War Room
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Micro-booth captain mapping, voter slip distributions, and live polling day turnout tracking.
              </p>
            </div>
            <div className="pt-4 flex items-center text-xs font-bold text-orange-600 group-hover:translate-x-1 transition-transform">
              <span>Explore War Room</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* CARD 2: AI SPEECH ENGINE */}
          <div
            onClick={handleCtaClick}
            className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-black group-hover:bg-blue-600 group-hover:text-white transition-colors shadow-2xs">
                <Zap className="w-6 h-6" />
              </div>
              <div className="text-xs font-black uppercase tracking-wider text-blue-600">
                Pillar 02
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                AI Speech &amp; Content
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                High-voltage rally speeches, counter narratives, and WhatsApp broadcasts in 12 regional languages.
              </p>
            </div>
            <div className="pt-4 flex items-center text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
              <span>Generate Speeches</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* CARD 3: VOTER PULSE & GIS */}
          <div
            onClick={onCalculateReadiness || handleCtaClick}
            className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black group-hover:bg-emerald-600 group-hover:text-white transition-colors shadow-2xs">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600">
                Pillar 03
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
                Voter Pulse &amp; GIS
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                GPS door-to-door volunteer tracking, sentiment analytics, and caste-demographic issue mapping.
              </p>
            </div>
            <div className="pt-4 flex items-center text-xs font-bold text-emerald-600 group-hover:translate-x-1 transition-transform">
              <span>Audit Readiness</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* CARD 4: ECI MODEL COMPLIANCE */}
          <div
            onClick={handleCtaClick}
            className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-black group-hover:bg-purple-600 group-hover:text-white transition-colors shadow-2xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="text-xs font-black uppercase tracking-wider text-purple-600">
                Pillar 04
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-purple-600 transition-colors">
                ECI Code Compliance
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Statutory expenditure tracking, digital permission logging, and AI legal compliance assistant.
              </p>
            </div>
            <div className="pt-4 flex items-center text-xs font-bold text-purple-600 group-hover:translate-x-1 transition-transform">
              <span>View ECI Engine</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

        </div>
      </section>

      {/* CANDIDATE ONBOARDING PROPOSAL FORM MODAL */}
      {showOnboardingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-6 overflow-y-auto">
          <div className="relative w-full max-w-2xl my-2 sm:my-4 animate-in fade-in zoom-in-95">
            <CandidateOnboardingForm
              initialElectionType={heroElectionType}
              initialTier={selectedTier}
              onClose={() => setShowOnboardingModal(false)}
              onSuccess={(lead) => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('campaign_os_candidate_registered', { detail: lead }));
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default HeroSection;
