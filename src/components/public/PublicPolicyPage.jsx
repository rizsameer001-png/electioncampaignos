import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, FileText, Layers, Lock, Building2, Mail, Phone, MapPin, Check } from 'lucide-react';
import { getStoredPolicies } from '../../services/cmsService.js';

export const PublicPolicyPage = ({ slug, onNavigateHome }) => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const loaded = getStoredPolicies();
    setPolicies(loaded);
    setLoading(false);

    if (typeof window !== 'undefined') {
      const canonicalUrl = `https://voterise.in/${slug}`;
      const canonicalLink = document.querySelector('link[rel="canonical"]');
      if (canonicalLink) canonicalLink.setAttribute('href', canonicalUrl);
      const ogUrlMeta = document.querySelector('meta[property="og:url"]');
      if (ogUrlMeta) ogUrlMeta.setAttribute('content', canonicalUrl);
    }
  }, [slug]);

  // Find matching policy by slug or id
  const currentPolicy = policies.find(p => p.slug === slug || p.id === slug || (slug === 'privacy-policy' && p.id === 'privacy') || (slug === 'cookies-policy' && p.id === 'cookies') || (slug === 'terms-and-conditions' && p.id === 'terms'));

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 px-4 sm:px-8 py-4 flex items-center justify-between">
        <button
          onClick={onNavigateHome}
          className="flex items-center space-x-2 text-blue-400 hover:text-blue-300 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-blue-500" />
          <span className="font-black text-sm sm:text-base text-white">AI Election Campaign OS</span>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400 space-y-3">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold">Loading official policy document...</p>
          </div>
        ) : !currentPolicy ? (
          <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-8 sm:p-12 text-center space-y-4">
            <FileText className="w-12 h-12 text-amber-400 mx-auto" />
            <h1 className="text-xl sm:text-2xl font-black text-white">Policy Document Not Found</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
              The requested legal document or policy slug ("{slug}") could not be located or is currently unpublished.
            </p>
            <button
              onClick={onNavigateHome}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Return to Landing Page
            </button>
          </div>
        ) : (
          <div className="bg-slate-950/60 border border-slate-800 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-2xl space-y-8 animate-in fade-in duration-300">
            {/* Header info */}
            <div className="border-b border-slate-800 pb-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
                  {currentPolicy.badge || 'Official Legal Document'}
                </span>
                <span className="text-xs text-slate-400">
                  Last Updated: {currentPolicy.lastUpdated || 'August 2026'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                {currentPolicy.title}
              </h1>
              {currentPolicy.subtitle && (
                <p className="text-sm sm:text-base text-slate-300 font-medium">
                  {currentPolicy.subtitle}
                </p>
              )}
            </div>

            {/* Sections */}
            <div className="space-y-6 text-slate-300 text-sm sm:text-base leading-relaxed">
              {currentPolicy.sections && currentPolicy.sections.length > 0 ? (
                currentPolicy.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2 bg-slate-900/50 p-5 rounded-2xl border border-slate-800/80">
                    <h2 className="font-bold text-white text-base sm:text-lg flex items-center space-x-2">
                      <span className="text-blue-400">§</span>
                      <span>{sec.heading}</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 whitespace-pre-line leading-relaxed pl-4 border-l-2 border-blue-600">
                      {sec.body}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-xs sm:text-sm text-slate-300 whitespace-pre-line leading-relaxed bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
                  {currentPolicy.content}
                </div>
              )}
            </div>

            {/* Officer & Contact Box */}
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl text-xs sm:text-sm space-y-3 text-slate-300">
              <div className="flex items-center space-x-2 text-blue-400 font-bold">
                <Building2 className="w-4 h-4" />
                <span>Official Data Privacy Officer & Compliance Desk</span>
              </div>
              <p>Email: <a href="mailto:privacy@aielection.in" className="text-blue-400 hover:underline font-semibold">privacy@aielection.in</a> | Helpline: +91 (800) 246-8800</p>
              <p className="text-slate-400 text-xs">Headquarters: 12th Floor, Express Towers, Nariman Point, Mumbai - 400021, India</p>
            </div>

            <div className="pt-4 flex justify-between items-center border-t border-slate-800">
              <span className="text-xs text-slate-500">© 2026 voterise.in — All rights reserved.</span>
              <button
                onClick={onNavigateHome}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
