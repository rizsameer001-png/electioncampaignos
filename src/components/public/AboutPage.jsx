import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Target,
  Compass,
  Award,
  Users,
  CheckCircle2,
  ArrowRight,
  Layers,
  BarChart3,
  Globe,
  Building2,
  Check,
  AlertCircle,
  X,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  Mail,
  UserCheck
} from 'lucide-react';
import {
  fetchAboutSettingsApi,
  fetchAboutApi,
  fetchTeamApi,
  fetchSpecialistsApi
} from '../../services/cmsService.js';

export function AboutPage({ onOpenOnboarding }) {
  const [settings, setSettings] = useState({
    title: 'About AI Election Campaign OS',
    subtitle: 'Empowering Democratic Leadership with Intelligence',
    introDescription: '',
    heroImageUrl: '',
    badge: 'About Us - VoteRise',
    slug: 'about',
    teamHeading: 'Our Team',
    teamSubtitle: 'Leadership & Ground Strategy Visionaries',
    specialistsHeading: 'Managers & Specialists',
    specialistsSubtitle: 'Dedicated professionals driving day-to-day excellence'
  });

  const [sections, setSections] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [specialists, setSpecialists] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsRes, sectionsRes, teamRes, specialistsRes] = await Promise.all([
        fetchAboutSettingsApi(),
        fetchAboutApi(),
        fetchTeamApi(),
        fetchSpecialistsApi()
      ]);

      let currentTitle = settings.title;
      let currentSubtitle = settings.subtitle;

      if (settingsRes && typeof settingsRes === 'object') {
        setSettings(prev => ({ ...prev, ...settingsRes }));
        if (settingsRes.title) currentTitle = settingsRes.title;
        if (settingsRes.subtitle) currentSubtitle = settingsRes.subtitle;
      }

      if (Array.isArray(sectionsRes)) {
        const activeSecs = sectionsRes
          .filter(s => {
            if (s.status !== 'active' && s.status !== 'published') return false;
            // Exclude page_settings / header configuration record
            if (s.sectionKey === 'page_settings' || s.id === 'about_page_settings') return false;
            // Guard against duplicate header content block in dynamic sections
            if (s.title === currentTitle && s.subtitle === currentSubtitle) return false;
            if (s.title === 'About AI Election Campaign OS' && s.subtitle === 'Empowering Democratic Leadership with Intelligence') return false;
            return true;
          })
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
        setSections(activeSecs);
      }

      if (Array.isArray(teamRes)) {
        const activeTeam = teamRes
          .filter(m => m.status === 'active' || m.status === 'published')
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
        setTeamMembers(activeTeam);
      }

      if (Array.isArray(specialistsRes)) {
        const activeSpec = specialistsRes
          .filter(s => s.status === 'active' || s.status === 'published')
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
        setSpecialists(activeSpec);
      }
    } catch (err) {
      console.error('Failed to load About page data:', err);
      setError('Unable to load About page content. Please check your network connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleSettingsUpdated = (e) => {
      if (e.detail) {
        setSettings(prev => ({ ...prev, ...e.detail }));
      }
    };

    window.addEventListener('campaign_os_about_settings_updated', handleSettingsUpdated);
    return () => {
      window.removeEventListener('campaign_os_about_settings_updated', handleSettingsUpdated);
    };
  }, []);

  if (loading) {
    return (
      <div className="py-32 text-center min-h-[60vh] flex flex-col items-center justify-center bg-slate-50/50">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm font-bold text-slate-600">Loading About AI Election Campaign OS...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-24 px-4 max-w-2xl mx-auto text-center">
        <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl space-y-4 shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-black text-rose-900">Failed to Load About Page Content</h2>
          <p className="text-sm text-rose-700 font-medium">{error}</p>
          <button
            onClick={loadData}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors inline-flex items-center space-x-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Loading</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-24 font-sans selection:bg-blue-100 selection:text-blue-900">

      {/* ------------------------------------------------------------------------ */}
      {/* 1. HERO BANNER & INTRODUCTION                                            */}
      {/* ------------------------------------------------------------------------ */}
      <section
        className={`relative overflow-hidden pt-24 pb-28 sm:pt-32 sm:pb-36 px-4 sm:px-6 lg:px-8 border-b border-slate-100 ${
          settings.bannerEnabled !== false && settings.bannerImageUrl ? 'bg-cover bg-no-repeat bg-center' : 'bg-gradient-to-b from-slate-50/80 via-white to-white'
        }`}
        style={
          settings.bannerEnabled !== false && settings.bannerImageUrl
            ? {
                backgroundImage: `url("${settings.bannerImageUrl}")`,
                backgroundPosition:
                  settings.bannerPosition === 'top'
                    ? 'top center'
                    : settings.bannerPosition === 'bottom'
                    ? 'bottom center'
                    : settings.bannerPosition === 'left'
                    ? 'left center'
                    : settings.bannerPosition === 'right'
                    ? 'right center'
                    : 'center center',
                backgroundSize: 'cover',
                backgroundRepeat: 'no-repeat'
              }
            : undefined
        }
      >

        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-10 w-80 h-80 bg-amber-100/30 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto space-y-8 relative z-10 text-center">
          {/* 1. Label — exactly 16px */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50/90 border border-blue-200/80 text-blue-700 text-[16px] font-black tracking-wide shadow-2xs">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>{settings.badge || 'About Us - VoteRise'}</span>
          </div>

          {/* 2. Main title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.15] max-w-4xl mx-auto drop-shadow-xs">
            {settings.title || 'About AI Election Campaign OS'}
          </h1>

          {/* 3. Main headline */}
          {settings.subtitle && (
            <p className="text-lg sm:text-xl text-blue-700 font-bold leading-relaxed max-w-3xl mx-auto drop-shadow-2xs">
              {settings.subtitle}
            </p>
          )}

          {settings.heroImageUrl && (
            <div className="mt-12 max-w-5xl mx-auto rounded-3xl overflow-hidden border border-slate-200/80 shadow-2xl bg-white p-2 sm:p-3">
              <img
                src={settings.heroImageUrl}
                alt={settings.title}
                className="w-full h-auto aspect-video max-h-[500px] object-cover rounded-2xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 2. DYNAMIC CONTENT SECTIONS (ORDERABLE EDITORIAL CARDS)                   */}
      {/* ------------------------------------------------------------------------ */}
      {sections.length > 0 && (
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 border-b border-slate-100">
          {sections.map((sec, index) => {
            const isReversed = index % 2 === 1;
            return (
              <div
                key={sec.id}
                id={sec.sectionKey || `section-${sec.id}`}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                {sec.imageUrl ? (
                  <>
                    <div className={`lg:col-span-6 space-y-5 ${isReversed ? 'lg:order-2' : 'lg:order-1'}`}>
                      {sec.badge && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-black uppercase tracking-wider">
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                          <span>{sec.badge}</span>
                        </div>
                      )}
                      {sec.title && sec.title !== settings.title && sec.title !== settings.introDescription && (
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
                          {sec.title}
                        </h2>
                      )}
                      {sec.subtitle && sec.subtitle !== settings.subtitle && (
                        <p className="text-sm sm:text-base text-blue-600 font-bold leading-relaxed">
                          {sec.subtitle}
                        </p>
                      )}
                      {sec.content && sec.content !== settings.introDescription && (
                        <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                          {sec.content}
                        </p>
                      )}
                    </div>

                    <div className={`lg:col-span-6 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}>
                      <div className="rounded-3xl overflow-hidden border border-slate-200/90 shadow-xl bg-slate-50 p-2 sm:p-3 group">
                        <img
                          src={sec.imageUrl}
                          alt={sec.title}
                          className="w-full h-auto aspect-video object-cover rounded-2xl group-hover:scale-[1.01] transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="lg:col-span-12 max-w-4xl mx-auto text-center space-y-4 bg-slate-50/70 p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-2xs">
                    {sec.badge && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-black uppercase tracking-wider">
                        <Target className="w-3.5 h-3.5" />
                        <span>{sec.badge}</span>
                      </div>
                    )}
                    {sec.title && sec.title !== settings.title && sec.title !== settings.introDescription && (
                      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                        {sec.title}
                      </h2>
                    )}
                    {sec.subtitle && sec.subtitle !== settings.subtitle && (
                      <p className="text-sm sm:text-base text-blue-600 font-bold leading-relaxed">
                        {sec.subtitle}
                      </p>
                    )}
                    {sec.content && sec.content !== settings.introDescription && (
                      <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed whitespace-pre-wrap text-left">
                        {sec.content}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* ------------------------------------------------------------------------ */}
      {/* 3. OUR TEAM PROFILES SECTION                                             */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-100">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-black uppercase tracking-wider">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            <span>Leadership & Core Members</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            {settings.teamHeading || 'Our Team'}
          </h2>
          {settings.teamSubtitle && (
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              {settings.teamSubtitle}
            </p>
          )}
        </div>

        {teamMembers.length === 0 ? (
          <div className="bg-slate-50/80 rounded-3xl border border-slate-200/90 p-12 text-center max-w-xl mx-auto space-y-2">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No Team Profiles Published Yet</h3>
            <p className="text-xs text-slate-500">
              Team members will appear here once added and published in the Super Admin CMS.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="group bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-blue-300 transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Photo / Avatar */}
                  <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-white font-black text-3xl">
                        {member.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Name & Role */}
                  <div>
                    <h3 className="font-black text-base sm:text-lg text-slate-900 group-hover:text-blue-600 transition-colors">
                      {member.name}
                    </h3>
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mt-0.5">
                      {member.role}
                    </p>
                  </div>

                  {/* Short Bio */}
                  {member.shortDescription && (
                    <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-3">
                      {member.shortDescription}
                    </p>
                  )}
                </div>

                {/* Long Bio Trigger if available */}
                {member.longDescription && (
                  <div className="pt-4 mt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedMember(member)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Read Full Biography</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 4. MANAGERS & SPECIALISTS (ADVISORY PROFILE LAYOUT)                      */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-100 bg-slate-50/40 rounded-3xl my-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-black uppercase tracking-wider">
            <Award className="w-3.5 h-3.5 text-emerald-600" />
            <span>Operational Leaders & Specialists</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            {settings.specialistsHeading || 'Managers & Specialists'}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
            {settings.specialistsSubtitle || 'Dedicated professionals driving day-to-day excellence.'}
          </p>
        </div>

        {specialists.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-2">
            <Award className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No Specialists or Managers Published Yet</h3>
            <p className="text-xs text-slate-500">
              Specialist profiles will appear here once added and published in the Super Admin CMS.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {specialists.map((spec) => (
              <div
                key={spec.id}
                className="group bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-xl hover:border-emerald-300 transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Photo & Identity header */}
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      {spec.photoUrl ? (
                        <img
                          src={spec.photoUrl}
                          alt={spec.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-800 to-slate-900 text-white font-black text-lg">
                          {spec.name.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-slate-900 text-base truncate group-hover:text-emerald-700 transition-colors">
                        {spec.name}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700 truncate">
                        {spec.role}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  {spec.description && (
                    <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed pt-1">
                      {spec.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 5. CALL TO ACTION                                                        */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white rounded-3xl p-8 sm:p-14 text-center space-y-6 shadow-2xl relative overflow-hidden border border-blue-700/50">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-white text-xs font-black uppercase tracking-wider border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Empower Your War Room</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            Ready to Modernize Your Constituency Campaign?
          </h2>

          <p className="text-sm sm:text-base text-blue-100 font-medium max-w-2xl mx-auto leading-relaxed">
            Deploy your dedicated, secure AI campaign command center and gain micro-booth intelligence across your Vidhan Sabha or Lok Sabha segment.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onOpenOnboarding && onOpenOnboarding('Assembly', 'Premium')}
              className="px-7 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 font-black text-xs sm:text-sm shadow-xl transition-all hover:scale-105 flex items-center space-x-2 cursor-pointer"
            >
              <span>Request Candidate Consultation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* MEMBER BIO DETAIL MODAL                                                  */}
      {/* ------------------------------------------------------------------------ */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 border border-slate-200 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedMember(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              aria-label="Close biography modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-4 pt-2">
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                {selectedMember.photoUrl ? (
                  <img
                    src={selectedMember.photoUrl}
                    alt={selectedMember.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white font-black text-xl">
                    {selectedMember.name.substring(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">{selectedMember.name}</h3>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">{selectedMember.role}</p>
              </div>
            </div>

            {selectedMember.shortDescription && (
              <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed">
                {selectedMember.shortDescription}
              </p>
            )}

            {selectedMember.longDescription && (
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Detailed Biography</h4>
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                  {selectedMember.longDescription}
                </p>
              </div>
            )}

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
