import React, { useState, useEffect } from 'react';
import { 
  Sparkles, ShieldCheck, Cpu, Target, Compass, Award, Users, 
  CheckCircle2, ArrowRight, Layers, BarChart3, Radio, Lock, Globe, Building2, ChevronRight, Check, Activity
} from 'lucide-react';
import { fetchAboutApi, getStoredAbout } from '../../services/cmsService.js';

export function AboutPage({ onOpenOnboarding }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchAboutApi();
        if (Array.isArray(data) && data.length > 0) {
          // Sort by displayOrder
          const sorted = [...data].sort((a, b) => (a.displayOrder || 1) - (b.displayOrder || 1));
          setSections(sorted.filter(s => s.status !== 'draft' && s.status !== 'inactive'));
        } else {
          setSections(getStoredAbout());
        }
      } catch (e) {
        console.warn('Error loading about sections:', e);
        setSections(getStoredAbout());
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Helper to find section by key
  const getSec = (key) => sections.find(s => s.sectionKey === key || s.id === key) || {};

  const intro = getSec('introduction');
  const mission = getSec('mission');
  const vision = getSec('vision');
  const aiTech = getSec('ai_technology');
  const capabilities = getSec('core_capabilities');
  const methodology = getSec('methodology');
  const values = getSec('values');
  const milestones = getSec('milestones');
  const team = getSec('team');
  const cta = getSec('cta');

  if (loading) {
    return (
      <div className="py-24 text-center min-h-[50vh] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm font-medium text-slate-500">Loading AI Election Campaign OS About Center...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 pb-20 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* ------------------------------------------------------------------------ */}
      {/* 1. INTRODUCTION HERO SECTION                                             */}
      {/* ------------------------------------------------------------------------ */}
      <section className="relative overflow-hidden pt-20 pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-blue-100/50 to-transparent rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-amber-50/50 to-transparent rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="text-center max-w-4xl mx-auto space-y-8 relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200/80 text-slate-800 text-xs font-bold tracking-wider uppercase shadow-sm">
            <Sparkles className="w-4 h-4 text-amber-500" />
            {intro.badge || 'About AI Election Campaign OS'}
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black tracking-tight text-slate-900 leading-[1.1]">
            {intro.title || 'The Next-Generation Electoral Intelligence & Campaign Command OS'}
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-600 font-medium leading-relaxed max-w-3xl mx-auto">
            {intro.subtitle || intro.content || 'Empowering political leaders, candidates, and grassroots campaign cadres with cutting-edge data science and AI.'}
          </p>
        </div>

        {intro.imageUrl && (
          <div className="mt-16 max-w-6xl mx-auto rounded-[2rem] overflow-hidden border border-slate-200/80 shadow-2xl shadow-slate-200/40 bg-white p-3 relative z-10 animate-in slide-in-from-bottom-8 duration-700">
            <img 
              src={intro.imageUrl} 
              alt={intro.title} 
              className="w-full h-auto aspect-video object-cover rounded-3xl"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 2 & 3. MISSION & VISION SECTION (EDITORIAL SPLIT)                        */}
      {/* ------------------------------------------------------------------------ */}
      <section id="mission-vision" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider">
              <Target className="w-3.5 h-3.5" />
              {mission.badge || 'Mission'}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              {mission.title || 'Our Mission: Modernizing Democratic Participation'}
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium">
              {mission.content || mission.subtitle || 'Democratizing sophisticated data analytics for every grassroots candidate and political party.'}
            </p>
            {mission.imageUrl && (
              <img src={mission.imageUrl} alt="Mission" className="w-full h-64 object-cover rounded-2xl border border-slate-200 shadow-sm" referrerPolicy="no-referrer" />
            )}
          </div>
          
          <div className="space-y-8 lg:mt-32">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-bold uppercase tracking-wider">
              <Globe className="w-3.5 h-3.5" />
              {vision.badge || 'Vision'}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              {vision.title || 'Our Vision: Transparent, Data-Backed Elections'}
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium">
              {vision.content || vision.subtitle || 'Shaping the future of political campaigns across Vidhan Sabha and Lok Sabha constituencies.'}
            </p>
            {vision.imageUrl && (
              <img src={vision.imageUrl} alt="Vision" className="w-full h-64 object-cover rounded-2xl border border-slate-200 shadow-sm" referrerPolicy="no-referrer" />
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 4. AI ELECTION CAMPAIGN OS (TECH)                                        */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
        <div className="bg-slate-900 rounded-[2.5rem] p-10 sm:p-16 lg:p-20 relative overflow-hidden text-white shadow-2xl border border-slate-800">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-violet-600/20 rounded-full blur-[100px] pointer-events-none"></div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 relative z-10 items-center">
            <div className="space-y-8">
              <span className="px-4 py-2 bg-violet-500/20 border border-violet-400/30 text-violet-300 rounded-full text-xs font-bold uppercase tracking-wider">
                {aiTech.badge || 'AI Engine'}
              </span>
              <h2 className="text-4xl sm:text-5xl font-black leading-[1.15] text-white">
                {aiTech.title || 'Advanced Generative AI & Secure Electoral Cloud'}
              </h2>
              <p className="text-lg text-slate-300 leading-relaxed font-medium">
                {aiTech.content || aiTech.subtitle || 'Powered by advanced AI models and ISO 27001 secure PostgreSQL infrastructure.'}
              </p>
            </div>
            
            {aiTech.imageUrl && (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent z-10 rounded-2xl"></div>
                <img src={aiTech.imageUrl} alt="AI Tech" className="w-full h-full object-cover rounded-2xl border border-white/10" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 5. CORE CAPABILITIES                                                     */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
        <div className="text-center max-w-3xl mx-auto space-y-6 mb-16">
          <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-xs font-black uppercase tracking-wider">
            {capabilities.badge || 'Platform Matrix'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
            {capabilities.title || 'Core Campaign Capabilities & Command Suites'}
          </h2>
          <p className="text-lg text-slate-600 font-medium">
            {capabilities.subtitle || 'Everything your war room needs to dominate polling booths.'}
          </p>
          <div className="text-left bg-white p-8 rounded-3xl border border-slate-200 shadow-sm mt-8">
             <p className="text-slate-700 leading-relaxed text-lg">{capabilities.content}</p>
          </div>
        </div>
        
        {capabilities.imageUrl && (
          <div className="max-w-5xl mx-auto p-2 bg-white rounded-3xl border border-slate-200 shadow-xl">
            <img src={capabilities.imageUrl} alt="Capabilities" className="w-full h-auto rounded-3xl" referrerPolicy="no-referrer" />
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 6. CAMPAIGN METHODOLOGY                                                  */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {methodology.imageUrl && (
              <div className="order-2 lg:order-1 p-2 bg-white rounded-3xl border border-slate-200 shadow-xl">
                <img src={methodology.imageUrl} alt="Methodology" className="w-full h-auto object-cover rounded-3xl" referrerPolicy="no-referrer" />
              </div>
            )}
            <div className="space-y-8 order-1 lg:order-2">
              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full text-xs font-black uppercase tracking-wider">
                {methodology.badge || 'Approach'}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
                {methodology.title || 'The 4-Wave Campaign Methodology'}
              </h2>
              <div className="prose prose-slate prose-lg">
                <p className="text-slate-600 font-medium leading-relaxed">
                  {methodology.content || methodology.subtitle || 'A structured, battle-tested roadmap from day 1 to polling day.'}
                </p>
              </div>
            </div>
         </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 7. JOURNEY/TIMELINE (MILESTONES)                                         */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-b border-slate-200/50 text-center">
        <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200/60 rounded-full text-xs font-black uppercase tracking-wider mb-6 inline-block">
          {milestones.badge || 'Journey'}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight mb-8">
          {milestones.title || 'Milestones & Track Record'}
        </h2>
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm text-left">
           {milestones.subtitle && <h3 className="text-xl font-bold text-slate-800 mb-4">{milestones.subtitle}</h3>}
           <p className="text-slate-600 leading-relaxed text-lg whitespace-pre-wrap">
             {milestones.content}
           </p>
        </div>
        {milestones.imageUrl && (
          <div className="mt-12 p-2 bg-white rounded-3xl border border-slate-200 shadow-xl">
            <img src={milestones.imageUrl} alt="Milestones" className="w-full h-auto aspect-video object-cover rounded-3xl" referrerPolicy="no-referrer" />
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 8. OUR PHILOSOPHY / VALUES                                               */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-b border-slate-200/50">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <span className="px-3 py-1 bg-cyan-50 text-cyan-700 border border-cyan-200/60 rounded-full text-xs font-black uppercase tracking-wider">
              {values.badge || 'Philosophy'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              {values.title || 'Our Guiding Democratic Values'}
            </h2>
            {values.subtitle && <h3 className="text-xl font-bold text-slate-800">{values.subtitle}</h3>}
            <p className="text-lg text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
              {values.content}
            </p>
          </div>
          {values.imageUrl && (
            <div className="p-2 bg-white rounded-3xl border border-slate-200 shadow-xl">
              <img src={values.imageUrl} alt="Philosophy" className="w-full h-auto object-cover rounded-3xl" referrerPolicy="no-referrer" />
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 9. TECHNOLOGY & EXPERTISE (TEAM)                                         */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto border-b border-slate-200/50 text-center">
        <span className="px-3 py-1 bg-slate-100 text-slate-700 border border-slate-300/60 rounded-full text-xs font-black uppercase tracking-wider mb-6 inline-block">
          {team.badge || 'Expertise'}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight mb-8">
          {team.title || 'Technology & Expertise'}
        </h2>
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm text-left">
           {team.subtitle && <h3 className="text-xl font-bold text-slate-800 mb-4">{team.subtitle}</h3>}
           <p className="text-slate-600 leading-relaxed text-lg whitespace-pre-wrap">
             {team.content}
           </p>
        </div>
        {team.imageUrl && (
          <div className="mt-12 p-2 bg-white rounded-3xl border border-slate-200 shadow-xl">
            <img src={team.imageUrl} alt="Team & Expertise" className="w-full h-auto aspect-video object-cover rounded-3xl" referrerPolicy="no-referrer" />
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------------ */}
      {/* 10. CALL TO ACTION SECTION                                               */}
      {/* ------------------------------------------------------------------------ */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white rounded-[2.5rem] p-10 sm:p-16 text-center space-y-8 shadow-2xl relative overflow-hidden border border-blue-700/50">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/5 rounded-full blur-[80px] pointer-events-none"></div>
          
          <span className="px-4 py-1.5 rounded-full bg-white/10 text-white text-xs font-bold uppercase tracking-wider border border-white/20 relative z-10 inline-block">
            {cta.badge || 'Get Started'}
          </span>
          
          <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight relative z-10">
            {cta.title || 'Ready to Transform Your Constituency Campaign?'}
          </h2>
          
          <p className="text-lg sm:text-xl text-blue-100 font-medium max-w-2xl mx-auto relative z-10 leading-relaxed">
            {cta.subtitle || cta.content || 'Deploy your dedicated secure AI war room in under 2 hours and gain immediate booth-level intelligence.'}
          </p>
          
          <div className="pt-6 relative z-10">
            <button
              onClick={() => onOpenOnboarding && onOpenOnboarding('Lok Sabha', 'Enterprise')}
              className="px-8 py-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-900 font-black text-sm shadow-xl transition-all hover:scale-105 flex items-center justify-center space-x-2 mx-auto"
            >
              <span>Request Candidate Consultation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
      
    </div>
  );
}
